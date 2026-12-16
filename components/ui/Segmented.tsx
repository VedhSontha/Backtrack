"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { glideTimings } from "@/lib/motion";

type Option<T extends string> = { value: T; label: ReactNode };

/**
 * A segmented control whose highlight glides between options: the edge facing the move goes first and the
 * back edge catches up. Before JavaScript measures it, the active option paints its own highlight.
 */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  tabs = false,
  className = "",
  itemClass = "",
  activeClass,
  idleClass = "",
  indicatorClass,
}: {
  options: Option<T>[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  /** Render as a tablist (role="tab" + aria-selected) instead of a group of toggle buttons (aria-pressed). */
  tabs?: boolean;
  className?: string;
  itemClass?: string;
  /** Classes for the active option: its highlight before the indicator is ready, and its text colour. */
  activeClass: string;
  idleClass?: string;
  /** Classes for the gliding highlight; should match the background part of activeClass. */
  indicatorClass: string;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const ind = useRef<HTMLSpanElement>(null);
  const last = useRef<number | null>(null);

  useLayoutEffect(() => {
    const box = wrap.current;
    const bar = ind.current;
    if (!box || !bar) return;
    const place = (animate: boolean) => {
      const active = box.querySelector<HTMLElement>("[data-active]");
      if (!active) return;
      const left = active.offsetLeft;
      const right = box.clientWidth - (active.offsetLeft + active.offsetWidth);
      const t = animate ? glideTimings(last.current, left) : { left: 0, right: 0 };
      bar.style.transition = `left ${t.left}ms var(--swift), right ${t.right}ms var(--swift)`;
      bar.style.left = `${left}px`;
      bar.style.right = `${right}px`;
      last.current = left;
      box.dataset.ready = "";
    };
    place(true);
    // Later size changes re-place the highlight without animating. The observer's first call only reports the
    // current size, and re-placing then would cut short the glide that place(true) just started.
    let first = true;
    const ro = new ResizeObserver(() => {
      if (first) first = false;
      else place(false);
    });
    ro.observe(box);
    return () => ro.disconnect();
  }, [value]);

  return (
    <div ref={wrap} className={`seg flex ${className}`} role={tabs ? "tablist" : "group"} aria-label={label}>
      <span ref={ind} className={`seg-ind ${indicatorClass}`} aria-hidden />
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            {...(tabs ? { role: "tab", "aria-selected": on } : { "aria-pressed": on })}
            data-active={on || undefined}
            onClick={() => onChange(o.value)}
            className={`seg-item ${itemClass} ${on ? activeClass : idleClass}`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
