/* Caddie v5 - animated, left-handed drill demos (SMIL SVG, no video files, works offline). window.CaddieDemos */
(function(root){
"use strict";
var T = 6, STK = "#E4ECE0", GOOD = "#7BE0A0", BAD = "#B9CBB4", FAINT = "rgba(255,255,255,.32)", INK = "#fff";
var A = 'dur="' + T + 's" repeatCount="indefinite"';
function kt(a){ return a.join(";"); }
// opacity: hidden until a, fully in by b, holds until e (default .96)
function appear(a, b, e){ e = e || .96; return '<animate attributeName="opacity" values="0;0;1;1;0" keyTimes="' + kt([0, a, b, e, 1]) + '" ' + A + '/>'; }
// opacity window: in a-b, out c-d
function win(a, b, c, d){ return '<animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="' + kt([0, a, b, c, d, 1]) + '" ' + A + '/>'; }
// stroke draw-on between a and b
function draw(len, a, b, e){ e = e || .96; return '<animate attributeName="stroke-dashoffset" values="' + kt([len, len, 0, 0, len]) + '" keyTimes="' + kt([0, a, b, e, 1]) + '" ' + A + '/>'; }
function dline(d, col, w, len, a, b, extra){ len = 100; return '<path d="' + d + '" pathLength="100" fill="none" stroke="' + col + '" stroke-width="' + w + '" stroke-linecap="round" stroke-dasharray="' + len + '" stroke-dashoffset="' + len + '" ' + (extra || "") + '>' + draw(len, a, b) + '</path>'; }
// element at 0,0 moved along an absolute path between a and b
function move(path, a, b, e){ e = e || .96; return '<animateMotion path="' + path + '" keyPoints="0;0;1;1;0" keyTimes="' + kt([0, a, b, e, 1]) + '" calcMode="linear" ' + A + '/>'; }
function rot(vals, times, cx, cy){ return '<animateTransform attributeName="transform" type="rotate" values="' + vals.map(function(v){ return v + " " + cx + " " + cy; }).join(";") + '" keyTimes="' + kt(times) + '" ' + A + '/>'; }
function lbl(x, y, t, col, anim, anchor){ return '<text x="' + x + '" y="' + y + '" fill="' + (col || INK) + '" font-size="12" font-weight="800" text-anchor="' + (anchor || "start") + '" opacity="0">' + t + anim + '</text>'; }
function ball(x, y, r){ return '<circle cx="' + x + '" cy="' + y + '" r="' + (r || 6) + '" fill="#fff"/>'; }
function mball(path, a, b, r, col){ return '<circle r="' + (r || 6) + '" fill="' + (col || "#fff") + '">' + move(path, a, b) + '</circle>'; }
function flag(x, y){ return '<path d="M' + x + ',' + y + 'V' + (y - 26) + '" stroke="#fff" stroke-width="2"/><path d="M' + x + ',' + (y - 26) + 'l14,5l-14,5z" fill="' + GOOD + '"/><ellipse cx="' + x + '" cy="' + y + '" rx="6" ry="2.5" fill="#0b1f16"/>'; }
function target(x, y, t, anchor){ return '<text x="' + x + '" y="' + y + '" fill="' + FAINT + '" font-size="11" font-weight="800" letter-spacing="1" text-anchor="' + (anchor || "start") + '">' + t + '</text>'; }

var S = {};
S.station = {label: "Setup station", view: "Top view · target right", steps: ["Stick 1 on the target line", "Stick 2 along your toes", "Stick 3 = ball position"], svg: function(){
  return target(250, 26, "TARGET →") + '<path d="M40,100H312" stroke="' + FAINT + '" stroke-dasharray="3 6"/>' + flag(316, 100)
   + dline("M40,86H284", STK, 5, 244, .04, .16) + lbl(42, 77, "Target line", STK, appear(.1, .16))
   + '<g opacity="0"><rect x="126" y="160" width="24" height="13" rx="6" fill="#E8F1EA"/><rect x="172" y="160" width="24" height="13" rx="6" fill="#E8F1EA"/>' + appear(.3, .36) + '</g>'
   + dline("M40,146H284", STK, 5, 244, .36, .48) + lbl(42, 138, "Toe line", STK, appear(.42, .48))
   + dline("M161,190V112", STK, 5, 78, .56, .66) + lbl(170, 126, "Ball position", STK, appear(.6, .66))
   + dline("M161,100H310", GOOD, 3, 149, .74, .88) + '<circle r="6" fill="#fff">' + move("M161,100H306", .74, .88) + '</circle>'
   + lbl(300, 122, "✓", GOOD, appear(.88, .9), "middle"); }};
S.gate = {label: "Start-line gate", view: "Down the line", steps: ["Gate a few feet ahead", "Open face starts it left", "Start it through the gate"], svg: function(){
  return '<path d="M118,200L222,200L196,22L144,22Z" fill="rgba(255,255,255,.06)"/>' + flag(170, 44) + '<path d="M170,176V48" stroke="' + FAINT + '" stroke-dasharray="3 6"/>'
   + dline("M150,152L153,116", STK, 5, 37, .04, .14) + dline("M190,152L187,116", STK, 5, 37, .08, .18) + lbl(198, 132, "Gate", STK, appear(.12, .18))
   + '<path d="M170,182Q168,120 86,58" pathLength="100" fill="none" stroke="' + BAD + '" stroke-width="3" stroke-dasharray="100" stroke-dashoffset="100" opacity="0">' + draw(100, .36, .5) + win(.35, .36, .6, .62) + '</path>'
   + '<circle r="5" fill="' + BAD + '" opacity="0">' + move("M170,182Q168,120 86,58", .36, .5) + win(.35, .36, .58, .62) + '</circle>'
   + lbl(70, 48, "✕ Slice", BAD, win(.48, .5, .6, .62))
   + dline("M170,182V50", GOOD, 3, 132, .68, .84) + mball("M170,182V50", .68, .84)
   + lbl(184, 96, "✓ Through", GOOD, appear(.8, .84)); }};
function pathScene(hook){
  var rail = hook ? "M194,86H292" : "M56,86H156", bad = hook ? "M70,170L280,40" : "M70,40L280,170", good = "M60,170Q175,40 290,170";
  return target(250, 24, "TARGET →") + target(16, 40, "OUT") + target(16, 192, "IN") + '<path d="M16,104H324" stroke="' + FAINT + '" stroke-dasharray="3 6"/>'
   + dline(rail, STK, 5, 98, .04, .16) + lbl(hook ? 196 : 58, 76, "Rail", STK, appear(.1, .16))

   + '<path d="' + bad + '" pathLength="100" fill="none" stroke="' + BAD + '" stroke-width="3" stroke-dasharray="100" stroke-dashoffset="100" opacity="0">' + draw(100, .36, .5) + win(.35, .36, .6, .62) + '</path>'
   + '<rect x="-8" y="-3" width="16" height="6" rx="2" fill="#fff" opacity="0">' + move(bad, .36, .5) + win(.35, .36, .5, .52) + '</rect>'
   + lbl(hook ? 214 : 96, hook ? 62 : 62, "✕ Hits the rail", BAD, win(.46, .5, .6, .62))
   + dline(good, GOOD, 3, 300, .68, .84)
   + '<rect x="-8" y="-3" width="16" height="6" rx="2" fill="#fff" opacity="0">' + move(good, .68, .84) + win(.67, .68, .84, .86) + '</rect>'
   + '<circle r="6" fill="#fff">' + move("M175,104H318", .76, .88) + '</circle>'
   + lbl(214, 156, "✓ Inside path", GOOD, appear(.82, .86)); }
S.path = {label: "Path rail", view: "Top view · target right", steps: ["Rail just outside the ball", "Out-to-in hits the rail", "Swing from the inside"], svg: function(){ return pathScene(false); }};
S.pathHook = {label: "Path rail", view: "Top view · target right", steps: ["Rail outside, past the ball", "Too far in-to-out hits it", "Swing square through"], svg: function(){ return pathScene(true); }};
S.face = {label: "Face control", view: "Top view · target right", steps: ["Open face starts it left", "Rotate the face to square", "Hold it square to target"], svg: function(){
  return target(250, 24, "TARGET →") + '<path d="M16,104H324" stroke="' + FAINT + '" stroke-dasharray="3 6"/>'
   + '<g><rect x="156" y="80" width="9" height="48" rx="3" fill="#E8F1EA"/><path d="M165,104h22" stroke="' + GOOD + '" stroke-width="3" stroke-linecap="round"/>' + rot([-24, -24, -24, 0, 0, -24], [0, .33, .4, .55, .96, 1], 160, 104) + '</g>'
   + '<path d="M176,104L300,46" pathLength="100" stroke="' + BAD + '" stroke-width="3" stroke-linecap="round" stroke-dasharray="100" stroke-dashoffset="100" opacity="0">' + draw(100, .1, .26) + win(.09, .1, .3, .33) + '</path>' + lbl(232, 44, "✕ Starts left", BAD, win(.2, .26, .3, .33))
   + lbl(134, 150, "Square", GOOD, appear(.55, .6))
   + dline("M176,104H318", GOOD, 3, 142, .7, .84) + '<circle r="6" fill="#fff">' + move("M176,104H316", .7, .84) + '</circle>'
   + lbl(250, 128, "✓ On line", GOOD, appear(.84, .88)); }};
S.driver = {label: "Driver strike", view: "Face-on · target left", steps: ["Tee it high, ball forward", "Low point behind the ball", "Swing up through it"], svg: function(){
  var arc = "M320,96A128,128 0 0 1 80,67.5";
  return target(20, 24, "← TARGET") + '<path d="M16,168H324" stroke="rgba(255,255,255,.5)" stroke-width="2"/><path d="M150,168V157" stroke="#fff" stroke-width="3"/>'
   + lbl(150, 128, "Ball forward · teed high", STK, win(.06, .14, .3, .34), "middle")
   + '<path d="' + arc + '" fill="none" stroke="' + FAINT + '" stroke-width="2" stroke-dasharray="4 6"/>'
   + '<circle cx="205" cy="168" r="5" fill="' + STK + '" opacity="0">' + appear(.36, .42) + '</circle>' + lbl(205, 188, "Low point", STK, appear(.36, .42), "middle")
   + dline(arc, GOOD, 3, 300, .44, .66) + '<rect x="-9" y="-6" width="18" height="12" rx="4" fill="#E8F1EA" opacity="0">' + move(arc, .44, .66) + win(.43, .44, .66, .68) + '</rect>'
   + '<circle r="7" fill="#fff">' + move("M150,150Q100,96 24,52", .56, .74) + '</circle>'
   + lbl(96, 132, "↖ Up", GOOD, appear(.6, .66)); }};
S.strike = {label: "Low-point strike", view: "Face-on · target left", steps: ["Towel a few inches behind", "Hands ahead at impact", "Divot starts after the ball"], svg: function(){
  var arc = "M270,81.5A128,128 0 0 1 40,102.5";
  return target(20, 24, "← TARGET") + '<path d="M16,165H324" stroke="rgba(255,255,255,.5)" stroke-width="2"/>'
   + '<rect x="198" y="158" width="36" height="7" rx="2" fill="#E4ECE0" opacity="0">' + appear(.04, .12) + '</rect>' + lbl(216, 150, "Towel", STK, appear(.08, .14), "middle")
   + '<path d="M172,160L150,96" stroke="' + STK + '" stroke-width="3" stroke-linecap="round" opacity="0">' + win(.36, .42, .58, .6) + '</path>' + lbl(140, 90, "Hands ahead", STK, win(.38, .44, .58, .6), "end")
   + '<path d="' + arc + '" fill="none" stroke="' + FAINT + '" stroke-width="2" stroke-dasharray="4 6"/>'
   + dline(arc, GOOD, 3, 300, .44, .66) + '<rect x="-8" y="-5" width="16" height="10" rx="3" fill="#E8F1EA" opacity="0">' + move(arc, .44, .66) + win(.43, .44, .66, .68) + '</rect>'
   + '<circle r="7" fill="#fff">' + move("M175,158Q120,80 30,60", .55, .72) + '</circle>'
   + '<ellipse cx="136" cy="168" rx="20" ry="4.5" fill="#0b1f16" opacity="0">' + appear(.6, .66) + '</ellipse>' + lbl(136, 190, "Divot after the ball", GOOD, appear(.68, .74), "middle"); }};
function golfer(armsVals, armsTimes, bodyMove){
  return '<g>' + (bodyMove || "")
   + '<circle cx="170" cy="50" r="12" fill="none" stroke="#fff" stroke-width="3"/><path d="M170,62V118M156,120H184M160,120L150,188M180,120L190,188M158,76H182" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none"/>'
   + '<g><path d="M170,76L170,132L176,176" stroke="#E8F1EA" stroke-width="3" stroke-linecap="round" fill="none"/><rect x="171" y="172" width="12" height="6" rx="2" fill="#E8F1EA"/>' + rot(armsVals, armsTimes, 170, 76) + '</g></g>'; }
S.pivot = {label: "Pivot & posture", view: "Face-on · target left", steps: ["Rod just outside trail hip", "Sliding bumps the rod", "Turn in place, finish tall"], svg: function(){
  var body = '<animateTransform attributeName="transform" type="translate" values="0 0;0 0;20 0;20 0;0 0;0 0" keyTimes="0;.36;.46;.56;.62;1" ' + A + '/>';
  return target(20, 24, "← TARGET") + '<path d="M16,190H324" stroke="rgba(255,255,255,.5)" stroke-width="2"/><path d="M170,28V190" stroke="' + FAINT + '" stroke-dasharray="3 6"/>'
   + dline("M198,60V190", STK, 5, 130, .04, .16) + lbl(206, 70, "Rod", STK, appear(.1, .16))
   + golfer([0, 0, -120, -120, 0, 0, -120, 130, 130, 0], [0, .36, .46, .56, .62, .68, .76, .86, .96, 1], body)
   + lbl(236, 128, "✕ Slide", BAD, win(.44, .46, .56, .6))
   + lbl(40, 120, "✓ Turn, don't slide", GOOD, appear(.8, .86)); }};
S.speed = {label: "Speed swoosh", view: "Face-on · target left", steps: ["Hold the club by the neck", "Swing fast, light grip", "Loudest swoosh past the ball"], svg: function(){
  return target(20, 24, "← TARGET") + '<path d="M16,190H324" stroke="rgba(255,255,255,.5)" stroke-width="2"/>'
   + golfer([0, 0, -120, -120, 130, 130, 0], [0, .1, .3, .5, .58, .96, 1])
   + '<g opacity="0"><path d="M110,150q-12,-14 0,-28M96,156q-18,-22 0,-42M82,162q-24,-30 0,-56" stroke="' + GOOD + '" stroke-width="3" fill="none" stroke-linecap="round"/>' + appear(.54, .6) + '</g>'
   + lbl(70, 98, "SWOOSH", GOOD, appear(.56, .62), "middle")
   + '<rect x="236" y="40" width="10" height="120" rx="5" fill="rgba(255,255,255,.14)"/><rect x="236" y="40" width="10" height="120" rx="5" fill="' + GOOD + '" transform="rotate(180 241 100)"><animate attributeName="height" values="0;0;120;120;0" keyTimes="0;.5;.6;.96;1" ' + A + '/></rect>'
   + target(254, 50, "SPEED") + lbl(254, 70, "+mph", GOOD, appear(.6, .64))
   + '<circle cx="104" cy="176" r="18" fill="none" stroke="' + STK + '" stroke-width="3" opacity="0">' + appear(.7, .76) + '</circle>'; }};
S.chip = {label: "Landing-spot chip", view: "Face-on · target left", steps: ["Pick your landing spot", "Low flight, hips to target", "Land it, let it roll"], svg: function(){
  return target(20, 24, "← TARGET") + '<rect x="16" y="160" width="190" height="34" fill="rgba(123,224,160,.12)"/><path d="M16,160H324" stroke="rgba(255,255,255,.5)" stroke-width="2"/>' + flag(52, 160)
   + '<ellipse cx="178" cy="161" rx="15" ry="4" fill="none" stroke="' + STK + '" stroke-width="3" opacity="0">' + appear(.06, .14) + '</ellipse>' + lbl(178, 184, "Land here", STK, appear(.1, .16), "middle")
   + '<path d="M270,154Q225,98 180,156" fill="none" stroke="' + FAINT + '" stroke-width="2" stroke-dasharray="4 6" opacity="0">' + appear(.38, .44) + '</path>' + lbl(226, 104, "Low flight", INK, appear(.4, .46), "middle")
   + '<circle r="6" fill="#fff"><animateMotion path="M270,154Q225,98 180,156L56,156" keyPoints="0;0;.48;1;1;0" keyTimes="0;.66;.74;.9;.96;1" calcMode="linear" ' + A + '/></circle>'
   + lbl(110, 148, "Roll", GOOD, appear(.78, .84), "middle"); }};
S.lag = {label: "Lag ladder", view: "Top view · putting mat", steps: ["Lag to 20 ft", "Then 30 ft", "Then 40 ft, all inside 3 ft"], svg: function(){
  var z = [[160, .06, .22, .04], [230, .38, .56, .36], [300, .7, .88, .68]], ft = ["20 FT", "30 FT", "40 FT"], s = '<rect x="18" y="62" width="306" height="88" rx="12" fill="rgba(255,255,255,.08)"/>' + ball(40, 106);
  z.forEach(function(q, i){ s += '<path d="M' + q[0] + ',66V146" stroke="' + FAINT + '" stroke-dasharray="3 5"/>' + target(q[0], 54, ft[i], "middle")
    + '<circle cx="' + q[0] + '" cy="106" r="14" fill="none" stroke="' + GOOD + '" stroke-width="2.5" opacity="0">' + appear(q[3], q[1]) + '</circle>'
    + '<circle r="5.5" fill="#fff" opacity="0">' + move("M40,106L" + (q[0] - 4) + "," + (104 + i), q[1], q[2]) + appear(q[1] - .01, q[1]) + '</circle>'; });
  return s + lbl(170, 180, "✓ Every putt inside 3 ft", GOOD, appear(.9, .92), "middle"); }};
S.mirror = {label: "Mirror start line", view: "Top view · putting", steps: ["Eyes over the ball", "Shoulders square to the line", "Roll it through the gate"], svg: function(){
  return '<rect x="92" y="64" width="110" height="82" rx="8" fill="rgba(190,220,240,.16)" stroke="rgba(255,255,255,.5)"/>' + target(96, 56, "MIRROR")
   + '<path d="M146,104H310" stroke="' + FAINT + '" stroke-dasharray="3 6"/><circle cx="240" cy="95" r="3.5" fill="#fff"/><circle cx="240" cy="113" r="3.5" fill="#fff"/><circle cx="308" cy="104" r="8" fill="#0b1f16" stroke="#fff" stroke-width="1.5"/>'
   + dline("M146,72V136", GOOD, 3, 64, .06, .16) + lbl(146, 170, "Eyes over ball", GOOD, appear(.1, .16), "middle")
   + dline("M98,128H196", STK, 4, 98, .38, .5) + lbl(150, 190, "Shoulders square", STK, appear(.42, .5), "middle")
   + '<circle r="6" fill="#fff">' + move("M146,104H306", .7, .86) + '</circle>' + lbl(276, 84, "✓ Gate", GOOD, appear(.78, .82)); }};
S.read = {label: "Green read", view: "Top view · practice green", steps: ["Find the fall line", "Pick an aim point above", "Roll it, check the Reader"], svg: function(){
  var s = '<ellipse cx="170" cy="104" rx="156" ry="90" fill="rgba(255,255,255,.08)"/>';
  [[60, 60], [120, 50], [180, 54], [240, 58], [90, 112], [150, 104], [210, 112], [280, 110]].forEach(function(p, i){
    s += '<path d="M' + p[0] + ',' + p[1] + 'v16m-5,-6l5,6l5,-6" stroke="' + STK + '" stroke-width="2.5" fill="none" stroke-linecap="round" opacity="0">' + appear(.04 + i * .02, .1 + i * .02) + '</path>'; });
  return s + lbl(28, 30, "Fall line ↓", STK, appear(.12, .18))
   + '<circle cx="252" cy="88" r="7" fill="#0b1f16" stroke="#fff" stroke-width="1.5"/>'
   + '<path d="M84,150L236,42" stroke="#fff" stroke-width="2" stroke-dasharray="4 5" opacity="0">' + appear(.38, .44) + '</path><circle cx="236" cy="42" r="5" fill="none" stroke="#fff" stroke-width="2" opacity="0">' + appear(.4, .46) + '</circle>' + lbl(244, 38, "Aim", INK, appear(.42, .48))
   + dline("M84,150Q196,28 252,88", GOOD, 3, 230, .68, .86) + '<circle r="6" fill="#fff">' + move("M84,150Q196,28 252,88", .68, .86) + '</circle>'
   + lbl(256, 176, "✓ Reader agrees", GOOD, appear(.88, .9), "middle"); }};

var KIND_BY_ID = {AS01: "station", AS02: "gate", AS03: "path", WG01: "read", PT01: "lag", PT02: "mirror", D06: "path", D07: "pivot", D10: "path", D16: "path", D24: "chip", JM01: "chip", JM02: "chip", JM03: "chip", JM04: "chip", CC01: "strike", CC02: "path", CC03: "pivot", BH01: "station", BH02: "strike", BH03: "path", MB01: "pivot", MB02: "pivot", MB03: "strike", SF01: "strike", SF02: "strike", DD01: "speed", DD02: "path"};
var KIND_BY_FAULT = {F01: "strike", F02: "strike", F03: "path", F04: "face", F05: "pathHook", F06: "driver", F07: "pivot", F08: "pivot", F09: "pivot", F10: "pivot", F11: "speed", F12: "strike", SETUP: "station", PUTT_READ: "read", PUTT_PACE: "lag", PUTT_START: "mirror"};
function kindFor(d){ return KIND_BY_ID[d.id] || KIND_BY_FAULT[d.fault_id] || "station"; }

var GLYPH = {
  station: '<path d="M4 8h16M4 16h16M12 21v-9"/><circle cx="12" cy="11" r="1.6"/>',
  gate: '<path d="M8 20l1-9M16 20l-1-9"/><path d="M12 20V4M9 7l3-3 3 3"/>',
  path: '<path d="M3 19C8 7 16 7 21 19"/><circle cx="12" cy="10.2" r="1.8"/><path d="M4 6h7"/>',
  pathHook: '<path d="M3 19C8 7 16 7 21 19"/><circle cx="12" cy="10.2" r="1.8"/><path d="M13 6h7"/>',
  face: '<path d="M3 12h18" stroke-dasharray="2 3"/><rect x="8" y="5" width="3.5" height="14" rx="1.2" transform="rotate(-18 10 12)"/><circle cx="15" cy="12" r="1.8"/>',
  driver: '<path d="M3 19h18M14 19v-4"/><circle cx="14" cy="12.5" r="2.2"/><path d="M4 7l5 4"/>',
  strike: '<path d="M3 16h18"/><circle cx="13" cy="13.5" r="2.2"/><path d="M5 19c2 1.2 4 1.2 6 0"/>',
  pivot: '<circle cx="11" cy="5" r="2.2"/><path d="M11 7.5v7M8 14.5h6M9 14.5l-1.5 6M13 14.5l1.5 6"/><path d="M18 9v12"/>',
  speed: '<path d="M4 18C6 9 13 4 20 5"/><path d="M7 20c1-3 3-5 6-6M3 12c2-1 4-1 6 0"/>',
  chip: '<path d="M3 19h18"/><path d="M19 19c-2-6-6-6-8 0"/><path d="M5 19V9l4 1.5L5 12"/>',
  lag: '<rect x="3" y="7" width="18" height="10" rx="2"/><path d="M9 7v10M14 7v10M19 7v10"/><circle cx="5.5" cy="12" r="1.3"/>',
  mirror: '<rect x="4" y="6" width="11" height="12" rx="2"/><circle cx="9.5" cy="12" r="1.6"/><path d="M15 12h6"/>',
  read: '<path d="M6 5v6M4 9l2 2 2-2M14 5v6M12 9l2 2 2-2"/><circle cx="18" cy="17" r="2"/><path d="M5 19c4-6 8-6 11-3"/>'
};
function glyph(kind){ return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + (GLYPH[kind] || GLYPH.station) + '</svg>'; }
function scene(kind){ return S[kind] || S.station; }
function svg(kind){ var sc = scene(kind);
  return '<svg class="demo-svg" viewBox="0 0 340 200" role="img" aria-label="' + sc.label + ' animation, left-handed" data-kind="' + kind + '" font-family="-apple-system,BlinkMacSystemFont,Helvetica,Arial,sans-serif">' + sc.svg() + '</svg>'; }
// player: returns {stop} ; root element has .demo-svg, [data-step] pills, .demo-cap and [data-demo=play]
function attach(rootEl){
  var s = rootEl && rootEl.querySelector(".demo-svg"); if (!s || !s.pauseAnimations) return null;
  var sc = scene(s.getAttribute("data-kind")), pills = rootEl.querySelectorAll("[data-step]"), cap = rootEl.querySelector(".demo-cap"), play = rootEl.querySelector('[data-demo="play"]');
  var last = -1, raf = 0;
  function sync(){ if (!s.isConnected) return; var t = s.getCurrentTime() % T, st = t < T * .33 ? 0 : t < T * .66 ? 1 : 2;
    if (st !== last){ last = st; pills.forEach(function(p, i){ p.classList.toggle("on", i === st); p.setAttribute("aria-pressed", i === st); }); if (cap) cap.textContent = sc.steps[st]; }
    var paused = s.animationsPaused(); if (play){ play.classList.toggle("paused", paused); play.setAttribute("aria-label", paused ? "Play" : "Pause"); }
    raf = requestAnimationFrame(sync); }
  sync();
  return {
    toggle: function(){ if (s.animationsPaused()) s.unpauseAnimations(); else s.pauseAnimations(); },
    replay: function(){ s.setCurrentTime(0); s.unpauseAnimations(); },
    step: function(i){ s.setCurrentTime(T * [.2, .52, .9][i]); s.pauseAnimations(); },
    stop: function(){ cancelAnimationFrame(raf); }
  };
}
var api = {T: T, kindFor: kindFor, glyph: glyph, svg: svg, scene: scene, attach: attach, kinds: Object.keys(S)};
if (typeof module !== "undefined" && module.exports) module.exports = api; else root.CaddieDemos = api;
})(typeof window !== "undefined" ? window : this);
