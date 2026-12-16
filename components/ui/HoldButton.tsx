"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createHold, type Hold } from "@/lib/motion";

/**
 * Hold to confirm, for deletes that can't be undone. Press and hold (mouse, touch, Space or Enter):
 * the fill sweeps across, and the action runs only when it reaches the end. Let go early and it drains back.
 */
export function HoldButton({
  onConfirm,
  children,
  className = "",
  ms = 1500,
  disabled,
}: {
  onConfirm: () => void;
  children: ReactNode;
  className?: string;
  ms?: number;
  disabled?: boolean;
}) {
  const confirm = useRef(onConfirm);
  const hold = useRef<Hold | null>(null);
  const [holding, setHolding] = useState(false);

  useEffect(() => {
    confirm.current = onConfirm;
  }, [onConfirm]);
  useEffect(() => {
    const h = hold;
    return () => h.current?.cancel();
  }, []);

  const begin = () => {
    if (disabled) return;
    hold.current ??= createHold(ms, () => {
      setHolding(false);
      confirm.current();
    });
    hold.current.start();
    setHolding(true);
  };
  const end = () => {
    hold.current?.cancel();
    setHolding(false);
  };
  const isHoldKey = (k: string) => k === " " || k === "Enter";

  return (
    <button
      type="button"
      className={`hold-btn ${className}`}
      style={{ ["--hold-ms" as string]: `${ms}ms` }}
      data-holding={holding || undefined}
      disabled={disabled}
      onPointerDown={(e) => e.button === 0 && begin()}
      onPointerUp={end}
      onPointerLeave={end}
      onPointerCancel={end}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (!isHoldKey(e.key)) return;
        e.preventDefault();
        if (!e.repeat) begin();
      }}
      onKeyUp={(e) => isHoldKey(e.key) && end()}
      onBlur={end}
    >
      <span className="hold-fill" aria-hidden />
      {children}
    </button>
  );
}
