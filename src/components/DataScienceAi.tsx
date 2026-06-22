import React, { useState, useRef, useEffect } from "react";
import { ModelStats, ChatMessage } from "../types";
import { MessageSquare, Send, Sparkles, User, Database, AlertCircle, Terminal } from "lucide-react";

interface DataScienceAiProps {
  stats: ModelStats;
  currentScenarios: Record<string, number>;
}

export default function DataScienceAi({ stats, currentScenarios }: DataScienceAiProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "model",
      content: "Hello! I am your Senior Data Scientist and Predictive Analyst Copilot. I can interpret our Multiple Linear Regression model, explain feature coefficients, suggest channel weight optimizations, and write custom Python code using scikit-learn for you. What would you like to explore today?",
      timestamp: new Date(),
    },
  ]);
  const [inputMessage, setInputMessage] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string>("");
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Suggestions list
  const suggestions = [
    "How do I optimize budgets to maximize sales?",
    "Explain the R-squared and MSE values of our model",
    "How can I write a Python script to reproduce these OLS results?",
    "What channel is predicted to give the highest return on investment?",
  ];

  // Auto-scroll chat to bottom
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleSendMessage = async (text: string) => {
    if (!text.trim() || loading) return;

    setApiError("");
    
    // Add User message
    const userMsg: ChatMessage = {
      id: `usr-${Date.now()}`,
      role: "user",
      content: text,
      timestamp: new Date(),
    };
    
    setMessages((prev) => [...prev, userMsg]);
    setInputMessage("");
    setLoading(true);

    try {
      // package structural context for statistical OLS grounding
      const contextData = {
        target: stats.target,
        features: stats.features,
        intercept: stats.intercept,
        coefficients: stats.coefficients,
        rSquared: stats.rSquared,
        adjustedRSquared: stats.adjustedRSquared,
        meanSquaredError: stats.meanSquaredError,
        featureImportance: stats.featureImportance,
        currentScenarios: currentScenarios,
      };

      // Feed full messages array mapper to matching express schemas
      const rollingConversation = [...messages, userMsg].map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages: rollingConversation,
          contextData,
        }),
      });

      if (!res.ok) {
        throw new Error(`HTTP error ${res.status}`);
      }

      const responseData = await res.json();
      
      const assistantMsg: ChatMessage = {
        id: `ast-${Date.now()}`,
        role: "model",
        content: responseData.text || "I was unable to formulate a response.",
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      console.error(err);
      setApiError("Unable to get AI response. Verify you have started the dev server or checked your Gemini Secret Key.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800/80 rounded-2xl shadow-xl h-[560px] flex flex-col justify-between overflow-hidden" id="ai-data-science-cockpit">
      {/* Header */}
      <div className="bg-slate-950 p-4 border-b border-slate-800/80 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="p-2 bg-indigo-500/10 text-indigo-400 rounded-lg">
            <Sparkles className="w-5 h-5" />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-slate-200">Data Scientist AI Assistant</h3>
            <div className="flex items-center gap-1 mt-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="text-xxs text-emerald-400 font-mono font-medium uppercase tracking-wider">Predictive Agent Active</span>
            </div>
          </div>
        </div>
        <div className="text-xxs text-slate-500 font-mono hidden sm:block">Model: gemini-3.5-flash</div>
      </div>

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin">
        {messages.map((m) => {
          const isUser = m.role === "user";
          return (
            <div
              key={m.id}
              className={`flex gap-3 max-w-[85%] ${isUser ? "ml-auto flex-row-reverse" : "mr-auto"}`}
              id={`msg-${m.id}`}
            >
              {/* Avatar indicator */}
              <div
                className={`w-8 h-8 rounded-full shrink-0 flex items-center justify-center border ${
                  isUser
                    ? "bg-indigo-950 border-indigo-500/30 text-indigo-400"
                    : "bg-slate-950 border-slate-800/80 text-indigo-400"
                }`}
              >
                {isUser ? <User className="w-4 h-4" /> : <Terminal className="w-4 h-4" />}
              </div>

              {/* Text bubble */}
              <div
                className={`p-3.5 rounded-2xl text-xs leading-relaxed font-sans shadow-lg ${
                  isUser
                    ? "bg-indigo-600 font-medium text-slate-100"
                    : "bg-slate-950 border border-slate-800/70 text-slate-300"
                }`}
              >
                {/* Simple paragraphs of message text */}
                <div className="space-y-2 whitespace-pre-wrap">
                  {m.content}
                </div>
              </div>
            </div>
          );
        })}

        {loading && (
          <div className="flex gap-3 mr-auto items-center">
            <div className="w-8 h-8 rounded-full bg-slate-950 border border-slate-800/80 text-indigo-400 flex items-center justify-center">
              <Terminal className="w-4 h-4" />
            </div>
            <div className="bg-slate-950 border border-slate-800/60 p-3.5 rounded-2xl text-xs text-slate-400 flex items-center gap-2 font-mono">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce"></span>
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce" style={{ animationDelay: "0.2s" }}></span>
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce" style={{ animationDelay: "0.4s" }}></span>
              AI Scientist is solving mathematical equations...
            </div>
          </div>
        )}

        {apiError && (
          <div className="flex items-center gap-2 p-3 bg-rose-950/20 border border-rose-500/20 text-rose-400 rounded-xl text-xs font-mono">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{apiError}</span>
          </div>
        )}

        <div ref={chatBottomRef} />
      </div>

      {/* Suggested prompts list (only shows when user can interact) */}
      {!loading && messages.length <= 2 && (
        <div className="px-4 py-2 bg-slate-950/40 border-t border-slate-800/40" id="chat-suggestions-container">
          <p className="text-xxs font-semibold uppercase tracking-wider text-slate-500 mb-1.5 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-indigo-400" /> Grounded Prompt Suggestions
          </p>
          <div className="flex flex-wrap gap-1.5 scrollbar-none max-h-24 overflow-y-auto">
            {suggestions.map((s, idx) => (
              <button
                key={`sug-${idx}`}
                onClick={() => handleSendMessage(s)}
                className="text-xxs px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 hover:border-slate-700/80 text-slate-400 hover:text-slate-200 text-left transition-all cursor-pointer truncate max-w-full"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input row */}
      <div className="p-4 bg-slate-950 border-t border-slate-800/80 flex gap-2">
        <input
          type="text"
          value={inputMessage}
          placeholder="Consult virtual Data Scientist (e.g. explain variables or request scikit-learn notebooks)..."
          onChange={(e) => setInputMessage(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleSendMessage(inputMessage);
          }}
          className="flex-1 bg-slate-900 border border-slate-800 text-xs px-3.5 py-2 rounded-xl text-slate-200 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
        />
        <button
          onClick={() => handleSendMessage(inputMessage)}
          disabled={!inputMessage.trim() || loading}
          className="p-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-30 disabled:hover:bg-indigo-600 text-white rounded-xl transition-all cursor-pointer flex items-center justify-center shadow"
          id="btn-chat-send"
        >
          <Send className="w-4 h-4 cursor-pointer" />
        </button>
      </div>
    </div>
  );
}
