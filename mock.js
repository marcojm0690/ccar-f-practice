/* Builds a mock with the structure of the real exam. Pure functions, no DOM: shared by the browser and the Node tests.
 * - Every exam: questions per domain follow the weights in the official guide.
 * - CCAR-F: the guide says each exam uses 4 scenarios drawn at random from a bank of 6 (`drawScenarios` in exams.js).
 * Questions you have not seen always come first, even if that means borrowing from a scenario that was not drawn.
 * Objectives are spread within each domain. */
(function (root) {
  "use strict";

  function shuffle(a, rnd) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  // Largest-remainder split of n questions over the domain weights, so the parts always add up to n.
  function quotas(domains, n) {
    const total = Object.values(domains).reduce((a, d) => a + d.w, 0);
    const parts = Object.keys(domains).map(d => { const x = n * domains[d].w / total; return { d: +d, k: Math.floor(x), r: x - Math.floor(x) }; });
    let left = n - parts.reduce((a, p) => a + p.k, 0);
    parts.slice().sort((a, b) => b.r - a.r).forEach(p => { if (left > 0) { p.k++; left--; } });
    return Object.fromEntries(parts.map(p => [p.d, p.k]));
  }

  function examMock(exam, questions, opts) {
    const { n = exam.fullLen, seen = () => 0, rnd = Math.random } = opts || {};
    const names = [...new Set(questions.map(q => q.scen))];
    const scenarios = exam.drawScenarios ? shuffle(names, rnd).slice(0, exam.drawScenarios) : null;
    const want = quotas(exam.domains, Math.min(n, questions.length));
    const rank = shuffle(questions, rnd), drawn = q => !scenarios || scenarios.includes(q.scen);
    const chosen = new Set(); let toppedUp = 0;

    const take = (pool, k) => {
      const used = {}; let got = 0;
      chosen.forEach(q => { used[q.obj] = (used[q.obj] || 0) + 1; });
      while (got < k) {
        let best = null;
        for (const q of pool) if (!chosen.has(q) && (!best || (used[q.obj] || 0) < (used[best.obj] || 0))) best = q;
        if (!best) break;
        chosen.add(best); used[best.obj] = (used[best.obj] || 0) + 1; got++;
      }
      return got;
    };
    for (const d of Object.keys(want)) {
      const inDomain = rank.filter(q => q.dom === +d);
      let missing = want[d];
      for (const times of [...new Set(inDomain.map(q => seen(q.id)))].sort((a, b) => a - b)) {
        const level = inDomain.filter(q => seen(q.id) === times);
        missing -= take(level.filter(drawn), missing);
        const extra = take(level.filter(q => !drawn(q)), missing); toppedUp += extra; missing -= extra;
      }
      if (missing) take(rank, missing); // only if a domain has fewer questions than its share
    }
    return { questions: shuffle([...chosen], rnd), scenarios, toppedUp };
  }

  const api = { quotas, examMock };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.CCARMock = api;
})(typeof window !== "undefined" ? window : globalThis);
