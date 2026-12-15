export type FlawScore = { hits: string[]; misses: string[]; falsePicks: string[] };

export function scorePicks(picked: string[], flawIds: string[]): FlawScore {
  const p = [...new Set(picked)];
  return {
    hits: p.filter((id) => flawIds.includes(id)),
    misses: flawIds.filter((id) => !p.includes(id)),
    falsePicks: p.filter((id) => !flawIds.includes(id)),
  };
}

/** Passed = found every planted mistake without flagging correct steps. */
export function flawPassed(s: FlawScore): boolean {
  return s.misses.length === 0 && s.falsePicks.length === 0 && s.hits.length > 0;
}
