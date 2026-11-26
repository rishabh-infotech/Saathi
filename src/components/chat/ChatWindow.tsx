import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { HiPaperAirplane, HiSparkles, HiUserCircle } from "react-icons/hi2";
import { useNavigate } from "react-router-dom";
import type { ChatMessage } from "@/types";

const CHAT_API_URL = (import.meta as any).env?.VITE_CHAT_API_URL ?? "/api/chat";

function TypingIndicator() {
  return (
    <div className="flex gap-2.5 items-end">
      <div className="w-7 h-7 rounded-full bg-lavender-500/20 flex items-center justify-center flex-shrink-0">
        <HiSparkles className="w-3.5 h-3.5 text-lavender-400" />
      </div>
      <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl rounded-bl-sm px-4 py-3 flex gap-1.5 items-center">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="w-1.5 h-1.5 rounded-full bg-lavender-300"
            animate={{ y: [0, -5, 0] }}
            transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.15 }}
          />
        ))}
      </div>
    </div>
  );
}

function MeditationCard({
  card,
}: {
  card: { type: string; duration: string };
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="mt-2 flex items-center gap-3 p-3 rounded-2xl bg-[#1e493d] border border-[#88b892]/30 cursor-pointer hover:border-[#b8d9be]/50 transition-colors"
    >
      <div className="w-10 h-10 rounded-full bg-sage-300/15 flex items-center justify-center flex-shrink-0">
        <div className="w-6 h-6 rounded-full bg-sage-300/25 flex items-center justify-center">
          <div className="w-3 h-3 rounded-full bg-sage-300 animate-breathe-ring" />
        </div>
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-xs font-semibold text-white">{card.type}</div>
        <div className="text-[10px] text-[var(--text-muted)]">
          {card.duration}
        </div>
      </div>
      <div className="text-[10px] font-bold text-navy-900 bg-sage-300 px-3 py-1.5 rounded-full flex-shrink-0">
        Begin
      </div>
    </motion.div>
  );
}

export default function ChatWindow() {
  const navigate = useNavigate();
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: "welcome",
      sender: "bot",
      timestamp: new Date(),
      text: "Hi. I’m here with you. You don’t need to make it sound neat — what feels most present right now?",
      quickReplies: ["I feel anxious", "I need to vent", "Help me reset"],
    },
  ]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [error, setError] = useState("");
  const [urgentSupport, setUrgentSupport] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typing]);

  const addMessage = (msg: Omit<ChatMessage, "id" | "timestamp">) => {
    setMessages((prev) => [
      ...prev,
      { ...msg, id: Date.now().toString(), timestamp: new Date() },
    ]);
  };

  const buildPayload = (history: ChatMessage[]) =>
    history.map((message) => ({
      role: message.sender === "bot" ? "assistant" : "user",
      content: message.text,
    }));

  const sendMessageToBot = async (text: string) => {
    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      sender: "user",
      text,
      timestamp: new Date(),
    };

    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setInput("");
    setTyping(true);
    setError("");

    try {
      const response = await fetch(CHAT_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("saathi-token") || ""}` },
        body: JSON.stringify({ messages: buildPayload(updatedMessages) }),
      });

      if (!response.ok) {
        throw new Error("Chat service returned an error");
      }

      const data = await response.json();
      const botText =
        typeof data.text === "string"
          ? data.text
          : "Sorry, I could not understand that.";

      addMessage({ sender: "bot", text: botText, stagePill: typeof data.recommended_stage === "string" ? `Suggested next step · ${data.recommended_stage}` : undefined });
      if (data.urgent_support === true || data.crisis_detected === true) setUrgentSupport(true);
    } catch (err) {
      setError(
        "Saathi could not reach the chat service. Check that the backend and an AI provider are configured, then try again.",
      );
    } finally {
      setTyping(false);
    }
  };

  const handleSend = () => {
    const trimmed = input.trim();
    if (!trimmed) return;
    void sendMessageToBot(trimmed);
  };

  return (
    <div className="relative flex flex-col h-full">
      {urgentSupport && <div role="alert" className="absolute inset-x-3 top-3 z-20 rounded-2xl border border-[#e69a92] bg-[#fff4f2] p-4 text-[#6b302c] shadow-xl dark:bg-[#3a2227] dark:text-[#ffe1dc]"><div className="flex items-start justify-between gap-3"><div><p className="font-semibold">Please connect with support now</p><p className="mt-1 text-xs leading-relaxed">Your message may need immediate human support. A psychologist is best for clinical care; a trained volunteer can listen while you arrange help.</p></div><button onClick={() => setUrgentSupport(false)} aria-label="Dismiss warning" className="text-lg leading-none">×</button></div><div className="mt-3 flex flex-wrap gap-2"><button onClick={() => navigate('/sessions')} className="rounded-full bg-[#8b403b] px-3 py-2 text-xs font-bold text-white">Connect psychologist</button><button onClick={() => navigate('/call-options')} className="rounded-full border border-[#b9736c] px-3 py-2 text-xs font-bold">Connect volunteer</button></div></div>}
      <div className="flex-1 overflow-y-auto px-4 py-5 flex flex-col gap-4">
        {messages.length === 0 && !typing && (
          <div className="h-full flex flex-col items-center justify-center rounded-3xl border border-dashed border-[var(--border)] p-8 text-center text-[var(--text-muted)]">
            <p className="text-sm font-semibold text-[var(--text-primary)] mb-2">
              Start the conversation
            </p>
            <p className="text-xs">
              Type your feelings and the Saathi companion will respond from the
              chatbot backend.
            </p>
          </div>
        )}

        <AnimatePresence initial={false}>
          {messages.map((msg) => {
            const isBot = msg.sender === "bot";
            return (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className={`flex gap-2.5 ${isBot ? "" : "flex-row-reverse"}`}
              >
                <div
                  className="flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center mt-1"
                  style={{
                    background: isBot
                      ? "rgba(196,181,217,0.15)"
                      : "rgba(168,197,160,0.15)",
                  }}
                >
                  {isBot ? (
                    <HiSparkles className="w-3.5 h-3.5 text-lavender-400" />
                  ) : (
                    <HiUserCircle className="w-4 h-4 text-sage-300" />
                  )}
                </div>

                <div
                  className={`flex flex-col gap-2 max-w-[78%] ${isBot ? "" : "items-end"}`}
                >
                  <div
                    className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap
                      ${
                        isBot
                          ? "bg-[var(--surface)] border border-[var(--border)] text-[var(--text-primary)] rounded-tl-sm"
                          : "bg-[#285d4c] text-white rounded-tr-sm"
                      }`}
                  >
                    {msg.text}
                  </div>

                  {msg.meditationCard && (
                    <MeditationCard card={msg.meditationCard} />
                  )}

                  {msg.stagePill && (
                    <span className="text-[10px] font-semibold px-2.5 py-1 rounded-full bg-sage-300/10 text-sage-300 border border-sage-300/20 self-start">
                      {msg.stagePill}
                    </span>
                  )}

                  {msg.quickReplies && (
                    <div className="flex flex-wrap gap-1.5 mt-0.5">
                      {msg.quickReplies.map((qr) => (
                        <motion.button
                          key={qr}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => void sendMessageToBot(qr)}
                          className="text-xs px-3 py-1.5 rounded-full border border-lavender-400/30 text-lavender-300 hover:bg-lavender-400/10 transition-all"
                        >
                          {qr}
                        </motion.button>
                      ))}
                    </div>
                  )}

                  <span className="text-[10px] text-[var(--text-muted)]">
                    {msg.timestamp.toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {typing && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <TypingIndicator />
          </motion.div>
        )}

        <div ref={bottomRef} />
      </div>

      {error && <div className="px-4 pb-2 text-xs text-red-400">{error}</div>}

      <div className="border-t border-[var(--border)] p-3 bg-[var(--surface)] flex gap-2 items-center">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSend()}
          placeholder="Type how you're feeling…"
          className="input flex-1 py-2.5 text-sm"
        />
        <motion.button
          whileTap={{ scale: 0.92 }}
          onClick={handleSend}
          disabled={!input.trim()}
          className="w-10 h-10 rounded-full bg-sage-300 hover:bg-sage-400 disabled:opacity-40 flex items-center justify-center transition-colors flex-shrink-0"
        >
          <HiPaperAirplane className="w-4 h-4 text-navy-900" />
        </motion.button>
      </div>
    </div>
  );
}
