import { z } from "zod";

export const MapSchema = z.object({
  title: z.string().max(80),
  nodes: z
    .array(
      z.object({
        id: z.string().max(40).describe("short lowercase slug, e.g. chain-rule"),
        name: z.string().max(60),
        summary: z.string().max(240).describe("one or two plain sentences a student would understand"),
        pages: z.array(z.number().int()).max(6).describe("page numbers from the [page n] markers where this is explained; empty if not in the notes"),
        fromNotes: z.boolean().describe("false for a prerequisite the notes assume but never explain"),
      }),
    )
    .min(3)
    .max(45),
  links: z
    .array(
      z.object({
        source: z.string().describe("id of the concept you must understand FIRST"),
        target: z.string().describe("id of the concept that builds on it"),
        strength: z.number().min(0).max(1).describe("how essential the prerequisite is, 0 to 1"),
      }),
    )
    .max(120),
});
export type MapOut = z.infer<typeof MapSchema>;
