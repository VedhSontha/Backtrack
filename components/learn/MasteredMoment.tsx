/**
 * The moment a concept turns green: the node pops from amber to green, a ripple goes out,
 * and lines draw up to the concepts it opens. With reduced motion it simply shows the end state.
 */
export function MasteredMoment({ nodeName, opens }: { nodeName: string; opens: string[] }) {
  const shown = opens.slice(0, 4);
  const W = 360;
  const xs = shown.map((_, i) => (shown.length === 1 ? W / 2 : 50 + (i * (W - 100)) / (shown.length - 1)));
  return (
    <div className="mastered grid gap-5 sm:grid-cols-[minmax(0,360px)_minmax(0,1fr)] items-center border-y border-line py-6" role="status">
      <svg viewBox={`0 0 ${W} 220`} className="w-full max-w-[360px]" aria-hidden>
        {shown.map((n, i) => (
          <g key={n}>
            <line className="mm-line" style={{ animationDelay: `${0.85 + i * 0.12}s` }} x1={W / 2} y1={168} x2={xs[i]} y2={58} stroke="var(--m-green)" strokeWidth={3} strokeLinecap="round" pathLength={1} />
            <circle className="mm-dep" style={{ animationDelay: `${1.15 + i * 0.12}s` }} cx={xs[i]} cy={52} r={11} />
            <text x={xs[i]} y={26} textAnchor="middle" className="fill-[var(--ink)] text-[12px] font-bold">{n.length > 14 ? n.slice(0, 13) + "…" : n}</text>
          </g>
        ))}
        <circle className="mm-ring" cx={W / 2} cy={168} r={22} fill="none" stroke="var(--m-green)" strokeWidth={3} />
        <circle className="mm-ring mm-ring-2" cx={W / 2} cy={168} r={22} fill="none" stroke="var(--m-green)" strokeWidth={2} />
        <circle className="mm-node" cx={W / 2} cy={168} r={22} />
        <path className="mm-tick" d={`M${W / 2 - 9} 168 l6 6 l12 -13`} fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" pathLength={1} />
      </svg>
      <div>
        <p className="font-display text-[clamp(26px,3.4vw,38px)] font-extrabold leading-[1.02]">{nodeName} is understood.</p>
        <p className="mt-2 text-muted text-lg">
          {shown.length
            ? `It was holding up ${opens.length === 1 ? opens[0] : `${opens.length} concepts`}. ${opens.length === 1 ? "That's" : "Those are"} open now.`
            : "Backtrack will ask one quick question about it tomorrow, so it stays fixed."}
        </p>
      </div>
    </div>
  );
}
