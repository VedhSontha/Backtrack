/** Small timing rules behind the interaction details (hold to confirm, sliding tabs, magnetic button, build progress). */

export type Hold = { start(): void; cancel(): void; readonly holding: boolean };

/** Runs `onDone` only after `start()` has been held for `ms` without `cancel()`. Repeated starts while holding are ignored. */
export function createHold(ms: number, onDone: () => void): Hold {
  let timer: ReturnType<typeof setTimeout> | null = null;
  return {
    start() {
      if (timer) return;
      timer = setTimeout(() => {
        timer = null;
        onDone();
      }, ms);
    },
    cancel() {
      if (!timer) return;
      clearTimeout(timer);
      timer = null;
    },
    get holding() {
      return timer !== null;
    },
  };
}

/** Transition times for a sliding indicator's two edges: the edge facing the move leads, the other catches up. */
export function glideTimings(from: number | null, to: number, lead = 200, lag = 340): { left: number; right: number } {
  if (from === null || from === to) return { left: 0, right: 0 };
  return to > from ? { left: lag, right: lead } : { left: lead, right: lag };
}

type Box = { left: number; top: number; width: number; height: number };

/** How far a magnetic element leans towards the pointer: a quarter of the distance from its centre, at most `max` px. */
export function magnet(px: number, py: number, box: Box, max: number): { x: number; y: number } {
  const clamp = (v: number) => Math.max(-max, Math.min(max, v));
  const x = clamp((px - (box.left + box.width / 2)) * 0.25);
  const y = clamp((py - (box.top + box.height / 2)) * 0.25);
  return { x: x || 0, y: y || 0 };
}

/** How full the build bar is: even steps, the last one creeping towards (never reaching) the end until the map is ready. */
export function buildFill(step: number, total: number, done: boolean): number {
  if (done) return 1;
  if (step >= total - 1) return 0.92;
  return (step + 1) / (total + 1);
}
