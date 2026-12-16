"use client";

import { useState, useSyncExternalStore } from "react";
import { Accessibility } from "lucide-react";

type Prefs = { font?: "dyslexia"; motion?: "reduce"; scale?: string };
const KEY = "backtrack.prefs";
const SIZES = [
  { v: "1", label: "Standard" },
  { v: "1.12", label: "Large" },
  { v: "1.25", label: "Larger" },
];

/** Applies a preference immediately and remembers it (the root layout re-applies it before first paint). */
function apply(p: Prefs) {
  const d = document.documentElement;
  if (p.font) d.dataset.font = p.font;
  else delete d.dataset.font;
  if (p.motion) d.dataset.motion = p.motion;
  else delete d.dataset.motion;
  if (p.scale && p.scale !== "1") d.style.setProperty("--text-scale", p.scale);
  else d.style.removeProperty("--text-scale");
  localStorage.setItem(KEY, JSON.stringify(p));
}

const noop = () => () => {};
const stored = () => localStorage.getItem(KEY) ?? "{}";

export function AccessibilityPanel() {
  const initial = useSyncExternalStore(noop, stored, () => "{}");
  const [prefs, setPrefs] = useState<Prefs | null>(null);
  const p: Prefs = prefs ?? JSON.parse(initial);
  const set = (next: Prefs) => {
    setPrefs(next);
    apply(next);
  };

  return (
    <section className="card p-6 grid gap-5" aria-labelledby="a11y-h">
      <h2 id="a11y-h" className="text-xl font-extrabold flex items-center gap-2"><Accessibility size={20} aria-hidden /> Reading and motion</h2>

      <fieldset className="grid gap-2">
        <legend className="font-semibold mb-1">Text size</legend>
        <div className="flex flex-wrap gap-2">
          {SIZES.map((s) => (
            <label key={s.v} className={`btn btn-sm ${(p.scale ?? "1") === s.v ? "btn-primary" : "btn-soft"}`}>
              <input type="radio" name="scale" className="sr-only" checked={(p.scale ?? "1") === s.v} onChange={() => set({ ...p, scale: s.v })} />
              <span style={{ fontSize: `${Number(s.v)}em` }}>{s.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <label className="flex items-start gap-3 cursor-pointer">
        <input type="checkbox" role="switch" className="switch mt-0.5" checked={p.font === "dyslexia"} onChange={(e) => { e.currentTarget.dataset.touched = ""; set({ ...p, font: e.target.checked ? "dyslexia" : undefined }); }} />
        <span>
          <span className="font-semibold block">Easier-to-read font</span>
          <span className="text-sm text-muted">Atkinson Hyperlegible, with wider letter and word spacing. Helps many readers with dyslexia.</span>
        </span>
      </label>

      <label className="flex items-start gap-3 cursor-pointer">
        <input type="checkbox" role="switch" className="switch mt-0.5" checked={p.motion === "reduce"} onChange={(e) => { e.currentTarget.dataset.touched = ""; set({ ...p, motion: e.target.checked ? "reduce" : undefined }); }} />
        <span>
          <span className="font-semibold block">Reduce motion</span>
          <span className="text-sm text-muted">Stops animations and shows maps as a list instead of 3D. Your device setting is respected automatically too.</span>
        </span>
      </label>
      <p className="text-sm text-muted">Saved on this device.</p>
    </section>
  );
}
