/* Caddie v9 — Daily Focus. Three tabs: Today · Round · Progress. */
(() => {
"use strict";
const KEY = "caddie.v1";
const APP_VERSION = 9;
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

/* ---------- Verified source clips (only on the exact drill each one teaches) ----------
   Title and channel checked with YouTube oEmbed; length read from the public watch page (Dec 23, 2026). */
const VIDEOS = {
  D08: {id:"wUheFSOBpi8", dur:"8:02", ch:"ChrisRyanGolf", title:"#1 Way To FIX Your Open Club Face FOR GOOD", lh:"Right-handed demo. Mirror it: where he finishes a ball left, yours goes right."},
  D11: {id:"BKrxVvyp0_A", dur:"11:10", ch:"Eric Cogorno Golf", title:"GOLF: How To Cure Your Hook For Good - Drills", lh:"Right-handed demo. Mirror it: your hook finishes right, so build the station on the opposite side."},
  D24: {id:"X792msWIk7k", dur:"3:00", ch:"GOLFTEC", title:"Hip Sway and Shoulder Tilt at Impact Drill", lh:"Right-handed demo. Mirror it: your lead side is your right. The chip drill comes after the data walk-through."},
  D29: {id:"rbID2C3C2zY", dur:"11:29", ch:"Danny Maude", title:"How To Hit the Ball Then The Turf With Your Irons - Magic Drill", lh:"Right-handed demo. Mirror it: your left foot goes behind your right."},
  D30: {id:"VpySB09vqRE", dur:"3:46", ch:"Titleist", title:"Golf Swing Fundamentals: Controlling Low Point and Making Solid Contact | Titleist Tips", lh:"Right-handed demo. Mirror it: the towel sits behind the ball on your left side."},
  CC02: {id:"twK2QZ6l1ns", dur:"0:52", ch:"Chris Como Golf", title:"Learn to shallow the golf club using a towel! #golf", lh:"Right-handed demo. Mirror it: your left arm does the twisting; your right hand anchors."},
  MB03: {id:"fZrjDazXBek", dur:"0:25", ch:"Titleist", title:"Improve your tempo with Mark Blackburn's \"back-hit\" drill", lh:"Tempo only, so it works the same left-handed."}
};

/* One-sentence feel cues (lefty). */
const CUE = {
  AS01:"Set the station before you swing: feet, ball, line.",
  AS02:"Start it through the gate; your face sets the line.",
  AS03:"Swing between the sticks and let the club exit left of them late, not early.",
  D08:"Feel the face: toe past heel sends it right, heel past toe sends it left.",
  D11:"Miss the bucket and let the club exit right.",
  D24:"Hips and grip toward the target, then chip.",
  D29:"Stay balanced and throw the clubhead on an arc at the ball.",
  D30:"Ball first: never touch the towel.",
  PT01:"Pace first: stop every putt inside three feet.",
  PT02:"Eyes over the ball, face square, then roll it.",
  WG01:"Read it by eye first, then check yourself."
};
CUE.AS03 = "Swing between the two sticks without touching either one.";

/* One-line why + lefty three-step versions where the source wording is right-handed. */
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
let preview = false;            // read-only sample data; never saved, always off at launch
let previewLen = null;
const ui = {sheet:null, stack:[], reps:null, q:"", filt:"you", mevoRows:null, mevoFlip:false, mevoNote:"", hole:null};
const demo = {cur:null};
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

/* ---------- State ---------- */
const defV5 = () => ({start:null, steps:{}, attempts:{}, src:{}, chalScore:{}});
const defIns = () => ({rounds:[], shots:[], tapArchive:[], buffer:false, lastClub:"7i", disp:["Dr","7i"]});
const newRound = course => ({course, hole:1, taps:[], scores:{}, history:[], quiet:false});
function defState(){
  return {v5:defV5(), ins:defIns(), date:null, tab:"today", sub:"stats", len:30, course:"beau_chene_magnolia",
    drillLogs:[], checks:[], feels:[], round:newRound(null), rounds:0};
}
function hydrate(raw){
  const s = Object.assign(defState(), raw || {});
  s.ins = Object.assign(defIns(), s.ins || {});
  s.v5 = Object.assign(defV5(), s.v5 || {});
  s.round = Object.assign(newRound(s.course), s.round || {});
  s.round.scores = s.round.scores || {}; s.round.history = s.round.history || []; s.round.taps = s.round.taps || [];
  if (!LENS.includes(s.len)) s.len = 30;
  const map = {home:"today", brief:"today", cues:"round", train:"progress", drills:"progress", lab:"progress", plan:"progress", board:"progress", insights:"progress"};
  if (map[s.tab]) { s.sub = ({train:"drills", drills:"drills", lab:"plan", plan:"plan", board:"plan"})[s.tab] || "stats"; s.tab = map[s.tab]; }
  if (!TABS.some(t => t[0] === s.tab)) s.tab = "today";
  if (!SUBS.some(t => t[0] === s.sub)) s.sub = "stats";
  return s;
}
function load(){ try { return hydrate(JSON.parse(localStorage.getItem(KEY) || "{}")); } catch(e){ return defState(); } }
function save(){ try { localStorage.setItem(KEY, JSON.stringify(S)); } catch(e){ toast("Couldn’t save on this phone. Export a backup."); } }
function toast(m){ const t = $("#toast"); t.textContent = m; t.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 2600); }
/* Every write goes through here, so preview mode can never touch real data. */
function canWrite(){ if (preview){ toast("Preview mode — exit preview to log real data"); return false; } return true; }

/* ---------- Dates (always the phone's real local date) ---------- */
const pd = s => { const [y,m,d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const fd = d => d.getFullYear() + "-" + String(d.getMonth()+1).padStart(2,"0") + "-" + String(d.getDate()).padStart(2,"0");
const addD = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return fd(d); };
const diffD = (a, b) => Math.round((pd(a) - pd(b)) / 864e5);
const monday = s => addD(s, -((pd(s).getDay() + 6) % 7));
const short = s => { const d = pd(s); return DOW[d.getDay()] + " " + MON[d.getMonth()] + " " + d.getDate(); };
const md = s => { const d = pd(s); return MON[d.getMonth()] + " " + d.getDate(); };
function season(){
  const chosen = S.v5.start, start = chosen || D.day_one, pre = S.date < start;
  const anchor = pre ? monday(S.date) : start;
  const days = Math.max(0, diffD(S.date, anchor));
  const block = Math.floor(days / 28);
  return {start, pre, week: pre ? null : Math.floor(days / 7) + 1, planWeek: Math.floor((days % 28) / 7) + 1, block: block + 1, cycle: addD(anchor, block * 28)};
}

/* ---------- Data & engines ---------- */
const CI = window.CaddieInsights;
const CD = window.CaddieDemos;
const PE = () => D._pe || (D._pe = window.CaddiePractice.make(D.practice.constants));
const PC = () => D.practice.constants;
const CATS = () => PC().categories;
const GOAL = () => PC().goal_hcp;
const BM = () => PE().goalBm(D.insights.constants);
const drillById = id => D.drills.find(d => d.id === id);
const clean = n => String(n || "").replace(/\s*\(.*?\)\s*/g, " ").trim();
const drillName = id => { const d = drillById(id); return d ? clean(d.drill_name) : "Drill"; };
/* Strip internal codes from anything Thad reads. */
const human = t => String(t || "").replace(/\s*\(RH\)/g, "").replace(/\s*\((?:with |see )?(?:D\d\d|AS0\d|JM0\d|CC0\d|BH0\d|MB0\d|SF0\d|DD0\d|PT0\d|WG01)\)/g, "")
  .replace(/\b(D\d\d|AS0\d|JM0\d|CC0\d|BH0\d|MB0\d|SF0\d|DD0\d|PT0\d|WG01)\b/g, (m) => drillName(m));

function realTaps(){
  const out = [];
  S.ins.tapArchive.forEach(a => (a.taps || []).forEach(t => out.push({rid:a.rid, course_id:a.course, hole:t.hole, tap:t.tap})));
  S.round.taps.filter(t => !t.undone).forEach(t => out.push({rid:"current", course_id:S.round.course || S.course, hole:t.hole, tap:t.tap}));
  return out;
}
function data(){
  if (preview){ const e = D.insights.example; return {rounds:e.rounds, taps:e.taps, shots:e.shots, attempts:D.practice.example_attempts}; }
  return {rounds:S.ins.rounds, taps:realTaps(), shots:S.ins.shots, attempts:S.v5.attempts};
}
function computed(d){ return PE().computeAll(d.rounds, d.taps, d.shots, D.drills, D.insights.constants, 3, 60); }

/* THE single source of truth for "#1 leak" (Today, Stats, Plan and session focus all call this). Benchmark: 9 handicap. */
function computePrimaryLeak(d){
  const mc = computed(d).miss, ranked = PE().focusOf(mc);
  const hasSample = d.rounds.length > 0 || d.shots.length > 0;
  return {hasSample, top: ranked[0] || null, ranked: mc.categories.filter(c => c.strokes == null || c.strokes >= 0.15), benchmark: GOAL()};
}
const leakName = c => c.title + (c.side ? " · " + (c.side === "left" ? "slice side" : "hook side") : "");

/* ---------- Plan & sessions ---------- */
const stepKey = slot => season().cycle + "|w" + season().planWeek + "-s" + slot;
function stepsFor_(key){
  const out = Object.assign({}, S.v5.steps[key] || {});
  for (const k of Object.keys(S.v5.steps)) if (k.startsWith(key + ":")) Object.assign(out, S.v5.steps[k]);
  return out;
}
const slotSteps = slot => preview ? {} : stepsFor_(stepKey(slot));
const doneCount = slot => SLOTS.filter(k => slotSteps(slot)[k]).length;
function weekDone(){ const n = doneCount(1) + doneCount(2) + doneCount(3); return Object.assign(PE().weekProgress(n, 9, PC().complete_pct), {steps:n}); }
const everDone = () => Object.values(S.v5.steps).some(o => SLOTS.some(k => o[k]));

function sessions(){
  const d = data(), lk = computePrimaryLeak(d);
  /* A session keeps the drills it started with, even if new data later changes the priorities. */
  const frozen = list => list.map(s => { const f = slotSteps(s.slot).def; return f ? Object.assign({}, f, {slot:s.slot, rank: lk.ranked.findIndex(x => x.id === f.cat) + 1}) : s; });
  if (!preview && !lk.hasSample){
    return frozen([1,2,3].map(slot => ({slot, baseline:true, cat:null, area:"driving",
      title: slot === 1 && !everDone() ? "Day 1 Baseline · Establish Your Miss" : "Baseline · Establish Your Miss",
      drill1:"AS01", drill2:"AS02", challenge:"CH_GATE_DR"})));
  }
  const c = computed(d), week = c.plan.weeks[season().planWeek - 1];
  /* Sessions already started keep their slot; open slots take the highest remaining priorities. */
  const pool = week.sessions.slice();
  [1,2,3].forEach(n => { const f = slotSteps(n).def; if (f && f.cat){ const i = pool.findIndex(x => x.cat === f.cat); if (i >= 0) pool.splice(i, 1); } });
  let next = 0;
  return frozen([1,2,3].map(slot => {
    const s = slotSteps(slot).def ? week.sessions[slot - 1] : pool[next++] || week.sessions[slot - 1];
    const cat = CATS()[s.cat], mc = c.miss.categories.find(x => x.id === s.cat);
    const list = mc ? mc.drills : PE().drillsForCategory(s.cat, D.drills, null);
    const drill1 = s.steps[1].drill, drill2 = list.find(x => x !== drill1) || "AS01";
    return {slot, baseline:false, cat:s.cat, area:cat.area, title:cat.title, sub:cat.sub, drill1, drill2, challenge:s.steps[2].challenge,
      rank: lk.ranked.findIndex(x => x.id === s.cat) + 1};
  }));
}
function nextSlot(list){
  return list.find(s => doneCount(s.slot) > 0 && doneCount(s.slot) < 3) || list.find(s => doneCount(s.slot) < 3) || null;
}
const curLen = () => preview ? (previewLen || S.len) : S.len;

function sessionSteps(s, len){
  const ch = PE().CH(s.challenge), a = drillName(s.drill1), b = drillName(s.drill2);
  const balls = s.area === "putting" ? "putts" : s.area === "short_game" ? "chips" : "balls";
  const testName = ch.src === "mevo" ? "Mevo test" : "Scored test";
  if (len === 15) return [
    {slot:"warmup", kind:"done", min:2, t:"Loosen up", sub:"Easy swings, no targets", btn:"Mark done"},
    {slot:"technique", kind:"drill", drill:s.drill1, min:10, t:a, sub:"Your one core drill", btn:"Open drill"},
    {slot:"challenge", kind:"check", of:5, min:3, t:"Quick check", sub:"Hit 5 " + balls + " with the drill feel. How many did it right?"}];
  if (len === 30) return [
    {slot:"warmup", kind:"drill", drill:s.drill1, min:11, t:a, sub:"Drill 1 · start with a few easy swings", btn:"Open drill"},
    {slot:"technique", kind:"drill", drill:s.drill2, min:11, t:b, sub:"Drill 2", btn:"Open drill"},
    {slot:"challenge", kind:"check", of:10, min:8, t:"Mini test", sub:"10 " + balls + ", one target. How many did what the drill asks?"}];
  return [
    {slot:"warmup", kind:"done", min:10, t:"Warm-up", sub:"Mobility, then half swings building to full", btn:"Mark done"},
    {slot:"technique", kind:"drill", drill:s.drill1, also:s.drill2, min:15, t:a, sub:"Technique block · then " + b, btn:"Open drill"},
    {slot:"challenge", kind:"test", ch:ch.id, min:35, t:testName + ": " + ch.name, sub:human(ch.how), btn:"Start test"}];
}

/* ---------- Small UI helpers ---------- */
const icon = p => '<svg viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>';
const CHEV = '<span class="chev" aria-hidden="true">›</span>';
const lenPills = () => '<div class="lens" role="group" aria-label="Session length">' + LENS.map(n => '<button data-a="len" data-v="' + n + '" class="' + (curLen() === n ? "on" : "") + '" aria-pressed="' + (curLen() === n) + '">' + n + ' min</button>').join("") + '</div>';
const sheetBar = title => '<div class="sbar"><button data-a="close" aria-label="Back">‹ Back</button><b>' + esc(title) + '</b></div>';
const stepper = (id, val, of) => '<div class="bigstep"><button data-a="num" data-k="' + id + '" data-v="-1" aria-label="Minus one">−</button><div><b id="num-' + id + '">' + val + '</b><span> / ' + of + '</span></div><button data-a="num" data-k="' + id + '" data-v="1" aria-label="Plus one">+</button></div>';

function leakCard(d, inStats){
  const lk = computePrimaryLeak(d), c = lk.top;
  if (!lk.hasSample) return '<button class="card cta-row" data-a="goto" data-v="stats"><span>Log a round or Mevo shots to pinpoint your #1 leak</span>' + CHEV + '</button>';
  if (!c) return '<div class="card"><p class="eyebrow">#1 leak · vs ' + lk.benchmark + ' HCP</p><p class="leak-t">No clear leak right now</p><p class="muted small">Nothing is costing 0.15 shots or more against a ' + lk.benchmark + '.</p></div>';
  const val = c.strokes != null ? '<div class="leak-v"><b>' + MINUS + c.strokes.toFixed(1) + '</b><span>shots / round</span></div>' : "";
  const note = c.strokes != null ? "vs a " + lk.benchmark + " handicap" : "Pattern in your Mevo shots. Log a round to size it.";
  return '<' + (inStats ? "div" : 'button data-a="goto" data-v="stats"') + ' class="card leak"><div><p class="eyebrow">#1 leak · vs ' + lk.benchmark + ' HCP</p><p class="leak-t" data-leak="' + c.id + '">' + esc(leakName(c)) + '</p><p class="muted small">' + esc(note) + '</p></div>' + val + '</' + (inStats ? "div" : "button") + '>'
    + (inStats && c.drills[0] ? '<button class="row-link" data-a="drill" data-v="' + c.drills[0] + '"><span>Fix it: ' + esc(drillName(c.drills[0])) + '</span>' + CHEV + '</button>' : "");
}

/* ---------- TODAY ---------- */
function todayView(){
  const list = sessions(), s = nextSlot(list), w = weekDone(), len = curLen();
  let hero;
  if (s){
    const n = doneCount(s.slot);
    const why = s.baseline ? "Set up, start line, then track where your driver goes." : (s.rank === 1 ? "Your #1 leak" : s.rank > 1 ? "Leak #" + s.rank + " in your rotation" : "In your rotation");
    hero = '<section class="hero"><img src="./images/hero-fairway.jpg" alt="" width="358" height="96"><div class="hero-b">'
      + '<p class="eyebrow">Today’s focus · ' + esc(AREA_N[s.area]) + '</p><h2>' + esc(s.title) + '</h2><p class="hero-why">' + esc(why) + '</p>'
      + lenPills()
      + '<button class="start" data-a="session" data-v="' + s.slot + '">' + (n ? "Continue Today’s Session" : "Start Today’s Session") + '<span aria-hidden="true">→</span></button>'
      + '</div></section>';
  } else {
    hero = '<section class="hero"><div class="hero-b"><p class="eyebrow">This week</p><h2>All three sessions done</h2><p class="hero-why">Rest, play, or repeat your top drill.</p>'
      + '<button class="start" data-a="drill" data-v="' + list[0].drill1 + '">Repeat ' + esc(drillName(list[0].drill1)) + '<span aria-hidden="true">→</span></button></div></section>';
  }
  const focus = s || list[0];
  const cueDrill = drillById(focus.drill1);
  const cue = CUE[focus.drill1] || (cueDrill && cueDrill.cue_phrase) || "One drill, full attention.";
  const dots = Array.from({length:9}, (_, i) => '<i class="' + (i < w.steps ? "on" : "") + (i === w.need - 1 ? " goal" : "") + '"></i>').join("");
  return hero
    + '<p class="cue">“' + esc(cue) + '”</p>'
    + '<section class="card week" aria-label="This week progress"><div class="rowb"><p class="eyebrow">This week</p><p class="small"><b>' + w.steps + '/9 steps</b> · goal ' + w.need + '</p></div><div class="dots">' + dots + '</div></section>'
    + leakCard(data(), false)
    + '<div class="quiet-links"><button data-a="goto" data-v="drills">Browse drill library →</button><button data-a="goto" data-v="plan">View plan →</button></div>';
}

/* ---------- SESSION ---------- */
function sessionSheet(slot){
  const list = sessions(), s = list.find(x => x.slot === slot) || list[0], len = curLen(), steps = sessionSteps(s, len), st = slotSteps(s.slot);
  const next = steps.find(x => !st[x.slot]);
  const rows = steps.map((x, i) => {
    let act = "";
    if (x.kind === "done") act = '<button class="btn ' + (st[x.slot] ? "alt" : "") + '" data-a="mark" data-v="' + x.slot + '">' + (st[x.slot] ? "Done ✓" : x.btn) + '</button>';
    if (x.kind === "drill") act = '<button class="btn ' + (st[x.slot] ? "alt" : "") + '" data-a="sdrill" data-v="' + x.drill + '" data-k="' + x.slot + '">' + (st[x.slot] ? "Logged ✓ · view" : x.btn) + '</button>'
      + (x.also ? '<button class="btn line" data-a="drill" data-v="' + x.also + '">Second drill</button>' : "");
    if (x.kind === "check") act = '<div class="nums" role="group" aria-label="' + x.t + ' score">' + Array.from({length:x.of + 1}, (_, n) => '<button data-a="check" data-v="' + n + '" data-k="' + x.slot + '" data-of="' + x.of + '" class="' + (st[x.slot] && lastCheck(x.slot, s.slot) === n ? "on" : "") + '">' + n + '</button>').join("") + '</div>';
    if (x.kind === "test") act = '<button class="btn ' + (st[x.slot] ? "alt" : "") + '" data-a="challenge" data-v="' + x.ch + '" data-k="' + x.slot + '">' + (st[x.slot] ? "Scored ✓" : x.btn) + '</button>';
    return '<li class="step ' + (st[x.slot] ? "done" : next === x ? "cur" : "") + '"><span class="num">' + (st[x.slot] ? "✓" : i + 1) + '</span><div><div class="rowb"><h3>' + esc(x.t) + '</h3><span class="min">' + x.min + ' min</span></div><p class="small muted">' + esc(x.sub) + '</p><div class="acts">' + act + '</div></div></li>';
  }).join("");
  return sheetBar(len + "-minute session") + '<div class="sbody"><div class="shead"><p class="eyebrow">' + esc(AREA_N[s.area]) + '</p><h2>' + esc(s.title) + '</h2></div>'
    + lenPills() + '<ol class="steps">' + rows + '</ol>'
    + (!next ? '<div class="card done-card"><p class="leak-t">Session complete</p><p class="small muted">Nice work. That is three steps on the week.</p><button class="btn full" data-a="close">Done</button></div>' : "")
    + '</div>';
}
const lastCheck = (slot, sslot) => { const k = stepKey(sslot), r = [...S.checks].reverse().find(c => c.key === k && c.step === slot); return r ? r.score : null; };
function markStep(sslot, step){
  const k = stepKey(sslot), def = sessions().find(s => s.slot === sslot), had = slotSteps(sslot).def;
  S.v5.steps[k] = S.v5.steps[k] || {};
  if (!had && def) S.v5.steps[k].def = def;
  S.v5.steps[k][step] = true;
}

/* ---------- DRILL ---------- */
function stepsOfDrill(d){
  if (STEPS_LH[d.id]) return STEPS_LH[d.id];
  if (d.micro_steps) return d.micro_steps.slice(0, 3).map(human);
  if (d.id === "AS01") return ["Stick on the target line, just outside the ball","Second stick along your toes","Third stick at the ball: 7-iron center, driver inside your right heel"];
  if (d.id === "AS02") return ["Two sticks upright about 10 ft ahead, one ball-flight wide","75–80% swings: start every ball through the gate","Switch targets every shot"];
  if (d.id === "PT01") return ["Putt to the 20, 30 and 40 ft zones","Every ball has to stop inside 3 ft","Log your best run in a row"];
  if (d.id === "PT02") return ["Eyes over the ball in the mirror","Shoulders and face square to the line","20 short putts through the gate"];
  if (d.id === "WG01") return ["Read the putt by eye first","Check the slope with the Green Reader","Practice green only, never in a posted round"];
  return String(d.steps_summary || "").split(/;\s+|\.\s+(?=[A-Z])/).map(x => human(x.trim().replace(/\.$/, ""))).filter(Boolean).slice(0, 3).map(x => x[0].toUpperCase() + x.slice(1));
}
const whyOne = d => WHY1[d.id] || human(String(d.what_it_fixes || d.fault_name || "").split(/(?<=\.)\s/)[0]);
const unitFor = id => ["WG01","PT01","PT02"].includes(id) ? "putts" : "reps";
const defReps = id => id === "AS01" ? 5 : id === "WG01" ? 6 : id === "PT02" ? 20 : id === "PT01" ? 9 : 10;
function videoCard(id){
  const v = VIDEOS[id]; if (!v) return "";
  return '<details class="video" data-vid="' + v.id + '"><summary><span class="play" aria-hidden="true">▶</span><span><b>Source clip · ' + esc(v.ch) + '</b><span class="small muted">' + v.dur + ' · needs a connection</span></span>' + CHEV + '</summary>'
    + '<div class="vframe" data-title="' + esc(v.title) + '"></div><p class="small"><b>' + esc(v.title) + '</b></p><p class="small muted"><b>Lefty:</b> ' + esc(v.lh) + '</p>'
    + '<a class="row-link" href="https://www.youtube.com/watch?v=' + v.id + '" target="_blank" rel="noopener"><span>Open in YouTube</span>' + CHEV + '</a></details>';
}
function drillSheet(id){
  const d = drillById(id); if (!d) return sheetBar("Drill");
  const k = CD.kindFor(d), sc = CD.scene(k), reps = ui.reps ?? defReps(id), logs = preview ? [] : S.drillLogs.filter(l => l.id === id);
  return sheetBar("Drill") + '<div class="sbody"><div class="shead"><h2>' + esc(clean(d.drill_name)) + '</h2><p class="small">' + esc(whyOne(d)) + '</p></div>'
    + '<div class="demo" id="demo"><div class="demo-stage">' + CD.svg(k) + '</div><div class="demo-ctl">'
    + '<button class="dplay" data-a="demo" data-v="play" data-demo="play" aria-label="Pause"><span class="i-pause">❚❚</span><span class="i-play">▶</span></button>'
    + '<div class="dsteps">' + sc.steps.map((x, i) => '<button data-a="demo" data-v="step' + i + '" data-step="' + i + '" aria-label="Demo step ' + (i + 1) + '">' + (i + 1) + '</button>').join("") + '</div>'
    + '<button class="dplay" data-a="demo" data-v="replay" aria-label="Replay">↻</button></div><p class="demo-cap">' + esc(sc.steps[0]) + '</p></div>'
    + '<ol class="how">' + stepsOfDrill(d).map(x => '<li>' + esc(x) + '</li>').join("") + '</ol>'
    + (/^D\d/.test(d.id) && !STEPS_LH[d.id] ? '<p class="small muted"><b>Lefty:</b> mirror any left and right in these steps.</p>' : "")
    + (d.id === "WG01" ? '<p class="small rule">Practice green only (Rule 4.3a).</p>' : "")
    + videoCard(id)
    + (logs.length ? '<p class="small muted">Logged ' + logs.length + '× · last ' + short(logs[logs.length - 1].date) + '</p>' : "")
    + '</div><div class="sfoot"><div class="stepper"><button data-a="reps" data-v="-1" aria-label="Fewer">−</button><span id="repn">' + reps + '</span><button data-a="reps" data-v="1" aria-label="More">+</button></div>'
    + '<button class="btn grow" data-a="logdrill" data-v="' + id + '">Log ' + unitFor(id) + '</button></div>';
}

/* ---------- CHALLENGE ---------- */
const chalPool = ch => data().shots.filter(s => s.club && (ch.club === "wedge" ? PC().wedges.includes(s.club) : s.club === ch.club) && s.carry && !s.calibration && (ch.rule === "ladder" || s.lateral_ss != null)).slice(-ch.balls);
function challengeSheet(id){
  const ch = PE().CH(id); if (!ch) return sheetBar("Test");
  const at = data().attempts[id] || [], ls = PE().levelState(ch, at), isM = ch.src === "mevo", src = isM ? (S.v5.src[id] || "mevo") : "manual";
  const res = src === "mevo" ? PE().scoreMevo(ch, chalPool(ch), ls.level) : null;
  const man = S.v5.chalScore[id] || 0, score = res ? (res.n ? res.score : null) : man;
  const seg = isM ? '<div class="lens">' + [["mevo","From Mevo"],["manual","Manual"]].map(([v, l]) => '<button data-a="chsrc" data-v="' + v + '" data-k="' + id + '" class="' + (src === v ? "on" : "") + '">' + l + '</button>').join("") + '</div>' : "";
  const body = src === "mevo"
    ? (res.n ? '<div class="card"><p class="leak-t">' + res.score + ' / ' + ch.max + ' ' + esc(ch.unit) + '</p><p class="small muted">From your last ' + res.n + ' tracked shots' + (res.window ? ' · window ±' + res.window + ' yd' : "") + '</p></div>'
      : '<div class="card"><p class="leak-t">No Mevo shots for this test yet</p><p class="small muted">Import your session CSV, or score it by hand.</p><button class="btn full" data-a="goto" data-v="data">Import Mevo shots</button></div>')
    : '<div class="card">' + stepper(id, man, ch.max) + '</div>';
  return sheetBar("Test") + '<div class="sbody"><div class="shead"><h2>' + esc(ch.name) + '</h2><p class="small">' + esc(human(ch.how)) + '</p></div>'
    + '<p class="small muted">Level ' + ls.level + ' target: <b>' + ls.target + '/' + ch.max + '</b>' + (ls.pb != null ? ' · best ' + ls.pb : "") + '</p>' + seg + body
    + '</div><div class="sfoot"><button class="btn full grow" data-a="chsave" data-v="' + id + '" ' + (score == null ? "disabled" : "") + '>Save score' + (score == null ? "" : " · " + score + "/" + ch.max) + '</button></div>';
}

/* ---------- ROUND ---------- */
const PARS = [["Birdie",-1],["Par",0],["Bogey",1],["Double",2],["Triple+",3]];
const courseId = () => preview ? (ui.pvCourse || S.course) : (S.round.course || S.course);
const roundCourse = () => D.courses[courseId()];
function roundHole(){ return Math.min(18, Math.max(1, ui.hole || S.round.hole || 1)); }
const tapOn = h => [...S.round.taps].reverse().find(t => !t.undone && t.hole === h);
function toPar(scores, c){ let t = 0, n = 0; for (const h of Object.keys(scores)){ const hole = c.holes[h - 1]; if (hole){ t += scores[h] - hole.par; n++; } } return {t, n}; }
const fmtPar = v => v === 0 ? "E" : v > 0 ? "+" + v : MINUS + Math.abs(v);
function roundView(){
  const R = S.round, c = roundCourse(), h = roundHole(), hole = c.holes[h - 1], tee = c.thad_tee || "White";
  const yards = hole.yards[tee] ?? hole.yards.White;
  const scores = preview ? {} : R.scores, tap = preview ? null : tapOn(h), sc = scores[h];
  const marked = {}; if (!preview) R.taps.filter(t => !t.undone).forEach(t => marked[t.hole] = 1);
  const d = data(), top = computePrimaryLeak(d).top, cueId = top && top.drills[0];
  const cue = cueId && CUE[cueId] ? CUE[cueId] : "Pick a small target and commit to it.";
  const cid = courseId();
  const tp = toPar(scores, c);
  const taps = preview ? [] : R.taps.filter(t => !t.undone);
  const teeBtn = (v, label, sub, cls) => '<button class="tee ' + (cls || "") + (tap && tap.tap === v ? " on" : "") + '" data-a="tee" data-v="' + v + '" aria-pressed="' + !!(tap && tap.tap === v) + '"><b>' + label + '</b><span>' + sub + '</span></button>';
  return '<section class="rpanel"><div class="courses">' + [["beau_chene_magnolia","Magnolia"],["beau_chene_oak","Oak"]].map(([v, l]) => '<button data-a="course" data-v="' + v + '" class="' + (cid === v ? "on" : "") + '" aria-pressed="' + (cid === v) + '">' + l + '</button>').join("") + '</div>'
    + '<div class="holes" role="group" aria-label="Choose hole">' + c.holes.map(x => '<button data-a="hole" data-v="' + x.hole + '" class="' + (x.hole === h ? "on" : "") + (scores[x.hole] != null ? " scored" : marked[x.hole] ? " marked" : "") + '" aria-label="Hole ' + x.hole + '">' + x.hole + '</button>').join("") + '</div>'
    + '<div class="hinfo"><b>Hole ' + h + '</b><span>Par ' + hole.par + '</span><span>' + yards + ' yd</span><span>HCP ' + hole.hcp + '</span></div></section>'
    + (R.quiet ? "" : '<p class="oncue">' + esc(cue) + '</p>')
    + '<div class="pad">' + teeBtn("Good","Good","in play","good") + teeBtn("Left","← Left","slice side") + teeBtn("Right","→ Right","hook side") + teeBtn("Short","↓ Short","came up short") + teeBtn("Blow-up","Blow-up","double +","blow") + '</div>'
    + '<div class="scorebox"><p class="eyebrow">Hole ' + h + ' score</p><div class="pars">' + PARS.map(([l, o]) => '<button data-a="score" data-v="' + (hole.par + o) + '" class="' + (sc === hole.par + o || (o === 3 && sc > hole.par + 3) ? "on" : "") + '"><b>' + l + '</b><span>' + (hole.par + o) + (o === 3 ? "+" : "") + '</span></button>').join("") + '</div>'
    + '<div class="exact"><button data-a="nudge" data-v="-1" aria-label="One stroke fewer">−</button><span>' + (sc == null ? "–" : sc) + ' strokes</span><button data-a="nudge" data-v="1" aria-label="One stroke more">+</button><button class="next" data-a="hole" data-v="' + Math.min(18, h + 1) + '">Next hole ›</button></div></div>'
    + '<p class="tally">' + (tp.n ? 'Thru ' + tp.n + ' · <b>' + fmtPar(tp.t) + '</b> · ' : "") + taps.filter(t => t.tap === "Good").length + ' of ' + taps.length + ' tee balls in play</p>'
    + '<div class="rbar"><button data-a="undo">↶ Undo</button><button class="' + (R.quiet ? "on" : "") + '" data-a="quiet" aria-pressed="' + R.quiet + '">' + (R.quiet ? "Quiet on" : "Quiet") + '</button><button data-a="finish">Finish round</button></div>';
}

/* ---------- PROGRESS: Stats ---------- */
function sgBars(d){
  const sg = CI.strokesGained(d.rounds, GOAL(), BM()), mx = Math.max(2, ...sg.categories.map(c => Math.abs(c.sg || 0)));
  return '<section class="card"><h3>Strokes gained vs ' + GOAL() + ' HCP</h3><p class="small muted">Estimate from ' + sg.n_rounds + ' round' + (sg.n_rounds === 1 ? "" : "s") + ', per round</p>'
    + sg.categories.map(c => { const v = c.sg || 0, w = Math.min(50, Math.abs(v) / mx * 50);
      return '<div class="sg"><span>' + c.name + '</span><div class="track"><i class="' + (v < 0 ? "neg" : "pos") + '" style="width:' + w + '%;' + (v < 0 ? "right:50%" : "left:50%") + '"></i></div><b class="' + (v < 0 ? "neg" : "pos") + '">' + (v < 0 ? MINUS : "+") + Math.abs(v).toFixed(1) + '</b></div>'; }).join("")
    + '<p class="small muted sgnote">These totals count every stroke in an area (all putts, not only three-putts), so their order can differ from the leak list, which ranks misses you can drill.</p></section>';
}
function leakList(d){
  const rest = computePrimaryLeak(d).ranked.slice(1).filter(c => c.strokes != null);
  if (!rest.length) return "";
  return '<section class="card"><h3>Also costing you</h3>' + rest.slice(0, 4).map(c => '<button class="row-link" data-a="drill" data-v="' + c.drills[0] + '"><span>' + esc(leakName(c)) + '</span><b class="neg">' + MINUS + c.strokes.toFixed(1) + '</b>' + CHEV + '</button>').join("") + '</section>';
}
const DISP_COL = ["#0D2B1E","#8A6414"];
function dispClubs(avail){ const cur = (S.ins.disp || []).filter(c => avail.includes(c)); return (cur.length ? cur : avail).slice(0, 2); }
function ellPath(e, X, Y){ const ct = Math.cos(e.theta), st = Math.sin(e.theta), pts = [];
  for (let i = 0; i < 48; i++){ const t = i / 48 * 2 * Math.PI, u = e.a * Math.cos(t), w = e.b * Math.sin(t); pts.push(X(e.cx + u * ct - w * st).toFixed(1) + " " + Y(e.cy + u * st + w * ct).toFixed(1)); }
  return "M" + pts.join("L") + "Z"; }
function dispersionCard(d){
  const disp = CI.dispersion(d.shots, D.insights.constants), avail = Object.keys(disp);
  if (!avail.length) return "";
  const sel = dispClubs(avail), W = 340, H = 270, L = 40, R = 8, T = 10, B = 42, pw = W - L - R, ph = H - T - B, cx = L + pw / 2;
  const pts = sel.map(c => d.shots.filter(s => s.club === c && s.carry && s.lateral_ss != null && !s.calibration));
  let xm = 25, y0 = 1e9, y1 = -1e9;
  sel.forEach((c, i) => { pts[i].forEach(s => { xm = Math.max(xm, Math.abs(s.lateral_ss)); y0 = Math.min(y0, s.carry); y1 = Math.max(y1, s.carry); }); });
  xm = Math.ceil((xm + 4) / 5) * 5; y0 = Math.floor((y0 - 8) / 10) * 10; y1 = Math.ceil((y1 + 8) / 10) * 10;
  /* lateral_ss > 0 = slice side = LEFT for a lefty */
  const X = v => cx - v / xm * (pw / 2), Y = v => T + ph - (v - y0) / Math.max(10, y1 - y0) * ph;
  const step = y1 - y0 <= 60 ? 10 : y1 - y0 <= 120 ? 20 : 50;
  let g = ""; for (let i = 0; i < 6; i++) g += '<rect x="' + (L + i * pw / 6) + '" y="' + T + '" width="' + (pw / 6) + '" height="' + ph + '" fill="' + (i % 2 ? "#DCEBDD" : "#E9F3EA") + '"/>';
  for (let t = Math.ceil(y0 / step) * step; t <= y1; t += step) g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(t) + '" y2="' + Y(t) + '" stroke="#B9D2BE"/><text x="' + (L - 4) + '" y="' + (Y(t) + 4) + '" text-anchor="end">' + t + '</text>';
  g += '<line x1="' + cx + '" x2="' + cx + '" y1="' + T + '" y2="' + (T + ph) + '" stroke="#8A6414" stroke-dasharray="4 4"/>';
  sel.forEach((c, i) => { const e = disp[c].ellipse, col = DISP_COL[i];
    if (e) g += '<path d="' + ellPath(e, X, Y) + '" fill="' + col + '" fill-opacity=".14" stroke="' + col + '" stroke-width="1.6" clip-path="url(#clip)"/>';
    g += pts[i].map(s => '<circle cx="' + X(s.lateral_ss).toFixed(1) + '" cy="' + Y(s.carry).toFixed(1) + '" r="3.6" fill="' + col + '" stroke="#fff"/>').join(""); });
  return '<section class="card"><h3>Dispersion (lefty)</h3><div class="chips">' + avail.map(c => { const i = sel.indexOf(c); return '<button data-a="disp" data-v="' + c + '" class="' + (i >= 0 ? "on c" + i : "") + '" aria-pressed="' + (i >= 0) + '">' + c + '</button>'; }).join("") + '</div>'
    + '<svg class="plot" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Left-handed shot dispersion, carry by yards offline"><clipPath id="clip"><rect x="' + L + '" y="' + T + '" width="' + pw + '" height="' + ph + '"/></clipPath>' + g
    + '<text x="' + L + '" y="' + (H - 22) + '">← Left (slice)</text><text x="' + (W - R) + '" y="' + (H - 22) + '" text-anchor="end">Right (hook) →</text><text x="' + cx + '" y="' + (H - 5) + '" text-anchor="middle">Carry (yd) · edges ±' + xm + ' yd offline</text></svg></section>';
}
function bagDetails(d){
  const res = CI.smartDistances(d.shots, 0, D.insights.constants);
  if (!res.clubs.length) return "";
  return '<details class="card fold"><summary><b>Club distances</b><span class="small muted">' + res.clubs.length + ' clubs</span>' + CHEV + '</summary><table><thead><tr><th>Club</th><th>Carry</th><th>Total</th><th>Shots</th></tr></thead><tbody>'
    + res.clubs.map(c => '<tr><td>' + esc(c.club) + '</td><td>' + Math.round(c.carry) + '</td><td>' + (c.total == null ? "–" : Math.round(c.total)) + '</td><td>' + c.n + '</td></tr>').join("") + '</tbody></table></details>';
}
function onCourseCard(){
  if (preview) return "";
  const rows = [];
  const add = (label, course, taps, scores, date) => {
    const holes = [...new Set([...(taps || []).filter(t => !t.undone).map(t => t.hole), ...Object.keys(scores || {}).map(Number)])].sort((a, b) => a - b);
    if (!holes.length) return;
    const c = D.courses[course] || D.courses[S.course], tp = toPar(scores || {}, c);
    rows.push('<div class="rlog"><p><b>' + esc(label) + ' · ' + esc(c.short) + '</b><span class="small muted">' + (date ? " " + short(date) : "") + (tp.n ? " · " + fmtPar(tp.t) + " thru " + tp.n : "") + '</span></p><ul>'
      + holes.map(h => { const t = [...(taps || [])].reverse().find(x => !x.undone && x.hole === h), s = (scores || {})[h], par = c.holes[h - 1].par;
        const name = s == null ? "" : (s - par <= -2 ? "Eagle" : (PARS.find(p => p[1] === s - par) || ["Triple+"])[0]);
        return '<li><b>H' + h + '</b> ' + [t ? t.tap : "", name ? name + " (" + s + ")" : ""].filter(Boolean).join(" · ") + '</li>'; }).join("") + '</ul></div>');
  };
  const R = S.round; add("Current round", R.course || S.course, R.taps, R.scores, null);
  S.ins.tapArchive.slice(-3).reverse().forEach(a => add("Round", a.course, a.taps, a.scores, a.date));
  return rows.length ? '<section class="card"><h3>On-course log</h3>' + rows.join("") + '</section>' : "";
}
function loggedRounds(){
  if (preview || !S.ins.rounds.length) return "";
  return '<details class="card fold"><summary><b>Logged rounds</b><span class="small muted">' + S.ins.rounds.length + '</span>' + CHEV + '</summary>'
    + S.ins.rounds.slice().reverse().map(r => '<div class="logrow"><span><b>' + short(r.date) + '</b> · ' + esc((D.courses[r.course_id] || {}).short || "") + ' · ' + r.score + '</span><button class="btn line" data-a="delround" data-v="' + esc(r.id) + '">Delete</button></div>').join("") + '</details>';
}
function statsView(){
  const d = data(), has = d.rounds.length || d.shots.length;
  const btns = '<div class="two"><button class="btn" data-a="loground">+ Log Round</button><button class="btn line" data-a="goto" data-v="data">+ Mevo CSV / Shots</button></div>';
  if (!has) return '<section class="card empty"><h3>Your real numbers start here</h3><p class="small muted">Log one 18Birdies round or import a Mevo session. Caddie compares you with a ' + GOAL() + ' handicap and names one thing to fix first.</p></section>' + btns + onCourseCard();
  return leakCard(d, true) + btns + onCourseCard() + (d.rounds.length ? sgBars(d) : "") + leakList(d) + dispersionCard(d) + bagDetails(d) + loggedRounds();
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
  const t = computePrimaryLeak(data()).top; if (t) t.drills.forEach(id => { if (!out.includes(id)) out.push(id); });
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
    + '<div class="chips">' + FILTERS.map(([v, l]) => '<button data-a="filt" data-v="' + v + '" class="' + (ui.filt === v ? "on" : "") + '">' + l + (v === "all" ? " (" + D.drills.length + ")" : "") + '</button>').join("") + '</div>'
    + '<section class="card list" id="drows">' + drillRows() + '</section>';
}

/* ---------- PROGRESS: Plan ---------- */
const CHAPTERS = [["23 → 18","Stop the blow-ups",["Under 3 double bogeys or worse a round","1.5 penalty strokes a round or fewer","No more than one double chip every three rounds","Handicap 19.5 or lower and falling"]],
  ["18 → 14","Short game",["Three-putt on 4% of holes or fewer","Up and down 37% of the time","Handicap 15.0 or lower and falling"]],
  ["14 → 9","Precision",["Greens in regulation climbing","Stock yardages dialled on the Mevo","Handicap 9.9 or lower, then on to 9"]]];
const chapterNow = () => { const i = D.player.handicap_index_start; return i > 18 ? 0 : i > 14 ? 1 : 2; };
function weeksHit(){
  const by = {}; Object.entries(S.v5.steps).forEach(([k, v]) => { const w = k.split("-s")[0]; by[w] = (by[w] || 0) + SLOTS.filter(x => v[x]).length; });
  return Object.values(by).some(n => n >= 7);
}
function planView(){
  const now = chapterNow(), sn = season(), list = sessions(), len = curLen(), w = weekDone(), d = data();
  const road = '<section class="card"><h3>23 → 9 Roadmap</h3><p class="small muted">Two to three years, three chapters</p><ol class="road">' + CHAPTERS.map((c, i) =>
    '<li class="' + (i === now ? "cur" : "") + '"><p><b>' + c[0] + ' · ' + c[1] + '</b>' + (i === now ? '<span class="here">You are here</span>' : "") + '</p>' + (i === now ? '<ul>' + c[2].map(x => '<li>' + x + '</li>').join("") + '</ul>' : "") + '</li>').join("") + '</ol></section>';
  const sched = '<section class="card"><div class="rowb"><h3>' + (sn.pre ? "Pre-season week" : "Week " + sn.week) + '</h3><span class="small"><b>' + w.steps + '/9</b> · goal ' + w.need + '</span></div><p class="small muted">Three sessions. Pick the length that fits the day.</p>' + lenPills()
    + list.map(s => '<button class="row-link" data-a="session" data-v="' + s.slot + '"><span>Session ' + s.slot + ' · ' + esc(s.baseline ? "Baseline" : s.title) + '</span><b>' + doneCount(s.slot) + '/3</b>' + CHEV + '</button>').join("") + '</section>';
  const att = preview ? {} : S.v5.attempts, pi = PE().practiceIndex(att);
  const ladder = '<details class="card fold"><summary><b>Mevo challenge ladder</b><span class="small muted">' + PC().challenges.length + ' tests</span>' + CHEV + '</summary>'
    + (pi.index != null ? '<p class="small">Practice Index: <b>' + pi.index.toFixed(1) + '</b> (plays like, from your logged attempts)</p>' : '<p class="small muted">Your Practice Index appears after your first real attempt.</p>')
    + PC().challenges.map(c => { const st = PE().levelState(c, d.attempts[c.id] || []); return '<button class="row-link" data-a="challenge" data-v="' + c.id + '"><span>' + esc(c.name) + '</span><b>' + (st.n ? "L" + st.level + " · best " + st.pb : "Not started") + '</b>' + CHEV + '</button>'; }).join("") + '</details>';
  const real = preview ? [] : S.ins.rounds, best = real.reduce((m, r) => Math.min(m, r.score || 999), 999);
  const miles = [["70% week", !preview && weeksHit()], ["First level 2", !preview && PC().challenges.some(c => PE().levelState(c, S.v5.attempts[c.id] || []).level >= 2)], ["Break 90", best < 90], ["Break 85", best < 85], ["Single digit", false]];
  const earned = miles.filter(m => m[1]).length;
  return sched + road + ladder + '<section class="card"><div class="rowb"><h3>Milestones</h3><span class="small"><b>' + earned + ' earned</b></span></div><ul class="miles">' + miles.map(m => '<li class="' + (m[1] ? "on" : "") + '"><i aria-hidden="true">' + (m[1] ? "★" : "☆") + '</i>' + m[0] + '</li>').join("") + '</ul></section>';
}

/* ---------- PROGRESS: Data ---------- */
function mevoPreview(){
  const rows = ui.mevoRows; if (!rows) return "";
  const side = v => v == null ? "–" : Math.abs(v) < 0.05 ? "0" : (v > 0 ? "L " : "R ") + Math.abs(v).toFixed(0);
  const f = v => v == null ? "–" : Math.round(v);
  return '<div class="mprev" id="mprev"><p><b>' + rows.length + ' shots ready</b> · check left/right before saving</p>' + (ui.mevoNote ? '<p class="small warn">' + esc(ui.mevoNote) + '</p>' : "")
    + '<div class="tscroll"><table><thead><tr><th>Club</th><th>Carry</th><th>Total</th><th>Off</th><th>Launch</th><th>Spin</th><th>Ball</th></tr></thead><tbody>'
    + rows.slice(0, 8).map(s => '<tr><td>' + esc(s.club) + '</td><td>' + f(s.carry) + '</td><td>' + f(s.total) + '</td><td>' + side(s.lateral_ss) + '</td><td>' + (s.launch == null ? "–" : s.launch.toFixed(1)) + '</td><td>' + f(s.spin) + '</td><td>' + f(s.ball_speed) + '</td></tr>').join("") + '</tbody></table></div>'
    + (rows.length > 8 ? '<p class="small muted">…and ' + (rows.length - 8) + ' more</p>' : "")
    + '<button class="btn line full" data-a="flip">Swap left / right</button><div class="two"><button class="btn" data-a="mevosave">Save ' + rows.length + ' shots</button><button class="btn line" data-a="mevocancel">Cancel</button></div></div>';
}
function dataView(){
  const sn = season();
  return '<section class="card"><h3>Import Mevo CSV</h3><p class="small muted">The session export from FlightScope. You see the shots before anything is saved.</p><label class="btn file">Choose CSV file<input type="file" id="csvfile" accept=".csv,text/csv,text/plain"></label><p class="err" id="csverr" role="alert"></p>' + mevoPreview()
    + '<details class="fold"><summary><b>+ Paste Mevo shots</b>' + CHEV + '</summary><p class="small muted">One per line: club, carry, total, then L or R yards. Example: 7i 141 148 L6</p><textarea id="paste" rows="4" aria-label="Paste shots" placeholder="7i 141 148 L6&#10;Dr 214 231 R12"></textarea><button class="btn full" data-a="paste">Preview pasted shots</button></details>'
    + '<p class="small muted">' + S.ins.shots.length + ' shot' + (S.ins.shots.length === 1 ? "" : "s") + ' saved on this phone.</p></section>'
    + '<section class="card"><h3>Backup</h3><p class="small muted">Everything lives on this phone only. Export now and then.</p><div class="two"><button class="btn" data-a="export">Export backup (JSON)</button><label class="btn line file">Import backup (JSON)<input type="file" id="jsonfile" accept=".json,application/json"></label></div></section>'
    + '<section class="card"><h3>Season start date</h3><p class="small muted">' + (S.v5.start ? "Set to " + short(S.v5.start) : "Default: " + short(D.day_one)) + (sn.pre ? " · pre-season now" : " · week " + sn.week + " today") + '</p><input type="date" id="start" aria-label="Season start date" value="' + esc(S.v5.start || D.day_one) + '"><div class="two"><button class="btn line" data-a="start" data-v="today">Start today</button><button class="btn line" data-a="start" data-v="">Use ' + md(D.day_one) + '</button></div></section>'
    + '<section class="card"><h3>Reset</h3><p class="small muted">Clears every round, shot and session on this phone.</p><button class="btn danger full" data-a="reset">Reset / clear data</button></section>'
    + '<p class="small muted ver">Caddie v' + APP_VERSION + '</p>';
}

/* ---------- Round form ---------- */
const fld = (id, label) => '<label class="f"><span>' + label + '</span><input id="' + id + '" type="number" inputmode="numeric" min="0"></label>';
function roundForm(){
  return sheetBar("Log 18Birdies round") + '<div class="sbody"><p class="small muted">Totals from the round summary. About a minute.</p><div class="two"><label class="f"><span>Course</span><select id="r-course"><option value="beau_chene_magnolia">Magnolia</option><option value="beau_chene_oak" ' + (S.course.includes("oak") ? "selected" : "") + '>Oak</option></select></label><label class="f"><span>Date</span><input id="r-date" type="date" value="' + S.date + '"></label></div>'
    + '<div class="two">' + fld("r-score","Score") + fld("r-putts","Putts") + '</div><div class="two">' + fld("r-fir","Fairways hit") + fld("r-firt","Fairways played") + '</div><div class="two">' + fld("r-gir","Greens in reg.") + fld("r-ud","Up-and-downs made") + '</div><div class="two">' + fld("r-udt","Up-and-down tries") + fld("r-3p","Three-putts") + '</div><div class="two">' + fld("r-pen","Penalty strokes") + fld("r-blow","Doubles or worse") + '</div>'
    + '<details class="fold"><summary><b>Miss directions (optional)</b>' + CHEV + '</summary><div class="two">' + fld("r-fl","Fairways LEFT") + fld("r-fr","Fairways RIGHT") + '</div><div class="two">' + fld("r-gl","Greens LEFT") + fld("r-gr","Greens RIGHT") + '</div><div class="two">' + fld("r-gs","Greens SHORT") + fld("r-gg","Greens LONG") + '</div></details>'
    + '<p class="err" id="fe" role="alert"></p></div><div class="sfoot"><button class="btn full grow" data-a="saveround">Save round</button></div>';
}
function saveRound(){
  const g = id => { const v = $("#" + id).value; return v === "" ? null : Math.round(+v); };
  const r = {id:"R" + Date.now(), date:$("#r-date").value || S.date, course_id:$("#r-course").value, holes:18, par:72, score:g("r-score"), putts:g("r-putts"),
    fir_hit:g("r-fir"), fir_total:g("r-firt") ?? 14, gir_hit:g("r-gir"), gir_total:18, up_and_down_hit:g("r-ud"), up_and_down_total:g("r-udt"),
    three_putts:g("r-3p"), penalties:g("r-pen"), blowups:g("r-blow"), fir_miss:{left:g("r-fl"), right:g("r-fr")}, gir_miss:{left:g("r-gl"), right:g("r-gr"), short:g("r-gs"), long:g("r-gg")}};
  const need = [["score","score"],["putts","putts"],["fir_hit","fairways hit"],["gir_hit","greens in reg."],["up_and_down_hit","up-and-downs"],["up_and_down_total","up-and-down tries"],["three_putts","three-putts"],["penalties","penalties"]].filter(x => r[x[0]] == null);
  const fail = m => { $("#fe").textContent = m; toast("Check the note above Save"); };
  if (need.length) return fail("Fill in: " + need.map(x => x[1]).join(", "));
  const bad = CI.validateRound(r); if (bad.length) return fail(bad[0]);
  S.ins.rounds.push(r); closeAll(); S.tab = "progress"; S.sub = "stats"; toast("Round saved"); save(); render();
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

/* ---------- Render ---------- */
function header(){
  const sn = season(), R = S.tab === "round";
  const sub = short(S.date) + (sn.pre ? " · Pre-season · Starts " + md(sn.start) : " · Week " + sn.week + " · 23 → 9");
  $("#top").className = "top" + (R ? " pine" : "");
  $("#top").innerHTML = '<div class="brand"><img src="./icons/apple-touch-icon.png" alt="" width="30" height="30"><div><h1>Caddie</h1><p>' + esc(sub) + '</p></div></div>'
    + '<button class="pv' + (preview ? " on" : "") + '" data-a="preview" aria-pressed="' + preview + '">Preview</button>';
  const meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.setAttribute("content", R ? "#0D2B1E" : "#F6F3EC");
}
function viewHTML(){
  const banner = preview ? '<div class="pvbar"><span>Example preview — read-only sample data</span><button data-a="preview">Exit preview</button></div>' : "";
  if (S.tab === "today") return banner + todayView();
  if (S.tab === "round") return banner + roundView();
  const body = S.sub === "stats" ? statsView() : S.sub === "drills" ? drillsView() : S.sub === "plan" ? planView() : dataView();
  return banner + '<div class="segs" role="tablist">' + SUBS.map(([v, l]) => '<button role="tab" aria-selected="' + (S.sub === v) + '" data-a="sub" data-v="' + v + '" class="' + (S.sub === v ? "on" : "") + '">' + l + '</button>').join("") + '</div>' + body;
}
function sheetHTML(){
  const [k, v] = String(ui.sheet).split(":");
  return k === "session" ? sessionSheet(+v) : k === "drill" ? drillSheet(v) : k === "chal" ? challengeSheet(v) : k === "roundform" ? roundForm() : "";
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
  if (!confirm("Finish this round and start a new one?")) return;
  S.rounds++; S.ins.tapArchive.push({rid:"T" + Date.now(), course:S.round.course || S.course, date:S.round.started || S.date, taps, scores:S.round.scores});
  S.round = newRound(S.course); ui.hole = null; toast("Round saved");
}

/* ---------- Events ---------- */
const WRITES = new Set(["tee","score","nudge","undo","quiet","finish","mark","check","logdrill","chsave","chsrc","num","saveround","mevosave","paste","flip","export","delround","reset","start","loground"]);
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
    case "close": return closeSheet();
    case "demo": if (demo.cur){ if (v === "play") demo.cur.toggle(); else if (v === "replay") demo.cur.replay(); else demo.cur.step(+v.slice(4)); } return;
    case "reps": ui.reps = Math.max(1, (ui.reps ?? defReps(sv[1])) + +v); $("#repn").textContent = ui.reps; return;
    case "mark": markStep(+sv[1], v); save(); render(true); return;
    case "check": S.checks.push({date:S.date, key:stepKey(+sv[1]), step:k, score:+v, of:+el.dataset.of}); markStep(+sv[1], k); save(); render(true); toast("Saved " + v + " of " + el.dataset.of); return;
    case "logdrill": {
      const reps = ui.reps ?? defReps(v); S.drillLogs.push({id:v, reps, date:S.date});
      if (ui.ctx && ui.ctx.step && ui.ctx.drill === v) markStep(ui.ctx.slot, ui.ctx.step);
      save(); toast("Logged " + reps + " " + unitFor(v)); return closeSheet();
    }
    case "num": { const ch = PE().CH(k); S.v5.chalScore[k] = Math.max(0, Math.min(ch.max, (S.v5.chalScore[k] || 0) + +v)); save(); render(true); return; }
    case "chsrc": S.v5.src[k] = v; save(); render(true); return;
    case "chsave": {
      const ch = PE().CH(v), at = S.v5.attempts[v] = S.v5.attempts[v] || [], bef = PE().levelState(ch, at), src = ch.src === "mevo" ? (S.v5.src[v] || "mevo") : "manual";
      let score; if (src === "mevo"){ const r = PE().scoreMevo(ch, chalPool(ch), bef.level); if (!r.n) return; score = r.score; } else score = S.v5.chalScore[v] || 0;
      at.push({date:S.date, score, level:bef.level, src});
      if (ui.ctx && ui.ctx.ch === v) markStep(ui.ctx.slot, ui.ctx.step);
      S.v5.chalScore[v] = 0; save(); toast("Saved " + score + "/" + ch.max); return closeSheet();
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
    case "nudge": { const h = roundHole(), par = roundCourse().holes[h - 1].par; recordScore(Math.max(1, Math.min(15, (S.round.scores[h] ?? par) + +v)), false); save(); render(); return; }
    case "undo": undo(); save(); render(); return;
    case "quiet": S.round.quiet = !S.round.quiet; save(); render(); toast(S.round.quiet ? "Quiet on: cue hidden" : "Quiet off"); return;
    case "finish": finishRound(); save(); render(); return;
    case "disp": { const avail = Object.keys(CI.dispersion(data().shots, D.insights.constants)), cur = dispClubs(avail), i = cur.indexOf(v);
      if (i >= 0){ if (cur.length > 1) cur.splice(i, 1); } else { cur.push(v); if (cur.length > 2) cur.shift(); }
      S.ins.disp = cur; if (!preview) save(); render(); return; }
    case "filt": ui.filt = v; ui.q = ""; render(); return;
    case "loground": return openSheet("roundform");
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
/* Load the clip player only when a clip is opened. */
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

/* Keep the date live if the app stays open past midnight. */
function tick(){ if (!S || !D) return; const t = fd(new Date()); if (t !== S.date){ S.date = t; save(); render(true); } }
document.addEventListener("visibilitychange", () => { if (!document.hidden) tick(); });
window.addEventListener("focus", tick);
setInterval(tick, 60000);

/* ---------- Boot ---------- */
async function boot(){
  S = load();
  try { D = await (await fetch("./data/caddie_data.json?v=14")).json(); }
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
