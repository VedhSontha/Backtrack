import { describe, expect, it } from "vitest";
import { starterMap } from "./starter";
import { practiceFor } from "./practice";

const notes = [
  "[page 1]",
  "Voltage",
  "Voltage is the energy per unit charge between two points.",
  "Current",
  "Current is the rate of flow of charge, measured in amperes.",
  "[page 2]",
  "Resistance",
  "Resistance is the opposition to current in a conductor.",
  "Ohm's law",
  "Ohm's law relates voltage, current and resistance: V = I x R.",
].join("\n");

describe("starterMap (a map built from the notes without AI)", () => {
  // Breaks if the no-AI fallback can't turn ordinary headed notes into a usable map.
  it("finds the headed topics with their own sentences and page numbers", () => {
    const map = starterMap(notes, "Circuits")!;
    expect(map.title).toBe("Starter map · Circuits");
    const names = map.nodes.map((n) => n.name);
    expect(names).toEqual(expect.arrayContaining(["Voltage", "Current", "Resistance", "Ohm's law"]));
    expect(map.nodes.find((n) => n.name === "Resistance")!.pages).toEqual([2]);
    expect(map.nodes.every((n) => n.fromNotes && n.summary.length > 0)).toBe(true);
  });

  // Breaks if the fallback invents prerequisites from page order instead of what the notes actually say.
  it("links a topic only to earlier topics its own text mentions", () => {
    const map = starterMap(notes, "Circuits")!;
    const id = (name: string) => map.nodes.find((n) => n.name === name)!.id;
    const into = (name: string) => map.links.filter((l) => l.target === id(name)).map((l) => l.source);
    expect(into("Ohm's law")).toEqual(expect.arrayContaining([id("Voltage"), id("Current"), id("Resistance")]));
    expect(into("Current")).toEqual([]);
  });

  // Breaks if question sentences or frequent words ("what", "theory", "registers") push out the real headings,
  // as happened with a 60-page embedded systems guide.
  it("prefers headings over question words and frequently repeated words", () => {
    const guide = [
      "[page 1]",
      "Unit 1: Embedded systems",
      "What is an embedded system? It is a computer inside a device. Theory comes first, then registers.",
      "Theory: registers hold data. Registers, registers and more registers.",
      "[page 2]",
      "Unit 2: RISC vs CISC",
      "What is RISC? Registers again. Theory again. RISC uses simple instructions with many registers.",
      "Unit 3: ARM registers and the CPSR",
      "The CPSR holds the flags. Registers matter. Theory matters.",
      "[page 3]",
      "ADDS: adds and sets the flags",
      "Unit 4: Addressing modes",
      "Addressing modes say where an operand comes from. Registers and theory everywhere.",
      "So the",
      "next line of a sentence that was cut by the PDF",
      "ENTRY ; first instruction to run",
      "AREA RESET, CODE",
      "asked",
      "in nearly every paper",
    ].join("\n");
    const names = starterMap(guide, "ESD")!.nodes.map((n) => n.name.toLowerCase());
    expect(names).toEqual(expect.arrayContaining(["embedded systems", "risc vs cisc", "arm registers and the cpsr", "addressing modes"]));
    for (const junk of ["what", "theory", "registers", "adds", "so the", "entry ; first instruction to run", "asked"]) expect(names).not.toContain(junk);
  });

  // Breaks if a study guide's contents page and running header crowd out the topics it actually teaches.
  it("skips contents-page entries and running headers, preferring topics the notes keep discussing", () => {
    const header = "ESD Endsem: Complete Guide";
    const guide = [
      "[page 1]", header, "Contents", "Solved set A: Units 1 to 3   27", "Solved set B: Units 4 to 5   36", "\"Explain these instructions\"", "Page 4: the formulas",
      "[page 2]", header, "Interrupts", "An interrupt pauses the program. Interrupts use the NVIC.",
      "[page 3]", header, "Timers and counters", "Timers count clock pulses. Interrupts can fire when timers match.",
      "[page 4]", header, "Nested vectored interrupt controller", "The NVIC prioritises interrupts. Timers raise interrupts too.",
      "[page 5]", header, "Stack operations", "The stack saves registers during interrupts and calls to timers code.",
    ].join("\n");
    const names = starterMap(guide, "ESD")!.nodes.map((n) => n.name);
    expect(names).toEqual(expect.arrayContaining(["Interrupts", "Timers and counters", "Stack operations"]));
    for (const junk of ["Solved set A", "Solved set B", "\"Explain these instructions\"", "Page 4", "ESD Endsem", "Contents"]) expect(names).not.toContain(junk);
  });

  it("gives up on notes too thin to map", () => {
    expect(starterMap("[page 1]\nHello.", "X")).toBeNull();
  });
});

describe("practiceFor (practice from the saved map when the AI fails)", () => {
  const graph = {
    nodes: [
      { id: "a", name: "Fractions", summary: "Parts of a whole.", pages: [1], fromNotes: true },
      { id: "b", name: "Slope", summary: "Rise over run.", pages: [2], fromNotes: true },
    ],
    links: [{ source: "a", target: "b", strength: 0.8 }],
  };

  // Breaks if the practice card shows the wrong foundations or none.
  it("shows the concept, what it builds on, and a different concept to compare", () => {
    const p = practiceFor(graph, "b")!;
    expect(p.name).toBe("Slope");
    expect(p.basics).toEqual([{ name: "Fractions", summary: "Parts of a whole." }]);
    expect(p.contrast?.name).toBe("Fractions");
  });

  it("returns nothing for a concept that isn't on the map", () => {
    expect(practiceFor(graph, "zzz")).toBeNull();
  });
});
