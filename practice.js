/* Caddie v10 practice engine — line-for-line JS port of caddie/practice.py.
   Verified by smoke_test/js_parity.js (0 mismatches). Left-handed: +lateral = LEFT (slice side). */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./insights.js"));
  else root.CaddiePractice = factory(root.CaddieInsights);
})(typeof self !== "undefined" ? self : this, function (I) {
"use strict";
const {rnd, r1, r2} = I;
const AREAS = [["driving", "Driving"], ["approach", "Approach"], ["short_game", "Short Game"], ["putting", "Putting"]];
const BENCH_HCP = [25, 15, 9, 0];

function make(C) {
  const GOAL = C.goal_hcp, CATS = C.categories, ORDER = C.cat_order, DEF = C.default_focus;
  const CHS = C.challenges, PASSES = C.level_passes, PASS_PCT = C.pass_pct || 0.65;
  const RETEST_DAYS = C.retest_days || 14, RETEST_SESSIONS = C.retest_sessions || 4;
  const SWAP_FLAT = C.swap_flat_sessions || 4, SWAP_MIN = C.swap_min_move || 0.05;
  const DEMOTE_DAYS = C.demote_days || 60, PLATEAU_DRILLS = C.plateau_drills || 2, PLATEAU_DAYS = C.plateau_days || 28;
  const WEDGES = C.wedges || ["PW", "GW", "SW", "LW"];
  const TEE_CLUBS = C.tee_clubs || ["Dr", "3W", "5W"];
  const IRON_CLUBS = C.iron_clubs || ["3H", "4H", "5H", "4i", "5i", "6i", "7i", "8i", "9i", "PW"];

  const CH = id => CHS.find(c => c.id === id) || null;

  function goalBm(bm) {
    const t15 = bm.targets["15"], t10 = bm.targets["10"], t9 = {label: "9 handicap", milestone: "Goal"};
    for (const [k, v] of Object.entries(t10)) if (typeof v === "number") t9[k] = rnd(v + (v - t15[k]) / 5.0, 4);
    return Object.assign({}, bm, {targets: Object.assign({}, bm.targets, {[String(GOAL)]: t9})});
  }
  function half(rs) { const n = rs.length, k = Math.max(1, Math.floor(n / 2)); return [rs.slice(0, k), rs.slice(n - k)]; }

  function areaGaps(rounds, bm) {
    const g = goalBm(bm), sg = I.strokesGained(rounds, GOAL, g), goalScore = rnd(72 + g.targets[String(GOAL)].over_par, 1);
    const out = {goal_hcp: GOAL, goal_score: goalScore, n_rounds: sg.n_rounds,
      estimate: sg.estimate, direct_rounds: sg.direct_rounds, proxy_rounds: sg.proxy_rounds, sources: sg.sources,
      areas: [], total_gap: null, score: null, to_go: null};
    if (!rounds.length) { out.areas = AREAS.map(([id, name]) => ({id, name, sg: null, base: null, now: null, pct: 0})); return out; }
    const [early, late] = half(rounds), sa = I.strokesGained(early, GOAL, g), sb = I.strokesGained(late, GOAL, g);
    AREAS.forEach(([id, name], i) => {
      const v = sg.categories[i].sg, a = sa.categories[i].sg, b = sb.categories[i].sg;
      const pct = (a != null && a < -0.05) ? rnd(Math.min(1.0, Math.max(0.0, (b - a) / (0.0 - a))) * 100) : (b != null && b >= 0 ? 100 : 0);
      out.areas.push({id, name, sg: v, base: a, now: b, pct});
    });
    out.total_gap = r2(out.areas.reduce((s, a) => s + Math.min(0.0, a.sg), 0));
    out.score = sg.stats ? sg.stats.score : null;
    out.to_go = out.score != null ? r1(Math.max(0.0, out.score - goalScore)) : null;
    return out;
  }

  function confidenceLabel(n) { return n <= 0 ? "None" : n < 3 ? "Low" : n < 5 ? "Medium" : "High"; }

  function rankLeaks(rounds, bm, incumbentArea) {
    const sh = bm.shrinkage || {}, k = sh.k != null ? +sh.k : 5;
    const hMargin = sh.hysteresis_margin != null ? +sh.hysteresis_margin : 0.50;
    const hMin = sh.hysteresis_min_rounds != null ? Math.trunc(sh.hysteresis_min_rounds) : 5;
    const priors = sh.priors_vs_9 || {driving: 2.6, approach: 4.0, short_game: 2.0, putting: 1.4};
    const g = goalBm(bm), sg = I.strokesGained(rounds, GOAL, g), n = sg.n_rounds;
    const w = n > 0 ? n / (n + k) : 0.0;
    const obsMap = {};
    sg.categories.forEach(c => { obsMap[c.id] = c.sg == null ? null : r2(Math.max(0.0, -c.sg)); });
    const areaIds = AREAS.map(a => a[0]);
    const rows = AREAS.map(([aid, name], idx) => {
      const prior = +(priors[aid] != null ? priors[aid] : 2.0), obs = obsMap[aid];
      const blended = obs != null ? r2(w * obs + (1.0 - w) * prior) : r2(prior);
      return {id: aid, name, observed: obs, prior: r2(prior), blended, sg: sg.categories[idx].sg};
    });
    rows.sort((a, b) => (b.blended - a.blended) || (areaIds.indexOf(a.id) - areaIds.indexOf(b.id)));

    let hysteresisHeld = false, flipped = false, challenger = null, challengerMargin = 0.0;
    if (incumbentArea && rows.some(r => r.id === incumbentArea)) {
      const topId = rows[0].id;
      if (topId !== incumbentArea) {
        const incIdx = rows.findIndex(r => r.id === incumbentArea), inc = rows[incIdx];
        const margin = r2(rows[0].blended - inc.blended);
        challenger = topId; challengerMargin = margin;
        if (n < hMin || margin < hMargin) { rows.splice(incIdx, 1); rows.unshift(inc); hysteresisHeld = true; }
        else flipped = true;
      }
    }
    return {
      n_rounds: n, weight: r2(w), confidence: confidenceLabel(n), estimate: sg.estimate, sources: sg.sources,
      incumbent: incumbentArea || null, primary: rows[0].id,
      hysteresis_held: hysteresisHeld, flipped, challenger, challenger_margin: challengerMargin,
      hysteresis_margin: hMargin, hysteresis_min_rounds: hMin, areas: rows
    };
  }

  function sideOfClubs(lean, clubs) {
    let L = 0, R = 0;
    for (const c of lean.clubs) if (clubs.includes(c.club)) { L += c.left_n; R += c.right_n; }
    return L + R === 0 ? [null, 0] : [L >= R ? "left" : "right", L + R];
  }

  function drillsForCategory(cid, drills, side, demoted) {
    const c = CATS[cid], dem = new Set(demoted || []);
    const ids = new Set(drills.filter(d => !dem.has(d.id)).map(d => d.id));
    const lead = (side === "right" && c.lead_right) ? c.lead_right.slice() : c.lead.slice();
    const faults = cid === "approach_line" ? (side === "right" ? ["F05", "F03"] : ["F04", "F03"]) : c.faults.slice();
    let out = lead.filter(x => ids.has(x));
    const pool = drills.filter(d => faults.includes(d.fault_id) && ids.has(d.id) && !out.includes(d.id))
      .sort((a, b) => (faults.indexOf(a.fault_id) - faults.indexOf(b.fault_id)) || ((b.rank_score || 0) - (a.rank_score || 0)) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    for (const d of pool) { if (out.length >= 4) break; out.push(d.id); }
    if (!out.length) { const allIds = new Set(drills.map(d => d.id)); out = lead.filter(x => allIds.has(x)); }
    return out.slice(0, 4);
  }

  function missCategories(rounds, taps, shots, drills, bm, incumbentArea, demoted) {
    const g = goalBm(bm), rk = rankLeaks(rounds, bm, incumbentArea), opp = I.topOpportunities(rounds, taps, GOAL, g), lean = I.mevoLean(shots, bm);
    const L = opp.tee_counts.left, R = opp.tee_counts.right;
    const [drSide, drN] = sideOfClubs(lean, TEE_CLUBS);
    const [irSide, irN] = sideOfClubs(lean, IRON_CLUBS.concat(WEDGES));
    const lshare = (L + R > 0) ? L / (L + R) : (drN ? (drSide === "left" ? 1.0 : 0.0) : 0.65);
    const gm = {left: 0, right: 0, short: 0, long: 0};
    for (const r of rounds) { const m = I.normalizeRound(r).gir_miss || {}; for (const k of Object.keys(gm)) gm[k] += (m[k] || 0); }
    const tot = gm.left + gm.right + gm.short + gm.long, strike = tot ? (gm.short + gm.long) / tot : 0.55;
    const appSide = (gm.left + gm.right > 0) ? (gm.left >= gm.right ? "left" : "right") : (irSide || "left");
    const areaBlended = {}, areaRank = {};
    rk.areas.forEach((a, i) => { areaBlended[a.id] = a.blended; areaRank[a.id] = i; });
    const hasR = rounds.length > 0;
    const raw = {
      tee_left: [areaBlended.driving * lshare, "left"],
      tee_right: [areaBlended.driving * (1.0 - lshare), "right"],
      approach_strike: [areaBlended.approach * strike, null],
      approach_line: [areaBlended.approach * (1.0 - strike), appSide],
      short_game: [areaBlended.short_game, null],
      lag_putting: [areaBlended.putting, null],
      blowups: [areaBlended.driving * 0.45, null]
    };
    const out = [];
    for (const cid of ORDER) {
      const c = CATS[cid], [st, side] = raw[cid], ev = [];
      if (hasR) ev.push("rounds");
      if ((cid === "tee_left" || cid === "tee_right") && taps.length) ev.push("taps");
      if ((cid === "tee_left" || cid === "tee_right") && drN) ev.push("mevo");
      if (cid === "approach_line" && irN) ev.push("mevo");
      const mevoOnly = !hasR && ((cid === "tee_left" && drSide === "left") || (cid === "tee_right" && drSide === "right") || (cid === "approach_line" && irN > 0));
      if (!hasR && !mevoOnly) continue;
      out.push({id: cid, area: c.area, title: c.title, sub: c.sub,
        strokes: hasR ? r2(Math.max(0.0, st)) : null, area_blended: areaBlended[c.area],
        side: cid === "approach_line" ? side : (cid.startsWith("tee_") ? side : null), evidence: ev,
        drills: drillsForCategory(cid, drills, cid === "approach_line" ? side : null, demoted),
        challenges: c.challenges.slice()});
    }
    out.sort((a, b) => {
      if (!hasR) return ORDER.indexOf(a.id) - ORDER.indexOf(b.id);
      const pa = a.area === rk.primary ? 0 : 1, pb = b.area === rk.primary ? 0 : 1;
      if (pa !== pb) return pa - pb;
      if (areaRank[a.area] !== areaRank[b.area]) return areaRank[a.area] - areaRank[b.area];
      const sa = a.strokes != null ? a.strokes : -1, sb = b.strokes != null ? b.strokes : -1;
      if (sb !== sa) return sb - sa;
      return ORDER.indexOf(a.id) - ORDER.indexOf(b.id);
    });
    return {categories: out, ranking: rk, tee_counts: {left: L, right: R}, mevo_side: {driver: drSide, irons: irSide},
      has_rounds: hasR, n_rounds: rounds.length, n_shots: shots.length};
  }

  function focusOf(mc) { return mc.categories.filter(c => c.strokes == null || c.strokes >= 0.15).slice(0, 3); }

  function buildPlan(mc, drills, spw, minutes, demoted) {
    spw = spw == null ? 3 : spw; minutes = minutes == null ? 30 : minutes;
    let top = focusOf(mc), def = false;
    if (!top.length) { def = true; top = DEF.map(cid => ({id: cid, strokes: null, drills: drillsForCategory(cid, drills, null, demoted), challenges: CATS[cid].challenges.slice()})); }
    const n = Math.max(1, Math.trunc(spw)), k = Math.min(n, top.length); top = top.slice(0, k);
    const w = top.map(t => t.strokes != null ? t.strokes : 0.0);
    let alloc = Array(k).fill(1); const rest = n - k;
    if (rest > 0) {
      const tw = w.reduce((a, b) => a + b, 0);
      const shares = w.map(x => tw > 0 ? rest * (x / tw) : rest / k);
      const base = shares.map(s => Math.floor(s + 1e-9)), left = rest - base.reduce((a, b) => a + b, 0);
      const order = Array.from({length: k}, (_, i) => i).sort((a, b) => ((shares[b] - base[b]) - (shares[a] - base[a])) || (a - b));
      for (let t = 0; t < left; t++) base[order[t]]++;
      alloc = alloc.map((a, i) => a + base[i]);
    }
    const seq = [], cnt = alloc.slice();
    while (cnt.reduce((a, b) => a + b, 0)) for (let i = 0; i < k; i++) if (cnt[i]) { seq.push(i); cnt[i]--; }
    const m = Math.trunc(minutes);
    const [warm, tech, chal, sim] = m <= 15 ? [2, 0, 13, 0] : m <= 35 ? [0, 15, m - 15, 0] : [0, 20, 20, m - 40];
    const weeks = [];
    for (let wk = 1; wk <= 4; wk++) {
      const seen = Array(k).fill(0), ss = [];
      seq.forEach((i, j) => {
        const t = top[i], dl = t.drills, cl = t.challenges;
        const drill = dl.length ? dl[0] : null;
        const ch = cl.length ? cl[(wk - 1 + seen[i]) % cl.length] : "CH_RAND_APP";
        seen[i]++;
        const steps = m <= 15
          ? [{kind: "warmup", min: warm}, {kind: "technique", min: 0, drill}, {kind: "challenge", min: chal, challenge: ch}]
          : m <= 35
            ? [{kind: "warmup", min: 3}, {kind: "technique", min: tech - 3, drill}, {kind: "challenge", min: chal, challenge: ch}]
            : [{kind: "technique", min: tech, drill}, {kind: "challenge", min: chal, challenge: ch}, {kind: "sim", min: sim, course: "beau_chene_magnolia"}];
        ss.push({key: "w" + wk + "-s" + (j + 1), week: wk, cat: t.id, minutes: m, steps});
      });
      weeks.push({week: wk, sessions: ss});
    }
    return {weeks, focus: top.map(t => t.id), alloc, default_focus: def, sessions_per_week: n, minutes: m, tech_min: tech, challenge_min: chal, sim_min: sim};
  }

  function weekProgress(done, planned, pct) {
    pct = pct == null ? C.complete_pct : pct;
    const need = planned ? Math.ceil(planned * pct - 1e-9) : 0;
    return {done, planned, need, pct: planned ? rnd(100.0 * done / planned) : 0, complete: planned > 0 && done >= need};
  }

  function clubOk(ch, club) {
    if (ch.club === "wedge") return WEDGES.includes(club);
    if (ch.club === "tee") return TEE_CLUBS.includes(club);
    if (ch.club === "iron") return IRON_CLUBS.includes(club);
    return club === ch.club;
  }

  function randomTestSequence(ch, seed) {
    const clubs = ch.clubs || [ch.club || "7i"], targets = ch.targets || ["left-edge", "center", "right-edge"];
    let x = (seed == null ? 10 : seed) >>> 0;
    const next = () => { x = (Math.imul(1664525, x) + 1013904223) >>> 0; return x / 4294967296; };
    const seq = []; let lastC = "", lastT = "";
    for (let i = 0; i < ch.balls; i++) {
      let opts = [];
      for (const c of clubs) for (const t of targets) {
        if ((clubs.length <= 1 || c !== lastC) && (targets.length <= 1 || t !== lastT)) opts.push([c, t]);
      }
      if (!opts.length) {
        for (const c of clubs) for (const t of targets) if (c !== lastC || t !== lastT) opts.push([c, t]);
      }
      if (!opts.length) opts = [[clubs[0], targets[0]]];
      const pick = opts[Math.floor(next() * opts.length)];
      lastC = pick[0]; lastT = pick[1];
      seq.push({club: lastC, target: lastT});
    }
    return seq;
  }

  function scoreMevo(ch, shots, level) {
    const li = Math.max(1, Math.min(5, Math.trunc(level == null ? 1 : level))) - 1;
    let pool = shots.filter(s => s.club && clubOk(ch, s.club) && s.carry && !s.calibration);
    if (ch.rule === "window" || ch.rule === "box") pool = pool.filter(s => s.lateral_ss != null);
    const use = pool.slice(0, ch.balls);
    const out = {id: ch.id, level: li + 1, n: use.length, balls: ch.balls, complete: use.length >= ch.balls,
      score: 0, max: ch.max, pct: 0.0, proximity_yd: null, dispersion_yd: null, shots: []};
    if (!use.length) return out;
    const lats = use.filter(s => s.lateral_ss != null).map(s => s.lateral_ss);
    if (lats.length) {
      out.proximity_yd = r1(lats.reduce((a, b) => a + Math.abs(b), 0) / lats.length);
      out.dispersion_yd = lats.length >= 2 ? r1(Math.max(...lats) - Math.min(...lats)) : 0.0;
    }
    if (ch.rule === "window") {
      const w = ch.window_yd[li];
      for (const s of use) { const hit = Math.abs(s.lateral_ss) <= w ? 1 : 0; out.score += hit; out.shots.push({club: s.club, carry: s.carry, lat: s.lateral_ss, pts: hit}); }
      out.window = w;
    } else if (ch.rule === "box") {
      const w = ch.window_yd[li], dpt = ch.depth_yd[li], byC = {};
      for (const s of use) (byC[s.club] = byC[s.club] || []).push(s.carry);
      const medC = {};
      for (const [cl, cs] of Object.entries(byC)) { cs.sort((a, b) => a - b); const nc = cs.length; medC[cl] = nc % 2 ? cs[(nc - 1) >> 1] : (cs[nc / 2 - 1] + cs[nc / 2]) / 2.0; }
      for (const s of use) { const hit = (Math.abs(s.lateral_ss) <= w && Math.abs(s.carry - medC[s.club]) <= dpt) ? 1 : 0; out.score += hit; out.shots.push({club: s.club, carry: s.carry, lat: s.lateral_ss, pts: hit}); }
      out.window = w; out.depth = dpt;
      const allC = use.map(s => s.carry).sort((a, b) => a - b), nc = allC.length;
      out.stock = r1(nc % 2 ? allC[(nc - 1) >> 1] : (allC[nc / 2 - 1] + allC[nc / 2]) / 2.0);
    } else if (ch.rule === "ladder") {
      const inn = ch.inner_yd[li], outr = ch.outer_yd[li];
      use.forEach((s, j) => {
        const tgt = ch.distances[j % ch.distances.length], e = Math.abs(s.carry - tgt);
        const p = e <= inn ? 2 : e <= outr ? 1 : 0; out.score += p;
        out.shots.push({club: s.club, carry: s.carry, lat: s.lateral_ss ?? null, target: tgt, pts: p});
      });
      out.inner = inn; out.outer = outr;
    }
    out.pct = out.max ? r2(out.score / out.max) : 0.0;
    return out;
  }

  function levelState(ch, attempts) {
    let lv = 1, passes = 0, pb = null, up = false;
    for (const a of attempts) { up = false; const sc = a.score; pb = (pb == null || sc > pb) ? sc : pb;
      if ((a.level == null ? 1 : a.level) === lv && sc >= ch.target[lv - 1]) { passes++; if (passes >= PASSES && lv < 5) { lv++; passes = 0; up = true; } } }
    const last5 = attempts.slice(-5).map(a => a.score);
    return {id: ch.id, level: lv, passes, need: PASSES, target: ch.target[lv - 1], pb, last: attempts.length ? attempts[attempts.length - 1].score : null,
      avg5: last5.length ? r1(last5.reduce((a, b) => a + b, 0) / last5.length) : null, n: attempts.length, leveled_up: up};
  }

  function daysBetween(d1, d2) {
    if (!d1 || !d2) return 0;
    const a = Date.parse(String(d1).slice(0, 10) + "T00:00:00Z"), b = Date.parse(String(d2).slice(0, 10) + "T00:00:00Z");
    return Math.round((b - a) / 86400000);
  }
  function addDays(d1, days) {
    const dt = new Date(Date.parse(String(d1).slice(0, 10) + "T00:00:00Z") + days * 86400000);
    return dt.toISOString().slice(0, 10);
  }
  function activeDemoted(demList, today) {
    const out = [];
    for (const item of (demList || [])) {
      if (typeof item === "string") out.push(item);
      else if (item && item.drill_id && (!item.until || String(item.until) >= String(today))) out.push(item.drill_id);
    }
    return out;
  }

  function evaluateLoop(loopState, catId, drills, today) {
    const ls = loopState || {}, lock = ls.coach_lock || {};
    const retests = (ls.retests || []).slice(), sessions = (ls.drill_sessions || []).slice(), demRaw = (ls.demoted || []).slice();
    const demIds = activeDemoted(demRaw, today);

    if (lock.active) {
      const nxt = lock.next_lesson_date || null;
      if (!nxt || String(today) < String(nxt)) {
        return {decision: "COACH_LOCK", locked: true, priority_area: lock.priority_area || null,
          priority_text: lock.priority_text || "Instructor priority active", drill_id: lock.drill_id || null,
          next_lesson_date: nxt, retest_due: false, needs_lesson_packet: false,
          reason: "Coach Lock active" + (nxt ? " until " + nxt : "") + ". Noisy rounds will not override your lesson plan."};
      }
    }

    const cat = CATS[catId] || CATS.approach_strike, area = cat.area;
    const avail = drillsForCategory(catId, drills, null, demIds);
    const curDrill = ls.active_drill || (avail.length ? avail[0] : null);
    const areaRetests = retests.filter(r => !r.area || r.area === area);
    const lastRt = areaRetests.length ? areaRetests[areaRetests.length - 1] : null;
    const daysSinceRt = (lastRt && lastRt.date) ? daysBetween(lastRt.date, today) : null;
    const sessSinceRt = sessions.filter(s => !lastRt || !lastRt.date || String(s.date || "") > String(lastRt.date)).length;
    const retestDue = (daysSinceRt != null && daysSinceRt >= RETEST_DAYS) || (sessSinceRt >= RETEST_SESSIONS);

    if (areaRetests.length >= PASSES) {
      const last2 = areaRetests.slice(-PASSES);
      const sameLv = new Set(last2.map(r => r.level == null ? 1 : r.level)).size === 1;
      const bothPass = last2.every(r => (r.pct || 0) >= PASS_PCT || r.passed === true);
      const curLv = last2[last2.length - 1].level == null ? 1 : last2[last2.length - 1].level;
      if (sameLv && bothPass && curLv < 5) {
        return {decision: "ESCALATE", locked: false, cur_level: curLv, next_level: curLv + 1, window_tighten_pct: 15,
          drill_id: curDrill, retest_due: false, needs_lesson_packet: false,
          reason: "Passed 2 straight transfer retests at L" + curLv + " (>=65%). Advancing to L" + (curLv + 1) + " (15% tighter window)."};
      }
    }

    const demArea = demRaw.filter(d => d && typeof d === "object" && d.area === area && (!d.until || String(d.until) >= String(today)));
    const failedRt = areaRetests.filter(r => !((r.pct || 0) >= PASS_PCT || r.passed === true));
    const spanDays = (areaRetests.length >= 2 && areaRetests[0].date) ? daysBetween(areaRetests[0].date, today) : 0;
    const last2Failed = areaRetests.length >= 2 && areaRetests.slice(-2).every(r => failedRt.includes(r));
    if (demArea.length >= PLATEAU_DRILLS || (spanDays >= PLATEAU_DAYS && failedRt.length >= 2 && last2Failed)) {
      return {decision: "PLATEAU_COACH", locked: false, drill_id: curDrill, demoted_count: demArea.length,
        retest_due: retestDue, needs_lesson_packet: true,
        reason: demArea.length + " drills failed or " + spanDays + "d flat on " + area.replace("_", " ") + ". Time for a coach lesson — 1-page packet ready."};
    }

    const dSess = sessions.filter(s => s.drill_id === curDrill && (s.completed == null ? true : !!s.completed));
    if (dSess.length >= SWAP_FLAT) {
      const win = dSess.slice(-SWAP_FLAT), vals = win.filter(s => s.metric != null).map(s => +s.metric);
      if (vals.length >= SWAP_FLAT) {
        const first = vals[0], last = vals[vals.length - 1], dir = win[win.length - 1].metric_dir || "up";
        const denom = Math.max(1.0, Math.abs(first));
        const imp = dir === "down" ? (first - last) / denom : (last - first) / denom;
        if (imp < SWAP_MIN) {
          const nextPool = drillsForCategory(catId, drills, null, demIds.concat(curDrill ? [curDrill] : []));
          const nxtDrill = nextPool.find(x => x !== curDrill) || null;
          return {decision: "SWAP_DRILL", locked: false, demote_drill: curDrill, demote_until: addDays(today, DEMOTE_DAYS),
            next_drill: nxtDrill, improvement_pct: r1(imp * 100), retest_due: retestDue, needs_lesson_packet: false,
            reason: SWAP_FLAT + " sessions on " + curDrill + " with <5% movement (" + r1(imp * 100).toFixed(1) + "%). Swapping to " + (nxtDrill || "next drill") + " (60-day demotion)."};
        }
      }
    }

    if (retestDue) {
      return {decision: "RETEST_DUE", locked: false, drill_id: curDrill, days_since_retest: daysSinceRt,
        sessions_since_retest: sessSinceRt, retest_due: true, needs_lesson_packet: false,
        reason: "Bi-weekly random transfer retest is due. Score 10 alternating shots to check progress."};
    }

    return {decision: "KEEP", locked: false, drill_id: curDrill, days_since_retest: daysSinceRt,
      sessions_since_retest: sessSinceRt, retest_due: false, needs_lesson_packet: false,
      reason: "Stay on the current drill until the next bi-weekly transfer retest."};
  }

  function buildLessonPacket(rounds, shots, loopState, catId, drills, bm, today) {
    const rk = rankLeaks(rounds, bm), lean = I.mevoLean(shots, bm), ls = loopState || {};
    const retests = (ls.retests || []).slice(-6), dem = ls.demoted || [];
    const dmap = {}; drills.forEach(d => { dmap[d.id] = d.drill_name; });
    const prim = rk.areas[0];
    const sgLines = rk.areas.map(a => "- " + a.name + ": SG " + (a.sg != null ? a.sg : "n/a") + " | Blended leak " + a.blended.toFixed(2) + " str/rd");
    const rtLines = retests.length ? retests.map(r => "- " + (r.date || "?") + ": " + (r.challenge_id || "Test") + " L" + (r.level || 1) + " — " + r.score + "/" + r.max + " (" + rnd((r.pct || 0) * 100) + "%)") : ["- No scored retests logged yet."];
    const mevoLines = lean.clubs.length ? lean.clubs.slice(0, 5).map(c => "- " + c.club + " (" + c.n + " shots): bias " + (c.bias || "balanced") + " (L " + c.left_n + (c.left_yd != null ? " avg " + c.left_yd + "yd" : "") + " / R " + c.right_n + (c.right_yd != null ? " avg " + c.right_yd + "yd" : "") + ")") : ["- No Mevo shots logged yet."];
    const demNames = dem.filter(d => d && typeof d === "object").map(d => d.drill_id + " (" + (dmap[d.drill_id] || "") + ")");
    const question = "My #1 leak is " + prim.name + " (" + prim.blended.toFixed(2) + " str/rd, " + rk.confidence + " confidence over " + rk.n_rounds + " rounds). "
      + (demNames.length ? "Drills tried without movement: " + demNames.join(", ") + ". " : "")
      + "What is the single root mechanical priority I should lock in for the next 30 days?";
    const md = [
      "# Caddie Coach Lesson Packet — " + today,
      "Player: Thad (Left-handed, 50, ~23 HCP -> Goal 9 HCP | Slice goes LEFT)",
      "Data: " + rk.n_rounds + " round(s) (" + (rk.sources.join(", ") || "none") + ") · Confidence: " + rk.confidence,
      "", "## 1. Current Strokes Gained vs 9 HCP", ...sgLines,
      "", "## 2. Bi-Weekly Transfer Retest Trend", ...rtLines,
      "", "## 3. Mevo Gen 2 Dispersion (Lefty: + = Left/Slice, - = Right/Hook)", ...mevoLines,
      "", "## 4. Question for Coach", question
    ].join("\n");
    return {date: today, primary_area: prim.id, confidence: rk.confidence, n_rounds: rk.n_rounds, question, markdown: md};
  }

  function decadeRule(hole) {
    const par = Math.trunc(hole.par || 4), hcp = Math.trunc(hole.hcp || hole.hcp_men || 9);
    const yRaw = hole.yards;
    const yd = Math.trunc((yRaw && typeof yRaw === "object" ? yRaw.White : yRaw) || hole.yards_white || 0);
    const yTag = yd ? " (" + yd + " yd)" : "";
    const conf = hole.hazard_confidence || "low";
    const hz = Array.isArray(hole.hazards) ? hole.hazards : [];
    const dl = hole.dogleg || "straight";
    const gn = String(hole.green_notes || "");
    const rng = h => (h && Array.isArray(h.range_yd) && h.range_yd.length === 2) ? " (" + h.range_yd[0] + "–" + h.range_yd[1] + " yd)" : "";

    if (conf !== "low" && (hz.length > 0 || dl !== "straight")) {
      const findH = (t, s, z) => hz.find(x => x.type === t && (!s || x.side === s) && (!z || x.zone === z));
      const waterL = findH("water", "L");
      const waterR = findH("water", "R");
      const waterCarry = hz.find(x => x.type === "water" && x.zone === "carry");
      const waterFront = findH("water", "front");
      const waterCenter = findH("water", "center");
      const bunkerL = findH("bunker", "L", "fairway");
      const bunkerR = findH("bunker", "R", "fairway");
      const bunkerCarry = hz.find(x => x.type === "bunker" && x.zone === "carry");
      const treesL = findH("trees", "L");
      const treesR = findH("trees", "R");
      const gsL = findH("bunker", "L", "greenside");
      const gsR = findH("bunker", "R", "greenside");
      const gsFront = findH("bunker", "front", "greenside");
      const gsBack = findH("bunker", "back", "greenside");

      // Lefty fade curves right-to-left: against a dogleg right, with a dogleg left.
      if (par !== 3 && dl === "R" && (waterR && gn.includes("Forced carry"))) return "Par 4" + yTag + ": dogleg right — water down the right (your hook side) cuts in front of the green. Club down to 3W/hybrid and play the middle, clear of the water, so your fade can't run through the left side; take enough club on your approach to carry the front.";
      if (par !== 3 && dl === "R" && (waterR)) return "Par 4" + yTag + ": dogleg right — water down the right (your hook side), so don't start at the corner. Club down to 3W/hybrid and play the middle, clear of the water, so your fade can't run through the left side. Approach to center green and stay below the hole.";
      if (par !== 3 && dl === "R" && (waterL && bunkerL)) return "Par 4" + yTag + ": dogleg right — water runs the entire left side (your slice side) with bunkers left" + rng(bunkerL) + " and right. Club down to 3W/hybrid, start just right of center and let your fade finish between the bunkers. Approach to center green.";
      if (par !== 3 && dl === "R" && (bunkerL)) return "Par 4" + yTag + ": dogleg right — fairway bunkers left" + rng(bunkerL) + " (your slice side). Aim at the right side and let your fade come back to center, or club down to 3W/hybrid so it can't run through to the left. Approach to center green.";
      if (par !== 3 && dl === "R" && ((yd && yd <= 355))) return "Severe dogleg right" + yTag + ": club down to ~210–220 yd, aim at the right side and let your fade come back to center so it can't run through the left side. Green is ringed by bunkers — play dead center.";
      if (par !== 3 && dl === "R" && (gsFront)) return "Tough Par 4" + yTag + ": dogleg right — aim at the right side and let your fade come back to center, or club down to 3W/hybrid so it can't run through the left side. Take enough club to clear the deep front bunker" + rng(gsFront) + ".";
      if (par !== 3 && dl === "R") return "Par " + par + yTag + ": dogleg right — aim at the right side and let your fade come back to center, or club down to 3W/hybrid so it can't run through the left side. Approach to center green.";
      if (par === 4 && dl === "L" && (waterL && bunkerR)) return "Par 4" + yTag + ": dogleg left — your fade runs with the hole toward the water down the left (your slice side). Start right-center with 3W/hybrid and keep the fade small to finish center, clear of the left water and the right bunker. Approach to the middle of the green.";
      if (par !== 3 && dl === "L" && (waterL && (par === 5))) return "Par 5" + yTag + ": dogleg left — your fade runs with the hole, but water is left off the tee (your slice side). Start right-center or club down to 3W/hybrid, then lay up to a wedge and approach to the middle of the green.";
      if (par !== 3 && dl === "L" && (waterL && treesL)) return "Par 4" + yTag + ": dogleg left — your fade runs with the hole toward the water and big oak on the left (your slice side). Start right-center and keep the fade small, finishing center. Approach to the middle of the deep green, away from both the water and the right bunker.";
      if (par !== 3 && dl === "L" && (bunkerL)) return "Par 4" + yTag + ": dogleg left — fairway bunker left" + rng(bunkerL) + " (your slice side). Start right-center and let a gentle fade run with the hole to center, or club down to 3W/hybrid if your slice is running left. Approach to center green.";
      if (par !== 3 && dl === "L" && (treesL && gn.includes("severe"))) return "Par 4" + yTag + ": dogleg left — start right-center and let a gentle fade run with the hole to center; too far left blocks your approach. Play uphill to the middle of Magnolia's most severe green.";
      if (par !== 3 && dl === "L" && (treesL)) return "Par 4" + yTag + ": dogleg left — start right-center and let your fade run with the hole to center for an open approach. Aim at the middle of the green, between the pine on the left and the bunker on the right.";
      if (par !== 3 && dl === "L" && ((par === 5) && bunkerR)) return "Par 5" + yTag + ": dogleg left — fairway bunkers right" + rng(bunkerR) + " (your hook side). Start center and let your fade run with the hole toward left-center, then lay up short of the greenside bunkers.";
      if (par !== 3 && dl === "L" && ((par === 5) && gn.toLowerCase().includes("two-tier"))) return "Par 5" + yTag + ": dogleg left — start right-center and let your fade run with the hole to center. Play it in three shots and match the pin's tier on the two-tier green.";
      if (par !== 3 && dl === "L") return "Par " + par + yTag + ": dogleg left — start right-center and let your fade run with the hole to center. Approach to the middle of the green.";
      if (par === 3) {
        if (waterCarry) {
          if (gn.includes("deep")) return "Par 3" + yTag + ", full carry over water: trust the pin depth on this deep 3-club green, take enough club to clear front water, and aim center.";
          return "Par 3" + yTag + ", forced carry over water" + rng(waterCarry) + ": take enough club to clear the front, aim dead center" + (gsBack ? " — bunkers guard front and back." : ".");
        }
        if (waterR && gsL) return "Par 3" + yTag + ": water right (your hook side) and a severe bunker left (your slice side). Start middle-right and let your fade curve left toward center, staying below the hole.";
        if (waterR) return "Par 3" + yTag + ": water right (your hook side) — aim left-center so a left fade stays dry." + (gsFront && gsBack ? " Bunkers guard front and back; check the river wind." : gsBack ? " Shallow, windy green with a back bunker — trust your club." : "");
        if (bunkerCarry) return "Par 3" + yTag + ": forced carry over a full front bunker with no bailout. Take one extra club and aim center-right for your left fade.";
        if (gsR && gsL) return "Par 3" + yTag + ": bunkers guard front-right and left" + (gn.includes("spine") ? " with a center spine dividing the green" : " (no water)") + ". Take enough club for the middle and avoid the left bunker.";
      }
      if (par === 5) {
        if (waterL) return "Par 5" + yTag + ": water left off the tee (your slice side). Aim right-center or club down to 3W/hybrid to keep the left miss dry, then lay up to your wedge number.";
        if (waterCarry) return "Par 5" + yTag + ": uphill forced carry over water off the tee" + (treesR ? " with a big oak right (your hook side)" : "") + ". Aim left-center to clear water safely, then lay up short of the green to a full wedge.";
        if (waterCenter) return "Par 5" + yTag + ": water hazard sits in the layup zone" + rng(waterCenter) + ". Aim right-center off the tee, then lay up cleanly short of trouble to your 80–100 yd wedge.";
        if (waterFront) return "Par 5" + yTag + ": water guards the front of a very shallow green. Aim right-center off the tee and lay up short of the lake to a full wedge — zero hero shots.";
        if (bunkerR) return "Par 5" + yTag + ": fairway bunkers right" + rng(bunkerR) + " (your hook side). Aim left-center — your left fade works away from sand — then lay up short of the greenside bunkers.";
        return "Par 5" + yTag + ": fairway narrows into greenside bunkers and a tiered green. Aim right-center off the tee and lay up short of the sand to your favorite wedge.";
      }
      if (par === 4) {
        if (waterL && bunkerL) return "Par 4" + yTag + ": water runs the entire left side (your slice side) with bunkers left" + rng(bunkerL) + ". Club down to 3W/hybrid and favor right-center — keep the left miss dry.";
        if (waterL && bunkerR) return "Par 4" + yTag + ": water all down the left (your slice side) + bunker right" + rng(bunkerR) + ". Club down to 3W/hybrid and aim right-center — never bring the left lake into play.";
        if (waterL && treesL) return "Par 4" + yTag + ": water and a big oak guard the left (your slice side), with a large bunker right. Aim right-center off the tee for an open look into the deep green.";
        if (waterL) return "Par 4" + yTag + ": water down the left (your slice side) and the fairway slopes right-to-left. Club down to 3W/hybrid and start it right-center to stay dry.";
        if (waterR) return "Par 4" + yTag + ": water all down the right (your hook side). Aim left-center — a left fade is safe here — then hit a lofted approach to the right tier of the 2-tier green.";
        if (bunkerL && bunkerR) return "Par 4" + yTag + ": fairway bunkers pinch both sides. Club down to 3W/hybrid down the middle, then dial your yardage for the 2-tier back-to-front green.";
        if (bunkerL && treesR) return "Par 4" + yTag + ": large bunker left (your slice side) and two live oaks right. Club down to 3W/hybrid down right-center, then match the pin level on the sloped green.";
        if (bunkerL) return "Par 4" + yTag + (dl === "L" ? " dogleg left" : dl === "R" ? " dogleg right" : "") + ": fairway bunker left" + rng(bunkerL) + " (your slice side). Aim right-center or club down to 3W/hybrid to stay out of the sand.";
        if (treesL) return "Par 4" + yTag + " dogleg left: trouble left (your slice side) blocks the approach. Aim right-center off the tee for an open look" + (gn.includes("severe") ? " into Magnolia's most severe green." : " and play fat center green.");
        if (bunkerR) return "Par 4" + yTag + ": trouble right" + rng(bunkerR) + " (your hook side) — aim left-center so your left fade works away from it." + (gn.includes("back to front") ? " Play center green and stay below the hole." : " Play your approach to the fat center green.");
        if (gsR && gsBack) return "Short Par 4" + yTag + ": club down to 3W/hybrid to the widest fairway zone; shallow green with bunkers front-right and back — play dead center.";
      }
    }

    if (par === 3) {
      if (yd && yd <= 155) return "Short Par 3" + yTag + ": aim dead center of the green — ignore tucked pins. Favor slight right-center start for your left fade.";
      return "Long Par 3" + yTag + ": take enough club to clear front trouble; aim middle-right so a left miss stays dry and playable.";
    }
    if (par === 5) return "Par 5" + yTag + ": aim right-center off the tee to give your left slice room. Lay up to your favorite wedge (80–100 yd) — zero hero shots.";
    if (yd && yd <= 355) return "Short Par 4" + yTag + ": club down to 3W/hybrid to the widest fairway zone; leave a full wedge and play fat center green.";
    if (hcp <= 6) return "Tough Par 4" + yTag + ", HCP " + hcp + ": aim right-center for your left slice, or club down to 3W/hybrid if trouble pinches left. Punch out cleanly from trees.";
    if (hcp <= 12) return "Par 4" + yTag + ": give your left slice room off the tee; play your approach to the fat center green and read Bermuda grain on the fringe.";
    return "Scoring Par 4" + yTag + ": conservative right-center tee target, middle-of-the-green approach, take an easy 2-putt par.";
  }

  function scoreSim(holes) {
    let totalShots = 0, hits = 0, misses = 0, penalties = 0, parSum = 0, plannedShots = 0, playedPar = 0, scoreSum = 0;
    for (const h of holes) {
      const par = Math.trunc(h.par || 4); parSum += par;
      const sh = h.shots || []; plannedShots += sh.length;
      let hHits = 0, hMiss = 0, hPen = 0;
      for (const s of sh) {
        if (s.result === "hit") { hits++; hHits++; totalShots++; }
        else if (s.result === "miss") { misses++; hMiss++; totalShots++; }
        else if (s.result === "penalty") { penalties++; hPen++; totalShots++; }
      }
      const hLogged = hHits + hMiss + hPen;
      if (h.score != null || hLogged > 0) {
        playedPar += par;
        scoreSum += (h.score != null ? h.score : par + Math.ceil(hMiss * 0.6) + hPen);
      }
    }
    const hitPct = totalShots ? rnd(100.0 * hits / totalShots) : 0;
    const hasPlayed = playedPar > 0;
    return {holes: holes.length, shots: totalShots, planned_shots: plannedShots, hits, misses, penalties, hit_pct: hitPct, par: parSum,
      score: hasPlayed ? scoreSum : null, to_par: hasPlayed ? scoreSum - playedPar : null};
  }

  function readinessPlan(level) {
    const lv = String(level || "normal").toLowerCase();
    const safety = "Any chest discomfort, dizziness, PVC flare, or high BP: stop and check with your doctor. Strength work stays with Steady.";
    if (lv === "fresh") return {level: "fresh", label: "Fresh", recommended_min: 30, mode: "full_transfer",
      cue: "Green light: full blocked + random transfer test, plus 6 crisp center-strike driver swings (physician-cleared speed work only).", safety_note: safety};
    if (lv === "easy") return {level: "easy", label: "Easy / Low-strain", recommended_min: 15, mode: "short_game_only",
      cue: "Low-strain day: 15-min Bermuda putting & lag-pace ladder only. Zero full-speed swings.", safety_note: safety};
    return {level: "normal", label: "Normal", recommended_min: 30, mode: "standard",
      cue: "Standard rhythm: 12-min external-focus drill + 15-min random transfer test.", safety_note: safety};
  }

  function playsLike(ch, score) {
    const b = ch.bench; if (score == null) return null;
    if (score <= b[0]) return BENCH_HCP[0]; if (score >= b[b.length - 1]) return BENCH_HCP[BENCH_HCP.length - 1];
    for (let i = 0; i < b.length - 1; i++) if (b[i] <= score && score <= b[i + 1]) { const f = b[i + 1] !== b[i] ? (score - b[i]) / (b[i + 1] - b[i]) : 0; return r1(BENCH_HCP[i] + (BENCH_HCP[i + 1] - BENCH_HCP[i]) * f); }
    return null;
  }

  function practiceIndex(byId) {
    const rows = [];
    CHS.forEach(c => { const at = byId[c.id] || []; if (!at.length) return; const st = levelState(c, at); rows.push({id: c.id, plays_like: playsLike(c, st.avg5), level: st.level, pb: st.pb}); });
    return {index: rows.length ? r1(rows.reduce((a, r) => a + r.plays_like, 0) / rows.length) : null, rows, goal: GOAL};
  }

  function computeAll(rounds, taps, shots, drills, bm, spw, minutes, incumbentArea, demoted) {
    const mc = missCategories(rounds, taps, shots, drills, bm, incumbentArea, demoted);
    return {gaps: areaGaps(rounds, bm), miss: mc, plan: buildPlan(mc, drills, spw, minutes, demoted)};
  }

  return {CH, goalBm, areaGaps, confidenceLabel, rankLeaks, drillsForCategory, missCategories, focusOf, buildPlan,
    weekProgress, randomTestSequence, scoreMevo, levelState, activeDemoted, evaluateLoop, buildLessonPacket,
    decadeRule, scoreSim, readinessPlan, playsLike, practiceIndex, computeAll, BENCH_HCP};
}
return {make, AREAS, BENCH_HCP};
});
