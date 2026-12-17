import { describe, expect, it } from "vitest";
import { doubtedConcepts } from "./doubts";
import type { Turn } from "./teachback";

const concepts = [
  { id: "charge", name: "Electric Charge" },
  { id: "current", name: "Electric Current" },
  { id: "voltage", name: "Voltage" },
  { id: "ohm", name: "Ohm's Law" },
  { id: "parallel", name: "Resistors in Parallel" },
  { id: "series", name: "Resistors in Series" },
  { id: "kcl", name: "Kirchhoff's Current Law" },
  { id: "kvl", name: "Kirchhoff's Voltage Law" },
  { id: "power", name: "Electric Power" },
];

const said = (...texts: string[]): Turn[] => texts.map((text) => ({ role: "student", text }));

describe("doubtedConcepts", () => {
  it("finds a concept the student says they are unsure about", () => {
    expect(doubtedConcepts(said("Ohm's law says V = IR. I'm not sure about resistors in parallel though."), concepts, "ohm")).toEqual(["parallel"]);
  });

  it("allows a softening word inside the doubt", () => {
    expect(doubtedConcepts(said("Slope is rise over run. I'm not really sure about voltage though, it confuses me."), concepts, "ohm")).toEqual(["voltage"]);
    expect(doubtedConcepts(said("I'm not too confident with power"), concepts, "ohm")).toEqual(["power"]);
  });

  it("matches the name in any order and in the plural", () => {
    expect(doubtedConcepts(said("Parallel resistors always confuse me."), concepts, "ohm")).toEqual(["parallel"]);
  });

  it("matches a word that only one concept on the map uses", () => {
    expect(doubtedConcepts(said("I don't really get power yet"), concepts, "ohm")).toEqual(["power"]);
  });

  it("does not guess when a single word fits several concepts", () => {
    expect(doubtedConcepts(said("I'm confused about current"), concepts, "ohm")).toEqual([]);
  });

  it("ignores concepts mentioned without any doubt", () => {
    expect(doubtedConcepts(said("Voltage is the energy per unit charge."), concepts, "ohm")).toEqual([]);
  });

  it("only links doubt and concept inside the same sentence", () => {
    expect(doubtedConcepts(said("Voltage is energy per charge. I'm not sure what comes after that."), concepts, "ohm")).toEqual([]);
  });

  it("treats 'not sure, but I think…' as hedging, not a gap", () => {
    expect(doubtedConcepts(said("I'm not sure but I think voltage pushes the current"), concepts, "ohm")).toEqual([]);
  });

  it("skips the concept being taught back", () => {
    expect(doubtedConcepts(said("Honestly I don't understand Ohm's law"), concepts, "ohm")).toEqual([]);
  });

  it("ignores what the classmate says", () => {
    const turns: Turn[] = [{ role: "classmate", text: "I don't understand voltage at all" }];
    expect(doubtedConcepts(turns, concepts, "ohm")).toEqual([]);
  });

  it("reads curly apostrophes and lists each concept once", () => {
    expect(doubtedConcepts(said("I don’t understand voltage.", "Still unsure about voltage"), concepts, "ohm")).toEqual(["voltage"]);
  });

  it("can name more than one concept, at most three", () => {
    const out = doubtedConcepts(said("I'm unsure about voltage, electric charge, electric power and resistors in series"), concepts, "ohm");
    expect(out).toEqual(["charge", "voltage", "series"]);
  });
});
