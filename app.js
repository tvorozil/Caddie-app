/* Caddie v7 — Luxury Clubhouse Editorial iOS PWA (Masters Pine + Championship Brass + Warm Ivory). */
(() => {
"use strict";
const KEY = "caddie.v1";
const DOW = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"], MON = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const TABS = [
  ["home","Home",'<path d="M3.5 11.2 12 4l8.5 7.2"/><path d="M5.5 9.8V19.5h13V9.8"/><path d="M10 19.5v-5h4v5"/>'],
  ["train","Train",'<rect x="3.5" y="9" width="3" height="6" rx="1"/><rect x="17.5" y="9" width="3" height="6" rx="1"/><path d="M6.5 12h11M7.5 7v10M16.5 7v10"/>'],
  ["cues","Round",'<path d="M6 20.5V4"/><path d="M6 4.5h11.5l-2.8 4 2.8 4H6"/>'],
  ["insights","Stats",'<path d="M4 19.5h16"/><path d="M7 15.5V11M12 15.5V7.5M17 15.5V10"/>'],
  ["lab","Lab",'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1.2"/>']
];
const OLD_TAB = {brief:"home", drills:"train", plan:"lab", board:"lab"};
const RANK = {green:0, yellow:1, red:2};
let D = null, S = null, flashTap = null;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

/* ---------- State ---------- */
const defV5 = () => ({spw:3, min:60, pct:0.7, start:null, view:null, tv:"plan", labv:"lab", steps:{}, attempts:{}, src:{}, preview:{}, chalScore:{}, hideStart:false, filmF:"all"});
const defIns = () => ({src:null, target:15, buffer:false, scope:"all", rounds:[], shots:[], tapArchive:[], lastClub:"7i", disp:["Dr","3W"], openClub:null});
function defState(){
  return {v5:defV5(), ins:defIns(), date:null, tab:"home", course:"beau_chene_magnolia", sleep:{}, checkins:{}, drillLogs:[], feels:[],
    round:{course:null, hole:1, taps:[], shadow:[], quiet:false, lastCueHole:-9, cues:0}, rounds:0, flow:[], replays:[], protoDay:0,
    drillQ:"", drillF:"feat", planWeek:0, planCourse:"beau_chene_magnolia", openDay:null, open:{}, eqDone:{}};
}
function load(){
  try {
    const s = Object.assign(defState(), JSON.parse(localStorage.getItem(KEY) || "{}"));
    s.ins = Object.assign(defIns(), s.ins || {});
    s.v5 = Object.assign(defV5(), s.v5 || {});
    if (OLD_TAB[s.tab]) s.tab = OLD_TAB[s.tab];
    return s;
  } catch(e){ return defState(); }
}
function save(){ try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} }
function toast(m){ const t = $("#toast"); t.textContent = m; t.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 2200); }

/* ---------- Dates ---------- */
const pd = s => { const [y,m,d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const fd = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const addD = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return fd(d); };
const diffD = (a, b) => Math.round((pd(a) - pd(b)) / 864e5);
const short = s => { const d = pd(s); return `${DOW[d.getDay()]} ${MON[d.getMonth()]} ${d.getDate()}`; };
const dayNum = s => diffD(s, D.day_one) + 1;
const calDay = s => D.calendar.onboarding.find(o => o.date === s);
const FIRST = () => D.day_one, LAST = () => D.calendar.onboarding[D.calendar.onboarding.length - 1].date;
const course = () => D.courses[S.course];
function greeting(){
  const h = new Date().getHours();
  return h < 12 ? "Good morning, Thad" : h < 17 ? "Good afternoon, Thad" : "Good evening, Thad";
}

/* ---------- Check-in (Energy + Motivation only; no Back check-in, no sleep visuals) ---------- */
const CI_KEYS = ["energy","motivation"];
function verdict(date){
  const ci = S.checkins[date] || {}, n = CI_KEYS.filter(k => ci[k]).length;
  if (!n) return {tone:"n", title:"Quick check-in", body:""};
  if (n < 2) return {tone:"n", title:"1 of 2 tapped", body:""};
  const worst = CI_KEYS.map(k => ci[k]).reduce((a, b) => RANK[b] > RANK[a] ? b : a, "green");
  if (worst === "green") return {tone:"g", title:"All green", body:"Run today&rsquo;s plan as written."};
  if (worst === "red") return {tone:"r", title:"Short & light", body: ci.energy === "red" ? "Low tank: 10 minutes of putting keeps the streak." : "Start the first drill block, then decide."};
  return {tone:"y", title:"Easy tempo", body: ci.energy !== "green" ? "Keep it smooth and focused today." : "Hit 5 check shots, then decide."};
}
const ciDone = c => !!(c && c.energy && c.motivation);
const streak = date => { let n = 0, d = date; while (ciDone(S.checkins[d])) { n++; d = addD(d, -1); } return n; };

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
  JM01:"Most fat chips, and the thin ones that follow, start with the club hitting the ground behind the ball. Ball back and weight right moves your low point forward.",
  JM02:"Flipping the hands lifts the leading edge into the ball. Thumbs down keeps the handle leading so you strike the ball first, and shaft lean is fine.",
  JM03:"Dipping or hanging back on your left side moves the low point behind the ball. A tall finish that keeps moving forward keeps contact repeatable.",
  JM04:"Joe Mayo teaches his three chipping fundamentals as one sequence. This bay routine blends them, checks them on your Mevo, and adapts them to Beau Chene lies.",
  CC01:"Casting is a big reason 7-irons come out weak and short of the green. This drill trains width on the way back and a shallow, lag-holding delivery, which shows up as smash factor and lower spin loft.",
  CC02:"An out-to-in path feeds the left-side slice. Shallowing in transition is Como's route to a path that comes from the inside without a handsy save.",
  CC03:"Speed and strike both come from sequence. Letting the lower body lead adds club speed without swinging harder, and helps the arms arrive in order.",
  BH01:"Setup costs nothing to fix and affects every shot. If you stand too far away, early extension and the weak slice follow, and both cost strokes off the tee and into greens.",
  BH02:"Harmon uses it to get weight moving back and through so irons strike down on the ball with solid contact, better distance and accuracy: exactly the iron compression a 23 handicap needs.",
  BH03:"A narrow, collapsed top usually leads to a reroute on the way down. Building width at a controlled three-quarter top gives a repeatable start to the downswing.",
  MB01:"Early extension is behind thin shots, blocks and slices. Keeping the hips back and chest down keeps the shaft returning like it was at address, which makes iron contact repeatable.",
  MB02:"Slide moves low point around and causes fat and thin irons. Turning the lateral slide into a push into and off the ground steadies strike and adds speed.",
  MB03:"Tempo breaks down under pressure and contact goes with it. A simple spoken rhythm is easy to carry to Beau Chene.",
  SF01:"Iron compression and strike are where a 23 handicap leaks strokes. Half swings with extended arms build the strike without full-swing timing.",
  SF02:"Hanging back leaves low point behind the ball: fats and thins. Pushing off the trail side moves pressure forward without a lunge.",
  DD01:"Driver speed and a path from the inside both depend on pressure reaching the lead side first. More speed off the tee means shorter clubs into greens.",
  DD02:"Sequencing the lower body first lets the club drop down from the inside instead of cutting across, which straightens the left-side slice.",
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
const stepsFor = d => d.micro_steps || microFor(d);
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

/* ---------- Bespoke Clubhouse SVG Visuals ---------- */
const TOPO = '<svg class="topo-bg" viewBox="0 0 360 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'
  + '<g fill="none" stroke-linecap="round">'
  + '<path d="M-20 42 C60 12, 130 68, 220 34 S330 20, 390 56" stroke="rgba(228,190,104,.09)" stroke-width="1.2"/>'
  + '<path d="M-20 74 C70 40, 145 96, 235 64 S340 52, 390 88" stroke="rgba(228,190,104,.07)" stroke-width="1"/>'
  + '<path d="M-20 118 C85 88, 165 138, 260 102 S345 92, 390 124" stroke="rgba(255,255,255,.05)" stroke-width="1"/>'
  + '<path d="M-20 164 C90 132, 175 182, 275 148 S355 136, 390 172" stroke="rgba(228,190,104,.07)" stroke-width="1"/>'
  + '<ellipse cx="292" cy="52" rx="58" ry="26" stroke="rgba(228,190,104,.08)" stroke-width="1"/>'
  + '<ellipse cx="292" cy="52" rx="34" ry="15" stroke="rgba(255,255,255,.05)" stroke-width="1"/>'
  + '</g></svg>';

const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6"/></svg>';

function trajectorySVG(curIdx, goalIdx){
  const t = Math.max(0, Math.min(1, (23 - curIdx) / (23 - goalIdx)));
  const x = 18 + t * 184;
  const y = 76 - Math.pow(t, 0.85) * 48;
  return '<svg class="traj-svg" viewBox="0 0 226 108" aria-label="Handicap trajectory from 23.0 to 9.0">'
    + '<defs><linearGradient id="tg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#38C172" stop-opacity=".35"/><stop offset="100%" stop-color="#38C172" stop-opacity="0"/></linearGradient></defs>'
    + '<path d="M18 76 C74 72, 128 46, 202 28 L202 90 L18 90 Z" fill="url(#tg)"/>'
    + '<path d="M18 76 C74 72, 128 46, 202 28" fill="none" stroke="rgba(255,255,255,.26)" stroke-width="2.5" stroke-dasharray="4 4"/>'
    + '<path d="M18 76 C74 72, 128 46, 202 28" fill="none" stroke="#E4BE68" stroke-width="2.8" stroke-linecap="round" stroke-dasharray="' + (28 + t * 180).toFixed(0) + ' 240"/>'
    + '<circle cx="80" cy="64" r="3" fill="rgba(255,255,255,.35)"/><text x="80" y="95" text-anchor="middle" fill="#9BBAA7" font-size="9.5" font-weight="700">18</text>'
    + '<circle cx="142" cy="44" r="3" fill="rgba(255,255,255,.35)"/><text x="142" y="95" text-anchor="middle" fill="#9BBAA7" font-size="9.5" font-weight="700">14</text>'
    + '<line x1="202" y1="28" x2="202" y2="9" stroke="#E4BE68" stroke-width="2" stroke-linecap="round"/>'
    + '<path d="M202 9 L216 14 L202 19 Z" fill="#E4BE68"/>'
    + '<text x="202" y="95" text-anchor="middle" fill="#E4BE68" font-size="11" font-weight="800">' + goalIdx.toFixed(1) + '</text>'
    + '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="8" fill="rgba(56,193,114,.28)"/>'
    + '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="4.8" fill="#38C172" stroke="#FFFFFF" stroke-width="2"/>'
    + '<text x="18" y="64" fill="#FFFFFF" font-size="14" font-weight="800">' + curIdx.toFixed(1) + '</text>'
    + '<text x="18" y="95" fill="#9BBAA7" font-size="9.5" font-weight="700">NOW</text>'
    + '</svg>';
}

function weekRingSVG(pct, sz){
  const r = sz / 2 - 6, C = 2 * Math.PI * r, off = C * (1 - Math.max(0, Math.min(100, pct)) / 100);
  // 70% notch angle (starting at -90deg top)
  const a70 = (-90 + 0.7 * 360) * Math.PI / 180;
  const cx = sz / 2, cy = sz / 2;
  const nx1 = cx + (r - 4.5) * Math.cos(a70), ny1 = cy + (r - 4.5) * Math.sin(a70);
  const nx2 = cx + (r + 4.5) * Math.cos(a70), ny2 = cy + (r + 4.5) * Math.sin(a70);
  return '<svg width="' + sz + '" height="' + sz + '" viewBox="0 0 ' + sz + ' ' + sz + '" aria-hidden="true">'
    + '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="rgba(255,255,255,.15)" stroke-width="6"/>'
    + '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + (pct >= 70 ? "#38C172" : "#E4BE68") + '" stroke-width="6" stroke-linecap="round" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '" transform="rotate(-90 ' + cx + ' ' + cy + ')"/>'
    + '<line x1="' + nx1.toFixed(1) + '" y1="' + ny1.toFixed(1) + '" x2="' + nx2.toFixed(1) + '" y2="' + ny2.toFixed(1) + '" stroke="#E4BE68" stroke-width="2.4" stroke-linecap="round"/>'
    + '</svg>';
}

function pillarArcSVG(sg, pct){
  const r = 36, C = Math.PI * r;
  const fillPct = sg == null ? 0.06 : Math.max(0.12, Math.min(1, sg >= 0 ? 0.85 : Math.max(0.15, 1 + sg / 3.5)));
  const color = sg == null ? "#D6CFC1" : sg >= -0.4 ? "#1D7A4C" : sg >= -1.4 ? "#C89A3E" : "#C4493D";
  return '<svg viewBox="0 0 96 54" aria-hidden="true">'
    + '<path d="M12 46 A36 36 0 0 1 84 46" fill="none" stroke="#EAE4D8" stroke-width="7" stroke-linecap="round"/>'
    + '<path d="M12 46 A36 36 0 0 1 84 46" fill="none" stroke="' + color + '" stroke-width="7" stroke-linecap="round" stroke-dasharray="' + (C * fillPct).toFixed(1) + ' ' + C.toFixed(1) + '"/>'
    + '</svg>';
}

function medalSVG(kind, earned){
  const bg = earned ? "#E4BE68" : "#E8E3D9", fg = earned ? "#0D2B1E" : "#9BA39D", ring = earned ? "#C89A3E" : "#D6D0C4";
  const glyph = {
    week:'<path d="M13 18.5l3.2 3.2 6.8-7" stroke="' + fg + '" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    l2:'<path d="M18 11l2.2 4.5 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7Z" fill="' + fg + '"/>',
    b90:'<text x="18" y="22" text-anchor="middle" fill="' + fg + '" font-size="11" font-weight="800">89</text>',
    b85:'<text x="18" y="22" text-anchor="middle" fill="' + fg + '" font-size="11" font-weight="800">84</text>',
    sd:'<path d="M14 24V12m0 0l9 3.2-9 3.2" stroke="' + fg + '" stroke-width="2.2" fill="' + fg + '" stroke-linecap="round" stroke-linejoin="round"/>'
  }[kind] || "";
  return '<svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15" fill="' + bg + '" stroke="' + ring + '" stroke-width="1.6"/>' + glyph + '</svg>';
}

function catArtSVG(area, dark){
  const st = dark ? "#E4BE68" : "#0F3223", fl = dark ? "rgba(228,190,104,.22)" : "#FBF4E4";
  if (area === "driving") return '<svg viewBox="0 0 28 28" fill="none"><path d="M7 22L17 8" stroke="' + st + '" stroke-width="2.2" stroke-linecap="round"/><ellipse cx="18" cy="9" rx="5.5" ry="3.8" transform="rotate(-24 18 9)" fill="' + fl + '" stroke="' + st + '" stroke-width="2"/></svg>';
  if (area === "approach") return '<svg viewBox="0 0 28 28" fill="none"><path d="M8 22L18 9" stroke="' + st + '" stroke-width="2.2" stroke-linecap="round"/><path d="M16 12l5-3 2 3-5 4z" fill="' + fl + '" stroke="' + st + '" stroke-width="1.8" stroke-linejoin="round"/></svg>';
  if (area === "short_game") return '<svg viewBox="0 0 28 28" fill="none"><path d="M16 21V7" stroke="' + st + '" stroke-width="2" stroke-linecap="round"/><path d="M16 7l7 2.8-7 2.8z" fill="' + st + '"/><path d="M6 21c3-5 6-5 9 0" stroke="' + st + '" stroke-width="1.8" stroke-dasharray="2.5 2.5"/><ellipse cx="16" cy="21.5" rx="7" ry="2.2" fill="' + fl + '" stroke="' + st + '" stroke-width="1.5"/></svg>';
  return '<svg viewBox="0 0 28 28" fill="none"><circle cx="14" cy="14" r="6" fill="' + fl + '" stroke="' + st + '" stroke-width="1.8"/><circle cx="14" cy="14" r="2" fill="' + st + '"/><path d="M6 22h16" stroke="' + st + '" stroke-width="2" stroke-linecap="round"/></svg>';
}

function practiceGaugeSVG(index, goal){
  const r = 82, cx = 120, cy = 114, C = Math.PI * r;
  const clamped = index == null ? 25 : Math.max(0, Math.min(25, index));
  const frac = (25 - clamped) / 25;
  const gFrac = (25 - goal) / 25;
  const gAng = Math.PI * (1 - gFrac);
  const gx1 = cx + (r - 9) * Math.cos(gAng), gy1 = cy - (r - 9) * Math.sin(gAng);
  const gx2 = cx + (r + 9) * Math.cos(gAng), gy2 = cy - (r + 9) * Math.sin(gAng);
  return '<svg class="gauge-svg" viewBox="0 0 240 132" aria-label="Practice Index gauge">'
    + '<path d="M38 114 A82 82 0 0 1 202 114" fill="none" stroke="rgba(255,255,255,.15)" stroke-width="12" stroke-linecap="round"/>'
    + '<path d="M38 114 A82 82 0 0 1 202 114" fill="none" stroke="#38C172" stroke-width="12" stroke-linecap="round" stroke-dasharray="' + (C * Math.max(0.03, frac)).toFixed(1) + ' ' + C.toFixed(1) + '"/>'
    + '<line x1="' + gx1.toFixed(1) + '" y1="' + gy1.toFixed(1) + '" x2="' + gx2.toFixed(1) + '" y2="' + gy2.toFixed(1) + '" stroke="#E4BE68" stroke-width="3" stroke-linecap="round"/>'
    + '<text x="' + (gx2 + 4).toFixed(1) + '" y="' + (gy2 - 5).toFixed(1) + '" fill="#E4BE68" font-size="11" font-weight="800">' + goal + '.0</text>'
    + '<text x="26" y="128" fill="#9BBAA7" font-size="10.5" font-weight="700">25</text>'
    + '<text x="208" y="128" fill="#9BBAA7" font-size="10.5" font-weight="700">0</text>'
    + '<text x="120" y="96" text-anchor="middle" fill="#FFFFFF" font-size="42" font-weight="800" font-family="Georgia,serif">' + (index == null ? "–" : index.toFixed(1)) + '</text>'
    + '<text x="120" y="114" text-anchor="middle" fill="#B9D0C1" font-size="11" font-weight="700">' + (index == null ? "NO SCORES YET" : "PLAYS LIKE HCP") + '</text>'
    + '</svg>';
}

function windingRoadSVG(){
  return '<svg class="road-svg" viewBox="0 0 320 96" aria-label="23 to 9 handicap roadmap">'
    + '<path d="M24 68 C78 68, 92 34, 152 38 C210 42, 224 22, 294 22" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="3.5" stroke-dasharray="5 5"/>'
    + '<path d="M24 68 C58 68, 76 54, 102 46" fill="none" stroke="#38C172" stroke-width="4" stroke-linecap="round"/>'
    + '<circle cx="24" cy="68" r="9" fill="rgba(56,193,114,.28)"/><circle cx="24" cy="68" r="5.5" fill="#38C172" stroke="#fff" stroke-width="2"/>'
    + '<text x="24" y="89" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">23.0</text>'
    + '<circle cx="116" cy="42" r="5" fill="#E4BE68" stroke="#0D2B1E" stroke-width="2"/>'
    + '<text x="116" y="62" text-anchor="middle" fill="#E4BE68" font-size="10.5" font-weight="800">18</text>'
    + '<circle cx="204" cy="34" r="5" fill="rgba(255,255,255,.45)" stroke="#0D2B1E" stroke-width="2"/>'
    + '<text x="204" y="54" text-anchor="middle" fill="#B9D0C1" font-size="10.5" font-weight="700">14</text>'
    + '<line x1="294" y1="22" x2="294" y2="5" stroke="#E4BE68" stroke-width="2"/><path d="M294 5l12 4.5-12 4.5z" fill="#E4BE68"/>'
    + '<circle cx="294" cy="22" r="5.5" fill="#E4BE68"/>'
    + '<text x="294" y="42" text-anchor="middle" fill="#E4BE68" font-size="12" font-weight="800">9.0</text>'
    + '</svg>';
}

/* ---------- Icons & UI Helpers ---------- */
const ICON = {
  target:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.3"/>',
  cal:'<rect x="3.5" y="5.5" width="17" height="15" rx="2.5"/><path d="M8 3.5v4M16 3.5v4M3.5 10h17"/>',
  flag:'<path d="M6 20.5V4"/><path d="M6 4.5h11l-2.5 4L17 12.5H6"/>',
  sliders:'<path d="M4 7h16M4 12h16M4 17h16"/><circle cx="9" cy="7" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="11" cy="17" r="2"/>',
  log:'<rect x="5" y="4" width="14" height="16" rx="2"/><path d="M8.5 9h7M8.5 13h7M8.5 17h4"/>',
  feel:'<path d="M12 20c4.5-3.2 7-6.3 7-9.8A4.2 4.2 0 0 0 12 7a4.2 4.2 0 0 0-7 3.2c0 3.5 2.5 6.6 7 9.8Z"/>',
  flow:'<path d="M4 15c2.5-3.5 5-3.5 7.5 0S16.5 18.5 20 15"/><path d="M4 9c2.5-3.5 5-3.5 7.5 0S16.5 12.5 20 9"/>',
  check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  trophy:'<path d="M8 4h8v5a4 4 0 0 1-8 0V4Z"/><path d="M8 6H5a2 2 0 0 0 2 4h1M16 6h3a2 2 0 0 1-2 4h-1M12 13v5M9 18h6"/>'
};
const svgI = k => '<svg viewBox="0 0 24 24" aria-hidden="true">' + (ICON[k] || ICON.target) + '</svg>';
const isOpen = k => (S.open && S.open[k]) ? "open" : "";
const drawer = (k, ic, title, meta, inner) => '<details class="drawer" data-open="' + k + '" ' + isOpen(k) + '><summary><span class="di">' + svgI(ic) + '</span><span>' + title + '</span>' + (meta ? '<span class="dm">' + meta + '</span>' : "") + '<span class="dchev">›</span></summary><div class="in">' + inner + '</div></details>';
const more = (k, title, inner) => '<details class="more" data-open="' + k + '" ' + isOpen(k) + '><summary><span>' + title + '</span><span class="chev">›</span></summary><div class="in">' + inner + '</div></details>';
const TITLE = {home:"Caddie", train:"Train", cues:"Round", insights:"Stats", lab:"Lab"};
const CD = window.CaddieDemos;
const ring = (pct, sz, lt) => {
  const r = sz / 2 - 4, C = 2 * Math.PI * r, off = C * (1 - Math.max(0, Math.min(100, pct)) / 100);
  return '<svg width="' + sz + '" height="' + sz + '" viewBox="0 0 ' + sz + ' ' + sz + '" aria-hidden="true">'
    + '<circle cx="' + sz/2 + '" cy="' + sz/2 + '" r="' + r + '" fill="none" stroke="' + (lt ? "rgba(255,255,255,.16)" : "#E8E3D9") + '" stroke-width="5"/>'
    + '<circle cx="' + sz/2 + '" cy="' + sz/2 + '" r="' + r + '" fill="none" stroke="' + (lt ? "#E4BE68" : "#1D7A4C") + '" stroke-width="5" stroke-linecap="round" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '"/></svg>';
};
const CI_LBL = {energy:["High","OK","Low"], motivation:["High","OK","Low"]};
const tri = (k, cur) => '<div class="tri" role="group" aria-label="' + k + '">' + ["green","yellow","red"].map((c, i) => '<button class="' + c[0] + ' ' + (cur === c ? "on" : "") + '" data-a="tapci" data-k="' + k + '" data-v="' + c + '" aria-pressed="' + (cur === c) + '"><i></i>' + CI_LBL[k][i] + '</button>').join("") + '</div>';
const KIND_T = {range:"Range session", equipment:"Equipment test", round:"Round day", light:"Light day", rest:"Rest day", mobility:"Mobility day"};
const sessionTitle = cd => KIND_T[cd.kind] || (cd.kind[0].toUpperCase() + cd.kind.slice(1) + " day");

/* ---------- Practice & Insights Engines ---------- */
const CI = window.CaddieInsights;
const IB = () => D.insights;
const PE = () => D._pe || (D._pe = window.CaddiePractice.make(D.practice.constants));
const PC = () => D.practice.constants;
const CATS = () => PC().categories;
const catT = id => CATS()[id].title, catS = id => CATS()[id].sub;
const AREA_N = {driving:"Driving", approach:"Approach", short_game:"Short game", putting:"Putting"};
const MINUS = "−";
const sgFmt = v => v == null ? "–" : (v >= 0 ? "+" : MINUS) + Math.abs(v).toFixed(2);
const fmtSG = v => v == null ? "–" : (v >= 0 ? "+" : MINUS) + Math.abs(v).toFixed(1);
const CLUB_PICK = ["Dr","3W","5W","3H","4H","5H","4i","5i","6i","7i","8i","9i","PW","GW","SW","LW"];
const SHORTCOURSE = id => D.courses[id] ? D.courses[id].short : id;
const clean = n => String(n || "").replace(/\s*\(.*?\)\s*$/, "");

function realTaps(){
  const out = [];
  S.ins.tapArchive.forEach(a => a.taps.forEach(t => out.push({rid:a.rid, course_id:a.course, hole:t.hole, tap:t.tap})));
  S.round.taps.filter(t => !t.undone).forEach(t => out.push({rid:"current", course_id:S.round.course || S.course, hole:t.hole, tap:t.tap}));
  return out;
}
function insData(){
  const x = S.ins, taps = realTaps(), hasReal = !!(x.rounds.length || x.shots.length || taps.length);
  const mode = x.src ? x.src : (hasReal ? "mine" : "example");
  if (mode === "example") { const e = IB().example; return {mode, hasReal, rounds:e.rounds, taps:e.taps, shots:e.shots, realTaps:taps.length}; }
  return {mode, hasReal, rounds:x.rounds, taps, shots:x.shots, realTaps:taps.length};
}
function pdata(){
  const d = insData();
  const r = PE().computeAll(d.rounds, d.taps, d.shots, D.drills, IB().constants, S.v5.spw, S.v5.min);
  r.mode = d.mode; r.hasReal = d.hasReal; return r;
}
const exTag = (mode, dark) => mode === "example"
  ? '<span class="pill ex' + (dark ? " dk" : "") + '">Example data</span>'
  : '<span class="pill ' + (dark ? "dk" : "g") + '">My data</span>';
const exPill = d => exTag(d.mode, false);
const seg = (act, cur, opts) => '<div class="seg" role="group">' + opts.map(([v, l]) => '<button data-a="' + act + '" data-v="' + v + '" class="' + (String(cur) === String(v) ? "on" : "") + '">' + l + '</button>').join("") + '</div>';
const drillMeta = id => { const d = drillById(id); return {name: d ? d.drill_name : (IB().drills[id] || {}).name || id}; };
const drillLink = id => { const m = drillMeta(id); return '<button class="dlink" data-a="insdrill" data-v="' + esc(id) + '"><span class="nm">' + esc(clean(m.name)) + '</span><span class="go">Demo ›</span></button>'; };

const planStart = () => S.v5.start || D.day_one;
const curWeek = () => Math.min(4, Math.max(1, Math.floor(diffD(S.date, planStart()) / 7) + 1));
const planOver = () => diffD(S.date, planStart()) >= 28;
const STEP_K = ["warmup","technique","challenge"];
const STEP_T = {warmup:"Warm-up", technique:"Technique drill", challenge:"Scored challenge"};
const skey = s => planStart() + "|" + s.key + ":" + s.cat;
const stepsOf = s => S.v5.steps[skey(s)] || {};
const sDone = s => STEP_K.filter(k => stepsOf(s)[k]).length;
function weekStat(plan, w){
  const ss = plan.weeks[w - 1].sessions, steps = ss.reduce((a, s) => a + sDone(s), 0);
  return Object.assign(PE().weekProgress(steps, ss.length * 3, S.v5.pct), {sessions: ss.filter(s => sDone(s) === 3).length, of: ss.length, steps, totalSteps: ss.length * 3});
}
function nextSession(plan){
  const ss = plan.weeks[curWeek() - 1].sessions;
  return ss.find(s => sDone(s) > 0 && sDone(s) < 3) || ss.find(s => sDone(s) < 3) || null;
}
const findSession = (plan, key) => { for (const w of plan.weeks) for (const s of w.sessions) if (s.key === key) return s; return null; };
const realAttempts = () => Object.keys(S.v5.attempts).some(k => (S.v5.attempts[k] || []).length);


/* ---------- v8 Expert Video Library (100% Verified oEmbed + hqdefault.jpg) & Journey Chapters ---------- */
const PLAY_TRI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>';
const VIDEOS = [
  {
    id:"EgkcnZygGnY", cat:"short", catLabel:"Short Game", dur:"4 min", lefty:true,
    coach:"Phil Mickelson", title:"Simple Chipping Method: Hinge & Hold",
    drill:"JM02", area:"short_game",
    cue:"Eliminate chunked chips and double-chips around the green.",
    leftyNote:"Lefty native — Phil swings left-handed just like you! Copy his exact ball position, forward weight, and quiet wrists straight from the screen."
  },
  {
    id:"vJK7pQB0B0U", cat:"tee", catLabel:"Driver · Slice Fix", dur:"12 min", lefty:false,
    coach:"Danny Maude", title:"Stop Slicing the Golf Ball — Hit Driver Straight",
    drill:"AS03", area:"driving",
    cue:"Square the clubface early so tee shots hold the fairway.",
    leftyNote:"Mirror to your left-handed swing: your slice curves LEFT. Keep your trail (left) shoulder back and release the clubface out toward right-center."
  },
  {
    id:"11xNKfS2cD0", cat:"approach", catLabel:"Irons · Low Point", dur:"8 min", lefty:false,
    coach:"Padraig Harrington", title:"Using Divots to Master Your Iron Strike",
    drill:"SF01", area:"approach",
    cue:"Move low-point in front of the ball for crisp iron compression.",
    leftyNote:"Lefty setup: your divot belongs on the target (right) side of the ball — shift pressure onto your lead (right) foot before impact."
  },
  {
    id:"KCw6cs6_iik", cat:"putting", catLabel:"Putting · Speed", dur:"5 min", lefty:false,
    coach:"Brad Faxon", title:"Mastering Putting Speed Control",
    drill:"PT01", area:"putting",
    cue:"Kill 3-putts by matching stroke tempo to distance.",
    leftyNote:"Lefty feel: let your lead (right) hand guide pace while keeping your eyes on the cup during two smooth practice strokes."
  },
  {
    id:"d8tGoPRCfdE", cat:"putting", catLabel:"Putting · Start Line", dur:"3 min", lefty:false,
    coach:"Brad Faxon", title:"Starting the Ball on Line",
    drill:"PT02", area:"putting",
    cue:"Roll putts cleanly through a start-line gate every time.",
    leftyNote:"Pair this with your Perfect Practice putting mirror — eyes just inside the ball, putter face square through the first 12 inches."
  },
  {
    id:"AvloIwoj1tI", cat:"putting", catLabel:"Green Reading", dur:"6 min", lefty:false,
    coach:"AimPoint Golf", title:"AimPoint Express: Green Reading Fundamentals",
    drill:"WG01", area:"putting",
    cue:"Read break with your feet in 10 seconds with zero guesswork.",
    leftyNote:"Feet read slope identically for lefties — calibrate 1–4% slope with your feet, hold up fingers from the cup edge, and commit to that start line."
  },
  {
    id:"cBf62E1n0ls", cat:"short", catLabel:"Bunkers", dur:"7 min", lefty:false,
    coach:"Padraig Harrington", title:"How to Escape Bunkers for Single-Digit Golf",
    drill:"JM01", area:"short_game",
    cue:"One-and-out greenside sand escapes with confidence.",
    leftyNote:"Lefty setup: open the wedge face BEFORE gripping, enter the sand 2 inches behind the ball, and finish with your chest facing the target."
  },
  {
    id:"ZM0X0qaYil4", cat:"tee", catLabel:"Driver · Simple", dur:"10 min", lefty:false,
    coach:"Danny Maude", title:"Possibly The Easiest Way To Hit Driver Straight",
    drill:"AS02", area:"driving",
    cue:"Simple, repeatable driver setup for wide fairways.",
    leftyNote:"Lefty cue: tee the ball off your lead (right) heel, tilt slightly away from the target, and swing through your right-of-target start gate."
  },
  {
    id:"bLD2_g2P4mo", cat:"strategy", catLabel:"Course Strategy", dur:"18 min", lefty:false,
    coach:"Golf Sidekick", title:"Break 90: Shot-by-Shot Course Management",
    drill:"AS01", area:"driving",
    cue:"Eliminate hero shots and double-bogeys with smart targets.",
    leftyNote:"Lefty Beau Chene rule: favor the right side of fairways when hazard sits left, take your medicine out of trees, and play for bogey max."
  },
  {
    id:"JTsY5XopkOE", cat:"strategy", catLabel:"Mental Game", dur:"9 min", lefty:false,
    coach:"Dr. Bob Rotella", title:"7 Mental Game Lessons for Lower Scores",
    drill:"PT02", area:"putting",
    cue:"Build a calm, committed pre-shot routine you trust under pressure.",
    leftyNote:"Pick the smallest target you can see, rehearse one calm feel, and let your left-handed athletic swing fire without steering."
  }
];
const VIDEO_BY_ID = id => VIDEOS.find(v => v.id === id) || VIDEOS[0];
const VIDEO_FOR_AREA = area => VIDEOS.find(v => v.area === area) || VIDEOS[0];
const VIDEO_FOR_DRILL = id => VIDEOS.find(v => v.drill === id) || VIDEOS[0];
const VIDEO_FOR_CAT = cat => {
  if (cat === "tee_left" || cat === "driving") return VIDEO_BY_ID("vJK7pQB0B0U");
  if (cat === "approach" || cat === "iron_contact") return VIDEO_BY_ID("11xNKfS2cD0");
  if (cat === "three_putt" || cat === "putting") return VIDEO_BY_ID("KCw6cs6_iik");
  return VIDEO_BY_ID("EgkcnZygGnY");
};
const ytThumb = id => "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg";

const CHAPTERS = [
  {num:1, id:"ch1", label:"Ch. 1", title:"Stop the Bleeding", range:"23 → 18", img:"./images/hero-fairway.jpg", tab:"train", desc:"Eliminate blow-ups, penalties, and double chips."},
  {num:2, id:"ch2", label:"Ch. 2", title:"Short Game Craft", range:"18 → 14", img:"./images/chapter-shortgame.jpg", tab:"train", desc:"Turn 3-shot scrambles into routine up-and-downs."},
  {num:3, id:"ch3", label:"Ch. 3", title:"Precision & Strike", range:"14 → 10", img:"./images/chapter-bay.jpg", tab:"insights", desc:"Dial Mevo iron gapping, low-point, and GIR."},
  {num:4, id:"ch4", label:"Ch. 4", title:"Single-Digit Golf", range:"10 → 9.0", img:"./images/chapter-clubhouse.jpg", tab:"lab", desc:"Tour-grade course management, AimPoint & composure."}
];

function videoPoster(v, opts){
  const o = opts || {};
  const cls = "vposter" + (o.featured ? " featured" : "");
  return '<button class="' + cls + '" data-a="watch" data-v="' + esc(v.id) + '">'
    + '<div class="vposter-media"><img src="' + ytThumb(v.id) + '" alt="' + esc(v.title) + '" loading="lazy">'
    + '<div class="vposter-scrim"></div>'
    + '<div class="vposter-top">'
    + '<span class="vpill ' + (v.lefty ? "lefty" : "cat") + '">' + (v.lefty ? "★ Lefty · " : "") + esc(v.catLabel) + '</span>'
    + '<span class="vpill dur">' + esc(v.dur) + '</span></div>'
    + '<div class="vplay">' + PLAY_TRI + '</div>'
    + '<div class="vposter-cap"><div class="vposter-title">' + esc(v.title) + '</div>'
    + '<div class="vposter-meta"><span>' + esc(v.coach) + '</span><span>·</span><span>Tap to watch</span></div></div>'
    + '</div>'
    + (o.foot ? '<div class="vposter-foot"><span class="vf-cue">' + esc(v.cue) + '</span><span class="vf-go">Watch ›</span></div>' : '')
    + '</button>';
}

function handoffCard(img, eyebrow, title, sub, act, val){
  return '<button class="handoff-card" data-a="' + act + '" data-v="' + esc(val) + '">'
    + '<img src="' + img + '" alt="" loading="lazy"><div class="ho-scrim"></div>'
    + '<div class="ho-in"><div><div class="ho-eyebrow">' + esc(eyebrow) + '</div>'
    + '<div class="ho-title">' + esc(title) + '</div>'
    + '<div class="ho-sub">' + esc(sub) + '</div></div>'
    + '<span class="ho-arr">' + ARROW + '</span></div></button>';
}

function spineBar(){
  const el = $("#spine");
  if (!el) return;
  const P = pdata(), ws = weekStat(P.plan, curWeek()), pct = Math.max(8, Math.round(ws.pct * 100));
  const topMiss = PE().focusOf(P.miss)[0];
  const focusTxt = (P.mode === "mine" && !P.hasReal) ? (ws.steps + "/" + ws.totalSteps + " steps · 70% goal") : (topMiss ? "Focus: " + topMiss.title : ws.steps + "/" + ws.totalSteps + " steps");
  el.innerHTML = '<button class="j-spine" data-a="opennav" aria-label="Open visual journey map">'
    + '<div class="j-spine-l"><div class="j-spine-top"><span class="j-ch-pill">Ch. 1</span>'
    + '<span class="j-ch-title">Stop the Bleeding · 23 → 18</span></div>'
    + '<div class="j-spine-sub"><span class="j-bar"><i style="width:' + pct + '%"></i></span>'
    + '<span>' + ws.steps + '/' + ws.totalSteps + ' wk · ' + esc(focusTxt) + '</span></div></div>'
    + '<span class="j-spine-r"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M16.2 7.8l-2.1 6.3-6.3 2.1 2.1-6.3z"/></svg>Journey</span>'
    + '</button>';
}

function navSheet(){
  const P = pdata(), topMiss = PE().focusOf(P.miss)[0], featVid = VIDEO_FOR_CAT(topMiss ? topMiss.id : "short_game");
  return '<div class="sheet-card"><div class="grab"></div>'
    + '<div class="sheet-h"><div><span class="pill" style="background:#F7EED4;color:#8D6517">23 → 9 Visual Guide</span>'
    + '<h2 style="font-family:\x27New York\x27,Georgia,serif;font-size:21px;margin-top:4px">Your Golf Journey</h2></div>'
    + '<button class="x" data-a="close" aria-label="Close">×</button></div>'
    + '<div class="small muted" style="margin:-4px 0 8px">Four chapters from 23 to single digits. Tap any photo card to jump straight in.</div>'
    + '<div class="jnav-chapters">'
    + CHAPTERS.map(c => '<button class="jnav-card' + (c.num === 1 ? " active" : "") + '" data-a="navjump" data-v="' + c.tab + '">'
      + '<img src="' + c.img + '" alt=""><div class="jn-scrim"></div>'
      + '<div class="jn-in"><span class="jn-tag">' + c.label + ' · ' + c.range + (c.num === 1 ? ' · NOW' : '') + '</span>'
      + '<div><div class="jn-name">' + esc(c.title) + '</div><div class="jn-sub">' + esc(c.desc) + '</div></div></div></button>').join("")
    + '</div>'
    + '<div class="sec-head" style="margin-top:8px"><h2 style="font-size:16px">Visual Jump</h2></div>'
    + '<div class="jnav-grid">'
    + '<button class="jnav-tile" data-a="trainfilm" data-v="' + esc(featVid.id) + '"><img src="./images/chapter-bay.jpg" alt=""><div class="jt-scrim"></div><div class="jt-in"><span class="jt-k">Expert Film</span><span class="jt-t">Today&rsquo;s Film &amp; Drill</span></div></button>'
    + '<button class="jnav-tile" data-a="navjump" data-v="insights"><img src="./images/chapter-shortgame.jpg" alt=""><div class="jt-scrim"></div><div class="jt-in"><span class="jt-k">Strokes Gained</span><span class="jt-t">Fix #1 Leak</span></div></button>'
    + '<button class="jnav-tile" data-a="navjump" data-v="cues"><img src="./images/hero-fairway.jpg" alt=""><div class="jt-scrim"></div><div class="jt-in"><span class="jt-k">On Course</span><span class="jt-t">Play Beau Chene</span></div></button>'
    + '<button class="jnav-tile" data-a="navjump" data-v="lab"><img src="./images/chapter-clubhouse.jpg" alt=""><div class="jt-scrim"></div><div class="jt-in"><span class="jt-k">Mevo Gen 2</span><span class="jt-t">Prove It &amp; Roadmap</span></div></button>'
    + '</div></div>';
}

function videoSheet(id){
  const v = VIDEO_BY_ID(id), d = drillById(v.drill);
  return '<div class="sheet-card"><div class="grab"></div>'
    + '<div class="sheet-h"><div><span class="pill" style="background:' + (v.lefty ? '#F7EED4;color:#8D6517' : '#E7F3EC;color:#1D7A4C') + '">' + (v.lefty ? '★ Lefty Native · ' : '') + esc(v.catLabel) + ' · ' + esc(v.dur) + '</span>'
    + '<h2 style="font-family:\x27New York\x27,Georgia,serif;font-size:19px;margin-top:4px">' + esc(v.title) + '</h2>'
    + '<div class="small muted">' + esc(v.coach) + '</div></div>'
    + '<button class="x" data-a="close" aria-label="Close">×</button></div>'
    + '<div class="vframe"><iframe src="https://www.youtube-nocookie.com/embed/' + esc(v.id) + '?rel=0&modestbranding=1" title="' + esc(v.title) + '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>'
    + '<div class="lefty-note"><div class="ln-ic">LH</div><div><div class="ln-t">Left-Handed Translation</div><div class="ln-b">' + esc(v.leftyNote) + '</div></div></div>'
    + '<div class="vt-actions">'
    + '<a class="vt-ext" href="https://www.youtube.com/watch?v=' + esc(v.id) + '" target="_blank" rel="noopener">Open in YouTube ↗</a>'
    + '<button class="vt-go" data-a="insdrill" data-v="' + esc(d ? d.id : "AS02") + '">Practice This Now →</button>'
    + '</div></div>';
}

/* ---------- Header & Tabs ---------- */
function topBar(){
  const t = S.tab, R = S.round, rc = D.courses[R.course || S.course], d = insData();
  const sub = {
    home: short(S.date) + " · Week " + curWeek() + " of 4",
    train: "Practice Studio · 70% goal",
    cues: rc.short + " · Hole " + Math.min(R.hole, 18),
    insights: d.mode === "example" ? "Example preview · 23 → 9" : "Logged rounds & Mevo",
    lab: "Trophy Room · 23 → 9"
  }[t];
  $("#top").innerHTML = '<div class="row"><div class="brand"><img src="./icons/apple-touch-icon.png" alt="">'
    + '<div style="min-width:0"><h1>' + esc(TITLE[t]) + '</h1><div class="sub">' + esc(sub) + '</div></div></div>'
    + '<div class="mode-pill" role="group" aria-label="Data source">'
    + '<button data-a="inssrc" data-v="example" class="' + (d.mode === "example" ? "on" : "") + '">Example</button>'
    + '<button data-a="inssrc" data-v="mine" class="' + (d.mode === "mine" ? "on" : "") + '">My data</button>'
    + '</div></div>';
}
function tabBar(){
  $("#tabs").innerHTML = TABS.map(([id, l, svg]) => '<button data-a="tab" data-v="' + id + '" class="' + (S.tab === id ? "on" : "") + '" aria-label="' + l + '" ' + (S.tab === id ? 'aria-current="page"' : "") + '><svg viewBox="0 0 24 24">' + svg + '</svg>' + l + '</button>').join("");
}

/* ---------- HOME: Today's Chapter (v8 Full-Bleed Editorial Journey) ---------- */
function homeView(){
  const date = S.date, ci = S.checkins[date] || {}, v = verdict(date), P = pdata(), g = P.gaps, plan = P.plan, ns = nextSession(plan), ws = weekStat(plan, curWeek()), sk = streak(date);
  const idx = D.player.handicap_index_start, focus = PE().focusOf(P.miss), topMiss = focus[0];
  const inProgress = ns && sDone(ns) > 0;
  const ctaTitle = planOver() ? "Build Next 4-Week Plan" : ns ? (inProgress ? "Continue Today's Session" : "Start Today's Session") : "Week Complete · View Plan";
  const ctaSub = planOver() ? "Refresh priorities from your latest rounds" : ns ? (catT(ns.cat) + " · " + ns.minutes + " min · film + drill + test") : (ws.steps + " of " + ws.totalSteps + " steps done");
  const ctaAct = planOver() ? 'data-a="rebuild" data-v="1"' : ns ? 'data-a="session" data-v="' + esc(ns.key) + '"' : 'data-a="tab" data-v="train"';

  let cueLine = "";
  if (P.mode === "mine" && !P.hasReal){
    cueLine = '<b>Caddie&rsquo;s call:</b> Welcome to Chapter 1. Start today&rsquo;s film &amp; baseline session or log your first round to calibrate your gauges.';
  } else if (topMiss && topMiss.strokes != null){
    cueLine = '<b>Caddie&rsquo;s call:</b> ' + esc(topMiss.title) + ' is costing <b>' + topMiss.strokes.toFixed(1) + ' shots/rd</b> — today&rsquo;s film &amp; 60-min session target that first.';
  } else {
    cueLine = '<b>Caddie&rsquo;s call:</b> Lock in your face-control baseline today and push your weekly ring past 70%.';
  }

  const hero = '<section class="photo-hero bleed">'
    + '<img class="ph-img" src="./images/hero-fairway.jpg" alt="Southern pine fairway at golden hour">'
    + '<div class="ph-scrim"></div><div class="ph-body">'
    + '<div class="ph-top"><span class="ph-eyebrow">Chapter 1 · 23 → 9 Journey</span>'
    + (P.mode === "example" ? '<span class="ph-badge brass">Example data</span>' : '<span class="ph-badge">' + (sk ? sk + 'd streak' : 'Phase 1') + '</span>')
    + '</div>'
    + '<h2 class="ph-title">' + esc(greeting()) + '</h2>'
    + '<div class="traj-grid">' + trajectorySVG(idx, PC().goal_hcp)
    + '<div class="wk-ring-box">' + weekRingSVG(ws.pct, 82) + '<div class="wk-ring-lbl"><b class="num">' + ws.steps + '/' + ws.totalSteps + '</b><span>70% GOAL</span></div></div></div>'
    + '<div class="caddie-cue">' + cueLine + '</div>'
    + '<button class="hero-cta" ' + ctaAct + '><span class="ct-txt"><span class="ct-main">' + esc(ctaTitle) + '</span><span class="ct-sub">' + esc(ctaSub) + '</span></span><span class="ct-ic">' + ARROW + '</span></button>'
    + '</div></section>';

  const featVid = VIDEO_FOR_CAT(topMiss ? topMiss.id : "short_game");
  const filmSec = '<div class="sec-head"><h2>Today&rsquo;s Expert Film</h2><button class="sec-act" data-a="tab" data-v="train">All 10 films ›</button></div>'
    + videoPoster(featVid, {featured:true, foot:true});

  let pillarsCard = "";
  if (P.mode === "mine" && !P.hasReal){
    pillarsCard = '<div class="card empty-card" style="margin-top:14px"><span class="empty-ic">' + svgI("target") + '</span><h2>Light up your 4 game gauges</h2>'
      + '<p>Log your first 18Birdies round or Mevo Gen 2 session to turn these into your real strokes-gained roadmap.</p>'
      + '<div class="grid2"><button class="btn sm" data-a="insopen" data-v="log:round">+ Log Round</button><button class="btn alt sm" data-a="insopen" data-v="log:mevo">+ Mevo Shots</button></div></div>';
  } else {
    pillarsCard = '<div class="card" style="margin-top:14px"><div class="rowb"><h2>Your game vs a 9</h2>' + exTag(P.mode, false) + '</div>'
      + '<div class="pillars">' + g.areas.map(a => {
          const tone = a.sg == null ? "neu" : a.sg >= -0.4 ? "pos" : "neg";
          const lbl = a.sg == null ? "Baseline" : a.sg >= -0.4 ? "On pace" : a.sg >= -1.5 ? "Focus" : "Top leak";
          const pv = VIDEO_FOR_AREA(a.id);
          return '<button class="pillar" data-a="watch" data-v="' + esc(pv.id) + '">' + pillarArcSVG(a.sg, a.pct)
            + '<div class="pillar-v num ' + tone + '">' + fmtSG(a.sg) + '</div>'
            + '<div class="pillar-n">' + esc(AREA_N[a.id]) + '</div>'
            + '<span class="pillar-s ' + tone + '">' + lbl + '</span></button>';
        }).join("") + '</div></div>';
  }

  const att = P.mode === "mine" ? S.v5.attempts : D.practice.example_attempts;
  const anyL2 = PC().challenges.some(c => PE().levelState(c, att[c.id] || []).level >= 2);
  const bestScore = (P.mode === "mine" ? S.ins.rounds : IB().example.rounds).reduce((m, r) => Math.min(m, r.score || 999), 999);
  const medals = [
    ["week", "70% Week", ws.complete ? "Earned" : "7 of 9", ws.complete],
    ["l2", "First L2", anyL2 ? "Earned" : "2 passes", anyL2],
    ["b90", "Break 90", bestScore < 90 ? "Earned" : "Ch. 1", bestScore < 90],
    ["b85", "Break 85", bestScore < 85 ? "Earned" : "Ch. 2", bestScore < 85],
    ["sd", "Single Digit", "Goal 9.0", false]
  ];
  const medalStrip = '<div class="sec"><span class="sec-l">' + svgI("trophy") + 'Clubhouse milestones</span><span>' + medals.filter(m => m[3]).length + ' of 5</span></div>'
    + '<div class="medals">' + medals.map(([k, t, s, on]) => '<div class="medal' + (on ? " earned" : "") + '">' + medalSVG(k, on) + '<b>' + t + '</b><span>' + s + '</span></div>').join("") + '</div>';

  const ciMeta = ciDone(ci) ? (v.color === "green" ? "Ready" : v.color === "yellow" ? "Normal" : "Light") : "2 taps";
  const ciCard = drawer("home_ci", "pulse", "Quick check-in", ciMeta,
    '<div class="small muted" style="margin-bottom:8px">Optional energy &amp; focus check — tunes today&rsquo;s workload.</div>'
    + '<div class="ci-row"><span class="ci-k">Energy</span>' + tri("energy", ci.energy) + '</div>'
    + '<div class="ci-row"><span class="ci-k">Motivation</span>' + tri("motivation", ci.motivation) + '</div>'
    + (ciDone(ci) ? '<div class="small muted" style="margin-top:8px">' + esc(v.text) + '</div>' : ""));

  const nextHandoff = handoffCard(
    "./images/chapter-bay.jpg",
    "Next on your journey",
    "Step into the Practice Studio",
    "Watch expert coaching films & knock out Week " + curWeek() + " sessions",
    "tab", "train"
  );

  return hero + filmSec + pillarsCard + medalStrip + nextHandoff + ciCard;
}

/* ---------- TRAIN: Visual Practice Studio ---------- */
function trainView(){
  const tv = S.v5.tv;
  return '<div class="seg full tvseg" role="group" aria-label="Train view">'
    + '<button data-a="tv" data-v="plan" class="' + (tv !== "drills" ? "on" : "") + '">Weekly Plan</button>'
    + '<button data-a="tv" data-v="drills" class="' + (tv === "drills" ? "on" : "") + '">Drill Library</button></div>'
    + (tv === "drills" ? drillsView() : planTab());
}
function sessRow(s, ns){
  const n = sDone(s), ch = PE().CH(s.steps[2].challenge), dm = drillMeta(s.steps[1].drill), rec = ns && ns.key === s.key, area = CATS()[s.cat].area;
  return '<button class="srow' + (n === 3 ? " done" : "") + (rec ? " rec" : "") + '" data-a="session" data-v="' + esc(s.key) + '">'
    + '<span class="s-art">' + catArtSVG(area, rec) + '</span>'
    + '<span class="smid">' + (rec ? '<span class="tag">Next up</span>' : "") + '<b>' + esc(catT(s.cat)) + '</b><span>' + esc(clean(dm.name)) + ' → ' + esc(ch.name) + '</span>'
    + '<span class="step-bar">' + STEP_K.map(k => '<i class="' + (stepsOf(s)[k] ? "on" : "") + '"></i>').join("") + '</span></span>'
    + '<span class="sr"><b>' + s.minutes + ' min</b><span class="tiny muted">' + n + '/3</span></span></button>';
}
function planTab(){
  const P = pdata(), plan = P.plan, wk = S.v5.view || curWeek(), W = plan.weeks[wk - 1], ws = weekStat(plan, wk), ns = nextSession(plan);
  const doneS = W.sessions.filter(s => sDone(s) === 3).length, pct = Math.round(ws.pct * 100);
  const ctaS = W.sessions.find(s => sDone(s) < 3) || W.sessions[0];
  const f = S.v5.filmF || "all";
  const filtVids = f === "all" ? VIDEOS : VIDEOS.filter(v => v.cat === f);

  const hero = '<section class="photo-hero bleed compact">'
    + '<img class="ph-img" src="./images/chapter-bay.jpg" alt="Home golf practice studio">'
    + '<div class="ph-scrim"></div><div class="ph-body">'
    + '<div class="wk-nav" style="margin-bottom:10px"><button class="wk-arr" data-a="pwk" data-v="-1" ' + (wk <= 1 ? "disabled" : "") + ' aria-label="Previous week">‹</button>'
    + '<div><span class="ph-eyebrow" style="display:block;text-align:center">Chapter 1 · Practice Studio</span><div class="wk-t"><b>Week ' + wk + '</b> of 4</div></div>'
    + '<button class="wk-arr" data-a="pwk" data-v="1" ' + (wk >= 4 ? "disabled" : "") + ' aria-label="Next week">›</button></div>'
    + '<div class="wk-hero-grid">'
    + '<div class="wk-ring-box">' + weekRingSVG(ws.pct, 92) + '<div class="wk-ring-lbl"><b class="num">' + pct + '%</b><span>70% GOAL</span></div></div>'
    + '<div class="wk-stat"><h3>' + ws.steps + ' of ' + ws.totalSteps + ' steps done</h3>'
    + '<p>' + doneS + ' of ' + W.sessions.length + ' sessions complete. Hit <b>' + Math.ceil(ws.totalSteps * (S.v5.pct || 0.7)) + ' of ' + ws.totalSteps + '</b> to lock in the week.</p></div></div>'
    + '<button class="hero-cta" data-a="session" data-v="' + esc(ctaS.key) + '"><span class="ct-txt"><span class="ct-main">' + (sDone(ctaS) > 0 && sDone(ctaS) < 3 ? "Continue " : "Start ") + esc(catT(ctaS.cat)) + '</span><span class="ct-sub">' + ctaS.minutes + ' min · expert film, drill &amp; Mevo test</span></span><span class="ct-ic">' + ARROW + '</span></button>'
    + '</div></section>';

  const filmRoom = '<div class="sec-head"><h2>Expert Film Room</h2><span class="small muted">' + filtVids.length + ' videos</span></div>'
    + '<div class="film-filters">'
    + [["all","All"],["tee","Tee"],["approach","Approach"],["short","Short Game"],["putting","Putting"],["strategy","Strategy"]].map(([k, l]) =>
        '<button class="fchip' + (f === k ? " on" : "") + '" data-a="filmf" data-v="' + k + '">' + l + '</button>'
      ).join("") + '</div>'
    + '<div class="film-carousel">' + filtVids.map(v => videoPoster(v, {foot:false})).join("") + '</div>';

  const list = '<div class="card" style="margin-top:8px"><div class="rowb"><h2>Week ' + wk + ' sessions</h2>' + exTag(P.mode, false) + '</div>'
    + W.sessions.map(s => sessRow(s, ns)).join("") + '</div>';

  const nextHandoff = handoffCard(
    "./images/chapter-clubhouse.jpg",
    "Prove it on Mevo Gen 2",
    "Lock In Your New Skill",
    "Take a scored L1–L5 challenge to move your Practice Index toward 9.0",
    "tab", "lab"
  );

  const prefs = drawer("plan_prefs", "sliders", "Schedule settings", S.v5.spw + "/wk · " + S.v5.min + " min",
    '<div class="small muted" style="margin-bottom:8px">Tune sessions per week and duration — your 70% completion goal updates automatically.</div>'
    + '<div class="rowb" style="margin:6px 0"><span class="small">Sessions / week</span>' + seg("spw", S.v5.spw, [[2,"2"],[3,"3"],[4,"4"],[5,"5"]]) + '</div>'
    + '<div class="rowb" style="margin:8px 0"><span class="small">Session length</span>' + seg("smin", S.v5.min, [[30,"30m"],[45,"45m"],[60,"60m"],[90,"90m"]]) + '</div>'
    + '<button class="btn alt sm" style="margin-top:8px" data-a="rebuild" data-v="1">Rebuild 4-week plan from today</button>');

  return hero + filmRoom + list + nextHandoff + prefs;
}

/* ---------- Drills Library ---------- */
const defReps = id => id === "AS01" ? 5 : id === "WG01" ? 6 : id === "PT02" ? 20 : id === "PT01" ? 9 : 10;
const repUnit = id => (id === "WG01" || id === "PT01" || id === "PT02") ? "putts" : "reps";
const DKIND = d => CD.kindFor(d);
const DRILL_F = {
  feat: d => forYou().includes(d.id),
  driver: d => ["driver","speed","face"].includes(DKIND(d)),
  irons: d => ["strike","path","pathHook"].includes(DKIND(d)),
  putt: d => ["read","lag","mirror"].includes(DKIND(d)),
  sticks: d => (d.equipment || []).includes("alignment_sticks"),
  all: () => true
};
function forYou(){
  const P = pdata(), out = [];
  PE().focusOf(P.miss).concat(P.miss.categories).forEach(c => c.drills.forEach(id => { if (!out.includes(id)) out.push(id); }));
  return out.length ? out : FEAT;
}
function drillCard(d){
  const logs = logsFor(d.id), k = DKIND(d);
  return '<button class="dcard" data-a="drill" data-v="' + esc(d.id) + '">'
    + '<span class="dic">' + CD.glyph(k) + '</span>'
    + '<span class="dcard-b"><b>' + esc(clean(d.drill_name)) + '</b><span>' + esc(d.fault_name) + '</span></span>'
    + (logs.length ? '<span class="pill g">✓ ' + logs.length + '</span>' : '<span class="chev">›</span>') + '</button>';
}
function drillsView(){
  const q = S.drillQ.trim().toLowerCase(), fn = DRILL_F[S.drillF] || DRILL_F.all;
  const list = D.drills.filter(d => fn(d) && (!q || (d.drill_name + " " + d.fault_name + " " + d.id).toLowerCase().includes(q)));
  const tabs = [["feat","For you"],["driver","Driver"],["irons","Irons"],["putt","Putting"],["sticks","Sticks"],["all","All (" + D.drills.length + ")"]];
  return '<div class="search-wrap"><input id="dq" type="search" value="' + esc(S.drillQ) + '" placeholder="Search drills or misses..." aria-label="Search drills"></div>'
    + '<div class="chips">' + tabs.map(([id, l]) => '<button data-a="drillf" data-v="' + id + '" class="' + (S.drillF === id ? "on" : "") + '">' + l + '</button>').join("") + '</div>'
    + '<div class="card list-card" style="padding-top:6px">'
    + (list.length ? list.map(d => drillCard(d)).join("") : '<div class="small muted" style="padding:16px 0">No drills match that filter.</div>')
    + '</div>';
}

/* ---------- Guided Session Sheet ---------- */
function sessionSheet(key){
  const P = pdata(), s = findSession(P.plan, key);
  if (!s) return '<div class="bar"><button data-a="close" aria-label="Back">‹ Back</button><b>Session</b></div><div class="body"><div class="card muted">This session is no longer in your plan.</div></div>';
  const st = stepsOf(s), n = sDone(s), d = drillById(s.steps[1].drill), ch = PE().CH(s.steps[2].challenge), ls = PE().levelState(ch, S.v5.attempts[ch.id] || []);
  const mins = s.steps.filter(x => st[x.kind]).reduce((a, x) => a + x.min, 0), nextK = STEP_K.find(k => !st[k]), pct = Math.round(n / 3 * 100);
  const hero = '<div class="card fhero">' + TOPO + '<div class="sh-top"><div class="sh-l"><span class="eyebrow">' + esc(AREA_N[CATS()[s.cat].area]) + ' · Week ' + s.week + '</span><h2>' + esc(catT(s.cat)) + '</h2><div class="sh-sub">' + esc(catS(s.cat)) + ' · ' + s.minutes + ' min</div></div>'
    + '<div class="sh-ring">' + ring(pct, 64, true) + '<b>' + pct + '%</b></div></div>'
    + '<div class="sh-foot"><span class="pill dk">' + mins + ' of ' + s.minutes + ' min</span><span class="pill dk">' + (n === 3 ? "✓ Session done" : n + "/3 steps") + '</span></div></div>';
  const step = (k, i, title, sub, btn) => '<div class="pstep ' + (st[k] ? "done" : nextK === k ? "cur" : "") + '"><span class="pdot">' + (st[k] ? "✓" : (i + 1)) + '</span><div class="pcard"><div class="rowb"><b>' + title + '</b><span class="pill">' + s.steps[i].min + ' min</span></div><div class="pc-sub">' + sub + '</div>' + btn + '</div></div>';
  const path = '<div class="sec"><span class="sec-l">Session path</span></div><div class="ppath">'
    + step("warmup", 0, "Warm-up", "Mobility 2 min · 5 half swings · 5 full", '<button class="btn sm ' + (st.warmup ? "alt" : "") + '" data-a="stepdone" data-v="warmup">' + (st.warmup ? "Done ✓" : "Mark done") + '</button>')
    + step("technique", 1, "Technique drill", esc(clean(d ? d.drill_name : String(s.steps[1].drill))), '<button class="btn sm ' + (st.technique ? "alt" : "") + '" data-a="sdrill" data-v="' + esc(s.steps[1].drill) + '">' + (st.technique ? "Logged ✓ · view demo" : "Open drill demo") + '</button>')
    + step("challenge", 2, "Scored challenge", esc(ch.name) + ' · L' + ls.level + ' target ' + ls.target + '/' + ch.max + (ch.src === "mevo" ? " · Mevo" : ""), '<button class="btn sm ' + (st.challenge ? "alt" : "") + '" data-a="schal" data-v="' + ch.id + '">' + (st.challenge && ls.last != null ? "Scored ✓ · " + ls.last + "/" + ch.max : "Start challenge") + '</button>')
    + '</div>';
  const bar = nextK
    ? '<div class="cta-bar"><div class="nx"><span>Next step</span><b>' + STEP_T[nextK] + '</b></div><button class="btn" data-a="snext" data-v="' + nextK + '">Continue</button></div>'
    : '<div class="cta-bar"><div class="nx"><span>Session</span><b>Complete ✓</b></div><button class="btn" data-a="close">Done</button></div>';
  return '<div class="bar"><button data-a="close" aria-label="Back">‹ Back</button><b>Session · Week ' + s.week + '</b></div><div class="body">' + hero + path + '</div>' + bar;
}

/* ---------- Drill Demo Sheet ---------- */
const PLAY_I = '<svg class="i-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg><svg class="i-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12-7.5z"/></svg>';
const REPLAY_I = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4h4"/></svg>';
function matchFor(id){ const P = pdata(), c = P.miss.categories.find(c => c.drills.includes(id)); return c ? {c, mode: P.mode} : null; }
function drillSheet(id){
  const d = drillById(id); if (!d) return "";
  const logs = logsFor(id), unit = repUnit(id), reps = S.sheetReps ?? defReps(id), k = DKIND(d), sc = CD.scene(k), m = matchFor(id);
  const tot = logs.reduce((a, l) => a + l.reps, 0), fromS = S.ctx && S.ctx.session;
  return '<div class="bar"><button data-a="close" aria-label="Back">‹ Back</button><b>Drill Demo</b>' + (logs.length ? '<span class="done">✓ ' + logs.length + ' logged</span>' : "") + '</div><div class="body">'
    + '<div class="card fhero demo" id="demo">' + TOPO + '<div class="rowb"><span class="eyebrow">' + esc(sc.label) + ' · lefty</span><span class="dview">' + esc(sc.view) + '</span></div>'
    + '<div class="demo-stage">' + CD.svg(k) + '</div>'
    + '<div class="demo-ctl"><button class="dplay" data-a="demo" data-v="play" data-demo="play" aria-label="Pause">' + PLAY_I + '</button>'
    + '<div class="dsteps">' + sc.steps.map((s, i) => '<button data-a="demo" data-v="step' + i + '" data-step="' + i + '" aria-label="Step ' + (i + 1) + '">' + (i + 1) + '</button>').join("") + '</div>'
    + '<button class="dreplay" data-a="demo" data-v="replay" data-demo="replay" aria-label="Replay">' + REPLAY_I + '</button></div>'
    + '<div class="demo-cap">' + esc(sc.steps[0]) + '</div></div>'
    + '<h2 class="dh-title">' + esc(clean(d.drill_name)) + '</h2>'
    + '<div class="dh-sub">' + esc(d.fault_name) + (d.cue_phrase ? ' · Cue: “' + esc(d.cue_phrase) + '”' : "") + '</div>'
    + '<div class="card why-card"><div class="why-h"><span>Why this drill</span>' + (m ? exTag(m.mode, false) : "") + '</div>'
    + '<p>' + esc(whyFor(d)) + '</p>'
    + (m ? '<div class="why-match">Matched miss: ' + esc(m.c.title) + ' · ' + esc(m.c.sub) + (m.c.strokes != null ? ' (' + MINUS + m.c.strokes.toFixed(1) + ' shots/rd)' : '') + '</div>' : "") + '</div>'
    + '<div class="card">' + stepsFor(d).map((s, i) => '<div class="ms"><span class="msn">0' + (i + 1) + '</span><span>' + esc(s) + '</span></div>').join("")
    + (d.id === "WG01" ? '<div class="rule">Practice green only · Rule 4.3a</div>' : "") + '</div>'
    + (logs.length ? '<div class="tiny muted" style="padding:0 4px">✓ ' + logs.length + ' session' + (logs.length > 1 ? "s" : "") + ' · ' + tot + ' ' + unit + ' · last ' + short(logs[logs.length - 1].date) + '</div>' : "")
    + '</div><div class="cta-bar"><div class="stepper"><button data-a="reps" data-v="-1" aria-label="Fewer">−</button><span>' + reps + '</span><button data-a="reps" data-v="1" aria-label="More">+</button></div>'
    + '<button class="btn" data-a="logdrill" data-v="' + esc(id) + '"><span>' + (fromS ? "Log & return to session" : 'Log ' + reps + ' ' + unit) + '</span></button></div>';
}

/* ---------- Scored Challenge Sheet ---------- */
const CLUBN = {Dr:"driver", "7i":"7-iron", wedge:"wedge"};
function chalShots(ch){ const W = PC().wedges;
  const pool = S.ins.shots.filter(s => s.club && (ch.club === "wedge" ? W.includes(s.club) : s.club === ch.club) && s.carry && !s.calibration && (ch.rule === "ladder" || s.lateral_ss != null));
  return pool.slice(-ch.balls); }
function chalPlot(ch, res){
  const W = 326, H = ch.rule === "ladder" ? 150 : 170, L = 10, R = 10, T = 12, B = 26, pw = W - L - R, ph = H - T - B, cx = L + pw / 2;
  if (ch.rule === "ladder"){
    const rows = ch.distances, xm = 15, X = e => cx + Math.max(-xm, Math.min(xm, e)) / xm * (pw / 2 - 30), rh = ph / rows.length;
    let g = '<rect x="' + (X(-res.outer)).toFixed(1) + '" y="' + T + '" width="' + (X(res.outer) - X(-res.outer)).toFixed(1) + '" height="' + ph + '" class="b2"/><rect x="' + (X(-res.inner)).toFixed(1) + '" y="' + T + '" width="' + (X(res.inner) - X(-res.inner)).toFixed(1) + '" height="' + ph + '" class="b1"/>'
      + '<line x1="' + cx + '" x2="' + cx + '" y1="' + T + '" y2="' + (T + ph) + '" class="tl"/>';
    rows.forEach((t, i) => { g += '<text x="' + (L + 2) + '" y="' + (T + rh * i + rh / 2 + 4).toFixed(1) + '" class="rl">' + t + '</text>'; });
    res.shots.forEach((s, j) => { const i = rows.indexOf(s.target), y = T + rh * i + rh / 2 + ((j / rows.length | 0) - 1) * 9;
      g += '<circle cx="' + X(s.carry - s.target).toFixed(1) + '" cy="' + y.toFixed(1) + '" r="5" class="' + (s.pts === 2 ? "hit" : s.pts === 1 ? "near" : "miss") + '"/>'; });
    g += '<text x="' + (L + 30) + '" y="' + (H - 8) + '" class="ax">short</text><text x="' + (W - R) + '" y="' + (H - 8) + '" text-anchor="end" class="ax">long</text>';
    return '<div class="cplot"><svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="Wedge ladder carries vs targets">' + g + '</svg></div>';
  }
  const lats = res.shots.map(s => Math.abs(s.lat)), xm = Math.max(ch.window_yd[0] + 5, Math.max.apply(null, lats.concat([0])) + 4);
  const cs = res.shots.map(s => s.carry), c0 = Math.min.apply(null, cs) - 8, c1 = Math.max.apply(null, cs) + 8;
  const X = lat => cx - lat / xm * (pw / 2), Y = c => T + ph - (c - c0) / Math.max(1, c1 - c0) * ph;
  let g = '<rect x="' + X(res.window).toFixed(1) + '" y="' + T + '" width="' + (X(-res.window) - X(res.window)).toFixed(1) + '" height="' + ph + '" class="b1"/>';
  if (ch.rule === "box") g += '<rect x="' + X(res.window).toFixed(1) + '" y="' + Y(res.stock + res.depth).toFixed(1) + '" width="' + (X(-res.window) - X(res.window)).toFixed(1) + '" height="' + (Y(res.stock - res.depth) - Y(res.stock + res.depth)).toFixed(1) + '" class="bx"/>';
  g += '<line x1="' + cx + '" x2="' + cx + '" y1="' + T + '" y2="' + (T + ph) + '" class="tl"/>';
  res.shots.forEach(s => { g += '<circle cx="' + X(s.lat).toFixed(1) + '" cy="' + Y(s.carry).toFixed(1) + '" r="5" class="' + (s.pts ? "hit" : "miss") + '"/>'; });
  g += '<text x="' + L + '" y="' + (H - 8) + '" class="ax">← Left · slice side</text><text x="' + (W - R) + '" y="' + (H - 8) + '" text-anchor="end" class="ax">hook side · Right →</text>';
  return '<div class="cplot"><svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="Shots vs the scoring window, lefty view">' + g + '</svg></div>';
}
function benchBar(ch, score){
  const mx = ch.max, X = v => (Math.max(0, Math.min(mx, v)) / mx * 100).toFixed(1), H = PE().BENCH_HCP;
  return '<div class="bbar"><div class="bt"><i style="width:' + (score == null ? 0 : X(score)) + '%"></i></div>'
   + ch.bench.map((b, i) => '<span class="bk' + (H[i] === PC().goal_hcp ? " goal" : "") + '" style="left:' + X(b) + '%"><em></em>' + (H[i] === 0 ? "Scr" : H[i]) + '</span>').join("") + '</div>';
}

function challengeSheet(id){
  const ch = PE().CH(id); if (!ch) return "";
  const at = S.v5.attempts[id] || [], ls = PE().levelState(ch, at), lv = ls.level, isM = ch.src === "mevo", src = isM ? (S.v5.src[id] || "mevo") : "manual";
  const d = insData(), prev = !!S.v5.preview[id] || (isM && src === "mevo" && !chalShots(ch).length && d.mode === "example");
  let res = null;
  if (src === "mevo") res = PE().scoreMevo(ch, prev ? IB().example.shots : chalShots(ch), lv);
  const man = S.v5.chalScore[id] != null ? S.v5.chalScore[id] : 0, score = src === "mevo" ? (res.n ? res.score : null) : man, pl = PE().playsLike(ch, score);
  const hero = '<div class="card fhero">' + TOPO + '<div class="rowb"><span class="eyebrow">' + esc(AREA_N[ch.area]) + ' · ' + (isM ? "Mevo-scored" : "Manual score") + '</span><span class="lvbadge">L' + lv + '</span></div>'
    + '<h2 class="ch-t">' + esc(ch.name) + '</h2><div class="ch-how">' + esc(ch.how) + '</div>'
    + '<div class="lvl-ladder">' + [1,2,3,4,5].map(i => '<div class="lstep ' + (i < lv ? "done" : i === lv ? "cur" : "") + '"><i></i><span>L' + i + '</span><b>' + ch.target[i - 1] + '</b></div>').join("") + '</div>'
    + '<div class="tiles dk"><div><b>' + ls.target + '<small>/' + ch.max + '</small></b><span>L' + lv + ' target</span></div><div><b>' + (ls.pb == null ? "–" : ls.pb) + '</b><span>PB</span></div><div><b>' + ls.passes + '<small>/' + ls.need + '</small></b><span>passes to L' + Math.min(5, lv + 1) + '</span></div></div></div>';
  const segM = isM ? '<div class="seg full tvseg" role="group" aria-label="Score source">' + [["mevo","From Mevo"],["manual","Manual"]].map(([v, l]) => '<button data-a="chsrc" data-v="' + v + '" class="' + (src === v ? "on" : "") + '">' + l + '</button>').join("") + '</div>' : "";
  let body = "";
  if (src === "mevo"){
    body = res.n
      ? '<div class="card"><div class="rowb"><h2>' + (prev ? "Example Mevo card" : "Latest Mevo shots") + '</h2>' + (prev ? '<span class="pill ex">Example data</span>' : '<span class="pill g">' + res.n + '/' + ch.balls + ' shots</span>') + '</div>'
        + chalPlot(ch, res)
        + '<div class="ch-score"><b>' + res.score + '</b><span>/' + ch.max + ' ' + esc(ch.unit) + (res.window ? ' · ±' + res.window + ' yd' : '') + (res.depth ? ' · ±' + res.depth + ' yd of ' + Math.round(res.stock) : '') + '</span></div>'
        + (prev ? '<div class="grid2" style="margin-top:12px"><button class="btn sm" data-a="insopen" data-v="log:mevo">+ Add Mevo Shots</button><button class="btn line sm" data-a="chsrc" data-v="manual">Score Manually</button></div>' : "") + '</div>'
      : '<div class="card empty-card"><span class="empty-ic">' + svgI("target") + '</span><h2>No ' + esc(CLUBN[ch.club] || ch.club) + ' Mevo shots yet</h2>'
        + '<p>Add your Mevo Gen 2 shots to auto-score this card, or switch to Manual scoring.</p>'
        + '<div class="grid2"><button class="btn sm" data-a="insopen" data-v="log:mevo">+ Mevo Shots</button><button class="btn line sm" data-a="chprev">View Example</button></div></div>';
  } else {
    body = '<div class="card"><div class="rowb"><h2>Your score</h2><span class="tiny muted">' + ch.balls + ' balls</span></div>'
      + '<div class="bigstep"><button data-a="chsc" data-v="-1" aria-label="Minus one">−</button>'
      + '<div class="bs-v"><b id="chv">' + man + '</b><span>/' + ch.max + ' ' + esc(ch.unit) + '</span></div>'
      + '<button data-a="chsc" data-v="1" aria-label="Plus one">+</button></div>'
      + '<input type="range" min="0" max="' + ch.max + '" value="' + man + '" data-a="chslider" aria-label="Score"></div>';
  }
  const bench = '<div class="card"><div class="rowb"><h2>Plays like</h2><b style="color:var(--pine)">' + (pl == null ? "–" : (pl === 0 ? "Scratch" : pl.toFixed(1) + " hcp")) + '</b></div>' + benchBar(ch, score) + '<div class="tiny muted">Caddie targets: 25 · 15 · 9 · scratch</div></div>';
  const hist = at.length ? '<div class="card"><div class="rowb"><h2>Recent attempts</h2><span class="tiny muted">avg ' + ls.avg5 + '</span></div><div class="hbars">'
    + at.slice(-8).map(a => '<i class="' + (a.score >= ch.target[(a.level || 1) - 1] ? "ok" : "") + '" style="height:' + Math.max(18, Math.round(a.score / ch.max * 72)) + 'px"><span>' + a.score + '</span></i>').join("") + '</div></div>' : "";
  const canSave = score != null && !(src === "mevo" && prev);
  const bar = '<div class="cta-bar"><div class="cb-s"><span>Score</span><b>' + (score == null ? "–" : score) + '<small>/' + ch.max + '</small></b></div><button class="btn" data-a="chsave" ' + (canSave ? "" : "disabled") + '>' + (src === "mevo" && prev ? "Example preview" : "Save score") + '</button></div>';
  return '<div class="bar"><button data-a="close" aria-label="Back">‹ Back</button><b>Challenge</b></div><div class="body">' + hero + segM + body + bench + hist + '</div>' + bar;
}

/* ---------- ROUND: Play Your Chapter (v8 Full-Bleed Fairway Hero) ---------- */
function cuesView(){
  const R = S.round, cid = R.course || S.course, c = D.courses[cid], done = R.hole > 18, hn = Math.min(R.hole, 18), hole = c.holes[hn - 1];
  const P = pdata(), topMiss = PE().focusOf(P.miss)[0], cueVid = VIDEO_FOR_CAT(topMiss ? topMiss.id : "tee_left");
  const good = S.flow, act = R.taps.filter(t => !t.undone), last = act[act.length - 1];
  const byHole = {}; act.forEach(t => byHole[t.hole] = t.tap);
  const cls = t => t === "Good" ? "g" : t === "Blow-up" ? "r" : t ? "y" : "";
  const track = Array.from({length:18}, (_, i) => '<i class="' + (cls(byHole[i + 1]) || (!done && i + 1 === hn ? "cur" : "")) + '"></i>').join("");
  const side = t => t === "Left" ? " (slice side)" : t === "Right" ? " (hook side)" : "";
  const locked = act.length > 0;
  const gCnt = act.filter(t => t.tap === "Good").length, bCnt = act.filter(t => t.tap === "Blow-up").length;

  const hero = '<section class="photo-hero bleed compact">'
    + '<img class="ph-img" src="./images/hero-fairway.jpg" alt="Beau Chene fairway">'
    + '<div class="ph-scrim"></div><div class="ph-body">'
    + '<div class="hole-top"><span class="eyebrow">' + esc(c.short) + ' · White tees</span>'
    + '<div class="seg dk" role="group" aria-label="Course"><button data-a="course" data-v="beau_chene_magnolia" class="' + (cid.includes("magnolia") ? "on" : "") + '" ' + (locked ? "disabled" : "") + '>Magnolia</button><button data-a="course" data-v="beau_chene_oak" class="' + (cid.includes("oak") ? "on" : "") + '" ' + (locked ? "disabled" : "") + '>Oak</button></div></div>'
    + '<div class="hole-main"><div class="hn"><small>HOLE</small>' + hn + '</div>'
    + '<div class="hole-facts"><div><b>' + hole.par + '</b><span>PAR</span></div><div><b>' + hole.yards.White + '</b><span>YDS</span></div><div><b>' + hole.hcp + '</b><span>HCP</span></div></div></div>'
    + '<div class="track18" aria-label="Holes tapped">' + track + '</div>'
    + '<div class="lasttap"><span>' + (done ? "<b>Round complete</b>" : last ? 'Hole ' + last.hole + ': <b>' + esc(last.tap) + '</b>' + side(last.tap) : "Tap tee ball result") + '</span><span>' + act.length + '/18</span></div>'
    + '</div></section>';

  const preCue = '<div class="round-cue"><div><div class="rc-k">Chapter 1 · On-Course Feel Cue</div>'
    + '<div class="rc-v">' + (topMiss ? esc(topMiss.title) + ': ' + esc(cueVid.cue) : 'Start it through your right-of-target window and commit.') + '</div></div>'
    + '<button class="rc-btn" data-a="watch" data-v="' + esc(cueVid.id) + '">Watch Film</button></div>';

  const pad = '<div class="bigtaps">'
    + '<button class="good" data-a="hole" data-v="Good">Good<small>in play</small></button>'
    + '<button data-a="hole" data-v="Left"><span class="ar">←</span>Left<small>slice side</small></button>'
    + '<button data-a="hole" data-v="Right"><span class="ar">→</span>Right<small>hook side</small></button>'
    + '<button data-a="hole" data-v="Short"><span class="ar">↓</span>Short<small>came up short</small></button>'
    + '<button class="blow" data-a="hole" data-v="Blow-up">Blow-up<small>double +</small></button></div>'
    + '<div class="pillbar"><button data-a="hole" data-v="Undo">↶ Undo</button><button class="' + (R.quiet ? "on" : "") + '" data-a="hole" data-v="Quiet" aria-pressed="' + R.quiet + '">' + (R.quiet ? "Quiet on" : "Quiet") + '</button><button data-a="newround">New round</button></div>';

  const logCard = act.length
    ? '<div class="card" style="padding:14px 16px"><div class="rowb"><span class="small muted">Live round pulse</span><button class="btn line sm" data-a="insopen" data-v="log:round" style="min-height:30px;padding:4px 10px;font-size:12px">+ Full Scorecard</button></div><div class="tiles" style="margin-top:10px"><div><b>' + gCnt + '</b><span>in play</span></div><div><b>' + (act.length - gCnt - bCnt) + '</b><span>misses</span></div><div><b style="color:var(--crimson)">' + bCnt + '</b><span>blow-ups</span></div></div></div>'
    : '<div class="card" style="padding:14px 16px"><div class="rowb"><div><b style="font-size:14.5px">Finished an 18Birdies round?</b><div class="tiny muted">Log totals to update Strokes Gained &amp; priorities.</div></div><button class="btn sm nowrap" data-a="insopen" data-v="log:round">+ Log</button></div></div>';

  const nextHandoff = handoffCard(
    "./images/chapter-putting.jpg",
    "Read the story",
    "See How This Round Moved Your Line",
    "Inspect Strokes Gained, lefty dispersion & your #1 video fix",
    "tab", "insights"
  );

  const shadow = drawer("shadow", "log", "Shadow log", R.shadow.length ? R.shadow.length + " cues" : "",
     R.shadow.length ? '<ul class="log">' + R.shadow.slice(-5).reverse().map(s => '<li>' + esc(s) + '</li>').join("") + '</ul>' : '<div class="small muted">No shadow cues triggered yet.</div>');
  const feel = drawer("feel", "feel", "Log a feel", S.feels.length ? S.feels.length + " saved" : "",
     '<div class="grid2"><select id="fclub" aria-label="Club"><option>7-iron</option><option>Driver</option><option>3-wood</option><option>PW</option><option>Putter</option></select>'
   + '<select id="fres" aria-label="Result"><option>Good</option><option>Neutral</option><option>Miss</option></select></div>'
   + '<textarea id="ftext" rows="2" placeholder="e.g. hands soft through the ball" style="margin-top:8px"></textarea>'
   + '<button class="btn full sm" style="margin-top:8px" data-a="logfeel">Save feel</button>'
   + (S.feels.length ? '<ul class="log">' + S.feels.slice(-3).reverse().map(f => '<li><b>' + esc(f.club) + '</b> · ' + esc(f.res) + ' · “' + esc(f.text) + '”</li>').join("") + '</ul>' : ""));

  return hero + preCue + pad + logCard + nextHandoff + shadow + feel;
}

function activeStreakGood(){ let n = 0; for (const t of S.round.taps.filter(t => !t.undone).reverse()){ if (t.tap === "Good") n++; else break; } return n; }

/* ---------- STATS: Diverging SG + Stylized Fairway Dispersion + Smart Bag ---------- */
const DISP_COL = ["#0F3223", "#C89A3E"];
function dispClubs(avail){
  const cur = (S.ins.disp || []).filter(c => avail.includes(c));
  if (cur.length) return cur.slice(0, 2);
  const pref = ["Dr","3W","7i","5i","9i","PW"].filter(c => avail.includes(c));
  return pref.length ? pref.slice(0, 2) : avail.slice(0, 2);
}
function ellPath(e, X, Y){
  const pts = [], ct = Math.cos(e.theta), st = Math.sin(e.theta);
  for (let i = 0; i < 48; i++){
    const t = i / 48 * 2 * Math.PI, u = e.a * Math.cos(t), w = e.b * Math.sin(t);
    pts.push([e.cx + u * ct - w * st, e.cy + u * st + w * ct]);
  }
  return "M" + pts.map(p => X(p[0]).toFixed(1) + " " + Y(p[1]).toFixed(1)).join("L") + "Z";
}
function fairwayDispPlot(d, res){
  const disp = CI.dispersion(d.shots, IB().constants), avail = Object.keys(disp);
  if (!avail.length) return '<div class="plot-empty"><div class="small muted">Add Mevo Gen 2 shots to plot your lefty fairway dispersion.</div></div>';
  const sel = dispClubs(avail), W = 330, H = 250, L = 38, R = 10, T = 12, B = 40, pw = W - L - R, ph = H - T - B, cx = L + pw / 2;
  const sm = Object.fromEntries(res.smart_distances.clubs.map(c => [c.club, c]));
  const pts = sel.map(c => d.shots.filter(s => s.club === c && s.carry && s.lateral_ss != null && !s.calibration));
  let xm = 25, y0 = 1e9, y1 = -1e9;
  sel.forEach((c, i) => {
    const e = disp[c].ellipse;
    pts[i].forEach(s => { xm = Math.max(xm, Math.abs(s.lateral_ss)); y0 = Math.min(y0, s.carry); y1 = Math.max(y1, s.carry); });
    if (e){
      const ex = Math.hypot(e.a * Math.cos(e.theta), e.b * Math.sin(e.theta)), ey = Math.hypot(e.a * Math.sin(e.theta), e.b * Math.cos(e.theta));
      xm = Math.max(xm, Math.abs(e.cx) + ex); y0 = Math.min(y0, e.cy - ey); y1 = Math.max(y1, e.cy + ey);
    }
  });
  xm = Math.ceil((xm + 3) / 5) * 5; y0 = Math.floor((y0 - 4) / 10) * 10; y1 = Math.ceil((y1 + 4) / 10) * 10;
  const X = x => cx - x / xm * (pw / 2), Y = y => T + ph - (y - y0) / Math.max(10, y1 - y0) * ph;
  const step = (y1 - y0) <= 60 ? 10 : (y1 - y0) <= 120 ? 20 : 50, ticks = [];
  for (let t = y0; t <= y1; t += step) ticks.push(t);
  if (ticks[ticks.length - 1] !== y1) ticks.push(y1);

  let stripes = "";
  const nS = 6, sw = pw / nS;
  for (let i = 0; i < nS; i++) stripes += '<rect x="' + (L + i * sw).toFixed(1) + '" y="' + T + '" width="' + sw.toFixed(1) + '" height="' + ph + '" fill="' + (i % 2 ? "#DCEBDD" : "#E7F2E8") + '"/>';
  const grid = ticks.map(t => '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(t).toFixed(1) + '" y2="' + Y(t).toFixed(1) + '" class="gl"/><text x="' + (L - 5) + '" y="' + (Y(t) + 3.5).toFixed(1) + '" text-anchor="end" class="tk">' + t + '</text>').join("");
  const green = '<ellipse cx="' + cx + '" cy="' + (T + 13) + '" rx="26" ry="7.5" fill="#B6D8BE" stroke="#1D7A4C" stroke-width="1" opacity=".8"/>'
    + '<line x1="' + cx + '" y1="' + (T + 13) + '" x2="' + cx + '" y2="' + (T + 2) + '" stroke="#C89A3E" stroke-width="1.6"/>'
    + '<path d="M' + cx + ' ' + (T + 2) + ' l8 3 -8 3 z" fill="#C89A3E"/>';

  const layers = sel.map((c, i) => {
    const col = DISP_COL[i], e = disp[c].ellipse;
    return '<g>' + (e ? '<path d="' + ellPath(e, X, Y) + '" fill="' + col + '" fill-opacity=".16" stroke="' + col + '" stroke-width="1.8"/>' : "")
      + pts[i].map(s => '<circle cx="' + X(s.lateral_ss).toFixed(1) + '" cy="' + Y(s.carry).toFixed(1) + '" r="3.4" fill="' + col + '" stroke="#fff" stroke-width="1.1"/>').join("") + '</g>';
  }).join("");
  const legend = sel.map((c, i) => '<span class="lg"><i style="background:' + DISP_COL[i] + '"></i>' + esc(c) + ' · ' + (sm[c] ? Math.round(sm[c].carry_raw) : "–") + ' yd</span>').join("");
  const chips = '<div class="chips-c">' + avail.map(c => {
    const i = sel.indexOf(c);
    return '<button data-a="insdisp" data-v="' + esc(c) + '" class="' + (i >= 0 ? "on" : "") + '" ' + (i >= 0 ? 'style="background:' + DISP_COL[i] + ';border-color:' + DISP_COL[i] + ';color:#fff"' : "") + '>' + esc(c) + '</button>';
  }).join("") + '</div>';
  return chips + '<div class="plot"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Left-handed 2D fairway shot dispersion">'
    + '<clipPath id="fc"><rect x="' + L + '" y="' + T + '" width="' + pw + '" height="' + ph + '" rx="8"/></clipPath>'
    + '<g clip-path="url(#fc)">' + stripes + grid + green + '<line x1="' + cx + '" x2="' + cx + '" y1="' + T + '" y2="' + (T + ph) + '" class="tgt"/>' + layers + '</g>'
    + '<text x="11" y="' + (T + ph / 2) + '" transform="rotate(-90 11 ' + (T + ph / 2) + ')" text-anchor="middle" class="ax">Carry (yd)</text>'
    + '<text x="' + L + '" y="' + (H - 16) + '" class="ax">← Slice (Left)</text>'
    + '<text x="' + (W - R) + '" y="' + (H - 16) + '" text-anchor="end" class="ax">Hook (Right) →</text>'
    + '<text x="' + cx + '" y="' + (H - 3) + '" text-anchor="middle" class="ax2">±' + xm + ' yd offline · 1.5σ dispersion</text></svg></div>'
    + '<div class="legend">' + legend + '</div>';
}

function focusCue(k){
  switch(k.id){
    case "three_putts": return ["Putting lag speed", "Averaging " + k.stat.you.toFixed(1) + " three-putts/rd vs " + k.stat.bench + " target."];
    case "short_game": return ["Up-and-downs", "Getting up & down " + k.stat.you + "% vs " + k.stat.bench + "% benchmark."];
    case "greens": return ["Approach greens", "Hitting " + k.stat.you + "% of greens vs " + k.stat.bench + "% benchmark."];
    case "fairways": return ["Fairways off the tee", "Hitting " + k.stat.you + "% of fairways vs " + k.stat.bench + "% benchmark."];
    case "penalties": return ["Tee penalties", "Averaging " + k.stat.you.toFixed(1) + " penalties/rd vs " + k.stat.bench + " benchmark."];
    default: return [k.name, ""];
  }
}

function insSG(d, res){
  const sg = res.strokes_gained, x = S.ins;
  const maxAbs = Math.max(2.5, ...sg.categories.map(c => Math.abs(c.sg || 0)));
  const bars = sg.categories.map(c => {
    const v = c.sg, w = v == null ? 0 : Math.min(50, Math.abs(v) / maxAbs * 50);
    const fill = v == null ? "" : (v >= 0 ? '<i class="sg-fill pos" style="left:50%;width:' + w.toFixed(1) + '%"></i>' : '<i class="sg-fill neg" style="right:50%;width:' + w.toFixed(1) + '%"></i>');
    const cls = v == null ? "" : v >= 0 ? "pos" : "neg";
    return '<div class="sg-row"><span class="sg-lbl">' + esc(c.name) + '</span><div class="sg-track"><span class="sg-mid"></span>' + fill + '</div><span class="sg-num ' + cls + '">' + sgFmt(v) + '</span></div>';
  }).join("");
  return '<div class="card fhero">' + TOPO + '<div class="rowb"><span class="eyebrow">Strokes gained (est.)</span>' + exTag(d.mode, true) + '</div>'
    + '<div class="sg-hero-top"><div class="sg-total num">' + sgFmt(sg.total) + '<small>shots/rd vs ' + x.target + ' handicap</small></div>'
    + '<div class="seg dk" role="group" aria-label="Target handicap"><button data-a="instarget" data-v="15" class="' + (x.target === 15 ? "on" : "") + '">vs 15</button><button data-a="instarget" data-v="10" class="' + (x.target === 10 ? "on" : "") + '">vs 10</button></div></div>'
    + '<div class="sg-bars">' + bars + '</div></div>';
}

function insOpportunities(d, res){
  const raw = res.opportunities || {};
  const opps = (Array.isArray(raw) ? raw : (raw.top && raw.top.length ? raw.top : raw.leaks || [])).filter(o => o.strokes > 0).slice(0, 3);
  if (!opps.length) return "";
  const vidForLeak = id => {
    if (id === "fairways" || id === "penalties" || id === "driving") return VIDEO_BY_ID("vJK7pQB0B0U");
    if (id === "gir" || id === "approach") return VIDEO_BY_ID("11xNKfS2cD0");
    if (id === "putts" || id === "three_putts" || id === "putting") return VIDEO_BY_ID("KCw6cs6_iik");
    return VIDEO_BY_ID("EgkcnZygGnY");
  };
  return '<div class="sec-head"><h2>Top Leaks → Visual Fix</h2>' + exPill(d) + '</div>'
    + opps.map(o => {
        const v = vidForLeak(o.id);
        return '<div class="leak-fix">'
          + '<div class="lf-top"><div><b>' + esc(o.title || o.id) + '</b><div class="small muted">' + esc((typeof o.stat === 'string' ? o.stat : (focusCue(o) && focusCue(o)[1])) || v.cue) + '</div></div>'
          + '<span class="lf-badge">' + MINUS + Math.abs(o.strokes).toFixed(1) + ' / rd</span></div>'
          + '<button class="lf-video" data-a="watch" data-v="' + esc(v.id) + '">'
          + '<div class="lf-thumb"><img src="' + ytThumb(v.id) + '" alt="' + esc(v.title) + '" loading="lazy"><i>' + PLAY_TRI + '</i></div>'
          + '<div class="lf-info"><div class="lf-vtitle">' + esc(v.title) + '</div>'
          + '<div class="lf-vmeta">' + esc(v.coach) + ' · ' + esc(v.dur) + (v.lefty ? ' · ★ Lefty' : '') + '</div>'
          + '<div class="lf-cta">Watch &amp; fix in Train →</div></div></button></div>';
      }).join("");
}

function insMiss(d, res){
  const m = res.miss_patterns, sc = m.scopes[S.ins.scope] || m.scopes.all;
  const missRows = sc && sc.n ? '<div class="missbar"><i class="ml" style="width:' + sc.left_pct + '%"></i><i class="ms" style="width:' + sc.short_pct + '%"></i><i class="mr" style="width:' + sc.right_pct + '%"></i></div>'
    + '<div class="missleg"><span><b>' + sc.left_pct + '%</b> Left (slice)</span><span><b>' + sc.short_pct + '%</b> Short</span><span><b>' + sc.right_pct + '%</b> Right (hook)</span></div>'
    : '<div class="small muted" style="margin-top:8px">Log a round or tap holes in Round to map miss direction.</div>';
  return '<div class="card"><div class="rowb"><h2>Fairway dispersion (lefty)</h2>' + exTag(d.mode, false) + '</div>' + fairwayDispPlot(d, res) + '</div>'
    + '<div class="card"><div class="rowb"><h2>Miss direction</h2>' + seg("insscope", S.ins.scope, [["all","All"],["tee","Tee"],["app","Approach"]]) + '</div>' + missRows + '</div>';
}

function insDist(d, res){
  const dd = res.smart_distances, C = IB().constants, pm = -C.smart_distance.on_course_buffer_pct;
  const mx = dd.clubs.length ? Math.max(...dd.clubs.map(c => c.carry)) : 250;
  const lr = (l, r) => {
    const net = (l || 0) - (r || 0);
    if (Math.abs(net) < 1) return "Centered";
    return Math.abs(net).toFixed(0) + " yd " + (net > 0 ? "Left (slice)" : "Right (hook)");
  };
  const body = dd.clubs.length ? dd.clubs.map(c => {
    const open = S.ins.openClub === c.club;
    return '<div class="club ' + (open ? "open" : "") + '"><button class="club-h" data-a="insclub" data-v="' + esc(c.club) + '" aria-expanded="' + open + '"><span class="cn">' + esc(c.club) + '</span><span class="cy"><b class="num">' + Math.round(c.carry) + '</b> yd <span class="chev">›</span></span></button>'
      + '<div class="cbar"><i style="width:' + (c.carry / mx * 100).toFixed(1) + '%"></i></div>'
      + (open ? '<div class="club-d"><div><span>Carry</span><b>' + Math.round(c.carry) + ' yd</b></div><div><span>Total</span><b>' + (c.total == null ? "–" : Math.round(c.total) + " yd") + '</b></div><div><span>Avg offline</span><b>' + lr(c.left_yd, c.right_yd) + '</b></div><div><span>Sample</span><b>' + c.n + ' shots</b></div></div>' : "") + '</div>';
  }).join("") : '<div class="small muted" style="margin-top:10px">Add Mevo Gen 2 shots to build your carry bag.</div>';
  return '<div class="card"><div class="rowb"><h2>Smart distances bag</h2>' + seg("insbuf", S.ins.buffer ? "on" : "off", [["off","Mat"],["on","Course " + pm + "%"]]) + '</div>' + body + '</div>';
}

function insightsView(){
  if (!D.insights || !CI) return '<div class="card"><b>Stats data is loading.</b></div>';
  const d = insData(), C = IB().constants, x = S.ins, buf = x.buffer ? C.smart_distance.on_course_buffer_pct : 0;
  const topHero = '<section class="photo-hero bleed compact">'
    + '<img class="ph-img" src="./images/chapter-putting.jpg" alt="Putting green at sunrise">'
    + '<div class="ph-scrim"></div><div class="ph-body">'
    + '<div class="ph-top"><span class="ph-eyebrow">Chapter 1 · Read the Story</span>' + exTag(d.mode, true) + '</div>'
    + '<h2 class="ph-title sm">Where Every Stroke Goes</h2>'
    + '<p class="ph-sub">Strokes gained, left-handed dispersion &amp; exact expert videos to plug your top leaks.</p>'
    + '<div style="display:flex;gap:8px;flex-wrap:wrap">'
    + '<button class="btn sm" style="background:linear-gradient(135deg,#E6C574,#C89A3E);color:#0D2B1E" data-a="insopen" data-v="log:round">+ Log Round</button>'
    + '<button class="btn sm" style="background:rgba(255,255,255,.14);color:#FFFDF8;border:1px solid rgba(255,255,255,.22)" data-a="insopen" data-v="log:mevo">+ Mevo Shots</button>'
    + '</div></div></section>';

  const nextHandoff = handoffCard(
    "./images/chapter-clubhouse.jpg",
    "Validate your progress",
    "Test Your #1 Leak on Mevo",
    "Turn insights into a verified Practice Index level-up in the Lab",
    "tab", "lab"
  );

  if (d.mode === "mine" && !d.hasReal){
    return topHero + '<div class="card empty-card"><span class="empty-ic">' + svgI("target") + '</span><h2>Your real numbers start here</h2>'
      + '<p>Log one 18Birdies round or paste 5 Mevo Gen 2 shots to unlock live strokes gained, lefty dispersion ellipses, and club gapping.</p>'
      + '<button class="btn line sm" data-a="inssrc" data-v="example">Preview with Example data</button></div>' + nextHandoff;
  }
  const res = CI.computeAll(d.rounds, d.taps, d.shots, x.target, buf, C);
  const mine = (d.mode === "mine" && d.hasReal) ? '<div class="card list-card"><div class="rowb"><h2>Logged on this phone</h2></div>'
    + x.rounds.slice().reverse().map(r => '<div class="logrow"><div><b>' + esc(r.date ? short(r.date) : "Round") + ' · ' + esc(SHORTCOURSE(r.course_id)) + '</b><div class="tiny muted">Score ' + r.score + ' · FIR ' + r.fir_hit + '/' + r.fir_total + ' · GIR ' + r.gir_hit + '/' + r.gir_total + ' · ' + r.putts + ' putts</div></div><button class="btn line sm" data-a="insdelround" data-v="' + esc(r.id) + '">Delete</button></div>').join("")
    + (x.shots.length ? '<div class="logrow"><div><b>' + x.shots.length + ' Mevo shots</b><div class="tiny muted">Saved locally</div></div><button class="btn line sm" data-a="insclearshots">Clear</button></div>' : "")
    + '</div>' : "";
  return topHero + insSG(d, res) + insOpportunities(d, res) + insMiss(d, res) + insDist(d, res) + mine + nextHandoff;
}

/* ---------- LAB: Trophy Room, Winding Roadmap & Augusta Clubhouse Leaderboard ---------- */
function labView(){
  const lv = S.v5.labv;
  return '<div class="seg full tvseg" role="group" aria-label="Lab sections">'
    + [["lab","Challenges"],["road","Roadmap"],["board","Scoreboard"]].map(([v, l]) => '<button data-a="labv" data-v="' + v + '" class="' + (lv === v ? "on" : "") + '">' + l + '</button>').join("") + '</div>'
    + (lv === "road" ? planView() : lv === "board" ? boardView() : labMain());
}

function labMain(){
  const P = pdata(), mode = P.mode, att = mode === "mine" ? S.v5.attempts : D.practice.example_attempts, pi = PE().practiceIndex(att);
  const hero = '<section class="photo-hero bleed compact">'
    + '<img class="ph-img" src="./images/chapter-clubhouse.jpg" alt="Southern golf clubhouse overlooking the 18th green">'
    + '<div class="ph-scrim"></div><div class="ph-body">'
    + '<div class="ph-top"><span class="ph-eyebrow">Trophy Room · Practice Index</span>' + exTag(mode, true) + '</div>'
    + '<div class="gauge-wrap">' + practiceGaugeSVG(pi.index, pi.goal)
    + '<div class="gauge-sub">' + (pi.index == null ? "Score a challenge to set your index" : "Target pin at <b>" + pi.goal + ".0 handicap</b>") + '</div></div>'
    + '</div></section>';

  const lvls = '<div class="card list-card"><div class="rowb"><h2>Challenge ladder</h2>' + exTag(mode, false) + '</div>'
    + PC().challenges.map(c => {
        const st = PE().levelState(c, att[c.id] || []), pl = st.n ? PE().playsLike(c, st.avg5) : null;
        return '<button class="lvrow" data-a="chal" data-v="' + c.id + '">'
          + '<span class="lv-ic">' + catArtSVG(c.area, false) + '</span>'
          + '<span class="lv-n"><b>' + esc(c.name) + '</b><span>'
          + (st.n ? "PB " + st.pb + " · plays like " + (pl === 0 ? "scratch" : pl.toFixed(1)) : (c.src === "mevo" ? "Mevo-scored" : "Manual") + " · tap to start") + '</span></span>'
          + '<span class="lpips">' + [1,2,3,4,5].map(i => '<i class="' + (st.n && i <= st.level ? "on" : "") + '"></i>').join("") + '</span><span class="lv-l">L' + st.level + '</span></button>';
      }).join("") + '</div>';

  const chapCards = '<div class="sec-head"><h2>Your 4 Chapters to 9.0</h2><button class="sec-act" data-a="labv" data-v="plan">Full Roadmap ›</button></div>'
    + '<div class="chap-stack">'
    + CHAPTERS.map(c => '<div class="chap-photo-card' + (c.num === 1 ? " cur" : "") + '"><img src="' + c.img + '" alt="" loading="lazy"><div class="cp-scrim"></div>'
      + '<div class="cp-in"><div class="cp-row"><span class="cp-ch">' + c.label + (c.num === 1 ? " · ACTIVE NOW" : "") + '</span><span class="cp-hcp">' + c.range + '</span></div>'
      + '<div class="cp-title">' + esc(c.title) + '</div><div class="cp-desc">' + esc(c.desc) + '</div></div></div>').join("")
    + '</div>';

  const c = course(), dn = dayNum(S.date);
  const settings = drawer("pv", "sliders", "App settings & preview", "Day " + dn + " · " + esc(c.short),
    '<div class="dstep"><button data-a="day" data-v="-1" ' + (S.date <= FIRST() ? "disabled" : "") + '>‹</button>'
    + '<div class="d"><b>Day ' + dn + ' · ' + esc(short(S.date)) + '</b><span class="tiny muted">Week ' + curWeek() + '</span></div>'
    + '<button data-a="day" data-v="1" ' + (S.date >= LAST() ? "disabled" : "") + '>›</button></div>'
    + '<input type="range" min="1" max="' + dayNum(LAST()) + '" value="' + dn + '" data-a="dayslider" aria-label="Preview day" style="margin:12px 0">'
    + '<div class="rowb" style="margin-bottom:12px"><span class="small muted">Home course</span>' + seg("course", S.course, [["beau_chene_magnolia","Magnolia"],["beau_chene_oak","Oak"]]) + '</div>'
    + '<div class="grid2"><button class="btn line sm" data-a="reset">Reset Local Data</button></div>');

  const nextHandoff = handoffCard(
    "./images/hero-fairway.jpg",
    "Back to today's plan",
    "Continue Chapter 1 on Home",
    "Review your trajectory, today's expert film & weekly ring",
    "tab", "home"
  );

  return hero + lvls + chapCards + nextHandoff + settings;
}

/* ---------- Roadmap ---------- */
const METRIC = {double_plus_per_round:"double-bogeys-or-worse per round", penalty_strokes_per_round:"penalty strokes per round", double_chips_per_3_rounds:"double chips per 3 rounds", handicap_index:"handicap index", handicap_trend_3m:"handicap index vs 3 months ago", three_putt_pct:"three-putt %", up_and_down_pct:"up-and-down %", gir_pct:"greens in regulation"};
const SHORT_M = {double_plus_per_round:"Doubles or worse / round", penalty_strokes_per_round:"Penalty strokes / round", double_chips_per_round:"Double chips", double_chips_per_3_rounds:"Double chips", index:"Handicap index", handicap_index:"Handicap index", index_lower_than_3_months_ago:"Index below 3 months ago", handicap_trend_3m:"Index below 3 months ago"};
const SYM = {"<":"<","<=":"≤",">=":"≥","==":""};
const splitName = s => { const a = String(s || "").split(/\s*:\s*/); return a.length >= 2 ? [a[0], a[1][0].toUpperCase() + a[1].slice(1)] : [String(s || ""), ""]; };
const crit = c => (METRIC[c.metric] || c.metric) + " " + (SYM[c.op] || c.op) + " " + c.value;
const critVal = c => (c.metric === "handicap_trend_3m" || c.metric === "index_lower_than_3_months_ago") ? "Trending ↓" : (c.metric === "double_chips_per_3_rounds" || c.metric === "double_chips_per_round") ? "≤ 1 per 3 rds" : ((SYM[c.op] || "") + " " + c.value).trim();

function planView(){
  const wk = D.calendar.onboarding_weeks, w = wk[S.planWeek] || wk[0], pc = D.courses[S.planCourse];
  const days = D.calendar.onboarding.filter(o => o.date >= w.start && o.date <= w.end);
  const tgt = D.phase_targets, tee = "White", eq = S.eqDone || {};
  const p1 = D.phases[0], [r1, f1] = splitName(p1.name), rest = D.phases.slice(1);
  const n = Math.min(10, S.ins.rounds.length);
  const eqDone = D.calendar.equipment_sessions.filter(e => eq[e.id]).length;

  return '<div class="card fhero">' + TOPO + '<div class="rowb"><span class="eyebrow">23 → 9 Journey Map</span><span class="pill dk">2–3 yrs</span></div>'
    + windingRoadSVG()
    + '<div class="jsegs">' + D.phases.map((p, i) => { const [, f] = splitName(p.name); return '<div class="jseg ' + (i === 0 ? "cur" : "") + '"><i></i><b>Phase ' + p.id + '</b><span>' + esc(f) + '</span></div>'; }).join("") + '</div></div>'
    + '<div class="card"><div class="rowb"><h2>Phase ' + p1.id + ' · ' + esc(f1) + '</h2><span class="pill gold">You&rsquo;re here</span></div>'
    + '<div class="p1prog"><div class="rowb"><span class="small muted">' + esc(r1) + ' · exit check</span><b class="num small">' + n + '/10 rounds</b></div><div class="pbar"><i style="width:' + Math.max(4, n * 10) + '%"></i></div></div>'
    + '<ul class="targets">' + p1.exit_all.map(c => '<li><span class="cb"></span><span class="t">' + esc(SHORT_M[c.metric] || crit(c)) + '</span><span class="tv">' + esc(critVal(c)) + '</span></li>').join("") + '</ul>'
    + more("plan-next", "Phases 2 & 3 targets", rest.map(p => { const [r, f] = splitName(p.name); return '<div style="margin:6px 0 10px"><b class="small">Phase ' + p.id + ' · ' + esc(r) + ' · ' + esc(f) + '</b><ul class="small muted" style="margin:4px 0 0;padding-left:18px">' + p.exit_all.map(c => '<li>' + esc(crit(c)) + '</li>').join("") + '</ul></div>'; }).join("")
      + '<div class="tiny muted">Targets: 3-putt % ' + tgt.three_putt_pct.join(" → ") + ' · Up & down % ' + tgt.up_and_down_pct.join(" → ") + ' · GIR % ' + tgt.gir_pct.join(" → ") + '</div>') + '</div>'
    + '<div class="sec"><span class="sec-l">' + svgI("cal") + 'First 30 days</span></div>'
    + '<div class="seg full tvseg">' + wk.map((x, i) => '<button class="' + (S.planWeek === i ? "on" : "") + '" data-a="pweek" data-v="' + i + '">' + esc(x.label.replace("Week ", "W")) + '</button>').join("") + '</div>'
    + '<div class="card"><div class="rowb"><b>' + esc(w.label) + '</b><span class="tiny muted">' + short(w.start) + ' – ' + short(w.end) + '</span></div>'
    + '<div class="small muted" style="margin-top:4px">' + esc(w.focus[0].toUpperCase() + w.focus.slice(1)) + '</div>'
    + '<div class="daylist">' + days.map(o => '<button data-a="goday" data-v="' + o.date + '" class="' + (S.date === o.date ? "on" : "") + '"><span class="dd"><b>' + DOW[pd(o.date).getDay()] + '</b>' + pd(o.date).getDate() + '</span><span class="dx"><b>' + esc(sessionTitle(o)) + '</b><span>' + esc(o.text) + '</span></span><span class="du">' + esc(o.duration) + '</span></button>').join("") + '</div></div>'
    + drawer("eqt", "target", "Equipment test", eqDone + "/" + D.calendar.equipment_sessions.length,
       '<ul class="checklist">' + D.calendar.equipment_sessions.map(e => '<li class="' + (eq[e.id] ? "on" : "") + '"><button class="cbrow" data-a="eq" data-v="' + esc(e.id) + '" aria-pressed="' + !!eq[e.id] + '"><span class="cb">' + (eq[e.id] ? "✓" : "") + '</span><span><b>' + esc(e.id) + '</b> · ' + short(e.date) + ' · ' + esc(e.name) + '</span></button></li>').join("") + '</ul>')
    + drawer("season", "cal", "Season milestones", D.calendar.milestones.length + " dates",
       '<div class="tl">' + D.calendar.milestones.map(m => '<div class="it small"><b>' + short(m.date) + (pd(m.date).getFullYear() !== 2027 ? " " + pd(m.date).getFullYear() : "") + '</b> · ' + esc(m.what) + '</div>').join("") + '</div>')
    + drawer("courses", "flag", "Home courses", esc(pc.short),
       '<div class="seg full" style="margin-bottom:10px"><button data-a="pcourse" data-v="beau_chene_magnolia" class="' + (S.planCourse.includes("magnolia") ? "on" : "") + '">Magnolia</button><button data-a="pcourse" data-v="beau_chene_oak" class="' + (S.planCourse.includes("oak") ? "on" : "") + '">Oak</button></div>'
     + '<table><tr><th>Tee</th><th>Yds</th><th>Rating</th><th>Slope</th></tr>' + pc.tees.map(t => '<tr class="' + (t.name === tee ? "me" : "") + '"><td>' + esc(t.name) + (t.name === tee ? " ★" : "") + '</td><td>' + t.yards + '</td><td>' + t.rating + '</td><td>' + t.slope + '</td></tr>').join("") + '</table>');
}

/* ---------- Augusta Clubhouse Leaderboard (Sunday Scoreboard) ---------- */
function weekOf(date){ const d = pd(date), off = (d.getDay() + 6) % 7, mon = addD(date, -off); return [mon, addD(mon, 6)]; }
const SB_KEYS = ["Streak","Month-one number","Personal best","Next week's focus"];
const sbLines = a => a.map((t, i) => '<div class="sbline"><span class="ck">✓</span><div><span class="k">' + SB_KEYS[i] + '</span>' + esc(t) + '</div></div>').join("");
const cap = s => s[0].toUpperCase() + s.slice(1);
function boardView(){
  const d = insData(), date = S.date, [mon, sun] = weekOf(date);
  const inWk = Object.keys(S.checkins).filter(k => k >= mon && k <= sun && ciDone(S.checkins[k])).sort();
  const nextMon = addD(sun, 1), nw = D.calendar.onboarding_weeks.find(w => nextMon >= w.start && nextMon <= w.end);
  const st = streak(date), wkLogs = S.drillLogs.filter(l => l.date >= mon && l.date <= sun), wkReps = wkLogs.reduce((a, l) => a + l.reps, 0);
  const live = [st + " day" + (st === 1 ? "" : "s") + ".", "7-iron face-to-path spread: waiting on your Day 1 Mevo baseline.", "None logged yet — start a session to log your first PB.", nw ? cap(nw.focus) + "." : "Face control."];
  const ex = ["7 days, your longest yet.", "7-iron face-to-path spread 4.8° → 3.9° (goal hit).", "7-iron smash 1.31.", cap(D.calendar.onboarding_weeks[1].focus) + "."];

  const isEx = d.mode === "example";
  const board = '<div class="card board-card">'
    + '<div class="board-head">' + TOPO
    + '<div class="rowb"><span class="eyebrow">Sunday Scoreboard · ' + (isEx ? "Week 1" : short(mon) + " – " + short(sun)) + '</span>' + exTag(d.mode, true) + '</div>'
    + '<h2>Clubhouse Leaderboard</h2>'
    + (isEx
        ? '<div class="board-big"><b class="num">19%</b><span>tighter 7-iron face-to-path spread</span></div>'
          + '<div class="tiles dk" style="margin-top:14px"><div><b>7</b><span>streak</span></div><div><b>3.9°</b><span>face-to-path</span></div><div><b>1.31</b><span>7i smash</span></div></div>'
        : '<div class="board-big"><b class="num">' + wkLogs.length + '</b><span>drill session' + (wkLogs.length === 1 ? "" : "s") + ' logged this week</span></div>'
          + '<div class="tiles dk" style="margin-top:14px"><div><b>' + st + '</b><span>streak</span></div><div><b>' + inWk.length + '<small>/7</small></b><span>check-ins</span></div><div><b>' + wkReps + '</b><span>reps</span></div></div>')
    + '</div><div class="board-body">' + sbLines(isEx ? ex : live) + '</div></div>';

  const summary = '<div class="card"><div class="rowb"><h2>Live week tally</h2><span class="pill line">' + short(mon) + ' – ' + short(sun) + '</span></div>'
    + '<div class="tiles c4"><div><b>' + st + '</b><span>streak</span></div><div><b>' + inWk.length + '<small>/7</small></b><span>check-ins</span></div><div><b>' + wkLogs.length + '</b><span>drills</span></div><div><b>' + wkReps + '</b><span>reps</span></div></div></div>';

  return board + summary;
}

/* ---------- Log Forms & insAction ---------- */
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
    case "insdrill": S.tab = "train"; S.v5.tv = "drills"; S.drillF = "all"; S.drillQ = ""; S.sheet = v; S.sheetBack = null; S.ctx = null; S.sheetReps = undefined; history.replaceState(null, "", "#/train"); window.scrollTo(0, 0); return true;
    case "insopen": if (S.sheet && !String(S.sheet).startsWith("log:")) S.sheetBack = S.sheet; S.sheet = v; setTimeout(() => { $("#sheet").scrollTop = 0; }, 0); return true;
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
      x.rounds.push(r); x.src = null; S.sheet = null; S.sheetBack = null; S.tab = "insights"; history.replaceState(null, "", "#/insights"); toast("Round saved. Insights updated."); return true; }
  }
  return false;
}

/* ---------- Render & Sheet Lifecycle ---------- */
const demo = {cur:null};
function sheetHTML(){
  const sv = String(S.sheet);
  return sv === "nav" ? navSheet() : sv.startsWith("video:") ? videoSheet(sv.slice(6)) : sv === "log:round" ? roundSheet() : sv === "log:mevo" ? mevoSheet() : sv.startsWith("session:") ? sessionSheet(sv.slice(8)) : sv.startsWith("chal:") ? challengeSheet(sv.slice(5)) : drillSheet(sv);
}
function render(keepScroll){
  const y = window.scrollY;
  topBar(); spineBar(); tabBar();
  const v = $("#view");
  const views = {home:homeView, train:trainView, cues:cuesView, insights:insightsView, lab:labView};
  v.innerHTML = (views[S.tab] || homeView)();
  if (S.focusQ){ const q = $("#dq"); if (q){ q.focus(); q.setSelectionRange(q.value.length, q.value.length); } S.focusQ = false; }
  const sh = $("#sheet");
  if (demo.cur){ demo.cur.stop(); demo.cur = null; }
  if (S.sheet){
    sh.innerHTML = sheetHTML(); sh.hidden = false; document.body.style.overflow = "hidden";
    const dEl = $("#demo"); if (dEl && CD) demo.cur = CD.attach(dEl);
  } else {
    sh.hidden = true; sh.innerHTML = ""; document.body.style.overflow = "";
  }
  if (keepScroll) window.scrollTo(0, y);
  if (flashTap){ const b = document.querySelector('[data-a="hole"][data-v="' + flashTap + '"]'); if (b){ b.style.transform = "scale(.96)"; setTimeout(() => b.style.transform = "", 140); } flashTap = null; }
}
function setTab(t){ S.tab = t; S.sheet = null; S.sheetBack = null; S.ctx = null; save(); render(); window.scrollTo(0, 0); history.replaceState(null, "", "#/" + t); }
function curSession(){ const k = S.ctx && S.ctx.session; return k ? findSession(pdata().plan, k) : null; }
function markStep(kind, on){ const s = curSession(); if (!s) return; const k = skey(s); S.v5.steps[k] = S.v5.steps[k] || {}; S.v5.steps[k][kind] = on == null ? !S.v5.steps[k][kind] : !!on; }

function v5Action(a, v){
  const X = S.v5, sid = String(S.sheet || "").startsWith("chal:") ? String(S.sheet).slice(5) : null;
  switch(a){
    case "hidestart": X.hideStart = true; return "keep";
    case "showstart": X.hideStart = false; S.tab = "home"; return "top";
    case "session": S.sheet = "session:" + v; S.sheetBack = null; S.ctx = {session: v}; return "top";
    case "stepdone": markStep(v); return "keep";
    case "sdrill": S.sheetBack = S.sheet; S.sheet = v; S.sheetReps = undefined; return "top";
    case "schal": S.sheetBack = S.sheet; S.sheet = "chal:" + v; return "top";
    case "snext": {
      const s = curSession(); if (!s) return "keep";
      if (v === "warmup"){ markStep("warmup", true); return "keep"; }
      S.sheetBack = S.sheet;
      S.sheet = v === "technique" ? s.steps[1].drill : "chal:" + s.steps[2].challenge;
      return "top";
    }
    case "chal": S.sheet = "chal:" + v; S.sheetBack = null; S.ctx = null; return "top";
    case "chsrc": if (sid) X.src[sid] = v; return "keep";
    case "chprev": if (sid) X.preview[sid] = !X.preview[sid]; return "keep";
    case "chsc": { if (!sid) return "keep"; const ch = PE().CH(sid); X.chalScore[sid] = Math.max(0, Math.min(ch.max, (X.chalScore[sid] || 0) + +v)); return "keep"; }
    case "chsave": {
      if (!sid) return "keep";
      const ch = PE().CH(sid), at = X.attempts[sid] = X.attempts[sid] || [], bef = PE().levelState(ch, at);
      const src = ch.src === "mevo" ? (X.src[sid] || "mevo") : "manual";
      const sc = src === "mevo" ? PE().scoreMevo(ch, chalShots(ch), bef.level).score : (X.chalScore[sid] || 0);
      at.push({date:S.date, score:sc, level:bef.level, src});
      const aft = PE().levelState(ch, at);
      markStep("challenge", true);
      toast(aft.level > bef.level ? "Level up! Now L" + aft.level : sc >= bef.target ? "Pass! " + aft.passes + "/" + aft.need + " to L" + Math.min(5, aft.level + 1) : "Saved " + sc + "/" + ch.max);
      if (S.sheetBack){ S.sheet = S.sheetBack; S.sheetBack = null; return "top"; }
      return "keep";
    }
    case "tv": X.tv = v; return "top";
    case "pwk": X.view = Math.min(4, Math.max(1, (X.view || curWeek()) + +v)); return "keep";
    case "spw": X.spw = +v; return "keep";
    case "smin": X.min = +v; return "keep";
    case "rebuild": X.start = S.date; X.view = null; toast("New 4-week plan from " + short(S.date)); return "top";
    case "labv": X.labv = v; return "top";
  }
  return null;
}

/* ---------- Actions ---------- */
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
  if (a.startsWith("ins")){ if (insAction(a, v, el) === false) return; save(); render(a !== "insdrill" && a !== "insopen"); return; }
  const r5 = v5Action(a, v); if (r5){ save(); render(r5 === "keep"); return; }
  switch(a){
    case "tab": return setTab(v);
    case "opennav": S.sheet = "nav"; S.sheetBack = null; break;
    case "navjump": S.sheet = null; S.sheetBack = null; setTab(v); return;
    case "trainfilm": S.tab = "train"; S.v5.tv = "plan"; S.sheetBack = null; S.sheet = "video:" + v; S.ctx = null; history.replaceState(null, "", "#/train"); window.scrollTo(0, 0); break;
    case "watch": S.sheetBack = (S.sheet && !String(S.sheet).startsWith("video:")) ? S.sheet : null; S.sheet = "video:" + v; break;
    case "filmf": S.v5.filmF = v; break;
    case "day": S.date = addD(S.date, +v); if (S.date < FIRST()) S.date = FIRST(); if (S.date > LAST()) S.date = LAST(); break;
    case "goday": S.date = v; S.tab = "home"; window.scrollTo(0, 0); break;
    case "course": S.course = v; if (!S.round.taps.some(t => !t.undone)) S.round.course = v; break;
    case "eq": S.eqDone = S.eqDone || {}; S.eqDone[v] = !S.eqDone[v]; break;
    case "tapci": { const c = S.checkins[S.date] || {energy:null, motivation:null}; c[el.dataset.k] = v; c.ts = Date.now(); S.checkins[S.date] = c; break; }
    case "clearci": delete S.checkins[S.date]; break;
    case "demo": if (demo.cur){ if (v === "play") demo.cur.toggle(); else if (v === "replay") demo.cur.replay(); else demo.cur.step(+v.slice(4)); } return;
    case "drill": S.sheet = v; S.sheetBack = null; S.ctx = null; S.sheetReps = undefined; break;
    case "close": if (S.sheetBack){ S.sheet = S.sheetBack; S.sheetBack = null; } else { S.sheet = null; S.ctx = null; } save(); render(true); return;
    case "drillf": S.drillF = v; S.focusQ = false; break;
    case "reps": { S.sheetReps = Math.max(1, (S.sheetReps ?? defReps(S.sheet)) + +v); save(); const n = $("#sheet .stepper span"); if (n) n.textContent = S.sheetReps; const b = $("#sheet .cta-bar .btn span"); if (b && !(S.ctx && S.ctx.session)) b.textContent = "Log " + S.sheetReps + " " + repUnit(S.sheet); return; }
    case "logdrill": {
      const reps = S.sheetReps ?? defReps(v);
      S.drillLogs.push({id:v, reps, date:S.date});
      markStep("technique", true);
      toast("Logged " + reps + " " + repUnit(v));
      if (S.sheetBack){ S.sheet = S.sheetBack; S.sheetBack = null; } else { S.sheet = null; }
      break;
    }
    case "hole": holeTap(v); if (!["Undo","Quiet"].includes(v)) flashTap = v; break;
    case "newround": {
      const old = S.round.taps.filter(t => !t.undone);
      if (old.length) S.ins.tapArchive.push({rid:"T" + (S.rounds + 1), course:S.round.course || S.course, date:S.date, taps:old});
      S.rounds++; S.round = {course:S.course, hole:1, taps:[], shadow:[], quiet:false, lastCueHole:-9, cues:0}; toast("New round ready"); break;
    }
    case "logfeel": { const t = ($("#ftext").value || "").trim(); if (!t) return toast("Type a feel first"); S.feels.push({club:$("#fclub").value, res:$("#fres").value, text:t, date:S.date}); toast("Feel saved"); break; }
    case "pweek": S.planWeek = +v; break;
    case "pcourse": S.planCourse = v; break;
    case "reset": if (confirm("Clear all Caddie local preview data on this phone?")){ const keepIns = S.ins; S = defState(); S.ins = keepIns; S.date = FIRST(); toast("Preview data reset"); } else return; break;
    default: return;
  }
  save(); render(["tapci","reps","hole","logfeel","logdrill","drillf","clearci","course","eq","day","pweek","pcourse"].includes(a));
});

document.addEventListener("input", e => {
  const el = e.target;
  if (el.id === "dq"){ S.drillQ = el.value; S.focusQ = true; save(); render(true); }
  if (el.dataset && el.dataset.a === "chslider" && String(S.sheet).startsWith("chal:")){ S.v5.chalScore[String(S.sheet).slice(5)] = +el.value; save(); render(true); }
});
document.addEventListener("change", e => {
  const el = e.target;
  if (el.dataset && el.dataset.a === "dayslider"){ S.date = addD(FIRST(), +el.value - 1); if (S.date > LAST()) S.date = LAST(); save(); render(true); }
});
document.addEventListener("toggle", e => { const d = e.target; if (d && d.dataset && d.dataset.open){ S.open = S.open || {}; S.open[d.dataset.open] = d.open; save(); } }, true);
window.addEventListener("scroll", () => { const t = $("#top"); if (t) t.classList.toggle("scrolled", window.scrollY > 4); }, {passive:true});

/* ---------- Boot & SW Auto-Update ---------- */
async function boot(){
  S = load();
  try { D = await (await fetch("./data/caddie_data.json?v=12")).json(); }
  catch(e){ $("#view").innerHTML = '<div class="card"><b>Could not load Caddie data.</b><div class="small muted">Check your connection and reopen.</div></div>'; return; }
  if (!S.date || S.date < D.day_one) S.date = D.day_one;
  const h0 = (location.hash || "").replace("#/", ""), h = OLD_TAB[h0] || h0;
  if (TABS.some(t => t[0] === h)) S.tab = h;
  if (!TABS.some(t => t[0] === S.tab)) S.tab = "home";
  S.sheet = null; S.sheetBack = null; S.ctx = null; S.focusQ = false;
  render();
  if ("serviceWorker" in navigator){
    let reloaded = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (reloaded) return;
      reloaded = true;
      window.location.reload();
    });
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
}
boot();
})();
