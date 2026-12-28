"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FcGoogle } from "react-icons/fc";
import { preview, supabase } from "@/lib/supabase";

type View = "login" | "signup" | "forgot" | "reset";
const TITLE = { login: "Welcome back", signup: "Create your account", forgot: "Reset your password", reset: "Choose a new password" };
const ACTION = { login: "Log in", signup: "Sign up", forgot: "Send reset link", reset: "Save password" };

export default function Login() {
  const router = useRouter();
  const [view, setView] = useState<View>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const wanted = new URLSearchParams(location.search).get("mode");
    if (wanted === "signup" || wanted === "reset") setView(wanted);
    // Google sends people back here with the reason if sign-in fails
    const failed = new URLSearchParams(location.search).get("error_description")
      ?? new URLSearchParams(location.hash.slice(1)).get("error_description");
    if (failed) setMessage(failed);
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") setView("reset");
      else if (session && wanted !== "reset") router.replace("/chat");
    });
    return () => data.subscription.unsubscribe();
  }, [router]);

  const go = (v: View) => { setView(v); setMessage(""); setPassword(""); };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setMessage("");
    try {
      const auth = supabase.auth;
      const { data, error } =
        view === "login" ? await auth.signInWithPassword({ email, password })
        : view === "signup" ? await auth.signUp({ email, password, options: { data: { full_name: name.trim() }, emailRedirectTo: `${location.origin}/login` } })
        : view === "forgot" ? await auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/login?mode=reset` })
        : await auth.updateUser({ password });
      if (error) setMessage(error.message);
      else if (view === "forgot") setMessage("Check your email for the reset link.");
      else if (view === "reset") router.replace("/chat");
      else if (view === "signup" && data && "session" in data && !data.session) setMessage("Check your email to confirm your account, then log in.");
    } catch {
      setMessage("Network wahala. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    if (!supabase) return;
    setBusy(true);
    setMessage("");
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${location.origin}/login` } });
    if (error) { setMessage(error.message); setBusy(false); }
  }

  const field = "w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 outline-none focus:border-[#FF6B6B]";

  return (
    <main className="relative isolate flex min-h-dvh items-center justify-center overflow-hidden bg-[#160A20] px-5 py-10 text-[#FFF8F3]">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <span className="blob -top-24 -left-20 size-80 bg-[#FF6B6B]" />
        <span className="blob top-1/3 -right-28 size-96 bg-[#6B2A6E] [animation-delay:-6s]" />
        <span className="blob -bottom-28 left-1/4 size-80 bg-[#FFD3B6] opacity-30 [animation-delay:-12s]" />
        <span className="blob bottom-1/4 -left-24 size-72 bg-[#3B1651] [animation-delay:-3s]" />
      </div>
      <div aria-hidden className="intro pointer-events-none absolute inset-0 flex items-center justify-center">
        <p className="intro-logo text-5xl font-bold">Bae<span className="text-[#FF6B6B]">boo</span></p>
      </div>
      <div className="card-in w-full max-w-sm space-y-4 rounded-3xl border border-white/10 bg-[#160A20]/60 p-6 shadow-2xl backdrop-blur-xl">
        <Link href="/" className="block text-center text-2xl font-bold">Bae<span className="text-[#FF6B6B]">boo</span></Link>
        <h1 className="text-center text-xl font-semibold">{TITLE[view]}</h1>
        {!supabase && <p role="alert" className="text-sm text-[#FFD3B6]">Login isn't set up yet. Add the Supabase settings to .env.local and restart.</p>}
        {(view === "login" || view === "signup") && (
          <>
            <button type="button" onClick={google} disabled={busy || !supabase}
              className="flex w-full items-center justify-center gap-3 rounded-xl bg-white py-3 font-medium text-[#1F1A24] disabled:opacity-50">
              <FcGoogle size={20} aria-hidden /> Continue with Google
            </button>
            <p className="text-center text-xs text-white/50">or use your email</p>
          </>
        )}
        {preview && <Link href="/chat" className="block text-center text-sm font-semibold text-[#FF6B6B] underline">Preview the chat screen</Link>}
        <form onSubmit={submit} className="space-y-3">
          {view === "signup" && <input className={field} value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} autoComplete="name" aria-label="Name" placeholder="Name" />}
          {view !== "reset" && <input className={field} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" aria-label="Email" placeholder="Email" />}
          {view !== "forgot" && <input className={field} type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={view === "login" ? undefined : 8}
            autoComplete={view === "login" ? "current-password" : "new-password"} aria-label="Password" placeholder={view === "login" ? "Password" : "Password (8 or more characters)"} />}
          <button disabled={busy || !supabase} className="w-full rounded-xl bg-[#FF6B6B] py-3 font-semibold text-[#3B1651] disabled:opacity-50">{busy ? "Please wait…" : ACTION[view]}</button>
        </form>
        {message && <p role="status" className="text-center text-sm text-[#FFD3B6]">{message}</p>}
        <div className="flex justify-center gap-4 text-sm text-white/70">
          {view === "login" ? (
            <>
              <button onClick={() => go("signup")} className="underline">Create account</button>
              <button onClick={() => go("forgot")} className="underline">Forgot password?</button>
            </>
          ) : view !== "reset" && <button onClick={() => go("login")} className="underline">Back to log in</button>}
        </div>
      </div>
    </main>
  );
}
