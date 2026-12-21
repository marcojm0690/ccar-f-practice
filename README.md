# Claude certification practice

Timed mock exams and drills for four Claude certification exams: **Architect – Foundations (CCAR-F)**, **Architect – Professional (CCAR-P)**, **Developer – Foundations (CCDV-F)** and **Developer – Professional (CCDV-P)**. Pick an exam from the card screen first; each one keeps its own progress. Everything runs in the browser: no server, no account, no build step.

> Unofficial. Not affiliated with or endorsed by Anthropic. All questions (CCAR-F 133, CCAR-P 90, CCDV-F 84, CCDV-P 62) are original, written from the public exam guides. They are not real exam questions. Please do not add real exam content: candidates agree not to disclose it.

## What it does

- **Exam picker**: cards for each exam, with question counts, items, minutes, pass mark and your progress.
- **Mock exam**: random questions and a countdown 15% tighter than the real exam's pace (120 minutes for 60 or 70 items), answers shown at the end.
- **Harder than the real thing**: each exam has a hard tier (`"hard": true`) of long scenarios where two options look defensible and the difference is one constraint in the stem, plus more multiple-response items. Pick "Hard questions only" under *Which questions*.
- **Drill**: instant explanation for every option after each answer, plus a one-line rule to remember.
- **Randomised**: question order and option order change on every run. Some items are multiple-response ("Select TWO"), as on the exam.
- **Starts fresh**: a new visitor sees an unscored objective map. It fills in from practice, and "Focus on my weak spots" follows it.
- **Already failed an attempt?** Drop your score report PDF on the page, or type the percentages in. The CCAR-F parser was built against a real report. For the other exams it matches rows by objective title, so check the "matched N of M" count and fix anything by hand. The map then starts from your report and the weighted sessions aim at your weakest objectives.
- **Study notes** for every exam: the objectives people most often miss, each ending in the trap to avoid. CCAR-F's include config examples (hooks, permissions, `.mcp.json`, an agentic loop in TypeScript). The other exams' notes live in `notes/<exam>.html`.
- **Progress tab** comparing the report with live practice accuracy.

## Privacy

The score report is read **inside your browser** with PDF.js. Nothing is uploaded. Only the percentage per objective, the two headline scores and the exam date are kept, in `localStorage` on your device. Name, candidate ID and photo are never read or stored. "Remove report" returns to a fresh start. The only network requests are Google Fonts and, when you import a PDF, PDF.js from cdnjs.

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
| `report.js` | Score-report parser (pure functions, unit tested) |
| `notes/<exam>.html` | Study notes for CCAR-P, CCDV-F and CCDV-P (CCAR-F's are inline in `index.html`) |
| `questions/<exam>.json` | One question bank per exam, one question per line |
| `test/` | Parser tests and validation of every question bank against the registry (each objective needs at least 2 questions) |

## Question format

```json
{"id":"q001","obj":"O10","dom":3,"scen":"Code Generation with Claude Code","q":"Stem. Use `code` and ```fences```.",
 "opts":["A","B","C","D"],"why":["Correct. why A is right","why B is wrong","why C is wrong","why D is wrong"],
 "ans":[0],"multi":false,"rule":"One-line takeaway."}  // optional: "hard":true
```

`obj` is an objective id from `exams.js`: `O1`–`O29` for CCAR-F (they match the score report), and `domain.number`, such as `3.2`, for the others. Multiple-response items set `ans` to several indexes, `multi` to `true`, and say "TWO" in the stem. `npm test` checks all of this, including that each explanation agrees with the answer key.

## Contributing questions

Write scenario-based items where the tempting answer is probabilistic and the right one is structural, root-cause or proportionate. Explain every option. Keep them original.

## Sources

Objectives, domain weights and exam facts come from the official Anthropic Partner Academy exam guides for each exam. 
