"use client";

import { useActionState, useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import { CalendarClock, LogOut, ShieldCheck } from "lucide-react";
import { signOut, upgradeGuest, type AuthState } from "@/app/auth/actions";
import { loadDemoReviews } from "@/app/app/review/actions";
import { useLang } from "@/components/providers/LangProvider";

function Submit({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return <button className="btn btn-primary justify-self-start" disabled={pending} aria-busy={pending}>{pending ? "Saving…" : children}</button>;
}

export function AccountPanel({ isGuest, email }: { isGuest: boolean; email: string | null }) {
  const [state, action] = useActionState<AuthState, FormData>(upgradeGuest, {});
  return (
    <section id="account" className="card p-6 grid gap-4 scroll-mt-24" aria-labelledby="acc-h">
      <h2 id="acc-h" className="text-xl font-extrabold flex items-center gap-2"><ShieldCheck size={20} aria-hidden /> Account</h2>
      {isGuest ? (
        <>
          <p className="text-muted">You&apos;re using a guest account. Add an email and password to keep your maps, progress and memory, and to sign in on another device.</p>
          <form action={action} className="grid gap-3 max-w-md">
            <label className="grid gap-1.5 font-semibold">Email<input className="field font-normal" type="email" name="email" autoComplete="email" required /></label>
            <label className="grid gap-1.5 font-semibold">Password<input className="field font-normal" type="password" name="password" autoComplete="new-password" minLength={6} required /></label>
            {state.error && <p role="alert" className="text-[#8a2443] font-semibold">{state.error}</p>}
            {state.ok && <p role="status" className="text-[#24603a] font-semibold">{state.ok}</p>}
            <Submit>Keep my work</Submit>
          </form>
        </>
      ) : (
        <p>Signed in as <strong>{email}</strong>.</p>
      )}
      <form action={signOut}><button className="btn btn-soft btn-sm"><LogOut size={16} aria-hidden /> Sign out</button></form>
    </section>
  );
}

export function LanguagePanel() {
  const { lang, setLang } = useLang();
  return (
    <section className="card p-6 grid gap-3" aria-labelledby="lang-h">
      <h2 id="lang-h" className="text-xl font-extrabold">Language</h2>
      <div className="flex gap-2" role="radiogroup" aria-labelledby="lang-h">
        {(["en", "hi"] as const).map((l) => (
          <button key={l} role="radio" aria-checked={lang === l} className={`btn btn-sm ${lang === l ? "btn-primary" : "btn-soft"}`} onClick={() => setLang(l)}>{l === "en" ? "English" : "हिन्दी"}</button>
        ))}
      </div>
      <p className="text-sm text-muted">Changes menus and speech input. AI answers follow the language of your notes.</p>
    </section>
  );
}

export function DemoPanel() {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <section className="card p-6 grid gap-3 border-2 border-dashed border-line" aria-labelledby="demo-h">
      <h2 id="demo-h" className="text-xl font-extrabold flex items-center gap-2"><CalendarClock size={20} aria-hidden /> Demo tools</h2>
      <p className="text-muted">For demos only. Quick checks normally appear 1, 3, 7 and 14 days after you master a concept. This makes up to 3 of your understood concepts due right now.</p>
      <button className="btn btn-soft justify-self-start" disabled={pending} onClick={() => start(async () => {
        const { count } = await loadDemoReviews();
        setMsg(count ? `${count} demo ${count === 1 ? "check is" : "checks are"} now due on your dashboard.` : "Master a concept first (pass Find the Flaw or Teach-Back), then try again.");
      })}>{pending ? "Loading…" : "Load demo reviews"}</button>
      {msg && <p role="status" className="font-semibold">{msg}</p>}
    </section>
  );
}
