import Link from "next/link";
import { UserRound } from "lucide-react";

export function GuestBanner() {
  return (
    <div className="mb-4 flex items-center gap-2 text-sm text-ink-2">
      <UserRound size={16} className="shrink-0" aria-hidden />
      <p className="flex-1 min-w-0 font-semibold">Guest session<span className="max-sm:hidden"> · Add an email to keep your maps and progress.</span></p>
      <Link href="/app/settings#account" className="inline-flex items-center min-h-11 font-bold underline underline-offset-4">Save my work</Link>
    </div>
  );
}
