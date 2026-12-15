"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { UserRound } from "lucide-react";
import { continueAsGuest, signIn, signUp, type AuthState } from "@/app/auth/actions";
import { useLang } from "@/components/providers/LangProvider";

function Submit({ label, className }: { label: string; className: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending} aria-busy={pending}>
      {pending ? "…" : label}
    </button>
  );
}

export function LoginForm({ next, initialError, initialMode }: { next: string; initialError?: string; initialMode: "signin" | "signup" }) {
  const { t } = useLang();
  const [mode, setMode] = useState<"signin" | "signup">(initialMode);
  const [inState, inAction] = useActionState<AuthState, FormData>(signIn, {});
  const [upState, upAction] = useActionState<AuthState, FormData>(signUp, {});
  const state = mode === "signin" ? inState : upState;
  const error = state.error ?? initialError;

  return (
    <div className="w-full max-w-md mx-auto lg:mx-0">
      <h1 className="text-[clamp(32px,4vw,44px)] font-extrabold">
        {mode === "signin" ? t("Welcome back", "फिर से स्वागत है") : t("Create your account", "अपना खाता बनाएं")}
      </h1>
      <p className="mt-2 text-muted">
        {mode === "signin"
          ? t("Sign in to pick up where you left off.", "जहां छोड़ा था वहीं से शुरू करें।")
          : t("Your maps, planner and progress are saved to it.", "आपके मैप, योजना और प्रगति इसमें सहेजे जाएंगे।")}
      </p>

      <form action={continueAsGuest} className="mt-7">
        <input type="hidden" name="next" value={next} />
        <button type="submit" className="btn btn-soft w-full">
          <UserRound size={18} aria-hidden /> {t("Continue as guest", "मेहमान के रूप में जारी रखें")}
        </button>
        <p className="mt-2 text-sm text-muted text-center">{t("No sign-up. You can add an email later to keep your work.", "बिना साइन-अप। बाद में ईमेल जोड़कर काम सहेज सकते हैं।")}</p>
      </form>

      <div className="my-6 flex items-center gap-3 text-sm text-muted" aria-hidden>
        <span className="h-px flex-1 bg-line" /> {t("or", "या")} <span className="h-px flex-1 bg-line" />
      </div>

      <form action={mode === "signin" ? inAction : upAction} className="grid gap-4" noValidate>
        <input type="hidden" name="next" value={next} />
        {mode === "signup" && (
          <label className="grid gap-1.5 font-semibold">
            {t("Your name", "आपका नाम")}
            <input name="displayName" className="field font-normal" autoComplete="nickname" maxLength={40} />
          </label>
        )}
        <label className="grid gap-1.5 font-semibold">
          {t("Email", "ईमेल")}
          <input name="email" type="email" required className="field font-normal" autoComplete="email" />
        </label>
        <label className="grid gap-1.5 font-semibold">
          {t("Password", "पासवर्ड")}
          <input
            name="password"
            type="password"
            required
            minLength={6}
            className="field font-normal"
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
          />
        </label>
        {error && (
          <p role="alert" className="rounded-xl bg-[#b23a5b14] text-[#8a2443] px-4 py-3 text-sm font-semibold">
            {error}
          </p>
        )}
        {state.ok && (
          <p role="status" className="rounded-xl bg-[#5fb37a1f] text-[#24603a] px-4 py-3 text-sm font-semibold">
            {state.ok}
          </p>
        )}
        <Submit
          className="btn btn-primary w-full mt-1"
          label={mode === "signin" ? t("Sign in", "साइन इन करें") : t("Create account", "खाता बनाएं")}
        />
      </form>

      <p className="mt-6 text-center text-sm">
        {mode === "signin" ? t("New here?", "नए हैं?") : t("Already have an account?", "पहले से खाता है?")}{" "}
        <button type="button" className="font-bold underline underline-offset-4 min-h-11" onClick={() => setMode(mode === "signin" ? "signup" : "signin")}>
          {mode === "signin" ? t("Create an account", "खाता बनाएं") : t("Sign in", "साइन इन करें")}
        </button>
      </p>
    </div>
  );
}
