export type Turn = { role: "student" | "classmate"; text: string };

/** Hard cap on the conversation so it stays short and cheap. */
export const MAX_TURNS = 9;

const classmateTurns = (turns: Turn[]) => turns.filter((t) => t.role === "classmate").length;

export function canFinish(turns: Turn[]): boolean {
  return classmateTurns(turns) >= 2;
}

export function mustFinish(turns: Turn[]): boolean {
  return turns.length >= MAX_TURNS;
}

export function trimTurns(turns: Turn[]): Turn[] {
  return turns
    .map((t) => ({ role: t.role, text: String(t.text ?? "").trim().slice(0, 2000) }))
    .filter((t) => t.text && (t.role === "student" || t.role === "classmate"))
    .slice(-MAX_TURNS);
}
