import os
import time
import json
import asyncio
from typing import Dict, Any, Set
from fastapi import FastAPI, BackgroundTasks
import requests
import google.generativeai as genai
import firebase_admin
from firebase_admin import credentials, firestore
from dotenv import load_dotenv

# Load environment variables from the root .env file
load_dotenv(dotenv_path="../.env")

RAPID_API_KEY = os.getenv("RAPID_API_KEY")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
FIREBASE_CONFIG_JSON = os.getenv("FIREBASE_CONFIG_JSON")

# Initialize Gemini
genai.configure(api_key=GEMINI_API_KEY)
model = genai.GenerativeModel('gemini-1.5-flash')

# Initialize Firebase
if FIREBASE_CONFIG_JSON and not firebase_admin._apps:
    try:
        cred_dict = json.loads(FIREBASE_CONFIG_JSON)
        cred = credentials.Certificate(cred_dict)
        firebase_admin.initialize_app(cred)
        db = firestore.client()
    except Exception as e:
        print(f"Failed to initialize Firebase: {e}")
        db = None
else:
    db = None
    print("FIREBASE_CONFIG_JSON not found or invalid.")

app = FastAPI(title="Recommendation Engine")

# State variables
match_state = {
    "match_id": None,
    "team1": "",
    "team2": "",
    "score": "",
    "current_over": 0.0,
    "wickets": 0,
    "innings_break": False,
    "is_strategic_timeout": False,
    "innings_id": 1
}

# Keep track of what we've already generated to avoid duplicates
processed_events: Set[str] = set()
latest_recommendation: Dict[str, Any] = {}

def get_live_match_id() -> int:
    """Fetch the first active live IPL match."""
    url = "https://cricbuzz-cricket.p.rapidapi.com/matches/v1/live"
    headers = {
        "X-RapidAPI-Key": RAPID_API_KEY,
        "X-RapidAPI-Host": "cricbuzz-cricket.p.rapidapi.com"
    }
    try:
        response = requests.get(url, headers=headers)
        if response.status_code == 200:
            data = response.json()
            # Parse the response to find a live match. 
            # Note: The exact structure might vary, this assumes a typical RapidAPI Cricbuzz structure.
            for type_match in data.get("typeMatches", []):
                for series in type_match.get("seriesMatches", []):
                    # Filtering for IPL or a major T20 league could be added here
                    if series.get("seriesAdWrapper"):
                        for match in series["seriesAdWrapper"].get("matches", []):
                            info = match.get("matchInfo", {})
                            if info.get("state") == "In Progress":
                                team1 = info.get("team1", {}).get("teamSName", "Team1")
                                team2 = info.get("team2", {}).get("teamSName", "Team2")
                                match_state["team1"] = team1
                                match_state["team2"] = team2
                                return info.get("matchId")
    except Exception as e:
        print(f"Error fetching live matches: {e}")
    return None

def get_match_scorecard(match_id: int):
    """Fetch the scorecard for the given match ID."""
    url = f"https://cricbuzz-cricket.p.rapidapi.com/mcenter/v1/{match_id}/hscard"
    headers = {
        "X-RapidAPI-Key": RAPID_API_KEY,
        "X-RapidAPI-Host": "cricbuzz-cricket.p.rapidapi.com"
    }
    try:
        response = requests.get(url, headers=headers)
        if response.status_code == 200:
            data = response.json()
            scorecard = data.get("scoreCard", [])
            if scorecard:
                # We assume the last scorecard in the list is the current innings
                current_innings = scorecard[-1]
                innings_id = current_innings.get("inningsId", 1)
                match_state["innings_id"] = innings_id
                
                score_details = current_innings.get("scoreDetails", {})
                overs = score_details.get("overs", 0.0)
                wickets = score_details.get("wickets", 0)
                runs = score_details.get("runs", 0)
                
                match_state["current_over"] = overs
                match_state["wickets"] = wickets
                match_state["score"] = f"{runs}/{wickets} ({overs})"
                
                # Simple logic to determine innings break: 20 overs done or 10 wickets down
                if (overs >= 20.0 or wickets >= 10) and innings_id == 1:
                    match_state["innings_break"] = True
                else:
                    match_state["innings_break"] = False
                    
    except Exception as e:
        print(f"Error fetching scorecard: {e}")

def generate_recommendation(prompt: str, rec_type: str):
    """Call Gemini and save the recommendation."""
    global latest_recommendation
    print(f"Triggering {rec_type} recommendation...")
    try:
        response = model.generate_content(prompt)
        content = response.text.strip()
        
        recommendation = {
            "type": rec_type,
            "content": content,
            "match_id": match_state["match_id"],
            "over": match_state["current_over"],
            "timestamp": firestore.SERVER_TIMESTAMP if db else time.time()
        }
        
        latest_recommendation = recommendation
        
        if db:
            db.collection("recommendations").add(recommendation)
            print(f"Saved {rec_type} to Firestore.")
    except Exception as e:
        print(f"Failed to generate/save recommendation: {e}")

def process_state():
    """Evaluate current match state and trigger logic if needed."""
    over = match_state["current_over"]
    wickets = match_state["wickets"]
    innings = match_state["innings_id"]
    is_break = match_state["innings_break"]
    team1 = match_state["team1"]
    team2 = match_state["team2"]
    score = match_state["score"]
    
    # Pre-Timeout Alert (Overs 5.0 and 12.0)
    if over >= 5.0 and over < 6.0:
        event_key = f"PRE_TIMEOUT_5_INN_{innings}"
        if event_key not in processed_events:
            processed_events.add(event_key)
            prompt = "Match is getting intense. Generate a quick 10-word teaser to remind fans to order food so it arrives by the break."
            generate_recommendation(prompt, "FOOD_PREDICTION")
            
    elif over >= 12.0 and over < 13.0:
        event_key = f"PRE_TIMEOUT_12_INN_{innings}"
        if event_key not in processed_events:
            processed_events.add(event_key)
            prompt = "Match is getting intense. Generate a quick 10-word teaser to remind fans to order food so it arrives by the break."
            generate_recommendation(prompt, "FOOD_PREDICTION")

    # Strategic Timeout (Overs 6.0 and 13.0)
    elif over >= 6.0 and over < 7.0:
        event_key = f"TIMEOUT_6_INN_{innings}"
        if event_key not in processed_events:
            processed_events.add(event_key)
            prompt = f"Teams {team1} vs {team2}. Generate 3 themed food combos. Example: If MI is playing, suggest a 'Paltan Vada Pav Box'. Include prices and a 'Buy Now' hook."
            generate_recommendation(prompt, "TIMEOUT_COMBO")
            
    elif over >= 13.0 and over < 14.0:
        event_key = f"TIMEOUT_13_INN_{innings}"
        if event_key not in processed_events:
            processed_events.add(event_key)
            prompt = f"Teams {team1} vs {team2}. Generate 3 themed food combos. Example: If MI is playing, suggest a 'Paltan Vada Pav Box'. Include prices and a 'Buy Now' hook."
            generate_recommendation(prompt, "TIMEOUT_COMBO")

    # Innings Break
    if is_break:
        event_key = f"INNINGS_BREAK_INN_{innings}"
        if event_key not in processed_events:
            processed_events.add(event_key)
            prompt = f"Generate a 3-question rapid-fire trivia set or a 'Predict the Winner' poll based on the current score {score} to keep fans on the app during the break."
            generate_recommendation(prompt, "INNINGS_ENGAGEMENT")
            
    # Update Firestore State
    if db:
        try:
            db.collection("match_state").document("current").set({
                "match_id": match_state["match_id"],
                "team1": team1,
                "team2": team2,
                "score": score,
                "current_over": over,
                "wickets": wickets,
                "innings_break": is_break,
                "updated_at": firestore.SERVER_TIMESTAMP
            })
        except Exception as e:
            print(f"Error updating match state to Firestore: {e}")

async def polling_task():
    while True:
        try:
            print("Polling Cricbuzz API...")
            if not match_state["match_id"]:
                match_id = get_live_match_id()
                if match_id:
                    match_state["match_id"] = match_id
                    print(f"Found Live Match ID: {match_id}")
            
            if match_state["match_id"]:
                get_match_scorecard(match_state["match_id"])
                process_state()
                print(f"Current State: {match_state}")
                
        except Exception as e:
            print(f"Polling error: {e}")
            
        await asyncio.sleep(30)

@app.on_event("startup")
async def startup_event():
    asyncio.create_task(polling_task())

@app.get("/status")
def get_status():
    return {
        "status": "running",
        "match_state": match_state,
        "latest_recommendation": latest_recommendation,
        "processed_events": list(processed_events)
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
