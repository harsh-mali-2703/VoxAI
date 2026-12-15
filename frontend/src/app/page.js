"use client";

import { useEffect, useRef, useState } from "react";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const STORAGE_KEY = "voxai_conversations_v1";

// Create a conversation only when called after mounting or from a user action.
// This prevents Date.now() from running during prerendering.
const createConversation = () => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
  title: "New conversation",
  messages: [
    {
      role: "assistant",
      text: "Hello! I'm VoxAI, your personal AI assistant. How can I help you today?",
    },
  ],
  updatedAt: Date.now(),
});

export default function Home() {
  const audioRef = useRef(null);
  const audioUrlRef = useRef(null);

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const initializationStartedRef = useRef(false);

  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const [language, setLanguage] = useState("English");
  const [message, setMessage] = useState("");

  // Start with deterministic state. Load or create conversations in useEffect.
  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [hasLoadedConversations, setHasLoadedConversations] = useState(false);

  const [backendStatus, setBackendStatus] = useState("Checking...");

  const activeConversation =
    conversations.find(
      (conversation) => conversation.id === activeConversationId
    ) || conversations[0];

  const messages = activeConversation?.messages || [];

  // Load saved conversations after the component mounts.
  useEffect(() => {
    // Prevent duplicate initialization in React Strict Mode.
    if (initializationStartedRef.current) return;
    initializationStartedRef.current = true;

    try {
      const savedConversations = localStorage.getItem(STORAGE_KEY);

      if (savedConversations) {
        const parsedConversations = JSON.parse(savedConversations);

        if (
          Array.isArray(parsedConversations) &&
          parsedConversations.length > 0
        ) {
          const validConversations = parsedConversations.filter(
            (conversation) =>
              conversation &&
              typeof conversation.id === "string" &&
              Array.isArray(conversation.messages)
          );

          if (validConversations.length > 0) {
            setConversations(validConversations);
            setActiveConversationId(validConversations[0].id);
            setHasLoadedConversations(true);
            return;
          }
        }
      }
    } catch (error) {
      console.error("Unable to load saved conversations:", error);
    }

    // Create the first conversation in the browser, not during rendering.
    const newConversation = createConversation();

    setConversations([newConversation]);
    setActiveConversationId(newConversation.id);
    setHasLoadedConversations(true);
  }, []);

  // Save conversations whenever they change.
  useEffect(() => {
    if (!hasLoadedConversations) return;

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
    } catch (error) {
      console.error("Unable to save conversations:", error);
    }
  }, [conversations, hasLoadedConversations]);

  // Scroll the main page to the latest message.
  // The chat itself does not have an independent scrollbar.
  useEffect(() => {
    if (!hasLoadedConversations) return;

    window.scrollTo({
      top: document.documentElement.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, isSending, activeConversationId, hasLoadedConversations]);

  // Stop audio and release its URL.
  const stopCurrentAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }

    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
  };

  // Clean up audio when the component is removed.
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }

      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
      }

      if (mediaRecorderRef.current?.state === "recording") {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  // Check backend connection.
  useEffect(() => {
    const checkBackend = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/health`);

        if (!response.ok) {
          throw new Error("Backend unavailable");
        }

        setBackendStatus("Connected");
      } catch {
        setBackendStatus("Disconnected");
      }
    };

    checkBackend();
  }, []);

  // Generate and play assistant speech using Piper TTS.
  const playMessage = async (text, selectedLanguage = language) => {
    try {
      stopCurrentAudio();

      const response = await fetch(`${API_BASE_URL}/speak`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text: text,
          language: selectedLanguage,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || "Speech generation failed");
      }

      const audioBlob = await response.blob();
      const audioUrl = URL.createObjectURL(audioBlob);

      audioUrlRef.current = audioUrl;

      const audio = new Audio(audioUrl);
      audioRef.current = audio;

      audio.onended = () => {
        stopCurrentAudio();
      };

      audio.onerror = () => {
        stopCurrentAudio();
        console.error("Audio playback failed");
      };

      await audio.play();
    } catch (error) {
      console.error("TTS playback error:", error);
      stopCurrentAudio();
      alert("Unable to play VoxAI's voice. Please try again.");
    }
  };

  // Start a new independent conversation.
  const startNewConversation = () => {
    if (isSending || isRecording || isTranscribing) return;
    if (!hasLoadedConversations) return;

    stopCurrentAudio();

    const newConversation = createConversation();

    setConversations((previous) => [newConversation, ...previous]);
    setActiveConversationId(newConversation.id);
    setMessage("");
  };

  // Switch between saved conversations.
  const selectConversation = (conversationId) => {
    if (isSending || isRecording || isTranscribing) return;

    stopCurrentAudio();
    setActiveConversationId(conversationId);
    setMessage("");
  };

  // Rename a conversation.
  // This function must be at the component level so the sidebar can access it.
  const renameConversation = (conversationId) => {
    if (isSending || isRecording || isTranscribing) return;

    const conversation = conversations.find(
      (item) => item.id === conversationId
    );

    if (!conversation) return;

    const newTitle = window.prompt(
      "Enter a new conversation name:",
      conversation.title
    );

    if (newTitle === null || !newTitle.trim()) return;

    setConversations((previous) =>
      previous.map((item) =>
        item.id === conversationId
          ? {
              ...item,
              title: newTitle.trim(),
              updatedAt: Date.now(),
            }
          : item
      )
    );
  };

  // Delete a conversation.
  // This function must also be at the component level.
  const deleteConversation = (conversationId) => {
    if (isSending || isRecording || isTranscribing) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this conversation?"
    );

    if (!confirmed) return;

    const remainingConversations = conversations.filter(
      (item) => item.id !== conversationId
    );

    if (conversationId === activeConversationId) {
      stopCurrentAudio();
    }

    // If the user deletes the last conversation, create a fresh one.
    if (remainingConversations.length === 0) {
      const newConversation = createConversation();

      setConversations([newConversation]);
      setActiveConversationId(newConversation.id);
      setMessage("");
      return;
    }

    setConversations(remainingConversations);

    // If the active conversation was deleted, open another conversation.
    if (conversationId === activeConversationId) {
      setActiveConversationId(remainingConversations[0].id);
      setMessage("");
    }
  };

  // Handle sending messages.
  const sendMessage = async () => {
    const userMessage = message.trim();
    const selectedLanguage = language;

    if (
      !userMessage ||
      isSending ||
      !hasLoadedConversations ||
      !activeConversation
    ) {
      return;
    }

    const conversationId = activeConversation.id;

    // Capture previous messages from this conversation.
    const conversationHistory = activeConversation.messages.map((item) => ({
      role: item.role,
      content: item.text,
    }));

    stopCurrentAudio();

    // Add user message to the active conversation.
    setConversations((previous) =>
      previous.map((conversation) =>
        conversation.id === conversationId
          ? {
              ...conversation,
              title:
                conversation.title === "New conversation"
                  ? userMessage.slice(0, 40) +
                    (userMessage.length > 40 ? "..." : "")
                  : conversation.title,
              messages: [
                ...conversation.messages,
                {
                  role: "user",
                  text: userMessage,
                },
              ],
              updatedAt: Date.now(),
            }
          : conversation
      )
    );

    setMessage("");
    setIsSending(true);

    try {
      // Send message and conversation history to FastAPI.
      const response = await fetch(`${API_BASE_URL}/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: userMessage,
          language: selectedLanguage,
          history: conversationHistory,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Backend request failed");
      }

      // Add assistant response to the original conversation.
      setConversations((previous) =>
        previous.map((conversation) =>
          conversation.id === conversationId
            ? {
                ...conversation,
                messages: [
                  ...conversation.messages,
                  {
                    role: "assistant",
                    text: data.reply,
                  },
                ],
                updatedAt: Date.now(),
              }
            : conversation
        )
      );

      // Automatically speak the AI response if the user is still viewing
      // the same conversation.
      if (activeConversationId === conversationId) {
        await playMessage(data.reply, selectedLanguage);
      }
    } catch (error) {
      console.error("Chat API error:", error);

      setConversations((previous) =>
        previous.map((conversation) =>
          conversation.id === conversationId
            ? {
                ...conversation,
                messages: [
                  ...conversation.messages,
                  {
                    role: "assistant",
                    text: "Sorry, I couldn't connect to the backend. Please try again.",
                  },
                ],
                updatedAt: Date.now(),
              }
            : conversation
        )
      );
    } finally {
      setIsSending(false);
    }
  };

  // Handle microphone recording.
  const handleMicrophone = async () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      return;
    }

    if (isSending || isTranscribing) return;

    let stream = null;

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Your browser does not support microphone recording.");
      }

      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      audioChunksRef.current = [];

      const mimeType = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/mp4",
      ].find((type) => MediaRecorder.isTypeSupported(type));

      const mediaRecorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = mediaRecorder;

      // Collect audio data.
      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      // Handle recording errors.
      mediaRecorder.onerror = (event) => {
        console.error("MediaRecorder error:", event.error);
        alert("Recording failed. Please try again.");
      };

      // Process audio when recording stops.
      mediaRecorder.onstop = async () => {
        setIsRecording(false);
        setIsTranscribing(true);

        try {
          const audioBlob = new Blob(audioChunksRef.current, {
            type: mediaRecorder.mimeType || "audio/webm",
          });

          if (audioBlob.size === 0) {
            throw new Error("No audio recorded. Please speak and try again.");
          }

          const formData = new FormData();

          const extension = audioBlob.type.includes("mp4") ? "mp4" : "webm";

          formData.append("audio", audioBlob, `recording.${extension}`);
          formData.append("language", language);

          // Upload audio to Faster-Whisper.
          const response = await fetch(`${API_BASE_URL}/transcribe`, {
            method: "POST",
            body: formData,
          });

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.detail || "Transcription failed.");
          }

          if (!data.transcript?.trim()) {
            throw new Error("No speech detected. Please try speaking again.");
          }

          // Put transcription into message input.
          setMessage(data.transcript);
        } catch (error) {
          console.error("Transcription error:", error);
          alert(error.message || "Unable to transcribe audio.");
        } finally {
          stream.getTracks().forEach((track) => track.stop());

          audioChunksRef.current = [];
          mediaRecorderRef.current = null;

          setIsTranscribing(false);
        }
      };

      mediaRecorder.start(250);
      setIsRecording(true);
    } catch (error) {
      console.error("Microphone error:", error);

      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }

      setIsRecording(false);

      alert(error.message || "Unable to access microphone.");
    }
  };

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#090d18] text-white">
      <div className="flex min-h-screen items-start">
        {/* Sidebar */}
        <aside className="fixed left-0 top-0 z-30 hidden h-screen w-64 shrink-0 flex-col overflow-hidden border-r border-white/10 bg-[#0d1322] p-6 md:flex">
          <h1 className="text-2xl font-bold tracking-wide">
            Vox<span className="text-cyan-400">AI</span>
          </h1>

          <p className="mt-2 text-xs text-gray-500">
            Your personal AI assistant
          </p>

          {/* New Conversation */}
          <button
            onClick={startNewConversation}
            disabled={
              isSending ||
              isRecording ||
              isTranscribing ||
              !hasLoadedConversations
            }
            className="mt-10 rounded-xl bg-cyan-500/10 px-4 py-3 text-left text-sm text-cyan-300 transition hover:bg-cyan-500/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            + New Conversation
          </button>

          {/* Conversation History */}
          <div className="mt-8 flex min-h-0 flex-1 flex-col">
            <p className="mb-4 shrink-0 text-xs uppercase tracking-widest text-gray-500">
              Conversation History
            </p>

            <div className="custom-scrollbar min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain pr-2">
              {conversations.map((conversation) => (
                <div
                  key={conversation.id}
                  className={`group flex items-center gap-1 rounded-lg transition ${
                    conversation.id === activeConversationId
                      ? "bg-cyan-500/15"
                      : "hover:bg-white/5"
                  }`}
                >
                  {/* Conversation title */}
                  <button
                    onClick={() => selectConversation(conversation.id)}
                    disabled={
                      isSending || isRecording || isTranscribing
                    }
                    className={`min-w-0 flex-1 truncate px-3 py-3 text-left text-sm ${
                      conversation.id === activeConversationId
                        ? "text-cyan-300"
                        : "text-gray-400 hover:text-white"
                    }`}
                    title={conversation.title}
                  >
                    {conversation.title}
                  </button>

                  {/* Rename */}
                  <button
                    onClick={() => renameConversation(conversation.id)}
                    disabled={
                      isSending || isRecording || isTranscribing
                    }
                    title="Rename conversation"
                    aria-label={`Rename ${conversation.title}`}
                    className="rounded px-2 py-2 text-xs text-gray-400 transition hover:bg-white/10 hover:text-cyan-300 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    ✎
                  </button>

                  {/* Delete */}
                  <button
                    onClick={() => deleteConversation(conversation.id)}
                    disabled={
                      isSending || isRecording || isTranscribing
                    }
                    title="Delete conversation"
                    aria-label={`Delete ${conversation.title}`}
                    className="rounded px-2 py-2 text-xs text-gray-400 transition hover:bg-red-500/10 hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Workspace */}
          <div className="mt-6">
            <p className="mb-4 text-xs uppercase tracking-widest text-gray-500">
              Workspace
            </p>

            <div className="space-y-4 text-sm text-gray-400">
              <p>◈ Dashboard</p>
              <p>⌘ Knowledge Base</p>
              <p>⚙ Settings</p>
            </div>
          </div>

          {/* Backend Status */}
          <div className="mt-auto rounded-xl border border-white/10 p-4">
            <p className="text-sm font-medium">System Status</p>

            <p className="mt-2 text-xs text-gray-400">
              Backend:{" "}
              <span
                className={
                  backendStatus === "Connected"
                    ? "text-green-400"
                    : "text-red-400"
                }
              >
                {backendStatus}
              </span>
            </p>
          </div>
        </aside>

        {/* Main Dashboard */}
        <section className="flex min-h-screen min-w-0 flex-1 flex-col md:ml-64">
          {/* Header */}
          <header className="sticky top-0 z-20 flex items-center justify-between border-b border-white/10 bg-[#090d18]/95 px-5 py-4 backdrop-blur-md md:px-10">
            <div>
              <h2 className="text-lg font-semibold">
                Meet <span className="text-cyan-400">VoxAI</span>
              </h2>

              <p className="mt-1 text-xs text-gray-400">
                Speak, ask, explore and get things done.
              </p>
            </div>

            {/* Language Selector */}
            <div className="flex items-center gap-3">
              <span className="hidden text-xs text-gray-400 sm:block">
                Language
              </span>

              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="rounded-lg border border-white/10 bg-[#151d30] px-3 py-2 text-sm outline-none focus:border-cyan-400"
              >
                <option>English</option>
                <option>Hindi</option>
                <option>Gujarati</option>
              </select>
            </div>
          </header>

          {/* Main Chat Area */}
          <div className="mx-auto w-full max-w-6xl flex-1 px-5 py-6 md:px-10">
            {/* Chat Workspace */}
            <div className="flex min-h-[calc(100vh-110px)] flex-col rounded-2xl border border-white/10 bg-[#111827]">
              {/* Conversation Header */}
              <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-6 py-4">
                <h3 className="text-sm font-semibold text-white">
                  Conversation
                </h3>

                <span className="text-xs text-gray-500">
                  {messages.length} messages
                </span>
              </div>

              {/* Messages - page scrolling is used instead of an inner scrollbar */}
              <div className="flex-1 px-6 py-5">
                <div className="space-y-5">
                  {messages.map((item, index) => (
                    <div
                      key={`${activeConversationId}-${index}`}
                      className={`flex items-center gap-2 ${
                        item.role === "user"
                          ? "justify-end"
                          : "justify-start"
                      }`}
                    >
                      {/* Message Bubble */}
                      <div
                        className={`max-w-[85%] whitespace-pre-wrap wrap-break-word rounded-2xl px-4 py-3 text-sm leading-6 ${
                          item.role === "user"
                            ? "rounded-br-md bg-cyan-600 text-white"
                            : "rounded-bl-md border border-white/10 bg-[#1b263a] text-gray-200"
                        }`}
                      >
                        {item.text}
                      </div>

                      {/* Speaker Button */}
                      {item.role === "assistant" && (
                        <button
                          type="button"
                          onClick={() => playMessage(item.text)}
                          title="Listen to this response"
                          aria-label="Listen to this response"
                          className="shrink-0 rounded-lg p-2 text-cyan-400 transition hover:bg-cyan-500/10 hover:text-cyan-300"
                        >
                          🔊
                        </button>
                      )}
                    </div>
                  ))}

                  {/* Typing Indicator */}
                  {isSending && (
                    <div className="flex justify-start">
                      <div className="flex items-center gap-2 rounded-2xl rounded-bl-md border border-white/10 bg-[#1b263a] px-5 py-4">
                        <span className="typing-dot"></span>
                        <span className="typing-dot"></span>
                        <span className="typing-dot"></span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Message Input */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage();
                }}
                className="flex shrink-0 items-center gap-3 border-t border-white/10 bg-[#111827] px-5 py-4"
              >
                <input
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Message VoxAI..."
                  disabled={!hasLoadedConversations}
                  className="min-w-0 flex-1 bg-transparent px-2 py-3 text-sm text-white outline-none placeholder:text-gray-500"
                />

                {/* Microphone */}
                <button
                  type="button"
                  onClick={handleMicrophone}
                  disabled={
                    isTranscribing || isSending || !hasLoadedConversations
                  }
                  title={isRecording ? "Stop recording" : "Start voice input"}
                  className={`rounded-xl px-4 py-3 text-lg transition disabled:opacity-50 ${
                    isRecording
                      ? "animate-pulse bg-red-500 text-white"
                      : "bg-white/5 hover:bg-cyan-500/20"
                  }`}
                >
                  {isTranscribing ? "⏳" : isRecording ? "⏹" : "🎙"}
                </button>

                {/* Send */}
                <button
                  type="submit"
                  disabled={
                    isSending || !message.trim() || !hasLoadedConversations
                  }
                  className="rounded-xl bg-cyan-500 px-5 py-3 text-sm font-semibold text-black transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSending ? "Sending..." : "Send"}
                </button>
              </form>

              {/* Voice Input Status */}
              {isRecording && (
                <p className="border-t border-white/10 px-5 py-2 text-xs text-red-400">
                  Recording... Click the microphone again to stop.
                </p>
              )}

              {isTranscribing && (
                <p className="border-t border-white/10 px-5 py-2 text-xs text-cyan-400">
                  Converting your speech into text...
                </p>
              )}
            </div>

            <p className="mt-3 text-center text-xs text-gray-600">
              Your conversations are saved locally in this browser.
            </p>
          </div>

          {/* Footer */}
          <footer className="border-t border-white/10 px-5 py-5 text-center text-xs text-gray-600">
            VoxAI © 2026 · Multilingual AI Personal Assistant
          </footer>
        </section>
      </div>
    </main>
  );
}