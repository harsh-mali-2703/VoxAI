# VoxAI – Multilingual AI Personal Voice Assistant

**VoxAI** is an AI-powered personal voice assistant that enables natural interaction through voice and text. It combines speech recognition, cloud-based large language models, AI agent workflows, and text-to-speech technology to provide an interactive assistant experience.

Built with **Next.js, FastAPI, Groq, LangGraph, Faster-Whisper, and Piper TTS**, VoxAI can understand spoken input, generate contextual responses, execute tools when needed, and communicate through synthesized speech.

## ✨ Features

- **Voice Interaction:** Communicate with VoxAI using microphone input or text.
- **Speech Recognition:** Converts spoken input into text using Faster-Whisper.
- **AI-Powered Responses:** Generates responses using Groq's hosted LLM API.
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
| AI / LLM Provider | Groq |
| Language Model | GPT-OSS 120B |
| AI Agent Framework | LangGraph |
| LLM Integration | LangChain, LangChain OpenAI |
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
5. Groq provides access to the GPT-OSS 120B language model for generating responses.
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
- A Groq API key

### 1. Clone the Repository

```bash
git clone https://github.com/harsh-mali-2703/VoxAI.git
cd VoxAI
```

### 2. Configure Groq API

Create an API key through the [Groq Console](https://console.groq.com/keys).

Navigate to the backend directory:

```bash
cd backend
```

Create a `.env` file inside the `backend` directory and add:

```env
GROQ_API_KEY=your_groq_api_key
```

Replace `your_groq_api_key` with your actual API key.

**Important:** Keep your API key private. Never commit your `.env` file to GitHub.

VoxAI uses the `openai/gpt-oss-120b` model through Groq's OpenAI-compatible API.

### 3. Backend Setup

Make sure you are inside the `backend` directory.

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
4. **Tool Execution:** The agent can invoke available tools such as the calculator, web search, and