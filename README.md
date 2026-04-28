# MedVoice — Pharmaceutical Pronunciation Trainer

AI-powered voice evaluation for medical field reps. Built as a demo for SynthioLabs.

## What it does

1. Select a complex drug name (adalimumab, pembrolizumab, semaglutide, etc.)
2. Click record and pronounce it
3. Get an instant AI evaluation — score out of 100, syllable breakdown, specific feedback, and a tip to improve

## Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | React 18 + Vite |
| Backend | FastAPI (Python) |
| Transcription | Groq Whisper large-v3-turbo |
| Scoring | Groq Llama 3.3 70B |

## Run Locally

### Backend
```bash
cd backend
pip install -r requirements.txt
# Add your GROQ_API_KEY to .env
uvicorn main:app --reload --port 8000
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173

## Deploy

- **Backend:** Railway or Render (add `GROQ_API_KEY` as env var)
- **Frontend:** Vercel (update `API` const in `App.jsx` to your backend URL)

## Drug Terms Included

15 terms across Oncology, Biologics, Diabetes, and Cardiology — including adalimumab, pembrolizumab, semaglutide, trastuzumab, and more.

---

Built by Abhimanyu Chaudhari · [Portfolio](https://abhimanyu-chaudhari.vercel.app)
