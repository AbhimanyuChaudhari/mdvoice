# MedVoice 🎙️
### AI-Powered Pharmaceutical Pronunciation Trainer

> Built as a technical demo for [SynthioLabs](https://synthiolabs.com) — solving one of their stated engineering challenges: real-time voice evaluation for complex medical terminology.

---

## The Problem

Pharmaceutical sales reps must pronounce complex drug names correctly in front of physicians. A mispronounced drug name erodes credibility instantly. Traditional training is slow, expensive, and not scalable.

**MedVoice solves this with a real-time AI voice evaluation loop:**
- Say the drug name
- Get an instant score, syllable breakdown, and actionable feedback
- Repeat until you nail it

---

## Demo

https://github.com/user-attachments/assets/placeholder

> Select a drug → Record yourself → Get instant AI feedback

---

## How It Works

```
Browser mic → MediaRecorder (WebM) → FastAPI backend
    → ffmpeg (WebM to MP3) → Groq Whisper (transcription)
    → Groq Llama 3.3 70B (pronunciation scoring)
    → JSON response → React UI
```

1. **Record** - Browser captures audio via `MediaRecorder` API
2. **Convert** - ffmpeg converts WebM to 16kHz mono MP3 for clean transcription
3. **Transcribe** - Groq Whisper `large-v3-turbo` converts speech to text
4. **Score** - Llama 3.3 70B evaluates pronunciation accuracy against phonetic targets and returns structured JSON with score, feedback, and tips
5. **Display** - React renders score (0–100), syllable breakdown, what you said vs correct, and a coaching tip

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18, Vite, MediaRecorder API |
| Backend | Python, FastAPI |
| Audio Processing | ffmpeg (WebM → MP3 conversion) |
| Transcription | Groq Whisper `large-v3-turbo` |
| Scoring & Feedback | Groq Llama 3.3 70B |
| Deployment | Render (backend) + Vercel (frontend) |

---

## Drug Terms Included (15)

| Category | Terms |
|----------|-------|
| Oncology | pembrolizumab, trastuzumab, bevacizumab, nivolumab, ipilimumab |
| Biologic | adalimumab, ustekinumab, secukinumab, dupilumab |
| Diabetes | semaglutide, liraglutide, empagliflozin |
| Cardiology | apixaban, rivaroxaban, atorvastatin |

---

## Run Locally

### Prerequisites
- Python 3.9+
- Node.js 18+
- ffmpeg installed (`winget install ffmpeg` on Windows, `brew install ffmpeg` on Mac)
- Groq API key (free at [console.groq.com](https://console.groq.com))

### Backend
```bash
cd backend
python -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt

# Create .env file
echo "GROQ_API_KEY=your_key_here" > .env

uvicorn main:app --reload --port 8000
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173**

---

## Deploy

### Backend → Render
1. New Web Service → connect GitHub repo
2. Root directory: `backend`
3. Build command: `pip install -r requirements.txt`
4. Start command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
5. Add env var: `GROQ_API_KEY`

### Frontend → Vercel
1. New Project → import GitHub repo
2. Root directory: `frontend`
3. Update `const API` in `src/App.jsx` to your Render URL
4. Deploy

---

## Project Structure

```
medvoice/
├── backend/
│   ├── main.py           # FastAPI app — /terms, /evaluate endpoints
│   ├── requirements.txt
│   └── .env              # GROQ_API_KEY (never commit)
├── frontend/
│   ├── src/
│   │   ├── App.jsx       # Main React component
│   │   ├── main.jsx      # Entry point
│   │   └── index.css     # Global styles + CSS variables
│   ├── index.html
│   ├── package.json
│   └── vite.config.js    # Vite + proxy config
├── .gitignore
└── README.md
```

---

## Why This Exists

SynthioLabs listed *"voice evals for pronunciation of complex medical terms"* as an open engineering challenge. This is a working implementation of that end to end, production-ready, deployable in minutes.

The same architecture generalizes to:
- Evaluating medical reps on patient explanation scripts
- Training HCPs on clinical trial data pronunciation
- Real-time compliance checking for recorded calls

---

## Built By

**Abhimanyu Chaudhari**
[Portfolio](https://abhimanyu-chaudhari.vercel.app) · [LinkedIn](https://linkedin.com/in/abhimanyu-chaudhari16) · [GitHub](https://github.com/AbhimanyuChaudhari)
