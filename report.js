/* Score-report reader. Pure functions, no DOM: runs in the browser and in Node tests.
 * It only extracts the percent correct per objective (plus the two headline scores and the exam date).
 * Candidate name, ID and photo are never read, stored or sent anywhere. */
(function (root) {
  "use strict";

  // Matching keys for each objective, written in our own words. A report row is matched to the
  // objective whose keys appear most often in its text (after lower-casing and stripping punctuation).
  const SIGNATURES = {
    O1: ["orchestration", "safeguards", "human escalation", "regardless of how"],
    O2: ["handoff", "accumulated context", "authorization state", "human operator"],
    O3: ["session resumption", "re analysis", "changed files", "context injection"],
    O4: ["decompose complex tasks", "dynamically generated", "subtasks", "fixed sequence"],
    O5: ["pretooluse", "business rules", "policy constraints", "model discretion"],
    O6: ["stop_reason", "agentic loop uses", "model responses", "return a final response"],
    O7: ["slash commands", "project or user directory", "task specific workflows", "invoked on demand"],
    O8: ["iterative refinement", "input output", "inputoutput", "targeted feedback", "batched"],
    O9: ["plan mode", "direct execution", "reversibility", "stakeholder review"],
    O10: ["enforced through settings", "restructure configurations", "appropriately placed", "permissions or hooks"],
    O11: ["configuration mechanism", "glob patterns", "guidance type", "settings permissions"],
    O12: ["posttooluse", "formatting", "linting", "after every file edit"],
    O13: ["systematic codebase exploration", "incremental understanding", "grep glob", "context window constraints"],
    O14: ["project settings", "shared team tooling", "personal or experimental", "correct scope"],
    O15: ["subagent isolation", "scratchpad", "exceeding context limits", "targeted file reading"],
    O16: ["providing project context", "inline description", "reusability", "cross session need"],
    O17: ["conversation history", "stateless api", "multiple turns", "explicitly included"],
    O18: ["escalation decision criteria", "honor a human", "autonomous resolution", "immediately honor"],
    O19: ["human review routing", "confidence scores", "random sampling", "field level ambiguity"],
    O20: ["api processing mode", "synchronous messages", "message batches", "processing windows"],
    O21: ["most reliable structured output", "prefilled responses", "schema compliance strictness", "prompt based formatting"],
    O22: ["extraction schemas", "nullable values", "enum definitions", "without fabricating"],
    O23: ["defined json schemas", "downstream failures", "conversational responses", "enforce structured output compliance"],
    O24: ["extraction accuracy patterns", "format normalization", "varied document formats", "reduce hallucination"],
    O25: ["feedback loop mechanisms", "metadata about model errors", "future iterations", "few shot examples"],
    O26: ["mcp tool error handling", "type specific error", "recoverability status", "generic failure messages"],
    O27: ["tool selection reliability", "use case examples", "disambiguation guidance", "semantically similar tools"],
    O28: ["integrate mcp servers", "correct server scope", "environment variable expansion", "verifying tool discovery"],
    O29: ["tool_choice parameter", "prerequisite data", "dependent tools", "multi tool workflows"],
  };

  const norm = s => String(s).toLowerCase().replace(/[^a-z0-9_]+/g, " ").replace(/\s+/g, " ").trim();
  const SIG = Object.fromEntries(Object.entries(SIGNATURES).map(([k, v]) => [k, v.map(norm)]));

  // Exams without hand-written signatures (everything but CCAR-F) match on the words of each objective title.
  const STOP = new Set(["and", "with", "for", "the", "from", "that", "into", "across", "scale"]);
  function derive(objectives) {
    const sig = {};
    for (const o of objectives || []) {
      if (SIGNATURES[o.id]) continue;
      sig[o.id] = { words: true, terms: [...new Set(norm(o.t).split(" ").filter(w => w.length >= 4 && !STOP.has(w)))] };
    }
    return sig;
  }
  function score(segment, id, sigs) {
    const t = " " + norm(segment) + " ";
    const d = sigs[id];
    let n = 0;
    if (d) { for (const term of d.terms) if (t.includes(" " + term + " ")) n++; return n; }
    for (const term of SIG[id]) if (t.includes(" " + term + " ") || t.includes(term)) n++;
    return n;
  }

  // Pair every text segment with a percentage, trying "percent follows its text" and
  // "percent precedes its text", and keep whichever pairing explains the text better.
  function parseReport(rawText, objectives) {
    const extra = derive(objectives);
    const ids = objectives && objectives.length ? objectives.map(o => o.id) : Object.keys(SIG);
    const text = String(rawText).replace(/\u00a0/g, " ");
    const pct = [], seg = [];
    let last = 0, m; const re = /(\d{1,3})\s*%/g;
    while ((m = re.exec(text))) {
      const p = +m[1]; if (p > 100) continue;
      seg.push(text.slice(last, m.index)); pct.push(p); last = m.index + m[0].length;
    }
    seg.push(text.slice(last)); // trailing text after the final percentage

    function assign(pairs) {
      const cand = [];
      pairs.forEach(([s, p], i) => { for (const id of ids) { const sc = score(s, id, extra); if (sc >= 2) cand.push({ id, p, sc, i }); } });
      cand.sort((a, b) => b.sc - a.sc);
      const usedId = new Set(), usedRow = new Set(), out = {}; let total = 0;
      for (const c of cand) { if (usedId.has(c.id) || usedRow.has(c.i)) continue; usedId.add(c.id); usedRow.add(c.i); out[c.id] = c.p; total += c.sc; }
      return { out, total, rows: pairs.length };
    }
    const follows = assign(pct.map((p, i) => [seg[i], p]));
    const precedes = assign(pct.map((p, i) => [seg[i + 1], p]));
    const best = precedes.total > follows.total ? precedes : follows;

    const num = re2 => { const x = text.match(re2); return x ? +x[1] : null; };
    const dm = text.match(/D\s?A\s?T\s?E\s?:\s*([A-Za-z]+,?\s+[A-Za-z]+\s+\d{1,2},\s*\d{4})/);
    return {
      scores: best.out,
      matched: Object.keys(best.out).length,
      rows: best.rows,
      yourScore: num(/YOUR\s*SCORE\s*:\s*(\d{2,4})/i),
      passScore: num(/PASSING\s*SCORE\s*:\s*(\d{2,4})/i),
      date: dm ? dm[1].replace(/\s+/g, " ") : null,
    };
  }

  // Percent correct per domain. The current exam guides describe reports with one figure per domain.
  // The figure may come after or before the domain name, and the domain's exam weight may be printed next to it.
  function parseDomains(rawText, domains) {
    const flat = s => String(s).toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9%]+/g, " ").replace(/\s+/g, " ").trim();
    const text = flat(rawText);
    const hits = Object.keys(domains).map(d => ({ d, name: flat(domains[d].n), w: domains[d].w }))
      .map(x => ({ ...x, at: text.indexOf(x.name) })).filter(x => x.at >= 0).sort((a, b) => a.at - b.at);
    const pcts = s => [...s.matchAll(/(\d{1,3}) ?%/g)].map(m => +m[1]).filter(p => p <= 100);
    const part = i => text.slice(hits[i].at + hits[i].name.length, i + 1 < hits.length ? hits[i + 1].at : undefined);
    const out = {}; if (!hits.length) return out;
    const before = !pcts(part(hits.length - 1)).length;
    hits.forEach((h, i) => {
      const p = before ? pcts(i ? part(i - 1) : text.slice(0, h.at)).slice(-1) : pcts(part(i));
      const v = p.length > 1 && p[0] === h.w ? p[1] : p[0];
      if (v != null) out[h.d] = v;
    });
    return out;
  }

  const api = { parseReport, parseDomains, SIGNATURES };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.CCARReport = api;
})(typeof self !== "undefined" ? self : this);
