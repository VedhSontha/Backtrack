/** A thin, labelled bar: the honest way to show a single goal's progress. */
export function ProgressBar({ pct, color, label, wide = false }: { pct: number; color: string; label: string; wide?: boolean }) {
  const v = Math.max(0, Math.min(100, Math.round(pct)));
  return (
    <span className={`inline-grid gap-1 ${wide ? "w-48" : "w-24"}`}>
      <span className="text-sm text-muted tabular-nums">{v}% done</span>
      <span className="progress-enter block h-1.5 rounded-full bg-paper-2 overflow-hidden" role="progressbar" aria-label={label} aria-valuenow={v} aria-valuemin={0} aria-valuemax={100}>
        <span className="block h-full rounded-full origin-left transition-transform duration-500 ease-swift" style={{ transform: `scaleX(${v / 100})`, background: color }} />
      </span>
    </span>
  );
}
