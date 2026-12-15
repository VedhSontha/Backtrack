"use client";

import { useState, useTransition } from "react";
import { Copy } from "lucide-react";
import { setPilotStatus } from "@/app/app/pilot/actions";

export function PilotControls({ pilotId, code, status }: { pilotId: string; code: string; status: "draft" | "open" | "closed" }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const path = `/pilot/${code}`;
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-mono text-3xl font-extrabold tracking-widest" aria-label={`Pilot code ${code.split("").join(" ")}`}>{code}</span>
        <span className="chip">{status === "draft" ? "Draft: not open yet" : status === "open" ? "Open: students can join" : "Closed"}</span>
      </div>
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-soft btn-sm" onClick={async () => { await navigator.clipboard.writeText(`${window.location.origin}${path}`); setMsg("Link copied. Send it to participants."); }}>
          <Copy size={16} aria-hidden /> Copy join link
        </button>
        {status !== "open" && (
          <button className="btn btn-primary btn-sm" disabled={pending} onClick={() => start(async () => { const r = await setPilotStatus(pilotId, "open"); setMsg(r.error ?? "Open. Quizzes are now locked."); })}>
            {status === "closed" ? "Reopen" : "Open to participants"}
          </button>
        )}
        {status === "open" && (
          <button className="btn btn-ghost btn-sm" disabled={pending} onClick={() => start(async () => { const r = await setPilotStatus(pilotId, "closed"); setMsg(r.error ?? "Closed. No one new can join."); })}>Close</button>
        )}
      </div>
      {msg && <p role="status" className="font-semibold">{msg}</p>}
    </div>
  );
}
