/** Browser-only motion helpers. Both respect the device's reduce-motion setting and the app's own "Reduce motion" switch. */

export function motionOK(): boolean {
  if (typeof window === "undefined") return false;
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches && document.documentElement.dataset.motion !== "reduce";
}

/** Pulse to confirm success: one soft ring that breathes out from the element and fades. */
export function pulse(el: Element | null, color = "#6cbf57"): void {
  if (!el || !motionOK() || typeof (el as HTMLElement).animate !== "function") return;
  (el as HTMLElement).animate([{ boxShadow: `0 0 0 0 ${color}a6` }, { boxShadow: `0 0 0 12px ${color}00` }], {
    duration: 520,
    easing: "cubic-bezier(0.23, 1, 0.32, 1)",
  });
}
