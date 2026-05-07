# IPL AI-Fan-Zone 🚀

A real-time AI Meme & Commentary Dashboard for IPL cricket matches, powered by **Gemini 2.0 Flash**, React, and Firebase.

## Setup Instructions

### 1. Prerequisites
- Node.js v18+
- Firebase project configured with Realtime Database and Firestore
- Google Cloud Project with Gemini API enabled
- RapidAPI account (for Cricbuzz endpoints)

### 2. Environment Variables
1. Copy `.env.example` to `.env` in the root folder.
2. Fill out all the necessary variables.
3. In `frontend/`, create a `.env` file containing exactly:
```
VITE_FIREBASE_CONFIG='{ "apiKey": "...", "authDomain": "...", "databaseURL": "...", "projectId": "...", "storageBucket": "...", "messagingSenderId": "...", "appId": "..." }'
```

### 3. Local Development

**Terminal 1 (Frontend):**
```bash
cd frontend
npm install
npm run dev
```

**Terminal 2 (Mock Poller & Database Seeding):**
To see the app working without live API hits, you can seed mock events into your Firebase db. Ensure your Service Account JSON is exported in your environment.
```bash
cd functions
npm install
node test/seedFirebase.js
```

**Alternatively, Run the Actual Poller Locally:**
```bash
cd functions
npm install
node src/poller.js
```
*Note: Make sure your `.env` contains `FIREBASE_CONFIG_JSON` and `RAPID_API_KEY`.*

### 4. Deployment
To deploy functions and hosting to Firebase:
```bash
npm install -g firebase-tools
firebase login
firebase use --add
# Choose your project
npm run build --prefix frontend
firebase deploy
```

## Architecture
- **State Management:** Cloud Functions compare current Cricbuzz data vs. Firestore state. On delta increase in wickets or runs (>=4), a trigger fires.
- **AI Processing:** Uses Gemini AI for sentiment rating, persona text generation (Harsha/GenZ), and meme captions. Results are saved to Realtime Database.
- **Frontend Dashboard:** A React app that subscribes directly to Realtime Database and renders animated UI panels (using Framer Motion & TailwindCSS).

## License

This project is open-source and available under the terms of the MIT License.
