/** Accessible progress ring: the number is in the DOM, the arc is decoration. */
export function ProgressRing({
  pct,
  size = 64,
  stroke = 7,
  color = "var(--m-green)",
  label,
}: {
  pct: number;
  size?: number;
  stroke?: number;
  color?: string;
  label: string;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, pct));
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }} role="img" aria-label={`${label}: ${clamped}%`}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--paper-2)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (c * clamped) / 100}
          style={{ transition: "stroke-dashoffset .6s var(--swift)" }}
        />
      </svg>
      <span className="absolute font-display font-extrabold text-[0.95rem]" aria-hidden>
        {clamped}%
      </span>
    </div>
  );
}
