const axios = require('axios');
const fs = require('fs');
require('dotenv').config({ path: '../.env' });

async function run() {
  const headers = {
    'X-RapidAPI-Key': process.env.RAPID_API_KEY,
    'X-RapidAPI-Host': 'cricbuzz-cricket.p.rapidapi.com'
  };
  
  try {
      const res = await axios.get('https://cricbuzz-cricket.p.rapidapi.com/matches/v1/recent', { headers });
      const jsonStr = JSON.stringify(res.data);
      
      // Let's use the explicit target match ID logic exactly like poller.js
      let iplMatchId = null;
      if (res.data && res.data.typeMatches) {
        for (const typeMatch of res.data.typeMatches) {
          if (typeMatch.seriesMatches) {
            for (const seriesObj of typeMatch.seriesMatches) {
               const wrapper = seriesObj.seriesAdWrapper || seriesObj;
               const sName = wrapper.seriesName || "";
               if (sName.toLowerCase().includes('indian premier league') || sName.toLowerCase().includes('ipl')) {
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
      
      if (!iplMatchId) {
          const m = jsonStr.match(/"matchId":\s*(\d+)/);
          if (m) iplMatchId = m[1];
      }

      console.log("Extracted matchId:", iplMatchId);
      if (iplMatchId) {
          const scRes = await axios.get(`https://cricbuzz-cricket.p.rapidapi.com/mcenter/v1/${iplMatchId}/hscard`, { headers });
          console.log("Hscard top-level keys:", Object.keys(scRes.data));
          fs.writeFileSync('debug_hscard.json', JSON.stringify(scRes.data, null, 2));

          const commRes = await axios.get(`https://cricbuzz-cricket.p.rapidapi.com/mcenter/v1/${iplMatchId}/hcomm`, { headers });
          console.log("Hcomm top-level keys:", Object.keys(commRes.data));
          fs.writeFileSync('debug_hcomm.json', JSON.stringify(commRes.data, null, 2));
          console.log("Files written.");
      }
  } catch(e) {
      console.error(e.message);
  }
}
run();
