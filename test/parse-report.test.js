// Run with: node --test
const test = require("node:test");
const assert = require("node:assert");
const { parseReport, SIGNATURES } = require("../report.js");

// Synthetic fixture. Not a real report: each row is a made-up sentence containing a few of that
// objective's matching keys, followed by a percentage, in the order a PDF text layer usually gives.
const ROWS = {
  O4: ["Decompose complex tasks into dynamically generated subtasks that adapt", 25],
  O6: ["Explain how the agentic loop uses stop_reason to decide", 50],
  O10: ["Distinguish instructions enforced through settings permissions or hooks", 0],
  O12: ["Implement PostToolUse hooks for formatting and linting after every file edit", 0],
  O14: ["Configure MCP servers and project settings at the correct scope for shared team tooling", 0],
  O20: ["Select the API processing mode: synchronous Messages or asynchronous Message Batches", 0],
  O29: ["Configure the tool_choice parameter so prerequisite data is obtained before dependent tools", 0],
  O5: ["Apply PreToolUse hooks to enforce business rules and policy constraints", 100],
};
const header = "Score Report CANDIDATE: Example Person DA TE: Monday, March 2, 2026 PASSING SCORE: 720 YOUR SCORE: 640 GRADE: Fail TEST OBJECTIVES PERCENT CORRECT ";

test("percent follows text", () => {
  const body = Object.values(ROWS).map(([t, p]) => `${t} ${p}%`).join(" ");
  const r = parseReport(header + body);
  for (const [id, [, p]] of Object.entries(ROWS)) assert.strictEqual(r.scores[id], p, id);
  assert.strictEqual(r.matched, Object.keys(ROWS).length);
  assert.strictEqual(r.yourScore, 640);
  assert.strictEqual(r.passScore, 720);
  assert.strictEqual(r.date, "Monday, March 2, 2026");
});

test("percent precedes text", () => {
  const body = Object.values(ROWS).map(([t, p]) => `${p}% ${t}`).join(" ");
  const r = parseReport(header + body);
  for (const [id, [, p]] of Object.entries(ROWS)) assert.strictEqual(r.scores[id], p, id);
});

test("similar objectives are not confused (PreToolUse vs PostToolUse, tool_choice twins)", () => {
  const r = parseReport("Apply PreToolUse and PostToolUse hook patterns to enforce business rules and policy constraints 100% Implement PostToolUse hooks for formatting, linting or test execution after every file edit 0%");
  assert.strictEqual(r.scores.O5, 100);
  assert.strictEqual(r.scores.O12, 0);
});

test("never captures the candidate's name", () => {
  const r = parseReport(header + "Plan mode versus direct execution based on reversibility 100%");
  assert.ok(!JSON.stringify(r).includes("Example Person"));
});

test("unrelated text yields no matches", () => {
  const r = parseReport("Invoice total 45% discount applies to all orders 10%");
  assert.strictEqual(r.matched, 0);
});

test("every objective has matching keys", () => {
  assert.strictEqual(Object.keys(SIGNATURES).length, 29);
});

test("derived title signatures match objectives of other exams", () => {
  const { parseReport } = require("../report.js");
  const objs = [{ id: "3.1", t: "Telemetry and instrumentation" }, { id: "3.2", t: "Production monitoring and alerting" }, { id: "6.2", t: "Latency engineering" }];
  const r = parseReport("Telemetry and instrumentation of agents 80% Production monitoring and alerting design 55% Latency engineering for chat 90%", objs);
  assert.deepEqual(r.scores, { "3.1": 80, "3.2": 55, "6.2": 90 });
});
