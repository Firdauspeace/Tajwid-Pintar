{
const $ = id => document.getElementById(id), T = THREE;
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const isAr = s => /[\u0621-\u064a]/.test(s);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
/* balut teks Arab di dalam ayat Melayu */
const mix = s => esc(s).replace(/[\u0600-\u06ff\u0640]+(?: +[\u0600-\u06ff\u0640]+)*/g, m => `<span class="ar">${m}</span>`);
const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;

/* ---------- simpanan ---------- */
const KEY = "wira-tajwid-4";
let db = { last: "", players: {} };
try { db = JSON.parse(localStorage.getItem(KEY)) || db; } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch {} };
const COLORS = ["#ff5d73", "#2f8cff", "#19b37d", "#ff9d1c", "#9a5cf0"];
let me = { name: "", girl: false, col: 1, stars: {}, open: false };
if (Object.hasOwn(db.players, db.last)) me = db.players[db.last];

/* ---------- bunyi ---------- */
let ac, muted = false, beat = 0, nextT = 0;
function audio() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch {} }
function note(f, t = 0, d = .25, v = .12, type = "triangle") {
  if (!ac || muted) return;
  const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t;
  o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.001, s + d);
  o.connect(g).connect(ac.destination); o.start(s); o.stop(s + d);
}
const sfx = {
  ok: () => [523, 659, 784, 1047].forEach((f, i) => note(f, i * .08, .3, .16)), no: () => { note(300, 0, .25, .14); note(230, .16, .35, .14); },
  coin: () => { note(988, 0, .1, .08); note(1319, .07, .2, .08); }, move: () => note(440, 0, .08, .06),
  win: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => note(f, i * .13, .4, .17))
};
const SC = [523, 587, 659, 784, 880, 1047], TUNE = [0,2,3,2,4,3,2,-1,1,2,3,1,2,0,1,-1,3,4,5,4,3,2,3,-1,2,3,2,1,0,2,0,-1];
function music() {
  if (!ac || muted || ac.state !== "running" || state.mode === "card") { nextT = 0; return; }
  if (nextT < ac.currentTime) nextT = ac.currentTime + .05;
  while (nextT < ac.currentTime + .2) {
    const n = TUNE[beat % 32], at = nextT - ac.currentTime;
    if (n >= 0) note(SC[n], at, .22, .035);
    if (beat % 4 === 0) note(beat % 8 ? 196 : 131, at, .2, .07, "sine");
    beat++; nextT += .19;
  }
}

/* ---------- pentas 3D ---------- */
/* melengkungkan dunia supaya nampak seperti planet kecil */
const BEND = .0032;
T.ShaderLib.depth.vertexShader = T.ShaderLib.depth.vertexShader.replace("#include <project_vertex>", T.ShaderChunk.project_vertex); /* bayang tidak dilengkungkan */
T.ShaderChunk.project_vertex = T.ShaderChunk.project_vertex.replace("gl_Position =", `mvPosition.y -= mvPosition.z * mvPosition.z * ${BEND};\ngl_Position =`);
let R;
try { R = new T.WebGLRenderer({ canvas: $("c"), antialias: true }); }
catch { document.querySelector("#start header p").textContent = "Peranti ini tidak menyokong 3D (WebGL). Cuba pelayar lain."; throw new Error("WebGL"); }
R.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, .1, 260);
scene.fog = new T.Fog("#bfeaff", 45, 105);
const hemi = new T.HemisphereLight("#ffffff", "#c9b8e8", 2.1), sun = new T.DirectionalLight("#fff3d0", 2.2);
sun.position.set(5, 10, 9); scene.add(hemi, sun);
R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .03; sun.shadow.bias = -.0006;
Object.assign(sun.shadow.camera, { left: -4.6, right: 4.6, top: 4.6, bottom: -3, near: 4, far: 26 });
const matC = {}, mat = c => matC[c] || (matC[c] = new T.MeshLambertMaterial({ color: c }));
const geoC = {}, geo = (k, ...a) => geoC[k + a] || (geoC[k + a] = new T[k + "Geometry"](...a));
const M = (k, a, c, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx) => { const m = new T.Mesh(geo(k, ...a), typeof c === "string" ? mat(c) : c); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.frustumCulled = false; /* lengkungan dunia mengelirukan penapis kamera */ return m; };
const ball = (r, c, x, y, z, ...s) => M("Sphere", [r, 20, 14], c, x, y, z, ...s), cyl = (a, b, h, c, x, y, z, ...s) => M("Cylinder", [a, b, h, 18], c, x, y, z, ...s), box = (w, h, d, c, x, y, z) => M("Box", [w, h, d], c, x, y, z);
const grp = (...m) => { const g = new T.Group(); g.add(...m); return g; };

const hero = makeHero, pose = poseHero; /* rujuk hero.js */

/* ---------- dunia ---------- */
const WORLDS = [
  { sky: "#8fdcff", ground: "#86dc6a", path: "#ffe3a3", line: "#ffffff", css: "#c9f2a8" },
  { sky: "#7fe6f2", ground: "#ffe19a", path: "#ff9f7a", line: "#fff4d8", css: "#ffe19a" },
  { sky: "#ffc4e4", ground: "#ff9ecb", path: "#fff0c9", line: "#ff6fae", css: "#ffc9e3" },
  { sky: "#6f7ff0", ground: "#8d7be8", path: "#ffd98a", line: "#fff6da", css: "#cfc8ff" }
];
const PROPS = [
  [() => grp(cyl(.18, .26, 1.4, "#a5683e", 0, .7, 0), ball(1.1, "#3fbf5b", 0, 2.2, 0), ball(.75, "#5fd873", .55, 2.8, .2), ball(.13, "#ff5d73", .6, 2.1, .9), ball(.13, "#ff5d73", -.4, 2.5, .95)),
   () => grp(...[0, 1, 2].flatMap(i => { const x = i * .7 - .7, h = .6 + i % 2 * .35, c = pick(["#ff6b9d", "#ffffff", "#ffc928", "#a56bff"]); return [cyl(.04, .04, h, "#2f9e4a", x, h / 2, 0), ...[0, 1, 2, 3, 4].map(k => ball(.14, c, x + Math.cos(k * 1.257) * .17, h + Math.sin(k * 1.257) * .17, 0)), ball(.12, "#ffb300", x, h, .08)]; })),
   () => grp(cyl(.16, .22, .6, "#fff3e0", 0, .3, 0), M("Sphere", [.6, 20, 12, 0, 6.283, 0, 1.6], "#ff5d5d", 0, .5, 0), ball(.1, "#ffffff", .2, .95, .4), ball(.12, "#ffffff", -.25, .85, .42))],
  [() => { const g = grp(cyl(.14, .22, 3, "#b97b4a", 0, 1.5, 0), ball(.18, "#8a5230", .2, 2.9, .15), ball(.18, "#8a5230", -.15, 2.85, .2)); for (let i = 0; i < 7; i++) { const a = i * .9, l = ball(.9, "#2fbf71", Math.cos(a) * .8, 2.95, Math.sin(a) * .8, 1, .12, .32); l.rotation.set(0, -a, 0); l.rotation.z = -.35; g.add(l); } g.rotation.z = rnd(-.12, .12); return g; },
   () => { const g = grp(cyl(.05, .05, 2, "#ffffff", 0, 1, 0), M("Cone", [1.25, .6, 10], "#ff5d73", 0, 2.1, 0), M("Cone", [.8, .42, 10], "#ffffff", 0, 2.26, 0)); return g; },
   () => grp(box(.9, .5, .9, "#f7cc75", 0, .25, 0), cyl(.25, .28, .6, "#f7cc75", 0, .8, 0), M("Cone", [.34, .4, 14], "#ff8b5e", 0, 1.3, 0), ball(.4, "#ff6b6b", 1.1, .4, .3))],
  [() => { const c = pick(["#ff4f8b", "#5cc8ff", "#ffd02e", "#7ed957"]); const s = M("Torus", [.52, .09, 8, 24], "#ffffff", 0, 2.4, .32); return grp(cyl(.08, .08, 2, "#ffffff", 0, 1, 0), ball(.85, c, 0, 2.4, 0, 1, 1, .42), s); },
   () => grp(cyl(.5, .36, .7, "#d98b4a", 0, .35, 0), ball(.58, "#fff3f8", 0, .9, 0, 1, .7, 1), ball(.4, "#ff8fc0", 0, 1.3, 0, 1, .75, 1), ball(.14, "#e0243f", 0, 1.68, 0)),
   () => { const g = M("Torus", [.65, .28, 12, 24], "#e0a05a", 0, .85, 0), i = M("Torus", [.65, .29, 12, 24], pick(["#ff7db8", "#a87bff", "#7ae0d0"]), 0, .85, .06); return grp(g, i); }],
  [() => { const g = grp(box(2, 1.5, 1.6, "#fff6da", 0, .75, 0), M("Sphere", [.85, 22, 14, 0, 6.283, 0, 1.6], "#28c7b7", 0, 1.5, 0), ball(.1, "#ffc928", 0, 2.5, 0)); for (const s of [-1, 1]) g.add(cyl(.16, .2, 2.6, "#fff6da", s * 1.2, 1.3, .5), M("Cone", [.26, .55, 14], "#28c7b7", s * 1.2, 2.85, .5)); g.add(box(.5, .9, .05, "#5a4bc4", 0, .45, .81)); return g; },
   () => grp(cyl(.06, .08, 2.2, "#3d3494", 0, 1.1, 0), box(.5, .62, .5, new T.MeshBasicMaterial({ color: "#ffd34d" }), 0, 2.4, 0), M("Cone", [.44, .35, 4], "#3d3494", 0, 2.88, 0)),
   () => grp(cyl(.16, .22, .9, "#6b4a8f", 0, .45, 0), M("Cone", [.95, 1.3, 14], "#4cc9b0", 0, 1.4, 0), M("Cone", [.7, 1.1, 14], "#6fe3c8", 0, 2.1, 0))]
];
const ground = new T.Mesh(new T.PlaneGeometry(160, 150, 40, 60), new T.MeshLambertMaterial()); ground.rotation.x = -1.57; ground.position.set(0, -.02, -55);
const path = new T.Mesh(new T.PlaneGeometry(8.4, 150, 4, 60), new T.MeshLambertMaterial()); path.rotation.x = -1.57; path.position.set(0, 0, -55); path.receiveShadow = true;
const lineM = new T.MeshLambertMaterial(), moving = new T.Group(), sky = new T.Group(); scene.add(ground, path, moving, sky);
let props = [], stones = [];
for (let i = 0; i < 24; i++) for (const x of [-4.2, -1.35, 1.35, 4.2]) { const e = Math.abs(x) > 4, s = new T.Mesh(e ? geo("Sphere", .28, 12, 8) : geo("Box", .14, .03, 1.4), lineM); s.position.set(x, .02, -i * 4); moving.add(s); stones.push(s); }
/* langit: matahari senyum, awan, pelangi */
const fl = c => new T.MeshBasicMaterial({ color: c, fog: false });
const sunny = grp(new T.Mesh(geo("Sphere", 5, 28, 18), fl("#ffd83d")), ...[-1, 1].map(s => { const m = new T.Mesh(geo("Sphere", .5, 12, 8), fl("#7a4a00")); m.position.set(s * 1.5, .8, 4.8); m.scale.y = 1.4; return m; }), (() => { const m = new T.Mesh(geo("Torus", 1.4, .24, 8, 20, Math.PI), fl("#7a4a00")); m.rotation.z = Math.PI; m.position.set(0, -.5, 4.9); return m; })());
const rays = new T.Group(); for (let i = 0; i < 12; i++) { const r = new T.Mesh(geo("Cone", .8, 2.6, 4), fl("#ffb928")), a = i / 12 * 6.283; r.position.set(Math.cos(a) * 6.8, Math.sin(a) * 6.8, 0); r.rotation.z = a - 1.57; rays.add(r); } sunny.add(rays); sky.add(sunny);
["#ff5d73", "#ff9d3c", "#ffe14d", "#5fd873", "#4db8ff", "#a87bff"].forEach((c, i) => { const m = new T.Mesh(new T.TorusGeometry(34 - i * 1.3, .68, 6, 50, Math.PI), fl(c)); m.position.set(0, 12, -96); sky.add(m); });
const clouds = []; for (let i = 0; i < 9; i++) { const w = fl("#ffffff"), g = new T.Group(); [[0, 0, 1.6], [1.6, -.2, 1.2], [-1.6, -.25, 1.15], [.7, .8, 1.1]].forEach(([x, y, r]) => { const m = new T.Mesh(geo("Sphere", 1, 14, 10), w); m.position.set(x, y, 0); m.scale.setScalar(r); g.add(m); }); g.position.set(rnd(-42, 42), rnd(22, 36), rnd(-85, -55)); clouds.push(g); sky.add(g); }
sky.traverse(o => o.frustumCulled = false);
function setWorld(i) {
  const w = WORLDS[i]; scene.background = new T.Color(w.sky); scene.fog.color.set(w.sky); ground.material.color.set(w.ground); path.material.color.set(w.path); lineM.color.set(w.line);
  props.forEach(p => moving.remove(p)); props = [];
  for (let k = 0; k < 46; k++) { const p = pick(PROPS[i])(), s = k % 2 ? 1 : -1; p.position.set(s * (k % 4 < 2 ? rnd(6, 8.5) : rnd(10.5, 22)), 0, -k * 2.1); p.scale.setScalar(rnd(.95, 1.5)); moving.add(p); props.push(p); }
}
function resize() {
  const w = innerWidth, h = innerHeight; R.setSize(w, h, false); cam.aspect = w / h;
  /* pastikan tiga laluan sentiasa muat di skrin menegak */
  cam.fov = Math.min(82, Math.max(50, 2 * Math.atan(.5 / cam.aspect) * 180 / Math.PI)); cam.updateProjectionMatrix();
}
addEventListener("resize", resize);

/* ---------- papan teks ---------- */
const LANE = [-2.7, 0, 2.7], GC = ["#e8384f", "#1f7ae0", "#12875a"];
function sign(text, bg, w = 256, h = 176) {
  const c = document.createElement("canvas"); c.width = w * 2; c.height = h * 2; const x = c.getContext("2d"); x.scale(2, 2);
  x.fillStyle = "#fff"; x.fillRect(0, 0, w, h); x.fillStyle = bg; x.fillRect(9, 9, w - 18, h - 18);
  const ar = isAr(text); x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = ar ? "alphabetic" : "middle"; if (ar) x.direction = "rtl";
  let lines = [text], size = ar ? 84 : 54; const font = () => x.font = ar ? `${size}px Quranic,serif` : `800 ${size}px Baloo,sans-serif`; font();
  if (!ar && x.measureText(text).width > w - 40) lines = text.split(" ").reduce((a, k) => { const l = a[a.length - 1]; l && x.measureText(l + " " + k).width <= w - 40 ? a[a.length - 1] = l + " " + k : a.push(k); return a; }, []);
  while (size > 18 && (Math.max(...lines.map(l => x.measureText(l).width)) > w - 36 || lines.length * size > h - 26)) { size -= 2; font(); }
  lines.forEach((l, i) => x.fillText(l, w / 2, ar ? h / 2 + size * .28 : h / 2 + (i - (lines.length - 1) / 2) * size + size * .06));
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
function gate(text, i) {
  const g = new T.Group(), c = GC[i], m = new T.Mesh(geo("Plane", 2.35, 1.62), new T.MeshBasicMaterial({ map: sign(text, c), fog: false })); m.position.set(0, 3.1, .16);
  g.add(cyl(.17, .2, 3, c, -1.15, 1.5, 0), cyl(.17, .2, 3, c, 1.15, 1.5, 0), box(2.5, 1.76, .24, "#ffffff", 0, 3.1, 0), ball(.27, "#ffd34d", -1.15, 4.05, 0), ball(.27, "#ffd34d", 1.15, 4.05, 0), m);
  g.position.x = LANE[i]; g.userData.tex = m.material; return g;
}
const drop = o => { moving.remove(o); if (o.userData.tex) { o.userData.tex.map.dispose(); o.userData.tex.dispose(); } };

/* ---------- konfeti ---------- */
const bits = [];
function burst(x, y, z, n = 36) { if (calm) n = 8; for (let i = 0; i < n; i++) { const m = M("Box", [.16, .16, .05], pick([...COLORS, "#ffe14d", "#ffffff"]), x, y, z); m.userData = { v: new T.Vector3(rnd(-5, 5), rnd(3, 9), rnd(-3, 4)), l: rnd(.9, 1.8) }; scene.add(m); bits.push(m); } }

/* ---------- keadaan permainan ---------- */
const state = { mode: "start" };
let boy, girl, player, clock = 0;
function cast() {
  [boy, girl, player].forEach(h => h && scene.remove(h));
  const c = COLORS[me.col] || COLORS[0]; boy = hero(false, c); girl = hero(true, c); player = hero(me.girl, c);
  boy.position.set(-.62, 0, 0); girl.position.set(.62, 0, 0); boy.rotation.y = .12; girl.rotation.y = -.12; player.scale.setScalar(1.22); scene.add(boy, girl, player); vis();
}
function vis() { const s = state.mode === "start"; boy.visible = girl.visible = s; player.visible = !s; }
function show(id) { ["start", "map", "hud"].forEach(k => $(k).hidden = k !== id); }

/* mula */
function paintStart() {
  $("pL").setAttribute("aria-pressed", !me.girl); $("pP").setAttribute("aria-pressed", !!me.girl);
  $("cols").innerHTML = COLORS.map((c, i) => `<button type="button" data-i="${i}" style="background:${c}" aria-label="Warna baju ${i + 1}" aria-pressed="${i === me.col}"></button>`).join("");
}
$("pL").onclick = () => { me.girl = false; paintStart(); cast(); }; $("pP").onclick = () => { me.girl = true; paintStart(); cast(); };
$("cols").onclick = e => { const i = e.target.dataset.i; if (i) { me.col = +i; paintStart(); cast(); } };
$("form").onsubmit = e => {
  e.preventDefault(); audio(); sfx.ok();
  const n = $("name").value.trim().slice(0, 14) || "Wira", old = Object.hasOwn(db.players, n) ? db.players[n] : null;
  me = { name: n, girl: me.girl, col: me.col, stars: old ? old.stars : {}, total: old ? old.total || 0 : 0, id: old?.id, sent: old?.sent, open: old ? old.open : false };
  Object.defineProperty(db.players, n, { value: me, enumerable: true, writable: true, configurable: true }); db.last = n; save(); $("name").blur(); map();
};
function toStart() { state.mode = "start"; clearLevel(); setWorld(0); $("name").value = me.name; paintStart(); cast(); show("start"); }
$("swap").onclick = () => { me = { name: "", girl: me.girl, col: me.col, stars: {}, open: false }; toStart(); };

/* peta */
const best = i => me.stars[i] || 0, unlocked = i => me.open || i === 0 || best(i - 1) > 0;
function map() {
  state.mode = "map"; clearLevel(); show("map"); $("card").hidden = true; cast();
  $("hi").textContent = `Jom, ${me.name}!`; $("open").hidden = me.open; $("total").textContent = "★ " + (me.total || 0);
  let now = LEVELS.findIndex((_, i) => unlocked(i) && !best(i));
  $("babs").innerHTML = CHAPTERS.map((c, k) => `<section class="bab" style="--b:${WORLDS[k].css}"><h3>Bab ${k + 1}: ${esc(c.name)}</h3><p>${esc(c.world)}</p><div class="lv">` + LEVELS.map((l, i) => l.ch !== k ? "" : `<button data-l="${i}" class="${i === now ? "now" : ""}" ${unlocked(i) ? "" : "disabled"}><b>${i + 1}</b><span>${esc(l.t)}</span><i aria-label="${best(i)} bintang">${unlocked(i) ? "★".repeat(best(i)) + "☆".repeat(3 - best(i)) : "<em>Kunci</em>"}</i></button>`).join("") + "</div></section>").join("");
  document.querySelector(".now")?.scrollIntoView({ block: "center" });
}
$("babs").onclick = e => { const b = e.target.closest("[data-l]"); if (b && !b.disabled) { audio(); intro(+b.dataset.l); } };
$("open").onclick = () => { me.open = true; save(); map(); };
$("quit").onclick = map;
const ICON = on => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/>${on ? '<path d="M17 9q2 3 0 6M20 6q4 6 0 12"/>' : '<path d="m17 9 5 6m0-6-5 6"/>'}</svg>`;
$("mute").innerHTML = ICON(true); $("mute").onclick = () => { muted = !muted; $("mute").innerHTML = ICON(!muted); };

/* kad */
function card(html, btns) {
  state.prev = state.mode; state.mode = "card"; const d = $("card").firstElementChild;
  d.innerHTML = html + `<div class="row" style="justify-content:center">${btns.map((b, i) => `<button class="${i ? "" : "go"}">${b[0]}</button>`).join("")}</div>`;
  $("card").hidden = false; d.scrollTop = 0;
  d.querySelectorAll(".row button").forEach((b, i) => { b.onclick = () => { $("card").hidden = true; btns[i][1](); }; if (!i) b.focus({ preventScroll: true }); });
}
function intro(i) {
  const L = LEVELS[i], r = L.rules.length === 1 && RULES[L.rules[0]], belon = L.mode === "belon";
  let h = `<h2>${esc(L.t)}</h2>`;
  if (L.note) h += `<p class="how">${mix(L.note)}</p>`;
  else if (r && !belon) h += `<p class="how">${mix(r.how)}</p>`;
  if (r) h += r.ch === 1 && r.letters.length > 5 ? `<p class="how">${mix("Huruf: " + r.letters)}</p>` : `<p class="let ar">${r.letters}</p>`;
  if (r && !belon) h += `<div class="exs">${r.ex.slice(0, 3).map(e => `<span class="ar">${e[0]}</span>`).join("")}</div>`;
  if (L.quiz) h += L.final ? `<p class="how">Semua bab bercampur. 12 soalan untuk menjadi juara!</p>` : L.rules.map(k => `<p class="how"><b>${esc(RULES[k].name)}</b>: ${mix(RULES[k].ch === 2 ? `${RULES[k].how} Contoh: ${RULES[k].ex[0][0]}` : RULES[k].letters)}</p>`).join("");
  h += `<p class="how">${belon ? "Tekan belon yang betul sahaja." : "Baca soalan, kemudian pilih pintu jawapan."}</p>`;
  card(h, [["Mula", () => play(i)], ["Peta", map]]);
}

/* papan juara: pemain yang sudah menamatkan sekurang-kurangnya satu level.
   shared = null bermakna tiada simpanan kongsi; papan guna data peranti ini sahaja. */
let shared = null, store = null, canWrite = true, syncing = false;
const doneN = p => Object.values(p.stars || {}).filter(Boolean).length;
const num = (v, max) => Math.max(0, Math.min(max, Math.floor(Number(v)) || 0));
async function sync() {
  if (!store || !canWrite || syncing) return; syncing = true;
  try {
    for (const p of Object.values(db.players)) {
      const n = doneN(p), row = { name: String(p.name).slice(0, 14), total: p.total || 0, n }, sig = JSON.stringify(row);
      if (!n || p.sent === sig) continue;
      if (!p.id) { p.id = "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10); save(); }
      await store.doc(p.id).set(row); p.sent = sig; save();
    }
  } catch (e) { if (e && e.code === "invalid_argument") canWrite = false; }
  syncing = false; paintBoard();
}
(async () => {
  try {
    const d = await window.claude?.use?.("db"); if (!d) return;
    store = d.collection("juara");
    store.orderBy("total", "desc").limit(100).onSnapshot(q => { shared = q.docs.map(x => ({ id: x.id, ...x.data() })); paintBoard(); }, () => { shared = null; store = null; paintBoard(); });
    sync();
  } catch {}
})();
function rows() {
  const mine = Object.values(db.players).map(p => ({ id: p.id, name: p.name, total: p.total || 0, n: doneN(p), me: p === me })), out = new Map();
  (shared || []).forEach(x => out.set(x.id, { name: String(x.name || "Wira").slice(0, 14), total: num(x.total, 1e6), n: num(x.n, LEVELS.length) }));
  mine.forEach((x, i) => out.set(x.id || "local" + i, x));
  return [...out.values()].filter(x => x.n).sort((a, b) => b.total - a.total || b.n - a.n).slice(0, 100);
}
function boardHtml() {
  const list = rows(), note = !shared ? "Pemain pada peranti ini sahaja." : canWrite ? "Pemain dari semua peranti." : "Markah anda disimpan pada peranti ini sahaja kerana akaun ini tiada kebenaran menulis.";
  return (list.length ? `<ol class="board">${list.map((p, i) => `<li class="${p.me ? "me" : ""}"><b>${i + 1}</b><strong>${esc(p.name)}<small>${p.n === LEVELS.length ? "Tamat semua 20 level!" : `${p.n} daripada 20 level siap`}</small></strong><em>★ ${p.total}</em></li>`).join("")}</ol>` : `<p class="how">Belum ada nama lagi. Habiskan satu level untuk masuk papan ini!</p>`) + `<p style="font-size:15px">${note}</p>`;
}
function paintBoard() { const b = $("boardBox"); if (b && !$("card").hidden) b.innerHTML = boardHtml(); }
function board() { const from = state.mode; card(`<h2>Papan Juara</h2><div id="boardBox" style="width:100%;display:grid;gap:10px">${boardHtml()}</div>`, [["Tutup", () => { state.mode = from; }]]); }
$("board1").onclick = $("board2").onclick = board;

/* ---------- soalan ---------- */
const why = (k, e) => {
  const r = RULES[k], L = e[1];
  return ({ N: `Nun sakinah bertemu huruf ${L} .`, T: `Tanwin bertemu huruf ${L} .`, M: `Mim sakinah bertemu huruf ${L} .`, Q: `Huruf ${L} bersukun di tengah kalimah.`, K: `Huruf ${L} di hujung kalimah ketika berhenti.`, AK: `Huruf ${L} bersabdu di hujung kalimah ketika berhenti.`, A: `Selepas alif lam ialah huruf ${L} .` })[e[2]] + ` Hukumnya ${r.name}.`;
};
const siblings = k => Object.keys(RULES).filter(x => x !== k && RULES[x].ch === RULES[k].ch);
const lets = k => k === "izharS" ? "ت ن ي د ف ط و".split(" ") : RULES[k].letters.split(" ");
function questions(L) {
  const n = L.final ? 12 : 8, out = (L.facts || []).map(f => ({ q: f[0], a: f[1], w: [f[2], f[3]], why: f[4] })), seen = new Set();
  const ks = shuffle(L.rules); let i = 0, guard = 0;
  while (out.length < n && ks.length && guard++ < 300) {
    const k = ks[i++ % ks.length], r = RULES[k], e = pick(r.ex), sib = shuffle(siblings(k).filter(x => !L.quiz || L.rules.includes(x))), two = sib.length < 2;
    /* cabaran: banyak soalan hukum; level biasa: campuran */
    const type = L.quiz ? (i % 4 ? "rule" : "find") : ["find", "rule", "letter"][i % 3];
    const id = type === "letter" ? type + i : type + e[0]; if (seen.has(id)) continue;
    let q;
    if (type === "rule") q = { q: CHAPTERS[r.ch].ask, ar: e[0], a: r.name, w: two ? [RULES[sib[0]].name] : sib.slice(0, 2).map(s => RULES[s].name), why: why(k, e) };
    else if (type === "find") { const a = pick(RULES[sib[0]].ex)[0]; let b; do b = pick(RULES[sib[two ? 0 : 1]].ex)[0]; while (b === a); q = { q: `Cari contoh ${r.name}`, a: e[0], w: [a, b], why: why(k, e) }; }
    else { const ok = pick(lets(k)); if (seen.has("L" + ok)) { if (lets(k).length > 2) continue; } seen.add("L" + ok);
      const bad = shuffle([...new Set(sib.flatMap(lets))].filter(x => !r.letters.split(" ").includes(x))); const pool = r.ch === 2 ? shuffle("س م ن ر ل ف ه".split(" ")) : bad;
      if (pool.length < 2) continue; q = { q: `Huruf manakah huruf ${r.name}?`, a: ok, w: pool.slice(0, 2), why: k === "izharS" ? `Semua huruf kecuali م dan ب ialah huruf ${r.name}.` : `Huruf ${r.name}: ${r.letters}` }; }
    seen.add(id); out.push(q);
  }
  return shuffle(out).slice(0, n);
}

/* ---------- main level ---------- */
let gates = [], coins = [], balls = [];
function clearLevel() { [...gates, ...coins, ...balls].forEach(drop); gates = []; coins = []; balls = []; $("ans").innerHTML = ""; $("q").hidden = true; }
function play(i) {
  clearLevel(); const L = LEVELS[i]; setWorld(L.ch); audio();
  Object.assign(state, { mode: L.mode || "run", i, L, hearts: 3, n: 0, coins: 0, lane: 1, chosen: false, done: 0, t: 0, speed: 8.5 + i * .12, right: 0, zoom: 0 });
  player.position.set(0, 0, 0); player.rotation.y = Math.PI; show("hud"); hud();
  if (state.mode === "run") { state.qs = questions(L); ask(); }
  else { state.goal = 10; state.rule = RULES[L.rules[0]]; state.good = state.rule.letters.split(" "); state.bad = "ء ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن و ه ي".split(" ").filter(x => !state.good.includes(x)); state.spawn = 0; $("q").hidden = false; $("q").innerHTML = `<p>Tangkap huruf ${esc(L.as || state.rule.name)}</p>`; }
}
function hud() { $("hearts").textContent = "♥".repeat(state.hearts) + "♡".repeat(3 - state.hearts); $("hearts").setAttribute("aria-label", state.hearts + " nyawa"); $("coins").textContent = "★ " + state.coins; $("prog").firstElementChild.style.width = 100 * state.done / (state.mode === "belon" || state.goal && state.L.mode ? state.goal : state.qs?.length || 8) + "%"; }
function toast(s) { const t = $("toast"); t.textContent = s; t.classList.remove("on"); void t.offsetWidth; t.classList.add("on"); }
function ask() {
  const q = state.qs[state.n]; state.cur = q; state.chosen = false; q.opt = shuffle([q.a, ...q.w]);
  const at = q.opt.length === 2 ? [0, 2] : [0, 1, 2]; q.lane = at;
  gates = q.opt.map((o, k) => { const g = gate(o, at[k]); g.position.z = -62; moving.add(g); return g; });
  for (let k = 0; k < 6; k++) { const c = cyl(.32, .32, .1, "#ffd02e", LANE[k < 3 ? state.n % 3 : (state.n + 1) % 3], .9, -14 - k * 3.2); c.rotation.x = 1.57; moving.add(c); coins.push(c); }
  $("q").hidden = false; $("q").innerHTML = `<p>${mix(q.q)}</p>` + (q.ar ? `<span class="ar">${q.ar}</span>` : "");
  $("ans").innerHTML = [0, 1, 2].map(l => { const k = at.indexOf(l); return k < 0 ? "<span></span>" : `<button data-l="${l}" style="background:${GC[l]}" class="${isAr(q.opt[k]) ? "ar" : ""}">${esc(q.opt[k])}</button>`; }).join("");
}
function lane(l, boost) {
  if (state.mode !== "run" || !state.cur) return; state.lane = Math.max(0, Math.min(2, l)); state.chosen = state.cur.lane.includes(state.lane); state.boost = boost; sfx.move();
  document.querySelectorAll("#ans button").forEach(b => b.classList.toggle("on", +b.dataset.l === state.lane));
}
$("ans").onclick = e => { const b = e.target.closest("[data-l]"); if (b) lane(+b.dataset.l, true); };
addEventListener("keydown", e => { if (state.mode !== "run") return; const k = e.key; if (k === "ArrowLeft" || k === "a") lane(state.lane - 1); else if (k === "ArrowRight" || k === "d") lane(state.lane + 1); else if ("123".includes(k)) lane(k - 1, true); });
let sx = null;
$("c").addEventListener("pointerdown", e => { sx = e.clientX; if (state.mode === "belon") tapBall(e.clientX, e.clientY); });
addEventListener("pointerup", e => { if (sx !== null && state.mode === "run" && Math.abs(e.clientX - sx) > 28) lane(state.lane + Math.sign(e.clientX - sx)); sx = null; });

const PRAISE = ["Hebat", "Syabas", "Bagus", "Pandai", "Alhamdulillah", "Terbaik"];
function crossed() {
  const q = state.cur, k = q.lane.indexOf(state.lane), ok = q.opt[k] === q.a; state.cur = null; state.boost = false; state.n++; state.done++;
  if (ok) { state.right++; state.coins += 5; sfx.ok(); burst(LANE[state.lane], 2.6, -1); toast(`${pick(PRAISE)}, ${me.name}!`); hud(); state.wait = .9; }
  else { state.hearts--; sfx.no(); hud(); $("ans").innerHTML = ""; card(`<h2>Hampir betul!</h2>${q.ar ? `<p class="ar big">${q.ar}</p>` : `<p class="how">${mix(q.q)}</p>`}<p class="how">Jawapannya:</p><p class="let ${isAr(q.a) ? "ar" : ""}">${esc(q.a)}</p><p class="how">${mix(q.why)}</p>`, [[state.hearts ? "Teruskan" : "Lihat keputusan", () => { state.mode = "run"; state.wait = .3; }]]); }
}
function finish() {
  const win = state.hearts > 0; clearLevel(); me.total = (me.total || 0) + state.coins; save(); state.mode = win ? "win" : "lose"; state.t = 0; $("ans").innerHTML = "";
  if (win) { sfx.win(); const s = state.hearts; me.stars[state.i] = Math.max(best(state.i), s); save(); toast("Tahniah!"); for (let i = 0; i < 4; i++) setTimeout(() => burst(rnd(-3, 3), 4, -1), i * 450); }
}
function result() {
  sync();
  const win = state.mode === "win", s = state.hearts, i = state.i, last = i === LEVELS.length - 1;
  if (!win) return card(`<h2>Cuba lagi, ${esc(me.name)}!</h2><p class="how">★ ${state.coins} dikutip. Jumlah terkumpul: ★ ${me.total}</p><p class="how">Tak mengapa. Baca nota sekali lagi, kemudian main semula.</p>`, [["Main semula", () => intro(i)], ["Peta", map]]);
  const all = LEVELS.reduce((n, _, k) => n + best(k), 0);
  card(`<h2>${last ? `${esc(me.name)} Juara Tajwid!` : `Syabas, ${esc(me.name)}!`}</h2><p class="stars" aria-label="${s} bintang">${"★".repeat(s)}<s>${"★".repeat(3 - s)}</s></p><p class="how">${last ? `Alhamdulillah, semua bab selesai. Markah level: ${all} daripada 60.` : `Level ${i + 1} selesai.`}</p><p class="let" style="font-weight:800">+ ★ ${state.coins}</p><p class="how">Jumlah bintang terkumpul: <b>★ ${me.total}</b></p>`, last ? [["Peta", map], ["Main semula", () => intro(i)]] : [["Level seterusnya", () => intro(i + 1)], ["Peta", map]]);
}

/* belon */
function spawnBall() {
  const good = Math.random() < .55, l = pick(good ? state.good : state.bad), c = pick(["#e8384f", "#1f7ae0", "#12875a", "#8a45d6", "#d6541a"]);
  const tag = new T.Mesh(geo("Circle", .68, 28), new T.MeshBasicMaterial({ transparent: true, map: letterTex(l), fog: false })); tag.position.set(0, 0, .95);
  const g = grp(ball(.88, c, 0, 0, 0, 1, 1.13, 1), M("Cone", [.16, .2, 10], c, 0, -1.05, 0), cyl(.015, .015, 1.2, "#ffffff", 0, -1.7, 0), tag);
  const free = [-3, -1, 1, 3].filter(x => !balls.some(b => Math.abs(b.userData.x - x) < 1 && b.position.y < 1.2)); const x = pick(free.length ? free : [-3, 1]);
  g.position.set(x, -1.6, -4); g.userData = { tex: tag.material, good, l, x, p: rnd(0, 6) }; moving.add(g); balls.push(g);
}
function letterTex(l) { const c = document.createElement("canvas"); c.width = c.height = 192; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, 192, 192); x.fillStyle = "#1d2b5e"; x.textAlign = "center"; x.font = "132px Quranic,serif"; const m = x.measureText(l); x.fillText(l, 96, 96 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }
const v = new T.Vector3();
function onScreen(b) { v.copy(b.position).applyMatrix4(cam.matrixWorldInverse); v.y -= v.z * v.z * BEND; const d = -v.z; v.applyMatrix4(cam.projectionMatrix); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, r: innerHeight / (2 * d * Math.tan(cam.fov * Math.PI / 360)) }; }
function tapBall(x, y) {
  let hit, bd = 1e9; for (const b of balls) { const p = onScreen(b), d = Math.hypot(p.x - x, p.y - y); if (d < p.r * 1.15 && d < bd) { bd = d; hit = b; } } if (!hit) return;
  const { good, l } = hit.userData; burst(hit.position.x, hit.position.y, hit.position.z, good ? 22 : 6); drop(hit); balls.splice(balls.indexOf(hit), 1);
  if (good) { state.done++; state.coins += 3; sfx.ok(); hud(); if (state.done % 4 === 0) toast(`${pick(PRAISE)}, ${me.name}!`); if (state.done >= state.goal) finish(); }
  else { state.hearts--; sfx.no(); hud(); card(`<h2>Bukan huruf ini</h2><p class="ar big">${l}</p><p class="how">Huruf ${esc(state.L.as || state.rule.name)}:</p><p class="let ar">${state.rule.letters}</p>`, [[state.hearts ? "Teruskan" : "Lihat keputusan", () => { state.mode = "belon"; if (!state.hearts) finish(); }]]); }
}

/* ---------- gelung ---------- */
const look = new T.Vector3(0, 1.5, 0), want = new T.Vector3(), wl = new T.Vector3();
function scroll(d) {
  for (const s of stones) { s.position.z += d; if (s.position.z > 10) s.position.z -= 96; }
  for (const p of props) { p.position.z += d; if (p.position.z > 10) p.position.z -= 96.6; }
}
function tick(dt) {
  clock += dt; state.t += dt; const m = state.mode, tall = cam.aspect < .8;
  sunny.position.set(tall ? -9 : -30, tall ? 33 : 27, -80); sunny.lookAt(cam.position.x, cam.position.y, cam.position.z); rays.rotation.z = clock * .25; clouds.forEach((c, i) => { c.position.x += dt * (.4 + i * .06); if (c.position.x > 48) c.position.x = -48; });
  if (m === "start") {
    pose(boy, me.girl ? "idle" : "wave", clock); pose(girl, me.girl ? "wave" : "idle", clock); boy.scale.setScalar(me.girl ? .9 : 1.06); girl.scale.setScalar(me.girl ? 1.06 : .9); boy.position.z = me.girl ? -.35 : .2; girl.position.z = me.girl ? .2 : -.35;
    want.set(0, tall ? 1.6 : 1.95, tall ? 3.9 : 5.5); wl.set(0, tall ? .55 : .75, 0);
  } else if (m === "map") { scroll(dt * 3); player.rotation.y = Math.PI; pose(player, "run", clock * .7); want.set(0, 4.6, 8); wl.set(0, 2, -6); }
  else if (m === "run") {
    let sp = 0;
    if (state.wait > 0) { state.wait -= dt; sp = state.speed; if (state.wait <= 0) { gates.forEach(drop); gates = []; if (!state.hearts || state.n >= state.qs.length) { finish(); return; } ask(); } }
    else if (gates[0]) { const z = gates[0].position.z; sp = state.chosen && state.boost ? 24 : state.speed; /* tunggu murid yang masih membaca */ if (!state.chosen) sp *= Math.max(0, Math.min(1, (-13 - z) / 8)); }
    const d = sp * dt; scroll(d); gates.forEach(g => g.position.z += d);
    for (let i = coins.length; i--;) { const c = coins[i]; c.position.z += d; c.rotation.z += dt * 3; if (Math.abs(c.position.z) < .8 && Math.abs(c.position.x - player.position.x) < 1) { state.coins++; sfx.coin(); hud(); drop(c); coins.splice(i, 1); } else if (c.position.z > 6) { drop(c); coins.splice(i, 1); } }
    player.position.x += (LANE[state.lane] - player.position.x) * Math.min(1, dt * 10); player.rotation.y = Math.PI; pose(player, sp > .5 ? "run" : "idle", clock); player.rotation.z = (LANE[state.lane] - player.position.x) * -.08;
    if (state.cur && gates[0]?.position.z > -.4) crossed();
    want.set(player.position.x * .25, tall ? 5.6 : 5.3, tall ? 9.5 : 10); wl.set(0, tall ? .7 : 1.25, -7);
  } else if (m === "belon") {
    scroll(0); state.spawn -= dt; if (state.spawn <= 0 && balls.length < 7) { spawnBall(); state.spawn = 1.05 - state.i * .012; }
    for (let i = balls.length; i--;) { const b = balls[i]; b.position.y += dt * (1.15 + state.i * .012); b.position.x = b.userData.x + Math.sin(clock * 1.6 + b.userData.p) * .22; if (b.position.y > 9.5) { drop(b); balls.splice(i, 1); } }
    player.position.set(0, 0, 1.5); player.rotation.y = Math.PI; pose(player, "wave", clock); want.set(0, 3.6, tall ? 11 : 8.5); wl.set(0, 3.2, -4);
  } else if (m === "win" || m === "lose") {
    player.position.x *= .92; player.rotation.z = 0; player.rotation.y = 0; pose(player, m === "win" ? "dance" : "idle", clock); want.set(0, 2, tall ? 3.8 : 4.8); wl.set(0, 1.6, 0); if (state.t > (m === "win" ? 2.6 : .5)) result();
  }
  const k = calm ? 1 : Math.min(1, dt * 4); if (m !== "card") { cam.position.lerp(want, k); look.lerp(wl, k); cam.lookAt(look); }
  for (let i = bits.length; i--;) { const b = bits[i], u = b.userData; u.l -= dt; u.v.y -= 12 * dt; b.position.addScaledVector(u.v, dt); b.rotation.x += dt * 8; b.rotation.y += dt * 6; if (u.l < 0) { scene.remove(b); bits.splice(i, 1); } }
}
let prev = 0;
function frame(t) { const dt = Math.min(.05, (t - prev) / 1000 || 0); prev = t; tick(dt); music(); R.render(scene, cam); requestAnimationFrame(frame); }
cam.position.set(0, 2.1, 7); resize(); toStart();
/* fon mesti siap sebelum papan 3D dilukis */
Promise.allSettled([document.fonts.load("40px Quranic", "نْ"), document.fonts.load("800 40px Baloo", "A")]).then(() => requestAnimationFrame(frame));
/* ---------- pasang di skrin telefon (hanya bila dihoskan sebagai laman web sendiri) ---------- */
{
  const own = /^https?:$/.test(location.protocol) && window.top === window && !window.claude;
  const inApp = matchMedia("(display-mode:standalone)").matches || navigator.standalone;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  let ask = null, wait = 0; try { wait = +localStorage.getItem(KEY + "-pasang") || 0; } catch {}
  const later = ms => { $("inst").hidden = true; try { localStorage.setItem(KEY + "-pasang", Date.now() + ms); } catch {} };
  const offer = () => { if (!inApp && Date.now() > wait) $("inst").hidden = false; };
  if (own) {
    const l = document.createElement("link"); l.rel = "manifest"; l.href = "manifest.webmanifest"; document.head.append(l);
    navigator.serviceWorker?.register("sw.js").catch(() => {});
    addEventListener("beforeinstallprompt", e => { e.preventDefault(); ask = e; offer(); });
    addEventListener("appinstalled", () => later(3e11));
    if (ios) { $("instHow").textContent = "Tekan butang Kongsi, kemudian pilih “Tambah ke Skrin Utama” (Add to Home Screen)."; $("instGo").hidden = true; setTimeout(offer, 1500); }
    $("instGo").onclick = async () => { if (!ask) return; const a = ask; ask = null; a.prompt(); const c = await a.userChoice; later(c.outcome === "accepted" ? 3e11 : 2592e5); };
    $("instNo").onclick = () => later(2592e5); /* tanya semula selepas 3 hari */
  }
}
window.__game = { state, me: () => me, play, questions, map, tick, balls: () => balls, onScreen };
}
