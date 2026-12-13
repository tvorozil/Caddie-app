/* Caddie v1 - design-phase PWA. All personal data (taps, logs) stays in this browser's localStorage. */
(() => {
"use strict";
const KEY = "caddie.v1";
const DOW = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"], MON = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const TABS = [
 ["brief","Brief",'<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/><path d="M10 19.5v-5h4v5"/>'],
 ["drills","Drills",'<path d="M4 20 20 4"/><path d="M7 7l-3 3 4 4 3-3"/><circle cx="17.5" cy="17.5" r="2.5"/>'],
 ["cues","Cues",'<path d="M5 17V9a7 7 0 0 1 14 0v8"/><path d="M3.5 17h17"/><path d="M10 20.5h4"/>'],
 ["insights","Insights",'<path d="M4 4v16h16"/><path d="M8 15l3.5-4.5 3 2.5L19 7.5"/><circle cx="19" cy="7.5" r="1.2"/>'],
 ["plan","Plan",'<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'],
 ["board","Scoreboard",'<path d="M5 20V10M12 20V4M19 20v-7"/>']
];
const RANK = {green:0,yellow:1,red:2};
let D = null, S = null, flashTap = null;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

/* ---------- state ---------- */
const defIns = () => ({src:null, target:15, buffer:false, scope:"all", rounds:[], shots:[], tapArchive:[], lastClub:"7i", disp:["Dr","3W"], openClub:null});
function defState(){ return {ins:defIns(), date:null, tab:"brief", course:"beau_chene_magnolia", sleep:{}, checkins:{}, drillLogs:[], feels:[],
  round:{course:null, hole:1, taps:[], shadow:[], quiet:false, lastCueHole:-9, cues:0}, rounds:0, flow:[], replays:[], protoDay:0, drillQ:"", drillF:"feat", planWeek:0, planCourse:"beau_chene_magnolia", openDay:null, open:{}, eqDone:{}}; }
function load(){ try{ const s = Object.assign(defState(), JSON.parse(localStorage.getItem(KEY)||"{}")); s.ins = Object.assign(defIns(), s.ins||{}); return s; }catch(e){ return defState(); } }
function save(){ try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} }
function toast(m){ const t=$("#toast"); t.textContent=m; t.classList.add("show"); clearTimeout(toast.t); toast.t=setTimeout(()=>t.classList.remove("show"),2200); }

/* ---------- dates ---------- */
const pd = s => { const [y,m,d]=s.split("-").map(Number); return new Date(y,m-1,d); };
const fd = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const addD = (s,n) => { const d=pd(s); d.setDate(d.getDate()+n); return fd(d); };
const diffD = (a,b) => Math.round((pd(a)-pd(b))/864e5);
const long = s => { const d=pd(s); return `${DOW[d.getDay()]}, ${MON[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`; };
const short = s => { const d=pd(s); return `${DOW[d.getDay()]} ${MON[d.getMonth()]} ${d.getDate()}`; };
const dayNum = s => diffD(s, D.day_one) + 1;
const calDay = s => D.calendar.onboarding.find(o => o.date === s);
const FIRST = () => D.day_one, LAST = () => D.calendar.onboarding[D.calendar.onboarding.length-1].date;
const course = () => D.courses[S.course];

/* ---------- morning check-in (v4: Energy + Motivation only) ---------- */
const CI_KEYS = ["energy","motivation"];
function verdict(date){
  const ci = S.checkins[date] || {}, n = CI_KEYS.filter(k => ci[k]).length;
  if (!n) return {tone:"n", title:"Two quick taps", body:""};
  if (n < 2) return {tone:"n", title:"One more tap", body:""};
  const worst = CI_KEYS.map(k => ci[k]).reduce((a,b)=> RANK[b]>RANK[a]?b:a, "green");
  if (worst === "green") return {tone:"g", title:"All Green", body:"Run today's plan as written."};
  if (worst === "red") return {tone:"r", title:"Short & light", body: ci.energy==="red" ? "Low tank: 10 minutes of putting keeps the streak." : "Start the first drill block, then decide."};
  return {tone:"y", title:"Easy tempo", body: ci.energy!=="green" ? "Keep it short and smooth today." : "Hit the 5 check shots, then decide."};
}
const ciDone = c => !!(c && c.energy && c.motivation);
const streak = date => { let n=0, d=date; while (ciDone(S.checkins[d])) { n++; d = addD(d,-1); } return n; };

/* ---------- drills ---------- */
const WHY = {
 SETUP:"Most of your blow-up holes start before the swing: aim and ball position drift. This 60-second station takes that whole miss off the table.",
 F01:"Casting dumps your lag early, so your irons come in weak and thin. Holding the angle adds compression and yards without swinging harder.",
 F02:"Flipping adds loft and drops your low point behind the ball, the root of fat and thin irons. Hands ahead means more greens hit.",
 F03:"An out-to-in path is the engine of your left-side slice, the miss behind your penalty strokes. Shallowing it straightens your start lines.",
 F04:"An open face at impact is the #1 cause of your left-side slice, and the slice drives your penalty strokes. Owning the face turns doubles into bogeys.",
 F05:"Over-fixing the slice can shut the face and hook it right. This keeps the fix from turning into a two-way miss.",
 F06:"Hitting down on driver costs you carry and adds spin that curves the ball more. A level-to-up strike is free yards and a straighter tee ball.",
 F07:"Standing up through impact pushes the club out and opens the face: thin shots and blocks. Holding posture makes your strike repeatable.",
 F08:"Leaning toward the target at the top forces a steep, weak downswing. A centered pivot fixes your low point and is easier on your back.",
 F09:"Mistimed side bend swings you between slices and hooks. Blending it gives you one predictable ball flight.",
 F10:"Sliding off the ball moves your low point around: the fat-and-thin lottery. A centered turn makes contact predictable.",
 F11:"Speed from the ground up, not the arms, adds distance safely. Ten more yards off the tee means one club less into every green.",
 F12:"Fat and thin irons start a lot of your doubles. Moving your low point in front of the ball is the fastest route to more greens.",
 PUTT_READ:"Three-putts are your next big lever. Calibrating your eye on the practice green builds a read you can trust on the course.",
 PUTT_PACE:"Most three-putts start with lag pace. Getting first putts inside 3 feet saves you 2 or 3 strokes a round.",
 PUTT_START:"Short putts miss on start line. Eyes over the ball and square shoulders stop the 4-footers from lipping out."
};
const WHY_ID = {AS02:"Your miss is the left-side slice. A gate proves the face started the ball on line: instant feedback on every swing.",
  AS03:"A rail keeps your path from cutting across the ball, the root of your slice, without overcorrecting into a hook."};
const whyFor = d => WHY_ID[d.id] || WHY[d.fault_id] || "Phase 1 is about fewer blow-up holes. This drill takes one common cause off the table.";
const MICRO = {
 AS01:["Stick on the target line, just outside the ball","Second stick along your toes","Third stick at the ball: 7-iron center, driver inside your right heel"],
 AS02:["Two sticks upright ~10 ft ahead, one ball-flight wide","75–80% swings: start every ball through the gate","Switch targets every shot"],
 AS03:["Rail stick just outside the ball, parallel to your line","Swing from the inside and miss the rail","Pair it with D11 if the ball starts hooking"],
 WG01:["Read the putt by eye first","Check the slope with the Green Reader","Practice green only, never in a posted round"],
 PT01:["Putt to the 20, 30 and 40 ft zones","Every ball has to stop inside 3 ft","Log your best run in a row"],
 PT02:["Eyes over the ball in the mirror","Shoulders and face square to the line","20 short putts through the gate"]
};
const stepsFor = d => microFor(d);
function microFor(d){
  if (MICRO[d.id]) return MICRO[d.id];
  const parts = String(d.steps_summary||"").split(/;\s+|\.\s+(?=[A-Z])/).map(x => x.trim().replace(/\.$/,"")).filter(Boolean);
  return parts.slice(0,3).map(p => { let s = p[0].toUpperCase()+p.slice(1);
    if (s.length > 92){ const h = s.slice(0,92), c = Math.max(h.lastIndexOf(", "), h.lastIndexOf(": ")); s = c > 34 ? h.slice(0,c) : h.slice(0, h.lastIndexOf(" ")); }
    return s; });
}
const FEAT = ["AS01","AS02","AS03","WG01"];
const drillById = id => D.drills.find(d => d.id === id);
function featuredFor(date){
  const cd = calDay(date); if (!cd) return null;
  if (cd.kind === "light") return drillById(cd.text.toLowerCase().includes("putt") ? "PT01" : "WG01");
  if (!["range","equipment","round"].includes(cd.kind)) return null;
  const k = D.calendar.onboarding.filter(o => o.date < date && ["range","equipment","round"].includes(o.kind)).length;
  return drillById(["AS01","AS02","AS03"][k % 3]);
}
const logsFor = id => S.drillLogs.filter(l => l.id === id);

/* ---------- views (v3: Arccos-style hero-first, thumb-first, progressive disclosure) ---------- */
const ICON = {
  sliders:'<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  log:'<path d="M5 4h11l3 3v13H5z"/><path d="M8 10h8M8 14h8M8 18h5"/>',
  feel:'<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  flow:'<path d="M3 17c3-6 6-6 9 0s6 6 9 0"/><path d="M3 9c3-6 6-6 9 0s6 6 9 0"/>',
  back:'<path d="M12 3v18"/><path d="M8 6h8M7 10h10M8 14h8M9 18h6"/>',
  cal:'<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  flag:'<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',
  target:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>'
};
const svgI = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
const isOpen = k => (S.open && S.open[k]) ? "open" : "";
const drawer = (k, icon, title, side, inner, cls="") => `<details class="drawer ${cls}" data-open="${k}" ${isOpen(k)}><summary><span class="di">${svgI(icon)}</span>${title}${side?`<span class="s">${side}</span>`:""}</summary><div class="in">${inner}</div></details>`;
const more = (k, title, inner) => `<details class="more" data-open="${k}" ${isOpen(k)}><summary>${title}</summary><div class="in">${inner}</div></details>`;
const TITLE = {brief:"Morning Brief", drills:"Drills", cues:"On-Course", insights:"Insights", plan:"Plan", board:"Scoreboard"};
const CD = window.CaddieDemos;
const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6"/></svg>';
const cta = (label, a, v, cls="") => '<button class="cta ' + cls + '" data-a="' + a + '" data-v="' + esc(v) + '"><span>' + esc(label) + '</span><i>' + ARROW + '</i></button>';
function topBar(){
  const t = S.tab, R = S.round, rc = D.courses[R.course || S.course];
  const sub = {brief:short(S.date) + " · Day " + dayNum(S.date), drills:D.drills.length + " drills · left-handed", cues:rc.short + " · Hole " + Math.min(R.hole,18),
    insights:"Where your strokes go", plan:"23 → single digits", board:"Your week in numbers"}[t];
  $("#top").innerHTML = '<div class="row"><div class="brand"><img src="./icons/apple-touch-icon.png" alt=""><div style="min-width:0"><h1>' + esc(TITLE[t]) + '</h1><div class="sub">' + esc(sub) + '</div></div></div>'
   + '<span class="status" title="Launches Jan 11, 2027"><i></i>Preview</span></div>';
}
function tabBar(){
  $("#tabs").innerHTML = TABS.map(([id,l,svg]) => '<button data-a="tab" data-v="' + id + '" class="' + (S.tab===id?"on":"") + '" aria-label="' + l + '" ' + (S.tab===id?'aria-current="page"':"") + '><svg viewBox="0 0 24 24">' + svg + '</svg>' + l + '</button>').join("");
}
const CI_LBL = {energy:["High","OK","Low"], motivation:["High","OK","Low"]};
const tri = (k, cur) => '<div class="tri" role="group" aria-label="' + k + '">' + ["green","yellow","red"].map((c,i) => '<button class="' + c[0] + ' ' + (cur===c?"on":"") + '" data-a="tapci" data-k="' + k + '" data-v="' + c + '" aria-label="' + k + ' ' + c + '" aria-pressed="' + (cur===c) + '"><i></i>' + CI_LBL[k][i] + '</button>').join("") + '</div>';
const KIND_T = {range:"Range session", equipment:"Equipment test", round:"Round day", light:"Light day", rest:"Rest day", mobility:"Mobility day"};
const sessionTitle = cd => KIND_T[cd.kind] || (cd.kind[0].toUpperCase() + cd.kind.slice(1) + " day");

function briefView(){
  const date = S.date, dn = dayNum(date), cd = calDay(date), ci = S.checkins[date] || {}, v = verdict(date), c = course();
  const until = diffD(D.day_one, fd(new Date()));
  const feat = featuredFor(date), sk = streak(date), kd = feat ? CD.kindFor(feat) : null;
  const sessLine = cd ? sessionTitle(cd) + " · " + cd.duration : "Open day";
  const hero = '<div class="card fhero bhero">'
   + '<div class="bh-top"><span class="eyebrow">Today · ' + esc(short(date)) + '</span>' + (until>0 ? '<span class="countdown">Day 1 in ' + until + 'd</span>' : '<span class="countdown">Day ' + dn + '</span>') + '</div>'
   + '<div class="bh-main">' + (v.body
      ? '<div class="vt">' + esc(v.title) + '</div><div class="vb">' + esc(sessLine) + '</div>'
      : '<div class="vt">' + esc(cd ? sessionTitle(cd) : "Open day") + '</div><div class="vb">' + esc(cd ? cd.duration + " · Day " + dn : "Day " + dn) + '</div>') + '</div>'
   + (sk ? '<div class="bh-foot"><span class="tpill">🔥 ' + sk + '-day streak</span></div>' : "") + ''
   + (feat ? cta("Start session", "drill", feat.id, "light") : cta("See this week", "tab", "plan", "light")) + '</div>';
  const check = '<div class="card ci-card"><div class="rowb"><h2>Check-in</h2>' + (v.body ? '<span class="vchip ' + v.tone + '">' + esc(v.title) + '</span>' : '<span class="tiny muted">' + CI_KEYS.filter(k=>ci[k]).length + '/2</span>') + '</div>'
   + '<div class="ci-row"><span class="lbl">Energy</span>' + tri("energy", ci.energy) + '</div>'
   + '<div class="ci-row"><span class="lbl">Motivation</span>' + tri("motivation", ci.motivation) + '</div>'
   + (v.body ? '<div class="verdict ' + v.tone + '"><span class="vd"></span><div>' + esc(v.body) + '</div></div>' : "") + '</div>';
  const session = '<div class="card session"><div class="rowb"><span class="eyebrow">Today\'s session</span>' + (cd ? '<span class="pill">' + esc(cd.duration) + '</span>' : "") + '</div>'
   + '<div class="ss-title">' + esc(cd ? sessionTitle(cd) : "Open day") + '</div>' + (cd ? '<div class="ss-sub">' + esc(cd.text) + '</div>' : "")
   + (feat ? '<button class="ss-drill" data-a="drill" data-v="' + esc(feat.id) + '"><span class="dthumb">' + CD.glyph(kd) + '</span><span class="dmain"><b>' + esc(clean(feat.drill_name)) + '</b><span>' + esc(repsShort(feat.id)) + ' · ' + esc(CD.scene(kd).label) + ' demo</span></span><span class="chev">›</span></button>' : "")
   + '</div>';
  const pv = drawer("pv", "sliders", "Preview controls", "Day " + dn + " · " + esc(c.short),
     '<div class="dstep"><button data-a="day" data-v="-1" aria-label="Previous day" ' + (date<=FIRST()?"disabled":"") + '>‹</button>'
   + '<div class="d"><b>Day ' + dn + ' · ' + esc(short(date)) + '</b><span class="tiny muted">Week ' + Math.min(5, Math.ceil(dn/7)) + '</span></div>'
   + '<button data-a="day" data-v="1" aria-label="Next day" ' + (date>=LAST()?"disabled":"") + '>›</button></div>'
   + '<input type="range" min="1" max="' + dayNum(LAST()) + '" value="' + dn + '" data-a="dayslider" aria-label="Preview day" style="margin-top:12px">'
   + '<div class="rowb" style="margin-top:14px"><div class="seg" role="group" aria-label="Course"><button data-a="course" data-v="beau_chene_magnolia" class="' + (S.course.includes("magnolia")?"on":"") + '">Magnolia</button><button data-a="course" data-v="beau_chene_oak" class="' + (S.course.includes("oak")?"on":"") + '">Oak</button></div>'
   + '<span class="tiny muted">Par ' + c.par + '</span></div>'
   + ((ci.energy || ci.motivation) ? '<button class="btn line sm" style="margin-top:14px" data-a="clearci">Clear today\'s taps</button>' : ""), "dev");
  return hero + check + session + pv;
}

const defReps = id => id==="AS01"?5:id==="WG01"?6:id==="PT02"?20:id==="PT01"?9:10;
const repUnit = id => (id==="WG01"||id==="PT01"||id==="PT02")?"putts":"reps";
const repsShort = id => id==="AS01" ? "5 check shots" : defReps(id) + " " + repUnit(id);
const DKIND = d => CD.kindFor(d);
const DRILL_F = {feat:d=>FEAT.includes(d.id), putt:d=>["read","lag","mirror"].includes(DKIND(d)), sticks:d=>(d.equipment||[]).includes("alignment_sticks"),
  driver:d=>["driver","speed","face"].includes(DKIND(d)), irons:d=>["strike","path","pathHook"].includes(DKIND(d)), body:d=>DKIND(d)==="pivot", done:d=>logsFor(d.id).length>0, all:()=>true};
function drillCard(d){
  const n = logsFor(d.id).length, k = DKIND(d);
  return '<button class="drill" data-a="drill" data-v="' + d.id + '"><span class="dthumb">' + CD.glyph(k) + '</span>'
   + '<span class="dmain"><span class="dtop"><span class="id">' + esc(d.id) + '</span>' + (FEAT.includes(d.id) ? '<span class="tag">Phase 1</span>' : "") + '</span>'
   + '<h4>' + esc(clean(d.drill_name)) + '</h4><span class="fo">' + esc(d.fault_name) + '</span></span>'
   + '<span class="dgo">' + (n ? '<span class="done">✓ ' + n + '</span>' : "") + '<span class="chev">›</span></span></button>';
}
function drillsView(){
  const q = S.drillQ.toLowerCase();
  const list = D.drills.filter(q ? DRILL_F.all : (DRILL_F[S.drillF] || DRILL_F.all)).filter(d => !q || [d.id,d.drill_name,d.fault_name,d.steps_summary,d.cue_phrase,(d.tags||[]).join(" ")].join(" ").toLowerCase().includes(q))
    .sort((a,b)=> (FEAT.includes(b.id)-FEAT.includes(a.id)) || a.id.localeCompare(b.id, undefined, {numeric:true}));
  const chips = [["feat","For you"],["putt","Putting"],["sticks","Sticks"],["driver","Driver"],["irons","Irons"],["body","Pivot"],["done","Logged"],["all","All " + D.drills.length]];
  return '<input type="search" id="dq" placeholder="Search drills" value="' + esc(S.drillQ) + '" aria-label="Search drills">'
   + '<div class="chips" style="margin-top:12px">' + chips.map(([k,l]) => '<button class="chip ' + (S.drillF===k && !q ? "on" : "") + '" data-a="drillf" data-v="' + k + '">' + l + '</button>').join("") + '</div>'
   + (list.map(drillCard).join("") || '<div class="card muted">No drills match.</div>');
}

const PLAY_I = '<svg class="i-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg><svg class="i-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12-7.5z"/></svg>';
const REPLAY_I = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4h4"/></svg>';
function drillSheet(id){
  const d = drillById(id); if (!d) return "";
  const logs = logsFor(id), unit = repUnit(id), reps = S.sheetReps ?? defReps(id), k = DKIND(d), sc = CD.scene(k);
  const tot = logs.reduce((a,l)=>a+l.reps,0);
  return '<div class="bar"><button data-a="close" aria-label="Back to drills">‹ Back</button><b>' + esc(d.id) + ' · Drill</b>' + (logs.length ? '<span class="done">✓ ' + logs.length + ' logged</span>' : "") + '</div><div class="body">'
   + '<div class="card fhero demo" id="demo"><div class="rowb"><span class="eyebrow">' + esc(sc.label) + ' · lefty</span><span class="dview">' + esc(sc.view) + '</span></div>'
   + '<div class="demo-stage">' + CD.svg(k) + '</div>'
   + '<div class="demo-ctl"><button class="dplay" data-a="demo" data-v="play" data-demo="play" aria-label="Pause">' + PLAY_I + '</button>'
   + '<div class="dsteps">' + sc.steps.map((s,i) => '<button data-a="demo" data-v="step' + i + '" data-step="' + i + '" aria-label="Step ' + (i+1) + '">' + (i+1) + '</button>').join("") + '</div>'
   + '<button class="dreplay" data-a="demo" data-v="replay" data-demo="replay" aria-label="Replay">' + REPLAY_I + '</button></div>'
   + '<div class="demo-cap">' + esc(sc.steps[0]) + '</div></div>'
   + '<h2 class="dh-title">' + esc(clean(d.drill_name)) + '</h2>'
   + '<div class="dh-sub">' + esc(d.fault_name) + (d.cue_phrase ? ' · Cue: “' + esc(d.cue_phrase) + '”' : "") + '</div>'
   + '<div class="card why"><div class="why-h"><span class="why-i">' + svgI("target") + '</span>Why this drill</div><p>' + esc(whyFor(d)) + '</p></div>'
   + '<div class="card msteps">' + microFor(d).map((s,i) => '<div class="ms"><span class="msn">0' + (i+1) + '</span><span>' + esc(s) + '</span></div>').join("")
   + (d.id==="WG01" ? '<div class="rule">Practice green only · Rule 4.3a</div>' : "")
   + (d.video_url ? '<a class="vlink" href="' + esc(d.video_url) + '" target="_blank" rel="noopener">▶&nbsp; Pro video <span>mirror it</span></a>' : "") + '</div>'
   + (logs.length ? '<div class="logline">✓ ' + logs.length + ' session' + (logs.length>1?"s":"") + ' · ' + tot + ' ' + unit + ' · last ' + short(logs[logs.length-1].date) + '</div>' : "")
   + '</div><div class="cta-bar"><div class="stepper"><button data-a="reps" data-v="-1" aria-label="Fewer">−</button><span>' + reps + '</span><button data-a="reps" data-v="1" aria-label="More">+</button></div>'
   + '<button class="btn" data-a="logdrill" data-v="' + esc(id) + '"><span>Log session · <span id="repn">' + reps + '</span> ' + unit + '</span></button></div>';
}

function cuesView(){
  const R = S.round, cid = R.course || S.course, c = D.courses[cid], done = R.hole > 18, hn = Math.min(R.hole,18), hole = c.holes[hn-1];
  const good = S.flow, last7 = S.replays.length ? diffD(S.date, S.replays[S.replays.length-1]) : 99;
  const act = R.taps.filter(t=>!t.undone), last = act[act.length-1];
  const byHole = {}; act.forEach(t => byHole[t.hole] = t.tap);
  const cls = t => t==="Good"?"g":t==="Blow-up"?"r":t?"y":"";
  const track = Array.from({length:18}, (_,i) => '<i class="' + (cls(byHole[i+1]) || (!done && i+1===hn ? "cur" : "")) + '"></i>').join("");
  const side = t => t==="Left"?" (slice side)":t==="Right"?" (hook side)":"";
  const locked = act.length > 0;
  return '<div class="card fhero hole">'
   + '<div class="hole-top"><span class="eyebrow">' + esc(c.short) + ' · White</span>'
   + '<div class="seg dk" role="group" aria-label="Course"><button data-a="course" data-v="beau_chene_magnolia" class="' + (cid.includes("magnolia")?"on":"") + '" ' + (locked?"disabled":"") + '>Magnolia</button><button data-a="course" data-v="beau_chene_oak" class="' + (cid.includes("oak")?"on":"") + '" ' + (locked?"disabled":"") + '>Oak</button></div></div>'
   + '<div class="hole-main"><div class="hn"><small>HOLE</small>' + hn + '</div>'
   + '<div class="hole-facts"><div><b>' + hole.par + '</b><span>PAR</span></div><div><b>' + hole.yards.White + '</b><span>YDS</span></div><div><b>' + hole.hcp + '</b><span>HCP</span></div></div></div>'
   + '<div class="track18" aria-label="Holes tapped">' + track + '</div>'
   + '<div class="lasttap"><span>' + (done ? "<b>Round complete.</b>" : last ? 'Hole ' + last.hole + ': <b>' + esc(last.tap) + '</b>' + side(last.tap) + ' ✓' : "Tee ball?") + '</span><span class="cnt">' + act.length + '/18</span></div></div>'
   + '<div class="bigtaps">'
   + '<button class="good" data-a="hole" data-v="Good">Good<small>in play</small></button>'
   + '<button data-a="hole" data-v="Left"><span class="ar">←</span>Left<small>slice side</small></button><button data-a="hole" data-v="Right"><span class="ar">→</span>Right<small>hook side</small></button>'
   + '<button data-a="hole" data-v="Short"><span class="ar">↓</span>Short<small>came up short</small></button><button class="blow" data-a="hole" data-v="Blow-up">Blow-up<small>double +</small></button></div>'
   + '<div class="pillbar"><button data-a="hole" data-v="Undo">↶ Undo</button><button class="' + (R.quiet?"on":"") + '" data-a="hole" data-v="Quiet" aria-pressed="' + R.quiet + '">' + (R.quiet?"Quiet on":"Quiet") + '</button><button data-a="newround">New round</button></div>'
   + drawer("shadow", "log", "Shadow log", R.shadow.length ? R.shadow.length + " would-have-said" : "",
      R.shadow.length ? '<ul class="log">' + R.shadow.slice(-5).reverse().map(s=>'<li>' + esc(s) + '</li>').join("") + '</ul>' : '<div class="small muted">Nothing yet.</div>', "quiet")
   + drawer("feel", "feel", "Log a feel", "",
      '<div class="grid2"><select id="fclub" aria-label="Club"><option>7-iron</option><option>Driver</option><option>3-wood</option><option>PW</option><option>Putter</option></select>'
    + '<select id="fres" aria-label="Result"><option>Good</option><option>Neutral</option><option>Miss</option></select></div>'
    + '<textarea id="ftext" rows="2" placeholder="e.g. hands soft through the ball" style="margin-top:8px"></textarea>'
    + '<button class="btn full" style="margin-top:8px" data-a="logfeel">Save feel</button>'
    + (S.feels.length ? '<ul class="log">' + S.feels.slice(-3).reverse().map(f=>'<li><b>' + esc(f.club) + '</b> · ' + esc(f.res) + ' · “' + esc(f.text) + '” <span class="muted">' + short(f.date) + '</span></li>').join("") + '</ul>' : ""), "quiet")
   + drawer("flow", "flow", "Flow holes", good.length ? good.length + " saved" : "",
      (good.length ? '<ul class="log">' + good.slice(-3).reverse().map(f=>'<li>⛳ ' + esc(f.course) + ' · holes ' + f.from + '–' + f.to + ' · ' + short(f.date) + '</li>').join("") + '</ul>' : '<div class="small muted">' + D.flow.min_good_in_a_row + ' Good in a row saves one.</div>')
    + '<button class="btn alt sm" style="margin-top:10px" data-a="replay" ' + (good.length&&last7>=7?"":"disabled") + '>' + (!good.length?"No replay yet":last7>=7?"Replay":"Replay used this week") + '</button>', "quiet");
}
function activeStreakGood(){ let n=0; for (const t of S.round.taps.filter(t=>!t.undone).reverse()){ if (t.tap==="Good") n++; else break; } return n; }

const METRIC = {double_plus_per_round:"double-bogeys-or-worse per round", penalty_strokes_per_round:"penalty strokes per round", double_chips_per_round:"double chips per round",
  index:"handicap index", index_lower_than_3_months_ago:"index lower than 3 months ago", three_putt_pct:"three-putt %", up_and_down_pct:"up-and-down %", index_falling:"index trending down", index_under_10_next_quarterly:"index under 10 at the next quarterly check"};
const OP = {"<":"under","<=":"at most",">=":"at least","==":""};
const crit = c => c.value===true ? METRIC[c.metric] : c.note ? (METRIC[c.metric]||c.metric) + ": " + c.note : (METRIC[c.metric]||c.metric) + ": " + OP[c.op] + " " + c.value + (c.min_attempts ? " (min " + c.min_attempts + " attempts)" : "");
const SHORT_M = {double_plus_per_round:"Doubles or worse / round", penalty_strokes_per_round:"Penalty strokes / round", double_chips_per_round:"Double chips", index:"Handicap index", index_lower_than_3_months_ago:"Index below 3 months ago"};
const SYM = {"<":"<","<=":"≤",">=":"≥","==":""};
const critVal = c => c.value===true ? "Trending ↓" : c.metric==="double_chips_per_round" ? "≤ 1 per 3 rds" : SYM[c.op] + " " + c.value;
const splitName = n => { const [r, f] = n.split(": "); return [r.replace(/ to /, " → "), f ? f[0].toUpperCase() + f.slice(1) : ""]; };
function planView(){
  const wk = D.calendar.onboarding_weeks, w = wk[S.planWeek] || wk[0], pc = D.courses[S.planCourse];
  const days = D.calendar.onboarding.filter(o => o.date>=w.start && o.date<=w.end);
  const tgt = D.phase_targets, tee = "White", eq = S.eqDone || {};
  const p1 = D.phases[0], [r1, f1] = splitName(p1.name), rest = D.phases.slice(1);
  const n = Math.min(10, S.ins.rounds.length);
  const eqDone = D.calendar.equipment_sessions.filter(e=>eq[e.id]).length;
  return '<div class="card fhero jhero"><div class="rowb"><span class="eyebrow">Handicap journey</span><span class="pill dark">2–3 yrs</span></div>'
   + '<div class="jrow"><div class="jn"><b>23.0</b><span>Today</span></div><div class="jline"><i></i></div><div class="jn goal"><b>9.9</b><span>Single digits</span></div></div>'
   + '<div class="jsegs">' + D.phases.map((p,i) => { const [r,f] = splitName(p.name); return '<div class="jseg ' + (i===0?"cur":"") + '"><i></i><b>Phase ' + p.id + '</b><span>' + esc(f) + '</span></div>'; }).join("") + '</div></div>'
   + '<div class="card p1"><div class="rowb"><h2>Phase ' + p1.id + ' · ' + esc(f1) + '</h2><span class="pill g">You\'re here</span></div>'
   + '<div class="p1prog"><div class="rowb"><span class="small muted">' + esc(r1) + ' · exit check</span><b class="num">' + n + '/10 rounds</b></div><div class="pbar"><i style="width:' + (n*10) + '%"></i></div></div>'
   + '<ul class="targets">' + p1.exit_all.map(c => '<li><span class="cb"></span><span class="t">' + esc(SHORT_M[c.metric] || crit(c)) + '</span><span class="tv">' + esc(critVal(c)) + '</span></li>').join("") + '</ul>'
   + more("plan-next", "Phases 2 & 3", rest.map(p => { const [r,f] = splitName(p.name); return '<div style="margin:6px 0 10px"><b class="small">Phase ' + p.id + ' · ' + esc(r) + ' · ' + esc(f) + '</b><ul class="small" style="margin:4px 0 0;padding-left:18px">' + p.exit_all.map(c=>'<li>' + esc(crit(c)) + '</li>').join("") + '</ul></div>'; }).join("")
      + '<div class="tiny muted">Targets: three-putt % ' + tgt.three_putt_pct.join(" → ") + ' · up-and-down % ' + tgt.up_and_down_pct.join(" → ") + ' · GIR % ' + tgt.gir_pct.join(" → ") + '</div>') + '</div>'
   + '<div class="sec">' + svgI("cal") + 'First 30 days</div>'
   + '<div class="seg full wk" role="group" aria-label="Week">' + wk.map((x,i) => '<button class="' + (S.planWeek===i?"on":"") + '" data-a="pweek" data-v="' + i + '">' + esc(x.label.replace("Week ","W")) + '</button>').join("") + '</div>'
   + '<div class="card wkcard"><div class="rowb"><b class="wk-t">' + esc(w.label) + '</b><span class="small muted">' + short(w.start) + ' – ' + short(w.end) + '</span></div>'
   + '<div class="focus"><span class="eyebrow">Focus</span>' + esc(w.focus[0].toUpperCase() + w.focus.slice(1)) + '</div>'
   + '<div class="daylist">' + days.map(o => '<button data-a="goday" data-v="' + o.date + '" class="' + (S.date===o.date?"on":"") + '"><span class="dd"><b>' + DOW[pd(o.date).getDay()] + '</b>' + pd(o.date).getDate() + '</span><span class="dx"><b>' + esc(sessionTitle(o)) + '</b><span>' + esc(o.text) + '</span></span><span class="du">' + esc(o.duration) + '</span></button>').join("") + '</div></div>'
   + drawer("eqt", "target", "Equipment test", eqDone + "/" + D.calendar.equipment_sessions.length + " done",
      '<ul class="checklist">' + D.calendar.equipment_sessions.map(e => '<li class="' + (eq[e.id]?"on":"") + '"><button class="cbrow" data-a="eq" data-v="' + esc(e.id) + '" aria-pressed="' + !!eq[e.id] + '"><span class="cb">' + (eq[e.id]?"✓":"") + '</span><span class="t"><b>' + esc(e.id) + '</b> · ' + short(e.date) + ' · ' + esc(e.name) + '</span></button></li>').join("") + '</ul>')
   + drawer("season", "cal", "Season calendar", D.calendar.milestones.length + " milestones",
      '<div class="tl">' + D.calendar.milestones.map(m => '<div class="it small"><b>' + short(m.date) + (pd(m.date).getFullYear()!==2027 ? " " + pd(m.date).getFullYear() : "") + '</b> · ' + esc(m.what) + '</div>').join("") + '</div>')
   + drawer("courses", "flag", "Home courses", esc(pc.short),
      '<div class="seg full" style="margin-bottom:10px"><button data-a="pcourse" data-v="beau_chene_magnolia" class="' + (S.planCourse.includes("magnolia")?"on":"") + '">Magnolia</button><button data-a="pcourse" data-v="beau_chene_oak" class="' + (S.planCourse.includes("oak")?"on":"") + '">Oak</button></div>'
    + '<div class="rowb"><b>' + esc(pc.name) + '</b><span class="pill">Par ' + pc.par + '</span></div>'
    + '<table style="margin-top:8px"><tr><th>Tee</th><th>Yards</th><th>Rating</th><th>Slope</th></tr>' + pc.tees.map(t => '<tr class="' + (t.name===tee?"me":"") + '"><td>' + esc(t.name) + (t.name===tee?" ★":"") + '</td><td>' + t.yards + '</td><td>' + t.rating + '</td><td>' + t.slope + '</td></tr>').join("") + '</table>'
    + more("holes-" + S.planCourse, "Hole by hole", '<table><tr><th>Hole</th><th>Par</th><th>Hcp</th><th>Yds</th></tr>' + pc.holes.map(h => '<tr><td>' + h.hole + '</td><td>' + h.par + '</td><td>' + h.hcp + '</td><td>' + h.yards.White + '</td></tr>').join("") + '</table>'));
}

function weekOf(date){ const d=pd(date); const off=(d.getDay()+6)%7; const mon=addD(date,-off); return [mon, addD(mon,6)]; }
const SB_KEYS = ["Streak","Month-one number","PBs","Next week's focus"];
const sbLines = a => a.map((t,i) => '<div class="sbline"><span class="ck">✓</span><div><span class="k">' + SB_KEYS[i] + '</span>' + esc(t) + '</div></div>').join("");
const cap = s => s[0].toUpperCase() + s.slice(1);
function boardView(){
  const date = S.date, [mon,sun] = weekOf(date);
  const inWk = Object.keys(S.checkins).filter(d => d>=mon && d<=sun && ciDone(S.checkins[d])).sort();
  const nextMon = addD(sun,1), nw = D.calendar.onboarding_weeks.find(w => nextMon>=w.start && nextMon<=w.end);
  const st = streak(date);
  const wkLogs = S.drillLogs.filter(l => l.date>=mon && l.date<=sun), wkReps = wkLogs.reduce((a,l)=>a+l.reps,0);
  const live = [st + " day" + (st===1?"":"s") + ".", "7-iron face-to-path spread: waiting on your Day 1 Mevo baseline.", "None yet. The streak is the win.", nw ? cap(nw.focus) + "." : "Face control."];
  const ex = ["7 days, your longest yet.", "7-iron face-to-path spread 4.8° → 3.9° (goal hit).", "7-iron smash 1.31.", cap(D.calendar.onboarding_weeks[1].focus) + "."];
  return '<div class="card fhero sb-hero"><div class="rowb"><span class="eyebrow">Week 1 · Sun Jan 17</span><span class="pill ex">Example data</span></div>'
   + '<div class="sb-big"><b>19<small>%</small></b><span>tighter 7-iron spread</span></div>'
   + '<div class="tiles dk"><div><b>7</b><span>day streak</span></div><div><b>3.9°</b><span>face-to-path</span></div><div><b>1.31</b><span>7i smash</span></div></div>'
   + '<div class="sb-wins">' + sbLines(ex) + '</div></div>'
   + '<div class="card wk-now"><div class="rowb"><h2>This week</h2><span class="pill line">' + short(mon) + ' – ' + short(sun) + '</span></div>'
   + '<div class="tiles"><div><b>' + st + '</b><span>streak</span></div><div><b>' + inWk.length + '<small>/7</small></b><span>check-ins</span></div><div><b>' + wkLogs.length + '</b><span>sessions</span></div><div><b>' + wkReps + '</b><span>reps</span></div></div>'
   + '<div class="sb-wins">' + sbLines(live) + '</div></div>'
   + '<button class="btn line sm" style="margin-top:6px" data-a="reset">Reset preview data</button>';
}

/* ---------- insights (Arccos-style: Top Opportunities · Strokes Gained (est.) · Miss Patterns · Smart Distances) ---------- */
const CI = window.CaddieInsights;
const IB = () => D.insights;
const MINUS = "\u2212";
const sgFmt = v => v == null ? "n/a" : (v >= 0 ? "+" : MINUS) + Math.abs(v).toFixed(2);
const CLUB_PICK = ["Dr","3W","5W","3H","4H","5H","4i","5i","6i","7i","8i","9i","PW","GW","SW","LW"];
const SHORTCOURSE = id => D.courses[id] ? D.courses[id].short : id;
function realTaps(){
  const out = [];
  S.ins.tapArchive.forEach(a => a.taps.forEach(t => out.push({rid:a.rid, course_id:a.course, hole:t.hole, tap:t.tap})));
  S.round.taps.filter(t => !t.undone).forEach(t => out.push({rid:"current", course_id:S.round.course || S.course, hole:t.hole, tap:t.tap}));
  return out;
}
function insData(){
  const x = S.ins, taps = realTaps(), hasReal = !!(x.rounds.length || x.shots.length || taps.length);
  const mode = (x.src === "example" || !hasReal) ? "example" : "mine";
  if (mode === "example") { const e = IB().example; return {mode, hasReal, rounds:e.rounds, taps:e.taps, shots:e.shots, realTaps:taps.length}; }
  return {mode, hasReal, rounds:x.rounds, taps, shots:x.shots, realTaps:taps.length};
}
const exPill = d => d.mode === "example" ? `<span class="pill ex">Example data</span>` : `<span class="pill g">Your data</span>`;
const seg = (act, cur, opts) => `<div class="seg" role="group">${opts.map(([v,l]) => `<button data-a="${act}" data-v="${v}" class="${String(cur)===String(v)?"on":""}">${l}</button>`).join("")}</div>`;
const drillMeta = id => { const d = drillById(id); return {name: d ? d.drill_name : (IB().drills[id]||{}).name || id, lv: d?.back_safety?.level || (IB().drills[id]||{}).back_strain || "low"}; };
const drillLink = id => { const m = drillMeta(id); return `<button class="dlink" data-a="insdrill" data-v="${esc(id)}"><span class="id">${esc(id)}</span><span class="nm">${esc(m.name)}</span><span class="go">Open ›</span></button>`; };

const clean = n => n.replace(/\s*\(.*?\)\s*$/, "");
function howTo(id){
  const d = drillById(id); if (!d) return "";
  let t = (stepsFor(d)[0] || "").replace(/\s+/g, " ").trim();
  const m = t.match(/^(.+?[.!?])(\s|$)/); if (m) t = m[1];
  t = t.replace(/\.$/, "");
  if (t.length > 92){ t = t.slice(0, 92); t = t.slice(0, t.lastIndexOf(" ")) + "…"; }
  return t;
}
function focusCue(k, st, o){
  const pct = v => Math.round(v * 100), s = o.tee_side ? ` Your tee misses lean ${o.tee_side === "left" ? "left (slice side)" : "right (hook side)"}.` : "";
  switch (k.id){
    case "three_putts": return [`Your Putting is costing you.`, `You're averaging ${k.stat.you.toFixed(1)} three-putts per round. Focus on lag speed from 25–40 feet.`];
    case "short_game": { const miss = st && st.gir_pct != null ? Math.round(st.gir_total_pr * (1 - st.gir_pct)) : null;
      return [`Your Short game is costing you.`, `You ${miss != null ? `missed ${miss} greens and ` : ""}scrambled ${k.stat.you}%. Focus on distance control from 20–40 yards.`]; }
    case "greens": return [`Your Approach play is costing you.`, `You hit ${k.stat.you}% of greens (about ${k.stat.bench}% is the target). Focus on a clean strike and taking enough club.`];
    case "fairways": return [`Your Driving accuracy is costing you.`, `You hit ${k.stat.you}% of fairways.${s} Focus on face control so the ball starts on your line.`];
    case "penalties": return [`Your Tee shots are costing you.`, `You're averaging ${k.stat.you.toFixed(1)} penalty strokes per round.${s} Focus on a start line you trust and take the big miss out of play.`];
    default: return [`Big numbers are costing you.`, `You're averaging ${k.stat.you.toFixed(1)} blow-ups per round. Focus on the safe miss and a simple plan off the tee.`];
  }
}
const TARGET_SVG = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/><path d="M12 1.5v4M12 18.5v4M1.5 12h4M18.5 12h4"/></svg>`;
const drillRows = (ids, compact) => `<ol class="plist">${ids.map((id, i) => { const m = drillMeta(id), h = compact ? "" : howTo(id);
  return `<li><button class="pl" data-a="insdrill" data-v="${esc(id)}"><span class="pn">${i+1}.</span><span class="pt"><b>${esc(clean(m.name))}</b>${h ? `<span class="ph">${esc(h)}</span>` : ""}</span><span class="go">›</span></button></li>`; }).join("")}</ol>`;

function insOpportunities(d, res){
  const o = res.opportunities, hc = o.label, st = res.strokes_gained.stats;
  const head = `<div class="rowb"><h2 class="ttl">${TARGET_SVG}Practice focus area</h2>${exPill(d)}</div>`;
  if (!o.n_rounds) return `<div class="card">${head}<div class="small muted" style="margin-top:8px">Log an 18Birdies round and Caddie names your biggest leak, with drills to fix it. Hole taps from the Cues tab sharpen the tee-miss side.</div></div>`;
  if (o.no_leaks) return `<div class="card">${head}<div class="box ok small" style="margin-top:10px"><b>No big leak vs a ${esc(hc)}.</b> Every category is within about a quarter-stroke of the benchmark. Keep stacking reps.</div></div>`;
  const k = o.top[0], [lead, rest] = focusCue(k, st, o);
  const k2 = o.top[1];
  const second = k2 ? (() => { const [l2] = focusCue(k2, st, o); return `<div class="opp2"><div class="rowb"><div><span class="rk">2</span><b>${esc(k2.title)}</b></div><span class="neg2">${MINUS}${k2.strokes.toFixed(1)}<small>/rd</small></span></div>
      <div class="small muted" style="margin:4px 0 2px 34px">${esc(l2)} ${k2.stat.you} vs ${k2.stat.bench} ${esc(k2.stat.unit)}.</div>${drillRows(k2.drills, true)}</div>`; })() : "";
  const more = o.leaks.filter(x => !o.top.includes(x) && x.strokes >= IB().constants.thresholds.min_leak_strokes);
  return `<div class="card">${head}
    <div class="pf-top"><div class="pf-l"><b>${esc(lead)}</b> ${esc(rest)}</div><div class="pf-div"></div>
      <div class="pf-r"><div class="big">${MINUS}${k.strokes.toFixed(1)}</div><div class="u">Strokes/round</div></div></div>
    <hr class="pf-hr">
    <div class="pf-h">Drills to fix it</div>${drillRows(k.drills, false)}
    ${second ? `<hr class="pf-hr">${second}` : ""}
    ${more.length ? `<div class="tiny muted" style="margin-top:8px">Also on the list: ${more.map(x => `${esc(IB().constants.leaks[x.id].short)} (${MINUS}${x.strokes.toFixed(1)})`).join(" · ")}</div>` : ""}
    <div class="tiny muted" style="margin-top:6px">Strokes/round is the estimated gap to a ${esc(hc)}.${o.blowups_from_taps ? " Blow-up rate comes from your hole taps." : ""}</div></div>`;
}

const sgColor = v => v >= 0 ? "#1f7a4c" : v > -1.5 ? "#d99b1e" : "#c94040";
function insSG(d, res){
  const s = res.strokes_gained, cats = s.categories, C = IB().constants, b = C.targets[String(S.ins.target)], v = C.values, st = s.stats, tr = s.trend;
  const short = {driving:"Driving", approach:"Approach", short_game:"Short", putting:"Putting"};
  const scale = Math.max(2, ...cats.map(c => Math.abs(c.sg || 0)));
  const goal = Math.round(72 + b.over_par);
  let trend = "";
  if (st){ trend = tr && tr.direction === "improving" ? `↑ Improving by ${tr.delta.toFixed(1)} strokes` : tr && tr.direction === "up" ? `↓ Up by ${tr.delta.toFixed(1)} strokes` : `${st.n}-round avg`; }
  const goalLine = st ? (st.score <= goal ? `You're scoring at your ${S.ins.target}-hcp goal pace (${goal} avg). Keep it rolling!` : `Working toward your ${S.ins.target}-hcp goal (${goal} avg). Keep pushing!`) : "";
  const hero = st ? `<div class="sg-hero"><div class="sg-hr"><div class="avg">${st.score.toFixed(1)}</div><div class="tr">${esc(trend)}<small>${s.n_rounds} round${s.n_rounds>1?"s":""}${s.n_rounds<3?" · directional":""}</small></div></div><div class="goal">${esc(goalLine)}</div></div>` : "";
  const tile = c => { const x = c.sg, mag = x == null ? 0 : Math.abs(x), h = x == null ? 0 : 7 + Math.min(1, mag / scale) * 30;
    return `<div class="sg-tile"><div class="lb">${short[c.id].toUpperCase()}</div><div class="zone">${x == null ? "" : `<i class="pb ${x >= 0 ? "up" : "dn"}" style="height:${h.toFixed(0)}px;background:${sgColor(x)}"></i>`}</div><div class="val" style="color:${x == null ? "inherit" : sgColor(x)}">${sgFmt(x)}</div></div>`; };
  let take = "";
  if (s.n_rounds){ const ok = cats.filter(c => c.sg != null), best = ok.reduce((a, c) => c.sg > a.sg ? c : a, ok[0]), worst = ok.reduce((a, c) => c.sg < a.sg ? c : a, ok[0]);
    take = `<div class="sg-take"><div><i class="dot" style="background:#1f7a4c"></i><b>${esc(best.name)}</b> is your strength</div><div><i class="dot" style="background:${sgColor(worst.sg)}"></i><b>${esc(worst.name)}</b> is your biggest opportunity</div></div>`; }
  return `<div class="card"><div class="rowb"><h2>Overall Strokes Gained <span class="muted" style="font-weight:600">(est.)</span></h2>${exPill(d)}</div>
    <div style="margin:8px 0 10px">${seg("instarget", S.ins.target, [[15,"15-HCP target"],[10,"10-HCP target"]])}</div>
    ${hero}
    ${s.n_rounds ? `<div class="sg-tiles">${cats.map(tile).join("")}</div>${take}` : `<div class="small muted">Log a round to see your four categories.</div>`}
    <div class="tiny muted" style="margin-top:10px">Strokes per round vs a ${esc(b.label)} · Estimate, not GPS (18Birdies round totals).</div>
    ${more("sg-how", "How this is estimated", `<div class="small">${esc(s.note)}</div>
      ${s.total != null ? `<div class="sgtot"><span>Total vs ${esc(b.label)} score</span><b class="${s.total>=0?"p":"n"}">${sgFmt(s.total)}</b></div><div class="tiny muted">Unattributed (lay-ups, recovery, rounding): ${sgFmt(s.other)}</div>` : ""}
      <table style="margin-top:10px"><tr><th>${esc(b.label)} benchmark</th><th>Value</th></tr>
        <tr><td>Fairways hit</td><td>${Math.round(b.fir_pct*100)}%</td></tr><tr><td>Greens in regulation</td><td>${Math.round(b.gir_pct*100)}%</td></tr>
        <tr><td>Up-and-down</td><td>${Math.round(b.up_and_down_pct*100)}%</td></tr><tr><td>Putts / round</td><td>${b.putts_per_round}</td></tr>
        <tr><td>3-putts / round</td><td>${b.three_putts_per_round}</td></tr><tr><td>Penalties / round</td><td>${b.penalties_per_round}</td></tr>
        <tr><td>Blow-ups / round</td><td>${b.blowups_per_round} <span class="muted">(assumed)</span></td></tr><tr><td>Avg score vs par</td><td>+${b.over_par}</td></tr></table>
      <table style="margin-top:8px"><tr><th>Strokes per unit</th><th>Value</th></tr>
        <tr><td>Fairway missed</td><td>${v.fir_miss_strokes}</td></tr><tr><td>Green missed</td><td>${v.gir_miss_strokes}</td></tr><tr><td>Up-and-down failed</td><td>${v.up_and_down_fail_strokes}</td></tr>
        <tr><td>Penalty stroke (${Math.round(v.tee_penalty_share*100)}% to driving)</td><td>${v.penalty_stroke}</td></tr><tr><td>Putts</td><td>1.0 each</td></tr></table>
      <div class="tiny muted" style="margin-top:6px">${C.benchmark_sources.map(esc).join("<br>")}<br>Strokes-per-unit values and the blow-up benchmark are Caddie planning assumptions. Hole taps feed Practice focus and Miss Patterns; the four tiles come from round totals.</div>`)}</div>`;
}

/* ---- 2D shot dispersion plot (x = offline, left = slice side; y = carry) ---- */
const DISP_COL = ["#1b6e44", "#2563eb"];
function dispClubs(avail){
  let sel = (S.ins.disp || []).filter(c => avail.includes(c));
  if (!sel.length){ const first = avail.includes("Dr") ? "Dr" : avail[0]; const sec = ["3W","7i"].find(c => avail.includes(c) && c !== first) || avail.find(c => c !== first); sel = sec ? [first, sec] : [first]; }
  return sel.slice(0, 2);
}
function ellPath(e, X, Y){
  const pts = [], ct = Math.cos(e.theta), st = Math.sin(e.theta);
  for (let i = 0; i < 48; i++){ const t = i / 48 * 2 * Math.PI, u = e.a * Math.cos(t), w = e.b * Math.sin(t);
    pts.push([e.cx + u * ct - w * st, e.cy + u * st + w * ct]); }
  return "M" + pts.map(p => `${X(p[0]).toFixed(1)} ${Y(p[1]).toFixed(1)}`).join("L") + "Z";
}
function insPlot(d, res){
  const disp = CI.dispersion(d.shots, IB().constants), avail = Object.keys(disp);
  if (!avail.length) return `<div class="plot-empty small muted">${d.mode === "mine" ? "No Mevo shots with left/right data yet. Add shots (with an offline side) to see your dispersion." : "No dispersion data."}</div>`;
  const sel = dispClubs(avail), W = 326, H = 258, L = 40, R = 8, T = 10, B = 42, pw = W - L - R, ph = H - T - B;
  const sm = Object.fromEntries(res.smart_distances.clubs.map(c => [c.club, c]));
  const pts = sel.map(c => d.shots.filter(s => s.club === c && s.carry && s.lateral_ss != null && !s.calibration));
  let xm = 25, y0 = 1e9, y1 = -1e9;
  sel.forEach((c, i) => { const e = disp[c].ellipse; pts[i].forEach(s => { xm = Math.max(xm, Math.abs(s.lateral_ss)); y0 = Math.min(y0, s.carry); y1 = Math.max(y1, s.carry); });
    if (e){ const ex = Math.hypot(e.a * Math.cos(e.theta), e.b * Math.sin(e.theta)), ey = Math.hypot(e.a * Math.sin(e.theta), e.b * Math.cos(e.theta));
      xm = Math.max(xm, Math.abs(e.cx) + ex); y0 = Math.min(y0, e.cy - ey); y1 = Math.max(y1, e.cy + ey); } });
  xm = Math.ceil((xm + 3) / 5) * 5; y0 = Math.floor((y0 - 4) / 10) * 10; y1 = Math.ceil((y1 + 4) / 10) * 10;
  const X = x => L + pw / 2 - x / xm * (pw / 2), Y = y => T + ph - (y - y0) / (y1 - y0) * ph;   // lateral_ss > 0 (LEFT) plots on the left
  const step = (y1 - y0) <= 60 ? 10 : (y1 - y0) <= 120 ? 20 : 50, ticks = []; for (let t = y0; t <= y1; t += step) ticks.push(t); if (ticks[ticks.length-1] !== y1) ticks.push(y1);
  const cx = L + pw / 2;
  const grid = ticks.map(t => `<line x1="${L}" x2="${W - R}" y1="${Y(t).toFixed(1)}" y2="${Y(t).toFixed(1)}" class="gl"/><text x="${L - 5}" y="${(Y(t) + 3.5).toFixed(1)}" text-anchor="end" class="tk">${t}</text>`).join("");
  const vgrid = [-.5, .5].map(f => `<line x1="${(cx + f * pw / 2).toFixed(1)}" x2="${(cx + f * pw / 2).toFixed(1)}" y1="${T}" y2="${T + ph}" class="gl"/>`).join("");
  const layers = sel.map((c, i) => { const col = DISP_COL[i], e = disp[c].ellipse;
    return `<g>${e ? `<path d="${ellPath(e, X, Y)}" fill="${col}" fill-opacity=".13" stroke="${col}" stroke-width="1.6" stroke-opacity=".9" class="ell" data-club="${esc(c)}" data-method="${e.method}"/>` : ""}
      ${pts[i].map(s => `<circle cx="${X(s.lateral_ss).toFixed(1)}" cy="${Y(s.carry).toFixed(1)}" r="3.3" fill="${col}" fill-opacity=".45" class="dot-pt"/>`).join("")}</g>`; }).join("");
  const legend = sel.map((c, i) => `<span class="lg"><i style="background:${DISP_COL[i]}"></i>${esc(c)} · ${sm[c] ? Math.round(sm[c].carry_raw) : "–"} yd</span>`).join("");
  const chips = avail.map(c => { const i = sel.indexOf(c); return `<button class="chip ${i >= 0 ? "on" : ""}" data-a="insdisp" data-v="${esc(c)}" ${i >= 0 ? `style="background:${DISP_COL[i]};border-color:${DISP_COL[i]}"` : ""}>${esc(c)}</button>`; }).join("");
  const meth = sel.map(c => disp[c].ellipse ? (disp[c].ellipse.method === "axis" ? `${c}: axis-aligned (under ${IB().constants.thresholds.ellipse_min_points_cov} shots)` : "") : `${c}: need 2+ shots`).filter(Boolean);
  return `<div class="chips" style="padding-bottom:6px">${chips}</div><div class="tiny muted" style="margin:-2px 2px 6px">Tap up to 2 clubs to compare.</div>
    <div class="plot"><svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Shot dispersion scatter: offline yards vs carry yards">
      <rect x="${L}" y="${T}" width="${pw}" height="${ph}" class="pbg"/>${grid}${vgrid}
      <line x1="${cx}" x2="${cx}" y1="${T}" y2="${T + ph}" class="tgt"/>
      ${layers}
      <text x="11" y="${T + ph / 2}" transform="rotate(-90 11 ${T + ph / 2})" text-anchor="middle" class="ax">Distance (yd)</text>
      <text x="${L}" y="${H - 16}" text-anchor="start" class="ax">← Left (slice side)</text><text x="${W - R}" y="${H - 16}" text-anchor="end" class="ax">Right (hook side) →</text>
      <text x="${cx}" y="${H - 3}" text-anchor="middle" class="ax2">${xm} yd offline each way · 1.5σ ellipse</text></svg></div>
    <div class="legend">${legend}</div>${meth.length ? `<div class="tiny muted" style="text-align:center">${esc(meth.join(" · "))}</div>` : ""}`;
}

function insMiss(d, res){
  const m = res.miss_patterns, sc = m.scopes[S.ins.scope] || m.scopes.all, mv = m.mevo;
  const max = Math.max(1, ...sc.rows.map(r => r.strokes));
  const scopeName = S.ins.scope === "all" ? "Magnolia + Oak" : SHORTCOURSE(S.ins.scope);
  const rows = sc.rows.map(r => `<div class="sgrow"><span class="n">${esc(r.dir==="left"?"Left":r.dir==="right"?"Right":r.dir==="short"?"Short":"Long")}${r.dir==="left"?'<small>slice side</small>':r.dir==="right"?'<small>hook side</small>':""}</span>
      <div class="track one"><b class="${sc.costliest===r.dir?"hi":"lo"}" style="width:${(r.strokes/max*100).toFixed(1)}%"></b></div><span class="v">${r.strokes.toFixed(1)}</span></div>`).join("");
  const worst = sc.costliest ? sc.rows.find(r => r.dir === sc.costliest) : null;
  const head = worst ? `<div class="box feel"><b>Costliest miss on ${esc(scopeName)}: ${esc(worst.label)}</b>
      <div class="small">About ${worst.strokes.toFixed(1)} strokes a round. ${m.range_vs_course_agree === true ? "Your Mevo range misses lean the same way." : m.range_vs_course_agree === false ? "Your Mevo range misses lean the other way, so check the course ball flight vs the range." : ""}</div></div>`
    : `<div class="box small">No miss data for ${esc(scopeName)} yet. Tap Left/Right/Short/Blow-up on the Cues tab, or add miss directions when you log a round.</div>`;
  const t = sc.taps, tapLine = sc.tap_total ? `<div class="chips-static">${["Good","Left","Right","Short","Blow-up"].map(k => `<span class="pill ${k==="Good"?"g":k==="Blow-up"?"r":""}">${k} ${t[k]}</span>`).join("")}</div>
      <div class="tiny muted">${sc.tap_total} hole tap${sc.tap_total>1?"s":""} across ${sc.tapped_rounds} round${sc.tapped_rounds>1?"s":""}${d.mode==="mine"?" · live from your Cues tab":""}.</div>` : `<div class="tiny muted">No hole taps here yet.</div>`;
  const ev = `<div class="tiny muted" style="margin-top:6px">Tee evidence: ${sc.rows[0].tee_count} left / ${sc.rows[1].tee_count} right (taps + 18Birdies fairway misses). Greens missed: ${sc.rows.map(r=>`${r.green_count} ${r.dir}`).join(", ")}.</div>`;
  const mevoTbl = mv.clubs.length ? `<table><tr><th>Club</th><th>Shots</th><th>Left</th><th>Right</th><th>Lean</th></tr>${mv.clubs.map(c => `<tr><td>${esc(c.club)}</td><td>${c.n}</td><td>${Math.round(c.left_pct*100)}%</td><td>${Math.round(c.right_pct*100)}%</td><td>${c.bias==="left"?"Left":c.bias==="right"?"Right":"Even"}</td></tr>`).join("")}</table>
      <div class="tiny muted">Left = slice side, right = hook side. A club leans when 20+ points more shots miss one way than the other (beyond ${IB().constants.thresholds.dead_zone_yd} yd).</div>` : "";
  return `<div class="card"><div class="rowb"><h2>Accuracy &amp; Miss Patterns</h2>${exPill(d)}</div>
    ${insPlot(d, res)}
    <hr class="pf-hr">
    ${seg("insscope", S.ins.scope, [["all","Both"],["beau_chene_magnolia","Magnolia"],["beau_chene_oak","Oak"]])}
    <div style="height:10px"></div>${head}
    <h3 style="margin-top:12px">Strokes these misses cost per round</h3>${rows}
    <h3>Hole taps</h3>${tapLine}
    ${more("miss-ev", mv.clubs.length ? "Range tendency (Mevo) &amp; evidence" : "Evidence behind these numbers", `${mevoTbl}${ev}`)}</div>`;
}

function insDist(d, res){
  const dd = res.smart_distances, C = IB().constants, pct = C.smart_distance.on_course_buffer_pct, pm = String(pct).replace("-", MINUS);
  const mx = Math.max(1, ...dd.clubs.map(c => c.carry));
  const lr = (a, b) => `${a == null ? "–" : Math.round(a)} L / ${b == null ? "–" : Math.round(b)} R`;
  const card = c => { const open = S.ins.openClub === c.club;
    return `<div class="club ${open ? "open" : ""}"><button class="club-h" data-a="insclub" data-v="${esc(c.club)}" aria-expanded="${open}"><span class="cn">${esc(c.club)}</span><span class="cy"><b>${Math.round(c.carry)}</b> YD <span class="chev">›</span></span></button>
      <div class="cbar"><i style="width:${(c.carry / mx * 100).toFixed(1)}%"></i></div>
      ${open ? `<div class="club-d"><div><span>Carry</span><b>${Math.round(c.carry)} yd</b></div><div><span>Total</span><b>${c.total == null ? "–" : Math.round(c.total) + " yd"}</b></div>
        <div><span>Offline (avg miss)</span><b>${lr(c.left_yd, c.right_yd)}</b></div><div><span>Shots</span><b>${c.n}${c.low_sample ? ` <em>· median, under ${C.smart_distance.min_n_for_trim} shots</em>` : ` <em>· ${c.n_used} used</em>`}</b></div></div>` : ""}</div>`; };
  const body = dd.clubs.length ? dd.clubs.map(card).join("") + `<div class="tiny muted" style="margin-top:4px">Tap a club for carry, total, dispersion and shots.</div>` + more("dist-how", "How Smart Distance works", `<div class="small muted">Smart Distance: sort by carry, drop the lowest and highest ${C.smart_distance.trim_pct}% (needs ${C.smart_distance.min_n_for_trim}+ shots), average the rest; under ${C.smart_distance.min_n_for_trim} shots uses the median. Offline is your average miss in yards (Left = slice side). Bars scale to your longest club.</div>`)
    : `<div class="small muted">No Mevo shots yet. Add a few (club, carry, optional total and offline) and your Smart Distances appear here.</div>`;
  return `<div class="card"><div class="rowb"><h2>Your Smart Distances</h2>${exPill(d)}</div>
    <div style="margin-top:8px">${seg("insbuf", S.ins.buffer ? "on" : "off", [["off","As measured"],["on",`On-course ${pm}%`]])}</div>
    <div class="small muted" style="margin:8px 0 10px">${S.ins.buffer ? `Trimmed ${pm}% for real lies vs the mat. Play these on course.` : "Straight from your Mevo shots."}</div>${body}</div>`;
}

function insightsView(){
  if (!D.insights || !CI) return `<div class="card"><b>Insights data is updating.</b><div class="small muted">Close and reopen Caddie to load the new files.</div></div>`;
  const d = insData(), C = IB().constants, x = S.ins, buf = x.buffer ? C.smart_distance.on_course_buffer_pct : 0;
  const res = CI.computeAll(d.rounds, d.taps, d.shots, x.target, buf, C);
  const counts = d.mode === "example" ? `${d.rounds.length} rounds · ${d.shots.length} Mevo shots · ${new Set(d.taps.map(t=>t.rid)).size} tapped rounds`
    : `${d.rounds.length} round${d.rounds.length===1?"":"s"} · ${d.shots.length} Mevo shot${d.shots.length===1?"":"s"} · ${d.taps.length} hole tap${d.taps.length===1?"":"s"}`;
  const mine = d.hasReal ? `<div class="card"><h2>Your logged data</h2>
      ${x.rounds.length ? x.rounds.slice().reverse().map(r => `<div class="logrow"><div><b>${esc(r.date ? short(r.date) : "Round")} · ${esc(SHORTCOURSE(r.course_id))}</b><div class="tiny muted">Score ${r.score} · FIR ${r.fir_hit}/${r.fir_total} · GIR ${r.gir_hit}/${r.gir_total} · ${r.putts} putts</div></div><button class="btn line sm" data-a="insdelround" data-v="${esc(r.id)}" aria-label="Delete round">Delete</button></div>`).join("") : `<div class="small muted">No rounds logged yet.</div>`}
      ${x.shots.length ? `<div class="logrow"><div><b>${x.shots.length} Mevo shots</b><div class="tiny muted">${Object.entries(x.shots.reduce((a,s)=>(a[s.club]=(a[s.club]||0)+1,a),{})).map(([c,n])=>`${esc(c)} ×${n}`).join(" · ")}</div></div><button class="btn line sm" data-a="insclearshots">Clear</button></div>`:""}
      <div class="tiny muted" style="margin-top:8px">Saved on this phone only. Hole taps come from the Cues tab.</div></div>` : "";
  return `
  <div class="card ins-top"><div class="rowb"><h2>Your game</h2>${exPill(d)}</div>
    ${d.hasReal ? `<div class="seg full srcseg" style="margin-top:12px">${seg("inssrc", d.mode, [["example","Example Preview"],["mine","My Logged Data"]]).replace(/^<div class="seg" role="group">|<\/div>$/g, "")}</div>` : ""}
    <div class="tiny muted" style="margin-top:10px">${d.mode==="example" ? `<b class="exnote">Example Data, not your numbers.</b> ` : ""}${esc(counts)}</div>
    <div class="grid2" style="margin-top:12px"><button class="btn sm" data-a="insopen" data-v="log:round">＋ Log Round</button><button class="btn alt sm" data-a="insopen" data-v="log:mevo">＋ Mevo Shots</button></div></div>
  ${insOpportunities(d, res)}${insSG(d, res)}${insMiss(d, res)}${insDist(d, res)}${mine}`;
}

/* ---- log forms (full-screen sheets) ---- */
const fld = (id, label, ph, extra="") => `<label class="f"><span>${label}</span><input id="${id}" type="number" inputmode="numeric" min="0" placeholder="${ph||""}" ${extra}></label>`;
function roundSheet(){
  return `<div class="bar"><button data-a="close">‹ Back</button><b>Log 18Birdies round</b></div><div class="body">
   <div class="card"><div class="small muted" style="margin-bottom:8px">Totals from the 18Birdies round summary. Takes about a minute. Saved on this phone only.</div>
    <div class="grid2"><label class="f"><span>Course</span><select id="r-course"><option value="beau_chene_magnolia" ${S.course.includes("magnolia")?"selected":""}>Magnolia</option><option value="beau_chene_oak" ${S.course.includes("oak")?"selected":""}>Oak</option></select></label>
      <label class="f"><span>Date</span><input id="r-date" type="date" value="${fd(new Date())}"></label></div>
    <div class="grid2">${fld("r-score","Score","e.g. 96")}${fld("r-putts","Putts","e.g. 36")}</div>
    <div class="grid2">${fld("r-fir","Fairways hit","e.g. 5")}${fld("r-firt","Fairways in play","14")}</div>
    <div class="grid2">${fld("r-gir","Greens in regulation","e.g. 3")}${fld("r-girt","Greens","18")}</div>
    <div class="grid2">${fld("r-ud","Up-and-downs made","e.g. 3")}${fld("r-udt","Up-and-down tries","e.g. 15")}</div>
    <div class="grid2">${fld("r-3p","Three-putts","e.g. 3")}${fld("r-pen","Penalty strokes","e.g. 3")}</div>
    ${fld("r-blow","Blow-up holes (double bogey or worse), optional","e.g. 3")}
    <details style="margin-top:12px"><summary class="small" style="font-weight:700;color:var(--forest)">Optional: miss directions (sharpens Miss Patterns)</summary>
      <div class="small muted" style="margin:6px 0">Left = slice side, Right = hook side. Directions must add up to no more than the fairways or greens you missed.</div>
      <div class="grid2">${fld("r-fl","Fairways missed LEFT")}${fld("r-fr","Fairways missed RIGHT")}</div>
      <div class="grid2">${fld("r-gl","Greens missed LEFT")}${fld("r-gr","Greens missed RIGHT")}</div>
      <div class="grid2">${fld("r-gs","Greens missed SHORT")}${fld("r-gg","Greens missed LONG")}</div></details>
    <div id="fe" class="err" role="alert"></div>
    <button class="btn full" style="margin-top:12px" data-a="inssaveround">Save round</button></div></div>`;
}
function mevoSheet(){
  const per = S.ins.shots.reduce((a,s)=>(a[s.club]=(a[s.club]||0)+1,a),{});
  return `<div class="bar"><button data-a="close">‹ Back</button><b>Add Mevo shots</b></div><div class="body">
   <div class="card"><h2>One shot</h2><div class="small muted" style="margin-bottom:8px">From your Mevo / FS Golf session. Offline is how far left or right of target (Left = slice side).</div>
    <div class="grid2"><label class="f"><span>Club</span><select id="m-club">${CLUB_PICK.map(c=>`<option ${c===(S.ins.lastClub||"7i")?"selected":""}>${c}</option>`).join("")}</select></label>${fld("m-carry","Carry (yd)","e.g. 140")}</div>
    <div class="grid2">${fld("m-total","Total (yd), optional","e.g. 146")}${fld("m-off","Offline (yd)","e.g. 8")}</div>
    <label class="f"><span>Which side?</span><select id="m-side"><option value="">Unknown (skip dispersion)</option><option value="L">Left (slice side)</option><option value="R">Right (hook side)</option><option value="0">Straight</option></select></label>
    <button class="btn full" style="margin-top:10px" data-a="inssaveshot">Add shot</button></div>
   <div class="card"><h2>Paste several</h2><div class="small muted">One shot per line: club, carry, total (optional), then L or R plus yards. Examples: <b>7i 141 148 L6</b> · <b>Dr 214 231 R12</b> · <b>PW 104</b></div>
    <textarea id="m-paste" rows="5" placeholder="7i 141 148 L6&#10;7i 138 144 R3&#10;PW 104" style="margin-top:8px"></textarea>
    <button class="btn alt full" style="margin-top:8px" data-a="inspaste">Add pasted shots</button></div>
   <div id="fe" class="err" role="alert"></div>
   <div class="card"><h2>${S.ins.shots.length} shot${S.ins.shots.length===1?"":"s"} saved</h2><div class="small muted">${Object.keys(per).length ? Object.entries(per).map(([c,n])=>`${esc(c)} ×${n}`).join(" · ") : "None yet."}</div>
     <div style="display:flex;gap:8px;margin-top:10px"><button class="btn line sm" data-a="insundoshot" ${S.ins.shots.length?"":"disabled"}>Undo last</button><button class="btn line sm" data-a="insclearshots" ${S.ins.shots.length?"":"disabled"}>Clear all</button></div></div></div>`;
}
function parseShotLine(line){
  const t = line.trim().replace(/[,;]+/g, " ").split(/\s+/).filter(Boolean); if (t.length < 2) return {err:`"${line.trim()}" needs a club and a carry`};
  const club = CI.normClub(t[0]); if (!club) return {err:`unknown club "${t[0]}"`};
  const nums = []; let side = null, off = null, m;
  for (let i = 1; i < t.length; i++){ const x = t[i];
    if ((m = x.match(/^([LRlr])(\d+(?:\.\d+)?)$/))){ side = m[1].toUpperCase(); off = +m[2]; }
    else if (/^[LRlr]$/.test(x) && t[i+1] && /^\d+(\.\d+)?$/.test(t[i+1])){ side = x.toUpperCase(); off = +t[++i]; }
    else if (/^\d+(\.\d+)?$/.test(x)) nums.push(+x);
    else return {err:`couldn't read "${x}" in "${line.trim()}"`}; }
  if (!nums.length) return {err:`no carry in "${line.trim()}"`};
  const carry = nums[0], total = nums[1] || null;
  if (carry < 20 || carry > 380 || (total && (total < carry - 5 || total > 450))) return {err:`carry/total looks off in "${line.trim()}"`};
  return {shot:{club, carry, total, lateral_ss: side ? (side === "L" ? off : -off) : null}};
}
const intOf = id => { const v = $("#"+id)?.value; return v === "" || v == null ? null : Math.round(+v); };
function insFail(msg){ const e = $("#fe"); if (e) e.textContent = msg; toast(msg.length > 60 ? "Check the highlighted note" : msg); return false; }
function insAction(a, v, el){
  const x = S.ins;
  switch (a){
    case "inssrc": x.src = v; return true;
    case "instarget": x.target = +v; return true;
    case "insbuf": x.buffer = v === "on"; return true;
    case "insscope": x.scope = v; return true;
    case "insclub": x.openClub = x.openClub === v ? null : v; return true;
    case "insdisp": { const dd = insData(), cur = dispClubs(Object.keys(CI.dispersion(dd.shots, IB().constants))).slice(); const i = cur.indexOf(v);
      if (i >= 0){ if (cur.length > 1) cur.splice(i, 1); } else { cur.push(v); if (cur.length > 2) cur.shift(); }
      x.disp = cur; return true; }
    case "insdrill": S.tab = "drills"; S.drillF = "all"; S.drillQ = ""; S.sheet = v; S.sheetReps = undefined; history.replaceState(null, "", "#/drills"); window.scrollTo(0, 0); return true;
    case "insopen": S.sheet = v; setTimeout(() => { $("#sheet").scrollTop = 0; }, 0); return true;
    case "insdelround": if (!confirm("Delete this logged round?")) return false; x.rounds = x.rounds.filter(r => r.id !== v); return true;
    case "insclearshots": if (!confirm("Clear all logged Mevo shots on this phone?")) return false; x.shots = []; return true;
    case "insundoshot": x.shots.pop(); return true;
    case "inssaveshot": {
      const club = $("#m-club").value, carry = intOf("m-carry"), total = intOf("m-total"), offv = intOf("m-off"), side = $("#m-side").value;
      if (!carry || carry < 20 || carry > 380) return insFail("Enter a carry between 20 and 380 yd");
      if (total && total < carry - 5) return insFail("Total can't be shorter than carry");
      if ((side === "L" || side === "R") && offv == null) return insFail("Add the offline yards, or set Side to Unknown");
      x.lastClub = club; x.shots.push({club, carry, total: total || null, lateral_ss: side === "L" ? offv : side === "R" ? -offv : side === "0" ? 0 : null, ts: Date.now()});
      toast(`Added ${club} · ${carry} yd`); return true; }
    case "inspaste": {
      const lines = ($("#m-paste").value || "").split(/\n+/).filter(l => l.trim()); if (!lines.length) return insFail("Paste at least one shot");
      const ok = []; for (const l of lines){ const p = parseShotLine(l); if (p.err) return insFail(p.err); ok.push(p.shot); }
      ok.forEach(s => x.shots.push(Object.assign(s, {ts: Date.now()}))); toast(`Added ${ok.length} shot${ok.length>1?"s":""}`); return true; }
    case "inssaveround": {
      const g = intOf, r = {id:"R" + Date.now(), date:$("#r-date").value || fd(new Date()), course_id:$("#r-course").value, holes:18, par:72, score:g("r-score"), putts:g("r-putts"),
        fir_hit:g("r-fir"), fir_total:g("r-firt") ?? 14, gir_hit:g("r-gir"), gir_total:g("r-girt") ?? 18, up_and_down_hit:g("r-ud"), up_and_down_total:g("r-udt"),
        three_putts:g("r-3p"), penalties:g("r-pen"), blowups:g("r-blow"),
        fir_miss:{left:g("r-fl"), right:g("r-fr")}, gir_miss:{left:g("r-gl"), right:g("r-gr"), short:g("r-gs"), long:g("r-gg")}};
      const need = [["score","score"],["putts","putts"],["fir_hit","fairways hit"],["gir_hit","greens hit"],["up_and_down_hit","up-and-downs made"],["up_and_down_total","up-and-down tries"],["three_putts","three-putts"],["penalties","penalty strokes"]].filter(([k]) => r[k] == null);
      if (need.length) return insFail("Fill in: " + need.map(n => n[1]).join(", "));
      const bad = CI.validateRound(r); if (bad.length) return insFail(bad[0]);
      x.rounds.push(r); x.src = null; S.sheet = null; S.tab = "insights"; history.replaceState(null, "", "#/insights"); toast("Round saved. Insights updated."); return true; }
  }
  return false;
}

/* ---------- render ---------- */
const demo = {cur:null};
function render(keepScroll){
  topBar(); tabBar();
  const v = {brief:briefView, drills:drillsView, cues:cuesView, insights:insightsView, plan:planView, board:boardView}[S.tab]();
  const y = window.scrollY; $("#view").innerHTML = v; if (keepScroll) window.scrollTo(0,y);
  if (flashTap){ const b = document.querySelector(`.bigtaps [data-v="${flashTap}"]`); if (b){ b.classList.add("flash"); } flashTap = null; }
  const q = $("#dq"); if (q && S.focusQ){ q.focus(); q.setSelectionRange(q.value.length,q.value.length); }
  const sh = $("#sheet");
  sh.className = "sheet" + (S.sheet && !String(S.sheet).startsWith("log:") ? " has-cta" : "");
  if (demo.cur){ demo.cur.stop(); demo.cur = null; }
  if (S.sheet){ sh.hidden=false; const top = sh.scrollTop; sh.innerHTML = S.sheet==="log:round" ? roundSheet() : S.sheet==="log:mevo" ? mevoSheet() : drillSheet(S.sheet); if (keepScroll) sh.scrollTop = top; document.body.style.overflow="hidden";
    const dm = $("#demo"); if (dm && CD) demo.cur = CD.attach(dm); }
  else { sh.hidden=true; sh.innerHTML=""; document.body.style.overflow=""; }
}
function setTab(t){ S.tab=t; S.sheet=null; save(); render(); window.scrollTo(0,0); history.replaceState(null,"","#/"+t); }

/* ---------- actions ---------- */
function holeTap(tap){
  const R = S.round;
  if (!R.course){ R.course = S.course; }
  if (tap==="Quiet"){ R.quiet = !R.quiet; toast(R.quiet?"Quiet on: no more cues this round":"Quiet off"); return; }
  if (tap==="Undo"){ const t=[...R.taps].reverse().find(t=>!t.undone); if(!t) return toast("Nothing to undo"); t.undone=true; R.hole=t.hole; toast(`Undid hole ${t.hole}`); return; }
  const hole = R.hole; if (hole>18) return toast("Round complete. Start a new round.");
  R.taps.push({hole, tap, date:S.date}); R.hole = hole+1;
  const act = R.taps.filter(t=>!t.undone), a = act[act.length-1], b = act[act.length-2], cfg=D.cues;
  if (b && a.tap===b.tap && ["Left","Right","Short"].includes(a.tap) && !R.quiet && R.cues<cfg.max_per_round && hole-R.lastCueHole>cfg.silent_holes_after_cue){
    R.shadow.push(`Hole ${hole}: two ${a.tap}${a.tap==="Left"?" (slice side)":a.tap==="Right"?" (hook side)":""} in a row. Would consider a cue if it's your known side and a matching feel exists. Silent in shadow mode.`);
    R.cues++; R.lastCueHole = hole;
  } else if (a.tap==="Blow-up"){
    R.shadow.push(`Hole ${hole}: Blow-up. After your first tap on the next hole I'd say one human line, no swing thought. Swing cues off for ${cfg.swing_cue_off_holes_after_blowup} holes. Silent in shadow mode.`);
  }
  // flow stretch
  let run=[]; const runs=[]; for (const t of act){ if(t.tap==="Good") run.push(t.hole); else { if(run.length>=D.flow.min_good_in_a_row) runs.push([run[0],run[run.length-1]]); run=[]; } }
  if (run.length>=D.flow.min_good_in_a_row) runs.push([run[0],run[run.length-1]]);
  const r = runs[runs.length-1];
  if (r){ const c=D.courses[R.course].short; if(!R.rid) R.rid=Date.now();
    const e = S.flow.find(f=>f.rid===R.rid && f.from===r[0]); if (e) e.to=r[1]; else { S.flow.push({rid:R.rid,course:c,from:r[0],to:r[1],date:S.date}); toast(`Flow stretch saved: holes ${r[0]}–${r[1]}`); } }
}
document.addEventListener("click", e => {
  const el = e.target.closest("[data-a]"); if (!el || el.disabled) return;
  const a = el.dataset.a, v = el.dataset.v;
  if (a.startsWith("ins")){ if (insAction(a, v, el) === false) return; save(); render(a!=="insdrill" && a!=="insopen"); return; }
  switch(a){
    case "tab": return setTab(v);
    case "day": S.date = addD(S.date, +v); if(S.date<FIRST()) S.date=FIRST(); if(S.date>LAST()) S.date=LAST(); break;
    case "goday": S.date=v; S.tab="brief"; window.scrollTo(0,0); break;
    case "course": S.course=v; if (!S.round.taps.some(t=>!t.undone)) S.round.course=v; break;
    case "eq": S.eqDone = S.eqDone || {}; S.eqDone[v] = !S.eqDone[v]; break;
    case "tapci": { const c = S.checkins[S.date] || {energy:null,motivation:null}; c[el.dataset.k]=v; c.ts=Date.now(); S.checkins[S.date]=c; break; }
    case "clearci": delete S.checkins[S.date]; break;
    case "demo": if (demo.cur){ if (v==="play") demo.cur.toggle(); else if (v==="replay") demo.cur.replay(); else demo.cur.step(+v.slice(4)); } return;
    case "drill": S.sheet=v; S.sheetReps=undefined; break;
    case "close": S.sheet=null; break;
    case "drillf": S.drillF=v; S.focusQ=false; break;
    case "reps": { S.sheetReps=Math.max(1,(S.sheetReps ?? defReps(S.sheet))+ +v); save(); const n=$("#sheet .stepper span"), r=$("#repn"); if (n) n.textContent=S.sheetReps; if (r) r.textContent=S.sheetReps; return; }
    case "logdrill": { const reps=S.sheetReps ?? defReps(v); S.drillLogs.push({id:v,reps,date:S.date,note:($("#dnote")?.value||"").trim(),ts:Date.now()}); toast(`Logged ${reps} ${repUnit(v)} · ${v}`); break; }
    case "hole": holeTap(v); if (!["Undo","Quiet"].includes(v)) flashTap = v; break;
    case "newround": { const old = S.round.taps.filter(t=>!t.undone); if (old.length) S.ins.tapArchive.push({rid:"T"+(S.round.rid||Date.now()), course:S.round.course||S.course, taps:old.map(t=>({hole:t.hole,tap:t.tap}))}); }
      S.round={course:S.course,hole:1,taps:[],shadow:[],quiet:false,lastCueHole:-9,cues:0}; S.rounds++; toast("New round started"); break;
    case "logfeel": { const t=($("#ftext").value||"").trim(); if(!t) return toast("Type the feel first"); S.feels.push({club:$("#fclub").value,res:$("#fres").value,text:t,date:S.date}); toast("Feel saved"); break; }
    case "replay": S.replays.push(S.date); toast("Replay played (preview). Next one in 7 days."); break;
    case "pweek": S.planWeek=+v; break;
    case "pcourse": S.planCourse=v; break;
    case "reset": if(confirm("Clear all Caddie preview data on this phone? (Rounds and Mevo shots you logged in Insights are kept; delete those inside Insights.)")){ const d=S.date, keep=S.ins; S=defState(); S.ins=keep; S.date=d; S.course="beau_chene_magnolia"; } else return; break;
    default: return;
  }
  save(); render(["tapci","reps","hole","logfeel","logdrill","drillf","clearci","course","eq","day","pweek","pcourse","replay"].includes(a));
});
document.addEventListener("input", e => {
  const el = e.target;
  if (el.id==="dq"){ S.drillQ=el.value; S.focusQ=true; save(); render(true); }
});

document.addEventListener("change", e => {
  const el = e.target;
  if (el.dataset?.a==="dayslider"){ S.date = addD(FIRST(), +el.value - 1); if(S.date>LAST()) S.date=LAST(); save(); render(true); }
});
document.addEventListener("toggle", e => { const d = e.target; if (d && d.dataset && d.dataset.open){ S.open = S.open || {}; S.open[d.dataset.open] = d.open; save(); } }, true);
window.addEventListener("scroll", () => { const t = $("#top"); if (t) t.classList.toggle("scrolled", window.scrollY > 4); }, {passive:true});

/* ---------- boot ---------- */
async function boot(){
  S = load();
  try { D = await (await fetch("./data/caddie_data.json?v=8")).json(); }
  catch(e){ $("#view").innerHTML = `<div class="card"><b>Couldn't load Caddie data.</b><div class="small muted">Check your connection and reopen.</div></div>`; return; }
  if (!S.date || S.date < D.day_one) S.date = D.day_one;
  const h = (location.hash||"").replace("#/",""); if (TABS.some(t=>t[0]===h)) S.tab=h;
  S.sheet = null; S.focusQ = false;
  render();
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(()=>{});
}
boot();
})();
