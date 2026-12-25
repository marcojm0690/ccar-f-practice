# Claude certification practice

Full-length practice exams, timed mocks and drills for four Claude certification exams: **Architect – Foundations (CCAR-F)**, **Architect – Professional (CCAR-P)**, **Developer – Foundations (CCDV-F)** and **Developer – Professional (CCDV-P)**. Pick an exam from the card screen first; each one keeps its own progress. Everything runs in the browser: no server, no account, no build step.

> Unofficial. Not affiliated with or endorsed by Anthropic. All 594 questions (CCAR-F 158, CCAR-P 142, CCDV-F 147, CCDV-P 147) are original, written from the public exam guides. They are not real exam questions. Please do not add real exam content: candidates agree not to disclose it.

## What it does

- **Exam picker**: cards for each exam, with question counts, items, minutes, pass mark and your progress.
- **Full practice exam**: the real exam's length and clock (60 or 70 questions in 120 minutes), with questions per domain set by the official weights. CCAR-F also draws 4 of its 6 scenarios, as the real one does. Questions you have not seen come first, so two exams in a row do not repeat a question.
- **Timed mock**: a session of the length, domain and question type you choose, on a clock 15% tighter than the exam's pace. Answers are shown at the end.
- **Hard tier**: 272 questions marked `"hard": true`, where two options look defensible and one constraint in the stem decides. Pick "Hard questions only" under *Which questions*. How the difficulty compares with the real exam is unknown, because real items are confidential.
- **Full guide coverage**: 242 topics listed from the four official guides, each matched by at least one question, and at least 3 questions per objective. `npm test` checks both.
- **Official samples**: each exam page links to its guide, which ends with sample questions from Anthropic (12 for CCAR-F, 3 for each of the others). They are not copied here.
- **Answer sheet**: next to each question, a bubble sheet shows what you answered, what you flagged and what is left. After the exam it is marked, and each row opens that question's explanation.
- **Drill**: instant explanation for every option after each answer, plus a one-line rule to remember.
- **Randomised**: question order and option order change on every run. Some items are multiple-response ("Select TWO"), as on the exam.
- **Starts fresh**: a new visitor sees an unscored objective map. It fills in from practice, and "Focus on my weak spots" follows it.
- **Already failed an attempt?** Drop your score report PDF on the page, or type the percentages in. The guides say reports give percent correct by domain, so the app reads one figure per domain, and per objective too for CCAR-F. The parser has only been tested on made-up report text, so check the figures and correct them by hand if needed. Weighted sessions then aim at your weakest areas.
- **Study notes** for every exam: the objectives people most often miss, each ending in the trap to avoid. CCAR-F's include config examples (hooks, permissions, `.mcp.json`, an agentic loop in TypeScript). The other exams' notes live in `notes/<exam>.html`.
- **Results** by domain first, then by objective.
- **Progress tab** comparing the report with live practice accuracy.

## Privacy

The score report is read **inside your browser** with PDF.js. Nothing is uploaded. Only the percentages per domain and objective, the two headline scores and the exam date are kept, in `localStorage` on your device. Name, candidate ID and photo are never read or stored. "Remove report" returns to a fresh start. The only network requests are Google Fonts and, when you import a PDF, PDF.js from cdnjs.

## Run it

```sh
npm start            # python3 -m http.server 8080, then open http://localhost:8080
npm test             # node --test (no dependencies)
```

Any static host works. For GitHub Pages: Settings, Pages, deploy from the `main` branch, root folder.

## Layout

| File | Purpose |
| --- | --- |
| `index.html` | Page, styles and study notes |
| `app.js` | Exam routing, sessions, timer, scoring, review, progress, report import |
| `exams.js` | Exam registry: code, domains and weights, objectives, timing, pass mark |
| `mock.js` | Builds the full practice exam: domain quotas, scenario draw, unseen questions first (pure functions, unit tested) |
| `report.js` | Score-report parser (pure functions, unit tested) |
| `notes/<exam>.html` | Study notes for CCAR-P, CCDV-F and CCDV-P (CCAR-F's are inline in `index.html`) |
| `questions/<exam>.json` | One question bank per exam, one question per line |
| `test/` | Checks for every question bank (format, answer keys, option lengths, domain share), guide coverage, the practice exam builder and the report parser |

## Question format

```json
{"id":"q001","obj":"O10","dom":3,"scen":"Code Generation with Claude Code","q":"Stem. Use `code` and ```fences```.",
 "opts":["A","B","C","D"],"why":["Correct. why A is right","why B is wrong","why C is wrong","why D is wrong"],
 "ans":[0],"multi":false,"rule":"One-line takeaway."}  // optional: "hard":true
```

`obj` is an objective id from `exams.js`: `O1`–`O29` for CCAR-F (they match the score report), and `domain.number`, such as `3.2`, for the others. Multiple-response items set `ans` to several indexes, `multi` to `true`, and say "TWO" or "THREE" in the stem. `npm test` checks all of this, including that each explanation agrees with the answer key.

## Contributing questions

Write scenario-based items where the tempting answer is probabilistic and the right one is structural, root-cause or proportionate. Explain every option. Keep them original.

Keep the four options about the same length and equally specific. In an earlier version the correct option was the longest in 94–100% of questions, so you could pass without reading the stem. `npm test` now fails if the correct option is the longest, or the shortest, in more than a third of a bank.

## Sources

Objectives, domain weights and exam facts come from the official Anthropic Partner Academy exam guides for each exam. 
