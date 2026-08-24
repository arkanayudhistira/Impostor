Everything is built. Here's the final file tree and what you need to do to run it:

---

## Final file structure

```
Impostor/
├── main.py                        ← FastAPI app (updated)
├── requirements.txt
├── .env                           ← add your GEMINI_API_KEY here
├── .env.example
├── railway.toml                   ← cloud deployment config
├── models/
│   └── game.py                    ← GameRoom, Player, enums
├── services/
│   ├── ai_service.py              ← 3 Gemini functions
│   └── game_service.py            ← all game logic + in-memory state
├── routers/
│   ├── rooms.py                   ← POST /api/rooms, /api/rooms/{code}/join
│   └── websocket.py               ← WS /ws/{code}/{player_id}
└── frontend/
    ├── package.json
    ├── vite.config.js             ← Tailwind v4 + dev proxy
    ├── index.html
    └── src/
        ├── main.jsx
        ├── App.jsx                ← phase-based screen switcher
        ├── index.css
        ├── context/
        │   └── GameContext.jsx    ← global state + WS + REST calls
        └── components/
            ├── HomeScreen.jsx
            ├── LobbyScreen.jsx
            ├── CategoryScreen.jsx
            ├── CardScreen.jsx
            ├── PlayingScreen.jsx
            ├── VotingScreen.jsx
            └── ResultsScreen.jsx
```

---

## To run locally (first time setup)

**1. Install Node.js** — [nodejs.org](https://nodejs.org) (LTS recommended). It's not currently installed.

**2. Set up Python backend:**
```cmd
cd "G:\My Drive\#Arkana\My Project\Impostor"
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
```
Then edit `.env` and add your `GEMINI_API_KEY`.

**3. Set up frontend:**
```cmd
cd frontend
npm install
```

**4. Run both servers for development:**

Terminal 1 (backend):
```cmd
python main.py
```

Terminal 2 (frontend, hot-reloading):
```cmd
cd frontend
npm run dev
```

Open `http://localhost:5173` on your phone's browser (while on the same WiFi). The Vite proxy forwards `/api` and `/ws` to FastAPI automatically during dev.

---

## To build for production / cloud deployment

```cmd
cd frontend && npm run build
cd ..
python main.py    ← now serves the built React app from localhost:8000
```

For Railway: push to GitHub → connect repo → add `GEMINI_API_KEY` env var → deploy.

Made changes.