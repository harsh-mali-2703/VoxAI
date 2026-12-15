
from pathlib import Path
import wave

from piper import PiperVoice

BASE_DIR = Path(__file__).resolve().parent

MODEL_PATH = BASE_DIR / "voices" / "hi_IN-pratham-medium.onnx"

OUTPUT_PATH = BASE_DIR / "hindi_test.wav"


def generate_speech(text: str):
    print("Loading Hindi Piper voice...")

    voice = PiperVoice.load(str(MODEL_PATH))

    print("Generating Hindi speech...")

    with wave.open(str(OUTPUT_PATH), "wb") as wav_file:
        voice.synthesize_wav(text, wav_file)

    print(f"Hindi speech generated: {OUTPUT_PATH}")


if __name__ == "__main__":
    text = "नमस्ते! मैं VoxAI हूँ। आज मैं आपकी कैसे मदद कर सकता हूँ?"

    generate_speech(text)
