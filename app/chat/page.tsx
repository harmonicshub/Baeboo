"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Session, User } from "@supabase/supabase-js";
import { preview, supabase } from "@/lib/supabase";
import { DEFAULT_PREFS, type Prefs } from "@/lib/prefs";
import { CITIES, greeting, type Weather } from "@/lib/greeting";
import Settings from "./Settings";

type Msg = { role: "user" | "assistant"; content: string };
type Chat = { id: string; title: string; messages: Msg[] };

const load = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const save = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch {} };

const STARTERS = ["Help me plan my week", "I just want to gist", "Let's work on a project", "Help me sort something out"];

// First sentence of the first line, used to name a chat
const titleFrom = (text: string) => {
  const line = text.trim().split("\n")[0];
  return line.match(/^.*?[.?!](?=\s|$)/)?.[0] ?? line;
};

function PanelIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <rect x="3" y="4" width="18" height="16" rx="3" /><path d="M9 4v16" />
    </svg>
  );
}

// Only logged-in users get past this
export default function ChatPage() {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);

  useEffect(() => {
    if (!supabase) { if (!preview) router.replace("/login"); return; }
    const { data } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      if (!s) router.replace("/login");
    });
    return () => data.subscription.unsubscribe();
  }, [router]);

  if (preview) {
    const guest = { id: "preview", email: "Preview mode", user_metadata: { full_name: "Preview" } } as unknown as User;
    return <Chats user={guest} />;
  }
  if (!session) return (
    <p role="status" aria-label="Loading" className="flex h-dvh items-center justify-center bg-[#160A20] text-3xl font-bold text-[#FFF8F3]">
      Bae<span className="text-[#FF6B6B]">boo</span>
    </p>
  );
  return <Chats key={session.user.id} user={session.user} />;
}

function Chats({ user }: { user: User }) {
  const router = useRouter();
  const chatsKey = `baeboo-chats:${user.id}`;
  const memoryKey = `baeboo-memory:${user.id}`;
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeId, setActiveId] = useState("");
  const [input, setInput] = useState("");
  const [mode, setMode] = useState<"gist" | "work">("gist");
  const [memory, setMemory] = useState("");
  const [name, setName] = useState<string>(user.user_metadata.full_name || user.email?.split("@")[0] || "You");
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [sidebar, setSidebar] = useState(false); // phone drawer
  const [collapsed, setCollapsed] = useState(false); // desktop rail
  const [menu, setMenu] = useState(false);
  const [settings, setSettings] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const [weather, setWeather] = useState<Weather | null>(null);
  const [hello, setHello] = useState({ text: "", fromWeather: false });
  const messages = chats.find((c) => c.id === activeId)?.messages ?? [];

  const prefsKey = `baeboo-prefs:${user.id}`;

  useEffect(() => {
    try { setPrefs({ ...DEFAULT_PREFS, ...JSON.parse(load(prefsKey) || "{}") }); } catch {}
    try {
      const saved = JSON.parse(load(chatsKey) || "[]");
      if (Array.isArray(saved)) setChats(saved);
    } catch {}
    setMemory(load(memoryKey) || "");
    setCollapsed(load("baeboo-collapsed") === "1");
    if (load("baeboo-mode") === "work") setMode("work");
    setReady(true);
  }, [chatsKey, memoryKey, prefsKey]);

  useEffect(() => {
    if (!ready) return;
    save(chatsKey, JSON.stringify(chats.slice(0, 30)));
    save(memoryKey, memory);
    save(prefsKey, JSON.stringify(prefs));
    save("baeboo-collapsed", collapsed ? "1" : "0");
    save("baeboo-mode", mode);
  }, [ready, chats, memory, prefs, collapsed, mode, chatsKey, memoryKey, prefsKey]);

  // Apply the chosen theme while on the chat screen
  useEffect(() => {
    const device = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => document.documentElement.classList.toggle("dark", prefs.theme === "dark" || (prefs.theme === "system" && device.matches));
    apply();
    device.addEventListener("change", apply);
    return () => { device.removeEventListener("change", apply); document.documentElement.classList.remove("dark"); };
  }, [prefs.theme]);

  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [chats, activeId]);

  // Current weather for the chosen city. No location tracking: the city is picked in settings.
  useEffect(() => {
    setWeather(null);
    const city = ready ? CITIES[prefs.city] : null;
    if (!city) return;
    const stop = new AbortController();
    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lon}&current=temperature_2m,weather_code`, { signal: stop.signal })
      .then((r) => r.json())
      .then((d) => d.current && setWeather({ temp: d.current.temperature_2m, code: d.current.weather_code }))
      .catch(() => {});
    return () => stop.abort();
  }, [ready, prefs.city]);

  // A fresh greeting for each new chat
  const callMe = prefs.nickname.trim() || name.trim().split(" ")[0] || "my friend";
  useEffect(() => {
    if (ready && !activeId) setHello(greeting(callMe, new Date(), weather));
  }, [ready, activeId, callMe, weather]);

  const open = (id: string) => { setActiveId(id); setSidebar(false); setError(""); };

  async function send(text: string) {
    text = text.trim();
    if (!text || busy || !ready) return;
    if (!supabase) { setError("Preview only: set up Supabase to chat with Baeboo."); return; }
    const id = activeId || Date.now().toString(36);
    const title = chats.find((c) => c.id === id)?.title ?? titleFrom(text).slice(0, 80);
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
      const token = (await supabase!.auth.getSession()).data.session?.access_token;
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ messages: history, mode, memory, prefs: { nickname: prefs.nickname, about: prefs.about, language: prefs.language, length: prefs.length, tone: prefs.tone } }),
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

  const setPref = <K extends keyof Prefs>(key: K, value: Prefs[K]) => setPrefs((all) => ({ ...all, [key]: value }));

  function exportData() {
    const { avatar: _avatar, ...preferences } = prefs;
    const blob = new Blob([JSON.stringify({ name, email: user.email, preferences, memory, chats }, null, 2)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "baeboo-data.json";
    link.click();
    URL.revokeObjectURL(link.href);
  }

  function signOut(everywhere = false) {
    if (supabase) supabase.auth.signOut({ scope: everywhere ? "global" : "local" });
    else router.push("/");
  }

  const item = "w-full truncate rounded-lg px-3 py-2 text-left text-sm hover:bg-zinc-200 dark:hover:bg-zinc-800";
  const icon = "flex size-9 shrink-0 items-center justify-center rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-800";
  const photo = prefs.avatar || (user.user_metadata.avatar_url as string | undefined);
  const avatar = photo ? (
    <img src={photo} alt="" referrerPolicy="no-referrer" className="size-8 shrink-0 rounded-full object-cover" />
  ) : (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#3B1651] text-sm font-semibold text-white">
      {(name.trim()[0] || "B").toUpperCase()}
    </span>
  );
  // md: classes hide things only on desktop, so the phone drawer always shows everything
  const hide = collapsed ? "md:hidden" : "";

  return (
    <div className="flex h-dvh">
      {sidebar && <button aria-label="Close menu" onClick={() => setSidebar(false)} className="fixed inset-0 z-10 bg-black/40 md:hidden" />}
      <aside className={`${sidebar ? "flex" : "hidden"} fixed inset-y-0 left-0 z-20 w-64 flex-col gap-1 bg-[#f9f9f9] p-2 md:static md:flex dark:bg-[#171717] ${collapsed ? "md:w-14 md:items-center" : ""}`}>
        <div className="flex items-center justify-between">
          <a href="/" className={`px-3 text-lg font-semibold ${hide}`}>Baeboo</a>
          <button className={icon} aria-label="Toggle sidebar" title="Toggle sidebar" aria-expanded={!collapsed}
            onClick={() => { if (window.matchMedia("(min-width: 768px)").matches) setCollapsed(!collapsed); else setSidebar(false); setMenu(false); }}>
            <PanelIcon />
          </button>
        </div>
        <div className={`my-2 grid grid-cols-2 gap-1 rounded-xl bg-zinc-200/70 p-1 dark:bg-zinc-800 ${hide}`}>
          {(["gist", "work"] as const).map((m) => (
            <button key={m} onClick={() => setMode(m)} aria-pressed={mode === m}
              className={`rounded-lg py-1.5 text-sm capitalize ${mode === m ? "bg-white font-medium shadow-sm dark:bg-[#303030]" : "text-zinc-500"}`}>
              {m}
            </button>
          ))}
        </div>
        <button onClick={() => open("")} aria-label="New chat" title="New chat" className={collapsed ? `${item} md:size-9 md:w-9 md:px-0 md:text-center` : item}>
          ✎<span className={hide}> New chat</span>
        </button>
        <p className={`px-3 pt-4 pb-1 text-xs text-zinc-500 ${hide}`}>Chats</p>
        <nav className="flex-1 self-stretch overflow-y-auto">
          <div className={hide}>
            {chats.map((c) => (
              <button key={c.id} onClick={() => open(c.id)} className={`${item} ${c.id === activeId ? "bg-zinc-200 dark:bg-zinc-800" : ""}`}>
                {c.title}
              </button>
            ))}
          </div>
        </nav>
        <div className="relative self-stretch">
          {menu && (
            <div className="absolute bottom-full left-0 mb-2 w-60 rounded-xl border border-zinc-200 bg-white p-1 shadow-lg dark:border-zinc-700 dark:bg-[#2f2f2f]">
              <p className="truncate px-3 py-2 text-xs text-zinc-500">{user.email}</p>
              <button className={item} onClick={() => { setSettings(true); setMenu(false); setSidebar(false); }}>Profile and settings</button>
              <button className={item} onClick={() => signOut()}>Log out</button>
            </div>
          )}
          <button onClick={() => setMenu(!menu)} aria-expanded={menu} aria-label="Account menu"
            className={`flex w-full items-center gap-2 rounded-lg p-1.5 hover:bg-zinc-200 dark:hover:bg-zinc-800 ${collapsed ? "md:justify-center md:p-0.5" : ""}`}>
            {avatar}<span className={`truncate text-sm ${hide}`}>{name}</span>
          </button>
        </div>
      </aside>

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-2 p-3">
          <button onClick={() => setSidebar(true)} aria-label="Open sidebar" className="rounded-lg p-1 md:hidden"><PanelIcon /></button>
          <p className="min-w-0 truncate text-lg font-medium">{messages[0] ? titleFrom(messages[0].content) : "Baeboo"}</p>
        </header>

        <div className="flex-1 overflow-y-auto" aria-live="polite">
          {!messages.length ? (
            <div className="flex min-h-full flex-col items-center justify-center gap-6 px-4">
              <div className="space-y-2 text-center">
                <h1 className="text-2xl font-semibold">{hello.text}</h1>
                <p className="text-zinc-500">What's on your mind?</p>
                {hello.fromWeather && <a href="https://open-meteo.com/" target="_blank" rel="noreferrer" className="text-xs text-zinc-400 underline">Weather data by Open-Meteo.com</a>}
              </div>
              <div className="flex max-w-xl flex-wrap justify-center gap-2">
                {STARTERS.map((s) => (
                  <button key={s} onClick={() => send(s)} className="rounded-full border border-zinc-200 px-4 py-2 text-sm text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800">{s}</button>
                ))}
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-3xl space-y-6 px-4 py-4">
              {messages.map((m, i) => (
                <div key={i} className={`whitespace-pre-wrap break-words leading-7 ${prefs.textSize === "small" ? "text-sm" : prefs.textSize === "large" ? "text-lg" : ""} ${m.role === "user" ? "ml-auto w-fit max-w-[80%] rounded-3xl bg-[#f4f4f4] px-5 py-2.5 dark:bg-[#303030]" : ""}`}>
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
                if (e.key === "Enter" && prefs.enterSends && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(input); }
              }}
              className="field-sizing-content max-h-40 min-w-0 flex-1 resize-none bg-transparent px-3 py-2 outline-none" />
            <button disabled={busy || !input.trim()} aria-label="Send"
              className="size-10 shrink-0 rounded-full bg-[#FF6B6B] text-lg text-[#3B1651] disabled:opacity-30">↑</button>
          </form>
          <p className="pt-2 text-center text-xs text-zinc-500">Baeboo is an AI and can make mistakes.</p>
        </div>
      </main>

      {settings && (
        <Settings user={user} name={name} onName={setName} prefs={prefs} setPref={setPref} mode={mode} setMode={setMode}
          memory={memory} setMemory={setMemory} chatCount={chats.length} busy={busy} onClose={() => setSettings(false)}
          onExport={exportData} onSignOut={signOut}
          onDeleteChats={() => { setChats([]); setActiveId(""); }}
          onReset={() => { setChats([]); setActiveId(""); setMemory(""); setPrefs(DEFAULT_PREFS); setSettings(false); }} />
      )}
    </div>
  );
}
