import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildFill, createHold, glideTimings, magnet } from "./motion";

describe("createHold (hold to confirm)", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  // Breaks if a plain click (or any hold) fires the action straight away.
  it("fires only once the hold lasts the full time", () => {
    const done = vi.fn();
    const hold = createHold(1500, done);
    hold.start();
    vi.advanceTimersByTime(1499);
    expect(done).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(done).toHaveBeenCalledTimes(1);
    expect(hold.holding).toBe(false);
  });

  // Breaks if letting go early still deletes, or if the next hold keeps the old progress.
  it("letting go early cancels, and the next hold needs the full time again", () => {
    const done = vi.fn();
    const hold = createHold(1500, done);
    hold.start();
    vi.advanceTimersByTime(1400);
    hold.cancel();
    vi.advanceTimersByTime(5000);
    expect(done).not.toHaveBeenCalled();
    hold.start();
    vi.advanceTimersByTime(1499);
    expect(done).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(done).toHaveBeenCalledTimes(1);
  });

  // Breaks if a held key's auto-repeat restarts the timer or schedules a second action.
  it("a second start while holding neither restarts nor doubles the timer", () => {
    const done = vi.fn();
    const hold = createHold(1500, done);
    hold.start();
    vi.advanceTimersByTime(600);
    hold.start();
    vi.advanceTimersByTime(900);
    expect(done).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(5000);
    expect(done).toHaveBeenCalledTimes(1);
  });

  // Breaks if releasing after the action already ran throws or runs it again.
  it("cancel after it fired is harmless", () => {
    const done = vi.fn();
    const hold = createHold(1500, done);
    hold.start();
    vi.advanceTimersByTime(1500);
    hold.cancel();
    expect(done).toHaveBeenCalledTimes(1);
    expect(hold.holding).toBe(false);
  });
});

describe("glideTimings (sliding tab indicator)", () => {
  // Breaks if the edge facing the move isn't the one that leads.
  it("moving right: the right edge leads and the left edge catches up", () => {
    const t = glideTimings(0, 120);
    expect(t.right).toBeLessThan(t.left);
  });

  it("moving left: the left edge leads and the right edge catches up", () => {
    const t = glideTimings(120, 0);
    expect(t.left).toBeLessThan(t.right);
  });

  // Breaks if the indicator animates in from nowhere on first paint or on a resize.
  it("first placement and no movement don't animate", () => {
    expect(glideTimings(null, 40)).toEqual({ left: 0, right: 0 });
    expect(glideTimings(40, 40)).toEqual({ left: 0, right: 0 });
  });
});

describe("magnet (magnetic button)", () => {
  const rect = { left: 100, top: 100, width: 200, height: 48 };

  it("doesn't move when the pointer is at the centre", () => {
    expect(magnet(200, 124, rect, 6)).toEqual({ x: 0, y: 0 });
  });

  // Breaks if the pull points away from the pointer.
  it("leans towards the pointer", () => {
    const m = magnet(220, 120, rect, 6);
    expect(m.x).toBeGreaterThan(0);
    expect(m.y).toBeLessThan(0);
  });

  // Breaks if a pointer at the far edge drags the button out of place.
  it("never moves further than the limit", () => {
    const m = magnet(300, 148, rect, 6);
    expect(Math.abs(m.x)).toBeLessThanOrEqual(6);
    expect(Math.abs(m.y)).toBeLessThanOrEqual(6);
  });
});

describe("buildFill (button that becomes the progress bar)", () => {
  // Breaks if the bar looks finished while the map is still being built.
  it("grows with each step but never reaches the end before the map is ready", () => {
    const fills = [0, 1, 2, 3].map((s) => buildFill(s, 4, false));
    for (let i = 1; i < fills.length; i++) expect(fills[i]).toBeGreaterThan(fills[i - 1]);
    for (const f of fills) expect(f).toBeLessThan(1);
    expect(fills[0]).toBeGreaterThan(0);
  });

  it("fills completely once the map is ready", () => {
    expect(buildFill(3, 4, true)).toBe(1);
  });
});
