"use client";

import { useState, FormEvent, useRef, useEffect } from "react";
import GenovaxRenderer, { UINode } from "@/components/GenovaxRenderer";

export default function GenovaxPage() {
  const [chatInput, setChatInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [uiData, setUiData] = useState<UINode | null>(null);
  const [error, setError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize textarea
  useEffect(() => {
    const ta = textareaRef.current;
    if (ta) {
      ta.style.height = "auto";
      ta.style.height = Math.min(ta.scrollHeight, 200) + "px";
    }
  }, [chatInput]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const prompt = chatInput.trim();
    if (!prompt || loading) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Generation failed.");
        return;
      }

      setUiData(data.ui);
      setChatInput("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error.");
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e as unknown as FormEvent);
    }
  }

  return (
    <div className="flex h-screen w-full bg-[#1A1A1C] text-gray-200">
      {/* ─── Sidebar ─── */}
      <aside className="w-[260px] border-r border-white/5 bg-[#141415] flex flex-col p-3 flex-shrink-0 relative z-20">
        <button
          onClick={() => { setUiData(null); setError(null); setChatInput(""); }}
          className="flex items-center justify-between text-sm text-gray-200 hover:bg-white/5 p-2.5 rounded-xl transition-colors w-full mb-6 font-medium shadow-sm border border-white/5"
        >
          <div className="flex items-center gap-2">
            <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
            <span>New Chat</span>
          </div>
          <svg className="w-4 h-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
        </button>

        <div className="flex-1 overflow-y-auto space-y-1 pr-1">
          <div className="text-[11px] font-semibold text-gray-500 mb-3 px-2 mt-2 tracking-widest uppercase">Today</div>
          {[1, 2, 3].map((i) => (
            <button key={i} className="flex items-center gap-2 text-sm text-gray-400 hover:text-gray-200 hover:bg-white/5 p-2 rounded-lg transition-colors w-full text-left">
              <span className="truncate flex-1">Genovax UI draft {i}</span>
            </button>
          ))}
        </div>

        <div className="mt-auto pt-3 border-t border-white/5">
          <button className="flex items-center gap-3 text-sm text-gray-400 hover:text-gray-200 p-2.5 rounded-lg transition-colors w-full">
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-white font-bold text-xs shrink-0">
              U
            </div>
            <span className="font-medium truncate">User Profile</span>
          </button>
        </div>
      </aside>

      {/* ─── Main area ─── */}
      <main className="flex-1 flex flex-col relative min-w-0 bg-[#1E1E20]">
        {/* Top branding */}
        <header className="shrink-0 p-4 flex justify-between items-center z-10 border-b border-white/5">
          <div className="font-semibold text-lg tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-gray-200 to-gray-400 ml-2">
            Genovax
            <span className="text-[10px] ml-2 px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20 align-middle">v1.0</span>
          </div>
          {uiData && (
            <button
              onClick={() => { setUiData(null); setError(null); }}
              className="text-xs text-gray-500 hover:text-gray-300 px-3 py-1.5 rounded-lg border border-white/5 hover:border-white/10 transition-colors mr-2"
            >
              Clear Canvas
            </button>
          )}
        </header>

        {/* ─── Canvas (generated UI or empty state) ─── */}
        <div className="flex-1 overflow-auto relative">
          {loading && (
            <div className="absolute inset-0 flex items-center justify-center z-30 bg-[#1E1E20]/80 backdrop-blur-sm">
              <div className="flex flex-col items-center gap-4">
                {/* Spinner */}
                <div className="relative w-12 h-12">
                  <div className="absolute inset-0 rounded-full border-2 border-white/5"></div>
                  <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-blue-500 animate-spin"></div>
                </div>
                <div className="text-sm text-gray-400 font-medium animate-pulse">Generating your UI…</div>
              </div>
            </div>
          )}

          {error && !loading && (
            <div className="absolute inset-0 flex items-center justify-center z-20">
              <div className="bg-red-500/10 border border-red-500/20 rounded-2xl px-6 py-4 max-w-md text-center">
                <p className="text-red-400 text-sm font-medium mb-1">Generation Error</p>
                <p className="text-red-300/70 text-xs">{error}</p>
                <button onClick={() => setError(null)} className="mt-3 text-xs text-gray-400 hover:text-gray-200 underline underline-offset-2">Dismiss</button>
              </div>
            </div>
          )}

          {uiData && !loading && (
            <div className="p-6 min-h-full">
              <GenovaxRenderer node={uiData} />
            </div>
          )}

          {!uiData && !loading && !error && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center text-gray-500 opacity-60 flex flex-col items-center">
                <div className="w-16 h-16 rounded-2xl bg-white/[0.02] border border-white/[0.05] flex items-center justify-center mb-5 rotate-3 hover:rotate-0 transition-transform duration-500 shadow-2xl">
                  <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" /></svg>
                </div>
                <p className="text-[15px] font-medium tracking-wide text-gray-300">How can I help you design today?</p>
                <p className="text-sm mt-1.5 max-w-sm text-gray-500/80">Describe the component you want to build and it will render in this canvas.</p>
              </div>
            </div>
          )}
        </div>

        {/* ─── Floating chat input ─── */}
        <div className="p-4 sm:p-6 lg:px-8 w-full max-w-3xl mx-auto shrink-0 pb-8 z-20">
          <form onSubmit={handleSubmit} className="relative group">
            {/* Glow outline */}
            <div className="absolute -inset-[1px] bg-gradient-to-r from-gray-600/30 via-gray-400/20 to-gray-600/30 rounded-2xl blur-sm opacity-50 transition duration-500"></div>

            <div className="relative bg-[#262629] border border-white/10 rounded-2xl shadow-2xl flex flex-col ring-1 ring-black/20 focus-within:ring-white/20 focus-within:border-white/20 transition-all">
              <textarea
                ref={textareaRef}
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask Genovax to build an interface..."
                className="w-full bg-transparent text-gray-100 placeholder-gray-500 p-4 pt-5 min-h-[60px] max-h-[200px] resize-none focus:outline-none rounded-t-2xl sm:text-[15px] leading-relaxed"
                rows={1}
                disabled={loading}
              />
              <div className="flex items-center justify-between p-3 pt-1">
                <div className="flex items-center gap-1">
                  <button type="button" className="text-gray-400 hover:text-gray-200 hover:bg-white/5 p-2 rounded-xl transition-colors" title="Attach image">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" /></svg>
                  </button>
                  <button type="button" className="text-gray-400 hover:text-gray-200 hover:bg-white/5 p-2 rounded-xl transition-colors" title="Code snippet">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" /></svg>
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={loading || !chatInput.trim()}
                  className="bg-white text-black hover:bg-gray-200 disabled:opacity-30 disabled:cursor-not-allowed p-2.5 rounded-xl transition-all shadow-sm flex items-center justify-center"
                >
                  {loading ? (
                    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                  ) : (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 10l7-7m0 0l7 7m-7-7v18" /></svg>
                  )}
                </button>
              </div>
            </div>
            <div className="text-center mt-3 text-[11px] text-gray-500/70 font-medium tracking-wide">
              Genovax AI can make mistakes. Please verify generated code.
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
