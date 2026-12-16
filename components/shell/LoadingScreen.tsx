"use client";

import { useEffect, useState } from "react";
import { motionOK } from "@/components/ui/motion-client";
import { LogoMark } from "@/components/brand/Logo";

/**
 * First-visit intro: the mark draws itself while concept dots drift in and link up,
 * then the curtain lifts. Shown once per tab session; a pre-paint script in the
 * layout sets html[data-intro="seen"] so repeat views never flash it.
 */
export function LoadingScreen() {
  const [gone, setGone] = useState(false);

  useEffect(() => {
    // Already seen this session: CSS (html[data-intro="seen"]) keeps it hidden; nothing to schedule.
    if (document.documentElement.dataset.intro === "seen") return;
    const reduce = !motionOK();
    const timer = window.setTimeout(() => {
      sessionStorage.setItem("backtrack.seenIntro", "1");
      document.documentElement.dataset.intro = "seen";
      setGone(true);
    }, reduce ? 0 : 1450);
    return () => window.clearTimeout(timer);
  }, []);

  if (gone) return null;

  const dots = [
    { x: 18, y: 30, d: 0 },
    { x: 78, y: 22, d: 80 },
    { x: 30, y: 74, d: 160 },
    { x: 70, y: 70, d: 240 },
    { x: 50, y: 48, d: 0 },
    { x: 12, y: 58, d: 320 },
    { x: 88, y: 50, d: 200 },
  ];

  return (
    <div className="intro" aria-hidden="true">
      <svg className="intro-web" viewBox="0 0 100 100" preserveAspectRatio="none">
        {dots.slice(0, 4).map((p, i) => (
          <line key={i} x1={p.x} y1={p.y} x2={50} y2={48} style={{ animationDelay: `${450 + p.d}ms` }} />
        ))}
        {dots.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={i === 4 ? 0 : 1.1} style={{ animationDelay: `${p.d}ms` }} />
        ))}
      </svg>
      <div className="intro-mark">
        <LogoMark size={88} animate />
        <span className="intro-word">backtrack</span>
      </div>
      <style>{`
        .intro { position: fixed; inset: 0; z-index: 90; background: var(--sand); color: var(--ink);
          display: grid; place-items: center; animation: introOut .45s var(--swift) 1.05s forwards; }
        html[data-intro="seen"] .intro { display: none; }
        .intro-web { position: absolute; inset: 0; width: 100%; height: 100%; }
        .intro-web circle { fill: var(--indigo); opacity: 0; animation: dotIn .6s var(--swift) forwards; }
        .intro-web line { stroke: #231c2433; stroke-width: .25; stroke-dasharray: 60; stroke-dashoffset: 60;
          animation: lineIn .6s var(--swift) forwards; vector-effect: non-scaling-stroke; }
        .intro-mark { position: relative; display: grid; justify-items: center; gap: 14px; }
        .intro-mark .logo-roots path { stroke-dasharray: 40; stroke-dashoffset: 40; animation: lineIn .7s var(--swift) .15s forwards; }
        .intro-mark .logo-node { transform-box: fill-box; transform-origin: center; transform: scale(.6); opacity: 0; animation: nodeIn .45s var(--swift) forwards; }
        .intro-mark .logo-top { animation-delay: 0s; }
        .intro-mark .logo-node:not(.logo-top) { animation-delay: .6s; }
        .intro-word { font-family: var(--display); font-weight: 800; font-size: 2rem; letter-spacing: -0.045em; opacity: 0;
          animation: wordIn .5s var(--swift) .5s forwards; }
        @keyframes dotIn { from { opacity: 0; transform: translateY(4px); } to { opacity: .9; transform: none; } }
        @keyframes lineIn { to { stroke-dashoffset: 0; } }
        @keyframes nodeIn { to { transform: scale(1); opacity: 1; } }
        @keyframes wordIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
        @keyframes introOut { to { opacity: 0; transform: scale(1.02); visibility: hidden; } }
        @media (prefers-reduced-motion: reduce) {
          .intro { animation: introOut .2s linear forwards; }
          .intro * { animation: none !important; opacity: 1 !important; stroke-dashoffset: 0 !important; transform: none !important; }
        }
      `}</style>
    </div>
  );
}
