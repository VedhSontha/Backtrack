import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Wordmark } from "@/components/brand/Logo";
import { Contours } from "@/components/landing/Contours";
import { HeroMap } from "@/components/landing/HeroMap";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { MagneticLink } from "@/components/landing/MagneticLink";
import { TiltHeadline } from "@/components/landing/TiltHeadline";

export const metadata: Metadata = {
  title: "Backtrack: find the gap behind the gap",
  description: "Drop in your notes. Backtrack builds a 3D map of how the ideas connect, then finds the missing foundation behind the topic you're stuck on.",
};


const FAQ = [
  { q: "Is it free?", a: "Yes. Backtrack runs on free tiers (Google's Gemini AI, Supabase and Vercel). There is a daily limit on AI requests so it stays free for everyone." },
  { q: "What happens to my notes?", a: "Your PDF is stored in a private folder only your account can read. The text is sent to Google's Gemini AI to build the map and the questions. Don't upload anything with personal details." },
  { q: "Can the AI be wrong?", a: "Yes. Lessons cite the page of your notes they come from so you can check. The diagnosis questions are multiple choice, marked against a fixed answer key the moment you pick." },
  { q: "Do I need an account?", a: "No. Start as a guest; add an email later in Settings if you want to keep your work across devices." },
  { q: "Does it work in Hindi?", a: "Menus and speech input switch to Hindi in Settings. The AI answers in the language of your notes." },
];

export default function Home() {
  return (
    <main id="main">
      <section className="relative isolate overflow-clip bg-sand text-ink">
        <Contours />
        <header className="flex items-center justify-between gap-4 px-5 md:px-10 py-5">
          <Wordmark />
          <nav aria-label="Main" className="flex items-center gap-2">
            <span className="hidden sm:block"><a href="#how" className="btn btn-ghost btn-sm">How it works</a></span>
            <Link href="/login" className="btn btn-ghost btn-sm">Sign in</Link>
          </nav>
        </header>

        <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] gap-10 lg:gap-6 items-center px-5 md:px-10 pt-6 pb-20 lg:pb-28 min-h-[max(620px,88svh)]">
          <div className="grid gap-7 text-center lg:text-left justify-items-center lg:justify-items-start">
            <div className="relative">
              <TiltHeadline>
                Find the gap{" "}
                <br />
                behind the gap.
              </TiltHeadline>
              <svg className="scribble absolute -bottom-4 left-[8%] w-[60%] text-indigo" viewBox="0 0 400 30" fill="none" aria-hidden>
                <path d="M4 20C70 6 150 4 220 12S350 24 396 8" stroke="currentColor" strokeWidth="7" strokeLinecap="round" />
              </svg>
            </div>
            <p className="rise max-w-[26em] text-[clamp(17px,1.4vw,21px)] leading-relaxed text-ink-2 text-pretty" style={{ animationDelay: ".2s" }}>
              Stuck on the chain rule? The real problem is often two steps underneath. Drop in your notes: Backtrack maps how the ideas connect, then finds the one missing foundation and walks you back up.
            </p>
            <div className="rise flex flex-wrap justify-center lg:justify-start gap-3" style={{ animationDelay: ".35s" }}>
              <MagneticLink href="/try" className="btn btn-primary">Try a live diagnosis <ArrowRight size={18} aria-hidden /></MagneticLink>
              <Link href="/login" className="btn btn-ghost">Use my own notes</Link>
            </div>
          </div>
          <div className="relative w-full max-w-[640px] justify-self-center">
            <HeroMap />
          </div>
        </div>
      </section>

      <section className="px-5 md:px-10 py-20 bg-paper" aria-labelledby="why-h">
        <div className="max-w-5xl mx-auto grid gap-10">
          <div className="max-w-2xl">
            <p className="chip rotate-[-2deg]">Why Backtrack</p>
            <h2 id="why-h" className="mt-3 text-[clamp(32px,4.4vw,54px)] font-extrabold">Both wrong. For different reasons.</h2>
            <p className="mt-3 text-lg text-muted">Find the slope of the line through (1, 2) and (9, 8). The answer is 3/4. A mark scheme gives both students the same zero, but they need completely different help.</p>
          </div>
          <div className="grid md:grid-cols-2 gap-6">
            {[
              { who: "Student A", line: "Slope = 8 / 6 = 4/3", root: "Slope", why: "Divides run by rise. Simplifies fine; has the formula upside down.", fix: "A short lesson on rise over run." },
              { who: "Student B", line: "Slope = 6 / 8 = 3/8", root: "Fractions", why: "Sets up rise over run correctly, then halves only the top. The gap is underneath the topic.", fix: "Back to simplifying fractions first, then slope makes sense." },
            ].map((s, i) => (
              <article key={s.who} className={`print-card p-6 ${i ? "rotate-[1.5deg]" : "rotate-[-1.2deg]"}`}>
                <p className="text-sm font-semibold text-muted">{s.who} · example</p>
                <p className="mt-3 font-mono text-lg rounded-xl bg-m-gap/10 px-3 py-2">{s.line} <span className="text-[#8a2443] font-sans text-sm font-bold">✗</span></p>
                <p className="mt-4"><span className="font-bold">Root cause: </span><span className="chip"><span className="dot bg-m-gap" aria-hidden />{s.root}</span></p>
                <p className="mt-2">{s.why}</p>
                <p className="mt-2 font-semibold">{s.fix}</p>
              </article>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Link href="/try?topic=slope" className="btn btn-primary">Try this exact problem <ArrowRight size={18} aria-hidden /></Link>
            <p className="text-muted">Same question, no account. See which student you are.</p>
          </div>
        </div>
      </section>

      <section id="how" className="px-5 md:px-10 py-20 bg-paper-2 scroll-mt-4" aria-labelledby="how-h">
        <div className="max-w-5xl mx-auto">
          <h2 id="how-h" className="text-[clamp(32px,4.4vw,54px)] font-extrabold max-w-2xl">Seven steps, each one handing you to the next.</h2>
          <HowItWorks />
        </div>
      </section>

      <section className="px-5 md:px-10 py-20 bg-paper" aria-labelledby="honest-h">
        <div className="max-w-3xl mx-auto print-card p-8 rotate-[-0.6deg]">
          <h2 id="honest-h" className="text-[clamp(28px,3.4vw,40px)] font-extrabold">What happened when students tried it</h2>
          <p className="mt-3 text-lg">Backtrack has a built-in pilot mode: students join anonymously with a code, take a short quiz, use Backtrack, then take a matched quiz with different questions. Every run is reported, including the ones where it didn&apos;t help.</p>
          <p className="mt-3 text-muted">Quizzes are multiple choice and marked automatically, never by the AI.</p>
        </div>
      </section>

      <section className="px-5 md:px-10 py-20 bg-paper-2" aria-labelledby="faq-h">
        <div className="max-w-3xl mx-auto">
          <h2 id="faq-h" className="text-[clamp(28px,3.4vw,40px)] font-extrabold">Questions</h2>
          <div className="mt-6 grid gap-3">
            {FAQ.map((f) => (
              <details key={f.q} className="card p-5 group">
                <summary className="cursor-pointer font-bold text-lg min-h-11 flex items-center">{f.q}</summary>
                <p className="mt-2 text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="relative isolate overflow-clip bg-sand text-ink px-5 md:px-10 py-20 text-center">
        <Contours />
        <h2 className="text-[clamp(32px,4.4vw,54px)] font-extrabold">What are you stuck on?</h2>
        <p className="mt-3 text-ink-2 text-lg">Two minutes to your root cause. No account, no upload.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <MagneticLink href="/try" className="btn btn-primary">Try a live diagnosis <ArrowRight size={18} aria-hidden /></MagneticLink>
          <Link href="/login" className="btn btn-ghost">Use my own notes</Link>
        </div>
      </section>

      <footer className="bg-sand border-t border-line text-ink-2 px-5 md:px-10 py-8 text-sm flex flex-wrap gap-4 justify-between">
        <p>Backtrack · built for Ryze Hacks 2026 (AI in Education). AI output can be wrong: check it against your notes.</p>
        <p>Powered by Google Gemini (free tier), Supabase and Vercel.</p>
      </footer>
    </main>
  );
}
