"use client";

import { RootCauseRunner, type Diagnostic } from "@/components/learn/RootCauseRunner";
import { demoGraph, demoMastery } from "@/lib/demo/calculus";

// Development-only preview: sample questions instead of the AI, nothing saved.
function sample(nodeId: string): Diagnostic {
  const name = demoGraph.nodes.find((n) => n.id === nodeId)?.name ?? nodeId;
  const q = (angle: string) => ({
    prompt: `(${angle}) Which statement about ${name} is true?`,
    explanation: `Sample explanation for ${name}.`,
    options: [
      { text: `The correct idea about ${name}`, correct: true, misconceptionTag: "", misconception: "" },
      { text: "A common mix-up", correct: false, misconceptionTag: `${nodeId}-mixup`, misconception: `Mixes up ${name} with something nearby.` },
      { text: "A confident overgeneralisation", correct: false, misconceptionTag: `${nodeId}-overgeneral`, misconception: `Applies a rule about ${name} where it does not hold.` },
    ],
  });
  return { main: q("main"), followUp: q("follow-up"), repeatTags: [] };
}

export default function DevRootCause() {
  if (process.env.NODE_ENV === "production") return null;
  return (
    <main id="main" className="p-6 bg-paper min-h-dvh">
      <RootCauseRunner
        mapId="demo"
        subjectId="demo"
        graph={demoGraph}
        mastery={{ ...demoMastery, fractions: "untested", slope: "untested", "chain-rule": "untested" }}
        recentGreen={["functions"]}
        initialTarget="chain-rule"
        persist={false}
        loadQuestions={async (_m, id) => {
          await new Promise((r) => setTimeout(r, 300));
          return sample(id);
        }}
      />
    </main>
  );
}
