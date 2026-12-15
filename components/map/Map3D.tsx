"use client";

import dynamic from "next/dynamic";
import type { Map3DProps } from "./Map3DInner";

export type { Map3DHandle, Map3DProps } from "./Map3DInner";

/** The 3D map, loaded only in the browser (WebGL). */
export const Map3D = dynamic<Map3DProps>(() => import("./Map3DInner"), {
  ssr: false,
  loading: () => (
    <div className="grid place-items-center rounded-[var(--radius)] bg-night text-[#d9ccbd] h-[560px]" role="status">
      Growing your map…
    </div>
  ),
});
