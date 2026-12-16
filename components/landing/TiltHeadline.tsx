"use client";

import { motionOK } from "@/components/ui/motion-client";
import { useEffect, useRef } from "react";

/** Extruded headline that leans gently toward the pointer (fine pointers only, motion allowed). */
export function TiltHeadline({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ok = window.matchMedia("(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)");
    if (!ok.matches) return;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      if (!motionOK()) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const x = e.clientX / window.innerWidth - 0.5;
        const y = e.clientY / window.innerHeight - 0.5;
        el.style.setProperty("--tilt-x", `${(-y * 8).toFixed(2)}deg`);
        el.style.setProperty("--tilt-y", `${(x * 10).toFixed(2)}deg`);
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);
  return <h1 ref={ref} className="extruded">{children}</h1>;
}
