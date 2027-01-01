/* Caddie v10 — Adaptive Strokes-Gained Engine. Three tabs: Today · Round · Progress. */
(() => {
"use strict";
const KEY = "caddie.v1";
const APP_VERSION = 13;
const DOW = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"], MON = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const TABS = [
  ["today","Today",'<circle cx="12" cy="12" r="4.2"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7"/>'],
  ["round","Round",'<path d="M6 20.5V4"/><path d="M6 4.5h11.5l-2.8 4 2.8 4H6"/>'],
  ["progress","Progress",'<path d="M4 19.5h16"/><path d="M5 15l4.5-4.5 3 3L19 7"/><path d="M14.5 7H19v4.5"/>']
];
const SUBS = [["stats","Stats"],["drills","Drills"],["plan","Plan"],["data","Data"]];
const LENS = [5, 15, 30, 60];
const SLOTS = ["warmup","technique","challenge"];
const CLUB_PICK = ["Dr","3W","5W","3H","4H","5H","4i","5i","6i","7i","8i","9i","PW","GW","SW","LW"];
const AREA_N = {driving:"Driving", approach:"Approach", short_game:"Short game", putting:"Putting"};
const MINUS = "−";

/* ---------- Verified source clips (only on the exact drill each one teaches) ---------- */
const VIDEOS = {
  D08: {id:"wUheFSOBpi8", dur:"8:02", ch:"ChrisRyanGolf", title:"#1 Way To FIX Your Open Club Face FOR GOOD", lh:"Right-handed demo. Mirror it: where he finishes a ball left, yours goes right."},
  D11: {id:"BKrxVvyp0_A", dur:"11:10", ch:"Eric Cogorno Golf", title:"GOLF: How To Cure Your Hook For Good - Drills", lh:"Right-handed demo. Mirror it: your hook finishes right, so build the station on the opposite side."},
  D24: {id:"X792msWIk7k", dur:"3:00", ch:"GOLFTEC", title:"Hip Sway and Shoulder Tilt at Impact Drill", lh:"Right-handed demo. Mirror it: your lead side is your right. The chip drill comes after the data walk-through."},
  D29: {id:"rbID2C3C2zY", dur:"11:29", ch:"Danny Maude", title:"How To Hit the Ball Then The Turf With Your Irons - Magic Drill", lh:"Right-handed demo. Mirror it: your left foot goes behind your right."},
  D30: {id:"VpySB09vqRE", dur:"3:46", ch:"Titleist", title:"Golf Swing Fundamentals: Controlling Low Point and Making Solid Contact | Titleist Tips", lh:"Right-handed demo. Mirror it: the towel sits behind the ball on your left side."},
  CC02: {id:"twK2QZ6l1ns", dur:"0:52", ch:"Chris Como Golf", title:"Learn to shallow the golf club using a towel! #golf", lh:"Right-handed demo. Mirror it: your left arm does the twisting; your right hand anchors."},
  MB03: {id:"fZrjDazXBek", dur:"0:25", ch:"Titleist", title:"Improve your tempo with Mark Blackburn's \"back-hit\" drill", lh:"Tempo only, so it works the same left-handed."}
};

/* One-sentence external-focus feel cues (lefty). */
const CUE = {
  AS01:"Set the station before you swing: feet, ball, target line.",
  AS02:"Start the ball through the gate; your face owns the start line.",
  AS03:"Swing between the two sticks without touching either one.",
  D08:"Send the ball through the right side of the gate by letting the toe release.",
  D11:"Miss the bucket and let the club exit right of the rod.",
  D24:"Brush the grass in front of the ball with your grip leaning toward the target.",
  D29:"Hold your balance and brush the turf past the ball.",
  D30:"Ball first: never touch the towel behind the ball.",
  PT01:"Roll every lag putt to die inside a 3-foot circle around the hole.",
  PT02:"Start the ball cleanly through the gate on your chosen line.",
  WG01:"Call the break out loud before you check it."
};
const WHY1 = {
  AS01:"A repeatable setup removes the easiest blow-up causes before you swing.",
  AS02:"A start-line gate shows instantly whether your face started the ball on line.",
  AS03:"A two-stick rail keeps your path from swinging too far toward the hook side.",
  D08:"An open face at impact is what bends a lefty tee ball left.",
  D11:"A closed face to path turns a lefty tee ball right; the station fixes the path.",
  D24:"Better hip and shoulder positions at impact move your low point forward.",
  D29:"Balance forces the body into line, so the ball comes before the turf.",
  D30:"A towel behind the ball punishes a fat strike immediately.",
  PT01:"Most three-putts start with first-putt pace.",
  PT02:"Short misses start on the wrong line.",
  WG01:"A calibrated eye gives you a read you can trust."
};
const STEPS_LH = {
  AS03:["One stick just outside the ball, pointing at the target","A second stick angled in from the inside, behind the ball","Swing so the clubhead stays between them; stop if the ball starts slicing"],
  D08:["7-iron, 60–70 yd: hit one left, one right, one straight by steering the face","Check: leading edge matches your spine tilt going back; right wrist flat at the top","Driver: choke down with a tee in the grip end and let it swing toward your left thigh"],
  D11:["Check your grip and ball position first","Range bucket between your left foot and the ball; keep the clubhead outside it","Add a rod, then set both in front, left of target, so the club exits right"],
  D24:["Small chips: push hips and grip end toward the target","Keep your shoulders tilted to the left through the follow-through","Once contact is clean, build up to longer swings"],
  D29:["Put your left foot directly behind your right, in line","Hit shots while holding your balance","Throw the clubhead on an arc at the ball instead of steering it"],
  D30:["7-iron ball between sternum and right chest; towel a few inches behind the ball","Centered backswing, small bump to your right side, then turn","Never touch the towel; move it closer as you improve"]
};

let D = null, S = null;
let SP = null;
let preview = false;
let previewLen = null;
const ui = {sheet:null, stack:[], reps:null, q:"", filt:"you", mevoRows:null, mevoFlip:false, mevoNote:"", hole:null, rfTrouble:"", blTee:2, blIron:2, blWedge:2, blPutt:2,
  rfMode:"sg", rfSrc:"arccos", seqSeed:10, simCourse:"beau_chene_magnolia", simHoles:null};
const demo = {cur:null};
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

/* ---------- State ---------- */
const defV5 = () => ({start:null, steps:{}, attempts:{}, src:{}, chalScore:{}});
const defIns = () => ({rounds:[], shots:[], tapArchive:[], buffer:false, lastClub:"7i", disp:["Dr","7i"]});
const defLoop = () => ({incumbent_area:null, active_drill:null, retests:[], drill_sessions:[], demoted:[],
  coach_lock:{active:false, priority_area:"approach", priority_text:"", drill_id:"", next_lesson_date:""}, sims:[]});
const newRound = course => ({course, hole:1, taps:[], scores:{}, penalties:{}, mental:{}, history:[], quiet:false});
const defArccos = () => ({status:"not_connected", connected:false, message:"Arccos not connected", last_synced:null, last_round_date:null, rounds_count:0});
function defState(){
  return {v5:defV5(), ins:defIns(), loop:defLoop(), arccos:defArccos(), date:null, tab:"today", sub:"stats", len:30, readiness:"normal", course:"beau_chene_magnolia",
    drillLogs:[], checks:[], feels:[], round:newRound(null), rounds:0};
}
function hydrate(raw){
  const s = Object.assign(defState(), raw || {});
  s.ins = Object.assign(defIns(), s.ins || {});
  s.v5 = Object.assign(defV5(), s.v5 || {});
  s.loop = Object.assign(defLoop(), s.loop || {});
  s.arccos = Object.assign(defArccos(), s.arccos || {});
  s.loop.coach_lock = Object.assign(defLoop().coach_lock, s.loop.coach_lock || {});
  s.loop.retests = s.loop.retests || []; s.loop.drill_sessions = s.loop.drill_sessions || [];
  s.loop.demoted = s.loop.demoted || []; s.loop.sims = s.loop.sims || [];
  s.round = Object.assign(newRound(s.course), s.round || {});
  s.round.scores = s.round.scores || {}; s.round.penalties = s.round.penalties || {}; s.round.mental = s.round.mental || {};
  if (!["fresh","normal","easy"].includes(s.readiness)) s.readiness = "normal";
  s.round.history = s.round.history || []; s.round.taps = s.round.taps || [];
  if (!LENS.includes(s.len)) s.len = 30;
  const map = {home:"today", brief:"today", cues:"round", train:"progress", drills:"progress", lab:"progress", plan:"progress", board:"progress", insights:"progress"};
  if (map[s.tab]) { s.sub = ({train:"drills", drills:"drills", lab:"plan", plan:"plan", board:"plan"})[s.tab] || "stats"; s.tab = map[s.tab]; }
  if (!TABS.some(t => t[0] === s.tab)) s.tab = "today";
  if (!SUBS.some(t => t[0] === s.sub)) s.sub = "stats";
  return s;
}
function load(){ try { return hydrate(JSON.parse(localStorage.getItem(KEY) || "null")); } catch(_) { return defState(); } }
function save(){ try { localStorage.setItem(KEY, JSON.stringify(S)); } catch(_) {} }
function canWrite(){ if (preview){ toast("Preview is read-only. Tap My data to log."); return false; } return true; }
function latestArccosRound(){
  const rs = (S && S.ins && S.ins.rounds || []).filter(r => r && r.source === "arccos").sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));
  return rs.length ? rs[rs.length - 1] : null;
}
function arccosStatus(){
  if (preview) return {ok:true, text:"Example preview · Arccos sample data"};
  const a = (S && S.arccos) || defArccos();
  const lr = latestArccosRound();
  const dt = (lr && lr.date) || a.last_round_date;
  if (dt) return {ok:true, text:"Arccos: last round synced " + short(dt)};
  if (a.connected && a.last_synced) return {ok:true, text:"Arccos: connected · synced " + short(String(a.last_synced).slice(0, 10))};
  if (a.connected) return {ok:true, text:"Arccos: connected · waiting for first round"};
  return {ok:false, text:"Arccos not connected"};
}
function applyArccosSync(payload, fromUser){
  if (!payload || typeof payload !== "object") return false;
  S.arccos = Object.assign(defArccos(), S.arccos || {}, {
    status: payload.status || (payload.connected ? "synced" : "not_connected"),
    connected: !!payload.connected,
    message: payload.message || "",
    last_synced: payload.last_synced || S.arccos.last_synced || null,
    last_round_date: payload.last_round_date || S.arccos.last_round_date || null,
    rounds_count: payload.rounds_count != null ? payload.rounds_count : (payload.rounds ? payload.rounds.length : 0)
  });
  const incRounds = Array.isArray(payload.rounds) ? payload.rounds : [];
  const incTaps = Array.isArray(payload.taps) ? payload.taps : [];
  const incShots = Array.isArray(payload.shots) ? payload.shots : [];
  if (incRounds.length || incTaps.length || incShots.length){
    const byId = {};
    (S.ins.rounds || []).forEach(r => { if (r && r.id) byId[r.id] = r; });
    const incomingIds = new Set();
    incRounds.forEach(r => { if (r && r.id){ byId[r.id] = r; incomingIds.add(r.id); } });
    S.ins.rounds = Object.values(byId).sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));
    S.ins.taps = (S.ins.taps || []).filter(t => !incomingIds.has(t.round_id)).concat(incTaps);
    S.ins.shots = (S.ins.shots || []).filter(s => !incomingIds.has(s.round_id)).concat(incShots);
    if (D && S.ins.rounds.length){
      const rk = PE().rankLeaks(S.ins.rounds, D.insights.constants, S.loop.incumbent_area);
      if (!S.loop.incumbent_area || rk.flipped) S.loop.incumbent_area = rk.primary;
    }
  }
  save();
  if (fromUser){ toast("Arccos synced (" + incRounds.length + " round" + (incRounds.length === 1 ? "" : "s") + ")"); render(); }
  return true;
}

/* ---------- Dates ---------- */
const pad = n => String(n).padStart(2, "0");
const fd = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const pd = s => { const [y,m,d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const daysBetween = (a, b) => Math.round((pd(b) - pd(a)) / 86400000);
const short = s => { const d = pd(s); return MON[d.getMonth()] + " " + d.getDate(); };
const full = s => { const d = pd(s); return DOW[d.getDay()] + " " + MON[d.getMonth()] + " " + d.getDate(); };

function season(){
  const start = S.v5.start || D.day_one;
  const diff = daysBetween(start, S.date);
  if (diff < 0) return {pre:true, week:0, planWeek:1, label:"Pre-season · Starts " + short(start)};
  const week = Math.floor(diff / 7) + 1;
  return {pre:false, week, planWeek:((week - 1) % 4) + 1, label:"Week " + week + " · Goal 70%"};
}

/* ---------- Engine helpers ---------- */
const CI = window.CaddieInsights, CP = window.CaddiePractice, CD = window.CaddieDemos;
let _pe = null;
const PE = () => _pe || (_pe = CP.make(D.practice.constants));
const PC = () => D.practice.constants;
const CATS = () => PC().categories;
const GOAL = () => PC().goal_hcp;
const drillById = id => D.drills.find(d => d.id === id);
const clean = s => String(s || "").replace(/\s*\([^)]*\)/g, "").replace(/\s+drill\s*$/i, "").trim();
const drillName = id => { const d = drillById(id); return d ? clean(d.drill_name) : id; };
const friendlyCh = name => String(name || "Target check").replace(/Random Approach Transfer 10/gi, "10-Shot Iron Target Check").replace(/Random Tee Transfer 10/gi, "10-Shot Driver Target Check").replace(/Random Transfer Test/gi, "Starting Check").replace(/Day 1 Baseline · Target Challenge/gi, "Day 1 Starting Check");
const friendlyHz = s => String(s || "").replace(/\bFW\b/g, "Fairway").replace(/\bGS\b/g, "Greenside").replace(/\bL\b(?=\s|\(|·|$)/g, "left").replace(/\bR\b(?=\s|\(|·|$)/g, "right");
const friendlyFault = s => String(s || "").replace(/Poor low-point control \(fat \/ thin\)/gi, "Fat or thin iron contact").replace(/Open face at impact \(slice \/ push\)/gi, "Left slice or push").replace(/Flip \/ scoop at impact/gi, "Scooping through impact").replace(/Casting \/ early release/gi, "Early wrist release (loss of power)");
const PLAIN_DRILL = {
  D30: "Cleaner iron strikes (Towel drill)",
  AS02: "Square the clubface (Gate drill)",
  D01: "Keep lag through impact (Trail-arm slide)",
  D08: "Start line control (Gate tee drill)"
};
const plainDrillName = id => { const d = drillById(id); if (!d) return id; return PLAIN_DRILL[id] || clean(d.drill_name); };
const plainDrillWhy = d => { if (!d) return ""; return friendlyFault(d.fault_name || d.what_it_fixes || ""); };
const AREA_PLAIN = {driving:"tee shots", approach:"approach shots", short_game:"chips & pitches", putting:"putting"};
function diagnoseLeak(d, lk){
  const rk = lk && lk.ranking, top = lk && lk.top;
  const area = (top && top.area) || "approach";
  const areaWord = AREA_PLAIN[area] || "approach shots";
  const raw = (rk && rk.n_rounds) ? areaRaw(lk, area) : null;
  // Gather Arccos miss directions & Mevo contact data
  const gm = {short:0, long:0, left:0, right:0};
  (d.rounds || []).forEach(r => {
    const m = r.gir_miss || {};
    ["short","long","left","right"].forEach(k => { if (typeof m[k] === "number") gm[k] += m[k]; });
  });
  const gmTot = gm.short + gm.long + gm.left + gm.right;
  const mevoShots = (d.shots || []).filter(s => (s.source || "mevo") !== "arccos");
  const smash7 = mevoShots.filter(s => s.club === "7i" && s.ball_speed && s.club_speed).map(s => s.ball_speed / s.club_speed);
  const avgSmash7 = smash7.length ? smash7.reduce((a, b) => a + b, 0) / smash7.length : null;
  const leftShots = (d.shots || []).filter(s => typeof s.lateral_ss === "number" && s.lateral_ss > 5).length;
  const totLat = (d.shots || []).filter(s => typeof s.lateral_ss === "number").length;
  const leftPct = totLat >= 5 ? Math.round(100 * leftShots / totLat) : null;

  if (!rk || !rk.n_rounds){
    return {status:"baseline", drillId:"D30", label:"Day 1 Starting Check",
      line:"No rounds logged yet — this 15-minute check tests tee shots, irons, wedges, and lag putting to set your starting focus."};
  }
  const lossStr = raw != null && raw < 0 ? Math.abs(raw).toFixed(1) + " shots/rd on " + areaWord : areaWord;
  if (avgSmash7 != null && avgSmash7 < 1.28){
    return {status:"confirmed", drillId:"D30", label:"Cleaner iron strikes (Towel drill)",
      line:"Approach cost " + lossStr + ", and Mevo 7-iron smash (" + avgSmash7.toFixed(2) + " vs 1.32 target) confirms a strike issue → Towel drill."};
  }
  if (gmTot >= 4 && gm.short / gmTot >= 0.45){
    const pct = Math.round(100 * gm.short / gmTot);
    return {status:"confirmed", drillId:"D08", label:"Club-up & carry control",
      line:"Approach cost " + lossStr + ", and " + pct + "% of Arccos approach misses finish short → club-up & carry control drill."};
  }
  if ((gmTot >= 4 && gm.left / gmTot >= 0.45) || (leftPct != null && leftPct >= 55)){
    const pct = gmTot >= 4 ? Math.round(100 * gm.left / gmTot) : leftPct;
    return {status:"confirmed", drillId:"AS02", label:"Square the clubface (Gate drill)",
      line:"Approach cost " + lossStr + ", and " + pct + "% of misses curve left (slice side) → face-control Gate drill."};
  }
  const diagWhy = mevoShots.length
    ? "Approaches cost " + lossStr.replace(" on approach shots", "") + ". Run a 10-shot diagnostic check to isolate contact vs. start line."
    : "Approaches cost " + lossStr.replace(" on approach shots", "") + ". Run a 10-shot diagnostic check to pinpoint contact and start line.";
  return {status:"diagnostic", drillId:"D30", label:"10-Shot Approach Diagnostic", line:diagWhy};
}
function whyThisDrill(d, lk, s){
  if (s && s.baseline) return "No rounds logged yet — this 15-minute check tests tee shots, irons, wedges, and lag putting to set your starting focus.";
  return diagnoseLeak(d, lk).line;
}
function trendSentence(d){
  const rs = d.rounds || [];
  if (!rs.length) return "No rounds logged yet.";
  if (rs.length === 1) return "1 round logged (" + rs[0].score + ") · 4 more for a trend.";
  if (rs.length < 5){
    const scores = rs.slice(-4).map(r => r.score).join(" then ");
    return "Too early to call: " + scores + " (" + (5 - rs.length) + " more round" + (5 - rs.length === 1 ? "" : "s") + " for a real trend).";
  }
  const k = Math.max(2, Math.floor(rs.length / 2));
  const early = rs.slice(0, k).reduce((a, r) => a + r.score, 0) / k;
  const late = rs.slice(-k).reduce((a, r) => a + r.score, 0) / k;
  const diff = +(late - early).toFixed(1);
  if (diff <= -0.5) return "Trending better: averaging " + Math.abs(diff).toFixed(1) + " fewer strokes over " + roundsN(rs.length) + ".";
  if (diff >= 0.5) return "Up " + diff.toFixed(1) + " strokes over " + roundsN(rs.length) + " — time to tighten the #1 leak.";
  return "Holding steady around " + late.toFixed(1) + " over " + roundsN(rs.length) + ".";
}
function lastSessionPayoff(d){
  const retests = ((d.loop && d.loop.retests) || []).filter(r => r && r.max > 0 && r.challenge_id !== "ESCALATED");
  const atEntries = Object.entries(d.attempts || {}).flatMap(([id, arr]) => (arr || []).map(a => Object.assign({id}, a)));
  const all = retests.length ? retests : atEntries.map(a => ({date:a.date, challenge_id:a.id, score:a.score, max: (PE().CH(a.id) || {}).max || 10}));
  if (!all.length) return null;
  const sorted = all.slice().sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));
  const last = sorted[sorted.length - 1];
  const prev = sorted.slice(0, -1).reverse().find(x => x.challenge_id === last.challenge_id);
  const ch = PE().CH(last.challenge_id);
  const title = last.challenge_id === "BASELINE_15" ? "Day 1 Starting Check" : friendlyCh((ch && ch.name) || "Target Check");
  const deltaTxt = prev ? (last.score > prev.score ? "Up from " + prev.score + "/" + prev.max + " last time (+" + (last.score - prev.score) + ")" : last.score < prev.score ? "Down from " + prev.score + "/" + prev.max + " last time (" + (last.score - prev.score) + ")" : "Matched last time (" + prev.score + "/" + prev.max + ")") : "First score logged — we’ll compare next time";
  const courseTxt = d.rounds && d.rounds.length ? "On course: " + trendSentence(d) : "Sign in to Arccos to track on-course scores.";
  return {title, score:last.score, max:last.max || 10, date:last.date, deltaTxt, courseTxt};
}
const CHEV = '<span class="chev" aria-hidden="true">›</span>';
const icon = p => '<svg viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>';
const fmtSG = v => v == null ? "–" : (v >= 0 ? "+" : MINUS) + Math.abs(v).toFixed(1);
const fmtSG2 = v => v == null ? "–" : (Number(v) === 0 ? "0.00" : (v >= 0 ? "+" : MINUS) + Math.abs(v).toFixed(2));
const SOURCE_N = {arccos:"Arccos", shotscope:"Shot Scope", manual:"Manual SG", proxy:"Scorecard", "18birdies":"18Birdies"};
const sourceName = x => SOURCE_N[String(x || "").toLowerCase()] || String(x || "Scorecard");
const roundsN = n => n + " round" + (n === 1 ? "" : "s");
const confText = rk => rk.n_rounds ? rk.confidence + " confidence (" + roundsN(rk.n_rounds) + ")" : "No rounds yet (0 rounds)";
const sgClass = v => v == null || Number(v) === 0 ? "muted" : v < 0 ? "neg" : "pos";
const lenPills = () => '<div class="lens" role="group" aria-label="Session length">' + LENS.map(n => '<button data-a="len" data-v="' + n + '" class="' + (curLen() === n ? "on" : "") + '" aria-pressed="' + (curLen() === n) + '">' + n + ' min</button>').join("") + '</div>';
const areaRaw = (lk, area) => { const c = (lk.sg.categories || []).find(x => x.id === area); return c ? c.sg : null; };
const confClass = c => c === "High" ? "hi" : c === "Medium" ? "med" : "lo";

function data(){
  if (preview) return {rounds:D.insights.example.rounds, taps:D.insights.example.taps, shots:D.insights.example.shots, attempts:D.practice.example_attempts, loop:defLoop()};
  const taps = S.ins.tapArchive.flatMap(r => r.taps).concat(S.round.taps.filter(t => !t.undone));
  return {rounds:S.ins.rounds, taps, shots:S.ins.shots, attempts:S.v5.attempts, loop:S.loop};
}

function computed(d){
  const demIds = PE().activeDemoted((d.loop || {}).demoted, S.date);
  const incArea = (d.loop || {}).incumbent_area || null;
  const c = PE().computeAll(d.rounds, d.taps, d.shots, D.drills, D.insights.constants, 3, curLen(), incArea, demIds);
  const sg = CI.strokesGained(d.rounds, GOAL(), PE().goalBm(D.insights.constants));
  return Object.assign(c, {sg});
}

/* Single source of truth for #1 leak + shrinkage + hysteresis + adaptive loop + Coach Lock */
function computePrimaryLeak(d){
  const c = computed(d), rk = c.miss.ranking;
  const ranked = c.miss.categories.filter(x => x.strokes == null || x.strokes >= 0.15);
  let top = ranked[0] || null;
  const catId = top ? top.id : (PC().default_focus[0] || "approach_strike");
  const loopEval = PE().evaluateLoop(d.loop || {}, catId, D.drills, S.date);
  if (loopEval.decision === "COACH_LOCK" && loopEval.priority_area){
    const lockedCat = c.miss.categories.find(x => x.area === loopEval.priority_area) || {
      id: Object.keys(CATS()).find(k => CATS()[k].area === loopEval.priority_area) || catId,
      area: loopEval.priority_area,
      title: loopEval.priority_text || AREA_N[loopEval.priority_area] || "Coach priority",
      sub: "Coach Lock",
      strokes: (rk.areas.find(a => a.id === loopEval.priority_area) || {}).blended ?? null,
      drills: loopEval.drill_id ? [loopEval.drill_id] : PE().drillsForCategory(catId, D.drills, null, [])
    };
    top = lockedCat;
  }
  return {top, ranked, hasSample: d.rounds.length > 0 || d.shots.length > 0, ranking: rk, loop: loopEval, sg: c.sg, computed: c};
}

function stepKey(slot){ const se = season(); return (se.pre ? "p0" : "w" + se.week) + "-s" + slot; }
function stepsFor_(key){
  if (S.v5.steps[key]) return S.v5.steps[key];
  const out = {};
  for (const k of Object.keys(S.v5.steps)) if (k.startsWith(key + ":")) Object.assign(out, S.v5.steps[k]);
  return out;
}
const slotSteps = slot => preview ? {} : stepsFor_(stepKey(slot));
const doneCount = slot => SLOTS.filter(k => slotSteps(slot)[k]).length;
function weekDone(){ const n = doneCount(1) + doneCount(2) + doneCount(3); const sess = [1,2,3].filter(k => doneCount(k) >= 3).length; return Object.assign(PE().weekProgress(n, 9, PC().complete_pct), {steps:n, sessionsDone:sess, sessionsGoal:3}); }
const everDone = () => Object.values(S.v5.steps).some(o => SLOTS.some(k => o[k]));

function sessions(){
  const d = data(), lk = computePrimaryLeak(d);
  const frozen = list => list.map(s => { const f = slotSteps(s.slot).def; return f ? Object.assign({}, f, {slot:s.slot, rank: lk.ranked.findIndex(x => x.id === f.cat) + 1}) : s; });
  if (!preview && !lk.hasSample && lk.loop.decision !== "COACH_LOCK"){
    return frozen([
      {slot:1, baseline:true, cat:"approach_strike", area:"approach", title:"Day 1 Starting Check", sub:"16 shots across tee, irons, wedges & lag putting", drill1:"D30", drill2:"AS02", challenge:"CH_RAND_APP"},
      {slot:2, baseline:false, cat:"driver_control", area:"driving", title:"Stock Yardage Check", sub:"5 shots per club on Mevo to unlock club picks", drill1:"AS02", drill2:"D08", challenge:"CH_RAND_APP"},
      {slot:3, baseline:false, cat:"putting_speed", area:"putting", title:"Short-Game & Lag Putting", sub:"15-min feel check on wedges & 30-ft lags", drill1:"D08", drill2:"D30", challenge:"CH_RAND_APP"}
    ]);
  }
  const diagNow = diagnoseLeak(d, lk);
  if (diagNow.status === "diagnostic" && lk.loop.decision !== "COACH_LOCK"){
    return frozen([
      {slot:1, baseline:false, cat:"approach_strike", area:"approach", title:"10-Shot Approach Diagnostic", sub:"Identify whether misses are strike, carry, or face", drill1:"D30", drill2:"D08", challenge:"CH_RAND_APP"},
      {slot:2, baseline:false, cat:"approach_carry", area:"approach", title:"Targeted Approach Fix", sub:"Unlocks after Session 1 diagnostic", drill1:"D08", drill2:"AS02", challenge:"CH_RAND_APP"},
      {slot:3, baseline:false, cat:"putting_speed", area:"putting", title:"On-Course Transfer Test", sub:"Random-target check to confirm the fix", drill1:"AS02", drill2:"D08", challenge:"CH_RAND_APP"}
    ]);
  }
  const c = lk.computed, week = c.plan.weeks[season().planWeek - 1];
  const pool = week.sessions.slice();
  [1,2,3].forEach(n => { const f = slotSteps(n).def; if (f && f.cat){ const i = pool.findIndex(x => x.cat === f.cat); if (i >= 0) pool.splice(i, 1); } });
  let next = 0;
  return frozen([1,2,3].map(slot => {
    const s = slotSteps(slot).def ? week.sessions[slot - 1] : pool[next++] || week.sessions[slot - 1];
    const cat = CATS()[s.cat] || CATS().approach_strike;
    const mc = c.miss.categories.find(x => x.id === s.cat);
    const demIds = PE().activeDemoted((d.loop || {}).demoted, S.date);
    const list = mc ? mc.drills : PE().drillsForCategory(s.cat, D.drills, null, demIds);
    const lockedDrill = (lk.loop.decision === "COACH_LOCK" && lk.loop.drill_id) ? lk.loop.drill_id : null;
    const techStep = s.steps.find(st => st.kind === "technique");
    const chalStep = s.steps.find(st => st.kind === "challenge");
    const drill1 = lockedDrill || (techStep && techStep.drill) || list[0] || "D30";
    const drill2 = list.find(x => x !== drill1) || "AS02";
    const challenge = (chalStep && chalStep.challenge) || (cat.challenges && cat.challenges[0]) || "CH_RAND_APP";
    return {slot, baseline:false, cat:s.cat, area:cat.area, title: lk.loop.decision === "COACH_LOCK" ? (lk.loop.priority_text || cat.title) : cat.title,
      sub: lk.loop.decision === "COACH_LOCK" ? "Coach Lock" : cat.sub, drill1, drill2, challenge,
      rank: lk.ranked.findIndex(x => x.id === s.cat) + 1};
  }));
}
function nextSlot(list){
  return list.find(s => doneCount(s.slot) > 0 && doneCount(s.slot) < 3) || list.find(s => doneCount(s.slot) < 3) || null;
}
const curLen = () => preview ? (previewLen || S.len) : S.len;

/* v10 session structure:
   15 min = quick warmup (2m) + Random Transfer Test (13m)
   30 min = blocked technique drill w/ external-focus cue (15m) + Random Transfer Test (15m)
   60 min = blocked technique drill (20m) + Random Transfer Test (20m) + 6-Hole Beau Chene Projector Sim (20m) */
function sessionSteps(s, len){
  const ch = PE().CH(s.challenge) || PE().CH("CH_RAND_APP"), a = plainDrillName(s.drill1), chTitle = friendlyCh(ch.name);
  if (s.baseline) return [
    {slot:"warmup", kind:"done", min:4, t:"Tee & iron check (4 + 4 shots)", sub:"Hit 4 tee shots (in play = hit) and 4 7-irons (solid strike = hit)", btn:"Mark done"},
    {slot:"technique", kind:"done", min:5, t:"Wedge check (4 shots · 40–60 yd)", sub:"Hit 4 pitch shots and count how many finish on the green", btn:"Mark done"},
    {slot:"challenge", kind:"baseline", min:6, t:"Lag putts (4 putts) & save check", sub:"Roll 4 putts from 20 ft (inside 3 ft = hit), then save your 16-shot score", btn:"Score baseline"}];
  if (len === 5) return [
    {slot:"warmup", kind:"done", min:1, t:"3 easy rehearsal swings", sub:"Minimum day — keep the habit alive in 5 minutes", btn:"Mark done"},
    {slot:"technique", kind:"drill", drill:s.drill1, min:2, t:"One feel · 5 slow reps", sub: CUE[s.drill1] || a, btn:"View feel"},
    {slot:"challenge", kind:"done", min:2, t:"5-ball target finish", sub:"Pick one target, commit to each shot, and mark done", btn:"Finish 5-min day"}];
  if (len === 15) return [
    {slot:"warmup", kind:"done", min:2, t:"Quick loosen-up", sub:"5 easy half-swings, no targets", btn:"Mark done"},
    {slot:"technique", kind:"drill", drill:s.drill1, min:3, t:"One feel to hold", sub: CUE[s.drill1] || a, btn:"View drill"},
    {slot:"challenge", kind:"chal", ch:ch.id, min:10, t:chTitle, sub:"Switch clubs every shot · aim for 7 of 10", btn:"Score check"}];
  if (len === 30) return [
    {slot:"warmup", kind:"done", min:3, t:"Warm-up", sub:"Easy mobility + 5 rehearsal swings", btn:"Mark done"},
    {slot:"technique", kind:"drill", drill:s.drill1, min:12, t:a, sub:"Feel: " + (CUE[s.drill1] || "Hold one clear target feel"), btn:"Open drill"},
    {slot:"challenge", kind:"chal", ch:ch.id, min:15, t:chTitle, sub:"Switch clubs every shot · aim for 7 of 10", btn:"Score check"}];
  return [
    {slot:"warmup", kind:"drill", drill:s.drill1, min:20, t:a, sub:"Feel: " + (CUE[s.drill1] || "Build the feel cleanly"), btn:"Open drill"},
    {slot:"technique", kind:"chal", ch:ch.id, min:20, t:chTitle, sub:"Switch clubs every shot · new target every ball", btn:"Score check"},
    {slot:"challenge", kind:"sim", min:20, t:"6-Hole Beau Chene indoor round", sub:"Projector bay · track fairway, green, or penalty per shot", btn:"Start 6-Hole Round"}];
}

function markStep(slot, step){
  const k = stepKey(slot);
  if (!S.v5.steps[k]) S.v5.steps[k] = {};
  if (!S.v5.steps[k].def){
    const s = sessions().find(x => x.slot === slot);
    if (s) S.v5.steps[k].def = {baseline:s.baseline, cat:s.cat, area:s.area, title:s.title, sub:s.sub, drill1:s.drill1, drill2:s.drill2, challenge:s.challenge};
  }
  S.v5.steps[k][step] = 1;
}

/* ---------- Header & Toast ---------- */
let toastT = null;
function toast(msg){ const el = $("#toast"); el.textContent = msg; el.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove("show"), 2600); }
function header(){
  const ar = arccosStatus();
  $("#top").className = "top";
  $("#top").innerHTML = '<div class="brand"><img src="./icons/apple-touch-icon.png" alt="" width="28" height="28"><div class="brand-text"><h1>Caddie</h1><p>' + esc(full(S.date)) + '</p></div></div>'
    + '<div class="top-r"><button class="status-pill-btn" data-a="connect-arccos" aria-label="' + esc(ar.text) + '"><span class="status-dot' + (ar.ok ? " ok" : "") + '"></span><span>' + (ar.ok ? "Arccos synced" : "Arccos") + '</span></button>'
    + '</div>';
}
const DECISION_N = {KEEP:"Stay the course", COACH_LOCK:"Coach Lock", PLATEAU_COACH:"Plateau · Coach Lesson", ESCALATE:"Ready to Escalate", SWAP_DRILL:"Drill Swap Ready", RETEST_DUE:"Retest due"};
function loopReason(lp){
  if (lp.decision === "SWAP_DRILL"){
    const a = lp.demote_drill, b = lp.next_drill;
    return "Four sessions on " + (a ? drillName(a) + " (" + a + ")" : "this drill") + " brought little change. Try " + (b ? drillName(b) : "another drill") + "; this one rests for 60 days.";
  }
  if (lp.decision === "COACH_LOCK") return "Your coach’s priority stays in place until your next lesson.";
  if (lp.decision === "PLATEAU_COACH") return lp.demoted_count
    ? lp.demoted_count + " drills haven't moved this area forward. Take the lesson packet to your coach."
    : "Recent retests haven't shown improvement. Take the lesson packet to your coach.";
  if (lp.decision === "ESCALATE") return "Two transfer tests passed in a row at level " + lp.cur_level + ". The next level narrows your target by 15%.";
  return lp.reason || "";
}
function loopBanner(lk){
  const lp = lk.loop;
  if (!lp || lp.decision === "KEEP") return "";
  if (lp.decision === "COACH_LOCK"){
    return '<section class="card loop-card lock"><div class="rowb"><p class="eyebrow">Coach Lock</p>'
      + (lp.next_lesson_date ? '<span class="small muted">Until ' + esc(short(lp.next_lesson_date)) + '</span>' : '')
      + '</div><p class="leak-t">' + esc(lp.priority_text) + '</p><p class="small muted">' + esc(loopReason(lp)) + '</p>'
      + '<button class="row-link" data-a="goto" data-v="plan"><span>Manage Coach Lock</span>' + CHEV + '</button></section>';
  }
  const actions = {
    PLATEAU_COACH: '<button class="btn full" data-a="packet">Open lesson packet</button>',
    ESCALATE: '<button class="btn full" data-a="apply_esc">Confirm L' + lp.next_level + ' Window</button>',
    SWAP_DRILL: '<button class="btn full" data-a="apply_swap" data-v="' + esc(lp.demote_drill) + '" data-k="' + esc(lp.next_drill || "") + '">Swap to ' + esc(drillName(lp.next_drill || "")) + '</button>'
  };
  const chId = (lk.top && lk.top.challenges && lk.top.challenges[0]) || "CH_RAND_APP";
  actions.RETEST_DUE = '<button class="btn full" data-a="challenge" data-v="' + esc(chId) + '">Run Transfer Retest</button>';
  if (!actions[lp.decision]) return "";
  const title = {PLATEAU_COACH:"Bring this to your coach", ESCALATE:"You’re ready for the next level", SWAP_DRILL:"Time to try a different drill", RETEST_DUE:"Check your progress"}[lp.decision];
  const label = lp.decision === "RETEST_DUE" ? "2-Week Progress Check" : DECISION_N[lp.decision];
  return '<section class="card loop-card ' + (lp.decision === "ESCALATE" ? "good" : "") + '"><p class="eyebrow">' + esc(label) + '</p><p class="leak-t">' + esc(title) + '</p>'
    + '<p class="small muted">' + esc(loopReason(lp)) + '</p>' + actions[lp.decision] + '</section>';
}
function todayView(){
  const d = data(), lk = computePrimaryLeak(d), list = sessions(), s = nextSlot(list), len = curLen(), w = weekDone();
  const diag = diagnoseLeak(d, lk);
  const ar = arccosStatus();
  const hasRounds = d.rounds && d.rounds.length > 0;
  const recent = hasRounds ? d.rounds.slice().sort((a, b) => String(a.date || "").localeCompare(String(b.date || ""))) : [];
  const scoreTrend = recent.length >= 2
    ? (recent[0].score + " → " + recent[recent.length - 1].score)
    : (recent.length === 1 ? ("Last round: " + recent[0].score) : "");
  const topArea = lk && lk.top && lk.top.area ? (AREA_N[lk.top.area] || lk.top.area) : null;
  const topCat = lk && lk.sg && lk.sg.categories ? lk.sg.categories.find(c => c.id === (lk.top && lk.top.area)) : null;
  const leakBadge = topArea ? (topArea + (topCat && topCat.sg != null ? (" " + fmtSG(topCat.sg)) : "")) : "";
  const syncStrip = hasRounds
    ? '<div class="today-sync-strip"><span>Arccos · <b>' + esc(scoreTrend) + '</b></span>'
      + (leakBadge ? '<span class="sync-leak">' + esc(leakBadge) + '</span>' : '') + '</div>'
    : '';
  const heroImg = "./images/hero-practice.webp?v=35";
  let hero;
  if (s){
    const done = doneCount(s.slot);
    const eyebrow = s.baseline ? "Start here · 15 min" : (hasRounds ? ("Synced focus · " + (AREA_N[s.area] || "Practice")) : ("Today · " + (AREA_N[s.area] || "Practice")));
    const heading = s.baseline ? "Day 1 Starting Check" : (diag.status === "diagnostic" ? "Approach Diagnostic" : diag.label);
    hero = '<section class="hero"><div class="hero-img-wrap"><img src="' + heroImg + '" alt="" width="358" height="126"></div><div class="hero-b">'
      + '<div class="rowb"><span class="eyebrow">' + esc(eyebrow) + '</span>'
      + (s.baseline ? '' : '<button class="len-pill" data-a="cycle-len" aria-label="Change session length (5, 15, 30, 60 min)">' + len + ' min ▾</button>') + '</div>'
      + '<h2>' + esc(heading) + '</h2>'
      + syncStrip
      + '<p class="hero-diag">' + esc(diag.line) + '</p>'
      + '<button class="start" data-a="session" data-v="' + s.slot + '">' + (done ? "Continue (" + done + "/3)" : (s.baseline ? "Start 15-Min Check" : "Start " + len + "-Min Session")) + '<span aria-hidden="true">→</span></button>'
      + '</div></section>';
  } else {
    hero = '<section class="hero"><div class="hero-b"><p class="eyebrow">Weekly rhythm</p><h2>All sessions complete</h2>' + syncStrip + '<p class="hero-diag">' + w.done + ' of 9 steps finished. Go play or rest.</p>'
      + '<button class="start" data-a="tab" data-v="round">Open Round<span aria-hidden="true">→</span></button></div></section>';
  }
  const circ = 2 * Math.PI * 26, pct = Math.min(1, w.sessionsDone / w.sessionsGoal), dashOff = (circ * (1 - pct)).toFixed(1);
  const wkSub = ar.ok ? (roundsN(d.rounds.length) + " synced · tap for check-in &amp; options") : "Connect Arccos or log a quick check-in";
  const ringCard = '<section class="card ring-card today-week">'
    + '<button class="ring-main" data-a="today-more" aria-label="Weekly progress and options">'
    + '<div class="ring-wrap"><svg class="ring-svg" viewBox="0 0 64 64" aria-hidden="true"><circle class="ring-bg" cx="32" cy="32" r="26"/><circle class="ring-fg" cx="32" cy="32" r="26" stroke-dasharray="' + circ.toFixed(1) + '" stroke-dashoffset="' + dashOff + '"/></svg><span class="ring-num">' + w.sessionsDone + '/3</span></div>'
    + '<div class="ring-t"><p class="eyebrow">Weekly rhythm</p><b>' + (w.sessionsDone ? (w.sessionsDone + ' of 3 sessions done') : 'Ready for Session 1') + '</b><span class="small muted">' + wkSub + '</span></div>'
    + CHEV + '</button></section>';
  return hero + ringCard;
}

function todayDetailsSheet(){
  const d = data(), w = weekDone(), ar = arccosStatus(), payoff = lastSessionPayoff(d);
  const rp = PE().readinessPlan(S.readiness || "normal");
  const readyCue = {fresh:"High energy: full swing drill + target check.", normal:"Normal day: focused drill + 10-shot check.", easy:"Light day: 5–15 min putting & lag pace — no full swings."}[S.readiness || "normal"] || rp.cue;
  return sheetBar("Today Options") + '<div class="sbody">'
    + '<section class="card"><p class="eyebrow">Weekly progress</p><h3 class="mt4">' + w.done + ' of 9 steps complete (goal ' + w.need + ')</h3><p class="small muted mt4">1 step = one part of a session (warm-up, drill, or target check). 3 sessions = 9 steps.</p></section>'
    + (payoff ? '<section class="card"><div class="rowb"><p class="eyebrow">Last session</p><span class="small muted">' + esc(short(payoff.date)) + '</span></div><p class="small mt4"><b>' + esc(payoff.title) + ': ' + payoff.score + '/' + payoff.max + '</b> · ' + esc(payoff.deltaTxt) + '</p><p class="small muted mt4">' + esc(payoff.courseTxt) + '</p></section>' : '')
    + '<section class="card"><div class="rowb"><p class="eyebrow">How do you feel today?</p><span class="small muted">' + esc(rp.label) + '</span></div>'
    + '<div class="r-pills" role="group" aria-label="Energy check">'
    + [["fresh","Fresh"],["normal","Normal"],["easy","Easy"]].map(([v, l]) => '<button type="button" data-a="ready" data-v="' + v + '" aria-pressed="' + ((S.readiness || "normal") === v) + '" class="' + ((S.readiness || "normal") === v ? "on" : "") + '">' + l + '</button>').join("")
    + '</div><p class="small muted mt8">' + esc(readyCue) + '</p></section>'
    + (!ar.ok ? '<section class="card"><p class="eyebrow">Automatic tracking</p><p class="small muted mt4">Imports your past rounds on first connect, then syncs new rounds automatically every night.</p><button class="btn full mt8" data-a="connect-arccos">Sign in to Arccos</button><p class="privacy-note">Your login stays on your own computer and is only used to download your rounds.</p></section>' : '')
    + '</div>';
}
/* ---------- ROUND (Lefty DECADE + 20s routine + Penalties/Doubles + 60s SG handoff) ---------- */
const PARS = [["Birdie",-1],["Par",0],["Bogey",1],["Double",2],["Triple+",3]];
const courseId = () => preview ? (ui.pvCourse || S.course) : (S.round.course || S.course);
const roundCourse = () => D.courses[courseId()] || D.courses.beau_chene_magnolia;
const roundHole = () => ui.hole || (preview ? 1 : (S.round.hole || 1));
const tapOn = h => [...S.round.taps].reverse().find(t => !t.undone && t.hole === h) || null;
function toPar(scores, c){
  let t = 0, n = 0, doubles = 0;
  for (const [h, s] of Object.entries(scores)){
    const par = c.holes[+h - 1].par;
    t += s - par; n++;
    if (s - par >= 2) doubles++;
  }
  return {t, n, doubles};
}
const fmtPar = v => v === 0 ? "E" : v > 0 ? "+" + v : MINUS + Math.abs(v);

function clubSpreadYd(club, shots){
  const defSpread = club === "Dr" ? 14 : (club === "3W" || club === "5W") ? 12 : 10;
  const cs = (shots || []).filter(s => s.club === club && typeof s.carry === "number").map(s => s.carry);
  if (cs.length < 5) return defSpread;
  const m = cs.reduce((a, b) => a + b, 0) / cs.length;
  const sd = Math.sqrt(cs.reduce((a, b) => a + (b - m) ** 2, 0) / cs.length);
  return Math.max(defSpread, Math.min(22, Math.round(sd * 1.5)));
}

function clubStatsBySource(shots){
  const mShots = shots.filter(s => (s.source || "mevo") !== "arccos");
  const aShots = shots.filter(s => s.source === "arccos");
  const mRes = CI.smartDistances(mShots, 0, D.insights.constants).clubs;
  const aRes = CI.smartDistances(aShots, 0, D.insights.constants).clubs;
  const allRes = CI.smartDistances(shots, 0, D.insights.constants).clubs;
  const mMap = {}, aMap = {};
  mRes.forEach(c => { mMap[c.club] = c; });
  aRes.forEach(c => { aMap[c.club] = c; });
  return allRes.map(cl => {
    const mv = mMap[cl.club], ar = aMap[cl.club];
    const srcLabel = mv && ar ? (mv.n + " Mevo · " + ar.n + " Arccos") : ar ? (ar.n + " Arccos shots") : (mv.n + " Mevo shots");
    const carry = ar && ar.n >= 5 ? ar.carry : cl.carry;
    const spread = clubSpreadYd(cl.club, shots);
    return {club:cl.club, carry:Math.round(carry), spread, n:cl.n, mevo:mv || null, arccos:ar || null, srcLabel};
  });
}

function hazardBands(hole){
  if (hole.hazard_confidence === "low") return [];
  return (hole.hazards || []).filter(z => z.zone === "fairway" && Array.isArray(z.range_yd) && z.range_yd.length === 2 && (z.type === "bunker" || z.side === "center" || z.side === "front"));
}

function clubClearsHazards(carry, hole, spread){
  const sp = spread || 12;
  const shortCarry = carry - sp;
  const longRoll = carry + sp + 12;
  const bands = hazardBands(hole);
  for (const z of bands){
    const [r0, r1] = z.range_yd;
    // Full carry-spread + rollout check against hazard distance band
    if (longRoll >= r0 && shortCarry <= r1) return {safe:false, hazard:z};
  }
  return {safe:true, hazard:null};
}

function fullClubName(c){
  return c === "Dr" ? "Driver" : c;
}

function getHolePlan(cid, holeNum){
  if (!SP || !SP.plans) return null;
  const key = (cid === "beau_chene_oak" ? "oak" : "magnolia") + "-" + holeNum;
  return SP.plans[key] || null;
}

const DEFAULT_TYPICAL_BAG = [
  {club:"Dr", name:"Driver", carry:212, roll:16, total:228, lat:28, cs:16, tee:true,  fw:false},
  {club:"3W", name:"3W",     carry:192, roll:14, total:206, lat:22, cs:13, tee:true,  fw:true},
  {club:"5W", name:"5W",     carry:180, roll:12, total:192, lat:19, cs:11, tee:true,  fw:true},
  {club:"4H", name:"4H",     carry:168, roll:10, total:178, lat:16, cs:10, tee:true,  fw:true},
  {club:"5H", name:"5H",     carry:156, roll:8,  total:164, lat:14, cs:9,  tee:true,  fw:true},
  {club:"6i", name:"6i",     carry:146, roll:6,  total:152, lat:12, cs:8,  tee:true,  fw:true},
  {club:"7i", name:"7i",     carry:136, roll:5,  total:141, lat:11, cs:8,  tee:false, fw:true},
  {club:"8i", name:"8i",     carry:125, roll:4,  total:129, lat:10, cs:7,  tee:false, fw:true},
  {club:"9i", name:"9i",     carry:114, roll:3,  total:117, lat:9,  cs:6,  tee:false, fw:true},
  {club:"PW", name:"PW",     carry:102, roll:3,  total:105, lat:8,  cs:6,  tee:false, fw:true},
  {club:"GW", name:"GW",     carry:88,  roll:2,  total:90,  lat:7,  cs:5,  tee:false, fw:true},
  {club:"SW", name:"SW",     carry:74,  roll:1,  total:75,  lat:6,  cs:5,  tee:false, fw:true}
];

function resolvedBag(shots){
  const base = (SP && Array.isArray(SP.typical_bag) && SP.typical_bag.length) ? SP.typical_bag : DEFAULT_TYPICAL_BAG;
  const stats = clubStatsBySource(shots || []);
  const byClub = {};
  stats.forEach(c => { byClub[c.club] = c; });
  const bag = base.map(b => {
    const u = byClub[b.club];
    const personal = !!(u && u.n >= 5);
    const carry = personal ? u.carry : b.carry;
    const roll = b.roll != null ? b.roll : Math.max(1, (b.total || b.carry) - b.carry);
    const total = carry + roll;
    const spread = personal ? u.spread : b.cs;
    return {
      club: b.club, name: b.name || fullClubName(b.club),
      carry, roll, total, spread, lat: b.lat || 14,
      tee: !!b.tee, fw: !!b.fw,
      personal, smoothed: false, n: u ? u.n : 0,
      mevo: u ? u.mevo : null, arccos: u ? u.arccos : null,
      source_label: personal ? u.srcLabel : "Typical 23-hcp"
    };
  });
  // Smooth unmeasured clubs so estimated yardages NEVER invert against measured neighbors.
  // Measured clubs are never altered; smoothed clubs remain clearly labeled as estimates.
  const hasPersonal = bag.some(c => c.personal);
  if (hasPersonal){
    // Smooth each contiguous span of unmeasured clubs evenly between its bounding measured clubs
    let i = 0;
    while (i < bag.length){
      if (bag[i].personal){ i++; continue; }
      const start = i;
      while (i < bag.length && !bag[i].personal) i++;
      const end = i - 1;
      const hiIdx = start - 1;
      const loIdx = i < bag.length ? i : -1;
      const hi = hiIdx >= 0 ? bag[hiIdx] : null;
      const lo = loIdx >= 0 ? bag[loIdx] : null;
      // Check if any club in this unmeasured span inverts or crowds within 2 yd of a neighbor
      let needsSpanSmooth = false;
      for (let k = start; k <= end; k++){
        const prevC = k === start ? (hi ? hi.carry : Infinity) : bag[k - 1].carry;
        const nextC = k === end ? (lo ? lo.carry : -Infinity) : bag[k + 1].carry;
        if (bag[k].carry >= prevC - 2 || bag[k].carry <= nextC + 2){ needsSpanSmooth = true; break; }
      }
      if (needsSpanSmooth){
        if (hi && lo && hi.carry > lo.carry){
          const steps = loIdx - hiIdx;
          for (let k = start; k <= end; k++){
            const interp = Math.round(hi.carry - ((k - hiIdx) / steps) * (hi.carry - lo.carry));
            if (interp !== bag[k].carry){
              bag[k].carry = Math.max(55, interp);
              bag[k].total = bag[k].carry + bag[k].roll;
              bag[k].smoothed = true;
              bag[k].source_label = "Smoothed est.";
            }
          }
        } else if (hi){
          for (let k = start; k <= end; k++){
            const prev = bag[k - 1].carry;
            if (bag[k].carry >= prev - 2){
              bag[k].carry = Math.max(55, prev - 6);
              bag[k].total = bag[k].carry + bag[k].roll;
              bag[k].smoothed = true;
              bag[k].source_label = "Smoothed est.";
            }
          }
        } else if (lo){
          for (let k = end; k >= start; k--){
            const next = bag[k + 1].carry;
            if (bag[k].carry <= next + 2){
              bag[k].carry = next + 6;
              bag[k].total = bag[k].carry + bag[k].roll;
              bag[k].smoothed = true;
              bag[k].source_label = "Smoothed est.";
            }
          }
        }
      }
    }
  }
  return bag;
}

function sampleRoutePx(pline, targetYd, ydPerPx){
  if (!pline || pline.length < 2 || !ydPerPx) return null;
  const targetPx = Math.max(0, targetYd / ydPerPx);
  let acc = 0;
  for (let i = 0; i < pline.length - 1; i++){
    const ax = pline[i][0], ay = pline[i][1], bx = pline[i+1][0], by = pline[i+1][1];
    const seg = Math.hypot(bx - ax, by - ay);
    if (seg < 1e-6) continue;
    if (acc + seg >= targetPx || i === pline.length - 2){
      const t = Math.max(0, Math.min(1, (targetPx - acc) / seg));
      return {x: ax + (bx - ax) * t, y: ay + (by - ay) * t, ux: (bx - ax) / seg, uy: (by - ay) / seg};
    }
    acc += seg;
  }
  return null;
}

function pickApproachFromBag(neededYd, bag, minCarryYd){
  const minC = minCarryYd || 0;
  const asc = bag.filter(c => c.club !== "Dr").slice().sort((a, b) => a.total - b.total);
  const shortest = asc[0];
  if (neededYd <= shortest.carry - 6 && minC <= neededYd){
    const diff = shortest.carry - neededYd;
    const kind = diff >= 13 ? "3/4" : "Smooth";
    return {club: shortest, partial: true, partial_label: kind + " " + shortest.name, layup: false};
  }
  for (let i = 0; i < asc.length; i++){
    if (asc[i].total >= neededYd && asc[i].carry >= minC){
      return {club: asc[i], partial: false, partial_label: asc[i].name, layup: false};
    }
  }
  // Beyond full-swing fairway reach -> explicit layup
  const layupClub = asc.find(c => c.club === "5W") || asc[asc.length - 1];
  return {club: layupClub, partial: false, partial_label: layupClub.name, layup: true};
}

function recommendedClubForHole(hole, yards){
  const plan = getHolePlan(courseId(), hole.hole);
  if (plan && plan.verified && plan.shots && plan.shots.length){
    const bag = resolvedBag(data().shots);
    const byClub = {};
    bag.forEach(c => { byClub[c.club] = c; });
    const routeYd = plan.route_yd || Math.round(plan.traced_yd || yards);
    const pline = plan.playing_line_px || null;
    const ydPerPx = plan.yd_per_px || 0;
    const shots = [];
    let cumTotal = 0;

    if (hole.par === 3){
      // Par 3: pick club from unified bag matching hole yardage if personal carry differs significantly
      const orig = plan.shots[0];
      let b = byClub[orig.club] || bag[0];
      if (b.total < yards || (b.personal && Math.abs(b.total - yards) > 14)){
        const pick = pickApproachFromBag(yards, bag);
        b = pick.club;
      }
      shots.push(Object.assign({}, orig, {
        club: b.club, club_name: b.name,
        carry_yd: b.carry, roll_yd: b.roll, total_yd: b.total,
        spread_yd: b.spread, rem_yd: 0,
        personal: b.personal, source_label: b.source_label
      }));
    } else {
      let prevLand = plan.tee_px.slice();
      plan.shots.forEach((orig, idx) => {
        if (orig.kind === "approach"){
          const neededYd = Math.max(0, routeYd - cumTotal);
          const pick = pickApproachFromBag(neededYd, bag);
          const bc = pick.club;
          shots.push(Object.assign({}, orig, {
            club: bc.club, club_name: bc.name,
            carry_yd: pick.partial ? neededYd : bc.carry,
            roll_yd: pick.partial ? 0 : bc.roll,
            total_yd: pick.partial ? neededYd : bc.total,
            needed_yd: neededYd,
            partial: pick.partial,
            partial_label: pick.partial_label,
            from_px: prevLand.slice(),
            land_px: plan.green_px.slice(),
            land_yd: neededYd,
            rem_yd: 0,
            personal: bc.personal,
            source_label: bc.source_label
          }));
          return;
        }
        const b = byClub[orig.club] || {club:orig.club, name:orig.club_name || fullClubName(orig.club), carry:orig.carry_yd, roll:orig.roll_yd||0, total:orig.total_yd||orig.carry_yd, spread:orig.spread_yd||12, personal:false, source_label:"Typical 23-hcp"};
        const prevCum = cumTotal;
        cumTotal = Math.min(routeYd - 10, cumTotal + b.total);
        const remYd = Math.max(0, routeYd - cumTotal);
        let landPx = orig.land_px.slice();
        let ctrlPx = orig.ctrl_px.slice();
        let aimPx = orig.aim_px.slice();
        let shotAng = orig.shot_ang;
        const deltaTotal = b.total - (orig.total_yd || orig.carry_yd);
        if (Math.abs(deltaTotal) >= 2 && pline && ydPerPx){
          const oldRef = sampleRoutePx(pline, prevCum + (orig.total_yd || orig.carry_yd), ydPerPx);
          const newRef = sampleRoutePx(pline, cumTotal, ydPerPx);
          if (oldRef && newRef){
            const latShift = (orig.land_px[0] - oldRef.x) * (-oldRef.uy) + (orig.land_px[1] - oldRef.y) * oldRef.ux;
            const lx = newRef.x + (-newRef.uy) * latShift * 0.85;
            const ly = newRef.y + newRef.ux * latShift * 0.85;
            landPx = [Math.round(lx * 10) / 10, Math.round(ly * 10) / 10];
            const dx = lx - prevLand[0], dy = ly - prevLand[1], dpx = Math.hypot(dx, dy) || 1;
            const ux = dx / dpx, uy = dy / dpx, rxv = -uy, ryv = ux;
            const fc = Math.max(16, Math.min(44, dpx * 0.095));
            ctrlPx = [Math.round(((prevLand[0] + lx) * 0.5 + rxv * fc) * 10) / 10, Math.round(((prevLand[1] + ly) * 0.5 + ryv * fc) * 10) / 10];
            aimPx = [Math.round((lx + rxv * fc * 1.15) * 10) / 10, Math.round((ly + ryv * fc * 1.15) * 10) / 10];
            shotAng = Math.round(Math.atan2(ux, -uy) * 180 / Math.PI * 10) / 10;
          }
        }
        shots.push(Object.assign({}, orig, {
          club: b.club, club_name: b.name,
          carry_yd: b.carry, roll_yd: b.roll, total_yd: b.total,
          spread_yd: b.spread,
          from_px: prevLand.slice(),
          land_px: landPx, ctrl_px: ctrlPx, aim_px: aimPx, shot_ang: shotAng,
          rem_yd: remYd,
          personal: b.personal, source_label: b.source_label
        }));
        prevLand = landPx;
      });
    }

    const s1 = shots[0];
    const note = hole.par === 3
      ? ("total " + s1.total_yd + " yd · plays " + yards + " yd")
      : (s1.total_yd + " yd total · leaves " + s1.rem_yd + " yd");
    return {
      hasRec:true, isTypical:!s1.personal,
      club:s1.club, clubName:s1.club_name || fullClubName(s1.club),
      carry:s1.carry_yd, roll:s1.roll_yd, total:s1.total_yd,
      spread:s1.spread_yd, routeYd:routeYd,
      detail:s1.source_label + " · " + note,
      shot:s1, shots:shots, plan:plan, bag:bag
    };
  }
  return {hasRec:false, isTypical:false, club:"Unverified hole", clubName:"Unverified hole", detail:"Hole geometry not yet verified", plan:null};
}

function computeSafeHolePlan(hole, yards, shots){
  const dog = hole.dogleg || "straight";
  const trusted = hole.hazard_confidence !== "low" && (hole.hazards || []).length > 0;
  const hzs = trusted ? hole.hazards : [];
  const teeX = 180, teeY = 298, greenY = 48;
  const greenX = hole.par === 3 ? 180 : dog === "L" ? 132 : dog === "R" ? 228 : 180;
  const ctrlFwX = dog === "L" ? 192 : dog === "R" ? 168 : 180;
  const ctrlFwY = 170;
  const fwHalf = 34;

  const ptAtT = t => ({
    x: (1 - t) * (1 - t) * teeX + 2 * (1 - t) * t * ctrlFwX + t * t * greenX,
    y: (1 - t) * (1 - t) * teeY + 2 * (1 - t) * t * ctrlFwY + t * t * greenY
  });
  const tOfYd = yd => Math.max(0.06, Math.min(0.94, yd / Math.max(120, yards)));

  // Pick hole-specific landing yardage clear of every mapped fairway hazard band
  const recClub = recommendedClubForHole(hole, yards);
  let landYd = hole.par === 3 ? yards : (recClub.hasRec && recClub.carry ? Math.min(yards - 55, recClub.carry) : Math.round(Math.min(220, Math.max(165, hole.par === 5 ? Math.min(220, yards * 0.43) : (dog !== "straight" ? Math.min(200, yards * 0.54) : Math.min(210, yards - 135))))));
  if (hole.par >= 4 && !recClub.hasRec){
    const baseTarget = landYd;
    const cands = [baseTarget, baseTarget - 15, baseTarget + 15, 195, 180, 170, 210].map(v => Math.round(v)).filter(v => v >= 150 && v <= yards - 65);
    const bands = hazardBands(hole);
    const scored = cands.map(v => {
      let pen = Math.abs(v - baseTarget) * 0.1;
      bands.forEach(z => {
        const [r0, r1] = z.range_yd;
        if (v >= r0 - 14 && v <= r1 + 14) pen += 100;
      });
      return {v, pen};
    }).sort((a, b) => a.pen - b.pen);
    if (scored.length) landYd = scored[0].v;
  }
  const landT = hole.par === 3 ? 1 : tOfYd(landYd);
  const center = hole.par === 3 ? {x:greenX, y:greenY} : ptAtT(landT);

  // Compute safe lateral offset STRICTLY inside the fairway center (never on edge or in bunker)
  const atLand = z => !Array.isArray(z.range_yd) || (landYd >= z.range_yd[0] - 12 && landYd <= z.range_yd[1] + 12);
  const waterL = hzs.some(z => z.type === "water" && z.side === "L" && atLand(z));
  const waterR = hzs.some(z => z.type === "water" && z.side === "R" && atLand(z));
  const bunkL = hzs.some(z => z.type === "bunker" && z.zone === "fairway" && z.side === "L" && atLand(z));
  const bunkR = hzs.some(z => z.type === "bunker" && z.zone === "fairway" && z.side === "R" && atLand(z));
  let latOffset = 0;
  if (hole.par >= 4){
    if (waterL && !waterR && !bunkR) latOffset = 8;
    else if (waterR && !waterL && !bunkL) latOffset = -8;
    else if (bunkL && !bunkR) latOffset = 6;
    else if (bunkR && !bunkL) latOffset = -6;
  }
  const landX = Math.round(center.x + latOffset);
  const landY = Math.round(center.y);

  // Lefty fade arc curves right-to-left, keeping curve strictly clear of any right bunker/water
  const midPt = ptAtT(landT * 0.52);
  const maxRightShift = (bunkR || waterR) ? 10 : 18;
  const ctrlX = Math.round(Math.min(midPt.x + fwHalf - 8, landX + maxRightShift));
  const ctrlY = Math.round((teeY + landY) / 2);

  // Real dispersion ellipse if >=5 shots exist, else clearly labeled default
  const dispObj = CI.dispersion(shots || [], D.insights.constants);
  const latArr = (shots || []).filter(s => typeof s.lateral_ss === "number").map(s => s.lateral_ss);
  let dispYd = 18, dispIsReal = false;
  if (latArr.length >= 5){
    const meanL = latArr.reduce((a, b) => a + b, 0) / latArr.length;
    const sd = Math.sqrt(latArr.reduce((a, b) => a + (b - meanL) ** 2, 0) / latArr.length);
    dispYd = Math.max(10, Math.min(28, Math.round(sd * 1.4)));
    dispIsReal = true;
  }
  const rx = Math.round(Math.min(fwHalf - 10, Math.max(14, dispYd * 0.95)));
  const ry = Math.round(Math.max(11, rx * 0.72));

  return {dog, trusted, hzs, teeX, teeY, greenX, greenY, ctrlFwX, ctrlFwY, fwHalf, ptAtT, tOfYd, landYd, landX, landY, ctrlX, ctrlY, rx, ry, dispYd, dispIsReal, waterL, waterR, bunkL, bunkR};
}

const OAK_META = {"oak-1":{"pts":[[0.5,0.8889],[0.5482,0.4851],[0.5,0.0952]],"m":0.5276,"yd":481},"oak-2":{"pts":[[0.5,0.8889],[0.4867,0.5321],[0.5,0.0952]],"m":0.2064,"yd":184},"oak-3":{"pts":[[0.5,0.8889],[0.5243,0.4024],[0.5,0.0952]],"m":0.4168,"yd":366},"oak-4":{"pts":[[0.5,0.8889],[0.5697,0.5639],[0.6016,0.415],[0.5,0.0952]],"m":0.3891,"yd":358},"oak-5":{"pts":[[0.5,0.8889],[0.5,0.0952]],"m":0.1599,"yd":143},"oak-6":{"pts":[[0.5,0.8889],[0.6708,0.4502],[0.5,0.0952]],"m":0.5286,"yd":494},"oak-7":{"pts":[[0.5,0.8889],[0.5357,0.4549],[0.5,0.0952]],"m":0.4443,"yd":390},"oak-8":{"pts":[[0.5,0.8889],[0.2711,0.3319],[0.5,0.0952]],"m":0.3593,"yd":359},"oak-9":{"pts":[[0.5,0.8889],[0.364,0.3899],[0.5,0.0952]],"m":0.4402,"yd":403},"oak-10":{"pts":[[0.5,0.8889],[0.4665,0.4674],[0.5,0.0952]],"m":0.5551,"yd":486},"oak-11":{"pts":[[0.5,0.8889],[0.4234,0.42],[0.5,0.0952]],"m":0.4289,"yd":402},"oak-12":{"pts":[[0.5,0.8889],[0.2749,0.3467],[0.5,0.0952]],"m":0.3486,"yd":336},"oak-13":{"pts":[[0.5,0.8889],[0.5,0.0952]],"m":0.1762,"yd":150},"oak-14":{"pts":[[0.5,0.8889],[0.5689,0.3718],[0.5,0.0952]],"m":0.3729,"yd":339},"oak-15":{"pts":[[0.5,0.8889],[0.6133,0.4746],[0.5,0.0952]],"m":0.4617,"yd":500},"oak-16":{"pts":[[0.5,0.8889],[0.5,0.0952]],"m":0.1655,"yd":157},"oak-17":{"pts":[[0.5,0.8889],[0.7923,0.3017],[0.5,0.0952]],"m":0.331,"yd":339},"oak-18":{"pts":[[0.5,0.8889],[0.616,0.3496],[0.5,0.0952]],"m":0.4087,"yd":381}};

const MAGNOLIA_META = {"magnolia-1":{"pts":[[0.5,0.8889],[0.6,0.62],[0.62,0.42],[0.56,0.22],[0.5,0.0952]],"m":0.4569,"yd":412,"confidence":"lower"},"magnolia-2":{"pts":[[0.5,0.8889],[0.4,0.65],[0.37,0.46],[0.43,0.26],[0.5,0.0952]],"m":0.5515,"yd":498,"confidence":"lower"},"magnolia-3":{"pts":[[0.5,0.8889],[0.5,0.0952]],"m":0.1554,"yd":140,"confidence":"lower"},"magnolia-4":{"pts":[[0.5,0.8889],[0.6,0.6],[0.63,0.4],[0.61,0.22],[0.5,0.0952]],"m":0.384,"yd":347,"confidence":"lower"},"magnolia-5":{"pts":[[0.5,0.8889],[0.74,0.46],[0.73,0.36],[0.5,0.0952]],"m":0.4179,"yd":377,"confidence":"lower"},"magnolia-6":{"pts":[[0.5,0.8889],[0.47,0.54],[0.48,0.32],[0.5,0.0952]],"m":0.4003,"yd":361,"confidence":"lower"},"magnolia-7":{"pts":[[0.5,0.8889],[0.44,0.58],[0.49,0.4],[0.58,0.24],[0.5,0.0952]],"m":0.5952,"yd":537,"confidence":"lower"},"magnolia-8":{"pts":[[0.5,0.8889],[0.22,0.45],[0.22,0.36],[0.5,0.0952]],"m":0.3806,"yd":344,"confidence":"lower"},"magnolia-9":{"pts":[[0.5,0.8889],[0.5,0.0952]],"m":0.1946,"yd":176,"confidence":"lower"},"magnolia-10":{"pts":[[0.5,0.8889],[0.22,0.5],[0.25,0.38],[0.35,0.24],[0.5,0.0952]],"m":0.5118,"yd":462,"confidence":"lower"},"magnolia-11":{"pts":[[0.5,0.8889],[0.5,0.0952]],"m":0.1719,"yd":155,"confidence":"lower"},"magnolia-12":{"pts":[[0.5,0.8889],[0.43,0.54],[0.43,0.36],[0.5,0.0952]],"m":0.4146,"yd":374,"confidence":"lower"},"magnolia-13":{"pts":[[0.5,0.8889],[0.69,0.44],[0.67,0.34],[0.5,0.0952]],"m":0.3909,"yd":353,"confidence":"lower"},"magnolia-14":{"pts":[[0.5,0.8889],[0.44,0.6],[0.45,0.36],[0.5,0.0952]],"m":0.4655,"yd":420,"confidence":"lower"},"magnolia-15":{"pts":[[0.5,0.8889],[0.5,0.0952]],"m":0.1946,"yd":176,"confidence":"lower"},"magnolia-16":{"pts":[[0.5,0.8889],[0.58,0.64],[0.67,0.46],[0.62,0.26],[0.5,0.0952]],"m":0.5596,"yd":505,"confidence":"lower"},"magnolia-17":{"pts":[[0.5,0.8889],[0.72,0.45],[0.68,0.35],[0.5,0.0952]],"m":0.3934,"yd":355,"confidence":"lower"},"magnolia-18":{"pts":[[0.5,0.8889],[0.55,0.58],[0.6,0.36],[0.59,0.22],[0.5,0.0952]],"m":0.432,"yd":390,"confidence":"lower"}};

function holeDiagramSVG(hole, yards){
  const isOak = courseId() === "beau_chene_oak";
  const slug = (isOak ? "oak-" : "magnolia-") + String(hole.hole).padStart(2, "0");
  const src = "./images/holes_wide/" + slug + ".webp?v=35";
  const plan = getHolePlan(courseId(), hole.hole);
  const rec = recommendedClubForHole(hole, yards);
  const W = 720, H = 1040;
  const R1 = v => Math.round(v * 10) / 10;

  if (!plan || !plan.verified || !plan.shots || !plan.shots.length){
    return '<div class="hole-photo" role="img" aria-label="Hole ' + hole.hole + ' aerial (unverified)">'
      + '<img class="hole-backdrop" src="' + src + '" alt="" width="1040" height="1040" decoding="async">'
      + '<svg class="hole-svg hole-svg-wide" viewBox="-108 0 936 1040" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><image href="' + src + '" x="-160" y="0" width="1040" height="1040" preserveAspectRatio="none"/></svg>'
      + '<div class="unverified-banner">Hole map unverified — route hidden until polygons are verified.</div>'
      + '<span class="hole-credit">USGS aerial · unverified</span></div>';
  }

  const tee = {x: plan.tee_px[0], y: plan.tee_px[1]};
  const green = {x: plan.green_px[0], y: plan.green_px[1]};
  const smoothClosedPath = pts => {
    if (!pts || pts.length < 3) return "";
    const n = pts.length;
    let d = "M " + R1(pts[0][0]) + " " + R1(pts[0][1]);
    for (let i = 0; i < n; i++){
      const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      const c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
      const c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
      d += " C " + R1(c1x) + " " + R1(c1y) + " " + R1(c2x) + " " + R1(c2y) + " " + R1(p2[0]) + " " + R1(p2[1]);
    }
    return d + " Z";
  };
  const greenSmoothD = smoothClosedPath(plan.green_poly || []);
  const isPar3 = hole.par === 3;

  // Build shot-line sample points so NO label ever overlaps a shot curve or approach line
  const shotLinePts = [];
  rec.shots.forEach(sh => {
    const fr = sh.from_px, la = sh.land_px, ct = sh.ctrl_px;
    const steps = 16;
    for (let i = 0; i <= steps; i++){
      const t = i / steps;
      if (ct && sh.kind !== "approach"){
        const mt = 1 - t;
        shotLinePts.push({x: mt*mt*fr[0] + 2*mt*t*ct[0] + t*t*la[0], y: mt*mt*fr[1] + 2*mt*t*ct[1] + t*t*la[1]});
      } else {
        shotLinePts.push({x: fr[0] + (la[0] - fr[0]) * t, y: fr[1] + (la[1] - fr[1]) * t});
      }
    }
  });

  // Collision-avoiding label boxes (strictly avoids other labels, markers, AND all shot lines)
  const placed = [];
  const playShots = rec.shots.filter(sh => sh.kind !== "approach");
  const placePill = (prefX, prefY, w, h, avoidPts) => {
    const clampX = v => Math.max(-96 + w / 2, Math.min(W + 96 - w / 2, v));
    const clampY = v => Math.max(46, Math.min(H - 80, v));
    let best = null;
    for (let dy = -220; dy <= 220; dy += 22){
      for (const dx of [0, -70, 70, -140, 140, -210, 210, -270, 270]){
        const c = {x: clampX(prefX + dx), y: clampY(prefY + dy)};
        let cost = Math.hypot(c.x - prefX, c.y - prefY);
        const overlap = (x, y, bw, bh, pad) => {
          const p = pad || 8;
          const ox = Math.min(c.x + w/2, x + bw/2) - Math.max(c.x - w/2, x - bw/2);
          const oy = Math.min(c.y + h/2, y + bh/2) - Math.max(c.y - h/2, y - bh/2);
          return ox > -p && oy > -p ? (ox + p) * (oy + p) : 0;
        };
        placed.forEach(b => { cost += overlap(b.x, b.y, b.w, b.h, 10) * 1.2; });
        [{x:tee.x, y:tee.y, r:26}, {x:green.x, y:green.y, r:44}]
          .concat(playShots.map(sh => ({x:sh.land_px[0], y:sh.land_px[1], r:Math.max(sh.ell_rx_left || sh.ell_rx || 24, sh.ell_ry || 24)})))
          .forEach(ap => { cost += overlap(ap.x, ap.y, ap.r*2, ap.r*2, 8) * 0.45; });
        // Strongly penalize intersecting ANY shot line point
        for (let i = 0; i < shotLinePts.length; i++){
          const sp = shotLinePts[i];
          if (sp.x >= c.x - w/2 - 14 && sp.x <= c.x + w/2 + 14 && sp.y >= c.y - h/2 - 12 && sp.y <= c.y + h/2 + 12){
            cost += 1800;
          }
        }
        if (!best || cost < best.cost) best = {x: c.x, y: c.y, cost: cost};
      }
    }
    placed.push({x: best.x, y: best.y, w: w, h: h});
    return {x: best.x, y: best.y};
  };

  const avoidPts = [{x: tee.x, y: tee.y, r: 44}, {x: green.x, y: green.y, r: 52}];
  let shotSvg = "";
  let pillsSvg = "";
  let leadersSvg = "";
  const labelParts = value => {
    const parts=value.split(" · ");
    return parts.length>1 ? [parts[0],parts.slice(1).join(" · ")] : [value];
  };
  const labelSize = value => {
    const parts=labelParts(value);
    const len=Math.max(...parts.map(t=>t.length));
    return {w:len*17.2+30,h:parts.length>1?76:46};
  };
  const labelText=(value,pos)=>{
    const parts=labelParts(value);
    if(parts.length===1)return '<text x="'+R1(pos.x)+'" y="'+R1(pos.y+10)+'" text-anchor="middle">'+esc(value)+'</text>';
    return '<text x="'+R1(pos.x)+'" y="'+R1(pos.y-5)+'" text-anchor="middle"><tspan x="'+R1(pos.x)+'">'+esc(parts[0])+'</tspan><tspan x="'+R1(pos.x)+'" dy="32">'+esc(parts[1])+'</tspan></text>';
  };

  // Render all tee & layup shots (Par 5s render BOTH Shot 1 & Shot 2 with dispersion ellipses!)
  const renderedShots = rec.shots.filter(sh => sh.kind !== "approach");
  const activeS1 = renderedShots[0];

  renderedShots.forEach((sh, idx) => {
    const fr = {x: sh.from_px[0], y: sh.from_px[1]};
    const la = {x: sh.land_px[0], y: sh.land_px[1]};
    const ct = {x: sh.ctrl_px[0], y: sh.ctrl_px[1]};
    const ai = {x: sh.aim_px[0], y: sh.aim_px[1]};
    avoidPts.push({x: la.x, y: la.y, r: Math.max(sh.ell_rx, sh.ell_ry) + 26});

    // Start line (shot 1) aimed right of landing for lefty fade
    if (idx === 0){
      const stDx = ai.x - fr.x, stDy = ai.y - fr.y, stL = Math.hypot(stDx, stDy) || 1;
      const sLen = Math.min(Math.hypot(la.x - fr.x, la.y - fr.y) * 0.72, 320);
      shotSvg += '<line class="start-line" x1="' + R1(fr.x) + '" y1="' + R1(fr.y) + '" x2="' + R1(fr.x + (stDx / stL) * sLen) + '" y2="' + R1(fr.y + (stDy / stL) * sLen) + '"/>';
    }
    const fadeD = 'M ' + R1(fr.x) + ' ' + R1(fr.y) + ' Q ' + R1(ct.x) + ' ' + R1(ct.y) + ' ' + R1(la.x) + ' ' + R1(la.y);
    shotSvg += '<path class="fade-shadow" d="' + fadeD + '"/>';
    shotSvg += '<path class="fade-line" d="' + fadeD + '"/>';
    // Honest left-skewed dispersion footprint (wider to golfer's LEFT = -x in shot frame)
    const zCls = idx === 0 ? "zone" : "zone zone-s2";
    const rL = sh.ell_rx_left || (sh.ell_rx * 1.25), rR = sh.ell_rx_right || (sh.ell_rx * 0.8), rY = sh.ell_ry;
    const k = 0.5523;
    const skewD = 'M ' + R1(la.x) + ' ' + R1(la.y - rY)
      + ' C ' + R1(la.x + rR * k) + ' ' + R1(la.y - rY) + ' ' + R1(la.x + rR) + ' ' + R1(la.y - rY * k) + ' ' + R1(la.x + rR) + ' ' + R1(la.y)
      + ' C ' + R1(la.x + rR) + ' ' + R1(la.y + rY * k) + ' ' + R1(la.x + rR * k) + ' ' + R1(la.y + rY) + ' ' + R1(la.x) + ' ' + R1(la.y + rY)
      + ' C ' + R1(la.x - rL * k) + ' ' + R1(la.y + rY) + ' ' + R1(la.x - rL) + ' ' + R1(la.y + rY * k) + ' ' + R1(la.x - rL) + ' ' + R1(la.y)
      + ' C ' + R1(la.x - rL) + ' ' + R1(la.y - rY * k) + ' ' + R1(la.x - rL * k) + ' ' + R1(la.y - rY) + ' ' + R1(la.x) + ' ' + R1(la.y - rY) + ' Z';
    shotSvg += '<path class="' + zCls + '" d="' + skewD + '" transform="rotate(' + R1(sh.shot_ang) + ' ' + R1(la.x) + ' ' + R1(la.y) + ')"/>';
    shotSvg += '<circle class="land-dot" cx="' + R1(la.x) + '" cy="' + R1(la.y) + '" r="7"/>';

    const lbl = (sh.club_name || sh.club) + " · " + sh.carry_yd + " yd carry";
    const size=labelSize(lbl), tw=size.w, th=size.h;
    const sideDir = la.x > W * 0.54 ? -1 : 1;
    const pos = placePill(la.x + sideDir * (sh.ell_rx + tw / 2 + 18), la.y, tw, th, []);
    leadersSvg += '<line class="hz-leader" x1="'+R1(la.x)+'" y1="'+R1(la.y)+'" x2="'+R1(pos.x)+'" y2="'+R1(pos.y)+'"/>';
    pillsSvg += '<g class="hz-call tgt-pill" data-shot="'+(idx+1)+'" data-carry="'+sh.carry_yd+'"><rect x="'+R1(pos.x-tw/2)+'" y="'+R1(pos.y-th/2)+'" width="'+R1(tw)+'" height="'+th+'" rx="19"/>'+labelText(lbl,pos)+'</g>';
  });

  // Approach dashed line from final landing into exact green centroid
  const appShot = rec.shots.find(sh => sh.kind === "approach");
  const approachSvg = appShot
    ? '<line class="approach" x1="' + R1(appShot.from_px[0]) + '" y1="' + R1(appShot.from_px[1]) + '" x2="' + R1(green.x) + '" y2="' + R1(green.y) + '"/>'
    : "";

  // Hazard pills attached directly to their real polygon anchors with subtle leader ticks
  (plan.hazards || []).forEach(hz => {
    const ax = hz.anchor_px[0], ay = hz.anchor_px[1];
    const txt = hz.text;
    const size=labelSize(txt),pw=size.w,ph=size.h;
    const prefX=ax<W*.45 ? Math.max(pw/2-50,ax-36) : Math.min(W-pw/2+50,ax+36);
    const pos=placePill(prefX,ay,pw,ph,avoidPts);
    const cls=hz.kind==="water"?"water":"sand";
    if(Math.hypot(pos.x-ax,pos.y-ay)>22){
      leadersSvg+='<line class="hz-leader" x1="'+R1(ax)+'" y1="'+R1(ay)+'" x2="'+R1(pos.x)+'" y2="'+R1(pos.y)+'"/>'
        +'<circle class="hz-dot" cx="'+R1(ax)+'" cy="'+R1(ay)+'" r="4.5"/>';
    }
    pillsSvg+='<g class="hz-call '+cls+'"><rect x="'+R1(pos.x-pw/2)+'" y="'+R1(pos.y-ph/2)+'" width="'+R1(pw)+'" height="'+ph+'" rx="19"/>'+labelText(txt,pos)+'</g>';
  });

  const svg = '<svg viewBox="0 0 720 1040" class="hole-svg hole-svg-wide" preserveAspectRatio="xMidYMid meet" data-landx="' + R1(activeS1.land_px[0]) + '" data-landy="' + R1(activeS1.land_px[1]) + '" data-landyd="' + activeS1.land_yd + '" aria-hidden="true">'
    + '<image class="hole-wide-image" href="' + src + '" x="-160" y="0" width="1040" height="1040" preserveAspectRatio="none"/>'
    + '<defs>'
    + '<linearGradient id="scrimTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#04100B" stop-opacity=".28"/><stop offset="1" stop-color="#04100B" stop-opacity="0"/></linearGradient>'
    + '<linearGradient id="scrimBot" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#04100B" stop-opacity=".40"/><stop offset="1" stop-color="#04100B" stop-opacity="0"/></linearGradient>'
    + '</defs>'
    + '<rect x="-1000" width="2720" height="120" fill="url(#scrimTop)"/>'
    + '<rect x="-1000" y="900" width="2720" height="160" fill="url(#scrimBot)"/>'
    + (greenSmoothD ? '<path class="green-poly" d="' + greenSmoothD + '"/>' : '')
    + approachSvg
    + shotSvg
    + '<circle class="tee-dot" cx="' + R1(tee.x) + '" cy="' + R1(tee.y) + '" r="8"/>'
    + '<circle class="green-ring" cx="' + R1(green.x) + '" cy="' + R1(green.y) + '" r="18"/>'
    + leadersSvg
    + pillsSvg
    + '</svg>';

  return '<div class="hole-photo" role="img" aria-label="Hole ' + hole.hole + ' verified aerial with lefty shot plan and dispersion zone">'
    + '<img class="hole-backdrop" src="' + src + '" alt="" width="1040" height="1040" decoding="async">'
    + svg
    + '<span class="hole-credit">USGS aerial</span>'
    + '</div>';
}

function cleanCue(k, value){
  let v=String(value || "").trim();
  const prefix=/^(?:aim|plan|next|green|strategy|cue)\s*[:：—–-]\s*/i;
  while(prefix.test(v)) v=v.replace(prefix,"").trim();
  return v;
}

function holeCues(hole, yards){
  const rec = recommendedClubForHole(hole, yards);
  const plan = rec.plan;
  if (!plan || !plan.verified || !rec.shots || !rec.shots.length){
    return [{k:"", v:"Hole geometry unverified — play conservatively to the visible center of the fairway."}];
  }
  const clear = sh => {
    const fc = sh.forced_carry;
    const seen = new Set(fc ? [fc.kind] : []), parts = [];
    (sh.crossings || []).forEach(hz => {
      if (seen.has(hz.kind)) return;
      const farYd = hz.far_yd || 0;
      const margin = sh.carry_yd - farYd;
      if (farYd < 45 || margin > 50) return;
      seen.add(hz.kind);
      const isGs = /greenside|\bgs\b/i.test(hz.name || "");
      const noun = hz.kind === "water" ? "water" : (isGs ? "greenside bunker" : "bunker");
      parts.push(margin >= 0 ? ("clears " + noun + " by ~" + margin + " yd") : ("~" + (-margin) + " yd short of " + noun));
    });
    return parts.length ? (" · " + parts.join(", ")) : "";
  };
  const s1 = rec.shots[0];
  const fc1 = s1.forced_carry;
  const rawLead = (plan.aim_cue || "").split(" Next:")[0] || "";
  let first;
  if (fc1){
    const margin = Math.round(s1.carry_yd - fc1.far_yd);
    const sign = margin >= 0 ? "+" : "";
    const aimTail = hole.par === 3
      ? "Start right-center and let your fade settle middle"
      : (/left dogleg/.test(rawLead) ? "Start right of the corner to open the left dogleg"
        : /right dogleg/.test(rawLead) ? "Favor left-center for a clean look into the right dogleg"
        : "Commit to a smooth fade toward center fairway");
    first = "FORCED CARRY: " + fc1.far_yd + " yd over " + fc1.kind + " (" + sign + margin + " yd margin). " + aimTail;
  } else {
    // Concise, non-repetitive aim cue (club & carry are already in the headline above)
    first = rawLead.replace(/\.$/, "");
  }
  first += clear(s1) + "." + (s1.risk_note && !first.includes(s1.risk_note) ? " " + s1.risk_note + "." : "");
  const out = [{k:"", v:cleanCue("", first)}];
  if (rec.shots.length > 1){
    const rest = rec.shots.slice(1).map(sh => {
      const lbl = (sh.partial && sh.partial_label) ? sh.partial_label : (sh.club_name || fullClubName(sh.club));
      let fcTxt = "";
      if (sh.forced_carry){
        const m = Math.round(sh.carry_yd - sh.forced_carry.far_yd);
        fcTxt = " — FORCED CARRY " + sh.forced_carry.far_yd + " yd over " + sh.forced_carry.kind + " (" + (m >= 0 ? "+" : "") + m + " yd)";
      }
      if (sh.kind === "approach"){
        const yd = sh.needed_yd != null ? sh.needed_yd : sh.carry_yd;
        if (sh.layup) return lbl + " (" + sh.carry_yd + " carry) layup short of green — " + yd + " yd exceeds reach";
        return lbl + " (" + sh.carry_yd + " carry) for " + yd + " yd" + fcTxt + clear(sh);
      }
      return lbl + " (" + sh.carry_yd + " carry) " + (sh.layup_reason || "layup") + fcTxt + clear(sh);
    });
    out.push({k:"Next", v:cleanCue("", rest.join(" → ") + ".")});
  }
  return out;
}

let holeMapObserver=null;
function fitHoleMaps(){
  document.querySelectorAll(".hole-photo > svg.hole-svg-wide").forEach(svg=>{
    const box=svg.parentElement;
    const w=box.clientWidth,h=box.clientHeight;
    if(!w || !h)return;
    const aspect=w/h;
    let vw,vh,cx=360,cy=520;
    if(aspect>=720/1040){vh=1040;vw=vh*aspect;}
    else{vw=720;vh=vw/aspect;}

    // Trim unused padding above the green and below the tee, retaining every route and label.
    const content=svg.querySelectorAll(".green-poly,.green-ring,.tee-dot,.land-dot,.zone,.fade-line,.approach,.hz-call,.hz-dot");
    if(content.length){
      let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
      content.forEach(el=>{
        if(el.classList.contains("zone")){
          const x=+el.getAttribute("cx"),y=+el.getAttribute("cy");
          const r=Math.max(+el.getAttribute("rx"),+el.getAttribute("ry"));
          x0=Math.min(x0,x-r);x1=Math.max(x1,x+r);y0=Math.min(y0,y-r);y1=Math.max(y1,y+r);
        }else{
          const b=el.getBBox();
          x0=Math.min(x0,b.x);x1=Math.max(x1,b.x+b.width);
          y0=Math.min(y0,b.y);y1=Math.max(y1,b.y+b.height);
        }
      });
      if(Number.isFinite(x0)&&Number.isFinite(y0)){
        x0-=16;x1+=16;y0-=20;y1-=0;y1+=40;
        const needW=Math.max(x1-x0,(y1-y0)*aspect);
        if(needW<vw){
          vw=needW;vh=vw/aspect;
          cx=(x0+x1)/2;cy=(y0+y1)/2;
        }
        // Keep the viewport inside the available aerial wherever its dimensions allow.
        if(vw<=1040)cx=Math.max(-160+vw/2,Math.min(880-vw/2,cx));
        else cx=360;
        if(vh<=1040)cy=Math.max(vh/2,Math.min(1040-vh/2,cy));
        else cy=520;
      }
    }
    svg.setAttribute("viewBox",[cx-vw/2,cy-vh/2,vw,vh].map(v=>Math.round(v*100)/100).join(" "));
    const credit=box.querySelector(".hole-credit");
    if(credit){
      const br=box.getBoundingClientRect();
      const obstacles=[...svg.querySelectorAll(".tee-dot,.green-ring,.green-poly,.land-dot,.hz-call")].map(e=>e.getBoundingClientRect());
      const corners=[["bottom","right"],["bottom","left"],["top","left"],["top","right"]];
      for(const [vertical,horizontal] of corners){
        credit.style.top=vertical==="top"?"8px":"auto";
        credit.style.bottom=vertical==="bottom"?"8px":"auto";
        credit.style.left=horizontal==="left"?"12px":"auto";
        credit.style.right=horizontal==="right"?"12px":"auto";
        const c=credit.getBoundingClientRect();
        if(!obstacles.some(o=>Math.min(c.right+3,o.right)>Math.max(c.left-3,o.left)&&Math.min(c.bottom+3,o.bottom)>Math.max(c.top-3,o.top)))break;
      }
    }
  });
}
window.addEventListener("resize",fitHoleMaps);

function replanFromYd(yd){
  const n = Math.round(Number(yd));
  if (!Number.isFinite(n) || n < 15 || n > 340) return '<div id="replan-slot"></div>';
  const bag = resolvedBag(data().shots);
  const pick = pickApproachFromBag(n, bag);
  const cl = pick.club;
  if (pick.layup){
    const rem = Math.max(0, n - cl.total);
    const nextPick = pickApproachFromBag(rem, bag);
    return '<div class="replan-out" id="replan-out"><b>Lay up with ' + esc(cl.name) + ' · ' + cl.carry + ' yd carry</b> (' + cl.total + ' total · ' + esc(cl.source_label) + ')'
      + '<span class="replan-sub">' + n + ' yd exceeds full-swing reach — leaves ' + rem + ' yd (' + esc(nextPick.partial_label) + ') into the green. Start right-center and let your fade finish center fairway.</span></div>';
  }
  const carryShow = pick.partial ? n : cl.carry;
  const totalShow = pick.partial ? n : cl.total;
  const cue = pick.partial
    ? "Smooth tempo to the center of the green; avoid pulling it left."
    : "Start right-center and let your stock lefty fade settle middle (keeps your left miss safe).";
  return '<div class="replan-out" id="replan-out"><b>Hit ' + esc(pick.partial_label) + ' · ' + carryShow + ' yd carry</b> (' + totalShow + ' total · ' + esc(cl.source_label) + ')'
    + '<span class="replan-sub">From ' + n + ' yd out — ' + cue + '</span></div>';
}

function roundView(){
  const c = roundCourse(), h = roundHole(), hole = c.holes[h - 1], tee = c.thad_tee || "White";
  const yards = hole.yards[tee] ?? hole.yards.White;
  const rec = recommendedClubForHole(hole, yards);
  const cues = holeCues(hole, yards);
  const unverified = !rec.plan || !rec.plan.verified;
  const leadTitle = rec.hasRec ? ((rec.clubName || rec.club) + " · " + rec.carry + ' yd carry') : "Hole map unverified";
  const leadSub = rec.detail;
  const routeYd = rec.plan && rec.plan.route_yd ? rec.plan.route_yd : yards;
  const routeGap = routeYd - yards;
  const gapNote = Math.abs(routeGap) > 3
    ? '<p class="route-gap-note">Playing line: ' + routeYd + ' yd (' + (routeGap > 0 ? '+' : '') + routeGap + ' yd vs ' + yards + ' yd scorecard around the fairway curve)</p>'
    : '';
  const rpVal = ui.replanYd || "";
  const replanHtml = '<div class="replan-bar">'
    + '<label for="replan-yd">I’m at</label>'
    + '<input id="replan-yd" class="replan-in" type="number" inputmode="numeric" min="15" max="340" placeholder="___" value="' + esc(rpVal) + '" aria-label="Rangefinder distance in yards">'
    + '<span class="replan-unit">yd</span>'
    + (rpVal ? '<button type="button" class="replan-clr" data-a="replan-clear">Reset</button>' : '<span class="replan-unit" style="margin-left:auto">Laser re-plan</span>')
    + '</div>'
    + (rpVal ? replanFromYd(rpVal) : '<div id="replan-slot"></div>');

  return '<div class="round-top">'
    + '<button class="hole-pill" data-a="hole-picker" aria-label="Change course or hole">' + esc(c.short) + ' · Hole ' + h + ' ▾</button>'
    + '<div class="round-meta">' + (unverified ? '<span class="approx-pill">Unverified</span>' : '') + '<span class="round-meta-txt">Par ' + hole.par + ' · ' + yards + ' yd</span>'
    + '<button class="icon-pill" data-a="yardages" type="button">Bag</button></div></div>'
    + '<section class="hole-stage" id="hole-stage">'
    + holeDiagramSVG(hole, yards)
    + '<div class="hole-foot">'
    + '<button class="club-banner" style="width:100%;text-align:left" data-a="yardages"><div><b class="shot-lead">' + esc(leadTitle) + '</b><span>' + esc(leadSub) + '</span></div>' + CHEV + '</button>'
    + gapNote
    + (cues.length ? '<div class="cue-list">' + cues.map(x => { const v=cleanCue(x.k,x.v); return '<p class="cue-row">' + (x.k ? '<b>' + esc(x.k) + ':</b> ' : '') + esc(v) + '</p>'; }).join("") + '</div>' : '')
    + replanHtml
    + '</div></section>'
    + '<div class="hole-nav" role="navigation" aria-label="Change hole">'
    + '<button class="hole-nav-btn" data-a="prev-hole" aria-label="Previous hole"' + (h <= 1 ? ' disabled' : '') + '>‹ Prev</button>'
    + '<span class="hole-nav-pos">Hole ' + h + ' of 18</span>'
    + '<button class="hole-nav-btn" data-a="next-hole" aria-label="Next hole"' + (h >= 18 ? ' disabled' : '') + '>Next ›</button>'
    + '</div>';
}

function holePickerSheet(){
  const c = roundCourse(), cid = courseId(), h = roundHole();
  return sheetBar("Choose Course & Hole") + '<div class="sbody">'
    + '<div class="lens" role="group" aria-label="Course">'
    + [["beau_chene_magnolia","Magnolia"],["beau_chene_oak","Oak"]].map(([v, l]) => '<button data-a="course" data-v="' + v + '" class="' + (cid === v ? "on" : "") + '">' + l + '</button>').join("")
    + '</div>'
    + '<div class="hpicker-grid">'
    + c.holes.map(x => '<button data-a="pick-hole" data-v="' + x.hole + '" class="' + (x.hole === h ? "on" : "") + '">' + x.hole + '</button>').join("")
    + '</div></div>';
}

/* ---------- PROGRESS: Stats ---------- */
function leakCard(d, inStats){
  const lk = computePrimaryLeak(d), rk = lk.ranking, top = lk.top;
  if (!lk.hasSample) return inStats ? "" : '<button class="card cta-row" data-a="goto" data-v="stats"><span>Log a round or Mevo shots to pinpoint your #1 leak</span>' + CHEV + '</button>';
  if (!top) return "";
  const isLock = lk.loop.decision === "COACH_LOCK";
  const lead = top.drills && top.drills[0];
  const raw = rk.n_rounds ? areaRaw(lk, top.area) : null;
  const blendRow = rk.areas.find(a => a.id === top.area);
  const blendVal = (rk.n_rounds && blendRow && blendRow.blended > 0) ? -blendRow.blended : null;
  const srcNote = rk.n_rounds ? (AREA_N[top.area] || "Area") + " · " + (rk.estimate ? "estimated from scorecard" : "True SG (" + rk.sources.map(sourceName).join(", ") + ")") : "Pattern in your Mevo shots. Log a round to size it.";
  const val = raw != null ? '<div class="leak-v ' + sgClass(raw) + '"><b>' + fmtSG2(raw) + '</b><span>strokes / round</span></div>' : "";
  const body = '<div class="grow"><p class="eyebrow">' + (isLock ? "Instructor Priority" : "#1 Focus · vs " + GOAL() + " handicap") + '</p>'
    + '<p class="leak-t" data-leak="' + esc(top.id) + '">' + esc(top.title) + '</p>'
    + (inStats ? (raw == null ? '<p class="muted small">' + esc(srcNote) + '</p>' : '') + '<span class="badge ' + confClass(rk.confidence) + '">' + esc(confText(rk)) + '</span>' : '<p class="muted small">' + esc(srcNote) + '</p>') + '</div>' + val;
  if (!inStats) return '<button class="card leak" data-a="goto" data-v="stats">' + body + '</button>';
  let verdict = "";
  const whyLine = '<p class="small mt8"><b>Why this focus:</b> ' + esc(whyThisDrill(d, lk, null)) + '</p>';
  if (d.rounds.length){
    const tr = CI.trajectory(d.rounds, D.insights.constants);
    const first = d.rounds[0].score, last = d.rounds[d.rounds.length - 1].score, delta = last - first;
    const trendTxt = d.rounds.length >= 2
      ? (delta < 0 ? "Scores improving: " + MINUS + Math.abs(delta).toFixed(1) + " over " + roundsN(d.rounds.length) + " (" + first + " → " + last + ")" : delta > 0 ? "Scores up slightly: +" + delta.toFixed(1) + " over " + roundsN(d.rounds.length) + " (" + first + " → " + last + ")" : "Scores steady at " + last)
      : "Starting score: " + last;
    const hcpTxt = d.rounds.length < 5
      ? "Early read (handicap estimate starts at 5 rounds)."
      : "Est. " + tr.est_index.toFixed(1) + " handicap (" + tr.to_15.toFixed(1) + " from 15.0).";
    verdict = whyLine + '<p class="small mt8"><b>Am I improving?</b> ' + esc(trendTxt) + ' · ' + esc(hcpTxt) + '</p>';
  } else {
    verdict = whyLine;
  }
  return '<section class="card leak leak-detail"><div class="rowb leak-main">' + body + '</div>' + verdict + '</section>'
    + (lead ? '<button class="row-link" data-a="drill" data-v="' + esc(lead) + '"><span>Fix it: ' + esc(plainDrillName(lead)) + '</span>' + CHEV + '</button>' : '');
}
function sgBars(d){
  const lk = computePrimaryLeak(d), sg = lk.sg, rk = lk.ranking;
  const max = Math.max(2, ...sg.categories.map(c => Math.abs(c.sg || 0)));
  const label = sg.estimate ? "Estimated from scorecard" : "Strokes Gained · " + sg.sources.map(sourceName).join(", ");
  const focus = rk.areas.find(a => a.id === (lk.top && lk.top.area)) || rk.areas[0];
  const extras = (sg.stats && sg.stats.penalties != null ? " · " + sg.stats.penalties + " penalties/round" : "") + (sg.stats && sg.stats.blowups != null ? " · " + sg.stats.blowups + " doubles+/round" : "");
  const est = focus ? (focus.blended > 0 ? -focus.blended : 0) : null;
  const sgSum = +(sg.categories.reduce((acc, c) => acc + (c.sg || 0), 0)).toFixed(2);
  const trG = d.rounds.length ? CI.trajectory(d.rounds, D.insights.constants) : null;
  const targetSc = trG ? trG.goal_9_score : 82;
  const avgSc = (sg.stats && sg.stats.score) || (trG && trG.avg_score);
  const scoreDiff = avgSc != null ? +(-(avgSc - targetSc)).toFixed(2) : null;
  const otherDiff = scoreDiff != null ? +(scoreDiff - sgSum).toFixed(2) : null;
  const recon = scoreDiff != null
    ? '<details class="fold mt12"><summary><span class="small"><b>How this is calculated</b></span>' + CHEV + '</summary>'
      + '<div class="sg-recon"><div><span>4 categories total</span><b>' + fmtSG(sgSum) + '</b></div>'
      + (Math.abs(otherDiff) >= 0.05 ? '<div><span>Course difficulty &amp; rounding (rating/slope)</span><b>' + fmtSG(otherDiff) + '</b></div>' : '')
      + '<div class="sg-recon-tot"><span>Avg (' + Number(avgSc).toFixed(1) + ') vs 9-hcp target (' + Number(targetSc).toFixed(1) + ')</span><b>' + fmtSG(scoreDiff) + '</b></div></div>'
      + '<p class="small muted mt8">Baseline: a 9-handicap golfer shooting ~82 on a standard par-72 course (rating 72.0). Beau Chene plays harder than 72.0, which accounts for the course difficulty line. Penalties' + (sg.stats && sg.stats.penalties != null ? ' (' + sg.stats.penalties + '/rd)' : '') + ' are already counted inside Driving and Approach SG above.</p></details>'
    : '';
  // Compute honest uncertainty (+/- SE) from synced round scores when n >= 2
  const rScores = (d.rounds || []).map(r => Number(r.score)).filter(x => Number.isFinite(x));
  let uncTxt = "Wide range until 5+ rounds";
  if (rScores.length >= 2){
    const mean = rScores.reduce((a, b) => a + b, 0) / rScores.length;
    const variance = rScores.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / (rScores.length - 1);
    const se = Math.sqrt(variance / rScores.length);
    uncTxt = "±" + se.toFixed(1) + " shots/rd SE (" + roundsN(rScores.length) + (rScores.length < 5 ? " · early sample" : "") + ")";
  }
  const isExample = preview || (S.arccos && S.arccos.synthetic);
  const allNeg = sg.categories.every(c => (c.sg || 0) <= 0);
  const totRow = '<div class="sg-total-row"><div><span class="sg-tot-lbl">Total strokes gained' + (isExample ? ' · Example data' : '') + '</span><span class="sg-tot-unc">' + esc(uncTxt) + '</span></div><b class="sg-tot-val ' + sgClass(sgSum) + '">' + fmtSG2(sgSum) + '</b></div>';
  return '<section class="card sg-card' + (allNeg ? ' sg-neg-only' : '') + '"><h3>Strokes gained vs ' + GOAL() + ' handicap</h3>'
    + '<p class="sg-explain">Compares each part of your game to a ' + GOAL() + '-handicap golfer — negative numbers show where you lose shots each round.</p>'
    + totRow
    + (allNeg
      ? '<div class="sg-axis-neg" aria-hidden="true"><span></span><div><span>0</span><span>Lost per round</span></div><span></span></div>'
      : '<div class="sg-axis" aria-hidden="true"><span></span><div><span>Lost</span><span>Gained</span></div><span></span></div>')
    + sg.categories.map(c => {
      const v = c.sg;
      if (allNeg){
        const w = Math.min(100, Math.abs(v || 0) / max * 100);
        return '<div class="sg" data-area="' + esc(c.id) + '"><span>' + esc(c.name) + '</span><div class="track"><i class="neg" style="width:' + w + '%"></i></div><b class="' + sgClass(v) + '">' + fmtSG2(v) + '</b></div>';
      }
      const w = Math.min(50, Math.abs(v || 0) / max * 50);
      return '<div class="sg" data-area="' + esc(c.id) + '"><span>' + esc(c.name) + '</span><div class="track"><i class="' + (v < 0 ? "neg" : "pos") + '" style="width:' + w + '%;' + (v < 0 ? "right:50%" : "left:50%") + '"></i></div><b class="' + sgClass(v) + '">' + fmtSG2(v) + '</b></div>';
    }).join("")
    + recon
    + (rk.hysteresis_held ? '<p class="small muted mt8">Holding your current focus until ' + rk.hysteresis_min_rounds + '+ rounds confirm a new priority.</p>' : '')
    + '</section>';
}
function simsCard(d){
  const sims = (d.loop && d.loop.sims) || [];
  if (!sims.length) return "";
  return '<section class="card"><div class="rowb"><h3>6-Hole Projector Sims</h3></div>'
    + sims.slice(-3).reverse().map(sm => '<div class="logrow"><span><b>' + short(sm.date) + '</b> · ' + esc((D.courses[sm.course_id] || {}).short || "Beau Chene") + '</span><span class="small"><b>' + sm.hit_pct + '%</b> hits · ' + sm.penalties + ' pen · ' + fmtPar(sm.to_par) + '</span></div>').join("")
    + '<button class="row-link" data-a="sim"><span>+ New 6-hole sim</span>' + CHEV + '</button></section>';
}
function dispClubs(avail){
  const cur = (S.ins.disp || []).filter(c => avail.includes(c));
  if (cur.length) return cur;
  const pick = ["Dr","7i"].filter(c => avail.includes(c));
  return pick.length ? pick : avail.slice(0, 2);
}
function dispersionCard(d){
  const res = CI.dispersion(d.shots, D.insights.constants);
  const avail = CI.CLUB_ORDER.filter(c => res.clubs && res.clubs[c]);
  if (!avail.length) return "";
  const picked = dispClubs(avail);
  let pts = []; picked.forEach(c => { (res.clubs[c].points || []).forEach(p => pts.push(p)); });
  const xm = Math.max(25, ...pts.map(p => Math.abs(p[0]) + 6)), y0 = Math.max(0, Math.min(...pts.map(p => p[1])) - 15), y1 = Math.max(y0 + 40, ...pts.map(p => p[1]) + 15);
  const W = 320, H = 228, L = 34, R = 12, T = 10, B = 42, pw = W - L - R, ph = H - T - B;
  const X = x => L + (xm - x) / (2 * xm) * pw, Y = y => T + (y1 - y) / Math.max(1, y1 - y0) * ph, cx = X(0);
  const cols = ["#0D2B1E", "#C89A3E"];
  const chips = avail.map(c => '<button data-a="disp" data-v="' + esc(c) + '" class="' + (picked.includes(c) ? "on" : "") + '">' + esc(c) + '</button>').join("");
  let shapes = "";
  picked.forEach((c, idx) => {
    const g = res.clubs[c], col = cols[idx % cols.length];
    if (g.ellipse){
      const e = g.ellipse, rx = e.rx / (2 * xm) * pw, ry = e.ry / Math.max(1, y1 - y0) * ph;
      shapes += '<ellipse cx="' + X(e.cx).toFixed(1) + '" cy="' + Y(e.cy).toFixed(1) + '" rx="' + rx.toFixed(1) + '" ry="' + ry.toFixed(1) + '" transform="rotate(' + (-e.angle).toFixed(1) + ' ' + X(e.cx).toFixed(1) + ' ' + Y(e.cy).toFixed(1) + ')" fill="' + col + '" fill-opacity=".14" stroke="' + col + '" stroke-width="1.5"/>';
    }
    (g.points || []).forEach(p => { shapes += '<circle cx="' + X(p[0]).toFixed(1) + '" cy="' + Y(p[1]).toFixed(1) + '" r="3" fill="' + col + '"/>'; });
  });
  return '<details class="card fold"><summary><b>Shot dispersion</b><span class="small muted">' + avail.length + ' clubs · ← Left = slice</span>' + CHEV + '</summary>'
    + '<div class="chips mt8">' + chips + '</div>'
    + '<svg class="disp" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Shot dispersion chart">'
    + '<line x1="' + cx.toFixed(1) + '" y1="' + T + '" x2="' + cx.toFixed(1) + '" y2="' + (H - B) + '" stroke="#D9D3C7" stroke-dasharray="3 3"/>'
    + shapes
    + '<text x="' + L + '" y="' + (H - 12) + '" font-size="11" fill="#6B6A65">← Left (slice)</text>'
    + '<text x="' + (W - R) + '" y="' + (H - 12) + '" font-size="11" fill="#6B6A65" text-anchor="end">Right (hook) →</text></svg></details>';
}
function bagDetails(d){
  const res = CI.smartDistances(d.shots, 0, D.insights.constants);
  if (!res.clubs.length) return "";
  return '<details class="card fold"><summary><b>Club distances</b><span class="small muted">' + res.clubs.length + ' clubs</span>' + CHEV + '</summary><table><thead><tr><th>Club</th><th>Avg carry</th><th>Shots</th></tr></thead><tbody>'
    + res.clubs.map(c => '<tr><td><b>' + esc(c.club) + '</b></td><td>' + Math.round(c.carry) + ' yd</td><td>' + c.n + (c.n < 10 ? ' <span class="est-tag">Early est.</span>' : '') + '</td></tr>').join("") + '</tbody></table>'
    + '<button class="btn line full mt8" data-a="yardages">Open full yardage card</button></details>';
}
function loggedRounds(d){
  const rs = (d && d.rounds) || [];
  if (!rs.length) return "";
  const bench = D.insights.constants.targets["10"], vals = D.insights.constants.values;
  return '<section class="card"><div class="rowb"><h3>Round history</h3><span class="small muted">' + rs.length + ' round' + (rs.length === 1 ? '' : 's') + (preview ? ' · Example' : '') + '</span></div>'
    + rs.slice().reverse().map(r => {
      const nr = CI.normalizeRound(r);
      const sg = nr.sg || CI.roundSg(nr, bench, vals)[0];
      const src = sourceName(nr.source);
      const cname = (D.courses[r.course_id] || {}).short || r.course_name || "";
      const delBtn = preview ? "" : '<button class="rhist-del" data-a="delround" data-v="' + esc(r.id) + '" aria-label="Delete round">Delete</button>';
      return '<div class="rhist-row"><div class="rhist-top"><span class="rhist-meta"><b>' + short(r.date) + '</b>' + (cname ? ' · ' + esc(cname) : '') + ' · <b>' + r.score + '</b>'
        + ' <span class="rhist-src' + (nr.source === "arccos" ? " arccos" : "") + '">' + esc(src) + '</span></span>' + delBtn + '</div>'
        + '<div class="rhist-sg"><span>Drive<b class="' + sgClass(sg.driving) + '">' + fmtSG(sg.driving) + '</b></span>'
        + '<span>Appr<b class="' + sgClass(sg.approach) + '">' + fmtSG(sg.approach) + '</b></span>'
        + '<span>Short<b class="' + sgClass(sg.short_game) + '">' + fmtSG(sg.short_game) + '</b></span>'
        + '<span>Putt<b class="' + sgClass(sg.putting) + '">' + fmtSG(sg.putting) + '</b></span></div></div>';
    }).join("") + '</section>';
}

function trajectoryCard(d){
  if (!d.rounds.length) return "";
  const tr = CI.trajectory(d.rounds, D.insights.constants);
  const pts = tr.points;
  const maxS = Math.max(100, ...pts.map(p => p.score + 2)), minS = Math.min(80, ...pts.map(p => p.score - 2));
  const yOf = s => Math.round(18 + (maxS - s) / Math.max(1, maxS - minS) * 76);
  const xOf = i => pts.length <= 1 ? 105 : Math.round(22 + i * (174 / (pts.length - 1)));
  const poly = pts.map((p, i) => xOf(i) + "," + yOf(p.score)).join(" ");
  const y15 = yOf(tr.milestone_15_score), y9 = yOf(tr.goal_9_score);
  const svg = '<svg class="traj-svg" viewBox="0 0 320 116" role="img" aria-label="Score trend toward 15 and 9 handicap">'
    + '<line x1="16" y1="' + y15 + '" x2="206" y2="' + y15 + '" stroke="#C89A3E" stroke-dasharray="4 3" stroke-width="1.2"/>'
    + '<text x="212" y="' + (y15 + 4) + '" text-anchor="start" font-size="11.5" font-weight="600" fill="#8C6A22">15 hcp (' + tr.milestone_15_score + ')</text>'
    + '<line x1="16" y1="' + y9 + '" x2="206" y2="' + y9 + '" stroke="#1D7A4C" stroke-dasharray="4 3" stroke-width="1.2"/>'
    + '<text x="212" y="' + (y9 + 4) + '" text-anchor="start" font-size="11.5" font-weight="600" fill="#1D7A4C">9 hcp (' + tr.goal_9_score + ')</text>'
    + (pts.length > 1 ? '<polyline fill="none" stroke="#0D2B1E" stroke-width="2.4" points="' + poly + '"/>' : '')
    + pts.map((p, i) => '<circle cx="' + xOf(i) + '" cy="' + yOf(p.score) + '" r="4" fill="#0D2B1E"/>'
      + '<text x="' + xOf(i) + '" y="' + Math.max(12, yOf(p.score) - 8) + '" text-anchor="middle" font-size="11.5" font-weight="700" fill="#0D2B1E">' + Math.round(p.score) + '</text>').join("")
    + '</svg>';
  const paretoColors = ["#C4493D","#C89A3E","#1C513A","#8C968F"];
  const pBar = '<div class="pareto-bar" aria-label="Strokes lost share">' + tr.pareto.filter(x => x.share_pct > 0).map((x, i) => '<i style="width:' + x.share_pct + '%;background:' + paretoColors[i % 4] + '" title="' + esc(x.name) + ' ' + x.share_pct + '%"></i>').join("") + '</div>';
  const pLeg = '<div class="pareto-leg">' + tr.pareto.map((x, i) => '<span><b style="color:' + paretoColors[i % 4] + '">●</b> ' + esc(x.name) + ' ' + x.share_pct + '%</span>').join("") + '</div>';
  const sub = d.rounds.length < 5
    ? 'Early read (' + roundsN(d.rounds.length) + ') · Avg ' + tr.avg_score.toFixed(1) + ' · handicap estimate unlocks at 5 rounds'
    : 'Avg ' + tr.avg_score.toFixed(1) + ' (est. ' + tr.est_index.toFixed(1) + ' handicap) · ' + tr.to_15.toFixed(1) + ' strokes from 15.0 · ' + tr.to_9.toFixed(1) + ' from 9.0';
  return '<section class="card"><h3>Score trend &amp; where strokes go</h3>'
    + '<p class="small muted">' + sub + '</p>'
    + svg + '<p class="small mt8"><b>Your top 2 areas = ' + tr.top2_share_pct + '% of your strokes lost</b></p>' + pBar + pLeg + '</section>';
}
function fusionCard(d){
  const fu = CI.diagnosticFusion(d.rounds, d.taps, d.shots, D.insights.constants);
  if (fu.status === "none") return "";
  const badgeCls = fu.status === "confirmed" ? "conf-hi" : fu.status === "divergent" ? "conf-mid" : "conf-lo";
  const badgeLbl = fu.status === "confirmed" ? "Range = Course" : fu.status === "divergent" ? "Range ≠ Course" : "Building";
  const smHtml = fu.smash.length
    ? '<table class="mt8"><thead><tr><th>Club</th><th>Smash</th><th>Target</th><th>Shots</th></tr></thead><tbody>'
      + fu.smash.map(s => '<tr><td>' + esc(s.club) + '</td><td><b>' + s.smash.toFixed(2) + '</b></td><td>' + s.target.toFixed(2) + '</td><td>' + s.n + '</td></tr>').join("") + '</tbody></table>'
    : '<p class="small muted mt8">Import Mevo ball + club speed to track smash factor (target 1.45 Dr / 1.32 7i).</p>';
  return '<details class="card fold"><summary><b>Range vs. Course check</b><span class="badge ' + badgeCls + '">' + badgeLbl + '</span>' + CHEV + '</summary>'
    + '<p class="small mt8">' + esc(fu.summary) + '</p>' + smHtml + '</details>';
}
function yardageSheet(){
  const d = data();
  const bag = resolvedBag(d.shots);
  const measured = bag.filter(c => c.n > 0);
  const display = measured.length ? bag : bag;
  const c = roundCourse(), h = roundHole(), hole = c.holes[h - 1], tee = c.thad_tee || "White";
  const yards = hole.yards[tee] ?? hole.yards.White;
  const rec = recommendedClubForHole(hole, yards);
  const recCard = '<section class="yard-hero"><p class="eyebrow">For ' + esc(c.short) + ' Hole ' + h + ' · ' + yards + ' yd · Par ' + hole.par + '</p>'
    + '<p class="yard-hero-club">' + esc(fullClubName(rec.club)) + (rec.hasRec ? ' · ' + rec.carry + ' yd carry' : '') + '</p>'
    + '<p class="yard-hero-detail">' + esc(rec.hasRec ? rec.detail : rec.detail) + '</p></section>';
  const rows = '<table class="yard-tbl"><thead><tr><th>Club</th><th>Carry</th><th>Total</th><th>Source</th></tr></thead><tbody>'
    + display.map(cl => {
      const est = cl.personal && cl.n < 10 ? '<span class="est-tag">Early</span>' : (!cl.personal ? '<span class="est-tag">Est.</span>' : '');
      const srcTxt = cl.personal ? cl.source_label : (cl.smoothed ? 'Smoothed est.' : (cl.n > 0 ? (cl.n + ' shots (<5)') : '23-hcp est.'));
      return '<tr data-club="' + esc(cl.club) + '" data-carry="' + cl.carry + '" data-total="' + cl.total + '"><td><span class="club-cell"><b>' + esc(cl.club) + '</b>' + est + '</span></td><td class="yard-num">' + cl.carry + ' yd</td><td class="yard-num">' + cl.total + ' yd</td><td class="yard-src">' + esc(srcTxt) + '</td></tr>';
    }).join("") + '</tbody></table>'
    + '<p class="small muted mt8">Single yardage table used on every hole map and plan. Early = 5–9 logged shots. Est. = typical 23-hcp estimate, smoothed between your measured clubs so gaps stay monotonic.</p>';
  const spreadList = (measured.length ? measured : bag.slice(0, 6));
  const spreadCard = '<section class="card mt12"><h3>Carry spread (for hazard clearance)</h3><p class="small muted mt4">Caddie tests your full left-skewed spread against water, bunkers, and trees before choosing a club.</p>'
    + '<div class="spread-list mt8">' + spreadList.map(cl => {
      const lo = Math.max(60, cl.carry - cl.spread), hi = Math.min(270, cl.carry + cl.spread);
      const leftPct = Math.round(((lo - 60) / 210) * 100), widthPct = Math.max(8, Math.round(((hi - lo) / 210) * 100));
      return '<div class="spread-row"><b>' + esc(cl.club) + '</b><div class="spread-track"><i style="left:' + leftPct + '%;width:' + widthPct + '%"></i></div><span>' + lo + '–' + hi + ' yd</span></div>';
    }).join("") + '</div></section>';
  return sheetBar("Club Yardages") + '<div class="sbody">' + recCard + '<section class="card">' + rows + '</section>' + spreadCard + '</div>';
}

function statsView(){
  const d = data(), has = d.rounds.length || d.shots.length, ar = arccosStatus();
  if (!has){
    return '<section class="stat-hero photo"><img class="stat-hero-img" src="./images/hero-fairway.jpg" alt="" width="780" height="900"><p class="eyebrow">Your progress</p><div class="big-num empty-num mt4">Your first round</div>'
      + '<p class="big-sub">Sign in to Arccos and your rounds sync automatically — no manual scorekeeping.</p>'
      + '<button class="btn brass full mt12" data-a="connect-arccos">Sign in to Arccos</button>'
      + '<p class="privacy-note">Your login stays on your own computer and is only used to download your rounds.</p>'
      + '<button class="btn line full mt8" data-a="loground">Or add a round manually</button></section>'
      + '<section class="card mt12"><p class="eyebrow">Once connected</p><p class="small muted mt4">Caddie compares your Driving, Approach, Short Game, and Putting against a 9-handicap baseline and picks one focus for the week.</p></section>';
  }
  const lk = computePrimaryLeak(d), tr = d.rounds.length ? CI.trajectory(d.rounds, D.insights.constants) : null;
  const diag = diagnoseLeak(d, lk);
  const bigVal = tr ? tr.avg_score.toFixed(1) : (d.shots.length + " shots");
  const subLine = tr ? trendSentence(d) : "Mevo shots logged — sign in to Arccos to add course rounds.";
  const circ = 2 * Math.PI * 26;
  const progPct = tr ? Math.max(0.08, Math.min(1, (105 - tr.avg_score) / (105 - 82))) : 0.12;
  const hero = '<section class="stat-hero photo compact-hero"><img class="stat-hero-img" src="./images/hero-fairway.jpg" alt="" width="780" height="900"><div class="stat-hero-top"><div><span class="eyebrow">' + (tr ? (d.rounds.length < 5 ? 'Early average · ' + roundsN(d.rounds.length) : 'Scoring average · ' + roundsN(d.rounds.length)) : 'Launch monitor') + '</span>'
    + '<div class="big-num mt4">' + esc(bigVal) + '</div></div>'
    + '<div class="goal-ring-box"><div class="ring-wrap"><svg class="ring-svg" viewBox="0 0 64 64" aria-hidden="true"><circle class="ring-bg" cx="32" cy="32" r="26"/><circle class="ring-fg" cx="32" cy="32" r="26" stroke-dasharray="' + circ.toFixed(1) + '" stroke-dashoffset="' + (circ * (1 - progPct)).toFixed(1) + '"/></svg><span class="ring-num">→9</span></div><span class="goal-cap">Goal: 9 hcp</span></div></div>'
    + '<p class="big-sub">' + esc(subLine) + '</p></section>';

  const sgDirect = d.rounds.length ? sgBars(d) : "";

  const focusCard = '<section class="focus-pill-card"><span class="eyebrow">What’s next</span>'
    + '<h3>' + esc(diag.label) + '</h3>'
    + '<p>' + esc(diag.status === "diagnostic" ? "Approaches are your biggest loss. A 10-shot check will pinpoint why." : diag.line) + '</p>'
    + '<button class="btn full" data-a="drill" data-v="' + esc(diag.drillId) + '">Open ' + (diag.status === "diagnostic" ? "diagnostic" : "drill") + '</button></section>';

  const breakdown = '<details class="card fold breakdown-fold"><summary><div><b class="fold-title">Rounds &amp; bag details</b><span class="fold-sub">Trend chart, round history &amp; club summary</span></div>' + CHEV + '</summary>'
    + '<div class="mt12">'
    + (d.rounds.length ? trajectoryCard(d) : "")
    + loggedRounds(d) + fusionCard(d) + bagDetails(d)
    + '</div></details>';

  return hero + sgDirect + focusCard + breakdown;
}

/* ---------- PROGRESS: Drills ---------- */
const FILTERS = [["you","For you"],["driving","Driver"],["approach","Irons"],["short","Short game"],["putting","Putting"],["video","With clip"],["all","All"]];
function areaOfDrill(d){
  const k = CD.kindFor(d);
  if (["read","lag","mirror"].includes(k)) return "putting";
  if (k === "chip") return "short";
  if (["driver","speed","face","gate","path","pathHook"].includes(k)) return "driving";
  return "approach";
}
function forYou(){
  const out = []; sessions().forEach(s => [s.drill1, s.drill2].forEach(id => { if (!out.includes(id)) out.push(id); }));
  const t = computePrimaryLeak(data()).top; if (t && t.drills) t.drills.forEach(id => { if (!out.includes(id)) out.push(id); });
  return out;
}
function drillRows(){
  const q = ui.q.trim().toLowerCase();
  const dObj = data(), lk = computePrimaryLeak(dObj), diag = diagnoseLeak(dObj, lk);
  const preDiag = (diag.status === "baseline" || diag.status === "diagnostic");
  let list;
  if (q) list = D.drills.filter(d => (d.drill_name + " " + plainDrillName(d.id) + " " + d.fault_name).toLowerCase().includes(q));
  else if (ui.filt === "you") list = forYou().slice(0, 3).map(drillById).filter(Boolean);
  else if (ui.filt === "video") list = D.drills.filter(d => VIDEOS[d.id]);
  else if (ui.filt === "all") list = D.drills;
  else list = D.drills.filter(d => areaOfDrill(d) === ui.filt);
  if (!q && ui.filt === "you" && preDiag){
    return '<button class="drow diag-only" data-a="session" data-v="1"><span class="gl">' + CD.glyph("iron") + '</span><span class="dn"><b>' + esc(diag.label) + ' <span class="est-tag today-tag">Start here</span></b><span>Run this 10-shot check first so Caddie unlocks drills tailored to your miss</span></span>' + CHEV + '</button>'
      + '<p class="small muted mt8 pad-x">Once your diagnostic is complete, Caddie will prescribe specific drills here. You can also browse any category above.</p>';
  }
  const rowsHtml = list.map((d, idx) => '<button class="drow" data-a="drill" data-v="' + d.id + '"><span class="gl">' + CD.glyph(CD.kindFor(d)) + '</span><span class="dn"><b>' + esc(plainDrillName(d.id)) + (!preDiag && ui.filt === "you" && idx === 0 && !q ? ' <span class="est-tag today-tag">Today</span>' : '') + '</b><span>' + esc(plainDrillWhy(d)) + (VIDEOS[d.id] ? " · ▶ " + VIDEOS[d.id].dur : "") + '</span></span>' + CHEV + '</button>').join("");
  return rowsHtml || '<p class="small muted pad16">No drills match.</p>';
}
function drillsView(){
  const pills = [["you","For you"],["video","With video"],["driving","Driving"],["approach","Approach"],["short_game","Short game"],["putting","Putting"],["all","All"]];
  return '<div class="sec-head"><p class="eyebrow">Left-handed library</p><h2>Drills &amp; feels</h2><p class="small muted">Animated lefty cues · browse by category or start with your diagnostic</p></div>'
    + '<input class="search" id="dq" type="search" placeholder="Search drills or faults" value="' + esc(ui.q) + '" aria-label="Search drills">'
    + '<div class="chips chips-scroll" role="group" aria-label="Filter drills">' + pills.map(([v, l]) => '<button data-a="filt" data-v="' + v + '" class="' + (ui.filt === v ? "on" : "") + '">' + l + '</button>').join("") + '</div>'
    + '<div id="drows">' + drillRows() + '</div>';
}

/* ---------- PROGRESS: Plan (Coach Lock + Adaptive Loop + Weekly Sessions) ---------- */
function planView(){
  const d = data(), lk = computePrimaryLeak(d), list = sessions(), w = weekDone(), sn = season();
  const lock = (d.loop && d.loop.coach_lock) || {};
  const dem = PE().activeDemoted((d.loop && d.loop.demoted) || [], S.date);
  const coachCard = '<details class="card fold coach-card' + (lock.active ? ' is-locked' : '') + '"' + (lock.active ? ' open' : '') + '><summary><div><b class="fold-title">Coach Focus Lock</b><span class="small muted fold-sub">' + (lock.active ? esc(lock.priority_text || "Active") : "Lock one focus from your instructor") + '</span></div>'
    + (lock.active ? '<span class="badge lock">Locked</span>' : '') + CHEV + '</summary>'
    + '<label class="f mt8"><span>Instructor’s priority</span><input id="cl-text" type="text" placeholder="e.g. Forward low point on irons" value="' + esc(lock.priority_text || "") + '"></label>'
    + '<div class="two"><label class="f"><span>Focus area</span><select id="cl-area">'
    + Object.entries(AREA_N).map(([k, l]) => '<option value="' + k + '"' + (lock.priority_area === k ? " selected" : "") + '>' + l + '</option>').join("")
    + '</select></label><label class="f"><span>Next lesson</span><input id="cl-date" type="date" value="' + esc(lock.next_lesson_date || "") + '"></label></div>'
    + '<label class="f"><span>Assigned drill (optional)</span><select id="cl-drill"><option value="">Auto from area</option>'
    + D.drills.slice(0, 25).map(dr => '<option value="' + dr.id + '"' + (lock.drill_id === dr.id ? " selected" : "") + '>' + esc(clean(dr.drill_name)) + '</option>').join("")
    + '</select></label>'
    + '<div class="two"><button class="btn" data-a="savelock">' + (lock.active ? "Update Lock" : "Enable Lock") + '</button>'
    + (lock.active ? '<button class="btn line" data-a="unlock">Unlock</button>' : '<button class="btn line" data-a="packet">Lesson Packet</button>') + '</div></details>';

  const wkReason = lk.loop.decision === "KEEP" ? "Keep one focus at a time. Retest every two weeks." : loopReason(lk.loop);
  const wkCard = '<section class="card"><div class="rowb"><h3>' + (sn.pre ? "This week’s practice" : "Week " + sn.week) + '</h3><span class="small"><b>' + w.sessionsDone + ' of 3</b> sessions</span></div>'
    + '<p class="small muted">' + esc(wkReason) + '</p>'
    + lenPills()
    + list.map(s => '<button class="row-link" data-a="session" data-v="' + s.slot + '"><span class="dn"><b>Session ' + s.slot + ' · ' + esc(s.title) + '</b><span>' + esc(s.sub || (drillName(s.drill1) + ' · ' + friendlyCh((PE().CH(s.challenge) || {}).name))) + '</span></span><b class="small">' + doneCount(s.slot) + '/3 steps</b>' + CHEV + '</button>').join("")
    + '<button class="row-link mt8" data-a="sim"><span>6-hole indoor round</span>' + CHEV + '</button>'
    + '<button class="row-link" data-a="packet"><span>Coach lesson summary</span>' + CHEV + '</button></section>';
  const adaptive = "";

  const chapters = [["23 → 18","Stop the blow-ups",["Under 3 double bogeys or worse a round","1.5 penalty strokes a round or fewer","No more than one double chip every three rounds","Handicap 19.5 or lower and falling"]],
    ["18 → 14","Short game",["Three-putt on 4% of holes or fewer","Up and down 37% of the time","Handicap 15.0 or lower and falling"]],
    ["14 → 9","Precision",["Greens in regulation climbing","Stock yardages dialled on the Mevo","Handicap 9.9 or lower, then on to 9"]]];
  const hi = (D.player || {}).handicap_index_start ?? 23, now = hi > 18 ? 0 : hi > 14 ? 1 : 2;
  const road = '<details class="card fold"><summary><div><b class="fold-title">23 → 9 Roadmap</b><span class="small muted fold-sub">Three chapters</span></div>' + CHEV + '</summary><ol class="road">'
    + chapters.map((c,i) => '<li class="' + (i === now ? "cur" : "") + '"><p><b>' + c[0] + ' · ' + c[1] + '</b>' + (i === now ? '<span class="here">You are here</span>' : '') + '</p>' + (i === now ? '<ul>' + c[2].map(x => '<li>' + x + '</li>').join("") + '</ul>' : '') + '</li>').join("") + '</ol></details>';
  const ladder = '<details class="card fold"><summary><b>Skill challenges</b><span class="small muted">' + PC().challenges.length + ' tests</span>' + CHEV + '</summary>'
    + PC().challenges.map(c => { const st = PE().levelState(c, d.attempts[c.id] || []); return '<button class="row-link" data-a="challenge" data-v="' + c.id + '"><span>' + esc(c.name) + '</span><b class="small">' + (st.n ? "L" + st.level + " · best " + st.pb : "Not started") + '</b>' + CHEV + '</button>'; }).join("") + '</details>';
  return '<div class="sec-head"><p class="eyebrow">Practice cadence</p><h2>Season roadmap · 23 → 9</h2><p class="small muted">Three focused sessions a week, built around your biggest leak</p></div>' + wkCard + adaptive + coachCard + road + ladder;
}
/* ---------- PROGRESS: Data ---------- */
function dataView(){
  const sn = season(), rows = ui.mevoRows, ar = arccosStatus();
  const side = v => v == null ? "–" : Math.abs(v) < 0.05 ? "0" : (v > 0 ? "L " : "R ") + Math.abs(v).toFixed(0);
  const f = v => v == null ? "–" : Math.round(v);
  const mevoPrev = rows ? '<div class="mprev" id="mprev"><p><b>' + rows.length + ' shots ready</b> · check left/right before saving</p>'
    + '<p class="small muted">Left-handed: positive offline = left (slice).' + (ui.mevoNote ? ' ' + esc(ui.mevoNote) : '') + '</p>'
    + '<div class="tscroll"><table><thead><tr><th>Club</th><th>Carry</th><th>Total</th><th>Off</th></tr></thead><tbody>'
    + rows.slice(0,8).map(x => '<tr><td>' + esc(x.club) + '</td><td>' + f(x.carry) + '</td><td>' + f(x.total) + '</td><td>' + side(x.lateral_ss) + '</td></tr>').join("") + '</tbody></table></div>'
    + (rows.length > 8 ? '<p class="small muted">…and ' + (rows.length-8) + ' more</p>' : '')
    + '<div class="two mt8"><button class="btn" data-a="mevosave">Save shots</button><button class="btn line" data-a="flip">Flip L / R</button></div><button class="btn line full" data-a="mevocancel">Cancel</button></div>' : "";
  const chip = (ok, txt) => '<span class="chip' + (ok ? " ok" : "") + '">' + esc(txt) + '</span>';
  const arChip = ar.ok ? "Connected" : "Not connected";
  const mevoN = S.ins.shots.length;
  const icArccos = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v10M8 15l4-8 4 8"/></svg>';
  const icMevo = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 18L10 6l4 7 3-4 3 9"/></svg>';
  const icPlus = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';
  const list = '<div class="sec-head"><p class="eyebrow">Connections &amp; backups</p><h2>Data &amp; sync</h2><p class="small muted">Arccos rounds, Mevo CSVs, and local device backups</p></div>'
    + '<section class="conn"><div class="conn-list">'
    + '<button class="conn-row" data-a="connect-arccos"><span class="conn-ic arccos" aria-hidden="true">' + icArccos + '</span><span class="conn-t"><b>Arccos</b><span>' + (ar.ok ? esc(ar.text.replace(/^Arccos: /, "")) : "Automatic shot & round sync") + '</span></span>' + chip(ar.ok, ar.ok ? "Connected" : "Sign in") + CHEV + '</button>'
    + '<label class="conn-row"><span class="conn-ic mevo" aria-hidden="true">' + icMevo + '</span><span class="conn-t"><b>Mevo Gen 2</b><span>' + (mevoN ? mevoN + " shots saved" : "Import a session") + '</span></span>' + chip(mevoN > 0, mevoN ? "Synced" : "No sessions") + CHEV + '<input id="csvfile" type="file" accept=".csv,text/csv,text/plain" hidden></label>'
    + '<button class="conn-row" data-a="loground"><span class="conn-ic manual" aria-hidden="true">' + icPlus + '</span><span class="conn-t"><b>Add a round manually</b><span>Only if Arccos missed it</span></span>' + CHEV + '</button>'
    + '</div>'
    + '<p class="conn-note">Imports your past rounds on first connect, then syncs new rounds automatically every night. Your login stays on your own computer.</p>'
    + '<p class="err" id="csverr" role="alert"></p>' + mevoPrev
    + '<details class="conn-more"><summary>More<span>' + CHEV + '</span></summary>'
    + '<details class="fold"><summary><b>Paste Mevo shots</b>' + CHEV + '</summary><textarea id="paste" rows="4" aria-label="Paste shots" placeholder="Club,Carry,Total,Lateral"></textarea><button class="btn line full" data-a="paste">Preview pasted rows</button></details>'
    + '</details></section>';
  const settingsFold = '<details class="card fold settings-fold"><summary><b>Settings</b><span class="small muted">Caddie v' + APP_VERSION + '</span>' + CHEV + '</summary>'
    + '<p class="small muted mt8"><b>Backup &amp; brief sync:</b> Save export as <code>data/pwa_state.json</code> to sync daily/Sunday briefs.</p>'
    + '<div class="two mt8"><button class="btn" data-a="export">Export backup</button><label class="btn line">Import backup<input id="jsonfile" type="file" accept="application/json,.json" hidden></label></div>'
    + '<p class="small muted mt12"><b>Season start:</b> ' + (S.v5.start ? short(S.v5.start) : short(D.day_one)) + (sn.pre ? " · pre-season" : " · week " + sn.week) + '</p>'
    + '<input type="date" id="start" aria-label="Season start date" value="' + esc(S.v5.start || D.day_one) + '">'
    + '<div class="two mt8"><button class="btn line" data-a="start" data-v="today">Start today</button><button class="btn line" data-a="start" data-v="">Use ' + esc(short(D.day_one)) + '</button></div>'
    + '<button class="btn line full mt12" data-a="preview">' + (preview ? "Exit example preview" : "Show example data") + '</button>'
    + '<button class="btn danger full mt12" data-a="reset">Clear all local data</button>'
    + '<p class="small muted mt12">Hole aerials: USGS, USDA, The National Map: Orthoimagery. Oak centerlines © OpenStreetMap contributors (ODbL). All 36 Beau Chene Oak and Magnolia hole polygons (fairways, greens, water, bunkers, and playing lines) are hand-traced against USGS orthoimagery and verified within 5% of White-tee scorecard yardages.</p></details>';
  return list + settingsFold;
}

/* ---------- Sheets ---------- */
const sheetBar = t => '<div class="sbar"><button data-a="close" aria-label="Back">‹ Back</button><b>' + esc(t) + '</b></div>';

function sessionSheet(slot){
  const s = sessions().find(x => x.slot === slot) || sessions()[0], len = curLen(), steps = sessionSteps(s, len), st = slotSteps(s.slot);
  const done = SLOTS.filter(k => st[k]).length, cur = steps.find(x => !st[x.slot]);
  const rows = steps.map((x, i) => {
    const ok = !!st[x.slot], isCur = cur && cur.slot === x.slot;
    let act = "";
    if (ok) act = '<span class="tag ok">Done ✓</span>';
    else if (x.kind === "done") act = '<button class="btn" data-a="mark" data-v="' + x.slot + '">' + x.btn + '</button>';
    else if (x.kind === "drill") act = '<button class="btn" data-a="sdrill" data-k="' + x.slot + '" data-v="' + x.drill + '">' + x.btn + '</button>';
    else if (x.kind === "chal") act = '<button class="btn" data-a="challenge" data-k="' + x.slot + '" data-v="' + x.ch + '">' + x.btn + '</button>';
    else if (x.kind === "baseline") act = '<button class="btn" data-a="baseline" data-k="' + x.slot + '">' + x.btn + '</button>';
    else if (x.kind === "sim") act = '<button class="btn" data-a="sim" data-k="' + x.slot + '">' + x.btn + '</button>';
    return '<li class="step' + (ok ? " done" : isCur ? " cur" : "") + '"><span class="num">' + (ok ? "✓" : i + 1) + '</span><div><div class="rowb"><h3>' + esc(x.t) + '</h3><span class="min">' + x.min + ' min</span></div><p class="small muted">' + esc(x.sub) + '</p><div class="acts">' + act + '</div></div></li>';
  }).join("");
  return sheetBar(len + "-minute session") + '<div class="sbody"><div class="shead"><p class="eyebrow">' + esc(AREA_N[s.area] || "Practice") + ' · ' + done + '/3 complete</p><h2>' + esc(s.title) + '</h2></div>' + lenPills() + '<ol class="steps">' + rows + '</ol>'
    + (done === 3 ? (() => {
        const pf = lastSessionPayoff(data());
        return '<div class="card done-card"><p class="eyebrow">Session complete</p><p class="leak-t">3 steps added to your week</p>'
          + (pf ? '<p class="small mt8"><b>' + esc(pf.title) + ': ' + pf.score + '/' + pf.max + '</b> · ' + esc(pf.deltaTxt) + '</p><p class="small muted mt4">' + esc(pf.courseTxt) + '</p>' : '<p class="small muted mt4">Nice work. Your practice log is updated.</p>')
          + '<button class="btn full mt12" data-a="close">Done</button></div>';
      })() : '') + '</div>';
}
const defReps = id => (drillById(id) && /putt/i.test(drillById(id).fault_name || "")) ? 15 : 15;
const unitFor = id => (drillById(id) && /putt/i.test(drillById(id).fault_name || "")) ? "putts" : "balls";

function drillSheet(id){
  const d = drillById(id); if (!d) return sheetBar("Drill") + '<div class="sbody"><p>Drill not found.</p></div>';
  const kind = CD.kindFor(d), v = VIDEOS[id], reps = ui.reps ?? defReps(id), sc = CD.scene(kind);
  let rawSteps = STEPS_LH[id] || (d.steps && d.steps.length ? d.steps : String(d.steps_summary || "").split(/\s*;\s*/).filter(Boolean));
  if (rawSteps.length < 3) rawSteps = String(d.steps_summary || "").split(/(?:\s*;\s*|(?<=\.)\s+)/).filter(Boolean);
  if (rawSteps.length < 3 && d.finish_position) rawSteps = rawSteps.concat(["Finish: " + d.finish_position]);
  const steps = rawSteps.slice(0, 3).map(s => { const t = s.trim(); return t.charAt(0).toUpperCase() + t.slice(1).replace(/\.?$/, "."); });
  const logs = preview ? [] : (S.drillLogs || []).filter(l => l.id === id);
  const vidHtml = v ? '<details class="video" data-vid="' + esc(v.id) + '"><summary><span class="play" aria-hidden="true">▶</span><span><b>Source clip · ' + esc(v.ch) + '</b><span class="small muted">' + esc(v.dur) + ' · needs a connection</span></span>' + CHEV + '</summary>'
    + '<div class="vframe" data-title="' + esc(v.title) + '"></div><p class="small"><b>' + esc(v.title) + '</b></p><p class="small muted"><b>Lefty:</b> ' + esc(v.lh) + '</p>'
    + '<a class="row-link" href="https://www.youtube.com/watch?v=' + esc(v.id) + '" target="_blank" rel="noopener"><span>Open video</span>' + CHEV + '</a></details>' : "";
  const whyText = WHY1[id] || d.what_it_fixes || d.fault_name || "Builds repeatable strike and target control.";
  const dArea = areaOfDrill(d);
  const bermudaNote = dArea === "short"
    ? '<p class="small bermuda-note"><b>Bermuda turf:</b> check grain direction; use the club’s bounce and keep the leading edge off tight lies.</p>'
    : (dArea === "putting" ? '<p class="small bermuda-note"><b>Bermuda greens:</b> putts roll faster down-grain (shiny) and slower into dark grain.</p>' : '');
  return sheetBar("Drill") + '<div class="sbody"><div class="shead"><p class="eyebrow">' + esc(d.fault_name || "Practice") + '</p><h2>' + esc(clean(d.drill_name)) + '</h2>'
    + '<p class="small">' + esc(whyText) + '</p></div>'
    + '<div class="demo" id="demo"><div class="demo-stage">' + CD.svg(kind) + '</div><div class="demo-ctl">'
    + '<button class="dplay" data-a="demo" data-v="play" data-demo="play" aria-label="Pause"><span class="i-pause">❚❚</span><span class="i-play">▶</span></button>'
    + '<div class="dsteps">' + sc.steps.map((x, i) => '<button data-a="demo" data-v="step' + i + '" data-step="' + i + '" aria-label="Demo step ' + (i + 1) + '">' + (i + 1) + '</button>').join("") + '</div>'
    + '<button class="dplay" data-a="demo" data-v="replay" aria-label="Replay">↻</button></div><p class="demo-cap">' + esc(sc.steps[0]) + '</p></div>'
    + '<p class="cue">“' + esc(CUE[id] || d.cue_phrase || "Commit to one clear external target.") + '”</p>'
    + '<ol class="how">' + steps.map(x => '<li>' + esc(x) + '</li>').join("") + '</ol>'
    + (/^D\d/.test(d.id) && !STEPS_LH[d.id] ? '<p class="small muted mb12"><b>Lefty:</b> mirror any left and right in these steps.</p>' : '')
    + (d.id === "WG01" ? '<p class="small rule">Practice green only (Rule 4.3a).</p>' : '')
    + bermudaNote + vidHtml
    + '<div class="card"><p class="leak-t">Log your practice</p>'
    + '<p class="small muted mt4">Quick-tap solid strikes % (feeds the 4-session drill-swap check):</p>'
    + '<div class="qmetrics" role="group" aria-label="Quick strike percentage">'
    + [30, 50, 70, 85].map(p => '<button type="button" data-a="qmetric" data-v="' + p + '">' + p + '%</button>').join("")
    + '</div>'
    + '<label class="f mt8"><span>Or enter exact metric (%)</span><input id="d-metric" type="number" step="1" inputmode="numeric" placeholder="e.g. 60"></label>'
    + '<p class="small muted">' + (logs.length ? 'Logged ' + logs.length + '× · last ' + esc(short(logs[logs.length-1].date)) : 'Tap a % above so Caddie can swap flat drills after 4 sessions.') + '</p></div>'
    + '</div><div class="sfoot"><div class="stepper"><button data-a="reps" data-v="-5" aria-label="Five fewer">−</button><span id="repn">' + reps + '</span><button data-a="reps" data-v="5" aria-label="Five more">+</button></div>'
    + '<button class="btn grow" data-a="logdrill" data-v="' + esc(id) + '">Log ' + unitFor(id) + '</button></div>';
}
function chalPool(ch){ return data().shots; }

function challengeSheet(id){
  const ch = PE().CH(id); if (!ch) return sheetBar("Test") + '<div class="sbody"><p>Test not found.</p></div>';
  const at = data().attempts[id] || [], st = PE().levelState(ch, at);
  const src = ch.src === "mevo" ? (S.v5.src[id] || "manual") : "manual";
  const seq = PE().randomTestSequence(ch, ui.seqSeed);
  const mevoRes = (ch.src === "mevo" && src === "mevo") ? PE().scoreMevo(ch, chalPool(ch), st.level) : null;
  const scVal = S.v5.chalScore[id] || 0;
  const passPct = Math.round(100 * st.target / ch.max);
  return sheetBar("Transfer test") + '<div class="sbody">'
    + '<section class="sheet-hero"><p class="eyebrow">Level ' + st.level + ' · Random transfer</p><h2>' + esc(ch.name) + '</h2><p>' + esc(ch.how) + '</p>'
    + '<div class="sheet-hero-meta"><span>Pass: <b>' + st.target + '/' + ch.max + '</b> (' + passPct + '%)</span><span><b>' + st.passes + '/2</b> passes</span></div></section>'
    + '<section class="card"><div class="rowb"><div><h3>Shot sequence</h3><p class="small muted seq-note">new club &amp; target every ball</p></div><button class="link" data-a="shuffle">↻ Shuffle</button></div>'
    + '<ol class="seq-list">' + seq.map((x, i) => '<li class="seq-item"><span class="seq-n">' + '#' + (i + 1) + '</span><span class="dn"><b>' + esc(x.club) + '</b><span>' + esc(String(x.target).replace(/-/g, " ")) + '</span></span></li>').join("") + '</ol></section>'
    + (ch.src === "mevo" ? '<div class="lens" role="group" aria-label="Scoring method"><button data-a="chsrc" data-k="' + id + '" data-v="manual" class="' + (src === "manual" ? "on" : "") + '">Manual score</button><button data-a="chsrc" data-k="' + id + '" data-v="mevo" class="' + (src === "mevo" ? "on" : "") + '">Auto from Mevo</button></div>' : '')
    + (src === "mevo"
      ? '<div class="card"><p class="eyebrow">Mevo auto-score</p><p class="leak-t">' + mevoRes.score + ' / ' + ch.max + '</p><p class="small muted">' + mevoRes.n + ' matching shots' + (mevoRes.proximity_yd != null ? ' · Avg offline ' + mevoRes.proximity_yd + ' yd · Spread ' + mevoRes.dispersion_yd + ' yd' : '') + '</p></div>'
      : '<div class="card"><p class="eyebrow center">Record your score</p><div class="bigstep score-step"><button data-a="num" data-k="' + id + '" data-v="-1" aria-label="Minus one">−</button><div><b>' + scVal + '</b><span> / ' + ch.max + '</span></div><button data-a="num" data-k="' + id + '" data-v="1" aria-label="Plus one">+</button></div><p class="small muted center">' + esc(ch.unit) + '</p>'
        + '<div class="two mt8"><label class="f"><span>Avg proximity (yd)</span><input id="ch-prox" type="number" step="0.5" inputmode="decimal" placeholder="Optional"></label><label class="f"><span>Dispersion width (yd)</span><input id="ch-disp" type="number" step="1" inputmode="decimal" placeholder="Optional"></label></div></div>')
    + '</div><div class="sfoot"><button class="btn full grow" data-a="chsave" data-v="' + esc(id) + '">Save Transfer Test</button></div>';
}
/* ---------- 6-Hole Beau Chene Projector Sim Sheet ---------- */
function ensureSimHoles(cid){
  if (ui.simHoles && ui.simCourse === cid) return ui.simHoles;
  ui.simCourse = cid;
  const c = D.courses[cid] || D.courses.beau_chene_magnolia;
  ui.simHoles = c.holes.slice(0, 6).map(h => ({
    hole: h.hole, par: h.par, hcp: h.hcp, yards: (h.yards && h.yards.White) || 350,
    rule: PE().decadeRule(h),
    shots: h.par === 3
      ? [{kind:"Tee", result:null}]
      : h.par === 5
        ? [{kind:"Tee", result:null}, {kind:"Layup", result:null}, {kind:"Approach", result:null}]
        : [{kind:"Tee", result:null}, {kind:"Approach", result:null}]
  }));
  return ui.simHoles;
}
function simSheet(){
  const holes = ensureSimHoles(ui.simCourse || S.course);
  const scored = PE().scoreSim(holes);
  return sheetBar("Projector sim") + '<div class="sbody">'
    + '<section class="sheet-hero"><p class="eyebrow">Beau Chene · Mevo + Bay</p><h2>6-hole projector sim</h2>'
    + '<div class="sim-summary"><div><b>' + (scored.shots ? scored.hit_pct + '%' : '—') + '</b><span>target hits</span></div><div><b>' + scored.shots + '/' + (scored.planned_shots || scored.shots) + '</b><span>shots logged</span></div><div><b>' + scored.penalties + '</b><span>penalties</span></div><div><b>' + (scored.to_par == null ? '—' : fmtPar(scored.to_par)) + '</b><span>sim score</span></div></div></section>'
    + '<div class="lens" role="group" aria-label="Choose course">' + [["beau_chene_magnolia","Magnolia H1–6"],["beau_chene_oak","Oak H1–6"]].map(([v, l]) => '<button data-a="simcourse" data-v="' + v + '" aria-pressed="' + (ui.simCourse === v) + '" class="' + (ui.simCourse === v ? "on" : "") + '">' + l + '</button>').join("") + '</div>'
    + holes.map((h, hi) => '<section class="card sim-card"><div class="sim-head"><b>Hole ' + h.hole + '</b><span>Par ' + h.par + '</span><span>' + h.yards + ' yd</span><span>HCP ' + h.hcp + '</span></div>'
      + '<div class="sim-body"><p class="small sim-rule">' + esc(h.rule) + '</p>'
      + h.shots.map((sh, si) => '<div class="sim-shot"><span>' + esc(sh.kind) + '</span><div class="sim-btns" role="group" aria-label="Hole ' + h.hole + ' ' + esc(sh.kind) + '">'
        + [["hit","Hit","on-hit"],["miss","Miss","on-miss"],["penalty","Pen","on-pen"]].map(([r, lbl, cls]) => '<button data-a="simshot" data-k="' + hi + '-' + si + '" data-v="' + r + '" aria-pressed="' + (sh.result === r) + '" class="' + (sh.result === r ? cls : "") + '">' + lbl + '</button>').join("")
        + '</div></div>').join("")
      + '</div></section>').join("")
    + '</div><div class="sfoot"><button class="btn full grow" data-a="simsave">Save 6-Hole Sim</button></div>';
}
/* ---------- 1-Page Coach Lesson Packet Sheet ---------- */
let packetText = "";
function packetSheet(){
  const d = data(), lk = computePrimaryLeak(d);
  const catId = (lk.top && lk.top.id) || "approach_strike";
  const pkt = PE().buildLessonPacket(d.rounds, d.shots, d.loop, catId, D.drills, D.insights.constants, S.date);
  const areas = lk.ranking.areas;
  const fu = CI.diagnosticFusion(d.rounds, d.taps, d.shots, D.insights.constants);
  const mList = Object.values(preview ? {} : ((S.round && S.round.mental) || {}));
  const mCommit = mList.filter(x => x && x.commit).length, mReset = mList.filter(x => x && x.reset).length;
  const primaryId = pkt.primary_area;
  const primArea = areas.find(a => a.id === primaryId) || areas[0];
  const n = pkt.n_rounds;
  const cleanText = text => String(text)
    .replace(/\b\d{4}-\d{2}-\d{2}\b/g, x => short(x))
    .replace(/\bCH_[A-Z0-9_]+\b/g, x => (PE().CH(x) || {}).name || x.replace(/_/g, " "));

  // Presentation only: keep the engine packet and its calculations unchanged.
  const sections = [];
  let current = {title:"", lines:[]};
  for (const line of pkt.markdown.split("\n")){
    if (line.startsWith("# ")) continue;
    if (line.startsWith("## ")){ sections.push(current); current = {title:line.slice(3), lines:[]}; }
    else if (line.trim()) current.lines.push(line);
  }
  sections.push(current);

  let estimatesMd = [];
  if (n && primArea){
    const e = primArea.blended > 0 ? -primArea.blended : 0;
    estimatesMd = ["", "Estimate used to choose practice: " + primArea.name + " " + fmtSG2(e) + " strokes / round.",
      "This combines your rounds with typical golfer data and relies more on your own results as you log rounds."];
  }
  const question = (primArea ? "My #1 leak is " + primArea.name + (n ? " (" + fmtSG2(primArea.sg) + " strokes / round, " + pkt.confidence + " confidence over " + roundsN(n) + ")" : "") + ". " : "")
    + ((d.loop || {}).demoted || []).filter(x => x && typeof x === "object").length
      ? "" : "";
  const tried = ((d.loop || {}).demoted || []).filter(x => x && typeof x === "object").map(x => drillName(x.drill_id));
  const coachQ = "My #1 leak is " + (primArea ? primArea.name : "not yet clear")
    + (n && primArea ? " (" + fmtSG2(primArea.sg) + " strokes / round; " + pkt.confidence.toLowerCase() + " confidence, " + roundsN(n) + ")" : "") + ". "
    + (tried.length ? "Drills tried without improvement: " + tried.join(", ") + ". " : "")
    + "What is the single root mechanical priority I should lock in for the next 30 days?";

  const extraDiag = (fu.status !== "none" ? ["", "## 3b. Range vs. Course Fusion & Mental", "- " + fu.summary + (mCommit ? "\n- On-course routine: " + mCommit + " committed, " + mReset + " post-miss resets." : "")] : []);
  const md = ["# Caddie Coach Lesson Packet — " + short(S.date), "Player: Thad (Left-handed, 50, ~23 HCP → Goal 9 HCP | Slice goes LEFT)",
    "Data: " + roundsN(n) + (lk.ranking.sources.length ? " (" + lk.ranking.sources.map(sourceName).join(", ") + ")" : "") + " · " + confText(lk.ranking)];
  let html = '<div class="packet-head"><p class="eyebrow">Left-handed · ~23 → 9 HCP</p><h2>Lesson notes for your coach</h2>'
    + '<p>' + esc(short(S.date)) + ' · ' + esc(roundsN(n)) + (lk.ranking.sources.length ? ' · ' + esc(lk.ranking.sources.map(sourceName).join(", ")) : '') + '</p>'
    + '<span class="badge">' + esc(confText(lk.ranking)) + '</span></div>';

  const packetTitles = ["1. Current Strokes Gained vs 9 HCP","2. Transfer Retest Trend","3. Mevo Gen 2 Dispersion","4. Question for Coach"];
  sections.slice(1).forEach((sec, idx) => {
    if (packetTitles[idx]) sec.title = packetTitles[idx];
    md.push("", "## " + sec.title);
    html += '<section class="packet-sec"><h3>' + esc(sec.title) + '</h3>';
    if (idx === 0){
      const vals = sec.lines.map(line => {
        const m = line.match(/^- (.+?): SG (.+?) \| Blended leak /);
        if (!m) return null;
        return {name:m[1], v:m[2] === "n/a" ? null : Number(m[2])};
      }).filter(Boolean);
      html += '<table><thead><tr><th>Area</th><th>Your strokes / round</th></tr></thead><tbody>'
        + vals.map(x => '<tr><td>' + esc(x.name) + '</td><td><b class="' + sgClass(x.v) + '">' + fmtSG2(x.v) + '</b></td></tr>').join("") + '</tbody></table>';
      md.push(...vals.map(x => "- " + x.name + ": " + fmtSG2(x.v) + " strokes / round"), ...estimatesMd);
      if (estimatesMd.length) html += '<p class="small muted packet-estimate"><b>' + esc(estimatesMd[1]) + '</b> ' + esc(estimatesMd[2]) + '</p>';
    } else if (idx === 3){
      html += '<p class="packet-q">' + esc(coachQ) + '</p>';
      md.push(coachQ);
    } else {
      const items = sec.lines.map(line => cleanText(line.replace(/^- /, "").replace(/ L(\d+) —/, " · level $1 —")));
    if (idx === 2) html += '<p class="small muted">Left = slice side · Right = hook side</p>';
      html += '<ul class="packet-list">' + items.map(x => '<li>' + esc(x) + '</li>').join("") + '</ul>';
      md.push(...items.map(x => "- " + x));
    }
    html += '</section>';
  });
  packetText = md.join("\n");
  return sheetBar("Lesson packet") + '<div class="sbody">'
    
    + '<article class="card packet" id="pkt-md">' + html + '</article>'
    + '</div><div class="sfoot"><button class="btn grow" data-a="copypkt">Copy Markdown</button><button class="btn line grow" data-a="dlpkt">Download .md</button></div>';
}
/* ---------- 60-Second Post-Round SG Handoff Sheet ---------- */
const fld = (id, label, step, ph) => '<label class="f"><span>' + label + '</span><input id="' + id + '" type="number" step="' + (step || "1") + '" inputmode="' + (step === "0.1" ? "decimal" : "numeric") + '" placeholder="' + (ph || "") + '"></label>';
function arccosConnectSheet(){
  const ar = arccosStatus();
  return sheetBar("Sign in to Arccos") + '<div class="sbody">'
    + '<section class="sheet-hero"><p class="eyebrow">Automatic Round Sync</p><h2>Connect your Arccos account</h2>'
    + '<p class="small">Imports your past rounds on first connect, then syncs new rounds automatically every night.</p></section>'
    + '<div class="arccos-bar mb12' + (ar.ok ? " ok" : "") + '"><span><i class="arccos-dot" aria-hidden="true"></i>' + esc(ar.text) + '</span></div>'
    + '<section class="card connect-card">'
    + '<ol class="connect-steps">'
    + '<li><b>1</b><span>Tap <strong>Sign in to Arccos</strong> below to open a secure sign-in window on your Mac Studio.</span></li>'
    + '<li><b>2</b><span>Sign in once there — Caddie imports your past rounds and syncs new rounds automatically every night.</span></li>'
    + '</ol>'
    + '<button class="btn full" data-a="ask-connect">Sign in to Arccos</button>'
    + '<p class="privacy-note">Your login stays on your own computer and is only used to download your rounds.</p>'
    + (ar.ok ? '<button class="btn line full mt12" data-a="check-arccos">Check for new rounds</button>' : '<button class="text-link-btn mt8" data-a="check-arccos">Already signed in? Check for new rounds</button>')
    + '</section>'
    + '<details class="card fold"><summary><b>Advanced: import a sync file</b>' + CHEV + '</summary>'
    + '<p class="small muted mt8">Have a local sync file? Import it below.</p>'
    + '<label class="btn line full mt8">Choose Arccos file (.json)<input id="arccosfile" type="file" accept="application/json,.json" hidden></label></details>'
    + '</div>';
}

function baselineSheet(){
  const total = (ui.blTee || 0) + (ui.blIron || 0) + (ui.blWedge || 0) + (ui.blPutt || 0);
  const row = (label, sub, key, val) => '<div class="card bl-row"><div class="rowb"><div><b>' + label + '</b><p class="small muted">' + sub + '</p></div><div class="stepper"><button type="button" data-a="blstep" data-k="' + key + '" data-v="-1" aria-label="Decrease">−</button><b>' + val + '/4</b><button type="button" data-a="blstep" data-k="' + key + '" data-v="1" aria-label="Increase">+</button></div></div></div>';
  return sheetBar("Day 1 Starting Check") + '<div class="sbody">'
    + '<section class="sheet-hero"><p class="eyebrow">15-Minute · 16-Shot Check</p><h2>Record your starting numbers</h2>'
    + '<p class="small">Count solid hits in each 4-shot block across your whole game. Your lowest area becomes your first focus.</p></section>'
    + row("Tee shots in play", "4 drives / fairway woods", "blTee", ui.blTee)
    + row("7-Iron solid strikes", "4 shots to one target", "blIron", ui.blIron)
    + row("40–60 yd wedges on green", "4 pitch shots", "blWedge", ui.blWedge)
    + row("20-ft lag putts inside 3 ft", "4 putts for speed", "blPutt", ui.blPutt)
    + '<section class="card"><div class="rowb"><b>Total starting check</b><b class="yard-num">' + total + ' / 16</b></div></section>'
    + '</div><div class="sfoot"><button class="btn full grow" data-a="save-baseline">Save starting check</button></div>';
}

function roundForm(){
  return sheetBar("Add a Round") + '<div class="sbody"><div class="shead manual-head"><p class="small muted">Only your score is required. Leave anything else blank.</p></div>'
    + '<div class="card form-card"><div class="two"><label class="f"><span>Course</span><select id="r-course"><option value="beau_chene_magnolia">Magnolia</option><option value="beau_chene_oak" ' + (S.course.includes("oak") ? "selected" : "") + '>Oak</option></select></label><label class="f"><span>Date</span><input id="r-date" type="date" value="' + S.date + '"></label></div>'
    + '<div class="two score-row">' + fld("r-score","Score","1","e.g. 92") + fld("r-putts","Putts","1","e.g. 34") + '</div>'
    + '<div>' + fld("r-pen","Penalties / lost balls","1","e.g. 2") + '</div>'
    + '<div class="mt12"><span class="small muted">Biggest trouble today</span><div class="chips mt8" role="group" aria-label="Biggest trouble">'
    + [["driving","Drives"],["approach","Irons"],["short_game","Chips"],["putting","Putting"]].map(([v, l]) => '<button type="button" data-a="rftrouble" data-v="' + v + '" class="' + (ui.rfTrouble === v ? "on" : "") + '">' + l + '</button>').join("")
    + '</div></div></div>'
    + '<details class="card fold"><summary><b>More: Strokes Gained &amp; scorecard</b><span class="small muted">Optional</span>' + CHEV + '</summary>'
    + '<p class="small muted mt8">If you have Strokes Gained from Arccos or Shot Scope, enter all 4 numbers below (negative = shots lost vs a 9 handicap).</p>'
    + '<div class="chips source-chips mt8" role="group" aria-label="Data source">' + [["arccos","Arccos"],["shotscope","Shot Scope"],["manual","Other"]].map(([v, l]) => '<button type="button" data-a="rfsrc" data-v="' + v + '" class="' + (ui.rfSrc === v ? "on" : "") + '">' + l + '</button>').join("") + '</div>'
    + '<div class="two mt8">' + fld("r-sgd","Driving SG","0.1","e.g. -2.4") + fld("r-sga","Approach SG","0.1","e.g. -3.8") + '</div>'
    + '<div class="two">' + fld("r-sgs","Short Game SG","0.1","e.g. -1.5") + fld("r-sgp","Putting SG","0.1","e.g. -0.9") + '</div>'
    + '<div class="two mt8">' + fld("r-fir","Fairways hit","1") + fld("r-gir","Greens hit","1") + '</div>'
    + '<div class="two">' + fld("r-ud","Up & downs made","1") + fld("r-3p","Three-putts","1") + '</div>'
    + '<div class="two">' + fld("r-blow","Doubles or worse","1") + fld("r-udpct","Up & down %","1") + '</div></details>'
    + '<p class="err" id="fe" role="alert"></p></div><div class="sfoot"><button class="btn full grow" data-a="saveround">Save round</button></div>';
}

function saveRound(){
  const gi = id => { const el = $("#" + id); if (!el || el.value === "") return null; return Math.round(+el.value); };
  const gf = id => { const el = $("#" + id); if (!el || el.value === "") return null; return +(+el.value).toFixed(2); };
  const fail = m => { $("#fe").textContent = m; toast("Check the note above Save"); };
  const score = gi("r-score");
  if (score == null) return fail("Enter your score for the round.");
  const sgd = gf("r-sgd"), sga = gf("r-sga"), sgs = gf("r-sgs"), sgp = gf("r-sgp");
  const anySg = [sgd, sga, sgs, sgp].some(x => x != null);
  const allSg = [sgd, sga, sgs, sgp].every(x => x != null);
  if (anySg && !allSg) return fail("Fill in all 4 Strokes Gained numbers, or leave all 4 blank.");
  let r;
  if (allSg){
    r = {id:"R" + Date.now(), date:$("#r-date").value || S.date, course_id:$("#r-course").value, holes:18, par:72,
      score, source:ui.rfSrc || "arccos",
      sg:{driving:sgd, approach:sga, short_game:sgs, putting:sgp},
      fir_hit:gi("r-fir"), fir_total:gi("r-fir") != null ? 14 : null,
      gir_hit:gi("r-gir"), gir_total:gi("r-gir") != null ? 18 : null,
      putts:gi("r-putts"), penalties:gi("r-pen"), blowups:gi("r-blow"), up_and_down_pct:gi("r-udpct")};
  } else {
    r = {id:"R" + Date.now(), date:$("#r-date").value || S.date, course_id:$("#r-course").value, holes:18, par:72, source:"proxy",
      score, putts:gi("r-putts") ?? 36, fir_hit:gi("r-fir") ?? 6, fir_total:14,
      gir_hit:gi("r-gir") ?? 5, gir_total:18, up_and_down_hit:gi("r-ud") ?? 2, up_and_down_total:gi("r-ud") != null ? Math.max(gi("r-ud"), 6) : 6,
      three_putts:gi("r-3p") ?? 2, penalties:gi("r-pen") ?? 0, blowups:gi("r-blow")};
  }
  const bad = CI.validateRound(r); if (bad.length) return fail(bad[0]);
  S.ins.rounds.push(r);
  const rk = PE().rankLeaks(S.ins.rounds, D.insights.constants, ui.rfTrouble || S.loop.incumbent_area);
  if (!S.loop.incumbent_area || rk.flipped) S.loop.incumbent_area = ui.rfTrouble || rk.primary;
  ui.rfTrouble = "";
  closeAll(); S.tab = "progress"; S.sub = "stats"; toast("Round saved"); save(); render();
}

/* ---------- Mevo CSV (mirrors caddie/mevo.py header aliases) ---------- */
const ALIASES = {
  timestamp:["date/time","datetime","timestamp","time stamp","shot time","date time"],
  club:["club","club name","club type"],
  club_speed:["club speed","club (mph)","club speed (mph)","clubhead speed"],
  ball_speed:["ball speed","ball (mph)","ball speed (mph)","ball"],
  smash:["smash","smash factor"],
  impact_h:["lateral impact","face impact","impact location h","impact h","horizontal impact"],
  carry:["carry","carry distance","carry (yds)","carry (yards)","carry (yd)"],
  total:["total","total distance","total (yds)","total (yd)"],
  launch:["launch v","launch angle","vla","vertical launch","launch angle v","launch v (deg)"],
  spin:["spin","spin rate","spin (rpm)","total spin"],
  lateral:["lateral","lateral landing","side","side distance","lateral (yds)","offline","carry lateral"]
};
function csvRows(text){
  const first = text.split(/\r?\n/).slice(0, 15).join("\n");
  const delim = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ";" : (first.match(/\t/g) || []).length > (first.match(/,/g) || []).length ? "\t" : ",";
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++){ const ch = text[i];
    if (q){ if (ch === '"'){ if (text[i + 1] === '"'){ cell += '"'; i++; } else q = false; } else cell += ch; }
    else if (ch === '"') q = true;
    else if (ch === delim){ row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r"){ if (ch === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += ch;
  }
  if (cell !== "" || row.length){ row.push(cell); rows.push(row); }
  return rows;
}
function mapHeader(cells){
  const map = {}, norm = cells.map(h => h.replace(/\ufeff/g, "").trim().toLowerCase().replace(/\s+/g, " "));
  for (const pass of [0, 1]) norm.forEach((h, i) => {
    const key = pass ? h.replace(/\s*\(.*?\)\s*/g, "").trim() : h;
    for (const k of Object.keys(ALIASES)) if (map[k] == null && !Object.values(map).includes(i) && ALIASES[k].includes(key)){ map[k] = i; break; }
  });
  return map;
}
/* "4.2 L", "L 4.2" or signed. Returned as raw: right = positive. */
function dirNum(v){
  const s = String(v ?? "").trim().replace(/,/g, "");
  let m = s.match(/^([+-]?\d+(?:\.\d+)?)\s*([LRlr])?$/), val, side;
  if (m){ val = +m[1]; side = m[2]; }
  else { m = s.match(/^([LRlr])\s*([+-]?\d+(?:\.\d+)?)$/); if (!m) return null; val = +m[2]; side = m[1]; }
  if (side) val = Math.abs(val) * (side.toUpperCase() === "R" ? 1 : -1);
  return val;
}
const clubOf = c => { const k = String(c || "").trim(); if (!k) return null; const n = CI.normClub(k); if (n) return n;
  const m = k.match(/^(\d\d)\s*(deg|°)?/i); if (m) return +m[1] <= 52 ? "GW" : +m[1] <= 56 ? "SW" : "LW"; return /^putter$/i.test(k) ? null : k.slice(0, 12); };
function parseMevoCSV(text){
  const rows = csvRows(text);
  let hi = -1, map = null;
  rows.slice(0, 15).forEach((r, i) => { const m = mapHeader(r); if (m.carry != null && m.club != null && (hi < 0 || Object.keys(m).length > Object.keys(map).length)){ hi = i; map = m; } });
  if (hi < 0) return {error:"I couldn’t find Club and Carry columns in that file."};
  const shots = []; let signed = false;
  for (const r of rows.slice(hi + 1)){
    if (!r.some(c => c.trim()) || /^(average|avg|mean|std|median|min|max|total|consistency)/i.test((r[0] || "").trim())) continue;
    const cell = k => map[k] == null ? null : r[map[k]];
    const num = k => { const v = dirNum(cell(k)); return v == null ? null : v; };
    const carry = num("carry"), club = clubOf(cell("club"));
    if (!club || carry == null || carry <= 0 || carry > 420) continue;
    const lat = num("lateral");
    if (lat != null && !/[lr]/i.test(cell("lateral"))) signed = true;
    shots.push({club, carry, total:num("total"), lateral_ss: lat == null ? null : (lat === 0 ? 0 : -lat), launch:num("launch"), spin:num("spin"), ball_speed:num("ball_speed"), club_speed:num("club_speed"), smash:num("smash"), impact_h:num("impact_h"), when:(cell("timestamp") || "").trim() || null});
  }
  if (!shots.length) return {error:"No shots with a club and carry were found."};
  const bs = shots.map(s => s.ball_speed).filter(Boolean).sort((a, b) => a - b), cs = shots.map(s => s.carry).sort((a, b) => a - b);
  const metric = bs.length && bs[bs.length >> 1] < 75 && cs[cs.length >> 1] < 140;
  return {shots, note: (metric ? "These numbers look metric. Set FS Golf to yards and mph, then export again. " : "") + (signed ? "Your file uses signed offline numbers; I read positive as right." : "")};
}
function parsePaste(text){
  const lines = text.split(/\n+/).map(l => l.trim()).filter(Boolean), shots = [];
  if (!lines.length) return {error:"Paste at least one shot."};
  for (const line of lines){
    const t = line.replace(/[,;]+/g, " ").split(/\s+/).filter(Boolean), club = CI.normClub(t[0]);
    if (!club || t.length < 2) return {error:'Couldn’t read "' + line + '"'};
    const nums = []; let lat = null, m;
    for (let i = 1; i < t.length; i++){ const x = t[i];
      if ((m = x.match(/^([LRlr])(\d+(?:\.\d+)?)$/))) lat = (m[1].toUpperCase() === "L" ? 1 : -1) * +m[2];
      else if (/^[LRlr]$/.test(x) && /^\d+(\.\d+)?$/.test(t[i + 1] || "")) lat = (x.toUpperCase() === "L" ? 1 : -1) * +t[++i];
      else if (/^\d+(\.\d+)?$/.test(x)) nums.push(+x);
      else return {error:'Couldn’t read "' + line + '"'};
    }
    if (!nums.length || nums[0] < 20 || nums[0] > 380) return {error:'Carry looks off in "' + line + '"'};
    shots.push({club, carry:nums[0], total:nums[1] || null, lateral_ss:lat, launch:null, spin:null, ball_speed:null, when:null});
  }
  return {shots, note:""};
}
const shotKey = s => [s.when, s.club, s.carry, s.lateral_ss].join("|");
function saveMevo(){
  const seen = new Set(S.ins.shots.filter(s => s.when).map(shotKey));
  const fresh = ui.mevoRows.filter(s => !s.when || !seen.has(shotKey(s)));
  fresh.forEach(s => S.ins.shots.push(Object.assign({}, s, {ts:Date.now(), date:S.date})));
  const dup = ui.mevoRows.length - fresh.length;
  ui.mevoRows = null; toast("Saved " + fresh.length + " shots" + (dup ? " · " + dup + " already there" : ""));
}

/* ---------- Backup ---------- */
function exportBackup(){
  const blob = new Blob([JSON.stringify({app:"caddie", version:APP_VERSION, exported_at:new Date().toISOString(), state:S}, null, 2)], {type:"application/json"});
  const name = "caddie-backup-" + S.date + ".json";
  const file = window.File ? new File([blob], name, {type:"application/json"}) : null;
  if (file && /iPhone|iPad/.test(navigator.userAgent) && navigator.canShare && navigator.canShare({files:[file]})){ navigator.share({files:[file]}).catch(() => {}); return; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast("Backup exported");
}
function importBackup(text){
  let j; try { j = JSON.parse(text); } catch(e){ return toast("That file isn’t valid JSON"); }
  if (!j || j.app !== "caddie" || !j.state || !j.state.ins || !Array.isArray(j.state.ins.rounds) || !Array.isArray(j.state.ins.shots)) return toast("That isn’t a Caddie backup");
  if (!confirm("Replace everything on this phone with this backup?")) return;
  S = hydrate(j.state); S.date = fd(new Date()); S.tab = "progress"; S.sub = "data"; save(); render(); toast("Backup restored");
}



/* ---------- Render shell ---------- */
function viewHTML(){
  const banner = preview ? '<div class="pvbar"><span>Preview mode · read-only sample data</span><button data-a="preview">My data</button></div>' : "";
  if (S.tab === "today") return banner + todayView();
  if (S.tab === "round") return banner + roundView();
  const body = S.sub === "stats" ? statsView() : S.sub === "drills" ? drillsView() : S.sub === "plan" ? planView() : dataView();
  const segs = '<div class="segs" role="tablist">' + SUBS.map(([v, l]) => '<button role="tab" aria-selected="' + (S.sub === v) + '" data-a="sub" data-v="' + v + '" class="' + (S.sub === v ? "on" : "") + '">' + l + '</button>').join("") + '</div>';
  return banner + segs + body;
}
function sheetHTML(){
  const [k, v] = String(ui.sheet).split(":");
  if (k === "session") return sessionSheet(+v);
  if (k === "drill") return drillSheet(v);
  if (k === "chal") return challengeSheet(v);
  if (k === "roundform") return roundForm();
  if (k === "sim") return simSheet();
  if (k === "packet") return packetSheet();
  if (k === "yardages") return yardageSheet();
  if (k === "connect-arccos") return arccosConnectSheet();
  if (k === "baseline") return baselineSheet();
  if (k === "today-more") return todayDetailsSheet();
  if (k === "hole-picker") return holePickerSheet();
  return "";
}
function render(keepSheetScroll){
  window.__caddieAudit = () => ({courses: D.courses, computeSafeHolePlan, hazardBands, recommendedClubForHole, resolvedBag, data});
  header();
  $("#view").innerHTML = viewHTML();
  fitHoleMaps();
  if(holeMapObserver) holeMapObserver.disconnect();
  const mapBox=document.querySelector(".hole-photo");
  if(mapBox && window.ResizeObserver){
    holeMapObserver=new ResizeObserver(fitHoleMaps);
    holeMapObserver.observe(mapBox);
  }
  $("#tabs").innerHTML = TABS.map(([id, l, p]) => '<button data-a="tab" data-v="' + id + '" class="' + (S.tab === id ? "on" : "") + '"' + (S.tab === id ? ' aria-current="page"' : "") + '>' + icon(p) + '<span>' + l + '</span></button>').join("");
  const sh = $("#sheet"), y = keepSheetScroll ? (sh.querySelector(".sbody") || {}).scrollTop : 0;
  if (demo.cur){ demo.cur.stop(); demo.cur = null; }
  const open = !!ui.sheet;
  sh.hidden = !open; $("#app").inert = open; document.body.classList.toggle("locked", open);
  sh.innerHTML = open ? sheetHTML() : "";
  if (open){ const b = sh.querySelector(".sbody"); if (b) b.scrollTop = y || 0; const dm = sh.querySelector("#demo"); if (dm) demo.cur = CD.attach(dm); }
  if (!open && S.tab === "round"){
    const activeHole = document.querySelector(".hstrip button.on");
    if (activeHole && activeHole.scrollIntoView) activeHole.scrollIntoView({behavior:"instant", inline:"center", block:"nearest"});
  }
}
function openSheet(v){ if (ui.sheet) ui.stack.push(ui.sheet); ui.sheet = v; render(); }
function closeSheet(){ ui.sheet = ui.stack.pop() || null; if (!ui.sheet) ui.ctx = null; render(); }
function closeAll(){ ui.sheet = null; ui.stack = []; ui.ctx = null; }
function go(tab, sub){ closeAll(); S.tab = tab; if (sub) S.sub = sub; if (tab === "round") ui.hole = null; save(); history.replaceState(null, "", "#/" + tab + (tab === "progress" ? "/" + S.sub : "")); render(); window.scrollTo(0, 0); }

/* ---------- Round actions ---------- */
function ensureRound(){ if (!S.round.course) S.round.course = S.course; if (!S.round.started) S.round.started = S.date; }
function recordTee(v){
  ensureRound(); const h = roundHole(), prev = tapOn(h);
  if (prev) prev.undone = true;
  const t = {hole:h, tap:v, date:S.date}; S.round.taps.push(t); S.round.hole = h; ui.hole = h;
  S.round.history.push({k:"tee", hole:h, i:S.round.taps.length - 1, prev: prev ? S.round.taps.indexOf(prev) : null});
  toast("Hole " + h + ": " + v);
}
function recordScore(n, advance){
  ensureRound(); const h = roundHole();
  S.round.history.push({k:"score", hole:h, prev: S.round.scores[h] ?? null});
  S.round.scores[h] = n;
  const t = tapOn(h);
  if (advance && h < 18){ S.round.hole = h + 1; ui.hole = h + 1; toast("Hole " + h + " saved: " + (t ? t.tap + " · " : "") + n + " strokes"); }
  else { S.round.hole = h; ui.hole = h; toast("Hole " + h + ": " + n + " strokes"); }
}
function undo(){
  const a = S.round.history.pop(); if (!a) return toast("Nothing to undo");
  if (a.k === "tee"){ S.round.taps[a.i].undone = true; if (a.prev != null) S.round.taps[a.prev].undone = false; }
  else if (a.prev == null) delete S.round.scores[a.hole]; else S.round.scores[a.hole] = a.prev;
  S.round.hole = a.hole; ui.hole = a.hole; toast("Undid hole " + a.hole);
}
function finishRound(){
  S.round = newRound(S.course); ui.hole = 1; toast("Mental taps cleared");
}

/* ---------- Events ---------- */
const WRITES = new Set(["tee","score","hpen","nudge","undo","quiet","finish","mark","check","logdrill","chsave","chsrc","num","saveround","mevosave","paste","flip","export","delround","reset","start","loground","savelock","unlock","apply_esc","apply_swap","simsave","save-baseline"]);
document.addEventListener("click", e => {
  const el = e.target.closest("[data-a]"); if (!el || el.disabled) return;
  const a = el.dataset.a, v = el.dataset.v, k = el.dataset.k;
  if (WRITES.has(a) && !canWrite()) return;
  const sv = String(ui.sheet || "").split(":");
  switch (a){
    case "tab": return go(v);
    case "sub": return go("progress", v);
    case "goto": return go("progress", v);
    case "preview": preview = !preview; previewLen = null; closeAll(); ui.hole = null; ui.q = ""; ui.mevoRows = null; render(); window.scrollTo(0, 0); return;
    case "len": if (preview) previewLen = +v; else { S.len = +v; save(); } render(true); return;
    case "cycle-len": { const nxt = LENS[(LENS.indexOf(curLen()) + 1) % LENS.length]; if (preview) previewLen = nxt; else { S.len = nxt; save(); } render(true); toast("Session length: " + nxt + " min (5 · 15 · 30 · 60)"); return; }
    case "session": ui.ctx = {slot:+v}; return openSheet("session:" + v);
    case "drill": ui.reps = null; if (ui.sheet && !ui.sheet.startsWith("session")) ui.ctx = null; return openSheet("drill:" + v);
    case "sdrill": ui.reps = null; ui.ctx = {slot:+sv[1], step:k, drill:v}; return openSheet("drill:" + v);
    case "challenge": if (k) ui.ctx = {slot:+sv[1], step:k, ch:v}; else ui.ctx = null; return openSheet("chal:" + v);
    case "sim": ui.simHoles = null; if (k) ui.ctx = {slot:+sv[1], step:k}; else ui.ctx = null; return openSheet("sim");
    case "packet": return openSheet("packet");
    case "close": return closeSheet();
    case "demo": if (demo.cur){ if (v === "play") demo.cur.toggle(); else if (v === "replay") demo.cur.replay(); else demo.cur.step(+v.slice(4)); } return;
    case "reps": ui.reps = Math.max(1, (ui.reps ?? defReps(sv[1])) + +v); $("#repn").textContent = ui.reps; return;
    case "mark": markStep(+sv[1], v); save(); render(true); return;
    case "logdrill": {
      const reps = ui.reps ?? defReps(v), mEl = $("#d-metric"), mv = (mEl && mEl.value !== "") ? +mEl.value : null;
      S.drillLogs.push({id:v, reps, date:S.date});
      S.loop.active_drill = v;
      S.loop.drill_sessions.push({date:S.date, drill_id:v, metric:mv, completed:true});
      if (ui.ctx && ui.ctx.step && ui.ctx.drill === v) markStep(ui.ctx.slot, ui.ctx.step);
      save(); toast("Logged " + reps + " " + unitFor(v)); return closeSheet();
    }
    case "shuffle": ui.seqSeed = (ui.seqSeed + 7) % 997; render(true); return;
    case "num": { const ch = PE().CH(k); S.v5.chalScore[k] = Math.max(0, Math.min(ch.max, (S.v5.chalScore[k] || 0) + +v)); save(); render(true); return; }
    case "chsrc": S.v5.src[k] = v; save(); render(true); return;
    case "chsave": {
      const ch = PE().CH(v), at = S.v5.attempts[v] = S.v5.attempts[v] || [], bef = PE().levelState(ch, at), src = ch.src === "mevo" ? (S.v5.src[v] || "manual") : "manual";
      let score, prox = null, dispW = null;
      if (src === "mevo"){ const r = PE().scoreMevo(ch, chalPool(ch), bef.level); if (!r.n) return toast("No matching Mevo shots yet"); score = r.score; prox = r.proximity_yd; dispW = r.dispersion_yd; }
      else { score = S.v5.chalScore[v] || 0; const pEl = $("#ch-prox"), dEl = $("#ch-disp"); prox = pEl && pEl.value !== "" ? +pEl.value : null; dispW = dEl && dEl.value !== "" ? +dEl.value : null; }
      const pct = ch.max ? +(score / ch.max).toFixed(2) : 0;
      const passed = score >= bef.target || pct >= 0.65;
      at.push({date:S.date, score, level:bef.level, src, proximity_yd:prox, dispersion_yd:dispW});
      S.loop.retests.push({date:S.date, area:ch.area, challenge_id:ch.id, level:bef.level, score, max:ch.max, pct, passed, proximity_yd:prox, dispersion_yd:dispW});
      if (ui.ctx && ui.ctx.ch === v) markStep(ui.ctx.slot, ui.ctx.step);
      S.v5.chalScore[v] = 0; save(); toast("Transfer test saved: " + score + "/" + ch.max); return closeSheet();
    }
    case "qmetric": {
      const mEl = $("#d-metric"); if (mEl) mEl.value = v;
      $(".qmetrics button").forEach(b => b.classList.toggle("on", b.dataset.v === v));
      return;
    }
    case "ready": {
      S.readiness = v;
      const rp = PE().readinessPlan(v);
      S.len = rp.recommended_min;
      save(); render(); toast("Readiness: " + rp.label + " (" + rp.recommended_min + " min)"); return;
    }
    case "mental": {
      if (!canWrite()) return;
      ensureRound();
      const hn = +v || roundHole();
      S.round.mental[hn] = S.round.mental[hn] || {commit:false, reset:false};
      S.round.mental[hn][k] = !S.round.mental[hn][k];
      save(); render(); return;
    }
    case "yardages": openSheet("yardages"); return;
    case "connect-arccos": openSheet("connect-arccos"); return;
    case "ask-connect": toast("Say “Connect my Arccos” in chat. Sign-in opens on your computer."); return;
    case "check-arccos": {
      fetch("./data/arccos_sync.json?t=" + Date.now()).then(r => r.ok ? r.json() : null).then(j => {
        if (j && j.connected){ applyArccosSync(j, true); closeSheet(); }
        else toast("No synced Arccos rounds found yet — use Sign in to Arccos.");
      }).catch(() => toast("Couldn’t check Arccos sync right now."));
      return;
    }
    case "today-more": return openSheet("today-more");
    case "hole-picker": return openSheet("hole-picker");
    case "pick-hole": ui.hole = +v; if (!preview){ S.round.hole = +v; save(); } closeSheet(); return;
    case "baseline": ui.blTee = 2; ui.blIron = 2; ui.blWedge = 2; ui.blPutt = 2; if (k) ui.ctx = {slot:+sv[1], step:k}; return openSheet("baseline");
    case "blstep": ui[k] = Math.max(0, Math.min(4, (ui[k] ?? 2) + +v)); render(true); return;
    case "save-baseline": {
      const total = (ui.blTee || 0) + (ui.blIron || 0) + (ui.blWedge || 0) + (ui.blPutt || 0);
      const scores = [["driving", ui.blTee], ["approach", ui.blIron], ["short_game", ui.blWedge], ["putting", ui.blPutt]].sort((a, b) => a[1] - b[1]);
      const area = scores[0][0];
      S.loop.retests.push({date:S.date, area, challenge_id:"BASELINE_16", level:1, score:total, max:16, pct:+(total/16).toFixed(2), passed:total >= 10});
      S.loop.incumbent_area = area;
      if (ui.ctx && ui.ctx.slot){ markStep(ui.ctx.slot, "warmup"); markStep(ui.ctx.slot, "technique"); markStep(ui.ctx.slot, "challenge"); }
      save(); toast("Baseline saved: " + total + "/15 · First focus: " + (AREA_N[area] || "Approach")); return closeSheet();
    }
    case "rftrouble": ui.rfTrouble = ui.rfTrouble === v ? "" : v; render(true); return;
    case "simcourse": ui.simHoles = null; ensureSimHoles(v); render(true); return;
    case "simshot": {
      const [hi, si] = k.split("-").map(Number);
      if (ui.simHoles && ui.simHoles[hi] && ui.simHoles[hi].shots[si]) ui.simHoles[hi].shots[si].result = v;
      render(true); return;
    }
    case "simsave": {
      const holes = ensureSimHoles(ui.simCourse || S.course);
      const res = PE().scoreSim(holes);
      if (!res.shots) return toast("Tap Hit, Miss, or Pen on at least one shot");
      S.loop.sims.push(Object.assign({date:S.date, course_id:ui.simCourse}, res));
      if (ui.ctx && ui.ctx.step) markStep(ui.ctx.slot, ui.ctx.step);
      ui.simHoles = null; save(); toast("6-Hole Sim saved: " + res.hit_pct + "% hits"); return closeSheet();
    }
    case "rfmode": ui.rfMode = v; render(true); return;
    case "rfsrc": ui.rfSrc = v; render(true); return;
    case "savelock": {
      S.loop.coach_lock = {active:true, priority_text:($("#cl-text").value || "").trim() || "Instructor priority",
        priority_area:$("#cl-area").value, drill_id:$("#cl-drill").value, next_lesson_date:$("#cl-date").value || ""};
      save(); render(); toast("Coach Lock enabled"); return;
    }
    case "unlock": S.loop.coach_lock.active = false; save(); render(); toast("Coach Lock released"); return;
    case "apply_esc": {
      const lk = computePrimaryLeak(data());
      if (lk.loop.decision === "ESCALATE") {
        S.loop.retests.push({date:S.date, area:lk.top ? lk.top.area : "approach", challenge_id:"ESCALATED", level:lk.loop.next_level, score:0, max:10, pct:0, passed:false, note:"Level advanced"});
        save(); render(); toast("Advanced to Level " + lk.loop.next_level);
      }
      return;
    }
    case "apply_swap": {
      const lk = computePrimaryLeak(data()), area = (lk.top && lk.top.area) || "approach";
      const until = new Date(pd(S.date).getTime() + 60 * 86400000);
      S.loop.demoted.push({drill_id:v, area, until:fd(until), reason:"4 flat sessions"});
      S.loop.active_drill = k || null;
      save(); render(); toast("Swapped drill to " + drillName(k || "next")); return;
    }
    case "copypkt": {
      const txt = packetText;
      if (navigator.clipboard) navigator.clipboard.writeText(txt).then(() => toast("Lesson packet copied")).catch(() => toast("Copy unavailable"));
      else toast("Select and copy text");
      return;
    }
    case "dlpkt": {
      const txt = packetText;
      const b = new Blob([txt], {type:"text/markdown"}), u = URL.createObjectURL(b), al = document.createElement("a");
      al.href = u; al.download = "caddie-lesson-packet-" + S.date + ".md"; al.click(); URL.revokeObjectURL(u); toast("Lesson packet downloaded"); return;
    }
    case "course": {
      if (preview){ ui.pvCourse = v; render(); return; }
      const busy = S.round.taps.some(t => !t.undone) || Object.keys(S.round.scores).length;
      if (busy && S.round.course !== v){ toast("Finish this round before switching course"); return; }
      S.course = v; S.round.course = v; ui.hole = null; save(); render(); return;
    }
    case "today-course": {
      if (preview){ ui.pvCourse = v; }
      else {
        const busy = S.round.taps.some(t => !t.undone) || Object.keys(S.round.scores).length;
        if (busy && S.round.course !== v){ toast("Finish this round before switching course"); S.tab = "round"; render(); return; }
        S.course = v; S.round.course = v; ui.hole = null; save();
      }
      S.tab = "round"; render(); return;
    }
    case "hole": ui.hole = +v; ui.replanYd = ""; if (!preview){ S.round.hole = +v; save(); } render(); return;
    case "replan-clear": ui.replanYd = ""; render(); return;
    case "prev-hole": { const nh = roundHole() > 1 ? roundHole() - 1 : 18; ui.hole = nh; ui.replanYd = ""; if (!preview){ S.round.hole = nh; save(); } render(); return; }
    case "next-hole": { const nh = roundHole() < 18 ? roundHole() + 1 : 1; ui.hole = nh; ui.replanYd = ""; if (!preview){ S.round.hole = nh; save(); } render(); return; }
    case "tee": recordTee(v); save(); render(); return;
    case "score": recordScore(+v, true); save(); render(); return;
    case "hpen": ensureRound(); S.round.penalties[roundHole()] = +v; save(); render(); toast("Hole " + roundHole() + ": " + v + " penalty"); return;
    case "nudge": { const h = roundHole(), par = roundCourse().holes[h - 1].par; recordScore(Math.max(1, Math.min(15, (S.round.scores[h] ?? par) + +v)), false); save(); render(); return; }
    case "undo": undo(); save(); render(); return;
    case "quiet": S.round.quiet = !S.round.quiet; save(); render(); toast(S.round.quiet ? "Quiet on: cues hidden" : "Quiet off"); return;
    case "finish": finishRound(); save(); render(); return;
    case "disp": { const avail = Object.keys(CI.dispersion(data().shots, D.insights.constants).clubs || {}), cur = dispClubs(avail), i = cur.indexOf(v);
      if (i >= 0){ if (cur.length > 1) cur.splice(i, 1); } else { cur.push(v); if (cur.length > 2) cur.shift(); }
      S.ins.disp = cur; if (!preview) save(); render(); return; }
    case "filt": ui.filt = v; ui.q = ""; render(); return;
    case "loground": ui.rfTrouble = ""; return openSheet("roundform");
    case "saveround": saveRound(); return;
    case "delround": if (confirm("Delete this round?")){ S.ins.rounds = S.ins.rounds.filter(r => r.id !== v); save(); render(); } return;
    case "paste": { const r = parsePaste($("#paste").value); if (r.error){ $("#csverr").textContent = r.error; return; } ui.mevoRows = r.shots; ui.mevoNote = r.note; render(); $("#mprev").scrollIntoView({block:"nearest"}); return; }
    case "flip": ui.mevoRows.forEach(s => { if (s.lateral_ss) s.lateral_ss = -s.lateral_ss; }); render(); return;
    case "mevosave": saveMevo(); save(); render(); return;
    case "mevocancel": ui.mevoRows = null; render(); return;
    case "export": exportBackup(); return;
    case "start": S.v5.start = v === "today" ? S.date : null; save(); render(); toast("Season start updated"); return;
    case "reset": if (confirm("Clear all Caddie data on this phone?") && confirm("This can’t be undone. Delete everything?")){ localStorage.removeItem(KEY); S = defState(); S.date = fd(new Date()); S.tab = "progress"; S.sub = "data"; ui.mevoRows = null; save(); render(); toast("All data cleared"); } return;
  }
});
document.addEventListener("input", e => {
  if (e.target.id === "dq"){ ui.q = e.target.value; $("#drows").innerHTML = drillRows(); }
  if (e.target.id === "replan-yd"){ ui.replanYd = e.target.value; const out = $("#replan-out") || $("#replan-slot"); if (out){ out.outerHTML = ui.replanYd ? replanFromYd(ui.replanYd) : '<div id="replan-slot"></div>'; } }
});
document.addEventListener("change", e => {
  const el = e.target;
  if (el.id === "csvfile" || el.id === "jsonfile" || el.id === "arccosfile"){
    const f = el.files && el.files[0]; if (!f) return;
    if (!canWrite()){ el.value = ""; return; }
    f.text().then(text => {
      if (el.id === "jsonfile") return importBackup(text);
      if (el.id === "arccosfile"){ try { applyArccosSync(JSON.parse(text), true); } catch(_) { toast("Couldn’t read Arccos sync JSON"); } return; }
      const r = parseMevoCSV(text);
      if (r.error){ ui.mevoRows = null; render(); $("#csverr").textContent = r.error; return; }
      ui.mevoRows = r.shots; ui.mevoNote = r.note; render();
    });
  }
  if (el.id === "start"){ if (!canWrite()) return; S.v5.start = el.value && el.value !== D.day_one ? el.value : null; save(); render(); toast("Season start updated"); }
});
document.addEventListener("toggle", e => {
  const d = e.target; if (!d.classList || !d.classList.contains("video")) return;
  const box = d.querySelector(".vframe");
  if (d.open && !box.firstChild){
    const f = document.createElement("iframe");
    f.src = "https://www.youtube-nocookie.com/embed/" + d.dataset.vid + "?playsinline=1&rel=0&modestbranding=1";
    f.title = box.dataset.title; f.referrerPolicy = "strict-origin-when-cross-origin"; f.allow = "encrypted-media; picture-in-picture"; f.allowFullscreen = true;
    box.appendChild(f);
  } else if (!d.open) box.innerHTML = "";
}, true);

function tick(){ if (!S || !D) return; const t = fd(new Date()); if (t !== S.date){ S.date = t; save(); render(true); } }
let swipeX = null;
document.addEventListener("touchstart", e => { if (S && S.tab === "round" && !ui.sheet && e.touches.length === 1) swipeX = e.touches[0].clientX; }, {passive:true});
document.addEventListener("touchend", e => {
  if (swipeX == null || !S || S.tab !== "round" || ui.sheet) return;
  const dx = e.changedTouches[0].clientX - swipeX; swipeX = null;
  if (Math.abs(dx) < 48) return;
  const h = roundHole(), next = dx < 0 ? Math.min(18, h + 1) : Math.max(1, h - 1);
  if (next !== h){ ui.hole = next; if (!preview){ S.round.hole = next; save(); } render(); }
}, {passive:true});
document.addEventListener("visibilitychange", () => { if (!document.hidden) tick(); });
window.addEventListener("focus", tick);
setInterval(tick, 60000);

async function boot(){
  S = load();
  try { D = await (await fetch("./data/caddie_data.json?v=35")).json(); }
  catch(e){ $("#view").innerHTML = '<div class="card"><b>Couldn’t load Caddie.</b><p class="small muted">Check your connection and reopen.</p></div>'; return; }
  try {
    const [arRes, spRes] = await Promise.all([
      fetch("./data/arccos_sync.json?v=35", { cache: "no-cache" }).catch(() => null),
      fetch("./data/shot_plans.json?v=35").catch(() => null)
    ]);
    if (spRes && spRes.ok) SP = await spRes.json();
    if (arRes && arRes.ok) applyArccosSync(await arRes.json(), false);
  } catch(_) {}
  S.date = fd(new Date());
  const [t, s] = (location.hash || "").replace("#/", "").split("/");
  if (TABS.some(x => x[0] === t)) S.tab = t;
  if (SUBS.some(x => x[0] === s)) S.sub = s;
  save(); render();
  if ("serviceWorker" in navigator){
    let reloaded = false; const had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener("controllerchange", () => { if (had && !reloaded){ reloaded = true; location.reload(); } });
    navigator.serviceWorker.register("./sw.js").then(r => r.update()).catch(() => {});
  }
}
boot();
})();
