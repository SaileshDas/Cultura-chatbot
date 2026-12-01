# Cultura Chatbot — AI Cultural Guide & Travel Buddy for Karnataka

An interactive, voice-enabled **MERN stack** (MongoDB, Express, React, Node.js) AI companion designed to share the rich cultural heritage and hidden gems of Karnataka. Powered by Google Gemini with automatic key failover, persistent MongoDB storage, and optional Microsoft Edge TTS + Whisper STT voice support.

---

## 🌟 Key Features

### 🎯 Intelligence & Dual Modes
- **Cultural Guide**: Conversational expert on Karnataka's history, folklore, architecture, cuisine, and traditions, enriched with dynamic Wikipedia imagery.
- **Travel Planner**: Generates structured, personalized day-by-day Markdown table itineraries and interactive pre-trip checklists tailored to your saved traveler profile.
- **Gemini Key Failover**: Supports comma-separated Gemini API keys with automatic exponential backoff and multi-key failover (plus offline dev stub mode when no keys are configured).

### 🎤 Interactive Voice & Modern UI
- **Voice Input (STT)**:
  - **Whisper AI** (via Python voice server): High-accuracy speech-to-text supporting multiple languages including Kannada.
  - **Web Speech API Fallback**: Automatic browser-based speech recognition when the Python voice server is not configured.
- **Smart Narration (TTS)**:
  - Authentic Indian English accent (`en-IN-PrabhatNeural`) via Microsoft Edge TTS with dynamic speaking rate and markdown sanitization.
  - Automatic fallback to browser `speechSynthesis` with race-condition-safe stop controls.
- **MERN Persistence & Auth**:
  - JWT authentication with `bcryptjs` password hashing.
  - MongoDB (`mongoose`) persistence for user accounts, traveler preferences, and multi-session chat histories.
- **Glassmorphism UI**: Responsive React 19 + Tailwind CSS v4 interface with Markdown tables and interactive checkboxes.

---

## 🏗️ Architecture & Project Structure

```text
Cultura-chatbot/
├── api/
│   └── index.js              # Vercel serverless entry point wrapping Express app
├── backend/
│   ├── models/
│   │   ├── User.js           # Mongoose User & Traveler Profile schema
│   │   └── Chat.js           # Mongoose Chat & Message history schema
│   ├── test/                 # Native Node.js + MongoMemoryServer API test suites
│   ├── db.js                 # Cached MongoDB connection helper (Vercel-safe)
│   ├── prompts.js            # Cultural & Travel Planner system prompts
│   ├── server.js             # Express 5 REST API & Gemini integration
│   ├── tts_server.py         # Optional Python Flask server (Edge TTS + Whisper STT)
│   └── requirements.txt      # Python dependencies (pinned av>=11,<15 for Whisper)
├── frontend/
│   ├── public/               # Static assets & animated background
│   ├── src/
│   │   ├── context/          # AuthContext (JWT & API configuration)
│   │   └── pages/            # LandingPage & ChatPage
│   └── vite.config.js        # Vite config with /api proxy for local dev
├── .env.example              # Environment variable template
├── package.json              # Root scripts & Vercel Node dependencies
└── vercel.json               # Vercel build & SPA/API routing configuration
```

---

## 🚀 Local Setup

### 1. Prerequisites
- **Node.js** v18+ (v20/v22 recommended)
- **MongoDB** (a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster or local `mongod`)
- **Python 3.11 or 3.12** *(optional — only needed for Edge TTS & Whisper STT)*
- **Google Gemini API Keys** ([Google AI Studio](https://aistudio.google.com/apikey)) *(optional — runs in offline stub mode if omitted)*

### 2. Install Dependencies

From the `Cultura-chatbot/` root directory:

```powershell
# Install root dependencies (used by concurrently & Vercel)
npm install

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 3. Environment Configuration

Copy `.env.example` to `.env` in the `Cultura-chatbot/` root directory:

```powershell
cp .env.example .env
```

Edit `.env`:
```env
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/cultura-chatbot?retryWrites=true&w=majority
GEMINI_API_KEYS=your_primary_key,your_backup_key
JWT_SECRET=a-strong-random-secret

# Leave VITE_API_BASE empty for same-origin requests (Vite proxy locally & Vercel in production)
VITE_API_BASE=
VITE_TTS_BASE=http://localhost:5000
EDGE_TTS_VOICE=en-IN-PrabhatNeural
```

### 4. Optional: Python Voice Server (Edge TTS & Whisper STT)

```powershell
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

---

## 🛠️ Running Locally

1. **Start Backend + Frontend together** (from `Cultura-chatbot/`):
   ```powershell
   npm run dev
   ```
2. **Start Optional Python Voice Server** (in a separate terminal):
   ```powershell
   cd backend
   .\.venv\Scripts\Activate.ps1
   python tts_server.py
   ```

Open **http://localhost:5173** in your browser.

---

## 🧪 Running Tests

Run the full MERN verification suite (Backend API tests with `mongodb-memory-server`, Frontend ESLint, and Vite production build):

```powershell
npm test
```

To test the Python TTS/STT server:
```powershell
cd backend
.\.venv\Scripts\python test_tts_server.py
```

---

## ☁️ Deploying to Vercel

This repository is pre-configured for zero-friction deployment on **Vercel** via `vercel.json` and `api/index.js`:
- **Frontend**: Built from `frontend/dist` with SPA fallback routing so client routes like `/chat` work on direct reload.
- **Backend API**: Deployed as a Vercel Serverless Function at `/api/*` with cached MongoDB connections across warm invocations.
- **Health Check**: `GET /api/health` returns database connectivity and active AI mode.

### Deployment Steps

1. Push your clean repository to GitHub/GitLab/Bitbucket, or deploy via the Vercel CLI:
   ```bash
   npm i -g vercel
   vercel --prod
   ```
2. In **Vercel Project Settings → Environment Variables**, configure:
   - `MONGODB_URI` *(Required)* — Your MongoDB Atlas connection string (ensure Network Access allows `0.0.0.0/0` for Vercel serverless IPs).
   - `JWT_SECRET` *(Required)* — A strong random secret for signing JWTs.
   - `GEMINI_API_KEYS` *(Required for live AI)* — Comma-separated Gemini API keys.
   - `VITE_API_BASE` — Leave **unset/empty** so frontend requests use same-origin `/api/*`.
   - `VITE_TTS_BASE` *(Optional)* — URL of a separately hosted Python voice server (if omitted, the app automatically uses browser Web Speech APIs).

---

## 📜 License
MIT — Created for AI Cultural Exploration.
