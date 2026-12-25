// Run with: node --test
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const { SIGNATURES } = require("../report.js");
const { EXAMS } = require("../exams.js");

const root = path.join(__dirname, "..");
const banks = Object.fromEntries(EXAMS.map(e => [e.id, JSON.parse(fs.readFileSync(path.join(root, e.bank), "utf8"))]));

test("every exam in the registry is well formed", () => {
  assert.strictEqual(new Set(EXAMS.map(e => e.id)).size, EXAMS.length, "exam ids unique");
  for (const e of EXAMS) {
    const ids = e.objectives.map(o => o.id);
    assert.strictEqual(new Set(ids).size, ids.length, `${e.id} objective ids unique`);
    assert.strictEqual(Object.values(e.domains).reduce((a, d) => a + d.w, 0), 100, `${e.id} domain weights sum to 100`);
    for (const o of e.objectives) assert.ok(e.domains[o.d], `${e.id} ${o.id} has a known domain`);
    for (const d of Object.keys(e.domains)) assert.ok(e.objectives.some(o => o.d === +d), `${e.id} domain ${d} has objectives`);
  }
});

for (const e of EXAMS) {
  const Q = banks[e.id];
  const objIds = new Set(e.objectives.map(o => o.id));

  test(`${e.id}: ids are unique`, () => assert.strictEqual(new Set(Q.map(q => q.id)).size, Q.length));

  test(`${e.id}: every question is well formed`, () => {
    for (const q of Q) {
      assert.ok(q.q && q.scen && q.rule, `${q.id} text fields`);
      assert.ok(q.opts.length >= 4 && q.opts.length <= 5, `${q.id} option count`);
      assert.strictEqual(q.why.length, q.opts.length, `${q.id} one explanation per option`);
      assert.ok(q.ans.length >= 1 && q.ans.every(i => Number.isInteger(i) && i >= 0 && i < q.opts.length), `${q.id} answer index`);
      assert.strictEqual(new Set(q.ans).size, q.ans.length, `${q.id} answer indexes are distinct`);
      assert.strictEqual(q.multi, q.ans.length > 1, `${q.id} multi flag matches answer count`);
      if (q.multi) assert.match(q.q, /\b(TWO|THREE)\b/, `${q.id} multi-response stems must say how many to select`);
      assert.ok(q.why.every(w => w.length > 3), `${q.id} explanations`);
      assert.ok(q.why.every((w, i) => q.ans.includes(i) === /^Correct\./.test(w)), `${q.id} explanation text agrees with the answer key`);
      assert.strictEqual(new Set(q.opts).size, q.opts.length, `${q.id} options are distinct`);
    }
  });

  test(`${e.id}: every question points at a real objective in the right domain`, () => {
    for (const q of Q) {
      assert.ok(objIds.has(q.obj), `${q.id} unknown objective ${q.obj}`);
      assert.strictEqual(q.dom, e.objectives.find(o => o.id === q.obj).d, `${q.id} dom matches ${q.obj}`);
    }
  });

  test(`${e.id}: every objective has questions`, () => {
    const byObj = {};
    for (const q of Q) byObj[q.obj] = (byObj[q.obj] || 0) + 1;
    for (const o of e.objectives) assert.ok(byObj[o.id] >= 3, `${e.id} ${o.id} has ${byObj[o.id] || 0} questions, want at least 3`);
  });
}

test("ccar-f objectives match the score-report parser", () => {
  const ids = new Set(EXAMS.find(e => e.id === "ccar-f").objectives.map(o => o.id));
  for (const id of Object.keys(SIGNATURES)) assert.ok(ids.has(id), `${id} is in the registry`);
  assert.strictEqual(ids.size, Object.keys(SIGNATURES).length);
});

for (const e of EXAMS) {
  test(`${e.id}: has a hard tier flagged with hard: true`, () => {
    const Q = banks[e.id], hard = Q.filter(q => q.hard);
    assert.ok(hard.length >= Q.length * 0.4, `${e.id} has ${hard.length} hard questions of ${Q.length}, want at least 40%`);
    assert.ok(hard.every(q => q.hard === true), "hard is a boolean flag");
  });
}

// A correct option that is easy to spot by its length teaches test-taking and not the subject.
// By chance, the correct option is the longest in about 25% of questions with four options.
for (const e of EXAMS) {
  test(`${e.id}: the correct option cannot be guessed from its length`, () => {
    const single = banks[e.id].filter(q => !q.multi);
    const others = q => q.opts.filter((_, i) => i !== q.ans[0]).map(o => o.length);
    const key = q => q.opts[q.ans[0]].length;
    const share = f => single.filter(f).length / single.length;
    const longest = share(q => key(q) > Math.max(...others(q))), shortest = share(q => key(q) < Math.min(...others(q)));
    assert.ok(longest <= 0.33, `correct option is the longest in ${Math.round(100 * longest)}% of questions`);
    assert.ok(shortest <= 0.33, `correct option is the shortest in ${Math.round(100 * shortest)}% of questions`);
    for (const q of single) {
      const ratio = key(q) / (others(q).reduce((a, b) => a + b, 0) / others(q).length);
      assert.ok(ratio > 0.6 && ratio < 1.5, `${q.id}: correct option is ${ratio.toFixed(2)} times the average length of the others`);
    }
  });

  test(`${e.id}: the bank follows the exam weights and is big enough for two full exams`, () => {
    const Q = banks[e.id];
    assert.ok(Q.length >= 2 * e.fullLen, `${Q.length} questions`);
    for (const d of Object.keys(e.domains)) {
      const pct = 100 * Q.filter(q => q.dom === +d).length / Q.length;
      assert.ok(Math.abs(pct - e.domains[d].w) <= 5, `domain ${d} has ${pct.toFixed(0)}% of the questions, the exam has ${e.domains[d].w}%`);
    }
  });
}
