"use client";

import { useEffect, useRef, useState } from "react";

export default function Home() {
  const messagesContainerRef = useRef(null);
  const messagesEndRef = useRef(null);
  const [isSending, setIsSending] = useState(false);
  const [language, setLanguage] = useState("English");
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Hello! I'm VoxAI, your personal AI assistant. How can I help you today?",
    },
  ]);
  const [backendStatus, setBackendStatus] = useState("Checking...");

  useEffect(() => {
    const chatContainer = messagesContainerRef.current;

    if (chatContainer) {
      chatContainer.scrollTo({
        top: chatContainer.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [messages, isSending]);

  // Check whether the FastAPI backend is running
  useEffect(() => {
    const checkBackend = async () => {
      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}/health`,
        );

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

  // Handle sending messages
  const sendMessage = async () => {
    const userMessage = message.trim();

    if (!userMessage || isSending) return;

    // Display the user's message
    setMessages((prev) => [...prev, { role: "user", text: userMessage }]);

    // Clear the input
    setMessage("");
    setIsSending(true);

    try {
      // Send message to FastAPI
      const response = await fetch("http://localhost:8000/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: userMessage,
          language: language,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Backend request failed");
      }

      // Display backend response
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: data.reply,
        },
      ]);
    } catch (error) {
      console.error("Chat API error:", error);

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: "Sorry, I couldn't connect to the backend. Please try again.",
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  // Microphone button (voice functionality will be added later)
  const handleMicrophone = () => {
    alert("Voice recognition will be implemented in the next phase!");
  };

  return (
    <main className="min-h-screen bg-[#090d18] text-white">
      <div className="flex min-h-screen">
        {/* Sidebar */}
        <aside className="hidden w-64 border-r border-white/10 bg-[#0d1322] p-6 md:flex md:flex-col">
          <h1 className="text-2xl font-bold tracking-wide">
            Vox<span className="text-cyan-400">AI</span>
          </h1>

          <p className="mt-2 text-xs text-gray-500">
            Your personal AI assistant
          </p>

          <button
            onClick={() =>
              setMessages([
                {
                  role: "assistant",
                  text: "Hello! I'm VoxAI. How can I help you today?",
                },
              ])
            }
            className="mt-10 rounded-xl bg-cyan-500/10 px-4 py-3 text-left text-sm text-cyan-300 transition hover:bg-cyan-500/20"
          >
            + New Conversation
          </button>

          <div className="mt-10">
            <p className="mb-4 text-xs uppercase tracking-widest text-gray-500">
              Workspace
            </p>

            <div className="space-y-4 text-sm text-gray-400">
              <p>◈ Dashboard</p>
              <p>◷ Conversation History</p>
              <p>⌘ Knowledge Base</p>
              <p>⚙ Settings</p>
            </div>
          </div>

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
        <section className="flex min-w-0 flex-1 flex-col">
          {/* Header */}
          <header className="flex items-center justify-between border-b border-white/10 px-5 py-3 md:px-10">
            <div>
              <h2 className="text-lg font-semibold">AI Workspace</h2>
              <p className="text-xs text-gray-500">
                Your intelligent personal assistant
              </p>
            </div>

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

          {/* Welcome Section */}
          <div className="mx-auto w-full max-w-4xl flex-1 px-5 py-8 md:px-10">
            <div className="mb-8 text-center">
              <h2 className="text-3xl font-bold">
                Meet <span className="text-cyan-400">VoxAI</span>
              </h2>

              <p className="mt-3 text-sm text-gray-400">
                Speak, ask, explore and get things done.
              </p>
            </div>

            {/* Chat Workspace */}
            <div className="flex h-[calc(100vh-230px)] min-h-125 flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#111827]">
              {/* Conversation Header */}
              <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-6 py-4">
                <h3 className="text-sm font-semibold text-white">
                  Conversation
                </h3>

                <span className="text-xs text-gray-500">
                  {messages.length} messages
                </span>
              </div>

              {/* Scrollable Messages */}
              <div
                ref={messagesContainerRef}
                className="chat-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-5"
              >
                <div className="space-y-5">
                  {messages.map((item, index) => (
                    <div
                      key={index}
                      className={`flex ${
                        item.role === "user" ? "justify-end" : "justify-start"
                      }`}
                    >
                      <div
                        className={`max-w-[85%] whitespace-pre-wrap wrap-break-word rounded-2xl px-4 py-3 text-sm leading-6 ${
                          item.role === "user"
                            ? "rounded-br-md bg-cyan-600 text-white"
                            : "rounded-bl-md border border-white/10 bg-[#1b263a] text-gray-200"
                        }`}
                      >
                        {item.text}
                      </div>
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

              {/* Message Input - Always at Bottom */}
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
                  className="min-w-0 flex-1 bg-transparent px-2 py-3 text-sm text-white outline-none placeholder:text-gray-500"
                />

                <button
                  type="button"
                  onClick={handleMicrophone}
                  title="Voice input"
                  className="rounded-xl bg-white/5 px-4 py-3 text-lg transition hover:bg-cyan-500/20"
                >
                  🎙
                </button>

                <button
                  type="submit"
                  disabled={isSending || !message.trim()}
                  className="rounded-xl bg-cyan-500 px-5 py-3 text-sm font-semibold text-black transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSending ? "Sending..." : "Send"}
                </button>
              </form>
            </div>

            <p className="mt-3 text-center text-xs text-gray-600">
              VoxAI is currently in development. AI responses and voice features
              will be connected in upcoming phases.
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
