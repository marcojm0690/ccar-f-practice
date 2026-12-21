# CCAR-F practice

Timed mock exams, drills and study notes for the **Claude Certified Architect – Foundations** exam. Everything runs in the browser: no server, no account, no build step.

> Unofficial. Not affiliated with or endorsed by Anthropic. All 77 questions are original, written from the public exam guide. They are not real exam questions. Please do not add real exam content: candidates agree not to disclose it.

## What it does

- **Mock exam**: random questions, a 2-minutes-per-question countdown (the real exam gives 120 minutes for 60 items), answers shown at the end.
- **Drill**: instant explanation for every option after each answer, plus a one-line rule to remember.
- **Randomised**: question order and option order change on every run. Some items are multiple-response ("Select TWO"), as on the exam.
- **Starts fresh**: a new visitor sees an unscored objective map. It fills in from practice, and "Focus on my weak spots" follows it.
- **Already failed an attempt?** Drop your score report PDF on the page, or type the percentages in. The map then starts from your report and the weighted sessions aim at your weakest objectives.
- **Study notes** for the objectives people most often miss, with config examples (hooks, permissions, `.mcp.json`, an agentic loop in TypeScript).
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
| `app.js` | Sessions, timer, scoring, review, progress, report import |
| `report.js` | Score-report parser (pure functions, unit tested) |
| `questions.json` | Question bank, one question per line |
| `test/` | Parser tests and question-bank validation |

## Question format

```json
{"id":"q001","obj":"O10","dom":3,"scen":"Code Generation with Claude Code","q":"Stem. Use `code` and ```fences```.",
 "opts":["A","B","C","D"],"why":["Correct. why A is right","why B is wrong","why C is wrong","why D is wrong"],
 "ans":[0],"multi":false,"rule":"One-line takeaway."}
```

`obj` is one of `O1`–`O29` (the objectives on the score report, listed in `app.js`). Multiple-response items set `ans` to several indexes, `multi` to `true`, and say "TWO" in the stem. `npm test` checks all of this, including that each explanation agrees with the answer key.

## Contributing questions

Write scenario-based items where the tempting answer is probabilistic and the right one is structural, root-cause or proportionate. Explain every option. Keep them original.
