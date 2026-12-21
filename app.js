/* CCAR-F retake practice. Plain script, no build step. */
"use strict";

// The 29 objectives that appear on the Foundations score report. Scores come from the user, never from this file.
const OBJ = [
  { id: "O1", d: 1, t: "Orchestration safeguards: every session ends resolved or escalated" },
  { id: "O2", d: 1, t: "Structured handoff packages" },
  { id: "O3", d: 1, t: "Session resumption and targeted re-analysis" },
  { id: "O4", d: 1, t: "Dynamic task decomposition" },
  { id: "O5", d: 1, t: "PreToolUse / PostToolUse hooks for business rules" },
  { id: "O6", d: 1, t: "Agentic loop and stop_reason" },
  { id: "O13", d: 2, t: "Codebase exploration with Grep, Glob, Read" },
  { id: "O14", d: 2, t: "MCP server scope: project vs user" },
  { id: "O26", d: 2, t: "Structured MCP error handling" },
  { id: "O27", d: 2, t: "Tool descriptions and disambiguation" },
  { id: "O28", d: 2, t: "MCP integration, env var expansion, discovery" },
  { id: "O29", d: 2, t: "tool_choice and prerequisite sequencing" },
  { id: "O7", d: 3, t: "Custom slash commands: project vs user" },
  { id: "O8", d: 3, t: "Iterative refinement workflows" },
  { id: "O9", d: 3, t: "Plan mode vs direct execution" },
  { id: "O10", d: 3, t: "Settings permissions / hooks vs CLAUDE.md" },
  { id: "O11", d: 3, t: "Choosing the configuration mechanism" },
  { id: "O12", d: 3, t: "PostToolUse hooks for formatting, linting, tests" },
  { id: "O16", d: 3, t: "@ references vs CLAUDE.md vs inline context" },
  { id: "O20", d: 4, t: "Synchronous vs Message Batches API" },
  { id: "O21", d: 4, t: "Most reliable structured output method" },
  { id: "O22", d: 4, t: "Schema design: optional, nullable, enums" },
  { id: "O23", d: 4, t: "Tool use with JSON schema, tool_choice" },
  { id: "O24", d: 4, t: "Extraction accuracy: few-shot, normalisation" },
  { id: "O25", d: 4, t: "Feedback loops from structured error metadata" },
  { id: "O15", d: 5, t: "Context strategies for long exploration" },
  { id: "O17", d: 5, t: "Stateless API: conversation history" },
  { id: "O18", d: 5, t: "Escalation criteria, honouring human requests" },
  { id: "O19", d: 5, t: "Human review routing and confidence" },
];
const OBJ_BY = Object.fromEntries(OBJ.map(o => [o.id, o]));
const DOMAINS = {
  1: "Domain 1 · Agentic Architecture & Orchestration (27%)",
  2: "Domain 2 · Tool Design & MCP Integration (18%)",
  3: "Domain 3 · Claude Code Configuration & Workflows (20%)",
  4: "Domain 4 · Prompt Engineering & Structured Output (20%)",
  5: "Domain 5 · Context Management & Reliability (15%)",
};
const SECS_PER_Q = 120; // real exam: 120 minutes for 60 items

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function fmt(text) {
  // Supports ```fenced``` blocks, `inline code`, and line breaks.
  return String(text).split(/```(?:\w+)?\n?/).map((part, i) => {
    if (i % 2) return `<pre><code>${esc(part.replace(/\n$/, ""))}</code></pre>`;
    return esc(part).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\n/g, "<br>");
  }).join("");
}
const mmss = s => {
  s = Math.max(0, Math.round(s));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
  return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(x).padStart(2, "0");
};
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// ---- persistence (convenience only; the page works without it) ----
const KEY = "ccarf.practice.v1";
let store = { history: [], qstats: {}, report: null };
function load() { try { const v = JSON.parse(localStorage.getItem(KEY)); if (v && v.history && v.qstats) store = Object.assign({ report: null }, v); } catch (e) { /* no storage */ } }
function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* no storage */ } }

let QS = [];
let S = null; // active session
let tickId = null;

// ---------- home ----------
function practiceAcc(objId) {
  let seen = 0, ok = 0;
  QS.filter(q => q.obj === objId).forEach(q => { const st = store.qstats[q.id]; if (st) { seen += st.seen; ok += st.ok; } });
  return seen ? { seen, pct: Math.round(100 * ok / seen) } : null;
}
function rep(id) { return store.report && store.report.scores && store.report.scores[id] != null ? store.report.scores[id] : null; }
// What we currently believe about an objective: practice accuracy once there are 3+ answers, otherwise the score report.
function eff(id) { const pa = practiceAcc(id); return pa && pa.seen >= 3 ? pa.pct : rep(id); }
function band(p) { return p == null ? "none" : p >= 70 ? "good" : p >= 40 ? "mid" : "bad"; }

function renderHome() {
  const counts = {}; QS.forEach(q => counts[q.obj] = (counts[q.obj] || 0) + 1);
  const R = store.report;
  if (R) {
    const known = OBJ.filter(o => rep(o.id) != null);
    const below = known.filter(o => rep(o.id) < 70).length, zero = known.filter(o => rep(o.id) === 0).length;
    $("#gap").innerHTML =
      `<div class="figs">` +
      (R.yourScore ? `<div class="fig"><b>${R.yourScore}</b><span>your score</span></div>` : "") +
      (R.passScore ? `<div class="fig"><b>${R.passScore}</b><span>pass mark</span></div>` : "") +
      `<div class="fig"><b>${below}<small class="muted" style="font-size:16px"> / ${known.length}</small></b><span>objectives under 70%</span></div>` +
      (zero ? `<div class="fig"><b>${zero}</b><span>at 0%</span></div>` : "") + `</div>` +
      `<p class="lede">${R.date ? "Report dated " + esc(R.date) + ". " : ""}Each objective had only a handful of items on the exam, so treat these as hints. Practice accuracy replaces the report figure once you have three answers on an objective. Weakest first within each domain.</p>`;
  } else {
    $("#gap").innerHTML = `<p class="lede">Nothing is scored yet. This fills in as you practise, and weighted sessions follow it. If you have a score report, add it on the right to start from that. Weakest first within each domain.</p>`;
  }

  const map = [1, 2, 3, 4, 5].map(d => {
    const rows = OBJ.filter(o => o.d === d).sort((a, b) => (eff(a.id) ?? 50) - (eff(b.id) ?? 50)).map(o => {
      const n = counts[o.id] || 0, pa = practiceAcc(o.id), r = rep(o.id), e = eff(o.id);
      const sub = [r != null ? `report ${r}%` : null, pa ? `practice ${pa.pct}% (${pa.seen})` : null].filter(Boolean).join(" · ");
      return `<li class="objrow ${band(e)}">
        ${oidTag(o.id)}
        <span class="otitle">${esc(o.t)}${sub ? `<small>${sub}</small>` : ""}</span>
        <div class="bar" role="img" aria-label="${e == null ? "Not scored yet" : e + " percent"}"><i style="width:${e == null ? 0 : Math.max(e, 2)}%"></i></div>
        <span class="pct">${e == null ? "–" : e + "%"}</span>
        <button class="mini" data-drill="${o.id}" ${n ? "" : "disabled"} aria-label="Drill ${o.id}, ${n} questions">${n ? "Drill " + n : "n/a"}</button>
      </li>`;
    }).join("");
    const [num, name, wt] = DOMAINS[d].match(/^Domain (\d) · (.+) \((\d+%)\)$/).slice(1);
    return `<section class="dom"><h3>${num} · ${name} <span>${wt} of exam</span></h3><ul>${rows}</ul></section>`;
  }).join("");
  $("#objmap").innerHTML = map;
  renderReportBox();

  $("#qcount").textContent = QS.length;
  const full = $("#opt-count option[value=all]"); if (full) full.textContent = `All (${QS.length})`;
  updateTimeHint();
}

function renderReportBox() {
  const R = store.report;
  $("#reportbox").innerHTML = R
    ? `<h2>Score report</h2>
       <p class="muted">${R.manual ? "Entered by hand" : `Read from your PDF, ${R.matched} of ${R.rows} objectives matched`}${R.date ? ", " + esc(R.date) : ""}. Stored only in this browser.</p>
       <div class="acts"><button class="mini" id="rp-pick">Replace PDF</button><button class="mini" id="rp-edit">Edit scores</button><button class="mini" id="rp-clear">Remove</button></div>`
    : `<h2>Score report <span class="muted" style="font:400 13px var(--font)">optional</span></h2>
       <p class="muted">Add your score report PDF and the objectives you missed are weighted higher. It is read in your browser and never uploaded. Name, candidate ID and photo are ignored, and only the percentages are kept.</p>
       <div class="drop" id="dropzone" tabindex="0">Drop the PDF here</div>
       <div class="acts"><button class="mini" id="rp-pick">Choose PDF</button><button class="mini" id="rp-edit">Enter scores by hand</button></div>`;
}

// "O13" is shown as "13": the letter O is hard to tell from a zero at small sizes. Screen readers still hear "O13".
const oidTag = id => `<span class="oid"><span class="sr">O</span>${id.slice(1)}</span>`;
const modeVal = () => ($("input[name=opt-mode]:checked") || {}).value || "mock";
function updateTimeHint() {
  const mode = modeVal(), c = $("#opt-count").value;
  const n = c === "all" ? QS.length : Math.min(+c, QS.length);
  $("#start").textContent = mode === "mock" ? "Start mock exam" : "Start drill";
  $("#timehint").textContent = mode === "mock"
    ? `${n} questions, ${mmss(n * SECS_PER_Q)} on the clock (2 minutes each, as on the real exam).`
    : `${n} questions, no time limit. A stopwatch runs in the background.`;
}

// ---------- session ----------
function pick(cfg) {
  let pool = QS.filter(q => (!cfg.dom || q.dom === +cfg.dom) && (!cfg.objs || cfg.objs.includes(q.obj)));
  if (cfg.focus === "weak") {
    const w = pool.filter(q => { const e = eff(q.obj); return e != null && e <= 40; });
    if (w.length) pool = w; else toast("Nothing is scored as weak yet, so this mix covers everything. Add a report or practise first.");
  }
  if (cfg.focus === "missed") { const m = pool.filter(q => store.qstats[q.id] && !store.qstats[q.id].last); if (m.length) pool = m; }
  if (cfg.ids) pool = QS.filter(q => cfg.ids.includes(q.id));
  const n = cfg.count === "all" ? pool.length : Math.min(+cfg.count, pool.length);
  const chosen = [];
  const left = pool.slice();
  while (chosen.length < n && left.length) {
    const w = left.map(q => {
      if (cfg.focus !== "adaptive") return 1;
      const st = store.qstats[q.id], e = eff(q.obj);
      return 1 + (100 - (e == null ? 50 : e)) / 25 + (st && !st.last ? 2 : 0);
    });
    let r = Math.random() * w.reduce((a, b) => a + b, 0), i = 0;
    while (i < w.length - 1 && (r -= w[i]) > 0) i++;
    chosen.push(left.splice(i, 1)[0]);
  }
  return shuffle(chosen);
}

function start(cfg) {
  const picked = pick(cfg);
  if (!picked.length) { toast("No questions match that selection yet."); return; }
  S = {
    cfg, mode: cfg.mode, t0: Date.now(), cur: 0, done: false, over: false,
    limit: cfg.mode === "mock" ? picked.length * SECS_PER_Q : 0, elapsed: 0,
    items: picked.map(q => ({ q, order: shuffle(q.opts.map((_, i) => i)), picked: [], flagged: false, secs: 0, checked: false })),
  };
  showView("quiz"); renderQuiz(true);
  clearInterval(tickId); tickId = setInterval(tick, 1000);
}

function tick() {
  if (!S || S.done) return;
  S.elapsed++; S.items[S.cur].secs++;
  const t = $("#clock"); if (!t) return;
  if (S.limit) {
    const left = S.limit - S.elapsed;
    t.textContent = mmss(left);
    t.parentElement.classList.toggle("low", left < S.limit * 0.15);
    if (left <= 0) { S.over = true; finish(); }
  } else t.textContent = mmss(S.elapsed);
  const qt = $("#qtime"); if (qt) qt.textContent = mmss(S.items[S.cur].secs);
}

function isRight(it) { return it.picked.length === it.q.ans.length && it.q.ans.every(a => it.picked.includes(a)); }

function renderQuiz(toTop = false) {
  const y = window.scrollY;
  const it = S.items[S.cur], q = it.q, n = S.items.length, drill = S.mode === "drill";
  const locked = drill && it.checked;
  const need = q.ans.length;
  const opts = it.order.map((oi, pos) => {
    const sel = it.picked.includes(oi);
    let cls = "opt" + (q.multi ? " multi" : "") + (sel ? " sel" : "");
    let why = "", mark = pos + 1;
    if (locked) {
      const right = q.ans.includes(oi);
      cls += right ? (sel ? " right" : " right miss") : sel ? " wrong" : "";
      if (right) mark = "✓"; else if (sel) mark = "✕";
      const tag = right ? (sel ? "Correct, and you chose it." : "Correct answer. You did not choose it.") : sel ? "Wrong, and you chose it." : "Not this one.";
      why = `<div class="why"><b>${tag}</b> ${fmt(q.why[oi].replace(/^Correct\.\s*/, ""))}</div>`;
    }
    return `<label class="${cls}" data-pos="${pos}"><input type="${q.multi ? "checkbox" : "radio"}" name="o" value="${oi}" ${sel ? "checked" : ""} ${locked ? "disabled" : ""}>
      <span class="key" aria-hidden="true">${mark}</span><span class="otxt">${fmt(q.opts[oi])}${why}</span></label>`;
  }).join("");

  const nav = S.items.map((x, i) => {
    const st = x.picked.length ? "ans" : "";
    return `<button class="nv ${st} ${x.flagged ? "flag" : ""} ${i === S.cur ? "cur" : ""}" data-go="${i}" aria-label="Question ${i + 1}${x.flagged ? ", flagged" : ""}${x.picked.length ? ", answered" : ""}">${i + 1}</button>`;
  }).join("");

  $("#quiz").innerHTML = `
    <div class="qbar">
      <div class="qpos">Question <b>${S.cur + 1}</b> of ${n}</div>
      <div class="qt">This question <b id="qtime">${mmss(it.secs)}</b> / 2:00</div>
      <div class="clock ${S.limit && S.limit - S.elapsed < S.limit * 0.15 ? "low" : ""}"><span class="lbl">${S.limit ? "Time left" : "Elapsed"}</span><b id="clock">${S.limit ? mmss(S.limit - S.elapsed) : mmss(S.elapsed)}</b></div>
      <button id="btn-finish">${drill ? "End session" : "Finish exam"}</button>
    </div>
    <article class="qcard">
      <div class="eyebrow"><span class="scen">${esc(q.scen)}</span>${drill ? `<span>${q.obj} · ${esc(OBJ_BY[q.obj].t)}</span>` : ""}${q.multi ? `<span class="sel-note">Select ${need === 2 ? "two" : need} (${it.picked.length} chosen)</span>` : ""}</div>
      <div class="stem">${fmt(q.q)}</div>
      <div class="opts" role="${q.multi ? "group" : "radiogroup"}" aria-label="Answer options">${opts}</div>
      ${locked ? `<div class="rule ${isRight(it) ? "ok" : "no"}"><b>${isRight(it) ? "Correct." : "Missed."}</b> ${esc(q.rule)}</div>` : ""}
      <div class="acts">
        <button id="btn-prev" ${S.cur === 0 ? "disabled" : ""}>Previous</button>
        <button class="ghost ${it.flagged ? "on" : ""}" id="btn-flag" aria-pressed="${it.flagged}">${it.flagged ? "Flagged" : "Flag for review"}</button>
        <span class="sp"></span>
        ${drill && !it.checked ? `<button class="primary" id="btn-check" ${it.picked.length === need ? "" : "disabled"}>Check answer${q.multi && it.picked.length !== need ? ` (pick ${need})` : ""}</button>` : ""}
        ${S.cur < n - 1 ? `<button class="${drill && !it.checked ? "" : "primary"}" id="btn-next">Next</button>` : (drill ? "" : `<button class="primary" id="btn-finish2">Review and finish</button>`)}
        ${drill && S.cur === n - 1 && it.checked ? `<button class="primary" id="btn-finish2">See results</button>` : ""}
      </div>
    </article>
    <div class="navwrap"><div class="navtitle">Jump to a question. Keys: 1–5 choose, Enter next, ← → move, F flag.</div><div class="nav">${nav}</div></div>`;
  window.scrollTo({ top: toTop ? 0 : y });
}

function choose(pos) {
  const it = S.items[S.cur];
  if (S.mode === "drill" && it.checked) return;
  const oi = it.order[pos]; if (oi === undefined) return;
  if (it.q.multi) { const k = it.picked.indexOf(oi); k >= 0 ? it.picked.splice(k, 1) : it.picked.push(oi); }
  else it.picked = [oi];
  renderQuiz();
}
function go(i) { if (i >= 0 && i < S.items.length) { S.cur = i; renderQuiz(true); } }

function confirmFinish() {
  const un = S.items.filter(x => !x.picked.length).length, fl = S.items.filter(x => x.flagged).length;
  const box = $("#modal");
  box.innerHTML = `<div class="dlg" role="dialog" aria-modal="true" aria-labelledby="dtitle"><h3 id="dtitle">${S.mode === "mock" ? "Submit the exam?" : "End this session?"}</h3>
    <p>${un ? `<b>${un}</b> unanswered. ` : "All questions answered. "}${fl ? `<b>${fl}</b> flagged for review. ` : ""}${S.mode === "mock" ? "You will not be able to change answers afterwards." : "Unanswered questions count as missed."}</p>
    <div class="acts"><button class="ghost" id="d-no">Keep going</button><span class="sp"></span><button class="primary" id="d-yes">${S.mode === "mock" ? "Submit" : "End session"}</button></div></div>`;
  box.hidden = false; $("#d-yes").focus();
  $("#d-no").onclick = () => { box.hidden = true; };
  $("#d-yes").onclick = () => { box.hidden = true; finish(); };
}

function finish() {
  if (!S || S.done) return;
  S.done = true; clearInterval(tickId);
  const per = {}; let correct = 0;
  S.items.forEach(it => {
    const ok = isRight(it); if (ok) correct++;
    const p = per[it.q.obj] || (per[it.q.obj] = { c: 0, n: 0 }); p.n++; if (ok) p.c++;
    const st = store.qstats[it.q.id] || (store.qstats[it.q.id] = { seen: 0, ok: 0, last: true });
    if (it.picked.length || S.mode === "mock") { st.seen++; if (ok) st.ok++; st.last = ok; }
  });
  S.result = { correct, n: S.items.length, per };
  store.history.push({ t: Date.now(), mode: S.mode, n: S.items.length, correct, secs: S.elapsed, per, over: S.over });
  store.history = store.history.slice(-60); save();
  showView("results"); renderResults();
}

function renderResults() {
  const r = S.result, pct = Math.round(100 * r.correct / r.n), avg = S.elapsed / r.n;
  const verdict = pct >= 85 ? ["good", "Comfortably above where you need to be."] : pct >= 70 ? ["mid", "Close. Keep drilling the objectives below."] : ["bad", "Not there yet. Work the notes, then drill the weakest objectives."];
  const rows = Object.entries(r.per).sort((a, b) => a[1].c / a[1].n - b[1].c / b[1].n).map(([id, p]) => {
    const pc = Math.round(100 * p.c / p.n);
    return `<tr><td>${oidTag(id)}${esc(OBJ_BY[id].t)}</td><td class="num">${p.c}/${p.n}</td><td><div class="bar sm ${band(pc)}"><i style="width:${Math.max(pc, 2)}%"></i></div></td><td class="num">${pc}%</td></tr>`;
  }).join("");
  const missed = S.items.filter(x => !isRight(x)).length;
  $("#results").innerHTML = `
    <div class="score ${verdict[0]}">
      <div class="big"><b>${pct}%</b><span>${r.correct} of ${r.n} correct</span></div>
      <div class="info"><p class="v">${verdict[1]}</p>
      <p class="muted">${S.over ? "Time ran out and the exam was submitted. " : ""}${mmss(S.elapsed)}${S.limit ? " of " + mmss(S.limit) : ""} used, ${mmss(avg)} per question on average (the real exam allows 2:00).</p></div>
    </div>
    <div class="acts"><button class="primary" id="r-review">Review every answer</button>
      <button id="r-missed" ${missed ? "" : "disabled"}>Retry the ${missed} I missed</button>
      <button id="r-new">New session</button></div>
    <h3>By objective</h3>
    <div class="tablewrap"><table><thead><tr><th>Objective</th><th class="num">Correct</th><th></th><th class="num">%</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p class="fine" style="margin-top:18px">Multi-select items are all-or-nothing here. The official score is scaled from 100 to 1,000 with a pass mark of 720, so percent correct is a guide, not a conversion. A steady 85% or more across several different mocks is a sensible buffer before you rebook.</p>`;
  window.scrollTo({ top: 0 });
}

function renderReview(filter = "all") {
  const items = S.items.filter(it => filter === "all" ? true : filter === "missed" ? !isRight(it) : it.flagged);
  const body = items.map(it => {
    const q = it.q, ok = isRight(it), idx = S.items.indexOf(it) + 1;
    const rows = it.order.map(oi => {
      const right = q.ans.includes(oi), sel = it.picked.includes(oi);
      return `<li class="${right ? "right" : sel ? "wrong" : ""}">${right || sel ? `<span class="tag">${right ? (sel ? "Correct, you chose it" : "Correct, you missed it") : "Wrong, you chose it"}</span>` : ""}<div>${fmt(q.opts[oi])}<div class="why">${fmt(q.why[oi].replace(/^Correct\.\s*/, ""))}</div></div></li>`;
    }).join("");
    return `<article class="rev"><div class="eyebrow"><span class="verdict ${ok ? "good" : "bad"}">${ok ? "Correct" : it.picked.length ? "Missed" : "Unanswered"}</span><span>Question ${idx}</span><span class="scen">${esc(q.scen)}</span><span>${q.obj} · ${esc(OBJ_BY[q.obj].t)}</span><span>${mmss(it.secs)}</span>${it.flagged ? `<span class="verdict flag">Flagged</span>` : ""}</div>
      <div class="stem">${fmt(q.q)}</div><ul class="revopts">${rows}</ul><div class="rule ${ok ? "ok" : "no"}"><b>Rule to remember.</b> ${esc(q.rule)}</div></article>`;
  }).join("") || `<p class="muted">Nothing in this filter.</p>`;
  $("#review").innerHTML = `<div class="acts" style="margin:0 0 20px"><button id="rv-back">Back to results</button><span class="sp"></span>
    ${["all", "missed", "flagged"].map(f => `<button class="ghost ${f === filter ? "on" : ""}" data-filter="${f}">${f[0].toUpperCase() + f.slice(1)}</button>`).join("")}</div>${body}`;
  window.scrollTo({ top: 0 });
}

// ---------- progress tab ----------
function renderProgress() {
  const h = store.history;
  const answered = Object.values(store.qstats).reduce((a, s) => a + s.seen, 0), okc = Object.values(store.qstats).reduce((a, s) => a + s.ok, 0);
  const rows = OBJ.slice().sort((a, b) => (eff(a.id) ?? 50) - (eff(b.id) ?? 50)).map(o => {
    const pa = practiceAcc(o.id), r = rep(o.id);
    return `<tr><td>${oidTag(o.id)}${esc(o.t)}</td><td class="num">${r != null ? r + "%" : "–"}</td><td class="num">${pa ? pa.pct + "%" : "–"}</td><td class="num">${pa ? pa.seen : 0}</td></tr>`;
  }).join("");
  const hist = h.slice().reverse().slice(0, 12).map(x => `<tr><td>${new Date(x.t).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</td><td>${x.mode === "mock" ? "Mock exam" : "Drill"}</td><td class="num">${x.correct}/${x.n}</td><td class="num">${Math.round(100 * x.correct / x.n)}%</td><td class="num">${mmss(x.secs)}</td></tr>`).join("");
  $("#progress").innerHTML = `
    <div class="stats"><div><b>${h.length}</b><span>sessions</span></div><div><b>${answered}</b><span>answers given</span></div><div><b>${answered ? Math.round(100 * okc / answered) + "%" : "–"}</b><span>overall accuracy</span></div></div>
    <h3>Objectives: score report vs your practice</h3>
    <p class="fine">History stays in this browser only, so the browser can clear it.</p>
    <div class="tablewrap"><table><thead><tr><th>Objective</th><th class="num">Report</th><th class="num">Practice</th><th class="num">Answers</th></tr></thead><tbody>${rows}</tbody></table></div>
    <h3>Recent sessions</h3>
    ${hist ? `<div class="tablewrap"><table><thead><tr><th>When</th><th>Type</th><th class="num">Score</th><th class="num">%</th><th class="num">Time</th></tr></thead><tbody>${hist}</tbody></table></div>` : `<p class="muted">No sessions yet. Run a drill to start your record.</p>`}
    <div class="acts"><button id="p-reset">${window._resetArmed ? "Click again to erase history" : "Erase history"}</button></div>`;
}

// ---------- views / wiring ----------
function showView(v) {
  ["home", "quiz", "results", "review"].forEach(id => { $("#" + id).hidden = id !== v; });
  $("#tabs").hidden = v !== "home" && v !== "tabs";
  $("#masthead").hidden = v === "quiz";
}
function showTab(t) {
  $$(".tabbtn").forEach(b => { const on = b.dataset.tab === t; b.setAttribute("aria-selected", on); b.classList.toggle("on", on); });
  ["home", "notes", "progress"].forEach(id => { $("#" + id).hidden = id !== t; });
  ["quiz", "results", "review"].forEach(id => { $("#" + id).hidden = true; });
  $("#tabs").hidden = false; $("#masthead").hidden = false;
  if (t === "progress") renderProgress();
  if (t === "home") renderHome();
  try { history.replaceState(null, "", "#" + (t === "home" ? "practice" : t)); } catch (e) { /* sandboxed frame */ }
}
let toastId;
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastId); toastId = setTimeout(() => t.hidden = true, 3200); }

// ---------- score report import ----------
const PDFJS_URL = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
const PDFJS_WORKER = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
function addScript(src) {
  return new Promise((res, rej) => {
    const el = document.createElement("script"); el.src = src; el.onload = res;
    el.onerror = () => rej(new Error("the PDF reader could not load (offline?)"));
    document.head.appendChild(el);
  });
}
// Loading the worker file as a normal script makes PDF.js run it on the main thread.
// That avoids cross-origin Worker restrictions, and a 2-page report parses instantly.
async function loadPdfJs() {
  if (!window.pdfjsLib) await addScript(PDFJS_URL);
  if (!window.pdfjsWorker) await addScript(PDFJS_WORKER);
  window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
  return window.pdfjsLib;
}
async function readPdfText(file) {
  const lib = await loadPdfJs();
  const doc = await lib.getDocument({ data: await file.arrayBuffer() }).promise;
  const pages = [];
  for (let i = 1; i <= doc.numPages; i++) { const tc = await (await doc.getPage(i)).getTextContent(); pages.push(tc.items.map(x => x.str).join(" ")); }
  return pages.join(" ");
}
async function importReport(file) {
  if (!file) return;
  toast("Reading your report…");
  try {
    const r = window.CCARReport.parseReport(await readPdfText(file));
    if (r.matched < 3) { toast("No objective scores found in that file. Try “Enter scores by hand”."); return; }
    store.report = { scores: r.scores, yourScore: r.yourScore, passScore: r.passScore, date: r.date, matched: r.matched, rows: r.rows, manual: false };
    save(); renderHome(); toast(`Matched ${r.matched} of ${r.rows} objectives from your report.`);
  } catch (e) { toast("Could not read that PDF: " + (e.message || e)); }
}
function editScores() {
  const rows = [1, 2, 3, 4, 5].map(d => `<h4>${DOMAINS[d]}</h4>` + OBJ.filter(o => o.d === d).map(o =>
    `<div class="es"><label for="es-${o.id}">${oidTag(o.id)}${esc(o.t)}</label><input id="es-${o.id}" type="number" min="0" max="100" inputmode="numeric" placeholder="–" value="${rep(o.id) ?? ""}"></div>`).join("")).join("");
  $("#modal").innerHTML = `<div class="dlg wide" role="dialog" aria-modal="true" aria-labelledby="es-title"><h3 id="es-title">Percent correct per objective</h3>
    <p class="muted">Copy the numbers from your score report. Leave blank if an objective was not on your report.</p><div class="esbody">${rows}</div>
    <div class="acts"><button class="ghost" id="es-cancel">Cancel</button><span class="sp"></span><button class="primary" id="es-save">Save</button></div></div>`;
  $("#modal").hidden = false; $("#es-O1").focus();
}
function saveScores() {
  const scores = {};
  OBJ.forEach(o => { const v = $("#es-" + o.id).value; if (v !== "" && !isNaN(+v)) scores[o.id] = Math.min(100, Math.max(0, Math.round(+v))); });
  const keep = store.report || {};
  store.report = Object.keys(scores).length ? { scores, yourScore: keep.yourScore || null, passScore: keep.passScore || null, date: keep.date || null, manual: true } : null;
  save(); $("#modal").hidden = true; renderHome();
}
document.addEventListener("dragover", e => { if (e.target.closest && e.target.closest("#dropzone")) { e.preventDefault(); e.target.closest("#dropzone").classList.add("over"); } });
document.addEventListener("dragleave", e => { const z = e.target.closest && e.target.closest("#dropzone"); if (z) z.classList.remove("over"); });
document.addEventListener("drop", e => { if (e.target.closest && e.target.closest("#dropzone")) { e.preventDefault(); e.target.closest("#dropzone").classList.remove("over"); importReport(e.dataTransfer.files[0]); } });

document.addEventListener("click", e => {
  if (e.target.closest("#dropzone")) return $("#report-file").click();
  const b = e.target.closest("button, label.opt"); if (!b) return;
  if (b.dataset.tab) return showTab(b.dataset.tab);
  if (b.dataset.drill) return start({ mode: "drill", objs: [b.dataset.drill], count: "all", focus: "equal" });
  if (b.id === "rp-pick") return $("#report-file").click();
  if (b.id === "rp-edit") return editScores();
  if (b.id === "rp-clear") { store.report = null; save(); renderHome(); return toast("Report removed. Back to a fresh start."); }
  if (b.id === "es-cancel") { $("#modal").hidden = true; return; }
  if (b.id === "es-save") return saveScores();
  if (b.id === "start") return start({ mode: modeVal(), count: $("#opt-count").value, focus: $("#opt-focus").value, dom: $("#opt-dom").value });
  if (!S) { if (b.id === "p-reset") { if (window._resetArmed) { store = { history: [], qstats: {}, report: store.report }; save(); window._resetArmed = false; toast("History erased."); } else window._resetArmed = true; renderProgress(); } return; }
  if (b.dataset.go !== undefined) return go(+b.dataset.go);
  if (b.dataset.filter) return renderReview(b.dataset.filter);
  switch (b.id) {
    case "btn-next": return go(S.cur + 1);
    case "btn-prev": return go(S.cur - 1);
    case "btn-flag": S.items[S.cur].flagged = !S.items[S.cur].flagged; return renderQuiz();
    case "btn-check": S.items[S.cur].checked = true; return renderQuiz();
    case "btn-finish": case "btn-finish2": return confirmFinish();
    case "r-review": showView("review"); return renderReview("all");
    case "r-new": S = null; showView("home"); return showTab("home");
    case "rv-back": showView("results"); return renderResults();
    case "r-missed": return start({ mode: "drill", ids: S.items.filter(x => !isRight(x)).map(x => x.q.id), count: "all", focus: "equal" });
    case "p-reset": if (window._resetArmed) { store = { history: [], qstats: {}, report: store.report }; save(); window._resetArmed = false; toast("History erased."); } else window._resetArmed = true; return renderProgress();
  }
});
document.addEventListener("change", e => {
  if (e.target.id === "report-file") { importReport(e.target.files[0]); e.target.value = ""; return; }
  if (e.target.closest("#home")) updateTimeHint();
  if (e.target.name === "o" && S && !S.done) { const pos = +e.target.closest("label").dataset.pos; const it = S.items[S.cur]; if (!(S.mode === "drill" && it.checked)) { if (it.q.multi) { const oi = it.order[pos], k = it.picked.indexOf(oi); k >= 0 ? it.picked.splice(k, 1) : it.picked.push(oi); } else it.picked = [it.order[pos]]; renderQuiz(); } }
});
document.addEventListener("keydown", e => {
  if (e.target.id === "dropzone" && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); $("#report-file").click(); return; }
  if (!S || S.done || $("#quiz").hidden || !$("#modal").hidden) return;
  const tgt = e.target instanceof Element ? e.target : document.body;
  const onBtn = !!tgt.closest("button"), onInput = tgt.tagName === "INPUT";
  if (/^[1-6]$/.test(e.key)) { choose(+e.key - 1); }
  else if (e.key === "ArrowRight" && !onInput) go(S.cur + 1);
  else if (e.key === "ArrowLeft" && !onInput) go(S.cur - 1);
  else if (e.key.toLowerCase() === "f") { S.items[S.cur].flagged = !S.items[S.cur].flagged; renderQuiz(); }
  else if (e.key === "Enter" && !onBtn) {
    const it = S.items[S.cur];
    if (S.mode === "drill" && !it.checked && it.picked.length === it.q.ans.length) { it.checked = true; renderQuiz(); }
    else go(S.cur + 1);
  }
});

async function init() {
  load();
  try {
    const res = await fetch("questions.json", { cache: "no-cache" });
    QS = await res.json();
  } catch (e) {
    $("#home").innerHTML = `<p class="err">The question bank could not be loaded (${esc(e.message || e)}). Reload the page.</p>`;
    return;
  }
  const h = location.hash.slice(1);
  showTab(h === "notes" ? "notes" : h === "progress" ? "progress" : "home");
}
init();
