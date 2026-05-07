require('dotenv').config({ path: '../.env' });
const { rtdb } = require('../src/firebaseAdmin');
const MATCH_ID = process.env.TARGET_MATCH_ID || "12345";

async function seed() {
  console.log("Seeding mock events into Firebase Realtime Database...");
  
  const events = [
    {
      type: "WICKET_EVENT",
      timestamp: Date.now() - 120000,
      ball: "Over 14.2",
      harshaCommentary: "A beautiful delivery that nips back in, completely deceiving the batsman. Truly poor footwork there.",
      genZCommentary: "Bro thought he was him but got totally cooked. Massive L-take.",
      memeTemplate: "Clown putting on makeup",
      memeCaption: "When you try to play a reverse sweep on the first ball",
      sentiment: 8
    },
    {
      type: "BIG_HIT_EVENT",
      timestamp: Date.now() - 60000,
      ball: "Over 14.5",
      harshaCommentary: "Oh what a majestic strike! He picked the length early and dispatched it rows back into the stands.",
      genZCommentary: "Absolute skibidi W rizz shot. He is literally the main character right now.",
      memeTemplate: "Chad Doge",
      memeCaption: "Hitting a 100m six effortlessly",
      sentiment: 10
    }
  ];

  for (const event of events) {
    const eventRef = rtdb.ref(`liveEvents/${MATCH_ID}`).push();
    await eventRef.set(event);
    console.log(`Seeded event: ${event.type}`);
  }

  // Set mock score
  await rtdb.ref(`matchScore/${MATCH_ID}`).set({
    team1: "MI",
    team2: "CSK",
    score1: "145/4",
    score2: "0/0",
    currentOver: "15.0",
    status: "MI batting",
    updatedAt: Date.now()
  });

  console.log("Seeding complete. Press Ctrl+C to exit.");
}

seed();
