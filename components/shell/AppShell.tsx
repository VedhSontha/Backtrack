"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import {
  LayoutDashboard, BookOpen, CalendarDays, Brain, FlaskConical, Settings, Menu, ScanLine, X,
} from "lucide-react";
import { Wordmark } from "@/components/brand/Logo";
import { useLang } from "@/components/providers/LangProvider";

type NavItem = { href: string; en: string; hi: string; icon: typeof LayoutDashboard; exact?: boolean };

const NAV: NavItem[] = [
  { href: "/app", en: "Dashboard", hi: "डैशबोर्ड", icon: LayoutDashboard, exact: true },
  { href: "/app/subjects", en: "Subjects", hi: "विषय", icon: BookOpen },
  { href: "/app/planner", en: "Planner", hi: "योजना", icon: CalendarDays },
  { href: "/app/memory", en: "Memory", hi: "याददाश्त", icon: Brain },
  { href: "/app/pilot", en: "Pilot study", hi: "पायलट अध्ययन", icon: FlaskConical },
  { href: "/app/settings", en: "Settings", hi: "सेटिंग्स", icon: Settings },
];

const DOCK = NAV.slice(0, 4);

function isActive(pathname: string, item: NavItem) {
  return item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(item.href + "/");
}

export function AppShell({ children, userName }: { children: React.ReactNode; userName?: string }) {
  const pathname = usePathname();
  const { t, lang, setLang } = useLang();
  const moreRef = useRef<HTMLDialogElement>(null);

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[264px_1fr]">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col gap-6 bg-sand text-ink px-5 py-6 sticky top-0 h-dvh">
        <Link href="/app" className="px-2 inline-flex items-center min-h-11" aria-label="Backtrack home">
          <Wordmark />
        </Link>
        <nav aria-label={t("Main", "मुख्य")} className="flex flex-col gap-1">
          {NAV.map((item) => {
            const active = isActive(pathname, item);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 min-h-11 px-3 rounded-2xl font-semibold transition-colors ${
                  active ? "bg-mint text-ink" : "text-ink-2 hover:bg-ink/5"
                }`}
              >
                <Icon size={19} aria-hidden />
                {t(item.en, item.hi)}
              </Link>
            );
          })}
        </nav>
        <Link href="/app/xray" className="btn btn-ghost btn-sm mt-2">
          <ScanLine size={18} aria-hidden /> {t("Mistake X-ray", "गलती एक्स-रे")}
        </Link>
        <div className="mt-auto flex items-center justify-between gap-2 px-2 text-sm text-muted">
          <span className="truncate">{userName ?? ""}</span>
          <button
            className="chip bg-ink/5 text-ink min-h-11 min-w-11 justify-center"
            onClick={() => setLang(lang === "en" ? "hi" : "en")}
            aria-label={t("Switch to Hindi", "अंग्रेज़ी में बदलें")}
          >
            {lang === "en" ? "हिंदी" : "English"}
          </button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between bg-sand text-ink px-4 h-14">
        <Link href="/app" aria-label="Backtrack home" className="inline-flex items-center min-h-11">
          <Wordmark />
        </Link>
        <div className="flex items-center gap-1">
          <Link href="/app/xray" className="grid place-items-center size-11 rounded-full hover:bg-ink/5" aria-label={t("Mistake X-ray", "गलती एक्स-रे")}>
            <ScanLine size={20} aria-hidden />
          </Link>
          <button className="grid place-items-center size-11 rounded-full hover:bg-ink/5" aria-label={t("More", "और")} onClick={() => moreRef.current?.showModal()}>
            <Menu size={22} aria-hidden />
          </button>
        </div>
      </header>

      <main id="main" className="min-w-0 pb-28 lg:pb-10">
        {children}
      </main>

      {/* Mobile dock */}
      <nav aria-label={t("Main", "मुख्य")} className="lg:hidden fixed bottom-3 inset-x-3 z-30 flex justify-around rounded-2xl bg-card text-ink p-1.5 ring-1 ring-ink/10 shadow-[0_10px_30px_#2a1f1a26]">
        {DOCK.map((item) => {
          const active = isActive(pathname, item);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 min-h-13 flex-1 rounded-xl text-[11px] font-bold ${active ? "bg-mint text-ink" : "text-ink-2"}`}
            >
              <Icon size={19} aria-hidden />
              {t(item.en, item.hi).split(" ")[0]}
            </Link>
          );
        })}
      </nav>

      <dialog ref={moreRef} className="sheet" aria-label={t("More", "और")}>
        <div className="p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xl font-extrabold">{t("Go to", "यहां जाएं")}</h2>
            <button className="grid place-items-center size-11 rounded-full hover:bg-paper-2" onClick={() => moreRef.current?.close()} aria-label={t("Close", "बंद करें")}>
              <X size={20} aria-hidden />
            </button>
          </div>
          <div className="grid gap-1">
            {NAV.map((item) => {
              const Icon = item.icon;
              return (
                <Link key={item.href} href={item.href} onClick={() => moreRef.current?.close()} className="flex items-center gap-3 min-h-12 px-3 rounded-2xl hover:bg-paper-2 font-semibold">
                  <Icon size={19} aria-hidden /> {t(item.en, item.hi)}
                </Link>
              );
            })}
            <button className="flex items-center gap-3 min-h-12 px-3 rounded-2xl hover:bg-paper-2 font-semibold" onClick={() => setLang(lang === "en" ? "hi" : "en")}>
              <span aria-hidden className="w-[19px] text-center">अ</span> {lang === "en" ? "हिंदी में देखें" : "View in English"}
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}

export function PageHeader({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 px-5 md:px-10 pt-8 pb-6">
      <div className="max-w-2xl">
        <h1 className="text-[clamp(30px,4vw,46px)] font-extrabold">{title}</h1>
        {sub && <p className="mt-2 text-muted text-[1.05rem]">{sub}</p>}
      </div>
      {action}
    </div>
  );
}
