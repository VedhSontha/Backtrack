/** Show only reachable dependents. Their halo means ready to study, never already mastered. */
export function MasteredMoment({ nodeName, opens, target, retested = false }: {
  nodeName: string; opens: string[]; target?: string | null; retested?: boolean;
}) {
  const shown = opens.slice(0, 4);
  const xs = shown.map((_, i) => shown.length === 1 ? 140 : 38 + i * 204 / (shown.length - 1));
  return (
    <div className="mastered grid items-center gap-4 rounded-[18px] bg-night text-paper p-5 sm:grid-cols-[minmax(140px,38%)_1fr] sm:p-6" role="status">
      <svg viewBox="0 0 280 168" className="w-full max-w-[260px] justify-self-center max-sm:h-28" aria-hidden>
        <g transform={shown.length ? undefined : "translate(0 -32)"}>
          {xs.map((x, i) => (
            <g key={i}>
              <path className="mm-line" style={{ animationDelay: `${640 + i * 95}ms` }} d={`M140 118 C140 75 ${x} 82 ${x} 38`} fill="none" stroke="var(--mint)" strokeWidth="2" pathLength="1" />
              <circle className="mm-ring" cx={x} cy="38" r="11" stroke="var(--mint)" strokeWidth="2" fill="none" style={{ animationDelay: `${970 + i * 95}ms` }} />
              <circle className="mm-dep" cx={x} cy="38" r="10" style={{ animationDelay: `${960 + i * 95}ms` }} />
            </g>
          ))}
          <circle className="mm-ring" cx="140" cy="118" r="22" fill="none" stroke="var(--mint)" strokeWidth="2" />
          <circle className="mm-ring mm-ring-2" cx="140" cy="118" r="22" fill="none" stroke="var(--mint)" />
          <circle className="mm-node" cx="140" cy="118" r="22" />
          <path className="mm-tick" d="M131 118 l6 6 l12 -13" fill="none" stroke="#10281c" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" pathLength="1" />
        </g>
      </svg>
      <div className="min-w-0 break-words">
        <p className="font-display text-[clamp(26px,3.4vw,38px)] font-extrabold leading-[1.06]">You fixed <span className="text-mint">{nodeName}</span>.</p>
        {opens.length > 0 && (
          <>
            <p className="mt-3 font-bold">{opens.length} {opens.length === 1 ? "concept is" : "concepts are"} now within reach.</p>
            <p className="mt-1 text-sm text-[#d9ccbd]">{shown.join(", ")}{opens.length > shown.length ? ` and ${opens.length - shown.length} more` : ""}</p>
          </>
        )}
        <p className="mt-3 text-sm text-[#efe5d3]">{target
          ? retested ? `You solved a new question on ${target}, too.` : `You're one step closer to mastering ${target}.`
          : retested ? "You solved the new question with confidence." : "You spotted the mistakes and showed you understand the idea."}</p>
      </div>
    </div>
  );
}
