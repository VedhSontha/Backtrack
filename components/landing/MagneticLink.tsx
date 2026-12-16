"use client";

import Link from "next/link";
import { useRef, type ReactNode } from "react";
import { magnet } from "@/lib/motion";
import { motionOK } from "@/components/ui/motion-client";

/** The landing page's main button leans a few pixels towards the cursor, and its label leans a little further. Mouse only. */
export function MagneticLink({ href, className = "", children }: { href: string; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLAnchorElement>(null);

  const move = (e: React.PointerEvent<HTMLAnchorElement>) => {
    const el = ref.current;
    if (!el || e.pointerType !== "mouse" || !motionOK() || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const r = el.getBoundingClientRect();
    const box = { left: r.left, top: r.top, width: r.width, height: r.height };
    const b = magnet(e.clientX, e.clientY, box, 6);
    const l = magnet(e.clientX, e.clientY, box, 10);
    el.style.setProperty("--mx", `${b.x}px`);
    el.style.setProperty("--my", `${b.y}px`);
    el.style.setProperty("--lx", `${l.x - b.x}px`);
    el.style.setProperty("--ly", `${l.y - b.y}px`);
  };
  const reset = () => {
    const el = ref.current;
    if (!el) return;
    for (const p of ["--mx", "--my", "--lx", "--ly"]) el.style.removeProperty(p);
  };

  return (
    <Link ref={ref} href={href} className={`magnetic ${className}`} onPointerMove={move} onPointerLeave={reset}>
      <span className="magnetic-label">{children}</span>
    </Link>
  );
}
