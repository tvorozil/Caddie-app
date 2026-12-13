# Caddie v1 web app (PWA, design-phase preview)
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
- Cache: `sw.js` is `caddie-v1-6`; css/js/data are requested as `?v=5`.
- Browser check: `node smoke_test/browser_verify.js` (puppeteer-core in /workspace/golf-trainer/browser-test, system Chrome, 390x844).
