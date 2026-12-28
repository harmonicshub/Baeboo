import Link from "next/link";

const NAV = [["Features", "#features"], ["How it works", "#how"], ["Roadmap", "#roadmap"], ["FAQ", "#faq"]];

const HIGHLIGHTS = [["2 modes", "Gist and Work"], ["Pidgin", "and English"], ["Your notes", "you control what it remembers"]];

const FEATURES = [
  ["💬", "Gist mode", "Relaxed talk for when you just want to say what's on your mind."],
  ["🛠️", "Work mode", "Practical help with clear next steps for your projects."],
  ["🧠", "Memory you control", "Tell Baeboo what to remember. Edit or delete it anytime."],
  ["🇳🇬", "Sounds like home", "Speak Pidgin and Baeboo replies in Pidgin."],
  ["🤝", "Honest friend", "Warm, but it will tell you when a plan has a problem."],
  ["🗂️", "Chat history", "Pick up any conversation from the sidebar."],
];

const STEPS = [
  ["1", "Say how far", "Open the chat and type whatever is on your mind."],
  ["2", "Pick your mode", "Gist to relax, Work to get things done."],
  ["3", "Teach it about you", "Add notes so you don't have to repeat yourself."],
];

const ROADMAP = [
  ["Now", "Chat, Gist and Work modes, memory"],
  ["Next", "File uploads and data analysis"],
  ["Later", "Images, graphics and voice"],
  ["Future", "Video, web search and agent tasks"],
];

const FAQ = [
  ["Is Baeboo a real person?", "No. Baeboo is an AI. It's good company, but it doesn't replace the people in your life."],
  ["Where are my chats kept?", "History and notes are saved in your browser. Recent messages and your notes are sent to the AI provider to create each reply."],
  ["Can it make images or videos?", "Not yet. They're on the roadmap."],
  ["Can it be wrong?", "Yes. Check anything important, especially health, money and legal matters."],
];

const btn = "inline-block rounded-full bg-[#FF6B6B] px-6 py-3 font-semibold text-[#3B1651] hover:brightness-105";
const card = "rounded-3xl border border-white/10 bg-white/5 p-6";
const accent = "text-[#FF6B6B]";
const h2 = "text-3xl font-bold tracking-tight md:text-4xl";

function Bubble({ me, children }: { me?: boolean; children: React.ReactNode }) {
  return (
    <p className={`w-fit max-w-[85%] rounded-2xl px-4 py-2 text-sm ${me ? "ml-auto bg-[#FF6B6B] text-[#3B1651]" : "bg-[#FFF8F3] text-[#1F1A24]"}`}>
      {children}
    </p>
  );
}

export default function Home() {
  return (
    <div className="min-h-dvh scroll-smooth bg-[#160A20] text-[#FFF8F3]">
      <header className="sticky top-3 z-10 mx-auto max-w-5xl px-3">
        <nav className="flex items-center justify-between rounded-full border border-white/10 bg-[#3B1651]/90 py-2 pr-2 pl-5 backdrop-blur">
          <span className="text-lg font-bold">Bae<span className={accent}>boo</span></span>
          <div className="hidden gap-6 text-sm md:flex">
            {NAV.map(([label, href]) => <a key={href} href={href} className="hover:text-[#FFD3B6]">{label}</a>)}
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm hover:text-[#FFD3B6]">Log in</Link>
            <Link href="/login?mode=signup" className={`${btn} !px-4 !py-2 text-sm`}>Sign up</Link>
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-5xl space-y-24 px-5 py-16">
        <section className="grid items-center gap-10 md:grid-cols-2">
          <div className="space-y-6">
            <p className="w-fit rounded-full border border-[#FF6B6B]/40 px-3 py-1 text-xs text-[#FFD3B6]">Bae to Boos and Boo to Baes</p>
            <h1 className="text-5xl leading-tight font-bold tracking-tight md:text-6xl">
              Nobody to gist with <span className={accent}>at midnight?</span>
            </h1>
            <p className="text-lg text-white/70">Baeboo is your AI companion and project partner. Talk things through, plan your week and sort out what's pending.</p>
            <div className="flex flex-wrap gap-3">
              <Link href="/chat" className={btn}>Start chatting</Link>
              <a href="#how" className="rounded-full border border-white/20 px-6 py-3">See how it works</a>
            </div>
          </div>
          <div className="mx-auto w-full max-w-xs rounded-[2.5rem] border-8 border-[#3B1651] bg-[#24102F] p-4 shadow-2xl shadow-[#FF6B6B]/20 md:rotate-3">
            <p className="pb-4 text-center text-sm font-semibold">Baeboo <span className="text-white/50">· AI</span></p>
            <div className="space-y-3 pb-16">
              <Bubble me>You dey awake?</Bubble>
              <Bubble>I dey. Wetin happen?</Bubble>
              <Bubble me>Too much for my head tonight.</Bubble>
              <Bubble>Okay, take am one by one. Which one heavy pass?</Bubble>
            </div>
          </div>
        </section>

        <section className="grid gap-4 border-y border-white/10 py-6 text-center sm:grid-cols-3">
          {HIGHLIGHTS.map(([big, small]) => (
            <div key={big}><p className="text-2xl font-bold">{big}</p><p className="text-sm text-white/60">{small}</p></div>
          ))}
        </section>

        <section id="features" className="scroll-mt-24 space-y-8">
          <h2 className={`${h2} text-center`}>One Baeboo, <span className={accent}>many ways to help.</span></h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(([icon, title, text]) => (
              <div key={title} className={card}>
                <p className="text-2xl" aria-hidden>{icon}</p>
                <h3 className="pt-4 pb-1 font-semibold">{title}</h3>
                <p className="text-sm text-white/60">{text}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="how" className="grid scroll-mt-24 gap-8 md:grid-cols-2">
          <div className="space-y-4">
            <h2 className={h2}>From "how far" to <span className={accent}>sorted.</span></h2>
            <p className="text-white/70">Start with a simple hello. No setup, no long form.</p>
          </div>
          <ol className="space-y-3">
            {STEPS.map(([n, title, text]) => (
              <li key={n} className={`${card} flex gap-4`}>
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#FFD3B6] font-bold text-[#3B1651]">{n}</span>
                <div><h3 className="font-semibold">{title}</h3><p className="text-sm text-white/60">{text}</p></div>
              </li>
            ))}
          </ol>
        </section>

        <section id="roadmap" className="scroll-mt-24 space-y-8 rounded-3xl bg-[#FFF8F3] p-8 text-[#1F1A24]">
          <h2 className={`${h2} text-[#3B1651]`}>Baeboo is still growing.</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {ROADMAP.map(([when, what]) => (
              <div key={when} className="rounded-2xl bg-[#FFD3B6]/50 p-4">
                <p className="font-bold text-[#3B1651]">{when}</p><p className="text-sm">{what}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="faq" className="mx-auto max-w-2xl scroll-mt-24 space-y-3">
          <h2 className={`${h2} pb-4 text-center`}>Questions</h2>
          {FAQ.map(([q, a]) => (
            <details key={q} className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <summary className="cursor-pointer font-medium">{q}</summary>
              <p className="pt-2 text-sm text-white/70">{a}</p>
            </details>
          ))}
        </section>

        <section className="space-y-5 rounded-3xl bg-linear-to-br from-[#3B1651] to-[#6B2A6E] p-10 text-center">
          <h2 className={h2}>Your Boo dey wait.</h2>
          <p className="text-white/70">Come gist, or bring that project you keep postponing.</p>
          <Link href="/chat" className={btn}>Start chatting</Link>
        </section>
      </main>

      <footer className="border-t border-white/10 py-8 text-center text-sm text-white/50">
        © 2026 Baeboo · Built in Nigeria · Baeboo is an AI and can make mistakes.
      </footer>
    </div>
  );
}
