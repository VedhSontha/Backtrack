import { notFound } from "next/navigation";
import { MapView } from "@/components/map/MapView";
import { demoGraph, demoMastery } from "@/lib/demo/calculus";

// Development-only preview of the map screen with sample data (no database needed).
export default function DevMap() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <main id="main" className="p-6 bg-paper min-h-dvh">
      <MapView mapId="demo" subjectId="demo" graph={demoGraph} mastery={demoMastery} isNew={false} missingTopicIds={[]} root="fractions" target="chain-rule" />
    </main>
  );
}
