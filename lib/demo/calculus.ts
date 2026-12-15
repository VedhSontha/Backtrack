import type { Graph, Mastery } from "@/lib/graph/types";

// A hand-made sample map (differential calculus) for previews and the public demo.
const N = (id: string, name: string, summary: string, pages: number[] = [], fromNotes = true) => ({ id, name, summary, pages, fromNotes });

export const demoGraph: Graph = {
  nodes: [
    N("fractions", "Fractions", "Dividing one quantity by another, and simplifying the result.", [], false),
    N("algebra", "Rearranging equations", "Moving terms around an equation without changing what it says.", [], false),
    N("functions", "Functions", "A rule that turns each input into exactly one output.", [2]),
    N("graphs", "Reading graphs", "Seeing how a function's output changes as its input changes.", [2, 3]),
    N("slope", "Slope", "Rise over run: how steep a straight line is.", [3]),
    N("rate-of-change", "Rate of change", "How fast one quantity changes compared with another.", [4]),
    N("limits", "Limits", "The value a function approaches as the input gets close to a point.", [5, 6]),
    N("secant", "Secant lines", "A line through two points on a curve; its slope is an average rate.", [7]),
    N("tangent", "Tangent lines", "The line that just touches a curve at one point.", [7, 8]),
    N("derivative", "The derivative", "The slope of the tangent: the instant rate of change.", [8, 9]),
    N("power-rule", "Power rule", "Bring the power down and subtract one.", [10]),
    N("product-rule", "Product rule", "How to differentiate two functions multiplied together.", [11]),
    N("chain-rule", "Chain rule", "How to differentiate a function inside another function.", [12, 13]),
    N("composition", "Composite functions", "Feeding one function's output into another.", [12]),
    N("optimisation", "Optimisation", "Using derivatives to find the biggest or smallest value.", [15]),
    N("related-rates", "Related rates", "Linking how fast connected quantities change.", [16]),
  ],
  links: [
    ["fractions", "slope", 0.9], ["algebra", "slope", 0.6], ["functions", "graphs", 0.8], ["graphs", "slope", 0.7],
    ["slope", "rate-of-change", 0.9], ["rate-of-change", "secant", 0.8], ["functions", "limits", 0.7], ["limits", "tangent", 0.8],
    ["secant", "tangent", 0.9], ["tangent", "derivative", 0.95], ["limits", "derivative", 0.8], ["derivative", "power-rule", 0.9],
    ["derivative", "product-rule", 0.8], ["functions", "composition", 0.8], ["composition", "chain-rule", 0.9], ["derivative", "chain-rule", 0.9],
    ["power-rule", "optimisation", 0.6], ["derivative", "optimisation", 0.9], ["chain-rule", "related-rates", 0.9], ["algebra", "related-rates", 0.5],
  ].map(([source, target, strength]) => ({ source: source as string, target: target as string, strength: strength as number })),
};

export const demoMastery: Record<string, Mastery> = {
  functions: "green", graphs: "green", algebra: "green", fractions: "gap", slope: "gap",
  "rate-of-change": "amber", derivative: "amber", "chain-rule": "gap",
};
