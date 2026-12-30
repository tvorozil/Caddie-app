/* Caddie v10 — Adaptive Strokes-Gained Engine. Three tabs: Today · Round · Progress. */
(() => {
"use strict";
const KEY = "caddie.v1";
const APP_VERSION = 10;
const DOW = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"], MON = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const TABS = [
  ["today","Today",'<circle cx="12" cy="12" r="4.2"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7"/>'],
  ["round","Round",'<path d="M6 20.5V4"/><path d="M6 4.5h11.5l-2.8 4 2.8 4H6"/>'],
  ["progress","Progress",'<path d="M4 19.5h16"/><path d="M5 15l4.5-4.5 3 3L19 7"/><path d="M14.5 7H19v4.5"/>']
];
const SUBS = [["stats","Stats"],["drills","Drills"],["plan","Plan"],["data","Data"]];
const LENS = [15, 30, 60];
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
let preview = false;
let previewLen = null;
const ui = {sheet:null, stack:[], reps:null, q:"", filt:"you", mevoRows:null, mevoFlip:false, mevoNote:"", hole:null,
  rfMode:"sg", rfSrc:"arccos", seqSeed:10, simCourse:"beau_chene_magnolia", simHoles:null};
const demo = {cur:null};
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

/* ---------- State ---------- */
const defV5 = () => ({start:null, steps:{}, attempts:{}, src:{}, chalScore:{}});
const defIns = () => ({rounds:[], shots:[], tapArchive:[], buffer:false, lastClub:"7i", disp:["Dr","7i"]});
const defLoop = () => ({incumbent_area:null, active_drill:null, retests:[], drill_sessions:[], demoted:[],
  coach_lock:{active:false, priority_area:"approach", priority_text:"", drill_id:"", next_lesson_date:""}, sims:[]});
const newRound = course => ({course, hole:1, taps:[], scores:{}, penalties:{}, history:[], quiet:false});
function defState(){
  return {v5:defV5(), ins:defIns(), loop:defLoop(), date:null, tab:"today", sub:"stats", len:30, course:"beau_chene_magnolia",
    drillLogs:[], checks:[], feels:[], round:newRound(null), rounds:0};
}
function hydrate(raw){
  const s = Object.assign(defState(), raw || {});
  s.ins = Object.assign(defIns(), s.ins || {});
  s.v5 = Object.assign(defV5(), s.v5 || {});
  s.loop = Object.assign(defLoop(), s.loop || {});
  s.loop.coach_lock = Object.assign(defLoop().coach_lock, s.loop.coach_lock || {});
  s.loop.retests = s.loop.retests || []; s.loop.drill_sessions = s.loop.drill_sessions || [];
  s.loop.demoted = s.loop.demoted || []; s.loop.sims = s.loop.sims || [];
  s.round = Object.assign(newRound(s.course), s.round || {});
  s.round.scores = s.round.scores || {}; s.round.penalties = s.round.penalties || {};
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
function weekDone(){ const n = doneCount(1) + doneCount(2) + doneCount(3); return Object.assign(PE().weekProgress(n, 9, PC().complete_pct), {steps:n}); }
const everDone = () => Object.values(S.v5.steps).some(o => SLOTS.some(k => o[k]));

function sessions(){
  const d = data(), lk = computePrimaryLeak(d);
  const frozen = list => list.map(s => { const f = slotSteps(s.slot).def; return f ? Object.assign({}, f, {slot:s.slot, rank: lk.ranked.findIndex(x => x.id === f.cat) + 1}) : s; });
  if (!preview && !lk.hasSample && lk.loop.decision !== "COACH_LOCK"){
    return frozen([1,2,3].map(slot => ({slot, baseline:true, cat:"approach_strike", area:"approach",
      title: slot === 1 && !everDone() ? "Day 1 Baseline · Random Transfer Test" : "Baseline · Establish Your Miss",
      drill1:"D30", drill2:"AS02", challenge:"CH_RAND_APP"})));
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
  const ch = PE().CH(s.challenge) || PE().CH("CH_RAND_APP"), a = drillName(s.drill1);
  if (len === 15) return [
    {slot:"warmup", kind:"done", min:2, t:"Quick loosen-up", sub:"5 easy half-swings, no targets", btn:"Mark done"},
    {slot:"technique", kind:"drill", drill:s.drill1, min:3, t:"External-focus cue", sub: CUE[s.drill1] || a, btn:"View cue"},
    {slot:"challenge", kind:"chal", ch:ch.id, min:10, t:ch.name, sub:"Random transfer test · new club & target every ball", btn:"Score test"}];
  if (len === 30) return [
    {slot:"warmup", kind:"done", min:3, t:"Warm-up", sub:"Easy mobility + 5 rehearsal swings", btn:"Mark done"},
    {slot:"technique", kind:"drill", drill:s.drill1, min:12, t:a + " (Blocked)", sub:"External cue: " + (CUE[s.drill1] || "Hold one clear target feel"), btn:"Open drill"},
    {slot:"challenge", kind:"chal", ch:ch.id, min:15, t:ch.name, sub:"Random transfer test · 65–70% pass target", btn:"Score test"}];
  return [
    {slot:"warmup", kind:"drill", drill:s.drill1, min:20, t:a + " (Blocked)", sub:"External cue: " + (CUE[s.drill1] || "Build the feel cleanly"), btn:"Open drill"},
    {slot:"technique", kind:"chal", ch:ch.id, min:20, t:ch.name, sub:"Random transfer test · alternating clubs & targets", btn:"Score test"},
    {slot:"challenge", kind:"sim", min:20, t:"6-Hole Beau Chene Sim", sub:"Projector bay · score hit/miss/penalty per shot", btn:"Launch 6-Hole Sim"}];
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
  const se = season(), R = S.tab === "round";
  const label = se.pre ? "Pre-season · " + short(S.v5.start || D.day_one) : "Week " + se.week + " · 23 → 9";
  $("#top").className = "top" + (R ? " pine" : "");
  $("#top").innerHTML = '<div class="brand"><img src="./icons/apple-touch-icon.png" alt="" width="30" height="30"><div class="brand-text"><h1>Caddie</h1><p>' + esc(full(S.date) + " · " + label) + '</p></div></div>'
    + '<button class="pv' + (preview ? " on" : "") + '" data-a="preview" aria-pressed="' + preview + '"' + (preview ? ' aria-label="Preview on. Return to My data"' : '') + '>Preview</button>';
  const meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.setAttribute("content", R ? "#0D2B1E" : "#F6F3EC");
}
/* ---------- TODAY ---------- */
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
  const label = lp.decision === "RETEST_DUE" ? "Bi-Weekly Retest Due" : DECISION_N[lp.decision];
  return '<section class="card loop-card ' + (lp.decision === "ESCALATE" ? "good" : "") + '"><p class="eyebrow">' + esc(label) + '</p><p class="leak-t">' + esc(title) + '</p>'
    + '<p class="small muted">' + esc(loopReason(lp)) + '</p>' + actions[lp.decision] + '</section>';
}
function todayView(){
  const d = data(), lk = computePrimaryLeak(d), list = sessions(), s = nextSlot(list), len = curLen(), w = weekDone();
  const rk = lk.ranking;
  let hero, cue = "";
  if (s){
    const done = doneCount(s.slot), ch = PE().CH(s.challenge) || PE().CH("CH_RAND_APP");
    cue = CUE[s.drill1] || (drillById(s.drill1) || {}).cue_phrase || "Commit to one small target.";
    const eyebrow = s.baseline ? "Today’s focus · Baseline" : ("Session " + s.slot + " of 3 · " + (lk.loop.decision === "COACH_LOCK" ? "Coach Lock" : esc(AREA_N[s.area] || "Practice")));
    const why = len === 15 ? ("Transfer test: " + ch.name) : (drillName(s.drill1) + " · " + ch.name + (len === 60 ? " · 6-Hole Sim" : ""));
    hero = '<section class="hero"><img src="./images/hero-fairway.jpg" alt="" width="358" height="96"><div class="hero-b">'
      + '<div class="rowb"><p class="eyebrow">' + eyebrow + '</p></div>'
      + '<h2>' + esc(s.title) + '</h2><p class="hero-why">' + esc(why) + '</p>'
      + (rk.n_rounds ? '<p class="hero-conf hero-conf-line">' + esc(confText(rk)) + '</p>' : '')
      + (rk.hysteresis_held ? '<p class="hero-why">Keeping this focus while more rounds come in.</p>' : '')
      + lenPills()
      + '<button class="start" data-a="session" data-v="' + s.slot + '">' + (done ? "Continue Today’s Session (" + done + "/3)" : "Start Today’s Session") + '<span aria-hidden="true">→</span></button>'
      + '</div></section>';
  } else {
    hero = '<section class="hero"><div class="hero-b"><p class="eyebrow">This week</p><h2>All three sessions done</h2><p class="hero-why">You hit ' + w.done + ' of 9 steps. Rest, play Beau Chene, or run a 6-hole bay sim.</p>'
      + '<button class="start" data-a="tab" data-v="round">Open Round<span aria-hidden="true">→</span></button></div></section>';
  }
  const dots = Array.from({length:9}, (_, i) => '<i class="' + (i < w.done ? "on" : "") + (i === w.need - 1 ? " goal" : "") + '"></i>').join("");
  return loopBanner(lk) + hero
    + (cue ? '<p class="cue">“' + esc(cue) + '”</p>' : '')
    + '<section class="card week" aria-label="This week progress"><div class="rowb"><p class="eyebrow">This week</p><p class="small"><b>' + w.done + '/9 steps</b> · goal ' + w.need + '</p></div><div class="dots">' + dots + '</div></section>'
    + leakCard(d, false)
    + '<button class="row-link today-sim" data-a="sim"><span>Play a 6-hole bay sim</span>' + CHEV + '</button>'
    + '<div class="quiet-links"><button data-a="goto" data-v="drills">Browse drill library →</button><button data-a="goto" data-v="plan">View plan →</button></div>';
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
function roundView(){
  const R = S.round, c = roundCourse(), h = roundHole(), hole = c.holes[h - 1], tee = c.thad_tee || "White";
  const yards = hole.yards[tee] ?? hole.yards.White;
  const scores = preview ? {} : R.scores, pens = preview ? {} : (R.penalties || {}), tap = preview ? null : tapOn(h), sc = scores[h], hp = pens[h] || 0;
  const marked = {}; if (!preview) R.taps.filter(t => !t.undone).forEach(t => marked[t.hole] = 1);
  const cid = courseId(), tp = toPar(scores, c);
  const totPen = Object.values(pens).reduce((a, b) => a + (+b || 0), 0);
  const taps = preview ? [] : R.taps.filter(t => !t.undone);
  const rule = PE().decadeRule(hole);
  const teeBtn = (v, label, sub, cls) => '<button class="tee ' + (cls || "") + (tap && tap.tap === v ? " on" : "") + '" data-a="tee" data-v="' + v + '" aria-pressed="' + !!(tap && tap.tap === v) + '"><b>' + label + '</b><span>' + sub + '</span></button>';
  return '<section class="rpanel"><div class="courses">' + [["beau_chene_magnolia","Magnolia"],["beau_chene_oak","Oak"]].map(([v, l]) => '<button data-a="course" data-v="' + v + '" class="' + (cid === v ? "on" : "") + '" aria-pressed="' + (cid === v) + '">' + l + '</button>').join("") + '</div>'
    + '<div class="holes" role="group" aria-label="Choose hole">' + c.holes.map(x => '<button data-a="hole" data-v="' + x.hole + '" class="' + (x.hole === h ? "on" : "") + (scores[x.hole] != null ? " scored" : marked[x.hole] ? " marked" : "") + '" aria-label="Hole ' + x.hole + '">' + x.hole + '</button>').join("") + '</div>'
    + '<div class="hinfo"><b>Hole ' + h + '</b><span>Par ' + hole.par + '</span><span>' + yards + ' yd</span><span>HCP ' + hole.hcp + '</span></div></section>'
    + (R.quiet ? "" : '<div class="decade"><p class="eyebrow">Lefty DECADE Rule · Hole ' + h + '</p><p class="oncue">' + esc(rule) + '</p><p class="routine">20s routine: target, rehearse, commit. Miss: exhale, reset.</p></div>')
    + '<div class="pad">' + teeBtn("Good","Good","in play","good") + teeBtn("Left","← Left","slice side") + teeBtn("Right","→ Right","hook side") + teeBtn("Short","↓ Short","came up short") + teeBtn("Blow-up","Blow-up","double +","blow") + '</div>'
    + '<div class="scorebox"><div class="rowb pen-row"><p class="eyebrow">Hole ' + h + ' score</p><div class="pen-controls" role="group" aria-label="Penalties on hole ' + h + '"><span>Penalties</span>'
    + [0, 1, 2].map(p => '<button data-a="hpen" data-v="' + p + '" aria-pressed="' + (hp === p) + '" aria-label="' + p + ' penalties" class="' + (hp === p ? "on" : "") + '">' + (p ? "+" + p : "0") + '</button>').join("") + '</div></div>'
    + '<div class="pars">' + PARS.map(([l, off]) => { const v = hole.par + off, on = off === 3 ? (sc != null && sc >= v) : sc === v;
        return '<button data-a="score" data-v="' + v + '" class="' + (on ? "on" : "") + '"><b>' + l + '</b><span>' + (off === 3 ? v + "+" : v) + '</span></button>'; }).join("")
    + '</div>'
    + '<div class="exact">' + (sc != null
        ? '<button data-a="nudge" data-v="-1" aria-label="One less">−</button><span>' + sc + ' strokes</span><button data-a="nudge" data-v="1" aria-label="One more">+</button>'
        : '<span class="tally">' + (tp.n ? '<b>' + fmtPar(tp.t) + '</b> thru ' + tp.n + ' · ' : '') + totPen + ' pen · ' + tp.doubles + ' double+</span>')
    + '<button class="next" data-a="hole" data-v="' + Math.min(18, h + 1) + '">Next hole ›</button></div>'
    + (sc != null ? '<p class="tally round-total">' + (tp.n ? fmtPar(tp.t) + ' thru ' + tp.n + ' · ' : '') + totPen + ' pen · ' + tp.doubles + ' double+</p>' : '')
    + '</div>'
    + '<div class="rbar round-actions"><button data-a="undo">↶ Undo</button><button class="' + (R.quiet ? "on" : "") + '" data-a="quiet" aria-pressed="' + !!R.quiet + '">' + (R.quiet ? "Quiet on" : "Quiet") + '</button><button data-a="finish">Reset holes</button><button class="finish" data-a="loground">Finish &amp; Log SG<span>60s</span></button></div>';
}

/* ---------- PROGRESS: Stats ---------- */
function leakCard(d, inStats){
  const lk = computePrimaryLeak(d), rk = lk.ranking, top = lk.top;
  if (!lk.hasSample) return inStats ? "" : '<button class="card cta-row" data-a="goto" data-v="stats"><span>Log a round or Mevo shots to pinpoint your #1 leak</span>' + CHEV + '</button>';
  if (!top) return "";
  const isLock = lk.loop.decision === "COACH_LOCK";
  const lead = top.drills && top.drills[0];
  const raw = rk.n_rounds ? areaRaw(lk, top.area) : null;
  const srcNote = rk.n_rounds ? (AREA_N[top.area] || "Area") + " · " + (rk.estimate ? "estimated from scorecard" : "True SG (" + rk.sources.map(sourceName).join(", ") + ")") : "Pattern in your Mevo shots. Log a round to size it.";
  const val = raw != null ? '<div class="leak-v ' + sgClass(raw) + '"><b>' + fmtSG2(raw) + '</b><span>strokes / round</span></div>' : "";
  const body = '<div class="grow"><p class="eyebrow">' + (isLock ? "Coach Lock Priority" : "#1 leak · vs " + GOAL() + " HCP") + '</p>'
    + '<p class="leak-t" data-leak="' + esc(top.id) + '">' + esc(top.title) + '</p>'
    + (inStats ? (raw == null ? '<p class="muted small">' + esc(srcNote) + '</p>' : '') + '<span class="badge ' + confClass(rk.confidence) + '">' + esc(confText(rk)) + '</span>' : '<p class="muted small">' + esc(srcNote) + '</p>') + '</div>' + val;
  if (!inStats) return '<button class="card leak" data-a="goto" data-v="stats">' + body + '</button>';
  return '<section class="card leak leak-detail"><div class="rowb leak-main">' + body + '</div></section>'
    + (lead ? '<button class="row-link" data-a="drill" data-v="' + esc(lead) + '"><span>Fix it: ' + esc(drillName(lead)) + '</span>' + CHEV + '</button>' : '');
}
function sgBars(d){
  const lk = computePrimaryLeak(d), sg = lk.sg, rk = lk.ranking;
  const max = Math.max(2, ...sg.categories.map(c => Math.abs(c.sg || 0)));
  const label = sg.estimate ? "Estimated from scorecard" : "True SG · " + sg.sources.map(sourceName).join(", ");
  const focus = rk.areas.find(a => a.id === (lk.top && lk.top.area)) || rk.areas[0];
  const extras = (sg.stats && sg.stats.penalties != null ? " · " + sg.stats.penalties + " pen/rd" : "") + (sg.stats && sg.stats.blowups != null ? " · " + sg.stats.blowups + " double+/rd" : "");
  const est = focus ? (focus.blended > 0 ? -focus.blended : 0) : null;
  return '<section class="card"><h3>Strokes gained vs ' + GOAL() + ' HCP</h3>'
    + '<p class="small muted">' + esc(label) + '<br>' + roundsN(sg.n_rounds) + (sg.stats && sg.stats.score ? " · avg " + sg.stats.score : "") + extras + '</p>'
    + '<div class="sg-axis" aria-hidden="true"><span></span><div><span>Lost</span><span>Gained</span></div><span></span></div>'
    + sg.categories.map(c => {
      const v = c.sg, w = Math.min(50, Math.abs(v || 0) / max * 50);
      return '<div class="sg" data-area="' + esc(c.id) + '"><span>' + esc(c.name) + '</span><div class="track"><i class="' + (v < 0 ? "neg" : "pos") + '" style="width:' + w + '%;' + (v < 0 ? "right:50%" : "left:50%") + '"></i></div><b class="' + sgClass(v) + '">' + fmtSG2(v) + '</b></div>';
    }).join("")
    + (focus ? '<div class="estimate"><div class="rowb"><b class="estimate-title">Estimate used for practice</b><b class="estimate-value ' + sgClass(est) + '">' + fmtSG2(est) + '</b></div>'
      + '<p class="small muted">For ' + esc(AREA_N[focus.id] || focus.name) + ', Caddie combines your rounds with typical golfer data, relying more on your own results as you log rounds.</p>'
      + (rk.hysteresis_held ? '<p class="small muted mt8">Keeping your current focus. Caddie switches only after at least ' + rk.hysteresis_min_rounds + ' rounds show another area is clearly costing more.</p>' : '')
      + '</div>' : '')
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
  const disp = (CI.dispersion(d.shots, D.insights.constants).clubs || {}), avail = Object.keys(disp);
  if (!avail.length) return "";
  const shown = dispClubs(avail), cols = ["#0D2B1E","#8A6414"];
  const pts = shown.flatMap(c => disp[c].points);
  const xm = Math.max(25, Math.ceil(Math.max(...pts.map(p => Math.abs(p[0])), 10) / 5) * 5);
  const y0 = Math.max(0, Math.floor((Math.min(...pts.map(p => p[1])) - 15) / 10) * 10);
  const y1 = Math.ceil((Math.max(...pts.map(p => p[1])) + 15) / 10) * 10;
  const W = 320, H = 228, L = 34, R = 12, T = 10, B = 42, pw = W - L - R, ph = H - T - B;
  const X = x => L + (xm - x) / (2 * xm) * pw, Y = y => T + (y1 - y) / Math.max(1, y1 - y0) * ph, cx = X(0);
  let g = ""; for (let i = 0; i < 6; i++) g += '<rect x="' + (L + i * pw / 6) + '" y="' + T + '" width="' + (pw / 6) + '" height="' + ph + '" fill="' + (i % 2 ? "#DCEBDD" : "#E9F3EA") + '"/>';
  g += '<line x1="' + cx + '" y1="' + T + '" x2="' + cx + '" y2="' + (T + ph) + '" stroke="#8A6414" stroke-dasharray="4 4"/>';
  for (let y = y0; y <= y1; y += Math.max(20, Math.round((y1 - y0) / 4 / 10) * 10)){
    const yy = Y(y);
    g += '<line x1="' + L + '" y1="' + yy + '" x2="' + (W - R) + '" y2="' + yy + '" stroke="#B9D2BE"/><text x="' + (L - 5) + '" y="' + (yy + 4) + '" text-anchor="end">' + y + '</text>';
  }
  shown.forEach((c, i) => {
    const o = disp[c], col = cols[i % cols.length];
    if (o.ellipse){ const e = o.ellipse, rx = e.a / (2 * xm) * pw, ry = e.b / Math.max(1, y1 - y0) * ph, deg = (e.theta * 180 / Math.PI).toFixed(1);
      g += '<ellipse cx="' + X(e.cx).toFixed(1) + '" cy="' + Y(e.cy).toFixed(1) + '" rx="' + rx.toFixed(1) + '" ry="' + ry.toFixed(1) + '" transform="rotate(' + deg + ' ' + X(e.cx).toFixed(1) + ' ' + Y(e.cy).toFixed(1) + ')" fill="' + col + '" fill-opacity=".14" stroke="' + col + '" stroke-width="1.6" clip-path="url(#clip)"/>'; }
    o.points.forEach(p => { g += '<circle cx="' + X(p[0]).toFixed(1) + '" cy="' + Y(p[1]).toFixed(1) + '" r="3.4" fill="' + col + '" fill-opacity=".8" clip-path="url(#clip)"/>'; });
  });
  return '<section class="card"><h3>Dispersion (lefty)</h3><div class="chips">'
    + avail.map(c => { const i = shown.indexOf(c); return '<button data-a="disp" data-v="' + esc(c) + '" class="' + (i >= 0 ? "on c" + i : "") + '">' + esc(c) + '</button>'; }).join("")
    + '</div><svg class="plot" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Left-handed shot dispersion"><clipPath id="clip"><rect x="' + L + '" y="' + T + '" width="' + pw + '" height="' + ph + '"/></clipPath>' + g
    + '<text x="' + L + '" y="' + (H - 22) + '">← Left (slice)</text><text x="' + (W - R) + '" y="' + (H - 22) + '" text-anchor="end">Right (hook) →</text><text x="' + cx + '" y="' + (H - 5) + '" text-anchor="middle">Carry (yd) · edges ±' + xm + ' yd offline</text></svg></section>';
}
function bagDetails(d){
  const res = CI.smartDistances(d.shots, 0, D.insights.constants);
  if (!res.clubs.length) return "";
  return '<details class="card fold"><summary><b>Club distances</b><span class="small muted">' + res.clubs.length + ' clubs</span>' + CHEV + '</summary><table><thead><tr><th>Club</th><th>Carry</th><th>Total</th><th>Shots</th></tr></thead><tbody>'
    + res.clubs.map(c => '<tr><td>' + esc(c.club) + '</td><td>' + Math.round(c.carry) + '</td><td>' + (c.total == null ? "–" : Math.round(c.total)) + '</td><td>' + c.n + '</td></tr>').join("") + '</tbody></table></details>';
}
function loggedRounds(){
  if (preview || !S.ins.rounds.length) return "";
  return '<details class="card fold"><summary><b>Logged rounds</b><span class="small muted">' + S.ins.rounds.length + '</span>' + CHEV + '</summary>'
    + S.ins.rounds.slice().reverse().map(r => '<div class="logrow"><span><b>' + short(r.date) + '</b> · ' + esc((D.courses[r.course_id] || {}).short || "") + ' · ' + r.score + ' <span class="small muted">' + esc(sourceName(r.source)) + '</span></span><button class="btn line" data-a="delround" data-v="' + esc(r.id) + '">Delete</button></div>').join("") + '</details>';
}
function statsView(){
  const d = data(), has = d.rounds.length || d.shots.length;
  const btns = '<div class="two"><button class="btn" data-a="loground">+ Log Round SG</button><button class="btn line" data-a="goto" data-v="data">+ Mevo CSV</button></div>';
  if (!has) return '<section class="card empty"><h3>Your real numbers start here</h3><p class="small muted">Log a 60-second Arccos or Shot Scope round, or import a Mevo CSV. Caddie compares you with a ' + GOAL() + ' handicap and names one thing to fix first.</p></section>' + btns + simsCard(d);
  return leakCard(d, true) + btns + (d.rounds.length ? sgBars(d) : "") + simsCard(d) + dispersionCard(d) + bagDetails(d) + loggedRounds();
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
  const q = ui.q.trim().toLowerCase(); let list;
  if (q) list = D.drills.filter(d => (d.drill_name + " " + d.fault_name).toLowerCase().includes(q));
  else if (ui.filt === "you") list = forYou().map(drillById).filter(Boolean);
  else if (ui.filt === "video") list = D.drills.filter(d => VIDEOS[d.id]);
  else if (ui.filt === "all") list = D.drills;
  else list = D.drills.filter(d => areaOfDrill(d) === ui.filt);
  return list.length ? list.map(d => '<button class="drow" data-a="drill" data-v="' + d.id + '"><span class="gl">' + CD.glyph(CD.kindFor(d)) + '</span><span class="dn"><b>' + esc(clean(d.drill_name)) + '</b><span>' + esc(d.fault_name) + (VIDEOS[d.id] ? " · ▶ " + VIDEOS[d.id].dur : "") + '</span></span>' + CHEV + '</button>').join("") : '<p class="small muted pad16">No drills match.</p>';
}
function drillsView(){
  return '<input id="dq" type="search" placeholder="Search drills or misses" aria-label="Search drills" value="' + esc(ui.q) + '">'
    + '<div class="chips">' + FILTERS.map(([v, l]) => '<button data-a="filt" data-v="' + v + '" class="' + (ui.filt === v ? "on" : "") + '" aria-pressed="' + (ui.filt === v) + '">' + l + (v === "all" ? " (" + D.drills.length + ")" : "") + '</button>').join("") + '</div>'
    + '<section class="card list" id="drows">' + drillRows() + '</section>';
}

/* ---------- PROGRESS: Plan (Coach Lock + Adaptive Loop + Weekly Sessions) ---------- */
function planView(){
  const d = data(), lk = computePrimaryLeak(d), list = sessions(), w = weekDone(), sn = season();
  const lock = (d.loop && d.loop.coach_lock) || {};
  const dem = PE().activeDemoted((d.loop && d.loop.demoted) || [], S.date);
  const coachCard = '<section class="card coach-card' + (lock.active ? ' is-locked' : '') + '"><div class="rowb"><div><p class="eyebrow">Your instructor</p><h3>Coach Lock</h3></div>'
    + '<span class="badge ' + (lock.active ? "lock" : "lo") + '">' + (lock.active ? "Locked" : "Off") + '</span></div>'
    + '<p class="small muted">Keep one priority from your instructor between monthly lessons.</p>'
    + '<label class="f mt8"><span>Instructor’s priority</span><input id="cl-text" type="text" placeholder="e.g. Forward low point on irons" value="' + esc(lock.priority_text || "") + '"></label>'
    + '<div class="two"><label class="f"><span>Focus area</span><select id="cl-area">'
    + Object.entries(AREA_N).map(([k, l]) => '<option value="' + k + '"' + (lock.priority_area === k ? " selected" : "") + '>' + l + '</option>').join("")
    + '</select></label><label class="f"><span>Next lesson date</span><input id="cl-date" type="date" value="' + esc(lock.next_lesson_date || "") + '"></label></div>'
    + '<label class="f"><span>Assigned drill (optional)</span><select id="cl-drill"><option value="">Auto from area</option>'
    + D.drills.slice(0, 25).map(dr => '<option value="' + dr.id + '"' + (lock.drill_id === dr.id ? " selected" : "") + '>' + esc(clean(dr.drill_name)) + '</option>').join("")
    + '</select></label>'
    + '<div class="two"><button class="btn" data-a="savelock">' + (lock.active ? "Update Lock" : "Enable Coach Lock") + '</button>'
    + (lock.active ? '<button class="btn line" data-a="unlock">Unlock</button>' : '<button class="btn line" data-a="packet">Lesson Packet</button>') + '</div></section>';

  const adaptive = '<section class="card"><p class="eyebrow">Practice adjustments</p><div class="rowb"><h3>' + esc(DECISION_N[lk.loop.decision] || "Stay the course") + '</h3></div>'
    + '<p class="small muted">' + esc(loopReason(lk.loop)) + '</p>'
    + (dem.length ? '<p class="small muted mt8">Resting drills: ' + esc(dem.map(drillName).join(", ")) + '</p>' : '')
    + '<button class="row-link mt8" data-a="packet"><span>Coach lesson packet</span>' + CHEV + '</button>'
    + '<button class="row-link" data-a="sim"><span>6-hole bay sim</span>' + CHEV + '</button></section>';

  const wkCard = '<section class="card"><div class="rowb"><h3>' + (sn.pre ? "Pre-season week" : "Week " + sn.week) + '</h3><span class="small"><b>' + w.done + '/9</b> · goal ' + w.need + '</span></div>'
    + '<p class="small muted">Three sessions. Pick the length that fits the day.</p>' + lenPills()
    + list.map(s => '<button class="row-link" data-a="session" data-v="' + s.slot + '"><span class="dn"><b>Session ' + s.slot + ' · ' + esc(s.title) + '</b><span>' + esc(drillName(s.drill1)) + ' · ' + esc((PE().CH(s.challenge) || {}).name || "Transfer test") + '</span></span><b>' + doneCount(s.slot) + '/3</b>' + CHEV + '</button>').join("") + '</section>';

  const chapters = [["23 → 18","Stop the blow-ups",["Under 3 double bogeys or worse a round","1.5 penalty strokes a round or fewer","No more than one double chip every three rounds","Handicap 19.5 or lower and falling"]],
    ["18 → 14","Short game",["Three-putt on 4% of holes or fewer","Up and down 37% of the time","Handicap 15.0 or lower and falling"]],
    ["14 → 9","Precision",["Greens in regulation climbing","Stock yardages dialled on the Mevo","Handicap 9.9 or lower, then on to 9"]]];
  const hi = (D.player || {}).handicap_index_start ?? 23, now = hi > 18 ? 0 : hi > 14 ? 1 : 2;
  const road = '<details class="card fold"><summary><div><b class="fold-title">23 → 9 Roadmap</b><span class="small muted fold-sub">Two to three years, three chapters</span></div>' + CHEV + '</summary><ol class="road">'
    + chapters.map((c,i) => '<li class="' + (i === now ? "cur" : "") + '"><p><b>' + c[0] + ' · ' + c[1] + '</b>' + (i === now ? '<span class="here">You are here</span>' : '') + '</p>' + (i === now ? '<ul>' + c[2].map(x => '<li>' + x + '</li>').join("") + '</ul>' : '') + '</li>').join("") + '</ol></details>';
  const ladder = '<details class="card fold"><summary><b>Transfer tests</b><span class="small muted">' + PC().challenges.length + ' tests</span>' + CHEV + '</summary>'
    + PC().challenges.map(c => { const st = PE().levelState(c, d.attempts[c.id] || []); return '<button class="row-link" data-a="challenge" data-v="' + c.id + '"><span>' + esc(c.name) + '</span><b class="small">' + (st.n ? "L" + st.level + " · best " + st.pb : "Not started") + '</b>' + CHEV + '</button>'; }).join("") + '</details>';
  return coachCard + adaptive + wkCard + road + ladder;
}
/* ---------- PROGRESS: Data ---------- */
function dataView(){
  const sn = season(), rows = ui.mevoRows;
  const side = v => v == null ? "–" : Math.abs(v) < 0.05 ? "0" : (v > 0 ? "L " : "R ") + Math.abs(v).toFixed(0);
  const f = v => v == null ? "–" : Math.round(v);
  const mevoPrev = rows ? '<div class="mprev" id="mprev"><p><b>' + rows.length + ' shots ready</b> · check left/right before saving</p>'
    + '<p class="small muted">Left-handed: positive offline = left (slice).' + (ui.mevoNote ? ' ' + esc(ui.mevoNote) : '') + '</p>'
    + '<div class="tscroll"><table><thead><tr><th>Club</th><th>Carry</th><th>Total</th><th>Off</th></tr></thead><tbody>'
    + rows.slice(0,8).map(x => '<tr><td>' + esc(x.club) + '</td><td>' + f(x.carry) + '</td><td>' + f(x.total) + '</td><td>' + side(x.lateral_ss) + '</td></tr>').join("") + '</tbody></table></div>'
    + (rows.length > 8 ? '<p class="small muted">…and ' + (rows.length-8) + ' more</p>' : '')
    + '<div class="two mt8"><button class="btn" data-a="mevosave">Save shots</button><button class="btn line" data-a="flip">Flip L / R</button></div><button class="btn line full" data-a="mevocancel">Cancel</button></div>' : "";
  return '<section class="card"><h3>Import Mevo CSV</h3><p class="small muted">The session export from FlightScope Mevo Gen 2. See your shots before anything is saved.</p>'
    + '<label class="btn full mt8">Choose CSV file<input id="csvfile" type="file" accept=".csv,text/csv,text/plain" hidden></label>'
    + '<p class="err" id="csverr" role="alert"></p>' + mevoPrev
    + '<details class="fold mt8"><summary><b>+ Paste Mevo shots</b>' + CHEV + '</summary><p class="small muted">Paste your club, carry, total and offline columns.</p><textarea id="paste" rows="4" aria-label="Paste shots" placeholder="Club,Carry,Total,Lateral"></textarea><button class="btn line full" data-a="paste">Preview pasted rows</button></details>'
    + '<p class="small muted">' + S.ins.shots.length + ' shot' + (S.ins.shots.length === 1 ? '' : 's') + ' saved on this phone.</p></section>'
    + '<section class="card"><h3>Backup &amp; sync</h3><p class="small muted">Export a JSON backup now and then. To keep your daily and Sunday briefs aligned, save the export as <code>data/pwa_state.json</code>.</p>'
    + '<div class="two"><button class="btn" data-a="export">Export backup</button><label class="btn line">Import backup<input id="jsonfile" type="file" accept="application/json,.json" hidden></label></div></section>'
    + '<section class="card"><h3>Season start date</h3><p class="small muted">' + (S.v5.start ? "Set to " + short(S.v5.start) : "Default: " + short(D.day_one)) + (sn.pre ? " · pre-season now" : " · week " + sn.week + " today") + '</p>'
    + '<input type="date" id="start" aria-label="Season start date" value="' + esc(S.v5.start || D.day_one) + '">'
    + '<div class="two"><button class="btn line" data-a="start" data-v="today">Start today</button><button class="btn line" data-a="start" data-v="">Use ' + esc(short(D.day_one)) + '</button></div></section>'
    + '<section class="card"><h3>Reset</h3><p class="small muted">Clears every round, shot and session on this phone.</p><button class="btn danger full" data-a="reset">Clear all local data</button></section>'
    + '<p class="small muted ver">Caddie v' + APP_VERSION + '</p>';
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
    else if (x.kind === "sim") act = '<button class="btn" data-a="sim" data-k="' + x.slot + '">' + x.btn + '</button>';
    return '<li class="step' + (ok ? " done" : isCur ? " cur" : "") + '"><span class="num">' + (ok ? "✓" : i + 1) + '</span><div><div class="rowb"><h3>' + esc(x.t) + '</h3><span class="min">' + x.min + ' min</span></div><p class="small muted">' + esc(x.sub) + '</p><div class="acts">' + act + '</div></div></li>';
  }).join("");
  return sheetBar(len + "-minute session") + '<div class="sbody"><div class="shead"><p class="eyebrow">' + esc(AREA_N[s.area] || "Practice") + ' · ' + done + '/3 complete</p><h2>' + esc(s.title) + '</h2></div>' + lenPills() + '<ol class="steps">' + rows + '</ol>'
    + (done === 3 ? '<div class="card done-card"><p class="leak-t">Session complete</p><p class="small muted">Nice work. That is three steps on the week.</p><button class="btn full" data-a="close">Done</button></div>' : '') + '</div>';
}
const defReps = id => (drillById(id) && /putt/i.test(drillById(id).fault_name || "")) ? 15 : 15;
const unitFor = id => (drillById(id) && /putt/i.test(drillById(id).fault_name || "")) ? "putts" : "balls";

function drillSheet(id){
  const d = drillById(id); if (!d) return sheetBar("Drill") + '<div class="sbody"><p>Drill not found.</p></div>';
  const kind = CD.kindFor(d), v = VIDEOS[id], reps = ui.reps ?? defReps(id), sc = CD.scene(kind);
  const steps = STEPS_LH[id] || (d.steps || []).slice(0, 3);
  const logs = preview ? [] : (S.drillLogs || []).filter(l => l.id === id);
  const vidHtml = v ? '<details class="video" data-vid="' + esc(v.id) + '"><summary><span class="play" aria-hidden="true">▶</span><span><b>Source clip · ' + esc(v.ch) + '</b><span class="small muted">' + esc(v.dur) + ' · needs a connection</span></span>' + CHEV + '</summary>'
    + '<div class="vframe" data-title="' + esc(v.title) + '"></div><p class="small"><b>' + esc(v.title) + '</b></p><p class="small muted"><b>Lefty:</b> ' + esc(v.lh) + '</p>'
    + '<a class="row-link" href="https://www.youtube.com/watch?v=' + esc(v.id) + '" target="_blank" rel="noopener"><span>Open video</span>' + CHEV + '</a></details>' : "";
  return sheetBar("Drill") + '<div class="sbody"><div class="shead"><p class="eyebrow">' + esc(d.fault_name || "Practice") + '</p><h2>' + esc(clean(d.drill_name)) + '</h2>'
    + (WHY1[id] ? '<p class="small">' + esc(WHY1[id]) + '</p>' : '') + '</div>'
    + '<div class="demo" id="demo"><div class="demo-stage">' + CD.svg(kind) + '</div><div class="demo-ctl">'
    + '<button class="dplay" data-a="demo" data-v="play" data-demo="play" aria-label="Pause"><span class="i-pause">❚❚</span><span class="i-play">▶</span></button>'
    + '<div class="dsteps">' + sc.steps.map((x, i) => '<button data-a="demo" data-v="step' + i + '" data-step="' + i + '" aria-label="Demo step ' + (i + 1) + '">' + (i + 1) + '</button>').join("") + '</div>'
    + '<button class="dplay" data-a="demo" data-v="replay" aria-label="Replay">↻</button></div><p class="demo-cap">' + esc(sc.steps[0]) + '</p></div>'
    + '<p class="cue">“' + esc(CUE[id] || d.cue_phrase || "Commit to one clear external target.") + '”</p>'
    + '<ol class="how">' + steps.map(x => '<li>' + esc(x) + '</li>').join("") + '</ol>'
    + (/^D\d/.test(d.id) && !STEPS_LH[d.id] ? '<p class="small muted mb12"><b>Lefty:</b> mirror any left and right in these steps.</p>' : '')
    + (d.id === "WG01" ? '<p class="small rule">Practice green only (Rule 4.3a).</p>' : '')
    + vidHtml
    + '<div class="card"><p class="leak-t">Log your practice</p><label class="f mt8"><span>Session metric (optional, e.g. % solid strikes)</span><input id="d-metric" type="number" step="1" inputmode="numeric" placeholder="e.g. 60"></label>'
    + '<p class="small muted">' + (logs.length ? 'Logged ' + logs.length + '× · last ' + esc(short(logs[logs.length-1].date)) : 'This helps Caddie decide whether to keep or change the drill.') + '</p></div>'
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
    + '<div class="sim-summary"><div><b>' + scored.hit_pct + '%</b><span>target hits</span></div><div><b>' + scored.hits + '/' + scored.shots + '</b><span>shots hit</span></div><div><b>' + scored.penalties + '</b><span>penalties</span></div><div><b>' + fmtPar(scored.to_par) + '</b><span>sim score</span></div></div></section>'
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
function roundForm(){
  const isSg = ui.rfMode === "sg";
  return sheetBar("Log round") + '<div class="sbody"><div class="shead"><p class="eyebrow">After your round · about a minute</p><h2>Where did the strokes go?</h2></div>'
    + '<div class="lens" role="group" aria-label="Round entry type"><button data-a="rfmode" data-v="sg" class="' + (isSg ? "on" : "") + '">True SG (60s)</button><button data-a="rfmode" data-v="proxy" class="' + (!isSg ? "on" : "") + '">Scorecard estimate</button></div>'
    + (isSg
      ? '<div class="chips source-chips" role="group" aria-label="Data source">' + [["arccos","Arccos"],["shotscope","Shot Scope"],["manual","Manual SG"]].map(([v, l]) => '<button data-a="rfsrc" data-v="' + v + '" class="' + (ui.rfSrc === v ? "on" : "") + '">' + l + '</button>').join("") + '</div>'
        + '<div class="card form-card"><h3>Round details</h3><div class="two"><label class="f"><span>Course</span><select id="r-course"><option value="beau_chene_magnolia">Magnolia</option><option value="beau_chene_oak" ' + (S.course.includes("oak") ? "selected" : "") + '>Oak</option></select></label><label class="f"><span>Date</span><input id="r-date" type="date" value="' + S.date + '"></label></div>'
        + '<div>' + fld("r-score","Score","1","92") + '</div></div>'
        + '<div class="card form-card"><h3>Strokes gained</h3><p class="small muted mb12">Use negative numbers for losses and positive for gains.</p>'
        + '<div class="two">' + fld("r-sgd","SG Driving","0.1","-2.4") + fld("r-sga","SG Approach","0.1","-3.8") + '</div>'
        + '<div class="two">' + fld("r-sgs","SG Short Game","0.1","-1.5") + fld("r-sgp","SG Putting","0.1","-0.9") + '</div></div>'
        + '<details class="card fold"><summary><b>Optional extras</b><span class="small muted">Fairways, greens, putts</span>' + CHEV + '</summary>'
        + '<div class="two">' + fld("r-fir","Fairways hit","1") + fld("r-gir","Greens in reg.","1") + '</div>'
        + '<div class="two">' + fld("r-putts","Total putts","1") + fld("r-pen","Penalties","1") + '</div>'
        + '<div class="two">' + fld("r-blow","Doubles or worse","1") + fld("r-udpct","Up & down %","1","25") + '</div></details>'
      : '<p class="small muted mb12">An estimate from your scorecard. True SG from Arccos or Shot Scope is best when you have it.</p>'
        + '<div class="card form-card"><h3>Scorecard details</h3>' + '<div class="two"><label class="f"><span>Course</span><select id="r-course"><option value="beau_chene_magnolia">Magnolia</option><option value="beau_chene_oak" ' + (S.course.includes("oak") ? "selected" : "") + '>Oak</option></select></label><label class="f"><span>Date</span><input id="r-date" type="date" value="' + S.date + '"></label></div>'
        + '<div class="two">' + fld("r-score","Score") + fld("r-putts","Putts") + '</div>'
        + '<div class="two">' + fld("r-fir","Fairways hit") + fld("r-firt","Fairways played","1","14") + '</div>'
        + '<div class="two">' + fld("r-gir","Greens in reg.") + fld("r-ud","Up-and-downs made") + '</div>'
        + '<div class="two">' + fld("r-udt","Up-and-down tries") + fld("r-3p","Three-putts") + '</div>'
        + '<div class="two">' + fld("r-pen","Penalty strokes") + fld("r-blow","Doubles or worse") + '</div></div>')
    + '<p class="err" id="fe" role="alert"></p></div><div class="sfoot"><button class="btn full grow" data-a="saveround">Save round</button></div>';
}

function saveRound(){
  const gi = id => { const el = $("#" + id); if (!el || el.value === "") return null; return Math.round(+el.value); };
  const gf = id => { const el = $("#" + id); if (!el || el.value === "") return null; return +(+el.value).toFixed(2); };
  const fail = m => { $("#fe").textContent = m; toast("Check the note above Save"); };
  let r;
  if (ui.rfMode === "sg"){
    const sgd = gf("r-sgd"), sga = gf("r-sga"), sgs = gf("r-sgs"), sgp = gf("r-sgp");
    if (gi("r-score") == null || sgd == null || sga == null || sgs == null || sgp == null){
      return fail("Fill in Score and all 4 Strokes Gained numbers.");
    }
    r = {id:"R" + Date.now(), date:$("#r-date").value || S.date, course_id:$("#r-course").value, holes:18, par:72,
      score:gi("r-score"), source:ui.rfSrc || "arccos",
      sg:{driving:sgd, approach:sga, short_game:sgs, putting:sgp},
      fir_hit:gi("r-fir"), fir_total:gi("r-fir") != null ? 14 : null,
      gir_hit:gi("r-gir"), gir_total:gi("r-gir") != null ? 18 : null,
      putts:gi("r-putts"), penalties:gi("r-pen"), blowups:gi("r-blow"), up_and_down_pct:gi("r-udpct")};
  } else {
    r = {id:"R" + Date.now(), date:$("#r-date").value || S.date, course_id:$("#r-course").value, holes:18, par:72, source:"proxy",
      score:gi("r-score"), putts:gi("r-putts"), fir_hit:gi("r-fir"), fir_total:gi("r-firt") ?? 14,
      gir_hit:gi("r-gir"), gir_total:18, up_and_down_hit:gi("r-ud"), up_and_down_total:gi("r-udt"),
      three_putts:gi("r-3p"), penalties:gi("r-pen"), blowups:gi("r-blow")};
    const need = [["score","score"],["putts","putts"],["fir_hit","fairways hit"],["gir_hit","greens in reg."],["up_and_down_hit","up-and-downs"],["up_and_down_total","up-and-down tries"],["three_putts","three-putts"],["penalties","penalties"]].filter(x => r[x[0]] == null);
    if (need.length) return fail("Fill in: " + need.map(x => x[1]).join(", "));
  }
  const bad = CI.validateRound(r); if (bad.length) return fail(bad[0]);
  S.ins.rounds.push(r);
  // Lock incumbent area once we have a starting round (hysteresis governs any future switch)
  const rk = PE().rankLeaks(S.ins.rounds, D.insights.constants, S.loop.incumbent_area);
  if (!S.loop.incumbent_area || rk.flipped) S.loop.incumbent_area = rk.primary;
  closeAll(); S.tab = "progress"; S.sub = "stats"; toast("Round saved (" + sourceName(r.source) + ")"); save(); render();
}

/* ---------- Mevo CSV (mirrors caddie/mevo.py header aliases) ---------- */
const ALIASES = {
  timestamp:["date/time","datetime","timestamp","time stamp","shot time","date time"],
  club:["club","club name","club type"],
  club_speed:["club speed","club (mph)","club speed (mph)","clubhead speed"],
  ball_speed:["ball speed","ball (mph)","ball speed (mph)","ball"],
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
    shots.push({club, carry, total:num("total"), lateral_ss: lat == null ? null : (lat === 0 ? 0 : -lat), launch:num("launch"), spin:num("spin"), ball_speed:num("ball_speed"), when:(cell("timestamp") || "").trim() || null});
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
  return banner + '<div class="segs" role="tablist">' + SUBS.map(([v, l]) => '<button role="tab" aria-selected="' + (S.sub === v) + '" data-a="sub" data-v="' + v + '" class="' + (S.sub === v ? "on" : "") + '">' + l + '</button>').join("") + '</div>' + body;
}
function sheetHTML(){
  const [k, v] = String(ui.sheet).split(":");
  if (k === "session") return sessionSheet(+v);
  if (k === "drill") return drillSheet(v);
  if (k === "chal") return challengeSheet(v);
  if (k === "roundform") return roundForm();
  if (k === "sim") return simSheet();
  if (k === "packet") return packetSheet();
  return "";
}
function render(keepSheetScroll){
  header();
  $("#view").innerHTML = viewHTML();
  $("#tabs").innerHTML = TABS.map(([id, l, p]) => '<button data-a="tab" data-v="' + id + '" class="' + (S.tab === id ? "on" : "") + '"' + (S.tab === id ? ' aria-current="page"' : "") + '>' + icon(p) + '<span>' + l + '</span></button>').join("");
  const sh = $("#sheet"), y = keepSheetScroll ? (sh.querySelector(".sbody") || {}).scrollTop : 0;
  if (demo.cur){ demo.cur.stop(); demo.cur = null; }
  const open = !!ui.sheet;
  sh.hidden = !open; $("#app").inert = open; document.body.classList.toggle("locked", open);
  sh.innerHTML = open ? sheetHTML() : "";
  if (open){ const b = sh.querySelector(".sbody"); if (b) b.scrollTop = y || 0; const dm = sh.querySelector("#demo"); if (dm) demo.cur = CD.attach(dm); }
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
  const taps = S.round.taps.filter(t => !t.undone), n = Object.keys(S.round.scores).length;
  if (!taps.length && !n) return toast("Nothing logged yet");
  if (!confirm("Archive hole taps and start a fresh scorecard?")) return;
  S.rounds++; S.ins.tapArchive.push({rid:"T" + Date.now(), course:S.round.course || S.course, date:S.round.started || S.date, taps, scores:S.round.scores, penalties:S.round.penalties});
  S.round = newRound(S.course); ui.hole = null; toast("Scorecard archived");
}

/* ---------- Events ---------- */
const WRITES = new Set(["tee","score","hpen","nudge","undo","quiet","finish","mark","check","logdrill","chsave","chsrc","num","saveround","mevosave","paste","flip","export","delround","reset","start","loground","savelock","unlock","apply_esc","apply_swap","simsave"]);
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
    case "hole": ui.hole = +v; if (!preview){ S.round.hole = +v; save(); } render(); return;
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
    case "loground": ui.rfMode = "sg"; return openSheet("roundform");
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
});
document.addEventListener("change", e => {
  const el = e.target;
  if (el.id === "csvfile" || el.id === "jsonfile"){
    const f = el.files && el.files[0]; if (!f) return;
    if (!canWrite()){ el.value = ""; return; }
    f.text().then(text => {
      if (el.id === "jsonfile") return importBackup(text);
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
document.addEventListener("visibilitychange", () => { if (!document.hidden) tick(); });
window.addEventListener("focus", tick);
setInterval(tick, 60000);

async function boot(){
  S = load();
  try { D = await (await fetch("./data/caddie_data.json?v=16")).json(); }
  catch(e){ $("#view").innerHTML = '<div class="card"><b>Couldn’t load Caddie.</b><p class="small muted">Check your connection and reopen.</p></div>'; return; }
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
