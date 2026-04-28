from fastapi import FastAPI, File, UploadFile, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import os, tempfile, json, subprocess
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="MedVoice Eval API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

client = Groq(api_key=os.getenv("GROQ_API_KEY"))

MEDICAL_TERMS = [
    {"term": "adalimumab", "phonetic": "ah-DAL-ih-myoo-mab", "category": "Biologic"},
    {"term": "pembrolizumab", "phonetic": "pem-broe-LIZ-oo-mab", "category": "Oncology"},
    {"term": "trastuzumab", "phonetic": "tras-TOO-zoo-mab", "category": "Oncology"},
    {"term": "bevacizumab", "phonetic": "beh-vah-SIZ-oo-mab", "category": "Oncology"},
    {"term": "nivolumab", "phonetic": "nih-VOL-yoo-mab", "category": "Oncology"},
    {"term": "ipilimumab", "phonetic": "ip-ih-LIM-yoo-mab", "category": "Oncology"},
    {"term": "ustekinumab", "phonetic": "us-teh-KIN-yoo-mab", "category": "Biologic"},
    {"term": "secukinumab", "phonetic": "sek-yoo-KIN-yoo-mab", "category": "Biologic"},
    {"term": "dupilumab", "phonetic": "doo-PIL-yoo-mab", "category": "Biologic"},
    {"term": "apixaban", "phonetic": "ah-PIX-ah-ban", "category": "Cardiology"},
    {"term": "rivaroxaban", "phonetic": "ri-vah-ROX-ah-ban", "category": "Cardiology"},
    {"term": "empagliflozin", "phonetic": "em-pah-gli-FLOE-zin", "category": "Diabetes"},
    {"term": "semaglutide", "phonetic": "sem-ah-GLOO-tide", "category": "Diabetes"},
    {"term": "liraglutide", "phonetic": "lir-ah-GLOO-tide", "category": "Diabetes"},
    {"term": "atorvastatin", "phonetic": "ah-TOR-vah-sta-tin", "category": "Cardiology"},
]


@app.get("/")
def root():
    return {"status": "MedVoice API running"}


@app.get("/terms")
def get_terms():
    return MEDICAL_TERMS


@app.post("/evaluate")
async def evaluate(
    audio: UploadFile = File(...),
    term: str = Form(...),
    phonetic: str = Form(...),
):
    with tempfile.NamedTemporaryFile(suffix=".webm", delete=False) as tmp:
        tmp.write(await audio.read())
        tmp_path = tmp.name

    mp3_path = tmp_path.replace(".webm", ".mp3")

    try:
        print(f"[DEBUG] Audio size: {os.path.getsize(tmp_path)} bytes")
        print(f"[DEBUG] Target term: {term}")

        # Convert to mp3 with ffmpeg
        ffmpeg_result = subprocess.run(
            ["ffmpeg", "-y", "-i", tmp_path, "-ar", "16000", "-ac", "1", "-af", "volume=3.0", "-b:a", "64k", mp3_path],
            capture_output=True, text=True
        )
        print(f"[DEBUG] ffmpeg exit code: {ffmpeg_result.returncode}")

        if ffmpeg_result.returncode == 0 and os.path.exists(mp3_path):
            send_path = mp3_path
            send_name = "recording.mp3"
            print(f"[DEBUG] Sending mp3, size: {os.path.getsize(mp3_path)} bytes")
        else:
            print(f"[DEBUG] ffmpeg failed — is ffmpeg installed? Run: winget install ffmpeg")
            print(f"[DEBUG] ffmpeg stderr: {ffmpeg_result.stderr[-300:]}")
            send_path = tmp_path
            send_name = "recording.webm"

        with open(send_path, "rb") as f:
            transcription = client.audio.transcriptions.create(
                file=(send_name, f.read()),
                model="whisper-large-v3-turbo",
                response_format="text",
                language="en",
            )

        spoken = transcription.strip().lower()
        print(f"[DEBUG] Whisper transcribed: '{spoken}'")

        prompt = f"""You are a strict but fair medical pronunciation evaluator for pharmaceutical sales reps.

Target drug name: "{term}"
Correct phonetic pronunciation: "{phonetic}"
What the rep said (transcribed by Whisper): "{spoken}"

Respond ONLY with a valid JSON object, no markdown, no extra text:

{{
  "score": <integer 0-100>,
  "spoken": "<exactly what they said>",
  "correct": "{term}",
  "phonetic": "{phonetic}",
  "verdict": "<one of: Excellent | Good | Needs Work | Incorrect>",
  "feedback": "<1-2 sentences of specific, actionable feedback>",
  "syllable_breakdown": "<e.g. ah · DAL · ih · myoo · mab>",
  "tip": "<one concrete tip to improve>"
}}

Scoring:
- 90-100: Near-perfect, physician would not notice any error
- 70-89: Good, minor accent or stress issues
- 50-69: Recognizable but notable mispronunciation
- 0-49: Significant error, would confuse a physician

Be strict. Pharma reps must pronounce these correctly in front of physicians."""

        response = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[{"role": "user", "content": prompt}],
            temperature=0.1,
            max_tokens=400,
        )

        raw = response.choices[0].message.content.strip()
        result = json.loads(raw)
        return JSONResponse(result)

    except json.JSONDecodeError:
        return JSONResponse({"error": "Failed to parse AI response"}, status_code=500)
    except Exception as e:
        return JSONResponse({"error": str(e)}, status_code=500)
    finally:
        if os.path.exists(tmp_path):
            os.unlink(tmp_path)
        if os.path.exists(mp3_path):
            os.unlink(mp3_path)