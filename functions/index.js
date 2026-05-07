const functions = require('firebase-functions');
const { pollLiveMatch } = require('./src/poller');

// A Cloud Function scheduled to run every 5 minutes
exports.scheduledPoller = functions.pubsub.schedule('every 5 minutes').onRun(async (context) => {
  await pollLiveMatch();
  return null;
});

// Expose HTTP trigger for manual testing
exports.triggerPoller = functions.https.onRequest(async (req, res) => {
  await pollLiveMatch();
  res.send("Poll complete!");
});
