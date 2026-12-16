import type { Metadata } from "next";
import Link from "next/link";
import { Wordmark } from "@/components/brand/Logo";
import { Contours } from "@/components/landing/Contours";
import { TryDiagnosis } from "@/components/try/TryDiagnosis";

export const metadata: Metadata = { title: "Try a live diagnosis", description: "Find the root cause behind a calculus topic you're stuck on. No account, no upload." };

const header = (
  <header className="flex flex-wrap items-center justify-between gap-3 px-5 md:px-10 py-4">
    <Link href="/" aria-label="Backtrack home" className="inline-flex items-center min-h-11"><Wordmark /></Link>
    <Link href="/login" className="btn btn-ghost btn-sm">Use my own notes</Link>
  </header>
);

/** `?topic=slope` starts straight on that concept: the landing page's worked example links here. */
export default async function TryPage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const { topic } = await searchParams;
  return (
    <main id="main" className="min-h-dvh bg-paper">
      <TryDiagnosis
        topic={typeof topic === "string" ? topic : null}
        intro={
          <section className="relative isolate overflow-clip bg-sand text-ink">
            <Contours />
            {header}
            <div className="px-5 md:px-10 pt-2 pb-10 sm:pb-12 max-w-3xl">
              <p className="chip bg-mint rotate-[-2deg]">Sample subject · differential calculus</p>
              <h1 className="mt-4 font-display text-[clamp(36px,5.4vw,64px)] font-extrabold leading-[0.98] tracking-[-0.04em]">Try a live diagnosis</h1>
              <p className="mt-3 text-lg text-ink-2 max-w-[34em]">
                Pick the topic that feels hardest. Answer a few questions and tap how sure you are. Backtrack digs down only where you&apos;re shaky and finds the missing foundation, then teaches it and checks again. About 5 minutes, no account.
              </p>
            </div>
          </section>
        }
        bar={
          <section className="relative isolate overflow-clip bg-sand text-ink">
            {header}
            <h1 className="sr-only">Try a live diagnosis</h1>
          </section>
        }
        footnote={<p className="mt-6 text-sm text-muted max-w-2xl">These sample questions are written in advance, so this demo is instant and nothing is saved. With your own notes, Backtrack writes questions for your material.</p>}
      />
    </main>
  );
}
