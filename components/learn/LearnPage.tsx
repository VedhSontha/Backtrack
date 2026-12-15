import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { loadMap } from "@/lib/db/maps";
import { MASTERY_LABEL } from "@/lib/mastery";

/** Server wrapper shared by the learning pages: checks access, loads the concept, renders the header. */
export async function LearnPage({
  mapId,
  nodeId,
  feature,
  title,
  target,
  children,
}: {
  mapId: string;
  nodeId: string | undefined;
  feature: string;
  title: string;
  /** The concept the student was originally stuck on, when it differs from this one. */
  target?: string | null;
  children: (ctx: { nodeName: string; nodeId: string; subjectId: string; targetName: string | null }) => React.ReactNode;
}) {
  await requireUser(`/app/map/${mapId}/${feature}${nodeId ? `?node=${encodeURIComponent(nodeId)}` : ""}`);
  const loaded = await loadMap(mapId);
  if (!loaded) notFound();
  const node = loaded.map.nodes.find((n) => n.id === nodeId);
  if (!node) notFound();
  const m = loaded.mastery[node.id] ?? "untested";
  return (
    <div className="px-5 md:px-10 pt-6 pb-12">
      <Link href={`/app/map/${mapId}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted min-h-11"><ArrowLeft size={16} aria-hidden /> {loaded.map.title}</Link>
      <p className="text-sm font-bold uppercase tracking-wider text-muted">{title}</p>
      <h1 className="text-[clamp(30px,4.4vw,50px)] font-extrabold leading-none mt-1 mb-2">{node.name}</h1>
      <p className="mb-6 flex items-center gap-2 text-muted"><span className="dot" style={{ background: `var(--m-${m})` }} aria-hidden /> {MASTERY_LABEL[m]}</p>
      {children({ nodeName: node.name, nodeId: node.id, subjectId: loaded.map.subject_id, targetName: loaded.map.nodes.find((n) => n.id === target)?.name ?? null })}
    </div>
  );
}
