const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const { EXAMS } = require("../exams.js");
const { quotas, examMock } = require("../mock.js");
const { parseDomains } = require("../report.js");

const bank = e => JSON.parse(fs.readFileSync(path.join(__dirname, "..", e.bank), "utf8"));
// mulberry32: small seeded generator whose first values differ well between neighbouring seeds
const seeded = a => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const perDomain = qs => qs.reduce((a, q) => (a[q.dom] = (a[q.dom] || 0) + 1, a), {});

for (const e of EXAMS) {
  const Q = bank(e), want = quotas(e.domains, e.fullLen);

  test(`${e.id}: a full mock has the real length and domain weights, with no repeats`, () => {
    assert.strictEqual(Object.values(want).reduce((a, b) => a + b, 0), e.fullLen);
    for (const d of Object.keys(want)) assert.ok(Math.abs(want[d] - e.fullLen * e.domains[d].w / 100) < 1, `${e.id} domain ${d} quota`);
    for (let s = 1; s <= 200; s++) {
      const m = examMock(e, Q, { rnd: seeded(s) });
      assert.strictEqual(new Set(m.questions.map(q => q.id)).size, e.fullLen);
      assert.deepStrictEqual(perDomain(m.questions), want);
    }
  });

  test(`${e.id}: two full mocks in a row do not share a question`, () => {
    for (let s = 1; s <= 100; s++) {
      const seen = {}, opts = k => ({ rnd: seeded(s * 1000 + k), seen: id => seen[id] || 0 });
      examMock(e, Q, opts(1)).questions.forEach(q => { seen[q.id] = 1; });
      assert.deepStrictEqual(examMock(e, Q, opts(2)).questions.filter(q => seen[q.id]).map(q => q.id), []);
    }
  });
}

test("ccar-f: a full mock draws 4 of the 6 scenarios and rarely needs others", () => {
  const e = EXAMS.find(x => x.id === "ccar-f"), Q = bank(e), draws = new Set();
  assert.strictEqual(new Set(Q.map(q => q.scen)).size, 6);
  for (let s = 1; s <= 300; s++) {
    const m = examMock(e, Q, { rnd: seeded(s) });
    assert.strictEqual(m.scenarios.length, 4);
    draws.add(m.scenarios.slice().sort().join("|"));
    const outside = m.questions.filter(q => !m.scenarios.includes(q.scen)).length;
    assert.strictEqual(outside, m.toppedUp);
    assert.ok(outside <= 12, `${outside} of 60 came from other scenarios (${m.scenarios.join(", ")})`);
  }
  assert.strictEqual(draws.size, 15, "every combination of 4 out of 6 can occur");
});

test("parseDomains reads one figure per domain in either order, and skips printed weights", () => {
  const D = EXAMS.find(e => e.id === "ccar-p").domains, names = Object.values(D).map(d => d.n), scores = [71, 44, 90, 58, 63, 100, 0];
  const expected = Object.fromEntries(scores.map((s, i) => [i + 1, s]));
  assert.deepStrictEqual(parseDomains(names.map((n, i) => `${n} ${scores[i]}%`).join("\n"), D), expected);
  assert.deepStrictEqual(parseDomains("Section results " + names.map((n, i) => `${scores[i]}% ${n}`).join(" "), D), expected);
  assert.deepStrictEqual(parseDomains(names.map((n, i) => `${n.replace(/and/g, "&")} (${D[i + 1].w}%) ${scores[i]}%`).join("\n"), D), expected);
  assert.deepStrictEqual(parseDomains("Nothing useful here", D), {});
});
