"use client";

import { useState } from "react";
import { Check, Copy, Download } from "lucide-react";
import { pilotSummary, toCSV, type RunLite } from "@/lib/pilot";

const STAGE_LABEL: Record<string, string> = { pre: "Quiz 1", diagnose: "Diagnosing", lesson: "Lesson", teach: "Teach-Back", post: "Quiz 2", feedback: "Feedback", done: "Finished" };

export function PilotResults({ title, runs }: { title: string; runs: (RunLite & { stage: string })[] }) {
  const s = pilotSummary(runs);
  const [copied, setCopied] = useState(false);
  const diagRight = runs.filter((r) => r.feedback?.diagnosis === "yes").length;
  const diagPartly = runs.filter((r) => r.feedback?.diagnosis === "partly").length;
  const withFeedback = runs.filter((r) => r.feedback).length;
  const summary = [
    `Pilot: ${title}. ${s.n} participants joined, ${s.completed} completed both quizzes.`,
    s.completed ? `Average quiz score went from ${s.avgPre}% to ${s.avgPost}% (${s.avgChange >= 0 ? "+" : ""}${s.avgChange} points). ${s.improved} improved, ${s.same} stayed the same, ${s.worse} got worse.` : "",
    withFeedback ? `Asked whether the diagnosis was right: ${diagRight} yes, ${diagPartly} partly, ${withFeedback - diagRight - diagPartly} no.` : "",
    `Small, unblinded sample with no control group: quiz B came right after the session, so this shows short-term change, not proof of learning.`,
  ].filter(Boolean).join(" ");

  function download() {
    const url = URL.createObjectURL(new Blob([toCSV(runs)], { type: "text/csv" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `backtrack-pilot-${title.replace(/\W+/g, "-").toLowerCase()}.csv` });
    a.click();
    URL.revokeObjectURL(url);
  }

  if (!runs.length) return <p className="text-muted">No one has joined yet.</p>;
  return (
    <div className="grid gap-4">
      <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[["Completed", `${s.completed} / ${s.n}`], ["Before", `${s.avgPre}%`], ["After", `${s.avgPost}%`], ["Change", `${s.avgChange >= 0 ? "+" : ""}${s.avgChange} pts`]].map(([k, v]) => (
          <div key={k} className="card p-4"><dt className="text-sm text-muted font-semibold">{k}</dt><dd className="font-display text-2xl font-extrabold">{v}</dd></div>
        ))}
      </dl>
      <div className="overflow-x-auto card">
        <table className="w-full text-left text-sm">
          <thead className="bg-paper-2"><tr>{["", "Quiz 1", "Quiz 2", "Change", "Root cause found", "Sure but wrong", "Diagnosis right?", "Comment", "Status"].map((h) => <th key={h} scope="col" className="px-3 py-2 font-bold">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-line">
            {runs.map((r) => {
              const ch = r.pre && r.post ? r.post.correct - r.pre.correct : null;
              return (
                <tr key={r.participant_label}>
                  <th scope="row" className="px-3 py-2 font-bold">{r.participant_label}</th>
                  <td className="px-3 py-2">{r.pre ? `${r.pre.correct}/${r.pre.total}` : "–"}</td>
                  <td className="px-3 py-2">{r.post ? `${r.post.correct}/${r.post.total}` : "–"}</td>
                  <td className={`px-3 py-2 font-bold ${ch === null ? "" : ch > 0 ? "text-[#24603a]" : ch < 0 ? "text-[#8a2443]" : ""}`}>{ch === null ? "–" : ch > 0 ? `+${ch}` : ch}</td>
                  <td className="px-3 py-2">{r.root_name ?? "–"}</td>
                  <td className="px-3 py-2">{r.confident_misconceptions.join(", ") || "–"}</td>
                  <td className="px-3 py-2">{r.feedback?.diagnosis ?? "–"}</td>
                  <td className="px-3 py-2 max-w-64">{r.feedback?.comment || "–"}</td>
                  <td className="px-3 py-2">{STAGE_LABEL[r.stage] ?? r.stage}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="card p-5 grid gap-3">
        <h3 className="font-extrabold">Summary for the write-up</h3>
        <p>{summary}</p>
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-soft btn-sm" onClick={async () => { await navigator.clipboard.writeText(summary); setCopied(true); }}><span className="icon-swap" aria-hidden><Copy size={16} className="pop-icon" data-off={copied || undefined} /><Check size={16} className="pop-icon" data-off={!copied || undefined} /></span> {copied ? "Copied" : "Copy summary"}</button>
          <button className="btn btn-soft btn-sm" onClick={download}><Download size={16} aria-hidden /> Download CSV</button>
        </div>
      </div>
    </div>
  );
}
