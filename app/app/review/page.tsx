import type { Metadata } from "next";
import { PageHeader } from "@/components/shell/AppShell";
import { ReviewRunner } from "@/components/learn/ReviewRunner";
import { requireUser } from "@/lib/auth";
import { loadDueReviews } from "@/lib/db/reviews";

export const metadata: Metadata = { title: "Quick checks" };

export default async function ReviewPage() {
  await requireUser("/app/review");
  const due = await loadDueReviews();
  return (
    <>
      <PageHeader title="Quick checks" sub="One question per concept, spaced out over 1, 3, 7 and 14 days so what you fixed stays fixed." />
      <div className="px-5 md:px-10 pb-12"><ReviewRunner due={due} /></div>
    </>
  );
}
