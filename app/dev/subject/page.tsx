import { notFound } from "next/navigation";
import { SubjectView } from "@/components/subjects/SubjectView";
import { demoGraph, demoMastery } from "@/lib/demo/calculus";
import type { EventRow, MapRow, MaterialRow, TopicRow } from "@/lib/db/types";

// Development-only preview of a subject page with sample data and a deliberately long name.
export default function DevSubject() {
  if (process.env.NODE_ENV === "production") notFound();
  const sid = "s1";
  const topics: TopicRow[] = demoGraph.nodes.slice(0, 8).map((n, i) => ({ id: `t${i}`, subject_id: sid, title: n.name, status: i < 3 ? "done" : i < 5 ? "in_progress" : "not_started", position: i, notes: "", node_id: n.id }));
  const materials: MaterialRow[] = [
    { id: "m1", subject_id: sid, filename: "Differentiation-chapter-3-lecture-notes-final-v2.pdf", pages: 24, created_at: "2026-12-10T10:00:00Z" },
    { id: "m2", subject_id: sid, filename: "Past paper 2025.pdf", pages: 8, created_at: "2026-12-11T10:00:00Z" },
  ];
  const map: MapRow = { id: "map1", subject_id: sid, title: "Differential calculus", nodes: demoGraph.nodes, links: demoGraph.links, created_at: "2026-12-11T10:00:00Z" };
  const events: EventRow[] = [
    { id: "e1", subject_id: sid, kind: "exam", title: "Calculus mid-term (Paper 1, non-calculator)", starts_at: "2026-12-22T09:00:00Z" },
    { id: "e2", subject_id: sid, kind: "quiz", title: "Chain rule quiz", starts_at: "2026-12-18T09:00:00Z" },
  ];
  return (
    <main id="main" className="min-h-dvh bg-paper">
      <SubjectView subject={{ id: sid, name: "Further Mathematics: Differential Calculus", color: "#4349b8", icon: "calculator", published: false }} topics={topics} materials={materials} map={map} mastery={demoMastery} events={events} />
    </main>
  );
}
