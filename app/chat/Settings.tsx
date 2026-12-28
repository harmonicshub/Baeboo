"use client";
import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import type { Prefs } from "@/lib/prefs";

const TABS = ["Profile", "Personalisation", "Appearance", "Data", "Account"] as const;

const field = "mt-1 w-full rounded-lg border border-zinc-300 bg-transparent p-2 text-sm dark:border-zinc-600 dark:bg-[#2f2f2f]";
const primary = "rounded-lg bg-[#FF6B6B] px-4 py-2 text-sm font-medium text-[#3B1651] disabled:opacity-50";
const secondary = "rounded-lg border border-zinc-300 px-4 py-2 text-sm disabled:opacity-50 dark:border-zinc-600";

function Select<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <label className="block text-sm">{label}
      <select value={value} onChange={(e) => onChange(e.target.value as T)} className={field}>
        {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
      </select>
    </label>
  );
}

// Shrinks the photo so it fits easily in browser storage
async function shrink(file: File) {
  const img = await createImageBitmap(file);
  const side = Math.min(img.width, img.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  canvas.getContext("2d")!.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 128, 128);
  return canvas.toDataURL("image/jpeg", 0.85);
}

type Props = {
  user: User;
  name: string;
  onName: (name: string) => void;
  prefs: Prefs;
  setPref: <K extends keyof Prefs>(key: K, value: Prefs[K]) => void;
  mode: "gist" | "work";
  setMode: (m: "gist" | "work") => void;
  memory: string;
  setMemory: (m: string) => void;
  chatCount: number;
  busy: boolean;
  onExport: () => void;
  onDeleteChats: () => void;
  onReset: () => void;
  onSignOut: (everywhere: boolean) => void;
  onClose: () => void;
};

export default function Settings(p: Props) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Profile");
  const [name, setName] = useState(p.name);
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);
  const providers: string[] = p.user.app_metadata?.providers ?? [];

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && p.onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [p]);

  async function update(change: { password: string } | { data: { full_name: string } }, done: () => void) {
    if (!supabase) { setStatus("Not available in preview."); return; }
    setSaving(true);
    try {
      const { error } = await supabase.auth.updateUser(change);
      if (error) setStatus(error.message);
      else { done(); setStatus("Saved."); }
    } catch {
      setStatus("Network wahala. Try again.");
    } finally {
      setSaving(false);
    }
  }

  async function pickPhoto(file?: File) {
    if (!file) return;
    try { p.setPref("avatar", await shrink(file)); setStatus("Photo updated."); }
    catch { setStatus("That file isn't an image I can read."); }
  }

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/40 md:p-4">
      <section role="dialog" aria-modal="true" aria-label="Profile and settings"
        className="flex h-full w-full flex-col bg-white md:h-[34rem] md:max-w-2xl md:rounded-2xl dark:bg-[#2f2f2f]">
        <div className="flex items-center justify-between border-b border-zinc-200 p-4 dark:border-zinc-700">
          <h2 className="font-semibold">Profile and settings</h2>
          <button onClick={p.onClose} aria-label="Close" className="px-2">✕</button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          <nav className="flex shrink-0 gap-1 overflow-x-auto p-2 md:w-44 md:flex-col">
            {TABS.map((t) => (
              <button key={t} onClick={() => { setTab(t); setStatus(""); setPassword(""); }} aria-current={tab === t}
                className={`rounded-lg px-3 py-2 text-left text-sm whitespace-nowrap ${tab === t ? "bg-zinc-200 font-medium dark:bg-zinc-700" : "text-zinc-500"}`}>
                {t}
              </button>
            ))}
          </nav>

          <div className="flex-1 space-y-4 overflow-y-auto p-4">
            {tab === "Profile" && (
              <>
                <div className="flex items-center gap-4">
                  {p.prefs.avatar
                    ? <img src={p.prefs.avatar} alt="Your photo" className="size-16 rounded-full object-cover" />
                    : <span className="flex size-16 items-center justify-center rounded-full bg-[#3B1651] text-2xl font-semibold text-white">{(p.name.trim()[0] || "B").toUpperCase()}</span>}
                  <label className={`${secondary} cursor-pointer`}>Upload photo
                    <input type="file" accept="image/*" className="sr-only" onChange={(e) => { pickPhoto(e.target.files?.[0]); e.target.value = ""; }} />
                  </label>
                  {p.prefs.avatar && <button onClick={() => p.setPref("avatar", "")} className="text-sm text-red-600">Remove</button>}
                </div>
                <div>
                  <label className="block text-sm">Full name
                    <input value={name} onChange={(e) => { setName(e.target.value); setStatus(""); }} maxLength={60} className={field} />
                  </label>
                  <button disabled={saving || !name.trim()} className={`${primary} mt-2`}
                    onClick={() => update({ data: { full_name: name.trim() } }, () => p.onName(name.trim()))}>Save name</button>
                </div>
                <label className="block text-sm">What should Baeboo call you?
                  <input value={p.prefs.nickname} onChange={(e) => p.setPref("nickname", e.target.value)} maxLength={40} placeholder="Nickname" className={field} />
                </label>
                <label className="block text-sm">About you
                  <textarea value={p.prefs.about} onChange={(e) => p.setPref("about", e.target.value)} maxLength={500} rows={3} placeholder="Your work, interests or goals" className={field} />
                </label>
              </>
            )}

            {tab === "Personalisation" && (
              <>
                <Select label="Reply language" value={p.prefs.language} onChange={(v) => p.setPref("language", v)}
                  options={[["auto", "Match my language"], ["english", "English"], ["pidgin", "Nigerian Pidgin"]]} />
                <Select label="Reply length" value={p.prefs.length} onChange={(v) => p.setPref("length", v)}
                  options={[["short", "Short"], ["balanced", "Balanced"], ["detailed", "Detailed"]]} />
                <Select label="Tone" value={p.prefs.tone} onChange={(v) => p.setPref("tone", v)}
                  options={[["playful", "Playful"], ["balanced", "Balanced"], ["serious", "Serious"]]} />
                <Select label="Mode" value={p.mode} onChange={p.setMode} options={[["gist", "Gist"], ["work", "Work"]]} />
                <label className="block text-sm">Memory
                  <textarea value={p.memory} onChange={(e) => p.setMemory(e.target.value)} maxLength={2000} rows={5} placeholder="What should Baeboo remember?" className={field} />
                </label>
                {p.memory && <button onClick={() => confirm("Clear memory?") && p.setMemory("")} className="text-sm text-red-600">Clear memory</button>}
              </>
            )}

            {tab === "Appearance" && (
              <>
                <Select label="Theme" value={p.prefs.theme} onChange={(v) => p.setPref("theme", v)}
                  options={[["system", "Match my device"], ["light", "Light"], ["dark", "Dark"]]} />
                <Select label="Chat text size" value={p.prefs.textSize} onChange={(v) => p.setPref("textSize", v)}
                  options={[["small", "Small"], ["normal", "Normal"], ["large", "Large"]]} />
                <Select label="Weather greetings" value={p.prefs.city} onChange={(v) => p.setPref("city", v)}
                  options={[["off", "Off"], ["lagos", "Lagos"], ["aba", "Aba"], ["abuja", "Abuja"], ["portharcourt", "Port Harcourt"]]} />
                <p className="text-xs text-zinc-500"><a href="https://open-meteo.com/" target="_blank" rel="noreferrer" className="underline">Weather data by Open-Meteo.com</a></p>
                <label className="flex items-center justify-between gap-3 text-sm">Press Enter to send
                  <input type="checkbox" checked={p.prefs.enterSends} onChange={(e) => p.setPref("enterSends", e.target.checked)} className="size-5 accent-[#FF6B6B]" />
                </label>
              </>
            )}

            {tab === "Data" && (
              <>
                <p className="text-sm text-zinc-500">Chats, memory, photo and preferences are saved in this browser. Recent messages, memory and personal details are sent to the AI provider to create replies.</p>
                <p className="text-sm">{p.chatCount} saved chat{p.chatCount === 1 ? "" : "s"}</p>
                <div className="flex flex-wrap gap-2">
                  <button onClick={p.onExport} className={secondary}>Export my data</button>
                  <button disabled={p.busy || !p.chatCount} onClick={() => confirm("Delete all chats?") && p.onDeleteChats()} className={`${secondary} text-red-600`}>Delete all chats</button>
                  <button disabled={p.busy} onClick={() => confirm("Delete all chats, memory, photo and preferences from this browser?") && p.onReset()} className={`${secondary} text-red-600`}>Reset everything</button>
                </div>
              </>
            )}

            {tab === "Account" && (
              <>
                <div className="text-sm">
                  <p className="text-zinc-500">Email</p><p className="break-all">{p.user.email}</p>
                  {providers.length > 0 && <p className="pt-1 text-zinc-500">Signs in with {providers.map((x) => (x === "email" ? "email and password" : x[0].toUpperCase() + x.slice(1))).join(" and ")}</p>}
                </div>
                {providers.includes("email") && (
                  <form onSubmit={(e) => { e.preventDefault(); update({ password }, () => setPassword("")); }}>
                    <label className="block text-sm">New password
                      <input type="password" value={password} onChange={(e) => { setPassword(e.target.value); setStatus(""); }} required minLength={8} autoComplete="new-password" className={field} />
                    </label>
                    <button disabled={saving} className={`${primary} mt-2`}>Change password</button>
                  </form>
                )}
                <div className="flex flex-wrap gap-2">
                  <button onClick={() => p.onSignOut(false)} className={secondary}>Log out</button>
                  <button onClick={() => confirm("Log out on all devices?") && p.onSignOut(true)} className={secondary}>Log out of all devices</button>
                </div>
              </>
            )}

            {status && <p role="status" className="text-sm text-zinc-500">{status}</p>}
          </div>
        </div>
      </section>
    </div>
  );
}
