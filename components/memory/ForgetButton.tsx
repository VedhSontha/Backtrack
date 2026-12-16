"use client";

import { useTransition } from "react";
import { X } from "lucide-react";
import { forgetAll, forgetMemory } from "@/app/app/memory/actions";
import { HoldButton } from "@/components/ui/HoldButton";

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
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <HoldButton className="btn btn-ghost btn-sm" disabled={pending} onConfirm={() => start(() => forgetAll())}>
        {pending ? "Forgetting…" : "Hold to forget everything"}
      </HoldButton>
      <span className="text-sm text-muted">Your maps and progress stay.</span>
    </div>
  );
}
