import type { Mastery, MapLink, MapNode } from "@/lib/graph/types";
import type { EventKind } from "@/lib/planner";
import type { TopicStatus } from "@/lib/progress";

export type SubjectRow = { id: string; name: string; color: string; icon: string; published: boolean; created_at: string };
export type TopicRow = { id: string; subject_id: string; title: string; status: TopicStatus; position: number; notes: string; node_id: string | null };
export type TodoRow = { id: string; title: string; due_date: string | null; subject_id: string | null; topic_id: string | null; done: boolean; created_at: string };
export type EventRow = { id: string; subject_id: string | null; kind: EventKind; title: string; starts_at: string };
export type MaterialRow = { id: string; subject_id: string; filename: string; pages: number; created_at: string };
export type MapRow = { id: string; subject_id: string; title: string; nodes: MapNode[]; links: MapLink[]; created_at: string };
export type MasteryRow = { node_id: string; state: Mastery; updated_at: string };
export type MemoryKind = "misconception" | "strength" | "preference" | "session";
export type MemoryRow = { id: string; kind: MemoryKind; map_id: string | null; node_id: string | null; text: string; weight: number; created_at: string; updated_at: string };

export type ActionResult = { error?: string };

export const SUBJECT_COLORS = ["#5fb37a", "#e9b43a", "#ff713b", "#b23a5b", "#3d8bd4", "#7d5bbe", "#2a9d8f", "#7d8a82"] as const;
export const SUBJECT_ICONS = ["book", "calculator", "flask", "atom", "globe", "dna", "pen", "code"] as const;
