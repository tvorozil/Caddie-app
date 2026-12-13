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

/* ---------- back protocol (JS port of caddie/back_protocol.py daily(); preview only) ---------- */
function protoReplay(upTo){
  let st = {mode:"NORMAL", day:null, last:null, prev:null, green_run:0, flare:[]};
  const dates = Object.keys(S.checkins).filter(d => d <= upTo && S.checkins[d].back).sort();
  for (const d of dates){
    const tap = S.checkins[d].back, prev = st.last; st.prev = prev; st.last = tap;
    if (st.mode === "CLINICIAN") continue;
    if (st.mode === "NORMAL"){
      if (tap === "red" || (tap === "yellow" && prev === "yellow")){ st.mode="PROTOCOL"; st.day=0; st.green_run=0; st.flare.push(d); st.reason = tap==="red" ? "red back tap" : "two yellow back taps in a row"; }
      else st.green_run = tap==="green" ? st.green_run+1 : 0;
    } else {
      const dd = st.day;
      if (tap === "red" && dd >= 1) st.day = 1;
      else if (dd === 2 && !(tap === "green" || (prev && RANK[tap] < RANK[prev]))) st.day = 2;
      else if (dd === 6) st.day = 7;
      else if (dd === 7){ if (tap === "green"){ st.mode="NORMAL"; st.day=null; st.green_run=1; st.cleared=d; } else st.mode="CLINICIAN"; }
      else st.day = dd + 1;
    }
  }
  return st;
}
function verdict(date){
  const ci = S.checkins[date], st = protoReplay(date), bp = D.back_protocol;
  if (st.mode === "CLINICIAN") return {tone:"r", title:"Stop and see a clinician", body:bp.red_flag_text, st, swing:false};
  if (st.mode === "PROTOCOL") return {tone:"r", title:`Back Protocol · Day ${st.day}`, body:bp.day_plan[st.day], st, swing: st.day>=4 && !!ci,
    extra: ci ? "" : "Protocol is running. Tap your back feel to log today's step."};
  if (!ci || !ci.back) return {tone:"n", title:"Three quick taps", body:"Back feel, energy, motivation. Green means go. I'll build the day from there.", st};
  if (!ci.energy || !ci.motivation) return {tone:"n", title:"Two more taps", body:`Back is ${ci.back}. Tap energy and motivation to finish the check-in.`, st};
  const worst = ["back","energy","motivation"].map(k => ci[k]).reduce((a,b)=> RANK[b]>RANK[a]?b:a, "green");
  if (worst === "green") return {tone:"g", title:"All Green", body:"Back, energy and head are all good. Run today's plan as written. Easy tempo, let the club do the work.", st, swing:true};
  const bits = [];
  if (ci.back === "yellow") bits.push("Back is yellow: mobility only, no bands. One more yellow tomorrow starts the Back Protocol.");
  if (ci.energy !== "green") bits.push(ci.energy==="red" ? "Energy is red: make it a short, light day." : "Energy is yellow: keep the session short and easy.");
  if (ci.motivation !== "green") bits.push(ci.motivation==="red" ? "Motivation is red: a 10-minute putting or mobility day still keeps the streak." : "Motivation is yellow: just start with the 5 check shots, then decide.");
  return {tone:"y", title:"Caution", body:bits.join(" "), st, swing: ci.back==="green"};
}
const streak = date => { let n=0, d=date; while (S.checkins[date] && S.checkins[d] && S.checkins[d].back) { n++; d = addD(d,-1); } return n; };

/* ---------- drills ---------- */
const EXTRA = {
 AS01:{reps:"5 check shots, then your drill block", lefty:[
   "Lay stick #1 on the target line, just outside the ball (the far side of the ball from you). Lefty: the target is out to your RIGHT.",
   "Lay stick #2 parallel along your toe line, between you and the ball.",
   "Lay stick #3 perpendicular, pointing at the ball position: 7-iron = center of stance; driver = just inside your RIGHT (lead) heel.",
   "Hit the 5 check shots from this station before the drill block.",
   "Hold the finish: balanced on your RIGHT (lead) foot, LEFT heel up, belt buckle to the target."],
   why:"At a 23, a lot of the big numbers start before the swing: aim and ball position drift, then the club has to rescue it. A repeatable setup removes a whole category of 'where did that go' holes, which is exactly the Phase 1 job: fewer blow-ups."},
 WG01:{reps:"6 putts: 2 uphill, 2 downhill, 2 sidehill", why:"Reading greens by eye and checking it builds the feel for slope. Practice green only. Never use the Green Reader in a posted or competitive round (Rule 4.3a). Three-putts are a big Phase 2 lever; this starts the calibration early."}
};
const repsFor = d => (EXTRA[d.id]?.reps) || (d.back_safety?.note ? `Per session plan · ${d.back_safety.note}` : "Per session plan");
function stepsFor(d){
  if (EXTRA[d.id]?.lefty) return EXTRA[d.id].lefty;
  let p = d.steps_summary.split(/;\s+/); if (p.length < 2) p = d.steps_summary.split(/\.\s+(?=[A-Z])/);
  return p.map(x => x.replace(/\.$/,"") + ".");
}
const whyFor = d => EXTRA[d.id]?.why || `At a 23, Phase 1 is about cutting blow-ups (goal: fewer than 3 double-bogeys-or-worse a round). ${d.what_it_fixes ? "This one targets: " + d.what_it_fixes : "This drill supports that."}`;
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
const TITLE = {brief:"Morning Brief", drills:"Drills", cues:"On-Course Cues", insights:"Insights", plan:"Plan", board:"Sunday Scoreboard"};
function topBar(){
  const t = S.tab, R = S.round, rc = D.courses[R.course || S.course];
  const sub = {brief:`${long(S.date)} · Day ${dayNum(S.date)}`, drills:`${D.drills.length} drills · left-handed`, cues:`${rc.short} · Hole ${Math.min(R.hole,18)}`,
    insights:"Where your strokes go", plan:"23 → single digits", board:"Weekly recap · Sundays"}[t];
  $("#top").innerHTML = `<div class="row"><div class="brand"><img src="./icons/apple-touch-icon.png" alt=""><div style="min-width:0"><h1>${esc(TITLE[t])}</h1><div class="sub">${esc(sub)}</div></div></div>
   <span class="status" title="Launches Jan 11, 2027"><i></i>Preview</span></div>`;
}
function tabBar(){
  $("#tabs").innerHTML = TABS.map(([id,l,svg]) => `<button data-a="tab" data-v="${id}" class="${S.tab===id?"on":""}" aria-label="${l}" ${S.tab===id?'aria-current="page"':""}><svg viewBox="0 0 24 24">${svg}</svg>${l}</button>`).join("");
}
const CI_LBL = {back:["Good","Tight","Sore"], energy:["High","OK","Low"], motivation:["High","OK","Low"]};
const tri = (k, cur) => `<div class="tri" role="group" aria-label="${k}">${["green","yellow","red"].map((c,i) => `<button class="${c[0]} ${cur===c?"on":""}" data-a="tapci" data-k="${k}" data-v="${c}" aria-label="${k} ${c}" aria-pressed="${cur===c}"><i></i>${CI_LBL[k][i]}</button>`).join("")}</div>`;
const sleepCol = s => s>=80?"#5CCB8A":s>=65?"#F2C14E":"#F07A68";

function briefView(){
  const date = S.date, dn = dayNum(date), cd = calDay(date), ci = S.checkins[date] || {}, v = verdict(date), c = course();
  const sleep = S.sleep[date] ?? 86, circ = 2*Math.PI*48, off = circ*(1-sleep/100);
  const until = diffD(D.day_one, fd(new Date()));
  const feat = (v.st.mode==="NORMAL" || v.swing) ? featuredFor(date) : null;
  const tee = c.thad_tee.split(" (")[0];
  const proto = v.st.mode==="PROTOCOL" || v.st.mode==="CLINICIAN";
  const sk = streak(date);
  const planLine = cd ? `${cd.kind[0].toUpperCase()+cd.kind.slice(1)} · ${cd.duration}${feat ? ` · ${clean(feat.drill_name)}` : ""}` : "Outside the 30-day onboarding window";
  const hero = `<div class="card fhero">
    <div class="bh-top"><span class="eyebrow">Day ${dn} · ${esc(short(date))}</span>${until>0?`<span class="countdown">Day 1 in ${until} day${until>1?"s":""}</span>`:""}</div>
    <div class="ready"><div class="ring"><svg width="112" height="112" viewBox="0 0 112 112"><circle cx="56" cy="56" r="48" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="11"/>
        <circle cx="56" cy="56" r="48" fill="none" stroke="${sleepCol(sleep)}" stroke-width="11" stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${off}"/></svg>
        <div class="n"><b>${sleep}</b><span>Sleep</span></div></div>
      <div style="min-width:0"><div class="vt">${esc(v.title)}</div><div class="vb">${esc(planLine)}</div></div></div>
    <div style="margin-top:12px"><span class="pill ex">Example data · sleep</span></div></div>`;
  const check = `<div class="card"><div class="rowb"><h2>Morning check-in</h2><span class="pill ${sk?"g":""}">${sk}-day streak</span></div>
    <div style="margin-top:6px">
      <div class="ci-row"><span class="lbl">Back</span>${tri("back", ci.back)}</div>
      <div class="ci-row"><span class="lbl">Energy</span>${tri("energy", ci.energy)}</div>
      <div class="ci-row"><span class="lbl">Motivation</span>${tri("motivation", ci.motivation)}</div></div>
    <div class="verdict ${v.tone}"><span class="vd"></span><div>${esc(v.body)}${v.extra?`<div style="margin-top:4px">${esc(v.extra)}</div>`:""}
      ${!proto && ci.back ? `<div class="small muted" style="margin-top:4px">${bandLine(ci.back, dn)}</div>`:""}
      ${proto?`<div class="tiny muted" style="margin-top:6px">${esc(D.back_protocol.disclaimer)}</div><button class="btn alt sm" style="margin-top:8px" data-a="goproto">See the Day 0–7 ladder</button>`:""}</div></div></div>`;
  const drillBlock = proto && !v.swing ? `<div class="box stop small" style="margin-top:12px"><b>No swing drill today.</b> The Back Protocol sets today's work. ${esc(D.back_protocol.day_plan[v.st.day] ?? "")}</div>`
    : feat ? `<div class="feat"><div class="top1" style="display:flex;align-items:center;gap:8px"><span class="id" style="background:var(--forest);color:#fff;border-radius:8px;padding:2px 8px;font-weight:800;font-size:12px">${esc(feat.id)}</span><span class="eyebrow">Featured drill</span><span class="badge time" style="margin-left:auto">${esc(repsShort(feat.id))}</span></div>
        <h4>${esc(clean(feat.drill_name))}</h4><div class="small muted">${esc(feat.fault_name)}</div>${feat.cue_phrase?`<div class="cue">Cue: “${esc(feat.cue_phrase)}”</div>`:""}
        <button class="btn full" data-a="drill" data-v="${esc(feat.id)}">▶&nbsp; Start drill</button></div>`
    : `<div class="box small" style="margin-top:12px"><b>No swing drill today.</b> Rest or mobility. Planned rest keeps the streak.</div>`;
  const plan = `<div class="card"><div class="rowb"><h2>Today's game plan</h2>${cd?`<span class="pill">${esc(cd.duration)}</span>`:""}</div>
    ${cd ? `<p class="plan-t">${esc(cd.text)}</p>` : `<p class="muted">Outside the 30-day onboarding window.</p>`}${drillBlock}</div>`;
  const pv = drawer("pv", "sliders", "Preview controls", `Day ${dn} · ${esc(c.short)}`, `
    <div class="eyebrow" style="margin:2px 0 8px">Walk Days 1–30</div>
    <div class="dstep"><button data-a="day" data-v="-1" aria-label="Previous day" ${date<=FIRST()?"disabled":""}>‹</button>
      <div class="d"><b>Day ${dn} · ${esc(short(date))}</b><span class="tiny muted">Onboarding week ${Math.min(5, Math.ceil(dn/7))}</span></div>
      <button data-a="day" data-v="1" aria-label="Next day" ${date>=LAST()?"disabled":""}>›</button></div>
    <input type="range" min="1" max="${dayNum(LAST())}" value="${dn}" data-a="dayslider" aria-label="Preview day" style="margin-top:10px">
    <div class="eyebrow" style="margin:14px 0 4px">Example sleep score</div>
    <input type="range" min="0" max="100" value="${sleep}" data-a="sleep" aria-label="Example sleep score">
    <div class="eyebrow" style="margin:14px 0 8px">Course</div>
    <div class="rowb"><div class="seg" role="group" aria-label="Course"><button data-a="course" data-v="beau_chene_magnolia" class="${S.course.includes("magnolia")?"on":""}">Magnolia</button><button data-a="course" data-v="beau_chene_oak" class="${S.course.includes("oak")?"on":""}">Oak</button></div>
      <span class="tiny muted">${esc(tee)} tees · Par ${c.par}</span></div>
    ${ci.back ? `<button class="btn line sm" style="margin-top:14px" data-a="clearci">Clear today's taps</button>`:""}
    <div class="tiny muted" style="margin-top:10px">Sleep auto-syncs from Apple Watch once connected. It sets the tone only, never a gate.</div>`, "dev");
  return hero + check + plan + pv;
}
function bandLine(tap, dn){
  const wk1 = dn <= 7 ? " Perfect Hands starts in week 2." : "";
  if (tap==="green") return "Bands: fine today (lightest band)." + wk1;
  if (tap==="yellow") return "Bands: yellow = mobility only, no bands.";
  return "Bands: none.";
}
const defReps = id => id==="AS01"?5:id==="WG01"?6:10;
const repUnit = id => id==="WG01"?"putts":"reps";
const repsShort = id => id==="AS01" ? "5 check shots" : `${defReps(id)} ${repUnit(id)}`;
const GEAR = {alignment_sticks:"Alignment sticks", putting_mat:"Putting mat", putting_mirror:"Putting mirror", whygolf_green_reader:"Green Reader", apple_watch_log_putts:"Apple Watch"};
const gearOf = d => (d.equipment||[]).length ? (d.equipment||[]).map(e => GEAR[e] || e.replace(/_/g," ")).slice(0,2).join(" + ") : (d.pairs_with?.system ? d.pairs_with.system : "No gear");
function drillCard(d){
  const lv = d.back_safety?.level || "low", n = logsFor(d.id).length;
  return `<button class="drill ${FEAT.includes(d.id)?"fe":""}" data-a="drill" data-v="${d.id}">
    <div class="top1"><span class="id">${esc(d.id)}</span>${FEAT.includes(d.id)?'<span class="pill">Phase 1</span>':""}${n?`<span class="done">✓ ${n} logged</span>`:""}</div>
    <h4>${esc(d.drill_name)}</h4><div class="fo">${esc(d.fault_name)}</div>
    <div class="bdg"><span class="badge time">⏱ ${esc(repsShort(d.id))}</span><span class="badge gear">${esc(gearOf(d))}</span><span class="badge ${lv}">Back: ${esc(lv)}</span></div></button>`;
}

function drillsView(){
  const q = S.drillQ.toLowerCase();
  const F = {feat:d=>FEAT.includes(d.id), as:d=>(d.tags||[]).includes("alignment_sticks"), putt:d=>(d.tags||[]).includes("putting")||d.id.startsWith("WG")||d.id.startsWith("PT"),
    low:d=>d.back_safety?.level==="low", mod:d=>d.back_safety?.level!=="low", all:()=>true, done:d=>logsFor(d.id).length>0};
  const list = D.drills.filter(q?F.all:(F[S.drillF]||F.all)).filter(d => !q || [d.id,d.drill_name,d.fault_name,d.steps_summary,d.cue_phrase,(d.tags||[]).join(" ")].join(" ").toLowerCase().includes(q))
    .sort((a,b)=> (FEAT.includes(b.id)-FEAT.includes(a.id)) || a.id.localeCompare(b.id, undefined, {numeric:true}));
  const chips = [["feat","Featured"],["as","Alignment sticks"],["putt","Putting"],["low","Back-safe"],["mod","Higher strain"],["done","Logged"],["all","All "+D.drills.length]];
  const tot = S.drillLogs.length;
  return `<input type="search" id="dq" placeholder="Search drills, faults, cues" value="${esc(S.drillQ)}" aria-label="Search drills">
  <div class="chips" style="margin-top:10px">${chips.map(([k,l])=>`<button class="chip ${S.drillF===k?"on":""}" data-a="drillf" data-v="${k}">${l}</button>`).join("")}</div>
  <div class="small muted" style="margin:0 4px 10px">${list.length} drill${list.length===1?"":"s"}${tot?` · ${tot} session${tot===1?"":"s"} logged`:""}</div>
  ${list.map(d=>drillCard(d)).join("") || `<div class="card muted">No drills match.</div>`}`;
}

function drillSheet(id){
  const d = drillById(id); if (!d) return "";
  const logs = logsFor(id), lv = d.back_safety?.level||"low", unit = repUnit(id);
  const reps = S.sheetReps ?? defReps(id);
  const ln = d.lefty_notes || "", lnShort = "Your lead side is RIGHT, trail side is LEFT. Mirror every right-handed video.";
  return `<div class="bar"><button data-a="close">‹ Back</button><b>${esc(d.id)} · Drill</b></div><div class="body">
   <div class="card hero"><div style="display:flex;flex-wrap:wrap;gap:6px"><span class="badge ${lv}">Back: ${esc(lv)}</span><span class="badge time">⏱ ${esc(repsShort(id))}</span><span class="badge gear">${esc(gearOf(d))}</span>${FEAT.includes(d.id)?'<span class="pill">Phase 1 featured</span>':""}</div>
     <h2 class="dh-title">${esc(d.drill_name)}</h2>
     <div class="small muted">Fixes: ${esc(d.what_it_fixes || d.fault_name)}</div>
     ${d.cue_phrase?`<div class="box feel" style="margin-bottom:0"><span class="eyebrow">Cue</span><div style="font-weight:700;font-size:16px">“${esc(d.cue_phrase)}”</div></div>`:""}</div>
   <div class="lh"><span class="ico">L</span><div><b>LEFT-HANDED SETUP</b>${esc(lnShort)}${ln && !/^Lefty: mirror the video\.?/.test(ln) ? `<div style="margin-top:6px;color:#E3ECDF">${esc(ln)}</div>` : ""}</div></div>
   <div class="card"><h2>Steps</h2><ol class="steps">${stepsFor(d).map(s=>`<li>${esc(s)}</li>`).join("")}</ol></div>
   <div class="card"><h2>What to feel</h2><div class="box feel" style="margin-bottom:0">${esc(d.finish_position||"Smooth tempo, balanced finish.")}</div>
     ${d.mevo_rules?.length ? more("mevo", "Mevo check", `<ul class="small" style="margin:0;padding-left:18px">${d.mevo_rules.map(r=>`<li>${esc(r)}</li>`).join("")}</ul>`) : ""}
     ${more("why", "Why it matters at 23", `<div class="small">${esc(whyFor(d))}</div>${d.back_safety?.note?`<div class="small muted" style="margin-top:6px">Back note: ${esc(d.back_safety.note)}</div>`:""}`)}</div>
   ${d.id==="WG01"?`<div class="box stop small"><b>Practice green only.</b> Never use the Green Reader in a posted or competitive round (Rule 4.3a).</div>`:""}
   ${d.video_url?`<a class="btn line full" style="margin-bottom:14px" href="${esc(d.video_url)}" target="_blank" rel="noopener">▶&nbsp; Watch video (mirror it for lefty)</a>`:""}
   <div class="card"><div class="rowb"><h2>Practice log</h2><span class="small muted">${logs.length ? `${logs.length} session${logs.length>1?"s":""} · ${logs.reduce((a,l)=>a+l.reps,0)} ${unit}` : "Saved on this phone"}</span></div>
     <input type="text" id="dnote" placeholder="Optional note: what did you feel?" style="margin-top:8px">
     ${logs.length?`<ul class="log">${logs.slice(-3).reverse().map(l=>`<li><b>${l.reps}</b> ${unit} · ${short(l.date)}${l.note?` · ${esc(l.note)}`:""}</li>`).join("")}</ul>`:""}</div>
  </div>
  <div class="cta-bar"><div class="stepper"><button data-a="reps" data-v="-1" aria-label="Fewer">−</button><span>${reps}</span><button data-a="reps" data-v="1" aria-label="More">+</button></div>
    <button class="btn" data-a="logdrill" data-v="${esc(id)}">Log Practice · ${reps} ${unit}</button></div>`;
}

function cuesView(){
  const R = S.round, cid = R.course || S.course, c = D.courses[cid], done = R.hole > 18, hn = Math.min(R.hole,18), hole = c.holes[hn-1];
  const st = protoReplay(S.date), lad = D.back_protocol.day_plan;
  const good = S.flow, last7 = S.replays.length ? diffD(S.date, S.replays[S.replays.length-1]) : 99;
  const act = R.taps.filter(t=>!t.undone), last = act[act.length-1];
  const byHole = {}; act.forEach(t => byHole[t.hole] = t.tap);
  const cls = t => t==="Good"?"g":t==="Blow-up"?"r":t?"y":"";
  const track = Array.from({length:18}, (_,i) => `<i class="${cls(byHole[i+1]) || (!done && i+1===hn ? "cur" : "")}"></i>`).join("");
  const side = t => t==="Left"?" (slice side)":t==="Right"?" (hook side)":"";
  const locked = act.length > 0;
  return `
  <div class="shadow-strip">🔇 Shadow mode · cues muted<span>until ${esc(short(D.flags.live_cues_enable_on))}</span></div>
  <div class="card fhero hole">
    <div class="hole-top"><span class="eyebrow">${esc(c.short)} · White tees</span>
      <div class="seg dk" role="group" aria-label="Course"><button data-a="course" data-v="beau_chene_magnolia" class="${cid.includes("magnolia")?"on":""}" ${locked?"disabled":""}>Magnolia</button><button data-a="course" data-v="beau_chene_oak" class="${cid.includes("oak")?"on":""}" ${locked?"disabled":""}>Oak</button></div></div>
    <div class="hole-main"><div class="hn"><small>HOLE</small>${hn}</div>
      <div class="hole-facts"><div><b>${hole.par}</b><span>PAR</span></div><div><b>${hole.yards.White}</b><span>YDS</span></div><div><b>${hole.hcp}</b><span>HCP</span></div></div></div>
    <div class="track18" aria-label="Holes tapped">${track}</div>
    <div class="lasttap"><span>${done ? "<b>Round complete.</b> Start a new round." : last ? `Hole ${last.hole}: <b>${esc(last.tap)}</b>${side(last.tap)} ✓` : "After holing out: where did the tee ball go?"}</span><span>${act.length}/18</span></div>
  </div>
  <div class="bigtaps">
    <button class="good" data-a="hole" data-v="Good">Good<small>tee ball in play</small></button>
    <button data-a="hole" data-v="Left">Left<small>slice side</small></button><button data-a="hole" data-v="Right">Right<small>hook side</small></button>
    <button data-a="hole" data-v="Short">Short<small>came up short</small></button><button class="blow" data-a="hole" data-v="Blow-up">Blow-up<small>double or worse</small></button></div>
  <div class="pillbar"><button data-a="hole" data-v="Undo">↶ Undo</button><button class="${R.quiet?"on":""}" data-a="hole" data-v="Quiet" aria-pressed="${R.quiet}">${R.quiet?"Quiet is ON":"Quiet"}</button><button data-a="newround">New round</button></div>

  ${drawer("shadow", "log", "Shadow log", R.shadow.length ? `${R.shadow.length} would-have-said` : "empty", `
    ${R.shadow.length?`<ul class="log">${R.shadow.slice(-5).reverse().map(s=>`<li>${esc(s)}</li>`).join("")}</ul>`:`<div class="small muted">Two same tee misses in a row shows what the engine would have said.</div>`}
    <div class="tiny muted" style="margin-top:8px">Nothing is sent. Live cues need your OK on or after ${esc(long(D.flags.live_cues_enable_on))}.</div>`)}
  ${drawer("feel", "feel", "Log a feel", `within ${D.feels.match_window_seconds}s`, `
    <div class="small muted">Matched overnight to the nearest Mevo shot before it.</div>
    <div class="grid2" style="margin-top:10px"><select id="fclub" aria-label="Club"><option>7-iron</option><option>Driver</option><option>3-wood</option><option>PW</option><option>Putter</option></select>
      <select id="fres" aria-label="Result"><option>Good</option><option>Neutral</option><option>Miss</option></select></div>
    <textarea id="ftext" rows="2" placeholder="e.g. hands soft through the ball" style="margin-top:8px"></textarea>
    <button class="btn full" style="margin-top:8px" data-a="logfeel">Save feel</button>
    ${S.feels.length?`<ul class="log">${S.feels.slice(-3).reverse().map(f=>`<li><b>${esc(f.club)}</b> · ${esc(f.res)} · “${esc(f.text)}” <span class="muted">${short(f.date)}</span></li>`).join("")}</ul>`:""}`)}
  ${drawer("flow", "flow", "Flow-hole memory", good.length ? `${good.length} saved` : `${Math.max(0,activeStreakGood())} Good in a row`, `
    <div class="small">${D.flow.min_good_in_a_row}+ Good taps in a row saves a flow stretch. Replayed max ${D.flow.max_replays_per_week}× a week on a shaky range day.</div>
    ${good.length?`<ul class="log">${good.slice(-3).reverse().map(f=>`<li>⛳ ${esc(f.course)} · holes ${f.from}–${f.to} · ${short(f.date)}</li>`).join("")}</ul>`:""}
    <button class="btn alt sm" style="margin-top:8px" data-a="replay" ${good.length&&last7>=7?"":"disabled"}>${!good.length?"Replay unavailable":last7>=7?"Preview replay":"Replay used this week"}</button>`)}
  <details class="drawer" id="proto" data-open="proto" ${isOpen("proto") || (st.mode!=="NORMAL" ? "open" : "")}><summary><span class="di">${svgI("back")}</span>Back Protocol<span class="s"><span class="pill ${st.mode==="NORMAL"?"g":"r"}">${st.mode==="NORMAL"?"Normal":st.mode==="PROTOCOL"?"Day "+st.day:"Clinician"}</span></span></summary><div class="in">
    <div class="small muted">Starts on a red back tap, two yellows in a row, or swing pain that changes how you move.</div>
    <div class="ladder" style="margin-top:10px">${Object.keys(lad).map(k=>`<div class="step ${st.mode==="PROTOCOL"&&st.day==k?"on":""}"><b>Day ${k}</b><span>${esc(lad[k])}</span></div>`).join("")}</div>
    <div class="small muted" style="margin-top:8px">Red tap in Days 1–7 → back to Day 1. Day 7 green → normal. Not clearly better → clinician.</div>
    <div class="box stop small"><b>Stop and see a clinician if:</b><ul style="margin:6px 0 0;padding-left:18px">${D.back_protocol.red_flags.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div>
    <div class="tiny muted">${esc(D.back_protocol.disclaimer)}</div></div></details>`;
}
function activeStreakGood(){ let n=0; for (const t of S.round.taps.filter(t=>!t.undone).reverse()){ if (t.tap==="Good") n++; else break; } return n; }

const METRIC = {double_plus_per_round:"double-bogeys-or-worse per round", penalty_strokes_per_round:"penalty strokes per round", double_chips_per_round:"double chips per round",
  index:"handicap index", index_lower_than_3_months_ago:"index lower than 3 months ago", three_putt_pct:"three-putt %", up_and_down_pct:"up-and-down %", index_falling:"index trending down", index_under_10_next_quarterly:"index under 10 at the next quarterly check"};
const OP = {"<":"under","<=":"at most",">=":"at least","==":""};
const crit = c => c.value===true ? METRIC[c.metric] : c.note ? `${METRIC[c.metric]||c.metric}: ${c.note}` : `${METRIC[c.metric]||c.metric}: ${OP[c.op]} ${c.value}${c.min_attempts?` (min ${c.min_attempts} attempts)`:""}`;
function planView(){
  const wk = D.calendar.onboarding_weeks, w = wk[S.planWeek] || wk[0], pc = D.courses[S.planCourse];
  const days = D.calendar.onboarding.filter(o => o.date>=w.start && o.date<=w.end);
  const tgt = D.phase_targets, tee = "White", eq = S.eqDone || {};
  const split = n => { const [r, f] = n.split(": "); return [r.replace(/ to /, " → "), f ? f[0].toUpperCase() + f.slice(1) : ""]; };
  const p1 = D.phases[0], [r1, f1] = split(p1.name);
  const rest = D.phases.slice(1);
  return `
  <div class="card"><div class="rowb"><div><div class="eyebrow">Handicap path · left-handed</div><h2 style="font-size:21px;margin:2px 0 0">23.0 → single digits</h2></div><span class="pill g">2–3 yrs</span></div>
    <div class="stepper3">${D.phases.map((p,i) => { const [r,f] = split(p.name); return `<div class="ps ${i===0?"cur":""}"><div class="dot3">${p.id}</div><b>${esc(r)}</b><span>${esc(f)}</span></div>`; }).join("")}</div></div>

  <div class="card"><div class="rowb"><h2>Phase ${p1.id} · ${esc(f1)}</h2><span class="pill g">You're here</span></div>
    <div class="small muted">${esc(r1)}. Exit when all of these hold over your last 10 posted rounds:</div>
    <ul class="checklist">${p1.exit_all.map(c=>`<li><span class="cb"></span><span class="t">${esc(crit(c))}</span></li>`).join("")}</ul>
    <div class="tiny muted" style="margin-top:6px">Exit check: Q4 proof week, Nov 8–14, 2027. ${esc(D.safety_net)}</div>
    ${more("plan-next", "Phases 2 & 3 exit criteria", rest.map(p => { const [r,f] = split(p.name); return `<div style="margin:6px 0 10px"><b class="small">Phase ${p.id} · ${esc(r)} · ${esc(f)}</b><ul class="small" style="margin:4px 0 0;padding-left:18px">${p.exit_all.map(c=>`<li>${esc(crit(c))}</li>`).join("")}</ul></div>`; }).join("")
      + `<div class="tiny muted">Context targets (start → end, proposed): three-putt % ${tgt.three_putt_pct.join(" → ")} · up-and-down % ${tgt.up_and_down_pct.join(" → ")} · GIR % ${tgt.gir_pct.join(" → ")}.</div>`)}</div>

  <div class="sec">${svgI("cal")}30-day onboarding · Jan 11 – Feb 9</div>
  <div class="chips">${wk.map((x,i)=>`<button class="chip ${S.planWeek===i?"on":""}" data-a="pweek" data-v="${i}">${esc(x.label)}</button>`).join("")}</div>
  <div class="card"><div class="rowb"><b>${esc(w.label)}</b><span class="small muted">${short(w.start)} – ${short(w.end)}</span></div>
    <div class="box small" style="margin-bottom:0"><b>Single focus:</b> ${esc(w.focus)}</div>
    <div class="daylist">${days.map(o=>`<button data-a="goday" data-v="${o.date}" class="${S.date===o.date?"on":""}"><b>Day ${dayNum(o.date)} · ${short(o.date)}</b> <span class="pill">${esc(o.kind)} · ${esc(o.duration)}</span><br>${esc(o.text)}</button>`).join("")}</div></div>

  <div class="card"><div class="rowb"><h2>Equipment test</h2><span class="small muted">${D.calendar.equipment_sessions.filter(e=>eq[e.id]).length}/${D.calendar.equipment_sessions.length} done</span></div>
    <ul class="checklist">${D.calendar.equipment_sessions.map(e=>`<li class="${eq[e.id]?"on":""}"><button class="cbrow" data-a="eq" data-v="${esc(e.id)}" aria-pressed="${!!eq[e.id]}"><span class="cb">${eq[e.id]?"✓":""}</span><span class="t"><b>${esc(e.id)}</b> · ${short(e.date)} · ${esc(e.name)}${e.placeholder?' <span class="pill ex">placeholder</span>':""}</span></button></li>`).join("")}</ul></div>

  ${drawer("season", "cal", "Season calendar", `${D.calendar.milestones.length} milestones`, `
    <div class="tl">${D.calendar.milestones.map(m=>`<div class="it small"><b>${short(m.date)}${pd(m.date).getFullYear()!==2027?" "+pd(m.date).getFullYear():""}</b> · ${esc(m.what)}</div>`).join("")}</div>
    ${more("blocks", "Training blocks", `<div class="tl">${D.calendar.blocks.filter(b=>!b.name.includes("Equipment")).slice(0,14).map(b=>`<div class="it"><b class="small">${esc(b.name)}</b><div class="tiny muted">${short(b.start)} – ${short(b.end)}, ${pd(b.end).getFullYear()}</div></div>`).join("")}</div>`)}`)}

  <div class="sec">${svgI("flag")}Home courses</div>
  <div class="seg full" style="margin-bottom:10px"><button data-a="pcourse" data-v="beau_chene_magnolia" class="${S.planCourse.includes("magnolia")?"on":""}">Magnolia</button><button data-a="pcourse" data-v="beau_chene_oak" class="${S.planCourse.includes("oak")?"on":""}">Oak</button></div>
  <div class="card"><div class="rowb"><h2>${esc(pc.name)}</h2><span class="pill">Par ${pc.par}</span></div>
    <table style="margin-top:8px"><tr><th>Tee</th><th>Yards</th><th>Rating</th><th>Slope</th></tr>${pc.tees.map(t=>`<tr class="${t.name===tee?"me":""}"><td>${esc(t.name)}${t.name===tee?" ★":""}</td><td>${t.yards}</td><td>${t.rating}</td><td>${t.slope}</td></tr>`).join("")}</table>
    <div class="tiny muted" style="margin-top:8px">★ Your tees${pc.thad_tee.includes("ASSUMED")||pc.thad_tee.includes("unconfirmed")?" (tap-confirm pending)":""}. Ratings unverified until the USGA check.</div>
    ${more("holes-"+S.planCourse, "Hole-by-hole (White)", `<table><tr><th>Hole</th><th>Par</th><th>Hcp</th><th>Yds</th></tr>${pc.holes.map(h=>`<tr><td>${h.hole}</td><td>${h.par}</td><td>${h.hcp}</td><td>${h.yards.White}</td></tr>`).join("")}</table>`)}</div>`;
}

function weekOf(date){ const d=pd(date); const off=(d.getDay()+6)%7; const mon=addD(date,-off); return [mon, addD(mon,6)]; }
const SB_KEYS = ["Streak","Month-one number","PBs","Back feel","Next week's focus"];
const sbLines = a => a.map((t,i)=>`<div class="sbline"><div class="n">${i+1}</div><div><span class="k">${SB_KEYS[i]}</span>${esc(t)}</div></div>`).join("");
function boardView(){
  const date = S.date, [mon,sun] = weekOf(date);
  const inWk = Object.keys(S.checkins).filter(d=>d>=mon&&d<=sun&&S.checkins[d].back).sort();
  const cnt = {green:0,yellow:0,red:0}; inWk.forEach(d=>{ if(cnt[S.checkins[d].back]!==undefined) cnt[S.checkins[d].back]++; });
  const none = 7 - inWk.length;
  const nextMon = addD(sun,1), nw = D.calendar.onboarding_weeks.find(w=>nextMon>=w.start&&nextMon<=w.end);
  const st = streak(date);
  const wkLogs = S.drillLogs.filter(l => l.date>=mon && l.date<=sun);
  const live = [`${st} day${st===1?"":"s"}.`,
    "7-iron face-to-path spread: waiting on your Day 1 Mevo baseline.",
    "None yet. The streak is the win.",
    `${cnt.green} green, ${cnt.yellow} yellow, ${cnt.red} red${none?`, ${none} no tap`:""}.`,
    nw ? `${nw.focus[0].toUpperCase()+nw.focus.slice(1)}.` : "Face control."];
  const ex = ["7 days, your longest yet.",
    "7-iron face-to-path spread 4.8° → 3.9° (19% tighter, goal hit).",
    "7-iron smash 1.31 · longest streak 7.",
    "6 green, 1 yellow, 0 red.",
    `${D.calendar.onboarding_weeks[1].focus[0].toUpperCase()+D.calendar.onboarding_weeks[1].focus.slice(1)}.`];
  const sessions = S.drillLogs.length, reps = S.drillLogs.reduce((a,l)=>a+l.reps,0);
  const ciTotal = Object.values(S.checkins).filter(c=>c.back).length;
  const liveHead = st >= 3 ? `${st}-day streak. Keep it rolling.` : inWk.length ? `${inWk.length} check-in${inWk.length>1?"s":""} this week. Stack the days.` : "Fresh week. Three taps tomorrow starts it.";
  const when = D.schedule.sunday_scoreboard.replace("Sunday ","").replace(/^19:00$/, "7:00 PM");
  return `
  <div class="card fhero sb-hero"><div class="rowb"><span class="eyebrow">Week 1 recap · Sun Jan 17</span><span class="pill ex">Example data</span></div>
    <div class="head">7-iron spread 19% tighter. Week-one win banked.</div>
    <div class="tpills"><span class="tpill up">🔥 7-day streak</span><span class="tpill up">↓ 0.9° spread</span></div>
    <div style="margin-top:12px">${sbLines(ex)}</div></div>
  <div class="card"><div class="rowb"><h2>Your week so far</h2><span class="pill line">${short(mon)} – ${short(sun)}</span></div>
    <div style="font-size:18px;font-weight:800;letter-spacing:-.3px;margin:8px 0 10px">${esc(liveHead)}</div>
    <div class="tpills"><span class="tpill ${st?"up":""}">${st}-day streak</span><span class="tpill">${inWk.length}/7 check-ins</span><span class="tpill">${wkLogs.length} practice session${wkLogs.length===1?"":"s"}</span></div>
    <div style="margin-top:8px">${sbLines(live)}</div></div>
  <div class="grid3"><div class="stat"><b>${ciTotal}</b><span>check-ins</span></div><div class="stat"><b>${sessions}</b><span>drill sessions</span></div><div class="stat"><b>${reps}</b><span>reps logged</span></div></div>
  <div class="tiny muted" style="margin:12px 4px 0">Arrives Sundays at ${esc(when)} CT · exactly five lines.</div>
  <button class="btn line sm" style="margin-top:14px" data-a="reset">Reset preview data on this phone</button>`;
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
  <div class="card hero"><div class="rowb"><div><div class="eyebrow">Mevo · 18Birdies · hole taps</div><h2 style="font-size:21px;margin-top:2px">Your game at a glance</h2></div>${exPill(d)}</div>
    ${d.hasReal ? `<div style="margin-top:10px">${seg("inssrc", d.mode, [["example","Example Preview"],["mine","My Logged Data"]])}</div>` : ""}
    <div class="small muted" style="margin-top:8px">${d.mode==="example" ? `<b style="color:#7A5B00">Example Data, not your numbers.</b> ` : ""}${esc(counts)}</div>
    <div class="grid2" style="margin-top:12px"><button class="btn" data-a="insopen" data-v="log:round">＋ Log Round</button><button class="btn alt" data-a="insopen" data-v="log:mevo">＋ Mevo Shots</button></div></div>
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
function render(keepScroll){
  topBar(); tabBar();
  const v = {brief:briefView, drills:drillsView, cues:cuesView, insights:insightsView, plan:planView, board:boardView}[S.tab]();
  const y = window.scrollY; $("#view").innerHTML = v; if (keepScroll) window.scrollTo(0,y);
  if (flashTap){ const b = document.querySelector(`.bigtaps [data-v="${flashTap}"]`); if (b){ b.classList.add("flash"); } flashTap = null; }
  const q = $("#dq"); if (q && S.focusQ){ q.focus(); q.setSelectionRange(q.value.length,q.value.length); }
  const sh = $("#sheet");
  sh.className = "sheet" + (S.sheet && !String(S.sheet).startsWith("log:") ? " has-cta" : "");
  if (S.sheet){ sh.hidden=false; const top = sh.scrollTop; sh.innerHTML = S.sheet==="log:round" ? roundSheet() : S.sheet==="log:mevo" ? mevoSheet() : drillSheet(S.sheet); if (keepScroll) sh.scrollTop = top; document.body.style.overflow="hidden"; }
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
    case "tapci": { const c = S.checkins[S.date] || {back:null,energy:null,motivation:null}; c[el.dataset.k]=v; c.ts=Date.now(); S.checkins[S.date]=c; break; }
    case "clearci": delete S.checkins[S.date]; break;
    case "goproto": S.open = S.open || {}; S.open.proto = true; S.tab="cues"; save(); render(); window.scrollTo(0,0); setTimeout(()=>$("#proto")?.scrollIntoView({behavior:"smooth"}),50); history.replaceState(null,"","#/cues"); return;
    case "drill": S.sheet=v; S.sheetReps=undefined; break;
    case "close": S.sheet=null; break;
    case "drillf": S.drillF=v; S.focusQ=false; break;
    case "reps": S.sheetReps=Math.max(1,(S.sheetReps ?? defReps(S.sheet))+ +v); break;
    case "logdrill": { const reps=S.sheetReps ?? defReps(v); S.drillLogs.push({id:v,reps,date:S.date,note:($("#dnote")?.value||"").trim(),ts:Date.now()}); toast(`Logged ${reps} ${v==="WG01"?"putts":"reps"} for ${v}`); break; }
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
  if (el.dataset?.a==="sleep"){ S.sleep[S.date]=+el.value; save();
    const sleep=+el.value, circ=2*Math.PI*48; const ring=document.querySelector(".ring"); if(ring){ ring.querySelector("b").textContent=sleep; const c=ring.querySelectorAll("circle")[1]; c.setAttribute("stroke-dashoffset",circ*(1-sleep/100)); c.setAttribute("stroke", sleepCol(sleep)); } }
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
  try { D = await (await fetch("./data/caddie_data.json?v=6")).json(); }
  catch(e){ $("#view").innerHTML = `<div class="card"><b>Couldn't load Caddie data.</b><div class="small muted">Check your connection and reopen.</div></div>`; return; }
  if (!S.date || S.date < D.day_one) S.date = D.day_one;
  const h = (location.hash||"").replace("#/",""); if (TABS.some(t=>t[0]===h)) S.tab=h;
  S.sheet = null; S.focusQ = false;
  render();
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(()=>{});
}
boot();
})();
