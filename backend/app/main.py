
import httpx
import os
import tempfile
import io
import wave

from pathlib import Path
from typing import Literal

from fastapi import (
    FastAPI,
    HTTPException,
    UploadFile,
    File,
    Form,
    Response
)

from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from faster_whisper import WhisperModel
from piper import PiperVoice

from langchain_core.messages import HumanMessage, AIMessage

from app.config import settings
from app.agent.graph import voxai_graph


# ==============================
# FASTAPI APPLICATION
# ==============================

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Multilingual AI Personal Voice Assistant"
)


# ==============================
# FRONTEND CONNECTION
# ==============================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==============================
# DIRECTORY CONFIGURATION
# ==============================

BASE_DIR = Path(__file__).resolve().parent.parent


# ==============================
# MULTILINGUAL TEXT TO SPEECH
# ==============================

VOICE_MODELS = {
    "English": BASE_DIR / "voices" / "en_US-lessac-medium.onnx",
    "Hindi": BASE_DIR / "voices" / "hi_IN-pratham-medium.onnx",
    "Gujarati": BASE_DIR / "voices" / "gu_IN-google-medium.onnx",
}

# Load each voice once when the backend starts.
tts_voices = {}

for language, model_path in VOICE_MODELS.items():

    if not model_path.exists():
        raise FileNotFoundError(
            f"{language} voice model not found: {model_path}"
        )

    tts_voices[language] = PiperVoice.load(str(model_path))


class TTSRequest(BaseModel):
    text: str
    language: str = "English"



# ==============================
# FASTER-WHISPER MODEL
# ==============================

whisper_model = WhisperModel(
    settings.WHISPER_MODEL,
    device=settings.WHISPER_DEVICE,
    compute_type=settings.WHISPER_COMPUTE_TYPE,
    cpu_threads=4,
    num_workers=1
)
# ==============================
# CHAT REQUEST STRUCTURE
# ==============================

class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class ChatRequest(BaseModel):
    message: str
    language: str = "English"
    history: list[ChatMessage] = Field(default_factory=list)


# ==============================
# HOME ROUTE
# ==============================

@app.get("/")
def home():

    return {
        "message": "Welcome to VoxAI",
        "status": "running"
    }


# ==============================
# HEALTH CHECK
# ==============================

@app.get("/health")
def health_check():

    return {
        "status": "healthy",
        "application": "VoxAI"
    }


# ==============================
# AI CHAT WITH LANGGRAPH
# ==============================

@app.post("/chat")
async def chat(request: ChatRequest):

    user_message = request.message.strip()

    if not user_message:

        return {
            "success": False,
            "reply": "Please enter a message."
        }

    try:

        # =================================
        # 1. CONVERT CONVERSATION HISTORY
        # =================================

        conversation_messages = []

        # Keep the latest 20 previous messages.
        for message in request.history[-20:]:

            content = message.content.strip()

            if not content:
                continue

            # Convert frontend messages into
            # LangChain message objects.

            if message.role == "user":

                conversation_messages.append(
                    HumanMessage(
                        content=content[:4000]
                    )
                )

            elif message.role == "assistant":

                conversation_messages.append(
                    AIMessage(
                        content=content[:4000]
                    )
                )

        # =================================
        # 2. ADD CURRENT USER MESSAGE
        # =================================

        conversation_messages.append(
            HumanMessage(
                content=user_message
            )
        )

        # =================================
        # 3. INVOKE LANGGRAPH AGENT
        # =================================

        print("VOXAI: Starting LangGraph agent")

        result = await voxai_graph.ainvoke(
            {
                "messages": conversation_messages,
                "language": request.language
            },
            config={
                "recursion_limit": 10
            }
        )

        # =================================
        # 4. EXTRACT FINAL AI RESPONSE
        # =================================

        final_message = result["messages"][-1]

        ai_reply = final_message.content

        # Handle responses containing multiple content blocks.
        if isinstance(ai_reply, list):

            text_parts = []

            for block in ai_reply:

                if isinstance(block, dict):

                    if block.get("type") == "text":
                        text_parts.append(
                            block.get("text", "")
                        )

            ai_reply = "\n".join(text_parts)

        ai_reply = str(ai_reply).strip()

        if not ai_reply:

            raise HTTPException(
                status_code=502,
                detail="The AI returned an empty response."
            )

        print("VOXAI: LangGraph response generated")

        # =================================
        # 5. RETURN RESPONSE TO FRONTEND
        # =================================

        return {
            "success": True,
            "reply": ai_reply,
            "language": request.language
        }

    except HTTPException:
        raise

    except httpx.ConnectError:

        raise HTTPException(
            status_code=503,
            detail=(
                "Unable to connect to the Groq API. "
                "Please check your GROQ_API_KEY and internet connection."
            )
        )

    except httpx.TimeoutException:

        raise HTTPException(
            status_code=504,
            detail=(
                "The AI model took too long to respond. "
                "Please try again."
            )
        )

    except Exception as e:

        print(
            "VOXAI LANGGRAPH ERROR:",
            type(e).__name__,
            str(e)
        )

        raise HTTPException(
            status_code=500,
            detail="VoxAI agent failed. Please try again."
        )


# ==============================
# SPEECH TO TEXT
# ==============================

@app.post("/transcribe")
def transcribe_audio(
    audio: UploadFile = File(...),
    language: str = Form("English")
):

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

    temp_path = None

    try:

        # Read uploaded audio.
        audio_data = audio.file.read()

        if not audio_data:

            raise HTTPException(
                status_code=400,
                detail="Uploaded audio file is empty."
            )

        # Limit upload size to 25 MB.
        if len(audio_data) > 25 * 1024 * 1024:

            raise HTTPException(
                status_code=413,
                detail="Audio file is too large. Maximum size is 25 MB."
            )

        # Save audio temporarily.
        suffix = os.path.splitext(
            audio.filename or ""
        )[1] or ".webm"

        with tempfile.NamedTemporaryFile(
            suffix=suffix,
            delete=False
        ) as temp_file:

            temp_path = temp_file.name
            temp_file.write(audio_data)

        # Transcribe audio using Faster-Whisper.
        segments, info = whisper_model.transcribe(
            temp_path,
            language=selected_language,
            task="transcribe",
            beam_size=5,
            vad_filter=True,
            condition_on_previous_text=False
        )

        transcript = " ".join(
            segment.text.strip()
            for segment in segments
        ).strip()

        return {
            "success": True,
            "transcript": transcript,
            "language": info.language
        }

    except HTTPException:
        raise

    except Exception as e:

        print(
            "WHISPER ERROR:",
            type(e).__name__,
            str(e)
        )

        raise HTTPException(
            status_code=500,
            detail="Audio transcription failed."
        )

    finally:

        if temp_path and os.path.exists(temp_path):
            os.remove(temp_path)

        audio.file.close()


# ==============================
# TEXT TO SPEECH
# ==============================

@app.post("/speak")
def generate_speech(request: TTSRequest):

    text = request.text.strip()

    if not text:

        raise HTTPException(
            status_code=400,
            detail="Text cannot be empty."
        )

    if len(text) > 2000:

        raise HTTPException(
            status_code=400,
            detail="Text cannot exceed 2000 characters."
        )

    # Select voice based on dashboard language.
    voice = tts_voices.get(request.language)

    if voice is None:

        raise HTTPException(
            status_code=400,
            detail=f"TTS is not available for {request.language} yet."
        )

    try:

        audio_buffer = io.BytesIO()

        with wave.open(audio_buffer, "wb") as wav_file:
            voice.synthesize_wav(text, wav_file)

        audio_bytes = audio_buffer.getvalue()

        return Response(
            content=audio_bytes,
            media_type="audio/wav",
            headers={
                "Content-Disposition":
                    'inline; filename="voxai_response.wav"'
            }
        )

    except Exception as e:

        print(
            "TTS ERROR:",
            type(e).__name__,
            str(e)
        )

        raise HTTPException(
            status_code=500,
            detail="Speech generation failed."
        )
