import type { LessonOut } from "@/lib/ai/schemas";
import type { MCQ } from "@/lib/rootcause/mcq";

// Hand-written short lessons for the sample calculus map, so /try can run a whole learning cycle
// (diagnose → learn → try again) with no account and no AI calls. Checks are new questions, not the
// diagnostic ones, and every wrong option names the misconception it reveals.

type O = [text: string, correct: boolean, tag?: string, misconception?: string];
const q = (prompt: string, explanation: string, ...opts: O[]): MCQ => ({
  prompt,
  explanation,
  options: opts.map(([text, correct, tag = "", misconception = ""]) => ({ text, correct, misconceptionTag: tag, misconception })),
});
const L = (keyIdea: string, explanation: string, workedExample: string, ...check: MCQ[]): LessonOut => ({ keyIdea, explanation, workedExample, cites: [], check });

const ONE_PART = "Simplifying means dividing only the top (or only the bottom).";
const RUN_RISE = "Puts the run on top: run over rise.";
const RISE_ONLY = "Uses the rise (the change) and forgets to divide by the run.";
const FORGET_INNER = "Forgets to multiply by the derivative of the inside.";
const RATE_AMOUNT = "Confuses a rate with a total amount.";
const DERIV_VALUE = "Mixes up the derivative with the function's value.";

export const demoLessons: Record<string, LessonOut> = {
  fractions: L(
    "A fraction stays the same number when you divide its top and bottom by the same thing.",
    "6/8 and 3/4 are the same amount: cut a cake into 8 slices and take 6, or into 4 and take 3.\n\nTo simplify, find a number that divides both the top and the bottom, and divide both by it. Dividing only one of them changes the number.",
    "Simplify 12/18\nBoth 12 and 18 divide by 6\n12 ÷ 6 = 2 and 18 ÷ 6 = 3\n12/18 = 2/3",
    q("Simplify 9/12.", "Both divide by 3: 9/12 = 3/4.",
      ["3/4", true], ["3/12", false, "halve-one-part", ONE_PART], ["1/3", false, "round-to-familiar", "Rounds a fraction to a familiar one instead of simplifying exactly."], ["18/24", false, "scale-up", "Thinks simplifying means writing an equivalent fraction with bigger numbers."]),
    q("Which fraction equals 4/10?", "Divide top and bottom by 2: 4/10 = 2/5.",
      ["2/5", true], ["2/10", false, "halve-one-part", ONE_PART], ["10/4", false, "flip-same", "Thinks a/b and b/a are the same number."], ["4.10", false, "bar-as-point", "Treats the fraction bar like a decimal point."]),
  ),
  algebra: L(
    "Whatever you do to one side of an equation, do to the other, and undo the steps in reverse order.",
    "An equation is a balance. Adding 5 to one side tips it; adding 5 to both keeps it true.\n\nTo get x on its own, undo what was done to x, last step first. In y = 2x + 4, x was doubled and then 4 was added, so subtract 4 first, then halve.",
    "Make x the subject of y = 2x + 4\nSubtract 4 from both sides: y − 4 = 2x\nDivide both sides by 2: x = (y − 4)/2",
    q("Solve 5x − 3 = 12.", "Add 3 to both sides (5x = 15), then divide by 5: x = 3.",
      ["x = 3", true], ["x = 1.8", false, "sign-across", "Moves a term across the equals sign without changing its sign."], ["x = 15", false, "half-undone", "Stops after undoing one step."], ["x = 2.4", false, "skip-term", "Ignores one of the terms in the equation."]),
    q("Make t the subject of v = u + at.", "Subtract u from both sides (v − u = at), then divide by a.",
      ["t = (v − u)/a", true], ["t = v/a − u", false, "undo-order", "Undoes the steps in the wrong order."], ["t = (v + u)/a", false, "sign-across", "Moves a term across the equals sign without changing its sign."], ["t = a(v − u)", false, "flip-divide", "Multiplies when it should divide."]),
  ),
  functions: L(
    "A function gives exactly one output for each input.",
    "Think of a function as a machine: put a number in and one number comes out. f(x) = 2x + 1 means 'double it, then add 1'.\n\nf(3) means put 3 in: 2 × 3 + 1 = 7. Different inputs can give the same output, but one input never gives two outputs.",
    "f(x) = x² − 1, find f(4)\nReplace x with 4: 4² − 1\n16 − 1 = 15\nf(4) = 15",
    q("If f(x) = 3x − 2, what is f(5)?", "Put 5 in for x: 3 × 5 − 2 = 13.",
      ["13", true], ["15", false, "drop-term", "Ignores part of the rule."], ["9", false, "order-of-ops", "Does the subtraction before the multiplication."], ["7/3", false, "input-for-output", "Solves f(x) = 5 instead of working out f(5)."]),
    q("g(x) = x². Which inputs give the output 9?", "Both 3² and (−3)² are 9, so two inputs share that output.",
      ["3 and −3", true], ["Only 3", false, "one-input-only", "Thinks each output comes from only one input."], ["81", false, "input-for-output", "Puts 9 in instead of finding the inputs that give 9."], ["4.5", false, "square-as-double", "Thinks squaring means doubling."]),
  ),
  graphs: L(
    "On a graph the input is read across (x) and the output up (y); the shape shows how the output changes.",
    "Each point (x, y) says: when the input is x, the output is y. Reading left to right is like increasing the input.\n\nIf the line goes up as you move right, the output is increasing; down means decreasing; flat means it isn't changing.",
    "A graph passes through (2, 5) and (6, 13)\nThe input goes from 2 to 6\nThe output goes from 5 to 13\nThe output rose by 8 while the input rose by 4",
    q("A temperature–time graph slopes down from 9 am to noon. What does that tell you?", "Down as you move right means the output (temperature) decreased as time went on.",
      ["The temperature fell during the morning", true], ["The temperature was below zero", false, "down-means-negative", "Thinks a line going down means negative values."], ["The temperature rose", false, "picture-as-path", "Reads the graph as a picture rather than as values."], ["Nothing: the time axis decides", false, "axis-confusion", "Isn't sure which axis shows the output."]),
    q("The point (4, 10) is on the graph of f. Which is true?", "The first coordinate is the input and the second is the output: f(4) = 10.",
      ["f(4) = 10", true], ["f(10) = 4", false, "swap-axes", "Mixes up which coordinate is the input."], ["f = 10/4", false, "point-as-ratio", "Treats a point as a fraction."], ["The graph is a straight line", false, "overgeneralise", "Assumes every graph is a straight line."]),
  ),
  slope: L(
    "Slope is rise over run: how far up for each 1 step across.",
    "Pick two points on the line. The rise is the change in y (up is positive, down is negative). The run is the change in x.\n\nDivide the rise by the run. Keep the order the same on top and bottom: (second y − first y) over (second x − first x).",
    "Slope from (2, 1) to (6, 9)\nRise = 9 − 1 = 8\nRun = 6 − 2 = 4\nSlope = 8 / 4 = 2",
    q("What is the slope from (1, 4) to (3, 10)?", "Rise = 10 − 4 = 6, run = 3 − 1 = 2, so the slope is 6/2 = 3.",
      ["3", true], ["1/3", false, "run-over-rise", RUN_RISE], ["6", false, "rise-only", RISE_ONLY], ["−3", false, "sign-flip", "Subtracts in a different order on the top and the bottom."]),
    q("A line falls 6 units as it goes 3 units right. What is its slope?", "Falling means a negative rise: −6 / 3 = −2.",
      ["−2", true], ["2", false, "ignore-direction", "Forgets that going down makes the slope negative."], ["−1/2", false, "run-over-rise", RUN_RISE], ["−6", false, "rise-only", RISE_ONLY]),
  ),
  "rate-of-change": L(
    "A rate of change is how much one quantity changes for each 1 unit of another, like km per hour.",
    "Rate of change is slope with units. If a car goes 120 km in 2 hours, its rate is 120 ÷ 2 = 60 km per hour.\n\nAlways divide the change in the output by the change in the input, and read the units as 'output per input'.",
    "A tank holds 50 L at 1 pm and 20 L at 4 pm\nChange in volume = 20 − 50 = −30 L\nChange in time = 3 hours\nRate = −30 / 3 = −10 L per hour (it's draining)",
    q("A plant is 12 cm tall on day 2 and 20 cm tall on day 6. How fast is it growing?", "It grew 8 cm in 4 days: 8 ÷ 4 = 2 cm per day.",
      ["2 cm per day", true], ["8 cm per day", false, "rise-only", "Uses the total change and forgets to divide by the time."], ["0.5 cm per day", false, "run-over-rise", "Divides the time by the change in height."], ["3.3 cm per day", false, "final-over-time", "Divides the final value by the time instead of using the change."]),
    q("Cost is in rupees and depends on the number of pens bought. Which units fit its rate of change?", "Output per input: rupees per pen.",
      ["Rupees per pen", true], ["Pens per rupee", false, "units-flipped", "Writes the units the wrong way round."], ["Rupees × pens", false, "units-multiplied", "Multiplies the units instead of dividing them."], ["Rupees", false, "units-dropped", "Leaves out the 'per' part of a rate."]),
  ),
  limits: L(
    "A limit is the value f(x) gets close to as x gets close to a number, even if f isn't defined there.",
    "Take f(x) = (x² − 1)/(x − 1). At x = 1 it is 0/0, which has no value. But try x = 0.9, 0.99, 1.01: the outputs get close to 2.\n\nSo the limit as x approaches 1 is 2. A limit is about where the function is heading, not what happens exactly at the point.",
    "Limit of (x² − 4)/(x − 2) as x → 2\nFactor the top: (x − 2)(x + 2)\nCancel (x − 2), allowed because x ≠ 2: x + 2\nAs x → 2, x + 2 → 4, so the limit is 4",
    q("What is the limit of (x² − 9)/(x − 3) as x → 3?", "Factor: (x − 3)(x + 3)/(x − 3) = x + 3 for x ≠ 3, which heads to 6.",
      ["6", true], ["0", false, "zero-over-zero-is-zero", "Thinks 0/0 means the answer is 0."], ["It doesn't exist", false, "undefined-means-no-limit", "Thinks a limit can't exist where the function is undefined."], ["9", false, "part-only", "Works out only part of the expression."]),
    q("f(2) isn't defined, but f(x) gets closer and closer to 5 as x gets close to 2. What is the limit as x → 2?", "The limit is where the outputs are heading: 5. It doesn't matter that f(2) itself is missing.",
      ["5", true], ["It doesn't exist", false, "undefined-means-no-limit", "Thinks a limit can't exist where the function is undefined."], ["2", false, "limit-is-input", "Confuses the input being approached with the limit."], ["0", false, "missing-means-zero", "Thinks an undefined value counts as 0."]),
  ),
  secant: L(
    "A secant line joins two points on a curve; its slope is the average rate of change between them.",
    "On a curve the steepness keeps changing, so there's no single rise over run. Pick two points and join them with a straight line: that's a secant.\n\nIts slope, (f(b) − f(a))/(b − a), is the average rate of change from a to b.",
    "f(x) = x², secant from x = 1 to x = 3\nf(1) = 1 and f(3) = 9\nSlope = (9 − 1)/(3 − 1) = 8/2\nAverage rate of change = 4",
    q("f(x) = x². What is the slope of the secant from x = 2 to x = 4?", "f(2) = 4 and f(4) = 16, so the slope is (16 − 4)/(4 − 2) = 6.",
      ["6", true], ["12", false, "rise-only", RISE_ONLY], ["8", false, "tangent-for-secant", "Uses the steepness at one point instead of between two points."], ["4", false, "endpoint-value", "Uses one point's value instead of the change."]),
    q("A secant on a distance–time graph from t = 0 to t = 4 s has slope 3 m/s. What does that mean?", "A secant's slope is an average rate: over those 4 seconds the average speed was 3 m/s.",
      ["The average speed over those 4 s was 3 m/s", true], ["The speed at t = 4 was exactly 3 m/s", false, "average-as-instant", "Treats an average rate as the rate at one moment."], ["The object travelled 3 m", false, "rate-as-amount", RATE_AMOUNT], ["The speed never changed", false, "average-means-constant", "Thinks an average rate means the rate was constant."]),
  ),
  tangent: L(
    "A tangent line touches a curve at one point and has the same steepness as the curve there.",
    "Zoom in far enough on a smooth curve and it looks straight. The tangent is that straight line at the point.\n\nYou can find its slope with secants: as the second point slides in towards the first, the secant slopes settle on the tangent's slope.",
    "f(x) = x² at x = 3\nSecant to x = 3.1: (9.61 − 9)/0.1 = 6.1\nSecant to x = 3.01: (9.0601 − 9)/0.01 = 6.01\nThe slopes head to 6, so the tangent at x = 3 has slope 6",
    q("Secant slopes from x = 1 to nearby points are 4.1, 4.01, 4.001. What is the slope of the tangent at x = 1?", "The slopes are heading to 4, so the tangent's slope is 4.",
      ["4", true], ["4.1", false, "first-estimate", "Takes the first estimate instead of where the values are heading."], ["It can't be known", false, "limit-unknowable", "Thinks a value that is only approached can't be known."], ["0", false, "tangent-is-flat", "Thinks a tangent is always horizontal."]),
    q("At the top of a smooth hill-shaped curve, what is the tangent line like?", "At the very top the curve stops rising and hasn't started falling, so the tangent is flat: slope 0.",
      ["Horizontal (slope 0)", true], ["Vertical", false, "top-means-vertical", "Thinks the tangent at a peak points straight up."], ["It can't be drawn there", false, "peak-undefined", "Thinks the slope can't be found at a peak."], ["The steepest line on the curve", false, "peak-steepest", "Mixes up the highest point with the steepest point."]),
  ),
  derivative: L(
    "The derivative f′(x) is the slope of the tangent at x: the instant rate of change.",
    "The secant slope (f(x + h) − f(x))/h is an average rate over a step of size h. Let h shrink towards 0 and you get the rate at exactly x.\n\nf′(3) = 5 means: at x = 3, f is increasing at 5 units of output per unit of input.",
    "f(x) = x², from the definition\n(f(x + h) − f(x))/h = ((x + h)² − x²)/h\n= (2xh + h²)/h = 2x + h\nAs h → 0: f′(x) = 2x",
    q("A ball's height is h(t) metres after t seconds, and h′(2) = −4. What does that mean?", "h′ is the rate of change of height. Negative means the height is going down: falling at 4 m/s.",
      ["At t = 2 the ball is falling at 4 m/s", true], ["h(2) = −4", false, "derivative-as-value", DERIV_VALUE], ["The ball has fallen 4 m by t = 2", false, "rate-as-amount", RATE_AMOUNT], ["The ball is rising at 4 m/s", false, "ignore-direction", "Ignores the sign of the rate."]),
    q("f(x) = x², so f′(x) = 2x. What is the slope of the tangent at x = −3?", "f′(−3) = 2 × (−3) = −6.",
      ["−6", true], ["9", false, "derivative-as-value", "Works out f(x) instead of f′(x)."], ["6", false, "ignore-direction", "Drops the minus sign."], ["−3", false, "slope-is-input", "Thinks the slope equals the input."]),
  ),
  "power-rule": L(
    "To differentiate xⁿ, bring the power down in front and take one off the power: n·xⁿ⁻¹.",
    "The derivative of x³ is 3x². For 4x⁵ the 4 just comes along: 4 × 5x⁴ = 20x⁴.\n\nA constant on its own (like + 7) has derivative 0, because it never changes. And x is x¹, so its derivative is 1.",
    "Differentiate 2x⁴ − 3x + 7\n2x⁴ → 2 × 4x³ = 8x³\n−3x → −3\n+7 → 0\nAnswer: 8x³ − 3",
    q("Differentiate x⁶.", "Bring the 6 down and take one off the power: 6x⁵.",
      ["6x⁵", true], ["6x⁶", false, "keep-power", "Brings the power down but doesn't reduce it."], ["x⁵", false, "drop-coefficient", "Lowers the power but forgets to bring it down."], ["6x⁷", false, "power-up", "Adds one to the power instead of taking one off."]),
    q("Differentiate 5x² + 4.", "5x² → 10x, and the constant 4 → 0. Answer: 10x.",
      ["10x", true], ["10x + 4", false, "constant-stays", "Thinks a constant keeps its value when differentiated."], ["10x²", false, "keep-power", "Brings the power down but doesn't reduce it."], ["7x", false, "add-coefficient", "Adds the power to the coefficient instead of multiplying."]),
  ),
  "product-rule": L(
    "For two functions multiplied together: (uv)′ = u′v + uv′.",
    "You can't just multiply the two derivatives. Each part takes a turn being differentiated while the other stays as it is, and you add the two results.\n\nFor x²·sin x: the derivative of x² (2x) times sin x, plus x² times the derivative of sin x (cos x).",
    "Differentiate x³(2x + 1)\nu = x³, u′ = 3x²; v = 2x + 1, v′ = 2\nu′v + uv′ = 3x²(2x + 1) + 2x³\n= 6x³ + 3x² + 2x³ = 8x³ + 3x²",
    q("Differentiate x²(x + 5).", "u′v + uv′ = 2x(x + 5) + x² × 1 = 3x² + 10x.",
      ["3x² + 10x", true], ["2x", false, "multiply-derivatives", "Multiplies the two derivatives: (uv)′ = u′v′."], ["2x(x + 5)", false, "half-product-rule", "Differentiates only one of the two parts."], ["2x + 1", false, "add-derivatives", "Treats a product like a sum."]),
    q("Which is the product rule?", "Each part is differentiated in turn, and the two results are added.",
      ["(uv)′ = u′v + uv′", true], ["(uv)′ = u′v′", false, "multiply-derivatives", "Multiplies the two derivatives: (uv)′ = u′v′."], ["(uv)′ = u′v − uv′", false, "quotient-mixup", "Mixes up the product rule with the quotient rule."], ["(uv)′ = u′ + v′", false, "add-derivatives", "Treats a product like a sum."]),
  ),
  "chain-rule": L(
    "For a function inside a function, differentiate the outside (leaving the inside alone), then multiply by the derivative of the inside.",
    "In (2x + 3)⁵ the outside is 'something to the power 5' and the inside is 2x + 3. Outside first: 5(2x + 3)⁴. Then multiply by the inside's derivative, 2.\n\nForgetting that last multiplication is the most common chain-rule slip.",
    "Differentiate (x² + 1)³\nOutside: 3(x² + 1)²\nInside: x² + 1 → 2x\nAnswer: 3(x² + 1)² × 2x = 6x(x² + 1)²",
    q("Differentiate (4x − 1)³.", "Outside: 3(4x − 1)². Inside: 4x − 1 → 4. Multiply: 12(4x − 1)².",
      ["12(4x − 1)²", true], ["3(4x − 1)²", false, "forget-inner", FORGET_INNER], ["12(4x − 1)³", false, "keep-power", "Brings the power down but doesn't reduce it."], ["3(4x − 1)² + 4", false, "add-inner", "Adds the inside's derivative instead of multiplying by it."]),
    q("Differentiate sin(3x).", "Outside: cos(3x). Inside: 3x → 3. Multiply: 3cos(3x).",
      ["3cos(3x)", true], ["cos(3x)", false, "forget-inner", FORGET_INNER], ["3cos(x)", false, "move-inner-out", "Pulls the inside out of the function."], ["−3cos(3x)", false, "sign-trig", "Gets the sign of the derivative of sine wrong."]),
  ),
  composition: L(
    "f(g(x)) means: work out g(x) first, then put that answer into f.",
    "A composite function is two machines in a row, and the inner one runs first.\n\nIf g(x) = x + 2 and f(x) = x², then f(g(3)) = f(5) = 25. Swapping the order usually changes the answer: g(f(3)) = g(9) = 11.",
    "f(x) = 2x and g(x) = x − 1, find f(g(4))\ng(4) = 4 − 1 = 3\nf(3) = 2 × 3 = 6\nf(g(4)) = 6",
    q("f(x) = x + 4 and g(x) = 3x. What is f(g(2))?", "Inner first: g(2) = 6. Then f(6) = 10.",
      ["10", true], ["18", false, "wrong-order", "Applies the outer function first."], ["6", false, "inner-only", "Stops after the inner function."], ["36", false, "multiply-functions", "Multiplies the two functions instead of feeding one into the other."]),
    q("Which pair gives h(x) = (x − 5)² as f(g(x))?", "The inner step is 'subtract 5' and the outer step is 'square it'.",
      ["g(x) = x − 5, f(x) = x²", true], ["g(x) = x², f(x) = x − 5", false, "wrong-order", "Applies the outer function first."], ["g(x) = x, f(x) = x² − 5", false, "brackets-ignored", "Thinks the brackets don't change anything."], ["g(x) = x − 5, f(x) = 2x", false, "square-as-double", "Thinks squaring means doubling."]),
  ),
  optimisation: L(
    "The biggest or smallest value of a smooth function happens where the derivative is 0, or at an end of the allowed range.",
    "At the top of a hill or the bottom of a valley the tangent is flat, so f′(x) = 0. Solve f′(x) = 0 to find those x values.\n\nThen check which is a maximum or a minimum, and give what the question asks for: the x, or the value f(x).",
    "Find the minimum of f(x) = x² − 6x + 10\nf′(x) = 2x − 6\n2x − 6 = 0, so x = 3\nf(3) = 9 − 18 + 10 = 1, the minimum value",
    q("f(x) = x² − 8x + 3. At what x is f smallest?", "f′(x) = 2x − 8 = 0 gives x = 4.",
      ["x = 4", true], ["x = 8", false, "half-solve", "Forgets to divide when solving f′(x) = 0."], ["x = 0", false, "set-x-zero", "Sets x = 0 instead of f′(x) = 0."], ["x = −13", false, "value-for-x", "Gives the smallest value of f instead of where it happens."]),
    q("The derivative of f is 0 at x = 2. What can you say?", "A zero derivative means a flat tangent: it could be a maximum, a minimum, or neither, so it needs checking.",
      ["The tangent is flat at x = 2: it might be a maximum or minimum", true], ["f(2) = 0", false, "derivative-as-value", DERIV_VALUE], ["f is largest at x = 2", false, "zero-means-max", "Assumes every flat point is a maximum."], ["f isn't defined at x = 2", false, "zero-means-undefined", "Thinks a zero slope means the function breaks."]),
  ),
  "related-rates": L(
    "When quantities are linked by an equation, differentiate both sides with respect to time to link their rates.",
    "If a circle's radius grows, its area grows too. A = πr² links them; differentiating with respect to t gives dA/dt = 2πr · dr/dt.\n\nPut in the numbers for the moment you're asked about only after differentiating.",
    "A square's side grows at 2 cm/s. How fast is its area growing when the side is 5 cm?\nA = s², so dA/dt = 2s · ds/dt\n= 2 × 5 × 2\n= 20 cm² per second",
    q("A circle's radius grows at 3 cm/s. How fast is its area growing when r = 2 cm?", "dA/dt = 2πr · dr/dt = 2π × 2 × 3 = 12π cm² per second.",
      ["12π cm²/s", true], ["4π cm²/s", false, "forget-inner", "Forgets to multiply by the rate dr/dt."], ["9π cm²/s", false, "rate-in-formula", "Puts the rate into the area formula."], ["6π cm²/s", false, "plug-before-differentiating", "Puts the numbers in before differentiating."]),
    q("y = x³ and x is increasing at 2 units per second. How fast is y changing when x = 1?", "dy/dt = 3x² · dx/dt = 3 × 1 × 2 = 6 units per second.",
      ["6 units/s", true], ["3 units/s", false, "forget-inner", "Forgets to multiply by the rate dx/dt."], ["2 units/s", false, "same-rate", "Thinks linked quantities change at the same rate."], ["8 units/s", false, "rate-in-formula", "Puts the rate into the equation instead of x."]),
  ),
};
