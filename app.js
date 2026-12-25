/* CCAR-F retake practice. Plain script, no build step. */
"use strict";

// The exam registry lives in exams.js. EX is the exam currently open; OBJ and OBJ_BY follow it.
const EX_ALL = window.CCAR_EXAMS.EXAMS;
let EX = null, OBJ = [], OBJ_BY = {};
const BANKS = {}; // exam id -> question list
const domLabel = d => `${d} · ${EX.domains[d].n}`;
const domIds = () => Object.keys(EX.domains).map(Number);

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
// One localStorage entry. v1 held a single exam (CCAR-F); v2 keeps a record per exam. `store` is the open exam's record.
const KEY = "ccarf.practice.v1";
const blankStore = () => ({ history: [], qstats: {}, report: null });
let root = { v: 2, exam: null, data: {} };
let store = blankStore();
function load() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY));
    if (v && v.v === 2) root = v;
    else if (v && v.history && v.qstats) root = { v: 2, exam: "ccar-f", data: { "ccar-f": Object.assign(blankStore(), v) } };
  } catch (e) { /* no storage */ }
}
function save() { try { if (EX) { root.data[EX.id] = store; root.exam = EX.id; } localStorage.setItem(KEY, JSON.stringify(root)); } catch (e) { /* no storage */ } }

let QS = [];
let S = null; // active session
let tickId = null;

// ---------- home ----------
function practiceAcc(objId) {
  let seen = 0, ok = 0;
  QS.filter(q => q.obj === objId).forEach(q => { const st = store.qstats[q.id]; if (st) { seen += st.seen; ok += st.ok; } });
  return seen ? { seen, pct: Math.round(100 * ok / seen) } : null;
}
// Score for an objective from the report. Reports that only give domains fall back to the score of the objective's domain.
function rep(id) {
  const R = store.report; if (!R) return null;
  if (R.scores && R.scores[id] != null) return R.scores[id];
  const d = OBJ_BY[id] && R.domains ? R.domains[OBJ_BY[id].d] : null;
  return d != null ? d : null;
}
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
      `<div class="fig"><b>${below}<small class="muted"> / ${known.length}</small></b><span>objectives under 70%</span></div>` +
      (zero ? `<div class="fig"><b>${zero}</b><span>at 0%</span></div>` : "") + `</div>` +
      `<p class="lede">${R.date ? "Report dated " + esc(R.date) + ". " : ""}Each objective had only a handful of items on the exam, so treat these as hints. Practice accuracy replaces the report figure once you have three answers on an objective. Weakest first within each domain.</p>`;
  } else {
    $("#gap").innerHTML = `<p class="lede">Nothing is scored yet. This fills in as you practise, and weighted sessions follow it.${EX.hasReport ? " If you have a score report, add it above to start from that." : ""} Weakest first within each domain.</p>`;
  }

  const map = domIds().map(d => {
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
    return `<section class="dom"><h3>${esc(domLabel(d))} <span>${EX.domains[d].w}% of exam</span></h3><ul>${rows}</ul></section>`;
  }).join("");
  $("#objmap").innerHTML = map;
  renderReportBox();

  const plan = window.CCARMock.quotas(EX.domains, EX.fullLen);
  $("#simbox").innerHTML = `<div><h2>Full practice exam</h2>
    <p>${EX.fullLen} questions in ${EX.minutes} minutes, like the real one.${EX.drawScenarios ? ` ${EX.drawScenarios} of the 6 scenarios are drawn at random.` : ""} Questions you have not seen come first.</p>
    <button class="primary" id="start-exam">Start full exam</button></div>
    <ul class="plan" aria-label="Questions per domain, from the official weights">${domIds().map(d => `<li><span>${esc(domLabel(d))}</span><b>${plan[d]}</b><span aria-hidden="true">${"<i></i>".repeat(plan[d])}</span></li>`).join("")}</ul>`;
  const full = $("#opt-count option[value=all]"); if (full) full.textContent = `All (${QS.length})`;
  updateTimeHint();
}

function renderReportBox() {
  const R = store.report;
  $("#factsbox").innerHTML = `<dl class="cells"><div><dt>Questions here</dt><dd>${QS.length}</dd></div>
    <div><dt>On the exam</dt><dd>${EX.items}${EX.scored ? ` <small>${EX.scored} scored</small>` : ""}</dd></div>
    <div><dt>Time</dt><dd>${EX.minutes} <small>minutes</small></dd></div>
    <div><dt>Pass mark</dt><dd>${EX.pass} <small>of 1,000</small></dd></div>
    <div class="wide"><dt>Official samples</dt><dd>The <a href="${EX.guide}">exam guide (PDF)</a> ends with ${EX.guideSamples} questions from Anthropic. Save them for after your first full exam.</dd></div></dl>`;
  $("#tips").innerHTML = `A good loop: ${EX.hasNotes ? `read the <a href="#${EX.id}/notes" data-tab="notes">study note</a> for one weak cluster, then ` : ""}drill one weak objective until you can explain every wrong option, then finish with timed mocks. Options reshuffle each time, so remember the reason, not the position. Multiple-response items say how many to choose, like the real exam.`;
  $("#reportbox").hidden = !EX.hasReport;
  if (!EX.hasReport) { $("#reportbox").innerHTML = ""; return; }
  $("#reportbox").innerHTML = R
    ? `<h2>Score report</h2>
       <p class="muted">${R.manual ? "Entered by hand" : `Read from your PDF, ${R.matched} of ${R.rows} ${R.unit || "objectives"} matched`}${R.date ? ", " + esc(R.date) : ""}. Stored only in this browser.</p>
       <div class="acts"><button class="mini" id="rp-pick">Replace PDF</button><button class="mini" id="rp-edit">Edit scores</button><button class="mini" id="rp-clear">Remove</button></div>`
    : `<h2>Score report <span class="opt-tag">optional</span></h2>
       <p class="muted">Add your score report PDF and the objectives you missed are weighted higher. It is read in your browser and never uploaded. Name, candidate ID and photo are ignored, and only the percentages are kept.</p>
       <div class="drop" id="dropzone" tabindex="0">Drop the PDF here</div>
       <div class="acts"><button class="mini" id="rp-pick">Choose PDF</button><button class="mini" id="rp-edit">Enter scores by hand</button></div>`;
}

// "O13" is shown as "13": the letter O is hard to tell from a zero at small sizes. Screen readers still hear "O13".
const oidTag = id => /^O\d+$/.test(id) ? `<span class="oid"><span class="sr">O</span>${id.slice(1)}</span>` : `<span class="oid"><span class="sr">Objective </span>${id}</span>`;
// Mock exams run 15% faster than the real exam, so the real clock feels roomy.
const PACE = 0.85, paceSecs = () => Math.round(EX.secsPerQ * PACE);
const modeVal = () => ($("input[name=opt-mode]:checked") || {}).value || "mock";
function updateTimeHint() {
  const mode = modeVal(), c = $("#opt-count").value;
  const n = c === "all" ? QS.length : Math.min(+c, QS.length);
  $("#start").textContent = mode === "mock" ? "Start timed mock" : "Start drill";
  $("#timehint").textContent = mode === "mock"
    ? `${n} questions, ${mmss(n * paceSecs())} on the clock (${mmss(paceSecs())} each, 15% tighter than the real exam).`
    : `${n} questions, no time limit. A stopwatch runs in the background.`;
}

// ---------- session ----------
function pick(cfg) {
  let pool = QS.filter(q => (!cfg.dom || q.dom === +cfg.dom) && (!cfg.objs || cfg.objs.includes(q.obj)));
  if (cfg.focus === "hard") {
    const h = pool.filter(q => q.hard);
    if (h.length) pool = h; else toast("No hard questions match that domain, so this mix covers everything.");
  }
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
  // A full practice exam copies the real structure and clock (see mock.js). Everything else goes through pick().
  const sim = cfg.exam ? window.CCARMock.examMock(EX, QS, { seen: id => (store.qstats[id] || {}).seen || 0 }) : null;
  const picked = sim ? sim.questions : pick(cfg);
  if (!picked.length) { toast("No questions match that selection yet."); return; }
  S = {
    cfg, sim, mode: cfg.mode, t0: Date.now(), cur: 0, done: false, over: false, pace: sim ? EX.secsPerQ : paceSecs(),
    limit: sim ? EX.minutes * 60 : cfg.mode === "mock" ? picked.length * paceSecs() : 0, elapsed: 0,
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

const LETTERS = "ABCDE";
// The answer sheet: a row per question, a bubble per option in the order shown. `graded` adds the key and links to the review.
function sheetRows(graded) {
  return S.items.map((x, i) => {
    const show = graded || (S.mode === "drill" && x.checked), ok = isRight(x);
    const chosen = x.order.map((oi, p) => x.picked.includes(oi) ? LETTERS[p] : "").join("");
    const bubbles = x.order.map(oi => {
      const on = x.picked.includes(oi), right = x.q.ans.includes(oi);
      return `<i class="${on ? "on" : ""}${show ? (right ? " ok" : on ? " no" : "") : ""}"></i>`;
    }).join("");
    const label = `Question ${i + 1}, ${chosen ? "answered " + chosen : "not answered"}${show ? (ok ? ", correct" : ", missed") : ""}${x.flagged ? ", flagged" : ""}`;
    return `<button class="nv${x.flagged ? " flag" : ""}${!graded && i === S.cur ? " cur" : ""}" ${graded ? "data-rev" : "data-go"}="${i}" ${!graded && i === S.cur ? 'aria-current="true"' : ""} aria-label="${label}"><b>${i + 1}</b>${bubbles}</button>`;
  }).join("");
}

function renderQuiz(toTop = false) {
  const y = window.scrollY;
  const it = S.items[S.cur], q = it.q, n = S.items.length, drill = S.mode === "drill";
  const locked = drill && it.checked;
  const need = q.ans.length;
  const opts = it.order.map((oi, pos) => {
    const sel = it.picked.includes(oi);
    let cls = "opt" + (q.multi ? " multi" : "") + (sel ? " sel" : "");
    let why = "", mark = LETTERS[pos];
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

  $("#quiz").innerHTML = `
    <div class="qbar">
      <div class="qpos">Question <b>${S.cur + 1}</b> of ${n}</div>
      <div class="qt">This question <b id="qtime">${mmss(it.secs)}</b> / ${mmss(S.pace)}</div>
      <div class="clock ${S.limit && S.limit - S.elapsed < S.limit * 0.15 ? "low" : ""}"><span class="lbl">${S.limit ? "Time left" : "Elapsed"}</span><b id="clock">${S.limit ? mmss(S.limit - S.elapsed) : mmss(S.elapsed)}</b></div>
      <button id="btn-finish">${drill ? "End session" : "Finish exam"}</button>
    </div>
    <div class="qgrid"><article class="qcard">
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
    <aside class="sheet"><h3>Answer sheet</h3><div class="rows">${sheetRows(false)}</div>
      <p class="fine">Select a row to jump to it.<span class="keys"> Keys: A–E choose, Enter next, ← → move, F flag.</span></p></aside></div>`;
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
  store.history.push({ t: Date.now(), mode: S.mode, exam: !!S.sim, n: S.items.length, correct, secs: S.elapsed, per, over: S.over });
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
  // The official guides say score reports give percent correct by domain, so that table comes first.
  const doms = domIds().map(d => { const its = S.items.filter(x => x.q.dom === d); return { d, n: its.length, c: its.filter(isRight).length }; }).filter(x => x.n);
  const domRows = doms.map(x => { const pc = Math.round(100 * x.c / x.n);
    return `<tr><td>${esc(domLabel(x.d))} <span class="muted">(${EX.domains[x.d].w}% of the exam)</span></td><td class="num">${x.c}/${x.n}</td><td><div class="bar sm ${band(pc)}"><i style="width:${Math.max(pc, 2)}%"></i></div></td><td class="num">${pc}%</td></tr>`; }).join("");
  const simNote = S.sim && S.sim.scenarios ? `<p class="fine">Scenarios drawn: ${S.sim.scenarios.map(esc).join(", ")}.${S.sim.toppedUp ? ` ${S.sim.toppedUp} question${S.sim.toppedUp === 1 ? " comes" : "s come"} from other scenarios, to keep the domain weights right.` : ""}</p>` : "";
  $("#results").innerHTML = `<div class="qgrid"><div>
    <div class="score ${verdict[0]}">
      <div class="big"><b>${pct}%</b><span>${r.correct} of ${r.n} correct</span></div>
      <div class="info"><p class="v">${verdict[1]}</p>
      <p class="muted">${S.over ? "Time ran out and the exam was submitted. " : ""}${mmss(S.elapsed)}${S.limit ? " of " + mmss(S.limit) : ""} used, ${mmss(avg)} per question on average (the real exam allows about ${mmss(EX.secsPerQ)}).</p></div>
    </div>
    <div class="acts"><button class="primary" id="r-review">Review every answer</button>
      <button id="r-missed" ${missed ? "" : "disabled"}>Retry the ${missed} I missed</button>
      <button id="r-new">New session</button></div>
    <h3>By domain</h3>${simNote}
    <div class="tablewrap"><table><thead><tr><th>Domain</th><th class="num">Correct</th><th></th><th class="num">%</th></tr></thead><tbody>${domRows}</tbody></table></div>
    <h3>By objective</h3>
    <div class="tablewrap"><table><thead><tr><th>Objective</th><th class="num">Correct</th><th></th><th class="num">%</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p class="fine" style="margin-top:18px">Multi-select items are all-or-nothing here. The official score is scaled from 100 to 1,000 with a pass mark of 720, so percent correct is a guide, not a conversion. A steady 85% or more across several different mocks is a sensible buffer before you rebook.</p></div>
    <aside class="sheet"><h3>Your answer sheet, marked</h3><div class="rows">${sheetRows(true)}</div>
      <p class="fine legend"><span><i class="g"></i>right</span><span><i class="r"></i>wrong</span><span><i></i>correct answer you missed</span></p><p class="fine">Select a row to read its explanation.</p></aside></div>`;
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
    return `<article class="rev" id="rev-${idx - 1}"><div class="eyebrow"><span class="verdict ${ok ? "good" : "bad"}">${ok ? "Correct" : it.picked.length ? "Missed" : "Unanswered"}</span><span>Question ${idx}</span><span class="scen">${esc(q.scen)}</span><span>${q.obj} · ${esc(OBJ_BY[q.obj].t)}</span><span>${mmss(it.secs)}</span>${it.flagged ? `<span class="verdict flag">Flagged</span>` : ""}</div>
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
    return `<tr><td>${oidTag(o.id)}${esc(o.t)}</td>${EX.hasReport ? `<td class="num">${r != null ? r + "%" : "–"}</td>` : ""}<td class="num">${pa ? pa.pct + "%" : "–"}</td><td class="num">${pa ? pa.seen : 0}</td></tr>`;
  }).join("");
  const hist = h.slice().reverse().slice(0, 12).map(x => `<tr><td>${new Date(x.t).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</td><td>${x.exam ? "Full practice exam" : x.mode === "mock" ? "Timed mock" : "Drill"}</td><td class="num">${x.correct}/${x.n}</td><td class="num">${Math.round(100 * x.correct / x.n)}%</td><td class="num">${mmss(x.secs)}</td></tr>`).join("");
  $("#progress").innerHTML = `
    <dl class="cells"><div><dt>Sessions</dt><dd>${h.length}</dd></div><div><dt>Answers given</dt><dd>${answered}</dd></div><div><dt>Overall accuracy</dt><dd>${answered ? Math.round(100 * okc / answered) + "%" : "–"}</dd></div></dl>
    <h3>${EX.hasReport ? "Objectives: score report vs your practice" : "Objectives: your practice"}</h3>
    <p class="fine">History stays in this browser only, so the browser can clear it.</p>
    <div class="tablewrap"><table><thead><tr><th>Objective</th>${EX.hasReport ? `<th class="num">Report</th>` : ""}<th class="num">Practice</th><th class="num">Answers</th></tr></thead><tbody>${rows}</tbody></table></div>
    <h3>Recent sessions</h3>
    ${hist ? `<div class="tablewrap"><table><thead><tr><th>When</th><th>Type</th><th class="num">Score</th><th class="num">%</th><th class="num">Time</th></tr></thead><tbody>${hist}</tbody></table></div>` : `<p class="muted">No sessions yet. Run a drill to start your record.</p>`}
    <div class="acts"><button id="p-reset">${window._resetArmed ? "Click again to erase history" : "Erase history"}</button></div>`;
}

// ---------- views / wiring ----------
const VIEWS = ["exams", "home", "notes", "progress", "quiz", "results", "review"];
function showView(v) {
  VIEWS.forEach(id => { $("#" + id).hidden = id !== v; });
  $("#tabs").hidden = v !== "home";
  $("#masthead").hidden = v === "quiz";
}
function showTab(t) {
  if (t === "notes" && !EX.hasNotes) t = "home";
  $$(".tabbtn").forEach(b => { const on = b.dataset.tab === t; b.setAttribute("aria-selected", on); b.classList.toggle("on", on); });
  $("#notes-tab").hidden = !EX.hasNotes;
  VIEWS.forEach(id => { $("#" + id).hidden = id !== t; });
  $("#tabs").hidden = false; $("#masthead").hidden = false;
  if (t === "progress") renderProgress();
  if (t === "home") renderHome();
  if (t === "notes") loadNotes();
  setHash(EX.id + "/" + (t === "home" ? "practice" : t));
  window.scrollTo({ top: 0 });
}
// CCAR-F's notes are inline in index.html. The other exams load notes/<id>.html on first use.
let NOTES_INLINE = null; const NOTES_CACHE = {};
async function loadNotes() {
  const el = $("#notes"), id = EX.id;
  if (NOTES_INLINE === null) NOTES_INLINE = el.innerHTML;
  if (id === "ccar-f") { el.innerHTML = NOTES_INLINE; return; }
  if (NOTES_CACHE[id]) { el.innerHTML = NOTES_CACHE[id]; return; }
  el.innerHTML = `<p class="muted">Loading notes…</p>`;
  try {
    const r = await fetch(`notes/${id}.html`); if (!r.ok) throw new Error(r.status);
    NOTES_CACHE[id] = await r.text();
    if (EX.id === id) el.innerHTML = NOTES_CACHE[id];
  } catch (e) { if (EX.id === id) el.innerHTML = `<p class="muted">Could not load the study notes (${esc(e.message || e)}).</p>`; }
}
function setHash(h) { try { history.replaceState(null, "", "#" + h); } catch (e) { /* sandboxed frame */ } }

// ---------- exam picker ----------
function examStats(id) {
  const d = root.data[id]; if (!d) return null;
  const seen = Object.values(d.qstats || {}).reduce((a, x) => a + x.seen, 0), ok = Object.values(d.qstats || {}).reduce((a, x) => a + x.ok, 0);
  return { sessions: (d.history || []).length, acc: seen ? Math.round(100 * ok / seen) : null };
}
function renderExams() {
  const card = e => {
    const n = (BANKS[e.id] || []).length, st = examStats(e.id), last = root.exam === e.id;
    return `<button class="xcard${e.level === "Professional" ? " pro" : ""}" data-track="${e.track}" data-exam="${e.id}" ${n ? "" : "disabled"}>
      <span class="xhead"><span class="xcode">${e.code}</span>${last ? `<span class="xlast">Last used</span>` : ""}</span>
      <span class="xname">${esc(e.name)}</span>
      <span class="xblurb">${esc(e.blurb)}</span>
      <span class="xcells"><span><small>Questions</small>${n}</span><span><small>On exam</small>${e.fullLen}</span><span><small>Minutes</small>${e.minutes}</span><span><small>Pass</small>${e.pass}</span></span>
      <span class="xprog">${st && st.sessions ? `${st.sessions} session${st.sessions === 1 ? "" : "s"}${st.acc != null ? `, ${st.acc}% accuracy` : ""}` : "Not started"}</span>
    </button>`;
  };
  $("#exams").innerHTML = `<div class="xgrid">${EX_ALL.map(card).join("")}</div>`;
}
function setMast(title, line, exam) {
  $("#title").textContent = title; $("#examline").textContent = line;
  const f = $("#formno"); f.hidden = !exam; $("#switch").hidden = !exam;
  if (exam) { f.textContent = exam.code; f.classList.toggle("solid", exam.level === "Professional"); document.documentElement.dataset.track = exam.track; }
  else delete document.documentElement.dataset.track;
}
function showExams() {
  S = null; clearInterval(tickId);
  showView("exams"); renderExams(); setHash("exams");
  const total = Object.values(BANKS).reduce((a, b) => a + b.length, 0);
  setMast("Choose an exam", `${total} original questions across four exams. Each exam keeps its own progress, and its domains and weights follow the official guide.`);
  document.title = "Claude certification practice";
  window.scrollTo({ top: 0 });
}
function buildSetup() {
  $("#opt-dom").innerHTML = `<option value="">All domains</option>` + domIds().map(d => `<option value="${d}">${esc(domLabel(d))}</option>`).join("");
  $("#opt-count").innerHTML = [10, 20, 30].map(n => `<option value="${n}" ${n === 20 ? "selected" : ""}>${n}</option>`).join("") +
    `<option value="${EX.fullLen}">${EX.fullLen} (full exam length)</option><option value="all">All</option>`;
  setMast(EX.name, "", EX);
  const nh = QS.filter(q => q.hard).length;
  $("#opt-focus option[value=hard]").hidden = !nh;
  $("#opt-focus option[value=hard]").textContent = `Hard questions only (${nh})`;
  document.title = `${EX.code} practice`;
}
function selectExam(id) {
  EX = window.CCAR_EXAMS.byId(id);
  OBJ = EX.objectives; OBJ_BY = Object.fromEntries(OBJ.map(o => [o.id, o]));
  QS = BANKS[id] || [];
  store = Object.assign(blankStore(), root.data[id] || {});
  S = null; clearInterval(tickId);
  save(); buildSetup();
}
function route() {
  const [a, b] = location.hash.slice(1).split("/");
  const named = EX_ALL.some(e => e.id === a);
  const id = named ? a : (root.exam && EX_ALL.some(e => e.id === root.exam) ? root.exam : null);
  if (a === "exams" || !id) return showExams();
  selectExam(id);
  const tab = named ? b : a;
  showTab(tab === "notes" || tab === "progress" ? tab : "home");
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
    const text = await readPdfText(file), r = window.CCARReport.parseReport(text, OBJ), domains = window.CCARReport.parseDomains(text, EX.domains), nd = Object.keys(domains).length;
    if (nd >= 2 && (!EX.objectiveReport || r.matched < 3)) {
      store.report = { scores: {}, domains, yourScore: r.yourScore, passScore: r.passScore, date: r.date, matched: nd, rows: Object.keys(EX.domains).length, unit: "domains", manual: false };
      save(); renderHome(); return toast(`Read ${nd} of ${Object.keys(EX.domains).length} domain scores. Check them with “Edit scores”.`);
    }
    if (r.matched < 3) { toast("No scores found in that file. Try “Enter scores by hand”."); return; }
    store.report = { scores: r.scores, domains, yourScore: r.yourScore, passScore: r.passScore, date: r.date, matched: r.matched, rows: r.rows, manual: false };
    save(); renderHome(); toast(`Matched ${r.matched} of ${r.rows} objectives from your report.`);
  } catch (e) { toast("Could not read that PDF: " + (e.message || e)); }
}
function editScores() {
  const dv = d => (store.report && store.report.domains && store.report.domains[d]) ?? "";
  const rows = domIds().map(d => `<div class="es dom"><label for="esd-${d}"><b>${esc(domLabel(d))}</b></label><input id="esd-${d}" type="number" min="0" max="100" inputmode="numeric" placeholder="–" value="${dv(d)}"></div>` + OBJ.filter(o => EX.objectiveReport && o.d === d).map(o =>
    `<div class="es"><label for="es-${o.id}">${oidTag(o.id)}${esc(o.t)}</label><input id="es-${o.id}" type="number" min="0" max="100" inputmode="numeric" placeholder="–" value="${((store.report || {}).scores || {})[o.id] ?? ""}"></div>`).join("")).join("");
  $("#modal").innerHTML = `<div class="dlg wide" role="dialog" aria-modal="true" aria-labelledby="es-title"><h3 id="es-title">Percent correct from your report</h3>
    <p class="muted">Copy the numbers from your score report. ${EX.objectiveReport ? "Fill in the domains, the objectives or both. " : ""}Leave blank what is not on it.</p><div class="esbody">${rows}</div>
    <div class="acts"><button class="ghost" id="es-cancel">Cancel</button><span class="sp"></span><button class="primary" id="es-save">Save</button></div></div>`;
  $("#modal").hidden = false; $("#esd-" + domIds()[0]).focus();
}
function saveScores() {
  const scores = {}, domains = {};
  const read = (sel, set) => { const el = $(sel), v = el ? el.value : ""; if (v !== "" && !isNaN(+v)) set(Math.min(100, Math.max(0, Math.round(+v)))); };
  OBJ.forEach(o => read("#es-" + CSS.escape(o.id), v => { scores[o.id] = v; }));
  domIds().forEach(d => read("#esd-" + d, v => { domains[d] = v; }));
  const keep = store.report || {};
  store.report = Object.keys(scores).length || Object.keys(domains).length ? { scores, domains, yourScore: keep.yourScore || null, passScore: keep.passScore || null, date: keep.date || null, manual: true } : null;
  save(); $("#modal").hidden = true; renderHome();
}
document.addEventListener("dragover", e => { if (e.target.closest && e.target.closest("#dropzone")) { e.preventDefault(); e.target.closest("#dropzone").classList.add("over"); } });
document.addEventListener("dragleave", e => { const z = e.target.closest && e.target.closest("#dropzone"); if (z) z.classList.remove("over"); });
document.addEventListener("drop", e => { if (e.target.closest && e.target.closest("#dropzone")) { e.preventDefault(); e.target.closest("#dropzone").classList.remove("over"); importReport(e.dataTransfer.files[0]); } });

document.addEventListener("click", e => {
  const tabLink = e.target.closest("a[data-tab]");
  if (tabLink) { e.preventDefault(); return showTab(tabLink.dataset.tab); }
  if (e.target.closest("#dropzone")) return $("#report-file").click();
  const b = e.target.closest("button, label.opt"); if (!b) return;
  if (b.dataset.exam) { selectExam(b.dataset.exam); return showTab("home"); }
  if (b.dataset.act === "exams") return showExams();
  if (b.dataset.tab) return showTab(b.dataset.tab);
  if (b.dataset.drill) return start({ mode: "drill", objs: [b.dataset.drill], count: "all", focus: "equal" });
  if (b.id === "rp-pick") return $("#report-file").click();
  if (b.id === "rp-edit") return editScores();
  if (b.id === "rp-clear") { store.report = null; save(); renderHome(); return toast("Report removed. Back to a fresh start."); }
  if (b.id === "es-cancel") { $("#modal").hidden = true; return; }
  if (b.id === "es-save") return saveScores();
  if (b.id === "start-exam") return start({ mode: "mock", exam: true });
  if (b.id === "start") return start({ mode: modeVal(), count: $("#opt-count").value, focus: $("#opt-focus").value, dom: $("#opt-dom").value });
  if (!S) { if (b.id === "p-reset") { if (window._resetArmed) { store = { history: [], qstats: {}, report: store.report }; save(); window._resetArmed = false; toast("History erased."); } else window._resetArmed = true; renderProgress(); } return; }
  if (b.dataset.go !== undefined) return go(+b.dataset.go);
  if (b.dataset.rev !== undefined) { showView("review"); renderReview("all"); return $("#rev-" + b.dataset.rev).scrollIntoView(); }
  if (b.dataset.filter) return renderReview(b.dataset.filter);
  switch (b.id) {
    case "btn-next": return go(S.cur + 1);
    case "btn-prev": return go(S.cur - 1);
    case "btn-flag": S.items[S.cur].flagged = !S.items[S.cur].flagged; return renderQuiz();
    case "btn-check": S.items[S.cur].checked = true; return renderQuiz();
    case "btn-finish": case "btn-finish2": return confirmFinish();
    case "r-review": showView("review"); return renderReview("all");
    case "r-new": S = null; return showTab("home");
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
  if (!S || S.done || $("#quiz").hidden || !$("#modal").hidden || e.metaKey || e.ctrlKey || e.altKey) return;
  const tgt = e.target instanceof Element ? e.target : document.body;
  const onBtn = !!tgt.closest("button"), onInput = tgt.tagName === "INPUT";
  if (/^[1-5]$/.test(e.key)) choose(+e.key - 1);
  else if (/^[a-e]$/i.test(e.key)) choose(LETTERS.indexOf(e.key.toUpperCase()));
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
    await Promise.all(EX_ALL.map(async e => {
      try { const res = await fetch(e.bank, { cache: "no-cache" }); BANKS[e.id] = res.ok ? await res.json() : []; } catch (err) { BANKS[e.id] = []; }
    }));
    if (!Object.values(BANKS).some(b => b.length)) throw new Error("no question files found");
  } catch (e) {
    $("#exams").hidden = false; $("#home").hidden = true;
    $("#exams").innerHTML = `<p class="err">The question banks could not be loaded (${esc(e.message || e)}). Reload the page.</p>`;
    return;
  }
  window.addEventListener("hashchange", () => { if (!S || S.done) route(); });
  route();
}
init();
