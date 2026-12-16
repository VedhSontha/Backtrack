import type { Metadata } from "next";
import Link from "next/link";
import { Wordmark } from "@/components/brand/Logo";
import { LoginForm } from "@/components/auth/LoginForm";
import { safeNext } from "@/lib/safe-next";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string; mode?: string }> }) {
  const sp = await searchParams;
  const next = safeNext(sp.next);
  return (
    <main id="main" className="min-h-dvh grid lg:grid-cols-[1.05fr_1fr] bg-paper">
      <section className="relative hidden lg:flex flex-col justify-between bg-sand text-ink p-12 overflow-clip isolate">
        <Link href="/" aria-label="Backtrack home" className="inline-flex items-center min-h-11">
          <Wordmark />
        </Link>
        <div className="max-w-md">
          <p className="font-display text-[clamp(40px,4.4vw,64px)] font-extrabold leading-[0.98] tracking-[-0.045em] -rotate-2 origin-bottom-left [text-shadow:-2px_3px_#5e4470,-4px_6px_#14081a]">
            Stuck on one topic? The gap is usually underneath it.
          </p>
          <p className="mt-6 text-ink-2 text-lg max-w-sm">
            Backtrack turns your own notes into a map of what you need to know first, and keeps track of what you&apos;ve mastered.
          </p>
        </div>
        <svg aria-hidden className="absolute -right-24 -bottom-24 -z-10 w-[520px] text-white/10" viewBox="0 0 200 200" fill="none" stroke="currentColor">
          {Array.from({ length: 9 }).map((_, i) => (
            <ellipse key={i} cx="100" cy="100" rx={20 + i * 11} ry={14 + i * 9} transform={`rotate(${i * 7} 100 100)`} />
          ))}
        </svg>
      </section>
      <section className="flex flex-col justify-center px-5 py-10 sm:px-12">
        <div className="lg:hidden mb-8">
          <Link href="/" aria-label="Backtrack home" className="text-plum inline-flex items-center min-h-11">
            <Wordmark />
          </Link>
        </div>
        <LoginForm next={next} initialError={sp.error} initialMode={sp.mode === "signup" ? "signup" : "signin"} />
      </section>
    </main>
  );
}
