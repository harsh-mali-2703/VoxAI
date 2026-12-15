
from pathlib import Path
import wave
from piper import PiperVoice


# Get the backend directory
BASE_DIR = Path(__file__).resolve().parent

# Gujarati voice model path
MODEL_PATH = BASE_DIR / "voices" / "gu_IN-google-medium.onnx"

# Output audio file
OUTPUT_PATH = BASE_DIR / "gujarati_test.wav"


def generate_speech(text: str):
    if not MODEL_PATH.exists():
        raise FileNotFoundError(
            f"Gujarati voice model not found: {MODEL_PATH}"
        )

    print("Loading Gujarati Piper voice...")

    voice = PiperVoice.load(str(MODEL_PATH))

    print("Generating Gujarati speech...")

    with wave.open(str(OUTPUT_PATH), "wb") as wav_file:
        voice.synthesize_wav(text, wav_file)

    print(f"Gujarati speech generated: {OUTPUT_PATH}")


if __name__ == "__main__":
    text = "નમસ્તે! હું VoxAI છું. આજે હું તમારી કેવી રીતે મદદ કરી શકું?"

    generate_speech(text)
