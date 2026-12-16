import { describe, expect, it } from "vitest";
import { calc } from "./fixtures";
import { prerequisiteChain } from "./chain";
import { placeLabel } from "./layout";

describe("map spotlight", () => {
  it("follows all prerequisite branches but no downstream branches", () => {
    expect(prerequisiteChain(calc, "derivative").sort()).toEqual(["algebra", "derivative", "fractions", "slope"]);
    expect(prerequisiteChain(calc, "fractions")).toEqual(["fractions"]);
  });
  it("keeps labels fully inside the viewport and clear of the legend", () => {
    expect(placeLabel(8, 0, 120, 36, 320, 380, 22)?.box).toEqual([6, 6, 126, 42]);
    expect(placeLabel(319, 379, 120, 36, 320, 380, 22)?.box).toEqual([194, 316, 314, 352]);
    expect(placeLabel(160, 100, 120, 36, 320, 380, 22)).toMatchObject({ dx: 0, dy: 0 });
    expect(placeLabel(-20, 40, 120, 36, 320, 380, 22)).toBeNull();
  });
});
