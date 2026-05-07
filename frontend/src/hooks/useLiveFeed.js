import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { triggerGeminiAnalysis } from '../utils/gemini';

const RAPID_API_KEY = import.meta.env.VITE_RAPID_API_KEY;

export function useLiveFeed(matchId) {
  const [events, setEvents] = useState(() => {
    const saved = localStorage.getItem('ipl_watch_party_events');
    return saved ? JSON.parse(saved) : [];
  });
  
  const prevStateRef = useRef(null);

  useEffect(() => {
    // Save to localStorage whenever events change
    localStorage.setItem('ipl_watch_party_events', JSON.stringify(events));
  }, [events]);

  useEffect(() => {
    let intervalId;

    async function pollData() {
      try {
        const currentData = await fetchMatchData();
        if (!currentData) return;

        // Save score to local storage
        localStorage.setItem('ipl_watch_party_score', JSON.stringify({
          team1: currentData.team1,
          team2: currentData.team2,
          score1: `${currentData.score}/${currentData.wickets}`,
          score2: "Yet to bat",
          currentOver: currentData.currentOver.toFixed(1),
          status: currentData.status,
          updatedAt: Date.now()
        }));
        
        // Dispatch custom event to notify other components (like LiveScoreHeader)
        window.dispatchEvent(new Event('score_updated'));

        const prevState = prevStateRef.current || { wickets: 0, score: 0, lastCommId: null, status: "" };
        let eventFired = false;
        
        // Handle new match / history sync
        if (!prevState.lastCommId && currentData.commentaries && currentData.commentaries.length > 0) {
           console.log("[SYNC] New match or fresh start detected. Syncing historical commentary...");
           const history = currentData.commentaries.slice(0, 15).reverse();
           const newEvents = history.map((comm, idx) => ({
             id: `hist_${Date.now()}_${idx}`,
             type: 'COMMENTARY',
             timestamp: Date.now() - Math.random() * 10000,
             ball: comm.over ? `Over ${comm.over}` : 'Past',
             harshaCommentary: comm.text,
             genZCommentary: comm.text,
             sentiment: 5
           }));
           setEvents(prev => [...newEvents, ...prev]);
           currentData.lastCommId = currentData.commentaries[0].id;
        } else if (currentData.commentaries && currentData.commentaries.length > 0) {
           const latestId = currentData.commentaries[0].id;
           if (latestId !== prevState.lastCommId) {
              console.log("[SYNC] New commentary detected!");
              await handleEvent('COMMENTARY', currentData);
              currentData.lastCommId = latestId;
           } else {
              currentData.lastCommId = prevState.lastCommId;
           }
        }

        // Wicket Check
        if (currentData.wickets > prevState.wickets || (prevState.wickets === 0 && currentData.wickets > 0)) {
          await handleEvent('WICKET_EVENT', currentData);
          eventFired = true;
        }
        
        // Boundary Check (score jumped by >= 4)
        if (currentData.score - prevState.score >= 4 && !eventFired) {
          await handleEvent('BIG_HIT_EVENT', currentData);
          eventFired = true;
        }

        // Strategic Timeout or Rain Break Check
        const statusLower = currentData.status ? currentData.status.toLowerCase() : "";
        const isBreak = statusLower.includes('rain') || statusLower.includes('timeout') || statusLower.includes('delay') || statusLower.includes('innings break');
        
        if (isBreak && prevState.status !== currentData.status) {
          await handleEvent('TIMEOUT_EVENT', currentData);
          eventFired = true;
        } else if ((currentData.currentOver === 6.0 || currentData.currentOver === 13.0) && prevState.currentOver !== currentData.currentOver) {
          await handleEvent('TIMEOUT_EVENT', currentData);
          eventFired = true;
        }

        // Trivia generator (every 2 overs)
        if (!eventFired && Math.floor(currentData.currentOver) % 2 === 0 && Math.floor(currentData.currentOver) !== Math.floor(prevState.currentOver || 0)) {
           await handleEvent('TRIVIA_EVENT', currentData);
        }

        prevStateRef.current = currentData;
      } catch (err) {
        console.error("Poller Error:", err);
      }
    }

    async function handleEvent(eventType, currentData) {
      const aiResults = await triggerGeminiAnalysis(eventType, currentData.lastBallText || `Score: ${currentData.score}/${currentData.wickets}`);
      
      const newEvent = {
        id: `ev_${Date.now()}`,
        type: eventType,
        timestamp: Date.now(),
        ball: `Over ${currentData.currentOver.toFixed(1)}`,
        ...aiResults
      };
      
      setEvents(prev => [newEvent, ...prev]);
    }

    // Run immediately, then every 60 seconds
    pollData();
    intervalId = setInterval(pollData, 60000);

    return () => clearInterval(intervalId);
  }, []);

  return events;
}

// SIMULATED ENGINE LOGIC

let simState = {
  score: 110,
  wickets: 2,
  currentOver: 12.5,
  commIdCounter: 1,
  history: []
};

async function getSimulatedMatchData() {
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
  if (!RAPID_API_KEY || RAPID_API_KEY === 'your_rapid_api_key_here') {
     return await getSimulatedMatchData();
  }

  try {
     const headers = {
       'X-RapidAPI-Key': RAPID_API_KEY,
       'X-RapidAPI-Host': 'cricbuzz-cricket.p.rapidapi.com'
     };
     const res = await axios.get('https://cricbuzz-cricket.p.rapidapi.com/matches/v1/live', { headers });
     let iplMatchId = null;
     
     if (res.data && res.data.typeMatches) {
        for (const typeMatch of res.data.typeMatches) {
           if (typeMatch.seriesMatches) {
              for (const seriesObj of typeMatch.seriesMatches) {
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

     if (iplMatchId) {
        const [scRes, commRes] = await Promise.all([
          axios.get(`https://cricbuzz-cricket.p.rapidapi.com/mcenter/v1/${iplMatchId}/hscard`, { headers }),
          axios.get(`https://cricbuzz-cricket.p.rapidapi.com/mcenter/v1/${iplMatchId}/hcomm`, { headers }).catch(() => ({ data: null }))
        ]);

        const scData = scRes.data || {};
        const commData = commRes.data || {};

        let commentaries = [];
        try {
          if (commData.commentaryList) {
             commentaries = commData.commentaryList.map(c => ({
                id: c.timestamp || Math.random().toString(),
                text: (c.commText || "Ball bowled.").replace(/\n/g, ' '),
                over: c.overNumber
             }));
          }
        } catch(e) {}
        
        let score = 0, wickets = 0, currentOver = 0, status = "In Progress";
        let team1 = "Batting", team2 = "Bowling";
        
        try {
          if (scData?.scorecard && scData.scorecard.length > 0) {
             const inns = scData.scorecard[scData.scorecard.length - 1];
             score = inns.score || 0;
             wickets = inns.wickets || 0;
             currentOver = inns.overs || 0;
             if (inns.batteamsname) team1 = inns.batteamsname;
          }
          if (scData?.status) status = scData.status;
        } catch(e) {}

        return {
          matchId: iplMatchId,
          wickets, score, currentOver,
          lastBallText: commentaries.length > 0 ? commentaries[0].text : "Another ball bowled.",
          status, team1, team2, commentaries
        };
     }
  } catch(e) {
     console.warn("API Error:", e.message);
  }

  return await getSimulatedMatchData();
}
