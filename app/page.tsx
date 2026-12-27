"use client";
import { useEffect, useRef, useState } from "react";

type Msg = { role: "user" | "assistant"; content: string };
type Chat = { id: string; title: string; messages: Msg[] };

const load = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const save = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch {} };

const STARTERS = ["Help me plan my week", "I just want to gist", "Let's work on a project", "Help me sort something out"];

export default function Home() {
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeId, setActiveId] = useState("");
  const [input, setInput] = useState("");
  const [mode, setMode] = useState<"gist" | "work">("gist");
  const [memory, setMemory] = useState("");
  const [passcode, setPasscode] = useState("");
  const [sidebar, setSidebar] = useState(false);
  const [settings, setSettings] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const messages = chats.find((c) => c.id === activeId)?.messages ?? [];

  useEffect(() => {
    try {
      const saved = JSON.parse(load("baeboo-chats") || "[]");
      if (Array.isArray(saved)) setChats(saved);
    } catch {}
    setMemory(load("baeboo-memory") || "");
    setPasscode(load("baeboo-passcode") || "");
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    save("baeboo-chats", JSON.stringify(chats.slice(0, 30)));
    save("baeboo-memory", memory);
    save("baeboo-passcode", passcode);
  }, [ready, chats, memory, passcode]);

  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [chats, activeId]);

  const open = (id: string) => { setActiveId(id); setSidebar(false); setError(""); };

  async function send(text: string) {
    text = text.trim();
    if (!text || busy || !ready) return;
    const id = activeId || Date.now().toString(36);
    const title = chats.find((c) => c.id === id)?.title ?? text.slice(0, 40);
    const history: Msg[] = [...messages, { role: "user", content: text }];
    const update = (m: Msg[]) =>
      setChats((all) =>
        all.some((c) => c.id === id)
          ? all.map((c) => (c.id === id ? { ...c, messages: m } : c))
          : [{ id, title, messages: m }, ...all]);
    update(history);
    setActiveId(id);
    setInput("");
    setError("");
    setBusy(true);
    let reply = "";
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-passcode": passcode },
        body: JSON.stringify({ messages: history, mode, memory }),
      });
      if (!res.ok || !res.body) throw new Error(await res.text());
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        reply += decoder.decode(value, { stream: true });
        update([...history, { role: "assistant", content: reply }]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network wahala. Try again.");
      if (!reply) { update(history.slice(0, -1)); setInput(text); }
    } finally {
      setBusy(false);
    }
  }

  const item = "w-full truncate rounded-lg px-3 py-2 text-left text-sm hover:bg-zinc-200 dark:hover:bg-zinc-800";

  return (
    <div className="flex h-dvh">
      {sidebar && <button aria-label="Close menu" onClick={() => setSidebar(false)} className="fixed inset-0 z-10 bg-black/40 md:hidden" />}
      <aside className={`${sidebar ? "flex" : "hidden"} fixed inset-y-0 left-0 z-20 w-64 flex-col gap-1 bg-[#f9f9f9] p-3 md:static md:flex dark:bg-[#171717]`}>
        <p className="px-3 py-2 text-lg font-semibold">Baeboo</p>
        <button onClick={() => open("")} className={item}>✎ New chat</button>
        <p className="px-3 pt-4 pb-1 text-xs text-zinc-500">Chats</p>
        <nav className="flex-1 overflow-y-auto">
          {chats.map((c) => (
            <button key={c.id} onClick={() => open(c.id)} className={`${item} ${c.id === activeId ? "bg-zinc-200 dark:bg-zinc-800" : ""}`}>
              {c.title}
            </button>
          ))}
        </nav>
        <button onClick={() => { setSettings(true); setSidebar(false); }} className={item}>⚙ Memory and settings</button>
      </aside>

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-2 p-3">
          <button onClick={() => setSidebar(true)} aria-label="Open menu" className="rounded-lg px-2 text-xl md:hidden">☰</button>
          <select value={mode} onChange={(e) => setMode(e.target.value as "gist" | "work")} aria-label="Mode"
            className="rounded-lg bg-transparent px-2 py-1 text-lg font-medium dark:bg-[#212121]">
            <option value="gist">Baeboo Gist</option>
            <option value="work">Baeboo Work</option>
          </select>
        </header>

        <div className="flex-1 overflow-y-auto" aria-live="polite">
          {!messages.length ? (
            <div className="flex min-h-full flex-col items-center justify-center gap-6 px-4">
              <h1 className="text-center text-2xl font-semibold">How far? What's on your mind?</h1>
              <div className="flex max-w-xl flex-wrap justify-center gap-2">
                {STARTERS.map((s) => (
                  <button key={s} onClick={() => send(s)} className="rounded-full border border-zinc-200 px-4 py-2 text-sm text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800">{s}</button>
                ))}
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-3xl space-y-6 px-4 py-4">
              {messages.map((m, i) => (
                <div key={i} className={`whitespace-pre-wrap break-words leading-7 ${m.role === "user" ? "ml-auto w-fit max-w-[80%] rounded-3xl bg-[#f4f4f4] px-5 py-2.5 dark:bg-[#303030]" : ""}`}>
                  {m.content}
                </div>
              ))}
              {busy && messages.at(-1)?.role === "user" && <p className="animate-pulse text-zinc-500">●</p>}
              <div ref={end} />
            </div>
          )}
        </div>

        <div className="mx-auto w-full max-w-3xl px-3 pb-2">
          {error && <p role="alert" className="pb-1 text-sm text-red-600">{error}</p>}
          <form onSubmit={(e) => { e.preventDefault(); send(input); }}
            className="flex items-end gap-2 rounded-[28px] border border-zinc-200 p-2 shadow-sm dark:border-transparent dark:bg-[#303030]">
            <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={1} maxLength={4000}
              aria-label="Message" placeholder="Ask Baeboo"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(input); }
              }}
              className="field-sizing-content max-h-40 min-w-0 flex-1 resize-none bg-transparent px-3 py-2 outline-none" />
            <button disabled={busy || !input.trim()} aria-label="Send"
              className="size-10 shrink-0 rounded-full bg-black text-lg text-white disabled:opacity-30 dark:bg-white dark:text-black">↑</button>
          </form>
          <p className="pt-2 text-center text-xs text-zinc-500">Baeboo is an AI and can make mistakes.</p>
        </div>
      </main>

      {settings && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/40 p-4">
          <section role="dialog" aria-label="Memory and settings" className="w-full max-w-md space-y-3 rounded-2xl bg-white p-4 dark:bg-[#2f2f2f]">
            <div className="flex justify-between">
              <h2 className="font-semibold">Memory and settings</h2>
              <button onClick={() => setSettings(false)} aria-label="Close">✕</button>
            </div>
            <textarea value={memory} onChange={(e) => setMemory(e.target.value)} maxLength={2000} rows={5}
              aria-label="What Baeboo should remember" placeholder="What should Baeboo remember about you?"
              className="w-full rounded-lg border border-zinc-300 bg-transparent p-2 text-sm dark:border-zinc-600" />
            <input value={passcode} onChange={(e) => setPasscode(e.target.value)} type="password"
              aria-label="Passcode" placeholder="Passcode" className="w-full rounded-lg border border-zinc-300 bg-transparent p-2 text-sm dark:border-zinc-600" />
            <button disabled={busy} className="text-sm text-red-600"
              onClick={() => { if (confirm("Delete all chats and memory?")) { setChats([]); setActiveId(""); setMemory(""); setSettings(false); } }}>
              Delete all chats and memory
            </button>
          </section>
        </div>
      )}
    </div>
  );
}
