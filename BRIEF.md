# Project Brief: Impostor Game

Check RULES.md for information about how the rules of the game works, make sure to adapt to the Project Specific Game Rules.

## Tech stack
- Frontend : React + Vite + Tailwind CSS  →  /frontend
- Backend  : FastAPI + Python 3.11         →  main.py
- Realtime : FastAPI WebSockets
- AI       : Gemini API          →   Google GenAI SDK
- State    : In-memory Python dict         →  no database for now

## File layout
impostor-game/
├── main.py
├── requirements.txt
├── .env               ← GEMINI_API_KEY (gitignored)
├── .env.example
└── frontend/
    ├── package.json
    └── src/
        ├── App.jsx
        └── components/
