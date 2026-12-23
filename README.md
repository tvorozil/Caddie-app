# Caddie web app v9 (Daily Focus)
Three tabs: Today, Round, Progress (Stats, Drills, Plan, Data). Sessions are 15/30/60 min. Seven verified YouTube clips sit inside their drills; other demos are offline SVGs.
Cache: `sw.js` is `caddie-v9-1`; assets requested as `?v=14`. Checks: `node ../smoke_test/js_parity.js`, `node ../smoke_test/browser_verify_v9.js` (serve this folder on 127.0.0.1:8793).
Older notes below describe earlier versions.

# Caddie web app v5 (PWA, design-phase preview)
Static files only. Data bundle: `data/caddie_data.json` (rebuild with `python3 build_data.py`, reads config/drills/courses read-only).
Icons: `python3 make_icons.py` (full-bleed from /workspace/caddie_icon_final_exact_wordmark.png).
Serve: `nohup python3 serve.py 8765 &` (127.0.0.1:8765). Needs a public HTTPS front (tunnel or static host) to open on the iPhone.
In-app palette: warm off-white / white / forest green / sage. Masters green+gold is the home-screen icon only.
All taps/logs live in the browser's localStorage on the device.

## Insights tab (added Dec 2026)
Six tabs: Brief, Drills, Cues, **Insights**, Plan, Scoreboard. Insights = Top Opportunities, Strokes Gained (estimated, 15- or 10-HCP target),
Accuracy & Miss Patterns (left-handed), Smart Club Distances (trimmed mean + On-Course Buffer).
- `insights.js` is the browser engine (a port of `caddie/insights.py`; same numbers, proven by `smoke_test/js_parity.js`).
- Constants live in `config/insights_benchmarks.json` and ship inside `data/caddie_data.json` under `insights` (rebuild: `python3 build_data.py`).
- Example data is always labeled "Example data". Log a round (18Birdies totals) or Mevo shots and the cards switch to *My Logged Data*; hole taps from the Cues tab flow in live. Logs are in localStorage only.
- Cache: `sw.js` is `caddie-v4-1`; css/js/data are requested as `?v=7`.
- Browser check: `node smoke_test/browser_verify.js` (puppeteer-core in /workspace/golf-trainer/browser-test, system Chrome, 390x844).

## v4 UI (Dec 13, 2026)
Arccos "How it works" look: forest hero cards with green eyebrows, big tabular numbers, pill toggles, pill CTAs with a round arrow.
- Morning check-in is Energy + Motivation only (Back check-in removed).
- `demos.js`: animated left-handed SVG demos (13 archetypes, SMIL, offline). Every drill opens "Why this drill" + demo + 3 micro-steps + Log session.
- Browser check: `node smoke_test/browser_verify.js` (v2 Insights regression + `browser_verify_v4.js`), writes `assets/ux_v4_*.png`.

## v5: Break X practice loop (Dec 14, 2026)
Five tabs: **Home** (goal 9, strokes to go, Energy/Motivation check-in, practice priorities, SG gaps vs a 9), **Train** (4-week plan + drill library),
**Round** (on-course cues), **Stats** (Insights), **Lab** (profile, practice index, challenge levels, plan progress, data sources; Roadmap + Scoreboard inside).
- `practice.js` is the browser port of `caddie/practice.py` (goal, area gaps, miss categories, drill matching, 4-week plan, Mevo scoring, L1-L5 levels). Parity: `node smoke_test/js_parity.js`.
- Sessions: warm-up, then technique drill, then scored challenge. A week counts as done at 70% of session steps (default).
- Challenges: Mevo-scored (driver gate, fairway finder, 7-iron box, wedge ladder) from logged Mevo Gen 2 shots, with manual entry as the fallback; manual-only for short game and putting. Targets and benchmarks are Caddie planning assumptions.
- Never invents stats: with no logged data every preview number is labelled "Example data", and an example Mevo session can't be saved.
- No video and no YouTube: drill demos are the animated lefty SVGs in `demos.js`.
- Cache: `sw.js` is `caddie-v5-1`; css/js/data are requested as `?v=9`.
- Browser check: `node smoke_test/browser_verify.js` (Insights regression + `browser_verify_v5.js`), writes `assets/ux_v5_*.png`.
