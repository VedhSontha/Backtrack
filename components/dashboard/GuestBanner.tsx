import Link from "next/link";
import { UserRound } from "lucide-react";

export function GuestBanner() {
  return (
    <div className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl bg-mint/40 border border-mint-dark/40 px-4 py-3">
      <UserRound size={18} aria-hidden />
      <p className="flex-1 min-w-52 font-semibold">You&apos;re using Backtrack as a guest. Add an email to keep your maps and progress.</p>
      <Link href="/app/settings#account" className="btn btn-soft btn-sm bg-card">Save my work</Link>
    </div>
  );
}
