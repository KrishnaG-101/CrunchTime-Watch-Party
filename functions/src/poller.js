require('dotenv').config({ path: '../.env' }); // For local execution
const axios = require('axios');
const cron = require('node-cron');
const { db, rtdb } = require('./firebaseAdmin');
const { triggerGeminiAnalysis } = require('./geminiHandler');

const RAPID_API_KEY = process.env.RAPID_API_KEY;

// Base headers
const headers = {
  'Content-Type': 'application/json',
  'X-RapidAPI-Key': RAPID_API_KEY || 'your_rapid_api_key_here',
  'X-RapidAPI-Host': 'cricbuzz-cricket.p.rapidapi.com'
};

async function getLiveIPLMatchId() {
  try {
    const res = await axios.request({
      method: 'GET',
      url: 'https://cricbuzz-cricket.p.rapidapi.com/matches/v1/live',
      headers
    });
    
    // Navigate the robust Cricbuzz JSON tree to find the active IPL match
    let iplMatchId = null;
    
    if (res.data && res.data.typeMatches) {
      for (const typeMatch of res.data.typeMatches) {
        if (typeMatch.seriesMatches) {
          for (const seriesObj of typeMatch.seriesMatches) {
             // API sometimes places it under seriesAdWrapper or directly under seriesMatches
             const wrapper = seriesObj.seriesAdWrapper || seriesObj;
             const sName = wrapper.seriesName || "";
             
             if (sName.toLowerCase().includes('indian premier league') || /\bipl\b/i.test(sName)) {
                if (wrapper.matches && wrapper.matches.length > 0) {
                   iplMatchId = wrapper.matches[0].matchInfo?.matchId;
                   break;
                }
             }
          }
        }
        if (iplMatchId) break;
      }
    }

    // Fallback: search raw JSON for IPL proximity if structure changed slightly
    if (!iplMatchId) {
       const jsonStr = JSON.stringify(res.data);
       const idx = jsonStr.toLowerCase().indexOf('indian premier league');
       if (idx !== -1) {
           const sliced = jsonStr.substring(idx, idx + 800); // Look ahead for the nearest match ID
           const matchMatchId = sliced.match(/"matchId":\s*(\d+)/);
           if (matchMatchId && matchMatchId[1]) {
               iplMatchId = matchMatchId[1];
           }
       }
    }
    
    if (iplMatchId) {
      return iplMatchId;
    } else {
      console.warn("No active Indian Premier League match found currently.");
    }
  } catch (error) {
    console.warn("Failed to fetch live matches:", error.message);
  }
  return null;
}

async function getScorecardAndCommentary(matchId) {
  try {
    const [scRes, commRes] = await Promise.all([
      axios.request({ method: 'GET', url: `https://cricbuzz-cricket.p.rapidapi.com/mcenter/v1/${matchId}/hscard`, headers }),
      axios.request({ method: 'GET', url: `https://cricbuzz-cricket.p.rapidapi.com/mcenter/v1/${matchId}/hcomm`, headers }).catch(() => ({ data: null }))
    ]);

    const scData = scRes.data || {};
    const commData = commRes.data || {};

    // Extract commentary array securely
    let commentaries = [];
    try {
      if (commData.commentaryList) {
         commentaries = commData.commentaryList.map(c => ({
            id: c.timestamp || c.commText?.substring(0, 15) || Math.random().toString(),
            text: (c.commText || "Ball bowled.").replace(/\\n/g, ' '),
            over: c.overNumber
         }));
      } else {
         const comments = JSON.stringify(commData).match(/"commtxt":\s*"([^"]+)"/g);
         if (comments && comments.length > 0) {
           commentaries = comments.map(c => {
               const text = c.replace(/"commtxt":\s*"/, '').replace(/"$/, '').substring(0, 250);
               return { id: text.substring(0, 20), text, over: null };
           });
         }
      }
    } catch(e) {}
    
    let lastBallText = commentaries.length > 0 ? commentaries[0].text : "Another ball bowled.";

    // Extract score
    let score = 0, wickets = 0, currentOver = 0, status = "In Progress";
    let team1 = "Batting", team2 = "Bowling";
    
    try {
      if (scData?.scorecard && scData.scorecard.length > 0) {
         // Grab the active/latest innings
         const inns = scData.scorecard[scData.scorecard.length - 1];
         score = inns.score || 0;
         wickets = inns.wickets || 0;
         currentOver = inns.overs || 0;
         
         if (inns.batteamsname) team1 = inns.batteamsname;
         
         // Extract current batsmen and bowler if available
         if (inns.batteam && inns.batteam.batsman) {
            const activeBatsman = inns.batteam.batsman.find(b => !b.outDesc || b.outDesc === "batting");
            if (activeBatsman) team1 += ` (${activeBatsman.name} batting)`;
         }
      }
      if (scData?.status) {
         status = scData.status;
      }
    } catch(e) {}

    return {
      matchId,
      wickets,
      score,
      currentOver,
      lastBallText,
      status,
      team1,
      team2,
      commentaries
    };
  } catch (error) {
      console.warn("API parsing Error:", error.message);
      return null;
  }
}

let simState = {
  score: 110,
  wickets: 2,
  currentOver: 12.5,
  commIdCounter: 1,
  history: []
};

async function getSimulatedMatchData() {
  // Advance the over naturally
  simState.currentOver = Math.round((simState.currentOver + 0.1) * 10) / 10;
  if (simState.currentOver - Math.floor(simState.currentOver) >= 0.6) {
     simState.currentOver = Math.floor(simState.currentOver) + 1.0;
  }
  
  const isWicket = Math.random() > 0.85;
  const runs = isWicket ? 0 : [0, 1, 2, 4, 6][Math.floor(Math.random() * 5)];
  if (isWicket && simState.wickets < 10) simState.wickets++;
  simState.score += runs;
  
  const texts = [
     `Good length delivery, driven beautifully for ${runs} runs.`,
     `Short ball, pulled away for ${runs}! Absolute power.`,
     `Slower ball deceives the batsman, dot ball.`,
     "Pushed down the ground for a quick single.",
     "Oh wait, rain drops are falling, umpires are having a chat."
  ];
  let newText = isWicket ? "Edged and taken! A crucial breakthrough for the bowling side." : texts[Math.floor(Math.random() * texts.length)];
  
  // Force a timeout condition every so often for demonstration
  let status = "CSK batting";
  if (newText.includes('rain')) status = "Rain breaks play";
  else if (simState.currentOver === 13.0) status = "Strategic Timeout";

  simState.history.unshift({
     id: `sim_comm_${simState.commIdCounter++}`,
     text: newText,
     over: simState.currentOver
  });

  if (simState.history.length > 15) simState.history.pop();

  return {
    matchId: "SIM_IPL_2024",
    wickets: simState.wickets,
    score: simState.score,
    currentOver: simState.currentOver,
    lastBallText: newText,
    commentaries: [...simState.history],
    status: status,
    team1: "MI",
    team2: "CSK"
  };
}

async function fetchMatchData() {
  const matchId = await getLiveIPLMatchId();
  if (matchId) {
     const realData = await getScorecardAndCommentary(matchId);
     if (realData) return realData;
  }
  
  console.log("[FALLBACK] API Rate Limited or No IPL Match. Using Simulated Live Match Engine.");
  return await getSimulatedMatchData();
}

async function handleEvent(eventType, matchId, currentData) {
  console.log(`[EVENT] ${eventType} triggered on Match ${matchId}!`);
  
  const aiResults = await triggerGeminiAnalysis(eventType, currentData.lastBallText || `Score: ${currentData.score}/${currentData.wickets}`);
  
  const eventRef = rtdb.ref(`liveEvents/${matchId}`).push();
  await eventRef.set({
    type: eventType, // e.g., 'WICKET_EVENT', 'TIMEOUT_EVENT', 'TRIVIA_EVENT'
    timestamp: Date.now(),
    ball: `Over ${currentData.currentOver.toFixed(1)}`,
    ...aiResults
  });
  console.log(`[DB] Event written to liveEvents/${matchId}/${eventRef.key}`);
}

async function pollLiveMatch() {
  console.log("Polling match data...");
  const currentData = await fetchMatchData();
  
  if (!currentData) {
     console.log("No live match active right now.");
     return;
  }

  // Assign a static node so the UI is always listening to the current match
  const MATCH_ID = "LIVE"; 
  const stateRef = rtdb.ref(`matchState/${MATCH_ID}`);
  const stateSnap = await stateRef.once('value');
  let prevState = stateSnap.exists() ? stateSnap.val() : { wickets: 0, score: 0, lastCommId: null, status: "" };

  // Sync historical comments if new match
  if (!prevState.lastCommId && currentData.commentaries && currentData.commentaries.length > 0) {
     console.log("[SYNC] New match or fresh start detected. Syncing historical commentary...");
     // Process commentaries from oldest to newest (index 0 is newest)
     const history = currentData.commentaries.slice(0, 15).reverse();
     for (const comm of history) {
        const eventRef = rtdb.ref(`liveEvents/${MATCH_ID}`).push();
        await eventRef.set({
           type: 'COMMENTARY',
           timestamp: Date.now() - Math.random() * 10000, // staggered slightly
           ball: comm.over ? `Over ${comm.over}` : 'Past',
           harshaCommentary: comm.text, // Raw text to save Gemini Quota
           genZCommentary: comm.text,
           sentiment: 5
        });
     }
     currentData.lastCommId = currentData.commentaries[0].id;
  } else if (currentData.commentaries && currentData.commentaries.length > 0) {
     const latestId = currentData.commentaries[0].id;
     if (latestId !== prevState.lastCommId) {
        console.log("[SYNC] New commentary detected!");
        await handleEvent('COMMENTARY', MATCH_ID, { ...currentData, lastBallText: currentData.commentaries[0].text });
        currentData.lastCommId = latestId;
     } else {
        currentData.lastCommId = prevState.lastCommId;
     }
  } else {
     currentData.lastCommId = prevState.lastCommId;
  }

  console.log(`[VITAL] Parsed => Score: ${currentData.score}/${currentData.wickets} (Over: ${currentData.currentOver}). Prev Score: ${prevState.score}/${prevState.wickets}.`);
  console.log(`[VITAL] Latest Comm: ${currentData.lastBallText.substring(0, 60)}...`);

  await rtdb.ref(`matchScore/${MATCH_ID}`).set({
    team1: currentData.team1,
    team2: currentData.team2,
    score1: `${currentData.score}/${currentData.wickets}`,
    score2: "Yet to bat",
    currentOver: currentData.currentOver.toFixed(1),
    status: currentData.status,
    updatedAt: Date.now()
  });

  // Delta checks
  let eventFired = false;
  
  // 1. Wicket Check
  if (currentData.wickets > prevState.wickets || (prevState.wickets === 0 && currentData.wickets > 0)) {
    await handleEvent('WICKET_EVENT', MATCH_ID, currentData);
    eventFired = true;
  }
  
  // 2. Boundary Check (simplistic check for testing: score jumped by >= 4)
  if (currentData.score - prevState.score >= 4 && !eventFired) {
    await handleEvent('BIG_HIT_EVENT', MATCH_ID, currentData);
    eventFired = true;
  }

  // 3. Strategic Timeout or Rain Break Check
  const statusLower = currentData.status ? currentData.status.toLowerCase() : "";
  const isBreak = statusLower.includes('rain') || statusLower.includes('timeout') || statusLower.includes('delay') || statusLower.includes('innings break');
  
  if (isBreak && prevState.status !== currentData.status) {
    await handleEvent('TIMEOUT_EVENT', MATCH_ID, currentData);
    eventFired = true;
  } else if ((currentData.currentOver === 6.0 || currentData.currentOver === 13.0) && prevState.currentOver !== currentData.currentOver) {
    await handleEvent('TIMEOUT_EVENT', MATCH_ID, currentData);
    eventFired = true;
  }

  // 4. Trivia/Poll generator (every 2 overs)
  if (!eventFired && Math.floor(currentData.currentOver) % 2 === 0 && Math.floor(currentData.currentOver) !== Math.floor(prevState.currentOver || 0)) {
     await handleEvent('TRIVIA_EVENT', MATCH_ID, currentData);
     eventFired = true;
  }

  // Update persistent state in Realtime DB
  await stateRef.set(currentData);
}

// Run as a scheduled cron if executed locally: `node src/poller.js`
if (require.main === module) {
  console.log("Starting local poller background process (every 60 seconds)...");
  // Run once immediately
  pollLiveMatch();
  // Schedule every 60 seconds to save RapidAPI quota
  cron.schedule('* * * * *', pollLiveMatch);
}

module.exports = {
  pollLiveMatch
};
