# Caddie

Caddie is a phone-first golf trainer: a static Progressive Web App for the iPhone Home Screen. It opens full screen, caches itself after the first visit, and keeps rounds, shots, and taps in this browser only.

**https://tvorozil.github.io/Caddie-app/**

## Overview

Six tabs: Brief, Drills, Cues, Insights, Plan, and Scoreboard.

- **Brief** is the daily check-in (sleep, practice, the day's drill).
- **Drills** and **Cues** are the practice and on-course feel prompts.
- **Insights** shows top opportunities, estimated strokes gained (15- or 10-handicap target), accuracy and miss patterns, and smart club distances. Example data stays labeled "Example data" until you log a round or Mevo shots.
- **Plan** and **Scoreboard** track the longer arc.

Everything is static files. The data bundle is `data/caddie_data.json`. Logs live in `localStorage` on the phone and are not uploaded.

## Add to your iPhone Home Screen

1. On your iPhone, open **Safari** and go to [https://tvorozil.github.io/Caddie-app/](https://tvorozil.github.io/Caddie-app/).
2. Tap the **Share** button (the square with an arrow).
3. Scroll the share sheet and tap **Add to Home Screen**.
4. Leave the name as **Caddie** and tap **Add**.
5. Open **Caddie** from the Home Screen icon. It launches standalone, without Safari's address bar.

Use Safari for that first install. After the app has loaded once, its service worker keeps the shell available when the connection is weak. To pick up a new version later, open the site in Safari once, then return to the Home Screen icon.
