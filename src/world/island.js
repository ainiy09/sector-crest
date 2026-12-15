// Сцена острова, укрытия и освещение.
var ie = Object.fromEntries([...document.querySelectorAll("[id]")].map(i => [i.id, i])),
  Zp = ie.overlay,
  bl = matchMedia("(pointer:coarse)").matches,
  Vt = skContent.weapons,
  Mv = new gn(0, 0, 0, "YXZ"),
  Sv = [0, Math.PI / 2, Math.PI, -Math.PI / 2],
  tt = new mo();
tt.background = new Ce(0x78919c);
tt.fog = new po(0x78919c, .0105);
var At = new Ct(70, 1, .045, 160),
  Ci = new $e();
At.add(Ci);
tt.add(At);
var Nt;
try {
  Nt = new tl({
    antialias: false,
    powerPreference: "high-performance"
  });
} catch {
  Nt = new Go();
}
var bv = Nt instanceof Go;
Nt.setPixelRatio(Math.min(devicePixelRatio, 1.0));
Nt.toneMapping = fc;
Nt.toneMappingExposure = 1.28;
ie.world.append(Nt.domElement);
var ut = (i, e = .8, t = .05) => new Yn({
    color: i,
    roughness: e,
    metalness: t
  }),
  St = i => new Tt({
    color: i
  }),
  Tv = ut(5399142),
  ks = ut(1911600),
  wv = ut(3690324),
  Ai = ut(7440778, .55, .3),
  Ev = ut(8411718, .5, .5),
  Qi = St(16749903),
  om = St(10479078),
  Kp = ut(1121312),
  Av = ut(1579802),
  ef = ut(13338186),
  Rv = new Vi(1, 1, 1);
function fe(i, e, t, n, s, r, o, a) {
  let c = new je(Rv, a);
  return c.position.set(e, t, n), c.scale.set(s, r, o), i.add(c), c;
}
function hn(i, e, t, n, s, r, o, a = "y", c = 16) {
  let l = new je(new wo(s, s, r, c), o);
  return l.position.set(e, t, n), a === "x" && (l.rotation.z = Math.PI / 2), a === "z" && (l.rotation.x = Math.PI / 2), i.add(l), l;
}
function fl(i, e, t, n, s, r, o) {
  let a = new bs(s, r, o, 2);
  a.position.set(e, t, n), i.add(a);
}
function Cv() {
  let i = document.createElement("canvas");
  i.width = i.height = 256;
  let e = i.getContext("2d");
  e.fillStyle = "#596568", e.fillRect(0, 0, 256, 256);
  let t = 73;
  for (let s = 0; s < 11e3; s++) {
    t = t * 1664525 + 1013904223 >>> 0;
    let r = t >>> 8 & 255,
      o = t >>> 16 & 255;
    e.fillStyle = s % 3 ? "#17232d13" : "#d7e9ed19", e.fillRect(r, o, 1 + (t & 3), 1);
  }
  e.strokeStyle = "#202e32", e.lineWidth = 3, e.strokeRect(0, 0, 256, 256), e.lineWidth = 1, e.strokeStyle = "#879394", e.strokeRect(4, 4, 248, 248);
  for (let s of [12, 244]) for (let r of [12, 244]) e.fillStyle = "#303c43", e.beginPath(), e.arc(s, r, 3, 0, 7), e.fill();
  let n = new vs(i);
  return n.colorSpace = Mt, n.anisotropy = Nt.capabilities?.getMaxAnisotropy() ?? 1, new Yn({
    map: n,
    roughness: .89
  });
}
var am = Cv(),
  Ot = new $e();
tt.add(Ot);
tt.add(new Co(12180446, 5460043, 2.1));
var cm = new ws(13692671, 1.5);
cm.position.set(1, 8, 2);
tt.add(cm);
fl(Ot, 0, 3.7, 0, 11005951, 24, 13);
const skCoastMat = ut(0x86877a, .95),
  skDockMat = ut(0x695c4c, .91),
  skRoadMat = ut(0x48585c, .95);
function Iv(i, e, t, n, s) {
  let outer = Math.max(Math.abs(e), Math.abs(t)),
    dock = (Math.abs(e) < 6 || Math.abs(t) < 6) && outer >= 58;
  let r = new je(new pi(n, s), dock ? skDockMat : outer >= 46 ? Math.abs(e) === 54 || Math.abs(t) === 54 ? skCoastMat : skRoadMat : am);
  r.rotation.x = -Math.PI / 2, r.position.set(e, 0, t), i.add(r);
}
function ia(i) {
  let e = document.createElement("canvas");
  e.width = 512, e.height = 128;
  let t = e.getContext("2d");
  t.fillStyle = "#152021", t.fillRect(0, 0, 512, 128), t.fillStyle = "#f9a065", t.fillRect(0, 9, 512, 4), t.fillRect(0, 115, 512, 4), t.textAlign = "center", t.textBaseline = "middle", t.font = "bold 58px monospace", t.fillText(i, 256, 66);
  let n = new vs(e);
  return n.colorSpace = Mt, new Tt({
    map: n
  });
}
for (let i of Us) Iv(Ot, i.x, i.z, 4, 4);
var Tl = new $e();
Tl.rotation.y = Math.PI / 4;
Ot.add(Tl);
fe(Tl, 0, .013, 0, 3.65, .016, .115, ef);
fe(Tl, 0, .014, 0, .115, .016, 3.65, ef);
var Ku = St(7398062);
for (let i of rl) {
  let e = new $e();
  e.position.set(i.x, 0, i.z), e.rotation.y = Math.atan2(i.dx, i.dz), Ot.add(e);
  let t = (Math.floor((i.x + i.z) / 4) & 1) === 0;
  if (Math.abs(i.x) >= 56 || Math.abs(i.z) >= 56) {
    fe(e, 0, .42, 0, 4.1, .84, .24, wv);
    fe(e, 0, .88, 0, 4.05, .10, .35, Ev);
    for (let q of [-1.7, 1.7]) fe(e, q, .45, -.15, .10, .9, .10, Ai);
    continue;
  }
  fe(e, 0, 2.68, .13, 4.1, 5.36, .26, i.gate ? Kp : t ? Tv : wv), fe(e, 0, .21, -.055, 4, .4, .13, Kp), fe(e, 0, 3.28, -.085, 4, .12, .19, Ev), fe(e, -1.91, 1.9, -.08, .16, 3.8, .25, Ai), fe(e, 0, 2.52, -.092, 1.43, .075, .05, i.gate ? Qi : i.loop ? Ku : t ? om : Qi);
}
var lm = ut(5728885, .59, .22),
  Pv = St(7264743),
  si = new $e();
Ot.add(si);
fe(si, 0, ei - Yi / 2, 0, 2 * ti, Yi, 2 * Ei, lm);
for (let i of [-1, 1]) {
  let e = i * Ei;
  fe(si, 0, ei + .92, e, 2 * ti, .085, .085, Ai), fe(si, 0, ei - .105, e, 2 * ti, .073, .065, Pv);
  for (let n = -ti; n <= ti; n += 4) fe(si, n, ei + .45, e, .067, .9, .067, Ai);
  for (let n of [-1, 1]) {
    for (let r = 0; r < Xo; r++) {
      let o = n * (bn - (r + .5) * qo),
        a = (r + 1) * al;
      i === 1 && (fe(si, o, a - Yi / 2, 0, qo + .023, Yi, 2 * Ei, lm), fe(si, o + n * (qo / 2 - .035), a + .008, 0, .065, .016, 2 * Ei - .1, r % 3 === 0 ? Qi : Ai)), r % 3 === 0 && fe(si, o, a + .43, e, .065, .89, .065, Ai);
    }
    let s = fe(si, n * (bn - Lr / 2), ei / 2 + 1.015, e, Math.hypot(Lr, ei), .075, .075, Ai);
    s.rotation.z = -n * Math.atan2(ei, Lr);
  }
}
for (let i = 0; i < 4; i++) {
  let e = new $e();
  e.rotation.y = Sv[i], Ot.add(e);
  for (let t of i % 2 ? [-24, -35, -43] : [-5, -12, -24, -35, -43]) {
    const worldX = t * Math.sin(Sv[i]),
      worldZ = t * Math.cos(Sv[i]);
    const y = wi(worldX, worldZ) && !ol(worldX, worldZ) ? Ke - Pr : 0;
    if (y) {
      fe(e, 0, y - .06, t, 3.5, .14, .44, ks);
      fe(e, 0, y - .136, t, 3.3, .04, .14, t === -43 ? Qi : om);
    } else fe(e, 0, .013, t, 3.3, .024, .14, t === -43 ? Qi : om);
  }
  for (let t = 0; t < 12; t++) {
    let n = fe(e, -3.3 + t * .6, .018, -44, .24, .02, .56, t % 2 ? Av : ef);
    n.rotation.y = .4;
  }
  for (let t = 0; t < 12; t++) fe(e, -2.16 + t * .39, 1.38, .38 - 48, .08, 2.73, .08, Ai);
  fe(e, -2.51, 1.36, .48 - 48, .07, 2.72, .08, Qi), fe(e, 2.51, 1.36, .48 - 48, .07, 2.72, .08, Qi), fl(e, 0, 3.5, -13, 11656680, 21, 17), fl(e, 0, 2.65, -44, 16737595, 31, 11);
}
function skDeckFixture(x, z, w, d) {
  const y = Ke - Pr;
  fe(Ot, x, y - .085, z, w, .18, d, ks);
  fe(Ot, x, y - .198, z, w - .19, .06, .12, Ku);
  fe(Ot, x, y - .198, z, .12, .06, d - .19, Ku);
}
for (const x of [-24, 24]) for (const z of [-24, 24]) skDeckFixture(x, z, 3.65, 3.65);
var hm = ut(5921380, .72, .24),
  tf = ut(3751499),
  sa = ut(9937066, .43, .32),
  um = St(11244287),
  Dv = St(9037055);
function Nv(i) {
  let e = 4 / 2,
    t = [[i.x - e, i.z - e, i.x + e, i.z + e]];
  for (let n of Ti) {
    let s = n.x - Os,
      r = n.x + Os,
      o = n.z - Os,
      a = n.z + Os,
      c = [];
    for (let [l, h, u, f] of t) {
      let d = Math.max(l, s),
        g = Math.min(u, r),
        x = Math.max(h, o),
        m = Math.min(f, a);
      if (d >= g || x >= m) {
        c.push([l, h, u, f]);
        continue;
      }
      c.push([l, h, d, f], [g, h, u, f], [d, h, g, x], [d, m, g, f]);
    }
    t = c;
  }
  for (let [n, s, r, o] of t) {
    if (r - n < .01 || o - s < .01) continue;
    let a = (n + r) / 2,
      c = (s + o) / 2;
    fe(Ot, a, Ke - Pr / 2, c, r - n, Pr, o - s, hm);
    let l = new je(new pi(r - n, o - s), am);
    l.rotation.x = -Math.PI / 2, l.position.set(a, Ke + .004, c), Ot.add(l);
  }
}
for (let i of Wo) Nv(i);
for (let i of Ou) {
  if (skRampOpen(i.x, i.z)) continue;
  let e = new $e();
  e.position.set(i.x, Ke, i.z), e.rotation.y = Math.atan2(i.dx, i.dz), Ot.add(e);
  fe(e, 0, .19, .07, 4, .38, .13, tf);
  fe(e, 0, .86, -.02, 4, .075, .09, sa);
  for (let n of [-1.9, 0, 1.9]) fe(e, n, .43, 0, .075, .89, .075, sa);
}
for (let r of skRamps) {
  let g = new $e(),
    axis = r.axis === "z",
    sign = r.sign,
    mid = (r.high + r.low) / 2;
  g.position.set(axis ? 0 : mid * sign, Ke / 2, axis ? mid * sign : 0);
  g.rotation.y = axis ? Math.PI / 2 : 0;
  let len = Math.hypot(r.low - r.high, Ke);
  let slope = new $e();
  slope.rotation.z = (axis ? sign : -sign) * Math.atan2(Ke, r.low - r.high);
  g.add(slope);
  fe(slope, 0, -.14, 0, len + .16, .28, 2 * r.width, hm);
  for (let q of [-1, 1]) {
    fe(slope, 0, .78, q * (r.width - .04), len, .075, .085, sa);
    for (let x = -len / 2 + .6; x < len / 2; x += 2.4) fe(slope, x, .42, q * (r.width - .04), .08, .85, .08, Ai);
  }
  for (let x = -len / 2 + .5; x < len / 2; x += 1.25) fe(slope, x, .012, 0, .07, .035, 2 * r.width - .18, Ku);
  Ot.add(g);
}
for (let i of Ti) {
  let e = new $e();
  e.position.set(i.x, 0, i.z);
  let t = Math.atan2(i.x - i.bx, i.z - i.bz);
  e.rotation.y = t, Ot.add(e), fe(e, 0, Ke / 2, .72, 1.45, Ke, .21, tf);
  for (let n of [-.4, .4]) fe(e, n, Ke * .5 + .37, .37, .075, Ke + .74, .093, sa), fe(e, n, .13, .33, .13, .26, .12, Qi), fe(e, n, Ke + .27, .32, .13, .52, .12, Dv);
  for (let n = .3; n < Ke + .38; n += .33) fe(e, 0, n, .34, .83, .046, .09, sa);
}
for (let [i, e] of [[-24, -24], [24, -24], [-24, 24], [24, 24]]) fe(Ot, i, Ke + .018, e, 3.15, .027, .12, um), fl(Ot, i, Ke + 2.55, e, 11116799, 15, 12);
const skCover = [];
function skMapSupport(x, z, top, width = .34, depth = width, base = 0) {
  if (top <= base) return;
  const box = {
    x,
    z,
    w: width,
    d: depth,
    base,
    top,
    support: true
  };
  skCover.push(box);
  const post = fe(Ot, x, (base + top) / 2, z, width, top - base, depth, ks);
  post.name = "map-support";
}
for (const x of [-7, 7]) for (const z of [-2.04, 2.04]) skMapSupport(x, z, ei - Yi + .04, .29, .29);
for (const r of skRamps) {
  for (const run of [5, 11, 16]) {
    const along = r.sign * (r.low - run),
      y = run / (r.low - r.high) * Ke;
    for (const side of [-1, 1]) {
      const edge = side * (r.width - .33),
        x = r.axis === "z" ? edge : along,
        z = r.axis === "z" ? along : edge;
      skMapSupport(x, z, y - .19);
    }
  }
}
for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
  for (const [x0, z0] of [[22.8, 25.25], [25.25, 22.8], [12.68, 15.28], [15.28, 12.68]]) {
    const x = sx * x0,
      z = sz * z0;
    if (Lu(x, z, .22) && Fs(x, z, .30)) skMapSupport(x, z, Ke - Pr + .04);
  }
}
function skCrate(x, z, w, d, base, top, mark) {
  let b = {
    x,
    z,
    w,
    d,
    base,
    top
  };
  skCover.push(b);
  let h = top - base;
  fe(Ot, x, (base + top) / 2, z, w, h, d, hm);
  for (let side of [-1, 1]) {
    fe(Ot, x + side * (w / 2 - .06), (base + top) / 2, z, .12, h + .005, d + .01, sa);
    fe(Ot, x, (base + top) / 2, z + side * (d / 2 - .06), w + .01, h + .005, .12, tf);
  }
  fe(Ot, x, top - .035, z, w + .02, .075, d + .02, um);
  fe(Ot, x, (base + top) / 2, z + d / 2 + .012, w * .73, Math.min(.29, h * .44), .025, ia(mark));
}
for (let [x, z, side] of [[-2.45, -19, -1], [2.45, 19, 1], [-2.45, -39, -1], [2.45, 39, 1]]) {
  skCrate(x, z - 1.70, 1.75, 1.18, 0, .68, "01");
  skCrate(x, z - .35, 1.75, 1.22, 0, 1.39, "02");
  skCrate(x, z + 1.25, 1.9, 1.8, 0, 2.37, "УКРЫТИЕ");
}
// Extended ground-level depots, linked by the original navigation grid.
for (let sx of [-1, 1]) for (let sz of [-1, 1]) {
  const x = sx * 14,
    z = sz * 14;
  fe(Ot, x, .018, z, 3.4, .025, 3.4, Av);
  skDeckFixture(x, z, 3.5, 3.5);
  fl(Ot, x, Ke - Pr - .30, z, 0x93c4d6, 12, 10);
  skCrate(x + sx * 3, z - sz * 2, 1.65, 1.55, 0, .65, "01");
  skCrate(x + sx * 3, z, 1.65, 1.55, 0, 1.32, "02");
  skCrate(x + sx * 3, z + sz * 2, 2.0, 1.95, 0, 2.22, "УКРЫТИЕ");
  skCrate(x - sx * 3, z + sz * 3, 1.8, 1.0, 0, 1.08, "СНАБЖЕНИЕ");
}
// Outer passage markers, additional shelters, and fewer draw calls through spatial batching.
for (let sx of [-1, 1]) for (let sz of [-1, 1]) {
  const x = sx * 34,
    z = sz * 34;
  fe(Ot, x, .022, z, 3.3, .025, 3.3, Av);
  skCrate(x + sx * 2.1, z, 1.55, 1.55, 0, .68, "01");
  skCrate(x + sx * 2.1, z + sz * 1.75, 1.65, 1.55, 0, 1.38, "02");
  skCrate(x + sx * 2.1, z + sz * 3.5, 1.7, 1.55, 0, 2.15, "03");
}
// The sea, sloping sand/gravel coastline, pines, warehouse silhouettes and docks.
const skIsland = new $e();
tt.add(skIsland);
function skCoastRadius(a, r) {
  return r / Math.pow(Math.abs(Math.cos(a)) ** 4 + Math.abs(Math.sin(a)) ** 4, .25) * (1 + .025 * Math.sin(a * 5) + .016 * Math.cos(a * 9));
}
function skCoastGround(x, z) {
  const a = Math.atan2(z, x),
    r = Math.hypot(x, z) / skCoastRadius(a, 1);
  if (r <= 70) return -.16;
  if (r <= 75) return Wi.lerp(-.16, -.58, (r - 70) / 5);
  return Wi.lerp(-.58, -1.30, Wi.clamp((r - 75) / 3, 0, 1));
}
function skRingTerrain(inner, outer, y0, y1, mat) {
  let positions = [],
    ix = [],
    N = 96;
  for (let k = 0; k <= N; k++) {
    let a = k * Math.PI * 2 / N;
    for (let [r, y] of [[inner, y0], [outer, y1]]) {
      let d = skCoastRadius(a, r);
      positions.push(Math.cos(a) * d, y, Math.sin(a) * d);
    }
  }
  for (let k = 0; k < N; k++) {
    let a = k * 2;
    ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  let g = new kt();
  g.setAttribute("position", new gt(positions, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  let m = new je(g, mat);
  skIsland.add(m);
  return m;
}
const skGrass = ut(0x505d48, .98),
  skSand = ut(0x9d947b, .95),
  skWetSand = ut(0x746e5b, .94),
  skFoam = ut(0x8da8aa, .84);
skRingTerrain(0, 70, -.16, -.16, skGrass);
skRingTerrain(70, 75, -.16, -.58, skSand);
skRingTerrain(75, 78, -.58, -1.30, skWetSand);
skRingTerrain(77.7, 78.15, -1.10, -1.11, skFoam);
const skWaterCanvas = document.createElement("canvas");
skWaterCanvas.width = skWaterCanvas.height = 256;
let skWaterCtx = skWaterCanvas.getContext("2d");
skWaterCtx.fillStyle = "#315b70";
skWaterCtx.fillRect(0, 0, 256, 256);
let skScenerySeed = 731;
function skRand() {
  skScenerySeed = Math.imul(skScenerySeed, 1664525) + 1013904223 >>> 0;
  return skScenerySeed / 4294967296;
}
for (let k = 0; k < 2100; k++) {
  let x = skRand() * 256,
    z = skRand() * 256;
  skWaterCtx.strokeStyle = k % 4 === 0 ? "#a2bbc228" : "#182e3f30";
  skWaterCtx.beginPath();
  skWaterCtx.moveTo(x, z);
  skWaterCtx.quadraticCurveTo(x + 5, z + 1, x + 10 + skRand() * 18, z);
  skWaterCtx.stroke();
}
const skWaterTex = new vs(skWaterCanvas);
skWaterTex.colorSpace = Mt;
skWaterTex.wrapS = skWaterTex.wrapT = 1000;
skWaterTex.repeat.set(28, 28);
const skSea = new je(new pi(720, 720), new Yn({
  map: skWaterTex,
  color: 0x97b5c2,
  roughness: .79,
  metalness: .11
}));
skSea.rotation.x = -Math.PI / 2;
skSea.position.y = -1.12;
skIsland.add(skSea);
const skPineA = ut(0x233d36, .97),
  skPineB = ut(0x385247, .97),
  skBark = ut(0x594d40, .95),
  skCone = new wo(0, 1, 1, 7);
for (let k = 0; k < 155; k++) {
  let a = skRand() * Math.PI * 2,
    r = 45 + skRand() * 24,
    x = Math.cos(a) * r,
    z = Math.sin(a) * r;
  if (Math.min(Math.abs(x), Math.abs(z)) < 5.8 && Math.max(Math.abs(x), Math.abs(z)) > 59 || Fs(x, z, 0) || Fs(x + 1.8, z, 0) || Fs(x - 1.8, z, 0) || Fs(x, z + 1.8, 0) || Fs(x, z - 1.8, 0)) continue;
  let ht = 3.8 + skRand() * 4.3;
  hn(Ot, x, ht * .24 - .12, z, .11, ht * .54, skBark, "y", 6);
  for (let j = 0; j < 3; j++) {
    let m = new je(skCone, j % 2 ? skPineA : skPineB);
    m.position.set(x, ht * (.39 + j * .19), z);
    m.scale.set(ht * (.22 - j * .036), ht * .50, ht * (.22 - j * .036));
    Ot.add(m);
  }
}
for (let [x, z] of [[-59, -24], [59, 24], [-24, 59], [24, -59]]) {
  if (Fs(x, z, 0)) continue;
  const base = skCoastGround(x, z) - .045;
  fe(Ot, x, base + 2, z, 5, 4, 6, ks);
  fe(Ot, x, base + 4.115, z, 5.4, .25, 6.4, wv);
  for (let q of [-1, 0, 1]) fe(Ot, x + q * 1.5, base + 2.8, z + 3.02, .85, .55, .06, Ku);
}
for (let r of skRamps) {
  let axis = r.axis === "z",
    sign = r.sign;
  let x = axis ? 0 : sign * 72,
    z = axis ? sign * 72 : 0;
  fe(Ot, x, -.02, z, axis ? 6 : 22, .36, axis ? 22 : 6, skDockMat);
  for (let k = 0; k < 13; k++) for (let side of [-1, 1]) {
    let p = 61 + k * 1.75;
    hn(Ot, axis ? side * 2.85 : sign * p, .36, axis ? sign * p : side * 2.85, .09, .95, Ai, "y", 7);
    if (p > 74) hn(Ot, axis ? side * 2.55 : sign * p, -.65, axis ? sign * p : side * 2.55, .13, 1.4, skBark, "y", 7);
  }
  for (let k = 0; k < 31; k++) {
    let p = 61.3 + k * .69;
    fe(Ot, axis ? 0 : sign * p, .17, axis ? sign * p : 0, axis ? 5.8 : .033, .024, axis ? .033 : 5.8, ks);
  }
  for (let side of [-1, 1]) {
    let p = sign * 82;
    hn(Ot, axis ? side * 1.45 : p, .25, axis ? p : side * 1.45, .16, .45, Ev, "y", 9);
  }
  const edge = axis ? {
    x: sign * 3.4,
    z: sign * 48
  } : {
    x: sign * 48,
    z: sign * 3.4
  };
  if (Fs(edge.x, edge.z, .4)) skCrate(edge.x, edge.z, 1.45, 1.6, 0, 1.1, "ПОРТ");
}
// Low rocks, distant Baltic skerries, and cargo yards beside the new roads.
const skRockMat = ut(0x66716e, .98),
  skRockGeo = new gr(1, 0);
skRockGeo.computeBoundingBox();
for (let k = 0; k < 44; k++) {
  let a = skRand() * Math.PI * 2,
    r = 71 + skRand() * 6,
    x = Math.cos(a) * r,
    z = Math.sin(a) * r;
  if (Math.min(Math.abs(x), Math.abs(z)) < 5.8) continue;
  let m = new je(skRockGeo, skRockMat);
  m.scale.set(.6 + skRand() * 1.1, .30 + skRand() * .65, .6 + skRand() * 1.1);
  m.position.set(x, skCoastGround(x, z) - skRockGeo.boundingBox.min.y * m.scale.y - .13, z);
  m.name = "shore-rock";
  m.rotation.y = skRand() * 6.28;
  Ot.add(m);
}
for (let [x, z, sx, sz] of [[-42, -116, 20, 6], [72, -105, 24, 7], [-118, 39, 9, 26], [102, 78, 25, 8]]) {
  let m = new je(skRockGeo, skRockMat);
  m.position.set(x, -.85, z);
  m.scale.set(sx, 1.7, sz);
  skIsland.add(m);
}
for (let [x, z] of [[-10, -50], [10, 50], [-50, 10], [50, -10], [-46, -34], [46, 34]]) {
  if (Fs(x, z, 1.5)) {
    skCrate(x, z, 2.35, 3.1, 0, 2.35, "ГРУЗ");
    let dx = x > 0 ? -2.0 : 2.0;
    if (Fs(x + dx, z, 1.0)) {
      skCrate(x + dx, z, 1.1, 1.6, 0, .72, "01");
      skCrate(x + dx, z + 1.7, 1.15, 1.55, 0, 1.4, "02");
    }
  }
}
// Navigation-beacon tower on an unwalkable coastal headland.
const skBeacon = new $e();
skBeacon.position.set(65, skCoastGround(65, -29) - .055, -29);
Ot.add(skBeacon);
hn(skBeacon, 0, 10.76, 0, .37, 1.51, Ev, "y", 12);
let beaconBody = hn(skBeacon, 0, 5.1, 0, .78, 10.2, Ev, "y", 12);
for (let y of [2.2, 6.2]) hn(skBeacon, 0, y, 0, .80, 1.2, tf, "y", 12);
hn(skBeacon, 0, 10.5, 0, 1.02, .42, Ai, "y", 12);
hn(skBeacon, 0, 10.95, 0, .62, .48, Qi, "y", 12);
hn(skBeacon, 0, 11.55, 0, 1.02, .38, ks, "y", 12);
// Wide evacuation loops and visible plaza markings.
for (let sx of [-1, 1]) for (let sz of [-1, 1]) {
  let x = sx * 24,
    z = sz * 24;
  for (let side of [-1, 1]) {
    fe(Ot, x + side * 8, .018, z, .095, .018, 17, um);
    fe(Ot, x, .019, z + side * 8, 17, .018, .095, um);
  }
  for (let k = -6; k <= 6; k += 3) {
    fe(Ot, x + k, .023, z, .82, .018, .12, Ku);
    fe(Ot, x, .023, z + k, .12, .018, .82, Ku);
  }
}
const skCoverCells = new Map();
for (const b of skCover) {
  for (let i = Math.floor((b.x - b.w / 2 - 1) / 4); i <= Math.floor((b.x + b.w / 2 + 1) / 4); i++) for (let j = Math.floor((b.z - b.d / 2 - 1) / 4); j <= Math.floor((b.z + b.d / 2 + 1) / 4); j++) {
    let key = i * 1000 + j,
      arr = skCoverCells.get(key);
    if (!arr) skCoverCells.set(key, arr = []);
    arr.push(b);
  }
}
const skNearCover = (x, z) => skCoverCells.get(Math.floor(x / 4) * 1000 + Math.floor(z / 4)) || [];
function skMergeRigid(root) {
  if (bv) return;
  let groups = [];
  root.traverse(p => {
    let map = new Map();
    for (let m of p.children) {
      if (m.isMesh && !Array.isArray(m.material) && !m.material.transparent && m.geometry?.attributes.position) {
        if (!map.has(m.material)) map.set(m.material, []);
        map.get(m.material).push(m);
      }
    }
    for (let a of map.values()) if (a.length > 1) groups.push([p, a]);
  });
  for (let [p, group] of groups) {
    let pos = [],
      norm = [],
      uv = [],
      idx = [],
      off = 0;
    for (let m of group) {
      m.updateMatrix();
      let g = m.geometry.clone().applyMatrix4(m.matrix),
        v = g.attributes.position,
        n = g.attributes.normal,
        u = g.attributes.uv;
      if (!n) {
        g.computeVertexNormals();
        n = g.attributes.normal;
      }
      for (let k = 0; k < v.count; k++) {
        pos.push(v.getX(k), v.getY(k), v.getZ(k));
        norm.push(n.getX(k), n.getY(k), n.getZ(k));
        uv.push(u ? u.getX(k) : 0, u ? u.getY(k) : 0);
      }
      if (g.index) for (let k = 0; k < g.index.count; k++) idx.push(off + g.index.getX(k));else for (let k = 0; k < v.count; k++) idx.push(off + k);
      off += v.count;
      g.dispose();
      m.removeFromParent();
    }
    let g = new kt();
    g.setAttribute("position", new gt(pos, 3));
    g.setAttribute("normal", new gt(norm, 3));
    g.setAttribute("uv", new gt(uv, 2));
    g.setIndex(idx);
    g.computeBoundingSphere();
    p.add(new je(g, group[0].material));
  }
}
function skBatchMap() {
  if (bv) return;
  Ot.updateMatrixWorld(true);
  let packs = new Map();
  Ot.traverse(m => {
    if (!m.isMesh || Array.isArray(m.material) || m.material.transparent || !m.geometry?.attributes.position) return;
    let p = m.getWorldPosition(new L()),
      key = m.material.id + ":" + Math.floor(p.x / 16) + ":" + Math.floor(p.z / 16) + ":" + Math.floor(p.y / 5);
    if (!packs.has(key)) packs.set(key, []);
    packs.get(key).push(m);
  });
  for (let group of packs.values()) {
    if (group.length < 2) continue;
    let positions = [],
      normals = [],
      uvs = [],
      indices = [],
      offset = 0;
    for (let m of group) {
      let g = m.geometry.clone();
      g.applyMatrix4(m.matrixWorld);
      let p = g.attributes.position,
        n = g.attributes.normal,
        u = g.attributes.uv;
      if (!n) {
        g.computeVertexNormals();
        n = g.attributes.normal;
      }
      for (let i = 0; i < p.count; i++) {
        positions.push(p.getX(i), p.getY(i), p.getZ(i));
        normals.push(n.getX(i), n.getY(i), n.getZ(i));
        uvs.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0);
      }
      if (g.index) for (let i = 0; i < g.index.count; i++) indices.push(offset + g.index.getX(i));else for (let i = 0; i < p.count; i++) indices.push(offset + i);
      offset += p.count;
      g.dispose();
      m.removeFromParent();
    }
    let geo = new kt();
    geo.setAttribute("position", new gt(positions, 3));
    geo.setAttribute("normal", new gt(normals, 3));
    geo.setAttribute("uv", new gt(uvs, 2));
    geo.setIndex(indices);
    geo.computeBoundingSphere();
    Ot.add(new je(geo, group[0].material));
  }
}
skBatchMap();
const skLights = [],
  skLightPool = [];
Ot.updateMatrixWorld(true);
Ot.traverse(m => {
  if (m.isPointLight) skLights.push({
    node: m,
    pos: m.getWorldPosition(new L()),
    color: m.color.clone(),
    intensity: m.intensity,
    distance: m.distance,
    decay: m.decay
  });
});
if (!bv && skLights.length > 8) {
  for (let l of skLights) l.node.removeFromParent();
  for (let k = 0; k < 8; k++) {
    let l = new bs(0xffffff, 1, 18, 2);
    tt.add(l);
    skLightPool.push(l);
  }
}
let skLightAt = 0;
function skUpdateLights(now) {
  if (skGameMode === "campaign") return;
  if (!skLightPool.length || now < skLightAt) return;
  skLightAt = now + 450;
  let p = At.position,
    near = skLights.slice().sort((a, b) => a.pos.distanceToSquared(p) - b.pos.distanceToSquared(p));
  for (let k = 0; k < skLightPool.length; k++) {
    let x = skLightPool[k],
      y = near[k];
    x.position.copy(y.pos);
    x.color.copy(y.color);
    x.intensity = y.intensity;
    x.distance = y.distance;
    x.decay = y.decay;
  }
}
