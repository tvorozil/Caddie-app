/* Caddie v5 practice engine (browser + node). Line-for-line port of caddie/practice.py; constants come from the data bundle
   (caddie_data.json -> practice.constants). smoke_test/js_parity.js checks both engines give the same numbers.
   Loop: goal (9 hcp) -> SG gaps by area -> miss categories -> drills -> 4-week plan (warm-up -> drill -> scored challenge)
   -> weekly completion at 70% -> challenge levels L1-L5 -> practice index.  LEFT-HANDED: lateral_ss > 0 = LEFT = slice side. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./insights.js")); else root.CaddiePractice = factory(root.CaddieInsights);
})(typeof self !== "undefined" ? self : this, function (I) {
"use strict";
const AREAS = [["driving","Driving"],["approach","Approach"],["short_game","Short Game"],["putting","Putting"]];
const BENCH_HCP = [25, 15, 9, 0];
const rnd = (x, n) => { const m = Math.pow(10, n || 0); return Math.round(x * m) / m; };
const r1 = x => x == null ? null : rnd(x, 1), r2 = x => x == null ? null : rnd(x, 2);
const pyLess = (a, b) => a < b ? -1 : a > b ? 1 : 0;
function make(P){
  const GOAL = P.goal_hcp, CATS = P.categories, ORDER = P.cat_order, CHS = P.challenges, WARM = P.warmup_min, PASSES = P.level_passes, WEDGES = P.wedges;
  const CH = id => CHS.find(c => c.id === id) || null;
  function goalBm(bm){
    const t15 = bm.targets["15"], t10 = bm.targets["10"], t9 = {label: "9 handicap", milestone: "Goal"};
    for (const k of Object.keys(t10)){ const v = t10[k]; if (typeof v === "number") t9[k] = rnd(v + (v - t15[k]) / 5, 4); }
    const out = Object.assign({}, bm); out.targets = Object.assign({}, bm.targets); out.targets[String(GOAL)] = t9; return out;
  }
  const half = rs => { const n = rs.length, k = Math.max(1, Math.floor(n / 2)); return [rs.slice(0, k), rs.slice(n - k)]; };
  function areaGaps(rounds, bm){
    const g = goalBm(bm), sg = I.strokesGained(rounds, GOAL, g), goalScore = rnd(72 + g.targets[String(GOAL)].over_par, 1);
    const out = {goal_hcp: GOAL, goal_score: goalScore, n_rounds: sg.n_rounds, areas: [], total_gap: null, score: null, to_go: null};
    if (!rounds.length){ out.areas = AREAS.map(([k, n]) => ({id: k, name: n, sg: null, base: null, now: null, pct: 0})); return out; }
    const [early, late] = half(rounds), sa = I.strokesGained(early, GOAL, g), sb = I.strokesGained(late, GOAL, g);
    AREAS.forEach(([k, n], i) => { const v = sg.categories[i].sg, a = sa.categories[i].sg, b = sb.categories[i].sg;
      const pct = (a != null && a < -0.05) ? rnd(Math.min(1, Math.max(0, (b - a) / (0 - a))) * 100) : ((b != null && b >= 0) ? 100 : 0);
      out.areas.push({id: k, name: n, sg: v, base: a, now: b, pct}); });
    out.total_gap = r2(out.areas.reduce((s, a) => s + Math.min(0, a.sg), 0));
    out.score = sg.stats ? sg.stats.score : null;
    out.to_go = out.score != null ? r1(Math.max(0, out.score - goalScore)) : null;
    return out;
  }
  function sideOfClubs(lean, clubs){ let L = 0, R = 0; lean.clubs.forEach(c => { if (clubs.includes(c.club)){ L += c.left_n; R += c.right_n; } });
    if (L + R === 0) return [null, 0]; return [L >= R ? "left" : "right", L + R]; }
  function drillsForCategory(cid, drills, side){
    const c = CATS[cid], ids = new Set(drills.map(d => d.id));
    const lead = (side === "right" && c.lead_right) ? c.lead_right.slice() : c.lead.slice();
    let faults = c.faults.slice(); if (cid === "approach_line") faults = side === "right" ? ["F05","F03"] : ["F04","F03"];
    const out = lead.filter(x => ids.has(x));
    const pool = drills.filter(d => faults.includes(d.fault_id) && !out.includes(d.id))
      .sort((a, b) => (faults.indexOf(a.fault_id) - faults.indexOf(b.fault_id)) || ((b.rank_score || 0) - (a.rank_score || 0)) || pyLess(a.id, b.id));
    for (const d of pool){ if (out.length >= 4) break; out.push(d.id); }
    return out.slice(0, 4);
  }
  function missCategories(rounds, taps, shots, drills, bm){
    const g = goalBm(bm), opp = I.topOpportunities(rounds, taps, GOAL, g), lean = I.mevoLean(shots, bm);
    const leak = {}; opp.leaks.forEach(x => leak[x.id] = x.strokes);
    const L = opp.tee_counts.left, R = opp.tee_counts.right;
    const [drSide, drN] = sideOfClubs(lean, ["Dr","3W","5W"]);
    const [irSide, irN] = sideOfClubs(lean, ["4i","5i","6i","7i","8i","9i","PW","GW","SW","LW","3H","4H","5H"]);
    const lshare = L + R > 0 ? L / (L + R) : drN ? (drSide === "left" ? 1 : 0) : 0.5;
    const gm = {left: 0, right: 0, short: 0, long: 0};
    rounds.forEach(r => { const m = I.normalizeRound(r).gir_miss || {}; for (const k of Object.keys(gm)) gm[k] += (m[k] || 0); });
    const tot = gm.left + gm.right + gm.short + gm.long, strike = tot ? (gm.short + gm.long) / tot : 0.5;
    const appSide = gm.left + gm.right > 0 ? (gm.left >= gm.right ? "left" : "right") : irSide;
    const hasR = rounds.length > 0, lk = k => leak[k] || 0, tee = hasR ? lk("penalties") + lk("fairways") : null;
    const raw = {tee_left: [hasR ? tee * lshare : null, "left"], tee_right: [hasR ? tee * (1 - lshare) : null, "right"],
      approach_strike: [hasR ? lk("greens") * strike : null, null], approach_line: [hasR ? lk("greens") * (1 - strike) : null, appSide],
      short_game: [hasR ? lk("short_game") : null, null], lag_putting: [hasR ? lk("three_putts") : null, null], blowups: [hasR ? lk("blowups") : null, null]};
    const out = [];
    for (const cid of ORDER){
      const c = CATS[cid], [st, side] = raw[cid], ev = [];
      if (hasR) ev.push("rounds");
      if ((cid === "tee_left" || cid === "tee_right") && taps.length) ev.push("taps");
      if ((cid === "tee_left" || cid === "tee_right") && drN) ev.push("mevo");
      if (cid === "approach_line" && irN) ev.push("mevo");
      const mevoOnly = !hasR && ((cid === "tee_left" && drSide === "left") || (cid === "tee_right" && drSide === "right") || (cid === "approach_line" && irN > 0));
      if (!hasR && !mevoOnly) continue;
      out.push({id: cid, area: c.area, title: c.title, sub: c.sub, strokes: st != null ? r2(Math.max(0, st)) : null,
        side: cid === "approach_line" ? side : (cid.startsWith("tee_") ? side : null), evidence: ev,
        drills: drillsForCategory(cid, drills, cid === "approach_line" ? side : null), challenges: c.challenges.slice()});
    }
    const sv = x => x.strokes != null ? x.strokes : -1;
    out.sort((a, b) => (sv(b) - sv(a)) || (ORDER.indexOf(a.id) - ORDER.indexOf(b.id)));
    return {categories: out, tee_counts: {left: L, right: R}, mevo_side: {driver: drSide, irons: irSide}, has_rounds: hasR, n_rounds: rounds.length, n_shots: shots.length};
  }
  const focusOf = mc => mc.categories.filter(c => c.strokes == null || c.strokes >= 0.15).slice(0, 3);
  function buildPlan(mc, drills, sessionsPerWeek, minutes){
    sessionsPerWeek = sessionsPerWeek == null ? 3 : sessionsPerWeek; minutes = minutes == null ? 60 : minutes;
    let top = focusOf(mc), def = false;
    if (!top.length){ def = true; top = P.default_focus.map(cid => ({id: cid, strokes: null, drills: drillsForCategory(cid, drills, null), challenges: CATS[cid].challenges.slice()})); }
    const n = Math.max(1, Math.trunc(sessionsPerWeek)), k = Math.min(n, top.length); top = top.slice(0, k);
    const w = top.map(t => t.strokes != null ? t.strokes : 0);
    let alloc = new Array(k).fill(1); const rest = n - k;
    if (rest > 0){ const tw = w.reduce((a, b) => a + b, 0), shares = w.map(x => tw > 0 ? rest * (x / tw) : rest / k), base = shares.map(s => Math.floor(s + 1e-9));
      const left = rest - base.reduce((a, b) => a + b, 0), order = [...Array(k).keys()].sort((i, j) => (-(shares[i] - base[i]) + (shares[j] - base[j])) || (i - j));
      order.slice(0, left).forEach(i => base[i] += 1); alloc = alloc.map((a, i) => a + base[i]); }
    const seq = [], cnt = alloc.slice();
    while (cnt.reduce((a, b) => a + b, 0)){ for (let i = 0; i < k; i++) if (cnt[i]){ seq.push(i); cnt[i]--; } }
    const m = Math.trunc(minutes), tech = Math.max(10, Math.trunc(rnd((m - WARM) * 0.25 / 5)) * 5), chal = m - WARM - tech, weeks = [];
    for (let wk = 1; wk <= 4; wk++){
      const seen = new Array(k).fill(0), ss = [];
      seq.forEach((i, j) => { const t = top[i], dl = t.drills, cl = t.challenges;
        const drill = dl.length ? dl[(wk - 1 + seen[i]) % dl.length] : null, ch = cl[(wk - 1 + seen[i]) % cl.length]; seen[i]++;
        ss.push({key: "w" + wk + "-s" + (j + 1), week: wk, cat: t.id, minutes: m,
          steps: [{kind: "warmup", min: WARM}, {kind: "technique", min: tech, drill}, {kind: "challenge", min: chal, challenge: ch}]}); });
      weeks.push({week: wk, sessions: ss});
    }
    return {weeks, focus: top.map(t => t.id), alloc, default_focus: def, sessions_per_week: n, minutes: m, tech_min: tech, challenge_min: chal};
  }
  function weekProgress(done, planned, pct){ pct = pct == null ? P.complete_pct : pct;
    const need = planned ? Math.ceil(planned * pct - 1e-9) : 0;
    return {done, planned, need, pct: planned ? rnd(100 * done / planned) : 0, complete: planned > 0 && done >= need}; }
  const clubOk = (ch, club) => ch.club === "wedge" ? WEDGES.includes(club) : club === ch.club;
  function scoreMevo(ch, shots, level){
    const li = Math.max(1, Math.min(5, Math.trunc(level || 1))) - 1;
    let pool = shots.filter(s => s.club && clubOk(ch, s.club) && s.carry && !s.calibration);
    if (ch.rule === "window" || ch.rule === "box") pool = pool.filter(s => s.lateral_ss != null);
    const use = pool.slice(0, ch.balls);
    const out = {id: ch.id, level: li + 1, n: use.length, balls: ch.balls, complete: use.length >= ch.balls, score: 0, max: ch.max, shots: []};
    if (!use.length) return out;
    if (ch.rule === "window"){ const w = ch.window_yd[li];
      use.forEach(s => { const hit = Math.abs(s.lateral_ss) <= w; out.score += hit ? 1 : 0; out.shots.push({carry: s.carry, lat: s.lateral_ss, pts: hit ? 1 : 0}); }); out.window = w; }
    else if (ch.rule === "box"){ const w = ch.window_yd[li], dpt = ch.depth_yd[li], cs = use.map(s => s.carry).sort((a, b) => a - b), n = cs.length;
      const med = n % 2 ? cs[(n - 1) / 2] : (cs[n / 2 - 1] + cs[n / 2]) / 2;
      use.forEach(s => { const hit = Math.abs(s.lateral_ss) <= w && Math.abs(s.carry - med) <= dpt; out.score += hit ? 1 : 0; out.shots.push({carry: s.carry, lat: s.lateral_ss, pts: hit ? 1 : 0}); });
      out.window = w; out.depth = dpt; out.stock = r1(med); }
    else if (ch.rule === "ladder"){ const inn = ch.inner_yd[li], outr = ch.outer_yd[li];
      use.forEach((s, j) => { const tgt = ch.distances[j % ch.distances.length], e = Math.abs(s.carry - tgt), p = e <= inn ? 2 : e <= outr ? 1 : 0;
        out.score += p; out.shots.push({carry: s.carry, lat: s.lateral_ss == null ? null : s.lateral_ss, target: tgt, pts: p}); });
      out.inner = inn; out.outer = outr; }
    return out;
  }
  function levelState(ch, attempts){
    let lv = 1, passes = 0, pb = null, up = false;
    for (const a of attempts){ up = false; const sc = a.score; pb = (pb == null || sc > pb) ? sc : pb;
      if ((a.level == null ? 1 : a.level) === lv && sc >= ch.target[lv - 1]){ passes++; if (passes >= PASSES && lv < 5){ lv++; passes = 0; up = true; } } }
    const last5 = attempts.slice(-5).map(a => a.score);
    return {id: ch.id, level: lv, passes, need: PASSES, target: ch.target[lv - 1], pb, last: attempts.length ? attempts[attempts.length - 1].score : null,
      avg5: last5.length ? r1(last5.reduce((a, b) => a + b, 0) / last5.length) : null, n: attempts.length, leveled_up: up};
  }
  function playsLike(ch, score){
    const b = ch.bench; if (score == null) return null;
    if (score <= b[0]) return BENCH_HCP[0]; if (score >= b[b.length - 1]) return BENCH_HCP[BENCH_HCP.length - 1];
    for (let i = 0; i < b.length - 1; i++) if (b[i] <= score && score <= b[i + 1]){ const f = b[i + 1] !== b[i] ? (score - b[i]) / (b[i + 1] - b[i]) : 0; return r1(BENCH_HCP[i] + (BENCH_HCP[i + 1] - BENCH_HCP[i]) * f); }
    return null;
  }
  function practiceIndex(byId){
    const rows = [];
    CHS.forEach(c => { const at = byId[c.id] || []; if (!at.length) return; const st = levelState(c, at); rows.push({id: c.id, plays_like: playsLike(c, st.avg5), level: st.level, pb: st.pb}); });
    return {index: rows.length ? r1(rows.reduce((a, r) => a + r.plays_like, 0) / rows.length) : null, rows, goal: GOAL};
  }
  function computeAll(rounds, taps, shots, drills, bm, spw, minutes){
    const mc = missCategories(rounds, taps, shots, drills, bm);
    return {gaps: areaGaps(rounds, bm), miss: mc, plan: buildPlan(mc, drills, spw, minutes)};
  }
  return {CH, goalBm, areaGaps, drillsForCategory, missCategories, focusOf, buildPlan, weekProgress, scoreMevo, levelState, playsLike, practiceIndex, computeAll, BENCH_HCP};
}
return {make, AREAS, BENCH_HCP};
});
