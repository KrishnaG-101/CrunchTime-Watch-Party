const admin = require('firebase-admin');

// Ensure we don't initialize admin multiple times
if (!admin.apps.length) {
  // If running locally, you must set set process.env.FIREBASE_CONFIG_JSON
  // Or provide application default credentials.
  const serviceAccount = process.env.FIREBASE_CONFIG_JSON
    ? JSON.parse(process.env.FIREBASE_CONFIG_JSON)
    : undefined;

  admin.initializeApp(
    serviceAccount
      ? {
          credential: admin.credential.cert(serviceAccount),
          databaseURL: process.env.FIREBASE_DATABASE_URL || `https://${serviceAccount.project_id}-default-rtdb.firebaseio.com`,
        }
      : {
          // If deployed to cloud functions, defaults are often enough.
          // Still good to explicitly pass project id if known
          projectId: process.env.GOOGLE_CLOUD_PROJECT_ID,
        }
  );
}

const db = admin.firestore();
const rtdb = admin.database();

module.exports = { admin, db, rtdb };
