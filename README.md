# VoxAI – Multilingual AI Personal Voice Assistant

**VoxAI** is an AI-powered personal voice assistant that enables natural interaction through voice and text. It combines speech recognition, locally running large language models, AI agent workflows, and text-to-speech technology to provide an interactive assistant experience.

Built with **Next.js, FastAPI, Ollama, LangGraph, Faster-Whisper, and Piper TTS**, VoxAI can understand spoken input, generate contextual responses, execute tools when needed, and communicate through synthesized speech.

## ✨ Features

- **Voice Interaction:** Communicate with VoxAI using microphone input or text.
- **Speech Recognition:** Converts spoken input into text using Faster-Whisper.
- **AI-Powered Responses:** Generates responses using locally running LLMs through Ollama.
- **AI Agent Workflow:** Uses LangGraph to manage agent execution and tool-calling workflows.
- **Tool Calling:** Allows the AI agent to invoke tools when required:
  - Calculator – evaluates mathematical expressions.
  - Web Search – retrieves information from web search results using DDGS.
  - Date and Time – retrieves the current date and time.
- **Multilingual Support:** Provides English, Hindi, and Gujarati language options.
- **Text-to-Speech:** Converts AI-generated responses into audio using Piper TTS.
- **Conversation Management:** Create, rename, delete, and switch between conversations.
- **Local Conversation Storage:** Saves conversation history in browser localStorage.
- **Context-Aware Responses:** Uses recent conversation history to support follow-up questions.
- **Modern Interface:** Provides a dark-themed web interface built with Next.js and React.

## 🛠️ Tech Stack

| Component | Technology |
|---|---|
| Frontend | Next.js, React, JavaScript |
| Styling | CSS, Tailwind CSS |
| Backend | Python, FastAPI |
| AI / LLM | Ollama |
| Language Model | Llama 3.2 (3B) |
| AI Agent Framework | LangGraph |
| LLM Integration | LangChain |
| Speech-to-Text | Faster-Whisper |
| Text-to-Speech | Piper TTS |
| Web Search | DDGS |
| Data Validation | Pydantic |
| Python Package Manager | uv |

## 🏗️ Project Architecture

VoxAI follows a frontend-backend architecture.

1. The Next.js frontend handles user interaction, microphone input, conversations, and audio playback.
2. FastAPI exposes endpoints for chat, speech recognition, and speech generation.
3. Faster-Whisper converts uploaded audio into text.
4. LangGraph manages the AI agent workflow and tool execution.
5. Ollama runs the local LLM and generates responses.
6. Piper TTS generates speech from the assistant's response.

## 📁 Project Structure

```text
VoxAI/
│
├── backend/
│   ├── app/
│   │   ├── agent/
│   │   │   ├── __init__.py
│   │   │   ├── graph.py
│   │   │   ├── state.py
│   │   │   └── tools.py
│   │   │
│   │   ├── __init__.py
│   │   ├── config.py
│   │   └── main.py
│   │
│   ├── voices/
│   ├── pyproject.toml
│   └── uv.lock
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   └── app/
│   │       ├── globals.css
│   │       ├── layout.js
│   │       └── page.js
│   │
│   ├── package.json
│   └── package-lock.json
│
├── src/
│   └── voxai/
│       └── __init__.py
│
├── .gitignore
├── .python-version
├── pyproject.toml
├── uv.lock
└── README.md
```

## ⚙️ Installation & Setup

Follow these steps to run VoxAI locally.

### Prerequisites

Make sure you have installed:

- Python 3.12
- Node.js and npm
- uv
- Ollama

### 1. Clone the Repository

```bash
git clone https://github.com/harsh-mali-2703/VoxAI.git
cd VoxAI
```

### 2. Configure Ollama

Make sure Ollama is installed and running.

Download the configured model:

```bash
ollama pull llama3.2:3b
```

### 3. Backend Setup

Navigate to the backend directory:

```bash
cd backend
```

Install the Python dependencies:

```bash
uv sync
```

### 4. Configure Voice Models

VoxAI uses Piper ONNX voice models.

Download the following models and their corresponding `.onnx.json` configuration files:

- `en_US-lessac-medium.onnx`
- `hi_IN-pratham-medium.onnx`
- `gu_IN-google-medium.onnx`

Place the downloaded files inside:

```text
backend/voices/
```

The ONNX voice model files are not included in this repository.

### 5. Start the Backend

From the backend directory, run:

```bash
uv run uvicorn app.main:app --reload --reload-dir app --port 8000
```

The backend will be available at:

```text
http://localhost:8000
```

API documentation:

```text
http://localhost:8000/docs
```

### 6. Frontend Setup

Open a new terminal and navigate to the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open VoxAI in your browser:

```text
http://localhost:3000
```

## 🌍 Supported Languages

VoxAI currently provides language options for:

- English
- Hindi
- Gujarati

Language availability and speech recognition accuracy depend on the selected language and configured models.

## 🧠 How It Works

VoxAI uses an AI agent workflow to process user requests.

1. **Voice Input:** The user speaks through the microphone or enters a text message.
2. **Speech Recognition:** Faster-Whisper converts audio into text.
3. **Agent Processing:** LangGraph manages the agent workflow and determines whether a tool is needed.
4. **Tool Execution:** The agent can invoke available tools such as the calculator, web search, and date/time utility.
5. **AI Response:** Ollama generates a response using the conversation context and available tool results.
6. **Speech Generation:** Piper TTS converts the generated response into audio.
7. **Voice Output:** The frontend plays the synthesized speech.

## 🚀 Future Improvements

- Improve multilingual speech recognition accuracy.
- Enhance conversation context and memory management.
- Add more tools and external integrations.
- Introduce additional voice models and language support.
- Improve response speed and overall agent performance.

## 👨‍💻 Author

**Harsh Mali**

- GitHub: [@harsh-mali-2703](https://github.com/harsh-mali-2703)
- LinkedIn: [Harsh Mali](https://www.linkedin.com/in/harsh-mali-14597928a/)
- Email: harsh.m.mali@gmail.com

---

⭐ If you find this project interesting, consider giving the repository a star!

**VoxAI – Making AI interaction more natural through voice.**