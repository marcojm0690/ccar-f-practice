// Run with: node --test
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const { SIGNATURES } = require("../report.js");

const Q = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "questions.json"), "utf8"));

test("ids are unique", () => assert.strictEqual(new Set(Q.map(q => q.id)).size, Q.length));

test("every question is well formed", () => {
  for (const q of Q) {
    assert.ok(q.q && q.scen && q.rule, `${q.id} text fields`);
    assert.ok(q.opts.length >= 4 && q.opts.length <= 5, `${q.id} option count`);
    assert.strictEqual(q.why.length, q.opts.length, `${q.id} one explanation per option`);
    assert.ok(q.ans.length >= 1 && q.ans.every(i => Number.isInteger(i) && i >= 0 && i < q.opts.length), `${q.id} answer index`);
    assert.strictEqual(q.multi, q.ans.length > 1, `${q.id} multi flag matches answer count`);
    if (q.multi) assert.match(q.q, /\b(TWO|THREE)\b/, `${q.id} multi-response stems must say how many to select`);
    assert.ok(q.why.every(w => w.length > 3), `${q.id} explanations`);
    assert.ok(q.why.every((w, i) => q.ans.includes(i) === /^Correct\./.test(w)), `${q.id} explanation text agrees with the answer key`);
  }
});

test("every objective has at least one question and a known domain", () => {
  const byObj = {};
  for (const q of Q) { byObj[q.obj] = (byObj[q.obj] || 0) + 1; assert.ok([1, 2, 3, 4, 5].includes(q.dom), q.id); }
  for (const id of Object.keys(SIGNATURES)) assert.ok(byObj[id] > 0, `${id} has questions`);
});
