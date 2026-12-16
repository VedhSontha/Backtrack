type Props = { size?: number; className?: string; animate?: boolean; title?: string };

/** Backtrack mark: a concept node with its prerequisites branching down like roots. */
export function LogoMark({ size = 36, className, animate = false, title = "Backtrack" }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      className={className}
      role="img"
      aria-label={title}
      data-animate={animate || undefined}
    >
      <g fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" className="logo-roots">
        <path d="M24 13 V24" />
        <path d="M24 24 C24 30 15 29 13 36" />
        <path d="M24 24 C24 30 33 29 35 36" />
        <path d="M24 24 V39" />
      </g>
      <circle cx="24" cy="11" r="6.5" fill="var(--mint)" stroke="currentColor" strokeWidth="2.6" className="logo-node logo-top" />
      <circle cx="13" cy="37.5" r="4" fill="var(--indigo-soft)" className="logo-node" />
      <circle cx="35" cy="37.5" r="4" fill="currentColor" className="logo-node" />
      <circle cx="24" cy="41" r="3.2" fill="currentColor" className="logo-node" />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-display font-extrabold tracking-[-0.04em] ${className ?? ""}`}>
      <LogoMark size={30} />
      <span className="text-[1.35rem] leading-none">backtrack</span>
    </span>
  );
}
