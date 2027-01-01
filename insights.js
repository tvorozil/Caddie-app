/* Caddie Insights engine (browser + node). Line-for-line port of caddie/insights.py; constants come from the data bundle
   (config/insights_benchmarks.json). smoke_test/js_parity.js checks that both engines give the same numbers.
   LEFT-HANDED: lateral_ss > 0 = slice side = LEFT; < 0 = hook side = RIGHT. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(); else root.CaddieInsights = factory();
})(typeof self !== "undefined" ? self : this, function () {
"use strict";
const TAP_KINDS = ["Good","Left","Right","Short","Blow-up"];
const CLUB_ORDER = ["Dr","2W","3W","4W","5W","7W","2H","3H","4H","5H","6H","1i","2i","3i","4i","5i","6i","7i","8i","9i","PW","GW","SW","LW"];
const SIDE_LABEL = {left:"Left (slice side)", right:"Right (hook side)", short:"Short", long:"Long"};
const DIRS = ["left","right","short","long"];
const clubIdx = c => { const i = CLUB_ORDER.indexOf(c); return i < 0 ? 99 : i; };
const rnd = (x, n = 0) => { const m = Math.pow(10, n); return Math.round(x * m) / m; };
const r1 = x => x == null ? null : rnd(x, 1), r2 = x => x == null ? null : rnd(x, 2);
const nz = (v, d = 0) => v == null ? d : v;
const sum = xs => xs.reduce((a, b) => a + b, 0);
const mean = xs => xs.length ? sum(xs) / xs.length : null;
const median = xs => { const s = xs.slice().sort((a, b) => a - b), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
const benchFor = (bm, t) => { const b = bm.targets[String(Math.trunc(t))]; if (!b) throw new Error("target must be 15 or 10"); return b; };

const SG_KEYS = ["driving", "approach", "short_game", "putting"];
const SG_SOURCES = ["arccos", "shotscope", "manual", "proxy"];
function hasDirectSg(r) {
  const sg = r && r.sg;
  if (!sg || typeof sg !== "object") return false;
  return SG_KEYS.every(k => typeof sg[k] === "number" && Number.isFinite(sg[k]));
}
function normalizeRound(r) {
  const holes = Math.trunc(r.holes || 18), direct = hasDirectSg(r);
  const rawSrc = String(r.source || "").trim().toLowerCase();
  const src = SG_SOURCES.includes(rawSrc) ? rawSrc : (direct ? "manual" : "proxy");
  const sgOut = direct ? {driving: +r.sg.driving, approach: +r.sg.approach, short_game: +r.sg.short_game, putting: +r.sg.putting} : null;
  const opt = (k, d = 0) => direct ? (r[k] ?? null) : (r[k] ?? d);
  const fm = r.fir_miss || {}, gm = r.gir_miss || {};
  return {id: r.id ?? null, date: r.date ?? null, course_id: r.course_id ?? null, holes,
    par: Math.trunc(r.par || (holes === 18 ? 72 : holes * 4)), score: r.score ?? null,
    source: src, sg: sgOut,
    fir_hit: opt("fir_hit"), fir_total: opt("fir_total"), penalties: opt("penalties"),
    gir_hit: opt("gir_hit"), gir_total: r.gir_total != null ? r.gir_total : (direct && r.gir_hit == null ? null : holes),
    up_and_down_hit: opt("up_and_down_hit"), up_and_down_total: opt("up_and_down_total"),
    up_and_down_pct: r.up_and_down_pct ?? null,
    putts: opt("putts"), three_putts: opt("three_putts"), blowups: r.blowups ?? null,
    fir_miss: {left: fm.left ?? null, right: fm.right ?? null},
    gir_miss: {left: gm.left ?? null, right: gm.right ?? null, short: gm.short ?? null, long: gm.long ?? null},
    example: !!r.example};
}
function validateRound(r) {
  r = normalizeRound(r); const p = [];
  if (r.score == null || r.score < 40 || r.score > 200) p.push("score must be 40-200");
  if (hasDirectSg(r)) {
    for (const k of SG_KEYS) if (r.sg[k] < -20 || r.sg[k] > 15) p.push(k + " SG must be between -20 and +15");
  }
  if (r.fir_hit != null && r.fir_total != null && r.fir_hit > r.fir_total) p.push("fairways hit can't exceed fairways in play");
  if (r.gir_hit != null && r.gir_total != null && r.gir_hit > r.gir_total) p.push("greens hit can't exceed greens");
  if (r.up_and_down_hit != null && r.up_and_down_total != null && r.up_and_down_hit > r.up_and_down_total) p.push("up-and-downs made can't exceed attempts");
  if (r.up_and_down_total != null && r.gir_hit != null && r.gir_total != null && r.up_and_down_total > r.gir_total - r.gir_hit) p.push("up-and-down attempts can't exceed greens missed");
  if (r.score != null && r.putts != null && r.putts > r.score) p.push("putts can't exceed score");
  if (r.three_putts != null && r.putts != null && (r.three_putts > r.holes || r.three_putts * 3 > r.putts)) p.push("three-putts don't fit the putt total");
  const fm = sum(Object.values(r.fir_miss).filter(Boolean));
  if (fm && r.fir_hit != null && r.fir_total != null && fm > r.fir_total - r.fir_hit) p.push("fairway-miss directions exceed fairways missed");
  const gm = sum(Object.values(r.gir_miss).filter(Boolean));
  if (gm && r.gir_hit != null && r.gir_total != null && gm > r.gir_total - r.gir_hit) p.push("green-miss directions exceed greens missed");
  if (r.blowups != null && r.blowups > r.holes) p.push("blow-ups can't exceed holes");
  return p;
}
function per18(r, k) { return r[k] * 18.0 / r.holes; }

function roundSg(r, bench, vals) {
  if (hasDirectSg(r)) {
    const sg = {driving: +r.sg.driving, approach: +r.sg.approach, short_game: +r.sg.short_game, putting: +r.sg.putting};
    return [sg, sg.driving + sg.approach + sg.short_game + sg.putting];
  }
  const h = r.holes / 18.0, pen = r.penalties != null ? r.penalties : 0, penGap = bench.penalties_per_round * h - pen, sh = vals.tee_penalty_share;
  const firR = (r.fir_hit != null && r.fir_total) ? r.fir_hit / r.fir_total : null;
  const girR = (r.gir_hit != null && r.gir_total) ? r.gir_hit / r.gir_total : null;
  const udR = (r.up_and_down_hit != null && r.up_and_down_total) ? r.up_and_down_hit / r.up_and_down_total : null;
  const girSlope = vals.gir_putt_slope != null ? vals.gir_putt_slope : 0.25;
  const udCreditW = vals.ud_putt_credit != null ? vals.ud_putt_credit : 0.85;
  const tpW = vals.three_putt_sg_weight != null ? vals.three_putt_sg_weight : 0.60;
  const resW = vals.residual_putt_weight != null ? vals.residual_putt_weight : 0.20;
  const girAdj = girR != null ? (r.gir_hit - bench.gir_pct * r.gir_total) * girSlope : 0.0;
  const udCredit = udR != null ? (bench.up_and_down_pct - udR) * r.up_and_down_total * udCreditW : 0.0;
  const expPutts = bench.putts_per_round * h + girAdj + udCredit;
  let puttSg = 0.0;
  if (r.putts != null && r.three_putts != null) {
    puttSg = (bench.three_putts_per_round * h - r.three_putts) * tpW + (expPutts - r.putts) * resW;
  } else if (r.putts != null) {
    puttSg = (expPutts - r.putts) * 0.45;
  }
  const sg = {
    driving: (firR != null ? (firR - bench.fir_pct) * r.fir_total * vals.fir_miss_strokes : 0.0) + penGap * sh * vals.penalty_stroke,
    approach: (girR != null ? (girR - bench.gir_pct) * r.gir_total * vals.gir_miss_strokes : 0.0) + penGap * (1 - sh) * vals.penalty_stroke,
    short_game: udR != null ? (udR - bench.up_and_down_pct) * r.up_and_down_total * vals.up_and_down_fail_strokes : 0.0,
    putting: puttSg
  };
  return [sg, r.score != null ? (r.par + bench.over_par * h) - r.score : null];
}
function strokesGained(rounds, target, bm) {
  const bench = benchFor(bm, target), vals = bm.values, rs = rounds.map(normalizeRound);
  const directN = rs.filter(hasDirectSg).length, proxyN = rs.length - directN;
  const sources = [...new Set(rs.map(r => r.source))].sort();
  const names = [["driving", "Driving"], ["approach", "Approach"], ["short_game", "Short Game"], ["putting", "Putting"]];
  const out = {target: Math.trunc(target), label: bench.label, n_rounds: rs.length, direct_rounds: directN, proxy_rounds: proxyN, sources,
    estimate: rs.length ? proxyN > 0 : true, note: bm.estimate_note, categories: [], total: null, other: null, stats: null};
  if (!rs.length) { out.categories = names.map(([id, name]) => ({id, name, sg: null})); return out; }
  const acc = {driving: [], approach: [], short_game: [], putting: []}, tots = [];
  for (const r of rs) {
    const [sg, tot] = roundSg(r, bench, vals);
    for (const [k] of names) acc[k].push(sg[k]);
    if (tot != null) tots.push(tot);
  }
  out.categories = names.map(([id, name]) => ({id, name, sg: r2(mean(acc[id]))}));
  const s4 = sum(names.map(([k]) => mean(acc[k])));
  if (tots.length === rs.length) { out.total = r2(mean(tots)); out.other = r2(mean(tots) - s4); }
  out.stats = avgStats(rs); out.trend = scoreTrend(rs, bm);
  return out;
}
function avgStats(rs) {
  const n = rs.length, scored = rs.filter(r => r.score != null);
  const firRs = rs.filter(r => r.fir_hit != null && r.fir_total);
  const girRs = rs.filter(r => r.gir_hit != null && r.gir_total);
  const udRs = rs.filter(r => r.up_and_down_hit != null && r.up_and_down_total);
  const firT = sum(firRs.map(r => r.fir_total)), girT = sum(girRs.map(r => r.gir_total)), udT = sum(udRs.map(r => r.up_and_down_total));
  const puttsV = rs.filter(r => r.putts != null).map(r => per18(r, "putts"));
  const tpV = rs.filter(r => r.three_putts != null).map(r => per18(r, "three_putts"));
  const penV = rs.filter(r => r.penalties != null).map(r => per18(r, "penalties"));
  const bl = rs.filter(r => r.blowups != null).map(r => per18(r, "blowups"));
  const udPctDirect = rs.filter(r => r.up_and_down_pct != null).map(r => r.up_and_down_pct / 100.0);
  const udPct = udT ? rnd(sum(udRs.map(r => r.up_and_down_hit)) / udT, 3) : (udPctDirect.length ? rnd(mean(udPctDirect), 3) : null);
  return {n, score: scored.length ? r1(mean(scored.map(r => r.score * 18.0 / r.holes))) : null,
    fir_pct: firT ? rnd(sum(firRs.map(r => r.fir_hit)) / firT, 3) : null,
    gir_pct: girT ? rnd(sum(girRs.map(r => r.gir_hit)) / girT, 3) : null,
    up_and_down_pct: udPct,
    putts: puttsV.length ? r1(mean(puttsV)) : null,
    three_putts: tpV.length ? r1(mean(tpV)) : null,
    penalties: penV.length ? r1(mean(penV)) : null,
    blowups: bl.length ? r1(mean(bl)) : null,
    fir_total_pr: firRs.length ? mean(firRs.map(r => r.fir_total)) : null,
    gir_total_pr: girRs.length ? mean(girRs.map(r => r.gir_total)) : null,
    ud_total_pr: udRs.length ? mean(udRs.map(r => r.up_and_down_total)) : null};
}
function scoreTrend(rs, bm) {
  let sc = rs.filter(r => r.score != null);
  if (sc.length && sc.every(r => r.date)) sc = sc.slice().sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
  const vals = sc.map(r => r.score * 18.0 / r.holes), n = vals.length;
  if (n < 2) return {n, delta: null, direction: "flat"};
  const k = Math.floor(n / 2), delta = mean(vals.slice(0, k)) - mean(vals.slice(k)), m = bm.thresholds.trend_min_strokes;
  return {n, delta: r1(Math.abs(delta)), direction: delta >= m ? "improving" : delta <= -m ? "up" : "flat"};
}
function dispersionEllipse(points, sigma, minCov) {
  sigma = sigma ?? 1.5; minCov = minCov ?? 4;
  const n = points.length; if (n < 2) return null;
  const mx = mean(points.map(p => p[0])), my = mean(points.map(p => p[1]));
  const sxx = sum(points.map(p => (p[0] - mx) ** 2)) / (n - 1), syy = sum(points.map(p => (p[1] - my) ** 2)) / (n - 1), sxy = sum(points.map(p => (p[0] - mx) * (p[1] - my))) / (n - 1);
  let a, b, theta, method;
  if (n >= minCov) {
    const half = Math.sqrt(Math.max(0.0, (sxx - syy) ** 2 / 4 + sxy ** 2));
    a = sigma * Math.sqrt(Math.max((sxx + syy) / 2 + half, 0)); b = sigma * Math.sqrt(Math.max((sxx + syy) / 2 - half, 0));
    theta = 0.5 * Math.atan2(2 * sxy, sxx - syy); method = "covariance";
  } else { a = sigma * Math.sqrt(sxx); b = sigma * Math.sqrt(syy); theta = 0.0; method = "axis"; }
  return {n, cx: r1(mx), cy: r1(my), a: r1(a), b: r1(b), theta: r2(theta), method};
}

function dispersion(shots, bm, clubs) {
  const th = bm.thresholds, by = {}, out = {};
  for (const s of shots) if (s.club && s.carry && s.lateral_ss != null && !s.calibration) (by[s.club] = by[s.club] || []).push([s.lateral_ss, s.carry]);
  for (const c of Object.keys(by).sort((a, b) => (clubIdx(a) - clubIdx(b)) || (a < b ? -1 : a > b ? 1 : 0))) {
    if (clubs && !clubs.includes(c)) continue;
    out[c] = {n: by[c].length, ellipse: dispersionEllipse(by[c], th.ellipse_sigma, th.ellipse_min_points_cov)};
  }
  return out;
}

function teeDirectionCounts(rounds, taps) {
  const rs = rounds.map(normalizeRound);
  return [taps.filter(t => t.tap === "Left").length + sum(rs.map(r => r.fir_miss.left || 0)),
          taps.filter(t => t.tap === "Right").length + sum(rs.map(r => r.fir_miss.right || 0))];
}
function dominantSide(L, R, bm) {
  const th = bm.thresholds, tot = L + R;
  if (tot < th.dominant_side_min_misses) return null;
  if (L / tot >= th.dominant_side_share) return "left";
  if (R / tot >= th.dominant_side_share) return "right";
  return null;
}
const drillsFor = (id, side, bm) => { const m = bm.leak_drills[id]; return (side && m[side] ? m[side] : m.default).slice(); };
function topOpportunities(rounds, taps, target, bm) {
  const bench = benchFor(bm, target), vals = bm.values, th = bm.thresholds, rs = rounds.map(normalizeRound);
  const [L, R] = teeDirectionCounts(rs, taps), side = dominantSide(L, R, bm);
  const out = {target: Math.trunc(target), label: bench.label, n_rounds: rs.length, tee_side: side, tee_counts: {left: L, right: R}, leaks: [], top: [], no_leaks: false};
  if (!rs.length) return out;
  const a = avgStats(rs);
  if (a.blowups == null && taps.length >= th.min_taps_for_blowup_rate) { a.blowups = rnd(taps.filter(t => t.tap === "Blow-up").length / taps.length * 18, 2); out.blowups_from_taps = true; }
  const leaks = [];
  const add = (id, strokes, stat) => leaks.push({id, title: bm.leaks[id].title, strokes: r2(Math.max(0, strokes)), stat, drills: drillsFor(id, (id === "penalties" || id === "fairways") ? side : null, bm)});
  const penPr = a.penalties != null ? a.penalties : 0;
  add("penalties", (penPr - bench.penalties_per_round) * vals.tee_penalty_share * vals.penalty_stroke, {you: penPr, bench: bench.penalties_per_round, unit: "penalties/round"});
  if (a.fir_pct != null) add("fairways", (bench.fir_pct - a.fir_pct) * a.fir_total_pr * vals.fir_miss_strokes, {you: Math.round(a.fir_pct * 100), bench: Math.round(bench.fir_pct * 100), unit: "% fairways"});
  if (a.gir_pct != null) add("greens", (bench.gir_pct - a.gir_pct) * a.gir_total_pr * vals.gir_miss_strokes, {you: Math.round(a.gir_pct * 100), bench: Math.round(bench.gir_pct * 100), unit: "% greens"});
  if (a.up_and_down_pct != null && a.ud_total_pr != null) add("short_game", (bench.up_and_down_pct - a.up_and_down_pct) * a.ud_total_pr * vals.up_and_down_fail_strokes, {you: Math.round(a.up_and_down_pct * 100), bench: Math.round(bench.up_and_down_pct * 100), unit: "% up & down"});
  add("three_putts", (a.three_putts - bench.three_putts_per_round) * vals.three_putt_strokes, {you: a.three_putts, bench: bench.three_putts_per_round, unit: "3-putts/round"});
  if (a.blowups != null) add("blowups", (a.blowups - bench.blowups_per_round) * vals.blowup_extra_strokes * vals.blowup_overlap_discount, {you: a.blowups, bench: bench.blowups_per_round, unit: "blow-ups/round"});
  const order = Object.keys(bm.leaks);
  leaks.sort((x, y) => (y.strokes - x.strokes) || (order.indexOf(x.id) - order.indexOf(y.id)));
  out.leaks = leaks; out.top = leaks.filter(x => x.strokes >= th.min_leak_strokes).slice(0, th.top_n); out.no_leaks = !out.top.length;
  return out;
}
const sideOfLateral = (v, dz = 3) => v == null ? null : v > dz ? "left" : v < -dz ? "right" : "center";
function smartDistances(shots, bufferPct, bm) {
  const sd = bm.smart_distance, dz = bm.thresholds.dead_zone_yd, by = {};
  for (const s of shots) if (s.club && s.carry && s.carry > 0 && !s.calibration) (by[s.club] = by[s.club] || []).push(s);
  const f = 1 + bufferPct / 100.0, rows = [];
  for (const club of Object.keys(by).sort((a, b) => (clubIdx(a) - clubIdx(b)) || (a < b ? -1 : a > b ? 1 : 0))) {
    const ss = by[club].slice().sort((a, b) => a.carry - b.carry), n = ss.length;
    let kept, method;
    if (n >= sd.min_n_for_trim) { const k = Math.floor((sd.trim_pct * n + 99) / 100); kept = ss.slice(k, n - k); method = "trimmed"; } else { kept = ss; method = "median"; }
    const carry = method === "trimmed" ? mean(kept.map(s => s.carry)) : median(kept.map(s => s.carry));
    const tots = kept.filter(s => s.total).map(s => s.total);
    const total = tots.length ? (method === "trimmed" ? mean(tots) : median(tots)) : null;
    const lat = kept.filter(s => s.lateral_ss != null).map(s => s.lateral_ss);
    const left = lat.filter(v => v > dz), right = lat.filter(v => v < -dz).map(v => -v);
    rows.push({club, n, n_used: kept.length, method, carry: r1(carry * f), total: total != null ? r1(total * f) : null,
      carry_raw: r1(carry), total_raw: total != null ? r1(total) : null,
      left_yd: left.length ? r1(mean(left)) : null, right_yd: right.length ? r1(mean(right)) : null,
      left_pct: lat.length ? rnd(left.length / lat.length, 2) : null, right_pct: lat.length ? rnd(right.length / lat.length, 2) : null, low_sample: n < sd.min_n_for_trim});
  }
  return {buffer_pct: bufferPct, clubs: rows};
}
function mevoLean(shots, bm) {
  const dz = bm.thresholds.dead_zone_yd, lean = bm.thresholds.lean_share, by = {}, all = [];
  for (const s of shots) if (s.club && s.lateral_ss != null && !s.calibration) { (by[s.club] = by[s.club] || []).push(s.lateral_ss); all.push(s.lateral_ss); }
  const summ = vs => { const n = vs.length, left = vs.filter(v => v > dz), right = vs.filter(v => v < -dz).map(v => -v), net = (left.length - right.length) / n;
    return {n, left_n: left.length, right_n: right.length, center_n: n - left.length - right.length, left_pct: rnd(left.length / n, 2), right_pct: rnd(right.length / n, 2),
      left_yd: left.length ? r1(mean(left)) : null, right_yd: right.length ? r1(mean(right)) : null, bias: net >= lean ? "left" : net <= -lean ? "right" : "balanced"}; };
  const clubs = Object.keys(by).sort((a, b) => (clubIdx(a) - clubIdx(b)) || (a < b ? -1 : a > b ? 1 : 0)).map(c => Object.assign({club: c}, summ(by[c])));
  return {clubs, overall: all.length ? summ(all) : null};
}
function scopeRows(rs, ts, bm) {
  const v = bm.values, nr = rs.length, rids = Array.from(new Set(ts.map(t => String(t.rid)))), nt = rids.length;
  const counts = {}; TAP_KINDS.forEach(k => counts[k] = 0); ts.forEach(t => { if (t.tap in counts) counts[t.tap]++; });
  const [L, R] = teeDirectionCounts(rs, ts);
  let firMissed = 0, penTee = 0;
  if (nr) { firMissed = mean(rs.map(r => Math.max(0, r.fir_total - r.fir_hit))); penTee = mean(rs.map(r => per18(r, "penalties"))) * v.tee_penalty_share; }
  else if (nt) { firMissed = (counts.Left + counts.Right) / nt; }
  const pool = firMissed * v.fir_miss_strokes + penTee * v.penalty_stroke, shareL = (L + R) ? L / (L + R) : null;
  const tee = {left: shareL != null ? pool * shareL : 0, right: shareL != null ? pool * (1 - shareL) : 0, short: nt ? counts.Short / nt * v.short_tee_miss_strokes : 0, long: 0};
  const gm = {}; DIRS.forEach(d => gm[d] = nr ? sum(rs.map(r => r.gir_miss[d] || 0)) / nr : 0);
  const teeCount = {left: L, right: R, short: counts.Short, long: 0};
  const rows = DIRS.map(d => ({dir: d, label: SIDE_LABEL[d], tee_count: teeCount[d], green_count: sum(rs.map(r => r.gir_miss[d] || 0)), strokes: r2(tee[d] + gm[d] * v.gir_miss_strokes)}));
  let best = rows[0]; for (const x of rows) if (x.strokes > best.strokes) best = x;
  return {rounds: nr, tapped_rounds: nt, taps: counts, tap_total: sum(Object.values(counts)), rows, costliest: best.strokes > 0 ? best.dir : null,
    unattributed_tee_strokes: (shareL == null && pool > 0) ? r2(pool) : 0.0, tee_side: dominantSide(L, R, bm)};
}
function missPatterns(rounds, taps, shots, bm, courses) {
  courses = courses || ["beau_chene_magnolia", "beau_chene_oak"];
  const rs = rounds.map(normalizeRound), scopes = {all: scopeRows(rs, taps, bm)};
  for (const c of courses) scopes[c] = scopeRows(rs.filter(r => r.course_id === c), taps.filter(t => t.course_id === c), bm);
  const mv = mevoLean(shots, bm), teeSide = scopes.all.tee_side, mvSide = mv.overall ? mv.overall.bias : null;
  return {scopes, mevo: mv, range_vs_course_agree: (teeSide && (mvSide === "left" || mvSide === "right")) ? teeSide === mvSide : null};
}

function trajectory(rounds, bm) {
  const rs = rounds.map(normalizeRound).filter(r => r.score != null);
  const t15 = bm.targets["15"], t10 = bm.targets["10"];
  const g9Over = rnd(t10.over_par + (t10.over_par - t15.over_par) / 5.0, 2);
  const m15Score = rnd(72.0 + t15.over_par, 1), g9Score = rnd(72.0 + g9Over, 1);
  const pts = rs.map((r, i) => {
    const sc18 = r1(per18(r, "score")), over = r1(sc18 - 72.0);
    return {idx: i + 1, date: r.date, score: sc18, over_par: over, est_index: r1(Math.max(0.0, over * 0.88))};
  });
  const avgSc = pts.length ? r1(mean(pts.map(p => p.score))) : null;
  const estIdx = avgSc != null ? r1(Math.max(0.0, (avgSc - 72.0) * 0.88)) : null;
  const to15 = avgSc != null ? r1(Math.max(0.0, avgSc - m15Score)) : null;
  const to9 = avgSc != null ? r1(Math.max(0.0, avgSc - g9Score)) : null;
  let trend = null;
  if (pts.length >= 2) {
    const k = Math.max(1, Math.floor(pts.length / 2));
    const early = mean(pts.slice(0, k).map(p => p.score)), late = mean(pts.slice(-k).map(p => p.score));
    const diff = r1(late - early);
    trend = diff <= -0.5 ? "improving" : (diff >= 0.5 ? "rising" : "flat");
  }
  const t9 = {label: "9 handicap", milestone: "Goal"};
  for (const [k, v] of Object.entries(t10)) if (typeof v === "number") t9[k] = rnd(v + (v - t15[k]) / 5.0, 4);
  const gBm = Object.assign({}, bm, {targets: Object.assign({}, bm.targets, {"9": t9})});
  const sg9 = rounds.length ? strokesGained(rounds, 9, gBm) : {categories: []};
  const losses = sg9.categories.map(c => ({id: c.id, name: c.name, sg: c.sg, loss: r2(Math.max(0.0, -(c.sg || 0.0)))}));
  losses.sort((a, b) => (b.loss - a.loss) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const totLoss = sum(losses.map(x => x.loss));
  losses.forEach(x => { x.share_pct = totLoss > 0 ? rnd(100.0 * x.loss / totLoss) : 0; });
  const top2Pct = losses.length >= 2 ? losses[0].share_pct + losses[1].share_pct : (losses.length ? losses[0].share_pct : 0);
  return {
    n_rounds: pts.length, avg_score: avgSc, est_index: estIdx,
    milestone_15_score: m15Score, goal_9_score: g9Score,
    to_15: to15, to_9: to9, trend,
    points: pts.slice(-12), pareto: losses, top2_share_pct: top2Pct
  };
}
function diagnosticFusion(rounds, taps, shots, bm) {
  const mp = missPatterns(rounds, taps, shots, bm);
  const teeSide = mp.scopes.all.tee_side, mvAll = mp.mevo.overall, mvSide = mvAll ? mvAll.bias : null;
  const agree = mp.range_vs_course_agree;
  let status, summary;
  if (agree === true) {
    status = "confirmed";
    const sideTxt = teeSide === "left" ? "left (slice side)" : "right (hook side)";
    summary = "Confirmed mechanical pattern: both radar and course miss " + sideTxt + ". Prioritize face-to-path drills.";
  } else if (agree === false) {
    status = "divergent";
    summary = "Divergent pattern: range dispersion differs from course miss. Prioritize aim, DECADE target, and 20s routine.";
  } else if (teeSide || mvSide) {
    status = "partial";
    if (mvSide === "left" || mvSide === "right") summary = "Radar shows a " + mvSide + " (" + (mvSide === "left" ? "slice" : "hook") + ") lean; log rounds to confirm on-course transfer.";
    else if (teeSide) summary = "Course shows a " + teeSide + " (" + (teeSide === "left" ? "slice" : "hook") + ") miss; import radar CSV to verify face/path.";
    else summary = "Radar dispersion is balanced; log on-course rounds to pinpoint where strokes drop.";
  } else {
    status = "none";
    summary = "Log a round and radar CSV to fuse range dispersion with on-course misses.";
  }
  const bySm = {};
  for (const s of shots) {
    if (s.club && !s.calibration && s.ball_speed && s.club_speed && s.club_speed > 0) {
      (bySm[s.club] = bySm[s.club] || []).push(s.ball_speed / s.club_speed);
    }
  }
  const smash = Object.keys(bySm).sort((a, b) => (clubIdx(a) - clubIdx(b)) || (a < b ? -1 : a > b ? 1 : 0)).map(c => {
    const vs = bySm[c], targetSm = c === "Dr" ? 1.45 : (/[WH]$/.test(c) ? 1.38 : 1.32), avgSm = r2(mean(vs));
    return {club: c, n: vs.length, smash: avgSm, target: targetSm, gap: r2(avgSm - targetSm)};
  });
  return {
    status, agree, course_side: teeSide, radar_side: mvSide, summary, smash,
    speed_note: "Chase center-strike smash first (free yards, zero strain). Any clubhead-speed progression requires physician clearance (PVCs/BP) and coordinates with Steady."
  };
}
function computeAll(rounds, taps, shots, target, bufferPct, bm) {
  return {opportunities: topOpportunities(rounds, taps, target, bm), strokes_gained: strokesGained(rounds, target, bm),
    miss_patterns: missPatterns(rounds, taps, shots, bm), smart_distances: smartDistances(shots, bufferPct, bm),
    trajectory: trajectory(rounds, bm), fusion: diagnosticFusion(rounds, taps, shots, bm)};
}
function normClub(s) {
  const k = String(s || "").toLowerCase().replace(/[\s\-_.]/g, "");
  let m;
  if (/^(dr|driver|1w|d)$/.test(k)) return "Dr";
  if ((m = k.match(/^([2-7])(w|wood)$/))) return m[1] + "W";
  if ((m = k.match(/^([2-6])(h|hy|hybrid|rescue)$/))) return m[1] + "H";
  if ((m = k.match(/^([1-9])(i|iron)?$/))) return m[1] + "i";
  if (/^(pw|pitchingwedge|p)$/.test(k)) return "PW";
  if (/^(gw|aw|gapwedge|approachwedge)$/.test(k)) return "GW";
  if (/^(sw|sandwedge)$/.test(k)) return "SW";
  if (/^(lw|lobwedge)$/.test(k)) return "LW";
  return null;
}
return {TAP_KINDS, CLUB_ORDER, SIDE_LABEL, DIRS, rnd, r1, r2, hasDirectSg, normalizeRound, validateRound, strokesGained, scoreTrend, dispersionEllipse, dispersion, topOpportunities, smartDistances, mevoLean, missPatterns, trajectory, diagnosticFusion, computeAll, sideOfLateral, normClub, avgStats, dominantSide};
});
