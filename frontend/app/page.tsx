"use client";

import { useState } from "react";

type Message = {
  role: "user" | "assistant";
  content: string;
};

export default function Home() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: "Hi! Tell me a neighborhood or city, and I'll find great local coffee shops for you.",
    },
  ]);
  const [loading, setLoading] = useState(false);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage = input;
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: userMessage }]);
    setLoading(true);

    try {
      const res = await fetch("http://127.0.0.1:8000/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userMessage }),
      });
      const data = await res.json();
      setMessages((prev) => [...prev, { role: "assistant", content: data.reply }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Error connecting to the Python backend." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-stone-100 p-4">
      <div className="flex h-[80vh] w-full max-w-2xl flex-col rounded-2xl bg-white shadow-lg border border-stone-200">
        {/* Header */}
        <div className="border-b border-stone-200 p-4">
          <h1 className="text-lg font-semibold text-stone-800">☕ Local Coffee Finder</h1>
          <p className="text-xs text-stone-500">Powered by Python + Gemini + Next.js</p>
        </div>

        {/* Chat Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm whitespace-pre-wrap ${
                  msg.role === "user"
                    ? "bg-amber-700 text-white"
                    : "bg-stone-100 text-stone-800"
                }`}
              >
                {msg.content}
              </div>
            </div>
          ))}
          {loading && (
            <div className="text-xs text-stone-400 animate-pulse">Searching local cafes...</div>
          )}
        </div>

        {/* Input Form */}
        <form onSubmit={sendMessage} className="border-t border-stone-200 p-4 flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="e.g., Find coffee shops in Tempe, AZ..."
            className="flex-1 rounded-xl border border-stone-300 px-4 py-2 text-sm text-stone-800 focus:outline-none focus:border-amber-700"
          />
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-amber-700 px-5 py-2 text-sm font-medium text-white hover:bg-amber-800 disabled:opacity-50"
          >
            Send
          </button>
        </form>
      </div>
    </main>
  );
}
