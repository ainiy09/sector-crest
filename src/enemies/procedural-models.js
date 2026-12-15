// Процедурные модели, портреты и выбор обычных противников.
// Lightweight individually sculpted models. The original face canvases are projected onto rounded head geometry.

for (let [id, k] of Object.entries(El)) {
  k.skin ??= ut(k.color);
  k.coat ??= ut(k.clothes);
  if (!mm[id]) mm[id] = id === "stalker" || id === "phantom" ? mm.runner : id === "oracle" || id === "screecher" ? mm.spitter : mm.bomber;
}
const skShapes = {
  grunt: {
    width: .50,
    depth: .32,
    hip: .34,
    leg: .66,
    head: [.38, .42, .35],
    arm: .13,
    stance: .17,
    coat: 0x55604c
  },
  runner: {
    width: .37,
    depth: .26,
    hip: .26,
    leg: .84,
    head: [.32, .38, .32],
    arm: .087,
    stance: .135,
    coat: 0x4b5968
  },
  bomber: {
    width: .72,
    depth: .49,
    hip: .49,
    leg: .63,
    head: [.43, .38, .39],
    arm: .19,
    stance: .24,
    coat: 0x583f2b
  },
  spitter: {
    width: .39,
    depth: .37,
    hip: .29,
    leg: .75,
    head: [.36, .44, .34],
    arm: .105,
    stance: .15,
    coat: 0x3c5142
  },
  armor: {
    width: .85,
    depth: .52,
    hip: .51,
    leg: .71,
    head: [.43, .36, .40],
    arm: .23,
    stance: .27,
    coat: 0x343b40
  },
  venom: {
    width: .61,
    depth: .47,
    hip: .37,
    leg: .72,
    head: [.39, .46, .40],
    arm: .16,
    stance: .20,
    coat: 0x353d34
  }
};
Object.assign(skShapes, {
  brute: {
    ...skShapes.bomber,
    width: .80,
    coat: 0x635449
  },
  stalker: {
    ...skShapes.runner,
    coat: 0x334955
  },
  screecher: {
    ...skShapes.spitter,
    coat: 0x4b4b30
  },
  crusher: {
    ...skShapes.armor,
    width: .93,
    coat: 0x514137
  },
  phantom: {
    ...skShapes.runner,
    width: .46,
    coat: 0x443b55
  },
  oracle: {
    ...skShapes.venom,
    width: .67,
    coat: 0x2c5943
  },
  titan: {
    ...skShapes.armor,
    width: 1.04,
    depth: .65,
    coat: 0x5b463b
  }
});
for (const [id, kind] of Object.entries(El)) {
  if (kind.shape && skShapes[kind.shape] && !skShapes[id]) skShapes[id] = {
    ...skShapes[kind.shape],
    coat: kind.clothes
  };
}
const skMat = {
  cloth: ut(0x363d40),
  strap: ut(0x171c1d),
  boot: ut(0x302a26),
  iron: ut(0x676c65, .52, .55),
  rust: ut(0x8f4931),
  lime: St(0xa5f852),
  amber: St(0xff9634),
  dark: ut(0x242d27),
  violet: ut(0x493440),
  hair: ut(0x473526)
};
function skRing(parent, profile, mat, segments = 12) {
  let pos = [],
    uv = [],
    ix = [];
  for (let k = 0; k < profile.length; k++) {
    let [y, rx, rz, cz = 0] = profile[k];
    for (let j = 0; j <= segments; j++) {
      let a = j * Math.PI * 2 / segments;
      pos.push(Math.sin(a) * rx, y, Math.cos(a) * rz + cz);
      uv.push(j / segments, k / (profile.length - 1));
    }
  }
  for (let k = 0; k < profile.length - 1; k++) for (let j = 0; j < segments; j++) {
    let a = k * (segments + 1) + j,
      b = a + segments + 1;
    ix.push(a, a + 1, b, b, a + 1, b + 1);
  }
  let g = new kt();
  g.setIndex(ix);
  g.setAttribute("position", new gt(pos, 3));
  g.setAttribute("uv", new gt(uv, 2));
  g.computeVertexNormals();
  let m = new je(g, mat);
  parent.add(m);
  return m;
}
function skOval(parent, x, y, z, w, h, d, mat) {
  let p = skRing(parent, [[-h / 2, .001, .001], [-h * .34, w * .37, d * .37], [0, w * .5, d * .5], [h * .34, w * .37, d * .37], [h / 2, .001, .001]], mat, 10);
  p.position.set(x, y, z);
  return p;
}
function skBone(parent, a, b, r0, r1, mat) {
  let A = new L(...a),
    B = new L(...b),
    D = B.clone().sub(A);
  let m = new je(new wo(r1, r0, D.length(), 8), mat);
  m.position.copy(A.add(B).multiplyScalar(.5));
  m.quaternion.setFromUnitVectors(new L(0, 1, 0), D.normalize());
  parent.add(m);
  return m;
}
function skPortrait(parent, shape, face, skin, n) {
  let [w, h, d] = shape;
  let head = skOval(parent, 0, 0, 0, w, h, d, skin);
  // Curved sculpted front: relief for cheeks, nose and eye sockets; same portrait UVs.
  let p = [],
    u = [],
    ix = [],
    N = 12,
    M = 10;
  for (let j = 0; j <= M; j++) {
    let v = j / M,
      y = (v - .5) * h * .94;
    let wide = Math.sqrt(Math.max(.18, 1 - (2 * (v - .52)) ** 2 * .86));
    for (let k = 0; k <= N; k++) {
      let a = (k / N - .5) * 2.25,
        x = Math.sin(a) * w * .51 * wide;
      let z = Math.cos(a) * d * .53 * wide + .014;
      let ga = (cx, cy, sx, sy) => Math.exp(-(((x - cx) / sx) ** 2) - ((y - cy) / sy) ** 2);
      z += .026 * ga(0, .005, .037, .048) + .009 * ga(0, -h * .22, .06, .035) - .008 * (ga(w * .20, h * .13, .045, .034) + ga(-w * .20, h * .13, .045, .034));
      p.push(x, y, z);
      u.push(k / N, v);
    }
  }
  for (let j = 0; j < M; j++) for (let k = 0; k < N; k++) {
    let a = j * (N + 1) + k,
      b = a + N + 1;
    ix.push(a, a + 1, b, b, a + 1, b + 1);
  }
  let g = new kt();
  g.setIndex(ix);
  g.setAttribute("position", new gt(p, 3));
  g.setAttribute("uv", new gt(u, 2));
  g.computeVertexNormals();
  parent.add(new je(g, face.faceMat));
  for (let side of [-1, 1]) skOval(parent, side * w * .49, -.015, 0, .08, h * .28, .09, skin);
  if (n === "runner") skOval(parent, 0, h * .40, -.015, w * .94, h * .28, d * .95, skMat.hair);
  if (n === "bomber") fe(parent, 0, h * .36, -.02, w * .88, .09, d * .89, skMat.strap);
  if (n === "armor") {
    fe(parent, 0, h * .42, -.025, w * 1.23, .15, d * 1.11, skMat.iron);
    for (let q of [-1, 1]) fe(parent, q * w * .54, .015, -.04, .09, h * .76, d * .80, skMat.iron);
  }
  if (n === "venom") for (let q of [-1, 1]) skBone(parent, [q * w * .43, h * .25, -.04], [q * w * .65, h * .76, -.07], .065, .003, skMat.violet);
}
function skBuild(i, e, t, n) {
  let s = El[n],
    v = skShapes[n] || skShapes.grunt,
    o = s.skin,
    coat = ut(v.coat),
    leg = v.leg,
    waist = leg + .05,
    shoulder = 1.39,
    headY = 1.57;
  let body = skRing(i, [[waist - .06, v.hip * .51, v.depth * .38], [waist + .04, v.hip * .56, v.depth * .43], [1.05, v.width * .56, v.depth * .53], [1.26, v.width * .50, v.depth * .47], [1.39, v.width * .46, v.depth * .37], [1.47, .09, .10]], n === "grunt" ? o : coat);
  let c = new $e();
  c.position.set(0, headY, n === "runner" ? .11 : n === "spitter" ? .07 : 0);
  i.add(c);
  t.head = c;
  skPortrait(c, v.head, mm[n], o, n);
  if (n === "runner") c.rotation.x = .20;
  if (n === "bomber") c.rotation.z = -.08;
  if (n === "spitter") c.rotation.z = .10;
  skBone(i, [0, 1.36, 0], [0, 1.49, c.position.z], .09, .08, o);
  // Legs first, then arms, so existing gait loop keeps the same part order.
  for (let l of [-1, 1]) {
    let h = new $e();
    h.position.set(l * v.stance, waist, 0);
    i.add(h);
    e.push(h);
    t[l < 0 ? "legLeft" : "legRight"] = h;
    let bent = n === "runner" ? .09 : n === "venom" ? -.055 : 0;
    skBone(h, [0, 0, 0], [l * .025, -leg * .47, bent], v.arm * .70, v.arm * .54, skMat.cloth);
    let knee = new $e();
    knee.name = "sk-knee";
    knee.position.set(l * .025, -leg * .47, bent);
    h.add(knee);
    skBone(knee, [0, 0, 0], [l * .002, -leg * .53 + .08, -.025 - bent], v.arm * .54, v.arm * .40, skMat.cloth);
    skOval(knee, l * .002, -leg * .53 + .04, .055 - bent, v.arm * 1.15, .15, .24, skMat.boot);
    if (n === "armor") {
      fe(h, 0, -.22, .08, .25, .28, .16, skMat.iron);
      fe(h, .025, -leg * .65, .075, .22, .22, .11, Gu);
    }
    if (n === "bomber") fe(h, 0, -.25, 0, .23, .18, .31, skMat.strap);
    if (n === "runner") fe(h, 0, -.28, .055, .105, .19, .06, skMat.iron);
  }
  for (let l of [-1, 1]) {
    let f = new $e();
    f.position.set(l * (v.width * .48 + .045), 1.31, 0);
    i.add(f);
    e.push(f);
    t[l < 0 ? "armLeft" : "armRight"] = f;
    const reach = n === "runner" ? .49 : n === "venom" ? .52 : n === "spitter" ? .40 : .33;
    let elbow = [l * v.arm * .43, -.18, .12],
      hand = [l * .03, -.27, reach];
    skOval(f, 0, -.03, 0, v.arm * 1.70, .23, v.arm * 1.6, coat);
    skBone(f, [0, -.04, 0], elbow, v.arm * .69, v.arm * .46, n === "grunt" || n === "runner" ? o : coat);
    let lower = new $e();
    lower.name = "sk-elbow";
    lower.position.set(...elbow);
    f.add(lower);
    let handLocal = hand.map((v, k) => v - elbow[k]);
    skBone(lower, [0, 0, 0], handLocal, v.arm * .45, v.arm * .31, o);
    skOval(lower, handLocal[0], handLocal[1], handLocal[2] + .055, v.arm * .80, .09, .15, o);
    for (let k = 0; k < 3; k++) skBone(lower, [handLocal[0] + (k - 1) * v.arm * .24, handLocal[1], handLocal[2] + .085], [handLocal[0] + (k - 1) * v.arm * .24, handLocal[1] - .035, handLocal[2] + .14], .016, .006, n === "venom" ? skMat.violet : o);
    if (n === "armor") {
      fe(f, 0, -.015, .035, .30, .25, .36, skMat.iron);
      fe(f, l * .03, -.18, .15, .24, .20, .31, Gu);
    }
    if (n === "bomber") {
      fe(f, 0, -.13, .055, .25, .16, .28, skMat.strap);
      fe(f, 0, -.13, .20, .08, .08, .04, skMat.amber);
    }
    if (n === "spitter" && l === 1) {
      skBone(f, [0, -.21, .10], [0, -.25, .47], .095, .089, skMat.iron);
      for (let r of [.17, .35]) fe(f, 0, -.22, r, .19, .18, .035, skMat.lime);
    }
    if (n === "venom") {
      for (let k = 0; k < 3; k++) skBone(f, [l * .04, -.1, .13 + k * .09], [l * .19, -.01, .12 + k * .13], .04, .003, skMat.violet);
    }
  }
  if (n === "runner") {
    for (let l of [-1, 1]) {
      fe(i, l * .12, 1.15, -.025, .085, .53, .31, skMat.strap).rotation.z = l * .20;
      fe(i, l * .12, .99, .157, .065, .15, .06, skMat.iron);
    }
  }
  if (n === "bomber") {
    skOval(i, 0, 1.05, .11, .64, .48, .37, skMat.strap);
    for (let q of [-1, 0, 1]) {
      hn(i, q * .18, 1.06, .27, .072, .36, skMat.rust, "y", 10);
      fe(i, q * .18, 1.20, .35, .09, .06, .045, skMat.amber);
    }
    return fe(i, 0, 1.10, .40, .19, .13, .055, Wv);
  }
  if (n === "spitter") {
    for (let q of [-1, 1]) {
      hn(i, q * .17, 1.08, -.23, .106, .52, skMat.iron, "y", 10);
      hn(i, q * .17, 1.08, -.24, .077, .36, skMat.lime, "y", 10);
      skBone(i, [q * .17, 1.34, -.23], [q * .13, 1.40, .12], .035, .035, skMat.strap);
    }
  }
  if (n === "armor") {
    fe(i, 0, 1.17, .17, .64, .40, .24, Gu);
    fe(i, 0, .91, .16, .48, .17, .18, skMat.iron);
    for (let q of [-1, 1]) {
      fe(i, q * .25, 1.25, .31, .09, .23, .07, skMat.rust);
      fe(i, q * .25, 1.06, .30, .065, .08, .05, skMat.amber);
    }
    fe(i, 0, 1.23, .32, .18, .10, .06, $p);
  }
  if (n === "venom") {
    skOval(i, 0, 1.12, .17, .44, .36, .25, skMat.violet);
    for (let q of [-1, 0, 1]) {
      hn(i, q * .20, 1.12, -.19, .095, .55, skMat.lime, "y", 9);
      skBone(i, [q * .18, 1.36, -.14], [q * .27, 1.66, -.20], .073, .006, skMat.violet);
    }
    for (let q of [-1, 1]) skBone(i, [q * .24, .99, .07], [q * .43, 1.28, .15], .055, .006, skMat.violet);
  }
  if (n === "brute" || n === "crusher" || n === "titan") {
    fe(i, 0, 1.16, .22, v.width * .72, .42, .18, skMat.iron);
    for (let q of [-1, 1]) {
      fe(i, q * v.width * .45, 1.37, 0, .26, .25, .30, skMat.rust);
      fe(i, q * .19, 1.18, .34, .05, .15, .05, skMat.amber);
    }
  }
  if (n === "stalker" || n === "phantom") {
    fe(i, 0, .96, -.12, v.width * .84, .50, .14, skMat.violet);
    for (let q of [-1, 1]) fe(i, q * .17, 1.28, .18, .065, .18, .065, skMat.lime);
  }
  if (n === "screecher" || n === "oracle") {
    for (let q of [-1, 1]) {
      hn(i, q * .18, 1.15, -.18, .10, .56, skMat.iron, "y", 8);
      fe(i, q * .18, 1.15, .23, .12, .18, .06, skMat.lime);
    }
  }
  return null;
}
const skTemplates = new Map(),
  skClothing = [ut(0x35433e), ut(0x59615a), ut(0x3f4a5d), ut(0x544638), ut(0x65635b), ut(0x302b33)];
function Kv(i, e, t, n) {
  if (!skTemplates.has(n)) {
    let template = new $e(),
      parts = {},
      limbs = [],
      pulse = skBuild(template, limbs, parts, n);
    for (let [key, value] of Object.entries(parts)) value.name = "sk-part-" + key;
    skMergeRigid(template);
    if (pulse) pulse.name = "sk-pulse";
    skTemplates.set(n, template);
  }
  let model = skTemplates.get(n).clone(true);
  for (let child of [...model.children]) i.add(child);
  for (let key of ["head", "legLeft", "legRight", "armLeft", "armRight"]) t[key] = i.getObjectByName("sk-part-" + key);
  e.push(t.legLeft, t.legRight, t.armLeft, t.armRight);
  return i.getObjectByName("sk-pulse") ?? null;
}
function Jv() {
  Ju++;
  const pools = skContent.mobPools;
  let a = pools[Math.min(2, skWave.index)];
  if (skGameMode === "survival") {
    let regular = a.filter(id => id !== "spitter");
    if (Ju % 18 === 0 && Ht.filter(e => e.id === "spitter").length < Math.max(1, Math.min(6, Math.ceil(skMobBudget / 45)))) return "spitter";
    return skAvailableMob(regular[(Ju - 1) % regular.length]);
  }
  return skAvailableMob(a[(Ju - 1) % a.length]);
}
const skSurvivalBossStats = skContent.survivalBosses;
let skMobBudget = bv ? 26 : 96,
  skDetailLimit = bv ? 26 : 32,
  skLODAt = 0,
  skProxyAt = 0,
  skProxyMeshes = null;
function skResetHorde() {
  skGruntRefreshAt = 0;
  skMobBudget = bv ? 26 : 96;
  skDetailLimit = bv ? 26 : 32;
  skLODAt = 0;
  skProxyAt = 0;
  if (skProxyMeshes) for (let m of skProxyMeshes) m.count = 0;
}
let skBomberFaceMat = null;
function skBomberFace() {
  if (skBomberFaceMat) return skBomberFaceMat;
  let canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  let ctx = canvas.getContext("2d"),
    photo = mm.bomber.photo;
  function draw() {
    if (!photo.naturalWidth) return;
    ctx.clearRect(0, 0, 256, 256);
    let crop = Math.min(photo.naturalWidth, photo.naturalHeight * 120 / 130),
      high = Math.min(photo.naturalHeight, crop * 130 / 120);
    ctx.drawImage(photo, (photo.naturalWidth - crop) / 2, (photo.naturalHeight - high) * .59, crop, high, 0, 0, 256, 256);
    let data = ctx.getImageData(0, 0, 256, 256),
      p = data.data;
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
      let i = (y * 256 + x) * 4,
        lum = p[i] * .27 + p[i + 1] * .52 + p[i + 2] * .21,
        r = (x - 128) / 126,
        t = (y - 125) / 137,
        edge = Math.hypot(r, t);
      let noise = Math.sin(x * .091 + y * .15) * Math.cos(y * .11 - x * .19),
        mottle = 5 * noise + 3 * Math.sin(x * .46 + y * .36);
      p[i] = Math.max(0, lum * .88 + p[i] * .13 + 7 + mottle);
      p[i + 1] = Math.max(0, lum * .86 + p[i + 1] * .1 - 2 + mottle);
      p[i + 2] = Math.max(0, lum * .79 + p[i + 2] * .09 - 6 + mottle);
      let fade = Math.max(0, Math.min(1, (1.01 - edge) / .24));
      p[i + 3] = Math.round(255 * fade);
    }
    ctx.putImageData(data, 0, 0);
    tex.needsUpdate = true;
  }
  let tex = new vs(canvas);
  tex.colorSpace = Mt;
  tex.flipY = true;
  skBomberFaceMat = new Yn({
    map: tex,
    transparent: true,
    depthWrite: false,
    side: qt,
    roughness: .88,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2
  });
  if (photo.complete && photo.naturalWidth) draw();else photo.addEventListener("load", draw, {
    once: true
  });
  return skBomberFaceMat;
}
function skBuildBomberTemplate(body, limbs, parts) {
  let v = Lp(zn.bomberModel),
    root = v.getObjectByName("bomber-import") || v;
  for (let child of [...root.children]) body.add(child);
  for (let key of ["head", "legLeft", "legRight", "armLeft", "armRight"]) {
    let p = body.getObjectByName("sk-part-" + key);
    parts[key] = p;
    if (key !== "head") {
      limbs.push(p);
      for (let c of p.children) {
        if (c.name.startsWith("bomber-knee")) c.name = "sk-knee";
        if (c.name.startsWith("bomber-elbow")) c.name = "sk-elbow";
      }
    }
  }
  // Reconstruct the original person's characteristic rectangular glasses as actual worn 3-D frames, following the mutated brow.
  let head = parts.head,
    frame = new $e();
  head.add(frame);
  let rim = ut(0x171719, .54, .28),
    metal = ut(0x5a5249, .58, .33),
    iris = ut(0x624431, .43),
    pupil = ut(0x17100a, .38),
    eyeWhite = ut(0x7e7866, .60);
  for (let sign of [-1, 1]) {
    let cx = sign * .053,
      cy = .019,
      path = [];
    for (let j = 0; j < 16; j++) {
      let a = j * Math.PI * 2 / 16,
        c = Math.cos(a),
        s = Math.sin(a),
        x = cx + .043 * Math.sign(c) * Math.abs(c) ** .62,
        y = cy + .030 * Math.sign(s) * Math.abs(s) ** .62,
        z = .126 - .020 * Math.abs(x) / .11 + .004 * Math.sin(a);
      path.push([x, y, z]);
    }
    for (let j = 0; j < path.length; j++) skBone(frame, path[j], path[(j + 1) % path.length], .0036, .0036, rim);
    let outer = path[sign === 1 ? 0 : 8];
    skBone(frame, outer, [sign * .111, .027, .054], .0034, .0028, rim);
    skBone(frame, [sign * .111, .027, .054], [sign * .108, .004, .017], .0028, .0026, metal);
    for (let [z, w, h, d, m] of [[.087, .040, .026, .026, eyeWhite], [.098, .021, .021, .008, iris], [.102, .009, .013, .006, pupil]]) {
      let eye = new je(new gr(.5, 2), m);
      eye.position.set(sign * .052, .017, z);
      eye.scale.set(w, h, d);
      head.add(eye);
    }
  }
  skBone(frame, [-.012, .032, .127], [.012, .032, .127], .0035, .0035, rim);
  // Readable organic amber warning growths, not the former blocky vest. Retain the existing fuse blink.
  let organic = new $e();
  body.add(organic);
  let glow = new $e();
  glow.name = "bomber-fuse-glow";
  organic.add(glow);
  let em = ut(0x8d2914, .63);
  em.emissive = new Ce(0xff6c1c);
  em.emissiveIntensity = .85;
  let mat = ut(0x3c2118, .67);
  for (let [x, y, z] of [[-.085, 1.18, .091], [0, 1.22, .125], [.085, 1.25, .099]]) {
    let s = new je(new gr(.5, 2), mat);
    s.position.set(x, y, z - .015);
    s.scale.set(.058, .085, .04);
    organic.add(s);
    let q = new je(new gr(.5, 2), em);
    q.position.set(x, y, z + .008);
    q.scale.set(.036, .053, .017);
    glow.add(q);
  }
  for (let p of [[[-.085, 1.18, .10], [-.055, 1.215, .13], [0, 1.22, .145]], [[0, 1.22, .145], [.034, 1.244, .137], [.085, 1.25, .106]], [[0, 1.22, .145], [.014, 1.17, .109], [.022, 1.13, .088]]]) for (let j = 1; j < p.length; j++) skBone(glow, p[j - 1], p[j], .005, .003, em);
  skMergeRigid(organic);
  skMergeRigid(frame);
  return glow;
}
let skBomberTemplate = null;
function skBomberBuild(body, limbs, parts) {
  if (!skBomberTemplate) {
    let root = new $e();
    skBuildBomberTemplate(root, [], {});
    skBomberTemplate = root;
  }
  let clone = skBomberTemplate.clone(true);
  for (let child of [...clone.children]) body.add(child);
  for (let key of ["head", "legLeft", "legRight", "armLeft", "armRight"]) {
    let p = body.getObjectByName("sk-part-" + key);
    parts[key] = p;
    if (key !== "head") limbs.push(p);
  }
  return body.getObjectByName("bomber-fuse-glow");
}
const skBomberAudio = {
  ambient: ["izlome_idle_3", "izlome_enemy_1", "izlome_enemy_4", "izlome_enemy_5", "izlome_rising_1"],
  attack: ["attack_hit_0", "attack_hit_1", "attack_hit_2", "izlome_attack_2", "izlome_attack_4", "izlome_attack_5", "izlome_attack_6", "izlome_attack_7", "izlome_attack_8", "izlome_attack_9", "izlome_attack_hit"],
  hit: ["hurt_1", "hurt_2", "izlome_hit_2", "izlome_hit_3"],
  dead: ["izlome_death_2", "izlome_death_6"]
};
