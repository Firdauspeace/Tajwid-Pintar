/* ===== WATAK 3D =====
   Kepala diukir secara matematik, baju dan badan ialah mesh berkulit (SkinnedMesh) pada rangka 17 tulang.
   makeHero(perempuan?, warna) -> Group ; poseHero(watak, "run"|"idle"|"wave"|"dance", masa) */
const { makeHero, poseHero } = (() => {
const T = THREE, { exp, sin, cos, abs, max, min, PI, sqrt, sign } = Math;
const ss = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const memo = {}, once = (k, f) => memo[k] || (memo[k] = f());
const std = (color, rough = .85, extra = {}) => new T.MeshStandardMaterial({ color, roughness: rough, ...extra });
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

/* ---------- tulang ---------- */
const BONES = [["hips", null, 0, 1.06, 0], ["spine", "hips", 0, 1.27, 0], ["chest", "spine", 0, 1.48, 0], ["neck", "chest", 0, 1.77, -.01], ["head", "neck", 0, 1.88, 0],
  ["armL", "chest", -.238, 1.67, 0], ["foreL", "armL", -.238, 1.37, 0], ["handL", "foreL", -.238, 1.08, 0], ["armR", "chest", .238, 1.67, 0], ["foreR", "armR", .238, 1.37, 0], ["handR", "foreR", .238, 1.08, 0],
  ["legL", "hips", -.108, 1.03, 0], ["shinL", "legL", -.108, .57, 0], ["footL", "shinL", -.108, .11, 0], ["legR", "hips", .108, 1.03, 0], ["shinR", "legR", .108, .57, 0], ["footR", "shinR", .108, .11, 0]];
const IX = Object.fromEntries(BONES.map((b, i) => [b[0], i]));
function skeleton(root) {
  const B = {}, at = {};
  for (const [n, p, x, y, z] of BONES) { const b = new T.Bone(); at[n] = [x, y, z]; const o = p ? at[p] : [0, 0, 0]; b.position.set(x - o[0], y - o[1], z - o[2]); b.name = n; (p ? B[p] : root).add(b); B[n] = b; }
  root.updateMatrixWorld(true); return { B, sk: new T.Skeleton(BONES.map(b => B[b[0]])) };
}

/* ---------- grid -> geometri ---------- */
function grid(nu, nv, at, uv, weigh, keep) {
  const P = [], U = [], I = [], SI = [], SW = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const p = at(i / nu, j / nv); P.push(...p); U.push(...uv(i / nu, j / nv));
    if (weigh) { const w = weigh(...p).filter(x => x[1] > .001).sort((a, b) => b[1] - a[1]).slice(0, 4), s = w.reduce((a, x) => a + x[1], 0); for (let k = 0; k < 4; k++) { SI.push(w[k] ? IX[w[k][0]] : 0); SW.push(w[k] ? w[k][1] / s : 0); } }
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { if (keep && !keep((i + .5) / nu, (j + .5) / nv)) continue; const a = j * (nu + 1) + i, b = a + nu + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new T.BufferGeometry(); g.setIndex(I); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(U, 2));
  if (weigh) { g.setAttribute("skinIndex", new T.Uint16BufferAttribute(SI, 4)); g.setAttribute("skinWeight", new T.Float32BufferAttribute(SW, 4)); }
  g.computeVertexNormals();
  /* pastikan permukaan menghadap ke luar */
  { const p = g.attributes.position, n = g.attributes.normal; g.computeBoundingBox(); const m = g.boundingBox.getCenter(new T.Vector3()); let o = 0; for (let i = 0; i < p.count; i++) o += (p.getX(i) - m.x) * n.getX(i) + (p.getZ(i) - m.z) * n.getZ(i); if (o < 0) { for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; g.setIndex(I); g.computeVertexNormals(); } }
  /* satukan normal pada jahitan supaya tiada garisan */
  const n = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu, v = new T.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); }
  return g;
}
/* tiub kain: gelang [y, rx, rz, z, lipatan] dari atas ke bawah, dilicinkan */
function loft(R, weigh, { x = 0, seg = 48, rows = 40, k = 9, pow = 1, rep = [4, 4], hem } = {}) {
  const c = new T.CatmullRomCurve3(R.map(r => new T.Vector3(r[0], r[1], r[2])), false, "centripetal"), c2 = new T.CatmullRomCurve3(R.map(r => new T.Vector3(r[0], r[3] || 0, r[4] || 0)), false, "centripetal");
  const A = [], B2 = []; for (let j = 0; j <= rows; j++) { A.push(c.getPoint(j / rows)); B2.push(c2.getPoint(j / rows)); }
  return grid(seg, rows, (u, v) => {
    const j = Math.round(v * rows), a = A[j], b = B2[j], t = -u * 2 * PI - PI / 2 - PI, co = cos(t), si = sin(t), q = (abs(co) ** (2 * pow) + abs(si) ** (2 * pow)) ** (-1 / (2 * pow));
    const f = 1 + b.z * (cos(k * t + 1.3) * .7 + cos((k * 1.7 | 0) * t) * .3);
    return [x + co * q * a.y * f, a.x + (hem ? hem(co, si, v) : 0), b.y + si * q * a.z * f];
  }, (u, v) => [u * rep[0], (1 - v) * rep[1]], weigh);
}

/* ---------- kepala ---------- */
const HS = [.285, .28, .265];
function surf(dx, dy, dz, girl) {
  let x = dx * HS[0], y = dy * HS[1], z = dz * HS[2]; const t = max(0, -dy), s = sign(dx) || 1, ax = abs(dx);
  x *= 1 - (girl ? .1 : .07) * ss(.3, 1, t); if (dz < 0) z *= 1.05 - .4 * ss(.1, 1, t);
  if (dz > 0) {
    const G = (u, v, a, b) => exp(-(((ax - u) / a) ** 2) - ((dy - v) / b) ** 2), F = ss(0, .3, dz);
    let d = -.02 * G(.4, -.07, .26, .22) + .006 * G(0, .5, .5, .25);
    d += .005 * G(0, -.12, .09, .16) + .021 * G(0, -.27, .085, .07) + .006 * G(.09, -.29, .05, .045); /* hidung kecil */
    d += .036 * G(.54, -.36, .25, .2) + .01 * G(0, -.52, .3, .16); /* pipi tembam */
    d += -.007 * G(.235, -.44, .045, .05) + .012 * G(0, -.86, .25, .12);
    z += d * F; x += s * .008 * G(.6, -.2, .25, .2) * F;
  }
  return [x, y, z];
}
/* titik grid dipadatkan di bahagian muka */
const dir = (u, v) => { const p = u * 2 * PI, ph = p + .68 * cos(p), t0 = v * PI, th = t0 + .24 * sin(2 * t0); return [-cos(ph) * sin(th), cos(th), sin(ph) * sin(th), ph / (2 * PI), 1 - th / PI]; };
const headGeo = girl => once("head" + girl, () => grid(150, 116, (u, v) => { const d = dir(u, v); return surf(d[0], d[1], d[2], girl); }, (u, v) => { const d = dir(u, v); return [d[3], d[4]]; }));
const shell = (girl, off) => grid(150, 100, (u, v) => { const d = dir(u, v), p = surf(d[0], d[1], d[2], girl), o = off(d[0], d[1], d[2]); return [p[0] + d[0] * o, p[1] + d[1] * o, p[2] + d[2] * o]; }, (u, v) => [u * 6, v * 6]);

function faceTex(girl) {
  const W = 2048, H = 1024, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"), R = seeded(girl ? 7 : 11);
  const P = (x, y) => { const z = sqrt(max(.001, 1 - x * x - y * y)); return [Math.atan2(z, -x) / (2 * PI) * W, Math.acos(y) / PI * H]; };
  g.fillStyle = girl ? "#f6cbad" : "#e9b48a"; g.fillRect(0, 0, W, H);
  const soft = (x, y, r, col, sy = 1) => { const [a, b] = P(x, y); g.save(); g.translate(a, b); g.scale(1, sy); const q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, col); q.addColorStop(1, col.replace(/[\d.]+\)$/, "0)")); g.fillStyle = q; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore(); };
  for (let i = 0; i < 1100; i++) { g.globalAlpha = .035; g.fillStyle = R() < .5 ? "#a3482c" : "#ffe2c4"; g.beginPath(); g.arc(R() * W, R() * H, 2 + R() * 9, 0, 7); g.fill(); } g.globalAlpha = 1;
  for (const s of [-1, 1]) { soft(s * .6, -.36, 84, girl ? "rgba(255,96,104,.5)" : "rgba(240,96,74,.4)", .72); soft(s * .036, -.315, 6, "rgba(120,45,30,.5)", .6); }
  soft(0, -.27, 30, "rgba(236,110,90,.24)");
  /* kening: helai demi helai */
  for (const s of [-1, 1]) for (let i = 0; i < 420; i++) {
    const t = R(), x = .25 + t * .3, th = (girl ? .017 : .028) * (1 - t * .6), y = .29 + .075 * sin(.5 + t * 2.1) + (R() - .5) * 2 * th, [a, b] = P(s * x, y), [e, f] = P(s * (x + .035 + .03 * t), y + .03 * (1 - 1.7 * t));
    g.strokeStyle = `rgba(38,22,16,${.35 + R() * .3})`; g.lineWidth = 3; g.beginPath(); g.moveTo(a, b); g.lineTo(e, f); g.stroke();
  }
  /* senyuman terbuka: gigi di atas, lidah di bawah */
  const w = .2, m = x => -.475 + 1.5 * (x * x), e = x => sqrt(max(0, 1 - (x / w) ** 2)), low = k => x => m(x) - e(x) * .15 * k, line = (f, a, b) => { for (let i = 0; i <= 30; i++) g.lineTo(...P(a + (b - a) * i / 30, f(a + (b - a) * i / 30))); };
  const area = (k, col) => { g.fillStyle = col; g.beginPath(); line(m, -w, w); line(low(k), w, -w); g.closePath(); g.fill(); };
  g.lineJoin = g.lineCap = "round"; area(1.0, "#8c2430"); g.save(); g.beginPath(); line(m, -w, w); line(low(1), w, -w); g.clip();
  { const [a, b] = P(0, -.645); g.fillStyle = "#f07f86"; g.beginPath(); g.ellipse(a, b, 34, 17, 0, 0, 7); g.fill(); } area(.4, "#fffdf8"); g.restore();
  g.strokeStyle = girl ? "#c9545a" : "#a9523f"; g.lineWidth = 5; g.beginPath(); line(m, -w, w); line(low(1), w, -w); g.closePath(); g.stroke();
  for (const s of [-1, 1]) soft(s * .225, -.4, 12, "rgba(190,80,60,.5)");
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.anisotropy = 8; return t;
}
const eyeTex = () => once("eye", () => {
  const c = document.createElement("canvas"); c.width = 512; c.height = 256; const g = c.getContext("2d"), R = seeded(5), H = 256;
  g.fillStyle = "#fbf6f1"; g.fillRect(0, 0, 512, H); const q = g.createLinearGradient(0, 70, 0, 150); q.addColorStop(0, "rgba(190,110,95,0)"); q.addColorStop(1, "rgba(190,110,95,.45)"); g.fillStyle = q; g.fillRect(0, 70, 512, 186);
  const ir = g.createLinearGradient(0, 30, 0, 70); ir.addColorStop(0, "#42200e"); ir.addColorStop(.6, "#633212"); ir.addColorStop(1, "#1d0d07"); g.fillStyle = ir; g.fillRect(0, 0, 512, 69);
  for (let i = 0; i < 260; i++) { g.strokeStyle = R() < .5 ? "rgba(214,140,70,.35)" : "rgba(40,16,6,.4)"; g.lineWidth = 1 + R() * 2; const x = R() * 512; g.beginPath(); g.moveTo(x, 36 + R() * 6); g.lineTo(x + R() * 8 - 4, 54 + R() * 10); g.stroke(); }
  g.fillStyle = "#080404"; g.fillRect(0, 0, 512, 37); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
});

/* ---------- corak kain ---------- */
function cloth(kind, color) {
  return once(kind + color, () => {
    const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"); g.fillStyle = color; g.fillRect(0, 0, 128, 128);
    if (kind === "songket") {
      g.strokeStyle = "#f3cf66"; g.fillStyle = "#ffdf83"; g.lineWidth = 4; for (const [x, y] of [[64, 64], [0, 0], [128, 0], [0, 128], [128, 128]]) { for (const r of [46, 30]) { g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); g.stroke(); } g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); }
    } else if (kind === "bunga") for (const [x, y, r] of [[34, 36, 9], [98, 98, 9], [98, 30, 5], [30, 98, 5]]) { g.fillStyle = "rgba(255,255,255,.82)"; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(x + cos(i * 1.257) * r, y + sin(i * 1.257) * r, r * .62, 0, 7); g.fill(); } g.fillStyle = "#ffd75e"; g.beginPath(); g.arc(x, y, r * .5, 0, 7); g.fill(); }
    for (let i = 0; i < 128; i += 2) { g.fillStyle = `rgba(0,0,0,${i % 4 ? .05 : 0})`; g.fillRect(0, i, 128, 1); g.fillRect(i, 0, 1, 128); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t;
  });
}

/* ---------- berat kulit ---------- */
const wTorso = (x, y) => { const a = ss(1.14, 1.34, y), b = ss(1.38, 1.56, y); return [["hips", 1 - a], ["spine", a * (1 - b)], ["chest", b]]; };
const wCloth = (x, y, z) => { if (y > 1.1) return wTorso(x, y); const l = ss(1.1, .86, y) * .94, r = ss(-.1, .1, x), sh = ss(.66, .3, y) * .62; return [["hips", 1 - l], ["legL", l * (1 - r) * (1 - sh)], ["legR", l * r * (1 - sh)], ["shinL", l * (1 - r) * sh], ["shinR", l * r * sh]]; };
const wArm = s => (x, y) => { const a = ss(1.77, 1.62, y), f = ss(1.44, 1.3, y); return [["chest", 1 - a], ["arm" + s, a * (1 - f)], ["fore" + s, a * f]]; };
const wLeg = s => (x, y) => { const f = ss(.65, .49, y), h = ss(1.1, .95, y); return [["hips", 1 - h], ["leg" + s, h * (1 - f)], ["shin" + s, h * f]]; };
const wVeil = (x, y) => { const h = ss(1.76, 1.9, y), a = ss(.16, .34, abs(x)) * .4 * (1 - h); return [["head", h], ["chest", 1 - h - a], [x < 0 ? "armL" : "armR", a]]; };

/* ---------- tangan & kasut ---------- */
function hand(skin, s) {
  const g = new T.Group(), cap = (r, l) => once("cap" + r + l, () => new T.CapsuleGeometry(r, l, 4, 10)), add = (geo, x, y, z, rx, rz, sc) => { const m = new T.Mesh(geo, skin); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); if (sc) m.scale.set(...sc); g.add(m); };
  add(once("palm", () => new T.SphereGeometry(.05, 18, 14)), 0, -.055, 0, 0, 0, [.62, 1.15, .95]); add(cap(.03, .05), 0, -.005, 0, 0, 0);
  for (let i = 0; i < 4; i++) { const z = (i - 1.5) * .0235, l = [.045, .054, .05, .036][i]; add(cap(.0125, l), 0, -.125 + abs(i - 1.4) * .005, -z, .02, -s * .12); add(cap(.0115, l * .7), -s * .013, -.166 + abs(i - 1.4) * .009, -z, .02, -s * .42); }
  add(cap(.0145, .045), -s * .012, -.075, .05, -.62, 0); return g;
}
const shoeGeo = () => once("shoe", () => { const g = new T.SphereGeometry(1, 28, 20), p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); y = max(y, -.45); const f = ss(-.2, 1, z); p.setXYZ(i, x * .072 * (1 + .12 * f), y * .085 * (1 - .32 * f), z * .15 + .055); } g.computeVertexNormals(); return g; });

/* ---------- bina watak ---------- */
function makeHero(girl, color) {
  const group = new T.Group(), rig = new T.Group(); group.add(rig); const { B, sk } = skeleton(rig), lids = [];
  const dark = "#" + new T.Color(color).multiplyScalar(.5).getHexString();
  const skin = std("#ffffff", .52, { map: once("face" + girl, () => faceTex(girl)), emissive: "#5a1c0c", emissiveIntensity: .2 }), flesh = std(girl ? "#f6cbad" : "#e9b48a", .55, { emissive: "#5a1c0c", emissiveIntensity: .2 });
  const mesh = (geo, mat, p, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); p.add(m); return m; };
  const wear = (key, make, mat) => { const m = new T.SkinnedMesh(once(key, make), mat); m.bind(sk, new T.Matrix4()); rig.add(m); return m; };
  const fab = (kind, c, o) => new T.MeshStandardMaterial({ map: cloth(kind, c), roughness: .8, side: T.DoubleSide, ...o });
  const baju = fab(girl ? "bunga" : "kosong", color);

  /* badan */
  wear("neck", () => loft([[1.96, .075, .08, -.015], [1.82, .072, .076, -.012], [1.72, .095, .085, -.005]], (x, y) => { const h = ss(1.8, 1.9, y); return [["neck", 1 - h], ["head", h]]; }, { seg: 24, rows: 10 }), flesh);
  const top = [[1.8, .078, .082, -.01], [1.775, .095, .09, -.008], [1.76, .14, .098, -.005], [1.725, .225, .108], [1.68, .262, .118], [1.6, .246, .138], [1.48, .232, .15, .005], [1.32, .216, .15, .006], [1.18, .226, .162]];
  if (girl) {
    wear("kurung", () => loft([...top, [1.0, .252, .186, 0, .01], [.8, .275, .205, 0, .028], [.56, .305, .232, 0, .05]], wCloth, { rows: 60, seg: 72, pow: 1.15, rep: [7, 7], hem: (c, s, v) => .018 * v * abs(c) }), baju);
    wear("kain", () => loft([[.95, .2, .15], [.7, .245, .19, 0, .02], [.4, .262, .208, 0, .05], [.1, .285, .23, 0, .075]], wCloth, { rows: 40, seg: 84, k: 11, rep: [6, 5] }), fab("songket", dark));
  } else {
    wear("melayu", () => loft([...top, [1.02, .246, .182, 0, .006], [.88, .258, .196, 0, .014]], wCloth, { rows: 54, seg: 56, pow: 1.15 }), baju);
    wear("sampin", () => loft([[1.17, .236, .172], [1.12, .252, .186], [.95, .27, .208, 0, .012], [.76, .28, .22, 0, .026], [.6, .286, .228, 0, .036]], wCloth, { rows: 30, seg: 64, k: 7, rep: [7, 3], hem: (c, s, v) => s > 0 ? .05 * v * c : 0 }), fab("songket", "#5b1a2c", { roughness: .5, metalness: .25 }));
    for (const s of ["L", "R"]) wear("seluar" + s, () => loft([[1.06, .115, .125], [.8, .108, .115, 0, .01], [.56, .1, .104, 0, .02], [.3, .098, .1, 0, .03], [.1, .1, .108, 0, .04]], wLeg(s), { x: s === "L" ? -.108 : .108, seg: 28, rows: 30, k: 5 }), baju);
    /* kolar cekak musang dan butang */
    const gold = std("#f4c64a", .28, { metalness: .75 }), col = mesh(once("kolar", () => new T.CylinderGeometry(.084, .092, .05, 32, 1, true, .16, 2 * PI - .32)), baju, B.chest, 0, .325, -.008); col.scale.z = 1.02;
    mesh(once("belah", () => new T.BoxGeometry(.045, .27, .012)), std(dark, .8), B.chest, 0, .13, .143).rotation.x = -.1; for (let i = 0; i < 4; i++) mesh(once("btg", () => new T.SphereGeometry(.0125, 14, 10)), gold, B.chest, 0, .225 - i * .066, .143 + i * .0068);
  }
  for (const [s, x] of [["L", -.238], ["R", .238]]) {
    wear("lengan" + s, () => loft([[1.728, .01, .012], [1.722, .04, .05], [1.69, .066, .08], [1.6, .077, .088], [1.38, .074, .08, 0, .02], [1.2, .076, .08, 0, .03], [1.075, .08, .084, 0, .035]], wArm(s), { x, seg: 28, rows: 34, k: 5, rep: [3, 5] }), baju);
    B["hand" + s].add(hand(flesh, sign(x)));
    mesh(shoeGeo(), std(girl ? "#f7f4ef" : "#17171c", .38), B["foot" + s], 0, -.035, 0); mesh(once("tapak", () => new T.CapsuleGeometry(.07, .16, 6, 18)), std(girl ? "#d9b27c" : "#3b2a22", .8), B["foot" + s], 0, -.086, .055).rotation.x = PI / 2; B["foot" + s].children.at(-1).scale.z = .22;
  }

  /* kepala: titik tengah 0.29 di atas tulang kepala */
  const H = new T.Group(); H.position.set(0, .345, .012); H.scale.setScalar(1.4); B.head.add(H); mesh(headGeo(girl), skin, H);
  const er = .084, lash = std("#1c100c", .6);
  for (const s of [-1, 1]) {
    const E = new T.Group(); E.position.set(s * .114, -.022, .176); E.rotation.y = s * .13; H.add(E);
    mesh(once("bola", () => new T.SphereGeometry(er, 40, 30).rotateX(PI / 2)), new T.MeshStandardMaterial({ map: eyeTex(), roughness: .12 }), E).rotation.y = -s * .13;
    mesh(once("kilat", () => new T.SphereGeometry(.0165, 14, 10)), new T.MeshBasicMaterial({ color: "#ffffff" }), E, .02 - s * .008, .03, .0735).scale.z = .35; { const k = mesh(memo.kilat, new T.MeshBasicMaterial({ color: "#ffffff" }), E, -.022 - s * .008, -.024, .0765); k.scale.set(.45, .45, .2); }
    const up = new T.Group(), lo = new T.Group(); E.add(up, lo); lids.push(up); lo.rotation.x = .36;
    mesh(once("kelopak", () => new T.SphereGeometry(er * 1.05, 36, 18, 0, 2 * PI, 0, 1.16)), flesh, up); mesh(once("kelopakB", () => new T.SphereGeometry(er * 1.035, 36, 18, 0, 2 * PI, PI - 1.06, 1.06)), flesh, lo);
    const la = mesh(once("bulu" + girl, () => new T.TorusGeometry(er * 1.06 * sin(1.16), girl ? .0066 : .005, 8, 36, PI * .84)), lash, up, 0, er * 1.06 * cos(1.16), 0); la.rotation.set(PI / 2, 0, 0); la.geometry === memo["bulu" + girl] && !la.geometry.userData.r && (la.geometry.rotateZ(PI * .08), la.geometry.userData.r = 1);
    if (girl) for (let i = 0; i < 3; i++) { const a = .3 + i * .24, q = er * 1.06 * sin(1.16), l = mesh(once("lentik", () => new T.ConeGeometry(.0052, .034, 8)), lash, up, s * cos(a) * (q + .009), er * 1.06 * cos(1.16) + .008, sin(a) * (q + .009)); l.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(s * cos(a), .75, sin(a)).normalize()); }
    if (!girl) { /* telinga */
      const e = new T.Group(); e.position.set(s * .278, -.03, -.02); e.rotation.set(-.12, s * .42, -s * .1); H.add(e);
      mesh(once("cuping", () => new T.SphereGeometry(.052, 24, 18)), flesh, e).scale.set(.3, 1.12, .72); const rim = mesh(once("rim", () => new T.TorusGeometry(.043, .0105, 10, 30, 4.9)), flesh, e, s * .012, .006, 0); rim.rotation.set(0, PI / 2, 0); rim.scale.set(.8, 1.22, 1); mesh(once("lobe", () => new T.SphereGeometry(.018, 12, 10)), flesh, e, s * .006, -.054, .012);
    }
  }
  if (girl) {
    /* tudung: lapisan licin mengelilingi muka, kemudian labuh ke bahu dan dada */
    const veil = std("#fbf3f4", .82, { side: T.DoubleSide });
    mesh(once("tudung", () => shell(true, (x, y, z) => { const e = sqrt((x / .82) ** 2 + ((y + .1) / (y > -.1 ? .74 : .8)) ** 2), o = z > 0 ? ss(.94, 1.06, e) : 1; return -.022 + o * (.05 + .012 * exp(-(((e - 1.12) / .09) ** 2)) * (z > 0 ? 1 : 0) + .004 * sin(y * 16 + abs(x) * 9)) + (z < 0 ? .014 * ss(0, -.8, y) : 0); })), veil, H);
    wear("labuh", () => loft([[1.99, .175, .19, -.02], [1.9, .165, .175, 0, .008], [1.83, .168, .17, .008, .018], [1.77, .235, .172, .004, .022], [1.7, .318, .182, .004, .024], [1.6, .352, .205, .006, .035], [1.48, .358, .232, .01, .055]], wVeil, { rows: 44, seg: 88, k: 10, hem: (c, s, v) => -(v ** 3) * (s > 0 ? .14 : .1) * abs(s) ** 1.5 }), veil);
    const pin = mesh(once("kerongsang", () => new T.SphereGeometry(.02, 18, 12)), std(color, .2, { metalness: .4 }), B.chest, 0, .3, .19); pin.scale.z = .6; mesh(once("bingkai", () => new T.TorusGeometry(.022, .005, 8, 24)), std("#f4c64a", .25, { metalness: .8 }), B.chest, 0, .3, .19);
  } else {
    mesh(once("rambut", () => shell(false, (x, y, z) => -.012 + .026 * ss(.24, .06, z + .18 * ss(-.1, -.4, y)) * ss(-.5, -.34, y) + .0015 * sin(x * 60 + y * 9))), std("#1b1210", .7), H);
    const v = std("#15151b", .95), k = new T.Group(); k.position.set(0, .128, -.016); k.rotation.x = -.07; k.scale.set(1.11, .7, .97); H.add(k);
    mesh(once("songkok", () => loft([[.262, .004, .004], [.262, .2, .222], [.256, .244, .268], [.24, .25, .276], [.1, .258, .285], [.0, .262, .29], [-.004, .25, .278]], null, { rows: 60, seg: 56 })), v, k); mesh(once("jalur", () => new T.TorusGeometry(1, .012, 8, 60)), std("#2c2c36", .7), k, 0, .012, 0).rotation.x = PI / 2; k.children.at(-1).scale.set(.262, .29, .5);
  }
  group.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = o.receiveShadow = true; } });
  const sh = new T.Mesh(once("bayang", () => new T.CircleGeometry(.42, 28)), new T.MeshBasicMaterial({ color: "#1d2b5e", transparent: true, opacity: .16, depthWrite: false })); sh.rotation.x = -PI / 2; sh.position.y = .012; sh.frustumCulled = false; group.add(sh);
  rig.scale.setScalar(.9); /* selepas baju diikat pada tulang */
  group.userData = { B, rig, lids, girl, seed: girl ? 1.3 : 0 }; return group;
}

/* ---------- gerakan ---------- */
function poseHero(h, mode, t) {
  const { B, rig, lids, girl, seed } = h.userData, r = (n, x = 0, y = 0, z = 0) => B[n].rotation.set(x, y, z); let y = 0;
  for (const n in B) r(n);
  const side = [["L", -1, 0], ["R", 1, PI]];
  if (mode === "run") {
    const p = t * 10.5, a = girl ? .52 : .82; y = abs(sin(p)) * .06 - .035;
    r("hips", .06, sin(p) * .1, 0); r("spine", .06, -sin(p) * .1, 0); r("chest", .05, -sin(p) * .14, 0); r("head", -.12, sin(p) * .1, 0);
    for (const [s, d, o] of side) { const q = p + o, c = max(0, cos(q)); r("leg" + s, -sin(q) * a - .12); r("shin" + s, .18 + c * (girl ? .75 : 1.25)); r("foot" + s, .1 + max(0, -sin(q)) * .35); r("arm" + s, sin(q) * .72 + .1, 0, d * .16); r("fore" + s, -1.2 - sin(q) * -.25, 0, -d * .12); }
  } else if (mode === "dance") {
    const p = t * 7, j = max(0, sin(p)); y = j * .3 - .05 * (1 - j); r("hips", 0, sin(p / 2) * .28, sin(p / 2) * .05); r("chest", -.08, 0, sin(p / 2) * .08); r("head", -.08, 0, sin(p / 2) * .12);
    for (const [s, d, o] of side) { r("arm" + s, 0, 0, d * (2.45 + sin(p + o) * .18)); r("fore" + s, 0, 0, d * (.35 + sin(p * 2) * .25)); r("leg" + s, -.35 * (1 - j) - (d > 0 ? .25 * j : 0), 0, d * .04); r("shin" + s, .6 * (1 - j) + (d > 0 ? .5 * j : .1)); r("foot" + s, -.22 * (1 - j) + .4 * j); }
  } else {
    const b = sin(t * 1.9 + seed), w = sin(t * .8 + seed); r("hips", 0, w * .03, w * .018); r("spine", b * .012, 0, -w * .02); r("chest", -b * .022, 0, -w * .01); r("neck", 0, w * .05, 0); r("head", b * .015, w * .1, mode === "wave" ? -.07 : w * .03);
    for (const [s, d] of side) { r("arm" + s, .03, 0, d * (.13 + b * .012)); r("fore" + s, -.22, 0, -d * .05); r("leg" + s, 0, 0, -w * .018); }
    if (mode === "wave") { r("armR", -.35, 0, 1.45); r("foreR", 0, 0, 1.35 + sin(t * 8) * .28); r("handR", 0, -PI / 2, sin(t * 8 - .6) * .15); }
  }
  rig.position.y = y; const k = (t + seed) % 3.7, bl = k < .16 ? sin(k / .16 * PI) : 0; lids.forEach(l => l.rotation.x = -.47 + bl * 1.3 + (mode === "dance" ? .16 : 0));
}
return { makeHero, poseHero };
})();
