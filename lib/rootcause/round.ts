/**
 * Which round of questions to ask on a concept. Questions are cached per round on the server, so the same
 * round gives the same questions (a reload mid-run is stable) and a new round gives fresh ones (a retest).
 * Kept in the browser: it only decides which questions to show, so losing it costs nothing.
 */
type Store = Pick<Storage, "getItem" | "setItem"> | null;

const MAX_ROUND = 20; // the most the diagnostic route accepts
const key = (mapId: string, nodeId: string) => `backtrack.round.${mapId}.${nodeId}`;

export function diagRound(store: Store, mapId: string, nodeId: string): number {
  try {
    const n = Number(store?.getItem(key(mapId, nodeId)) ?? 0);
    return Number.isInteger(n) && n >= 0 && n <= MAX_ROUND ? n : 0;
  } catch {
    return 0;
  }
}

/** After a diagnosis finishes, the concepts it asked about move to the next round. */
export function finishRound(store: Store, mapId: string, nodeIds: string[]): void {
  for (const id of new Set(nodeIds)) {
    try {
      store?.setItem(key(mapId, id), String((diagRound(store, mapId, id) + 1) % (MAX_ROUND + 1)));
    } catch {
      // Private mode or full storage: the next run simply reuses this round's questions.
    }
  }
}
