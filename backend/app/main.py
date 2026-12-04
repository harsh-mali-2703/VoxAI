
import httpx
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import os
import tempfile

from fastapi import UploadFile, File, Form
from faster_whisper import WhisperModel
from app.config import settings


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Multilingual AI Personal Voice Assistant"
)


# Frontend connection
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Home route
@app.get("/")
def home():
    return {
        "message": "Welcome to VoxAI",
        "status": "running"
    }


# Health check
@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "application": "VoxAI"
    }


# Chat request structure
class ChatRequest(BaseModel):
    message: str
    language: str = "English"


# AI Chat endpoint
@app.post("/chat")
async def chat(request: ChatRequest):

    user_message = request.message.strip()

    if not user_message:
        return {
            "success": False,
            "reply": "Please enter a message."
        }

    # Language instructions
    language_instructions = {
        "English": "Respond in English.",
        "Hindi": "Respond in Hindi.",
        "Gujarati": "Respond in Gujarati."
    }

    language_instruction = language_instructions.get(
        request.language,
        "Respond in English."
    )

    # Ollama API request
    payload = {
        "model": "llama3.2:3b",
        "messages": [
            {
                "role": "system",
                "content": (
                    "You are VoxAI, a helpful multilingual personal "
                    "voice assistant. Be friendly, clear and concise. "
                    + language_instruction
                )
            },
            {
                "role": "user",
                "content": user_message
            }
        ],
        "stream": False
    }

    try:
        async with httpx.AsyncClient(timeout=120.0) as client:
            response = await client.post(
                "http://localhost:11434/api/chat",
                json=payload
            )

            response.raise_for_status()
            result = response.json()

        ai_reply = result["message"]["content"]

        return {
            "success": True,
            "reply": ai_reply,
            "language": request.language
        }

    except httpx.ConnectError:
        raise HTTPException(
            status_code=503,
            detail="Cannot connect to Ollama. Please make sure Ollama is running."
        )

    except httpx.TimeoutException:
        raise HTTPException(
            status_code=504,
            detail="The AI model took too long to respond. Please try again."
        )

    except (httpx.HTTPStatusError, KeyError, ValueError) as e:
       print("VOXAI ERROR:", type(e).__name__, str(e))

       raise HTTPException(
         status_code=502,
         detail=f"AI generation error: {type(e).__name__}: {str(e)}"
    )
# Faster-Whisper model
whisper_model = WhisperModel(
    "base",
    device="cpu",
    compute_type="int8"
)

@app.post("/transcribe")
def transcribe_audio(
    audio: UploadFile = File(...),
    language: str = Form("English")
):
    # Supported languages
    language_codes = {
        "English": "en",
        "Hindi": "hi",
        "Gujarati": "gu"
    }

    selected_language = language_codes.get(language)

    if not selected_language:
        raise HTTPException(
            status_code=400,
            detail="Unsupported language."
        )

    # Validate audio file
    if not audio.content_type or not audio.content_type.startswith("audio/"):
        raise HTTPException(
            status_code=400,
            detail="Please upload a valid audio file."
        )

    temp_path = None

    try:
        # Save uploaded audio temporarily
        suffix = os.path.splitext(audio.filename or "")[1] or ".webm"

        with tempfile.NamedTemporaryFile(
            suffix=suffix,
            delete=False
        ) as temp_file:
            temp_path = temp_file.name
            temp_file.write(audio.file.read())

        # Convert speech into text
        segments, info = whisper_model.transcribe(
            temp_path,
            language=selected_language,
            beam_size=5,
            vad_filter=True
        )

        # Collect transcription segments
        transcript = " ".join(
            segment.text.strip()
            for segment in segments
        ).strip()

        return {
            "success": True,
            "transcript": transcript,
            "language": info.language
        }

    except Exception as e:
        print("WHISPER ERROR:", type(e).__name__, str(e))

        raise HTTPException(
            status_code=500,
            detail="Audio transcription failed."
        )

    finally:
        if temp_path and os.path.exists(temp_path):
            os.remove(temp_path)

        audio.file.close()