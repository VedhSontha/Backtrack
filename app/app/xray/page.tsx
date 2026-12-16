import type { Metadata } from "next";
import { PageHeader } from "@/components/shell/AppShell";
import { XRay } from "@/components/learn/XRay";
import { requireUser } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Mistake X-ray" };

export default async function XRayPage({ searchParams }: { searchParams: Promise<{ map?: string }> }) {
  await requireUser("/app/xray");
  const { map } = await searchParams;
  const supabase = await createServerSupabase();
  const { data } = await supabase.from("maps").select("id, title, created_at, subjects(name)").order("created_at", { ascending: false });
  // Newest map per subject.
  const seen = new Set<string>();
  const maps = (data ?? [])
    .map((m) => ({ id: m.id, label: (m.subjects as unknown as { name: string } | null)?.name ?? m.title }))
    .filter((m) => !seen.has(m.label) && seen.add(m.label));
  return (
    <>
      <PageHeader title="Mistake X-ray" sub="Snap a question you got wrong. Backtrack finds the exact line and the belief behind it." />
      <div className="px-5 md:px-10 pb-12">
        <XRay maps={maps} defaultMapId={map ?? null} />
      </div>
    </>
  );
}
