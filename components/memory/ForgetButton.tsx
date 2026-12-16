"use client";

import { useTransition } from "react";
import { X } from "lucide-react";
import { forgetAll, forgetMemory } from "@/app/app/memory/actions";

export function ForgetButton({ id, label }: { id: string; label: string }) {
  const [pending, start] = useTransition();
  return (
    <button className="grid place-items-center size-11 rounded-full hover:bg-paper-2 shrink-0" aria-label={`Forget: ${label}`} disabled={pending} onClick={() => start(() => forgetMemory(id))}>
      <X size={16} aria-hidden />
    </button>
  );
}

export function ForgetAll() {
  const [pending, start] = useTransition();
  return (
    <button className="btn btn-ghost btn-sm" disabled={pending} onClick={() => { if (confirm("Forget everything Backtrack remembers about you? Your maps and progress stay.")) start(() => forgetAll()); }}>
      {pending ? "Forgetting…" : "Forget everything"}
    </button>
  );
}
