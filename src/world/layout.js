// Общие размеры арены и геометрия переходов.
var skGameMode = "survival";
var Op = [[0, -61], [-61, 0], [0, 61], [61, 0], [-54, -42], [54, -42], [-54, 42], [54, 42], [-42, -54], [42, -54], [-42, 54], [42, 54]],
  Bp = [[0, -12], [-12, 0], [0, 12], [12, 0], [-24, -24], [24, -24], [-24, 24], [24, 24], [-14, -14], [14, -14], [-14, 14], [14, 14], [-34, -30], [34, -30], [-34, 30], [34, 30], [-54, -30], [54, -30], [-54, 30], [54, 30], [-30, -54], [30, -54], [-30, 54], [30, 54]],
  skHalf = 64,
  qi = skHalf * 2 / 4,
  zp = new Array(qi * qi).fill(null),
  Us = [],
  rl = [],
  _v = [[0, -1], [-1, 0], [0, 1], [1, 0]];
function Cu(i, e) {
  return i < 0 || e < 0 || i >= qi || e >= qi ? null : zp[e * qi + i];
}
for (let i = 0; i < qi; i++) for (let e = 0; e < qi; e++) {
  let t = (e + .5) * 4 - skHalf,
    n = (i + .5) * 4 - skHalf,
    s = Math.abs(t),
    r = Math.abs(n),
    o = s < 8 || r < 8,
    a = s < 28 && r < 28 && (s > 20 || r > 20);
  let annex = s >= 30 && s <= 38 && r >= 10 && r <= 38 || r >= 30 && r <= 38 && s >= 10 && s <= 38,
    links = s === 34 && r <= 42 || r === 34 && s <= 42 || s === 22 && r <= 38 || r === 22 && s <= 38;
  let shore = s >= 46 && s <= 58 && r >= 6 && r <= 58 || r >= 46 && r <= 58 && s >= 6 && s <= 58,
    coastLinks = s === 34 && r <= 58 || r === 34 && s <= 58 || s === 54 && r <= 62 || r === 54 && s <= 62,
    yard = s <= 14 && r >= 46 && r <= 58 || r <= 14 && s >= 46 && s <= 58;
  let plaza = s >= 10 && s <= 38 && r >= 10 && r <= 38,
    escape = s >= 38 && s <= 46 && (r >= 10 && r <= 18 || r >= 26 && r <= 38) || r >= 38 && r <= 46 && (s >= 10 && s <= 18 || s >= 26 && s <= 38),
    outerBypass = s === 42 && r >= 46 && r <= 58 || r === 42 && s >= 46 && s <= 58;
  if (!plaza && !escape && !outerBypass && !shore && !coastLinks && !yard && !o && !a && !(s >= 10 && s <= 18 && r >= 10 && r <= 18) && !(s === 14 && r <= 26) && !(r === 14 && s <= 26) && !annex && !links) continue;
  let c = {
    column: e,
    row: i,
    x: t,
    z: n,
    loop: a || annex || links || shore || coastLinks || yard,
    neighbors: [],
    step: null
  };
  zp[i * qi + e] = c, Us.push(c);
}
for (let i of Us) for (let [e, t] of _v) {
  let n = Cu(i.column + e, i.row + t);
  n ? i.neighbors.push(n) : rl.push({
    x: i.x + e * 4 / 2,
    z: i.z + t * 4 / 2,
    dx: e,
    dz: t,
    loop: i.loop,
    gate: Math.abs(i.x + e * 4 / 2) === skHalf || Math.abs(i.z + t * 4 / 2) === skHalf
  });
}
function Ir(i, e) {
  return Cu(Math.floor((i + skHalf) / 4), Math.floor((e + skHalf) / 4));
}
function Fs(i, e, t = 0) {
  if (!Ir(i, e)) return !1;
  if (t === 0) return !0;
  let s = Math.floor((i - t + skHalf) / 4),
    r = Math.floor((i + t + skHalf) / 4),
    o = Math.floor((e - t + skHalf) / 4),
    a = Math.floor((e + t + skHalf) / 4);
  for (let c = o; c <= a; c++) for (let l = s; l <= r; l++) {
    if (Cu(l, c)) continue;
    let h = (l + .5) * 4 - skHalf,
      u = (c + .5) * 4 - skHalf;
    if (Math.hypot(Math.max(0, Math.abs(i - h) - 4 / 2), Math.max(0, Math.abs(e - u) - 4 / 2)) < t) return !1;
  }
  return !0;
}
function Iu(i, e, t, n, s = 0) {
  let r = Math.max(1, Math.ceil(Math.hypot(t - i, n - e) / .32));
  for (let o = 1; o <= r; o++) {
    let a = o / r;
    if (!Fs(i + (t - i) * a, e + (n - e) * a, s)) return !1;
  }
  return !0;
}
var Ru = new Map();
function kp(i, e) {
  let t = Ir(i, e);
  if (!t) return null;
  if (Ru.has(t)) return Ru.get(t);
  let n = new Map([[t, t]]),
    s = [t];
  for (let r = 0; r < s.length; r++) {
    let o = s[r];
    for (let a of o.neighbors) n.has(a) || (n.set(a, o), s.push(a));
  }
  return Ru.set(t, n), n;
}
var Ke = 7.25,
  Pr = .29,
  Os = .91,
  Ti = [{
    x: 2.86,
    z: -32,
    bx: 1.25,
    bz: -32
  }, {
    x: 32,
    z: 2.86,
    bx: 32,
    bz: 1.25
  }, {
    x: -2.86,
    z: 32,
    bx: -1.25,
    bz: 32
  }, {
    x: -32,
    z: -2.86,
    bx: -32,
    bz: -1.25
  }],
  Wo = Us.filter(({
    x: i,
    z: e,
    loop: a
  }) => {
    let x = Math.abs(i),
      z = Math.abs(e);
    return x < 36 && z < 36 && (x >= 8 || z >= 8) && (a && x <= 26 && z <= 26 || x < 8 || z < 8 || x === 14 && z < 28 || z === 14 && x < 28 || x >= 26 && x <= 30 && z <= 30 || z >= 26 && z <= 30 && x <= 30);
  }),
  Vp = new Set(Wo),
  Pu = new Map(),
  Hp = [[-24, -24], [24, -24], [-24, 24], [24, 24]],
  On = {
    x: 24,
    z: -20,
    y: Ke
  };
function wi(i, e) {
  let t = Ir(i, e);
  return Vp.has(t) ? t : null;
}
function ol(i, e, t = 0) {
  return Ti.some(n => Math.abs(i - n.x) < Os + t && Math.abs(e - n.z) < Os + t);
}
function Lu(i, e, t = 0) {
  return ol(i, e, t) ? !1 : !!wi(i, e) && (!t || [[-t, -t], [t, -t], [-t, t], [t, t]].every(([n, s]) => wi(i + n, e + s)));
}
function Gp(i, e, t, n, s) {
  let r = Math.max(1, Math.ceil(Math.hypot(t - i, n - e) / .28));
  for (let o = 1; o <= r; o++) if (!Lu(i + (t - i) * o / r, e + (n - e) * o / r, s)) return !1;
  return !0;
}
function Du(i) {
  if (!i) return null;
  let {
    x: e,
    z: t
  } = i;
  for (let n of Ti) {
    let s = n.x - n.bx,
      r = n.z - n.bz;
    Math.abs(e - n.x) > 3.4 || Math.abs(t - n.z) > 3.4 || (s && Math.sign(e) === Math.sign(s) && (e = n.bx), r && Math.sign(t) === Math.sign(r) && (t = n.bz));
  }
  return {
    x: e,
    z: t
  };
}
function Wp(i, e) {
  let t = wi(i, e);
  if (!t) return null;
  if (Pu.has(t)) return Pu.get(t);
  let n = new Map([[t, t]]),
    s = [t];
  for (let r = 0; r < s.length; r++) {
    let o = s[r];
    for (let a of o.neighbors) !Vp.has(a) || n.has(a) || (n.set(a, o), s.push(a));
  }
  return Pu.set(t, n), n;
}
function Nu(i, e, t) {
  return t > .3 && t < Ke - .3 ? null : Ti.find(n => Math.hypot(n.bx - i, n.bz - e) < 1.5) ?? null;
}
function Xp(i, e, t, n) {
  let s = Ti[0],
    r = 1 / 0;
  for (let o of Ti) {
    let a = Math.hypot(o.bx - i, o.bz - e) + .58 * Math.hypot(o.bx - t, o.bz - n);
    a < r && (s = o, r = a);
  }
  return s;
}
function Uu(i, e, t) {
  i.climb = {
    ladder: e,
    target: t
  }, i.x = e.x, i.z = e.z;
}
function Fu(i, e) {
  let t = i.climb;
  return t ? (i.y = Math.max(0, Math.min(Ke, i.y + e)), i.y === 0 && e < 0 || i.y === Ke && e > 0 ? (i.x = t.ladder.bx, i.z = t.ladder.bz, i.climb = null, !0) : !1) : !1;
}
const skRamps = [{
  axis: "z",
  sign: -1
}, {
  axis: "z",
  sign: 1
}, {
  axis: "x",
  sign: -1
}, {
  axis: "x",
  sign: 1
}].map((r, id) => {
  let point = v => r.axis === "z" ? {
    x: 0,
    z: r.sign * v
  } : {
    x: r.sign * v,
    z: 0
  };
  return {
    ...r,
    id,
    low: 56,
    high: 36,
    width: 2.6,
    bottom: point(56.65),
    top: point(35.35)
  };
});
function skRampAt(x, z, margin = 0) {
  if (skGameMode === "campaign") return null;
  for (let r of skRamps) {
    let a = (r.axis === "z" ? z : x) * r.sign,
      p = r.axis === "z" ? x : z;
    if (a >= r.high - .04 && a <= r.low + .04 && Math.abs(p) <= r.width + margin) return {
      r,
      y: Math.max(0, Math.min(Ke, (r.low - a) / (r.low - r.high) * Ke))
    };
  }
  return null;
}
function skRampOpen(x, z) {
  if (skGameMode === "campaign") return false;
  return skRamps.some(r => Math.hypot(x - r.top.x, z - r.top.z) < 3.0);
}
var Ou = Wo.flatMap(i => [[0, -1], [-1, 0], [0, 1], [1, 0]].filter(([e, t]) => !wi(i.x + e * 4, i.z + t * 4)).map(([e, t]) => ({
  x: i.x + e * 4 / 2,
  z: i.z + t * 4 / 2,
  dx: e,
  dz: t
})));
var ei = 3.5,
  Ei = 2.3,
  ti = 10,
  Lr = 8,
  bn = ti + Lr,
  Xo = 14,
  Yi = .22,
  al = ei / Xo,
  qo = Lr / Xo;
function Bu(i, e) {
  if (skGameMode === "campaign") return 0;
  return Math.abs(e) > Ei || Math.abs(i) >= bn ? 0 : Math.abs(i) <= ti ? ei : Math.min(Xo, Math.ceil((bn - Math.abs(i)) / qo)) * al;
}
function zu(i, e, t, n, s = 1.8) {
  if (skGameMode === "campaign") {
    if (!Fs(i, e, n) || skNearCover(i, e).some(b => Math.abs(i - b.x) < b.w / 2 + n && Math.abs(e - b.z) < b.d / 2 + n && t < b.top - .04 && t + s > b.base)) return null;
    return Math.abs(t) < .36 ? 0 : null;
  }
  let rp = skRampAt(i, e, -n * .35);
  if (rp && Math.abs(rp.y - t) < .36 && Fs(i, e, n)) return rp.y;
  if (rp && rp.y - t > .30 && t + s > rp.y - .25) return null;
  if (skNearCover(i, e).some(b => Math.abs(i - b.x) < b.w / 2 + n && Math.abs(e - b.z) < b.d / 2 + n && t < b.top - .04 && t + s > b.base)) return null;
  if (t >= Ke - .36 && skRampOpen(i, e) && wi(i, e) && !ol(i, e) && Fs(i, e, n)) return Ke;
  if (t >= Ke - .01) return Lu(i, e, n) ? Ke : null;
  if (!Fs(i, e, n)) return null;
  let r = Bu(i, e);
  return Math.abs(e) + n > Ei && Math.abs(i) < bn - .12 && (t > .04 || r > 0 && r - Yi < s) ? null : Math.abs(r - t) <= al + .029 ? r : t < .04 && r - Yi >= s ? 0 : null;
}
function qp(i, e, t) {
  let rp = skRampAt(i, t);
  if (rp && e >= rp.y - .25 && e <= rp.y + .02 && rp.y > .05) return true;
  if (skNearCover(i, t).some(b => Math.abs(i - b.x) < b.w / 2 && Math.abs(t - b.z) < b.d / 2 && e > b.base && e < b.top - .015)) return true;
  if (e < .025 || e >= Ke - Pr && e <= Ke && wi(i, t) && !ol(i, t) || e < Ke - Pr && !Fs(i, t)) return !0;
  let n = Bu(i, t);
  return n > 0 && e < n && e > n - Yi;
}
function ku(i, e, t, n, s, r, o) {
  if (o <= 0) return 0;
  let a = Math.ceil(o / .24);
  for (let c = 1; c <= a; c++) {
    let l = o * c / a;
    if (qp(i + n * l, e + s * l, t + r * l)) {
      let h = o * (c - 1) / a,
        u = l;
      for (let f = 0; f < 4; f++) {
        let d = (h + u) / 2;
        qp(i + n * d, e + s * d, t + r * d) ? u = d : h = d;
      }
      return h;
    }
  }
  return o;
}
function Bn(i, e, t, n, s, r) {
  let o = n - i,
    a = s - e,
    c = r - t,
    l = Math.hypot(o, a, c);
  return l === 0 || ku(i, e, t, o / l, a / l, c / l, l) === l;
}
function Yo(i, e, t) {
  let rp = skRampAt(i, t);
  if (rp && e >= rp.y - .10) return rp.y;
  if (e >= Ke - .1 && wi(i, t) && !ol(i, t)) return Ke;
  let n = Bu(i, t);
  return e >= n - .1 ? n : 0;
}
var cl = .09036144578313253,
  yv = [[0, null, 0, 0, null, 3, 0, null, 0, 0, 5, null, 3, null, 1, null], [0, 0, null, 0, 6, null, 5, 0, null, 3, null, 0, 1, 1, null, 3], [0, null, 0, 0, null, 3, 0, null, 0, 0, 8, null, 6, null, 5, null], [0, 0, null, 0, 10, null, 8, null, 6, 6, 5, null, 3, null, 1, 1], [0, null, 3, null, 0, 0, 1, 0, 5, null, 3, 0, 6, null, 5, 3], [8, 8, null, 8, 7, null, 5, 5, 3, null, 1, 0, 0, null, 1, 3], [0, 0, 0, null, 5, null, 0, 0, 3, null, 0, 0, 6, 5, null, 3], [1, 1, null, 0, 0, 0, null, 0, 6, null, 5, null, 3, 1, 0, null]],
  vv = [[12, null, null, 15, null, 17, null, null, 18, null, 17, 15, null, 12, null, null], [10, null, 12, null, 13, null, null, 12, null, 10, null, 8, null, 7, null, null], [12, null, 15, null, null, 17, 18, null, 19, null, 18, 17, null, 15, 12, null], [8, null, 10, 12, null, 13, null, 12, 10, null, 8, null, 7, null, null, null]],
  Vu = i => 440 * 2 ** ((i - 69) / 12);
const skTracks = [{
  name: "ПРОТОКОЛ КРЕСТ",
  bpm: 124,
  riffs: [[0, null, 0, 0, 3, null, 0, null, 5, 5, null, 3, 0, null, 0, 1], [0, 0, null, 0, 6, null, 5, null, 3, 3, null, 0, 1, null, 3, null], [0, null, 0, 3, null, 0, 0, null, 5, null, 6, 5, 3, null, 1, null], [0, 0, 0, null, 1, null, 0, null, 3, 5, null, 3, 1, 0, null, 0]]
}, {
  name: "КИСЛОТНЫЙ ШТОРМ",
  bpm: 139,
  riffs: [[-2, -2, null, -2, 1, null, 3, 1, -2, null, -2, 4, 3, null, 1, 0], [-2, null, -2, -2, 5, 3, null, 1, -2, -2, null, 0, 1, null, 3, 1], [-2, -2, -2, null, 0, 1, null, 3, -2, 1, 0, -2, 5, null, 3, 1], [-2, null, -2, 4, 3, 1, null, 0, -2, -2, 1, 3, 4, null, 1, -2]]
}, {
  name: "РАЗЛОМ",
  bpm: 150,
  riffs: [[0, 0, 0, 0, 6, null, 5, 3, 0, 0, 0, 1, 3, null, 1, 0], [0, 0, 3, 0, 5, 0, 6, null, 0, 0, 8, 6, 5, 3, null, 1], [0, null, 0, 0, 7, 6, 5, 3, 0, 0, 0, null, 3, 5, 6, 3], [0, 0, 0, 1, 0, 3, 0, 5, 0, 6, 5, 3, 1, 0, null, 0]]
}, {
  name: "ФАНТОМНЫЙ МАРШ",
  bpm: 158,
  riffs: [[3, 3, null, 3, 1, 0, 3, null, 6, 5, 3, 1, 0, 1, 3, null], [3, 0, 3, 0, 6, 3, 5, null, 3, 1, 0, 1, 3, 5, 6, 5], [3, 3, 0, 3, 8, 6, 5, null, 3, 3, 1, 0, 6, 5, 3, 1], [3, null, 6, 5, 3, 1, 0, 1, 3, 3, 6, 5, 3, 0, 1, 3]]
}, {
  name: "ЧЁРНЫЙ ОРАКУЛ",
  bpm: 169,
  riffs: [[-4, -4, -4, 0, -4, -4, 1, 3, -4, -4, 6, 5, 3, 1, 0, -4], [-4, -4, 3, -4, 5, 3, -4, 6, -4, 0, 1, 3, 5, 6, 5, 3], [-4, -4, -4, -4, 7, 6, 5, 3, -4, -4, 1, 0, 3, 5, 6, 5], [-4, 0, -4, 1, -4, 3, -4, 5, 7, 6, 5, 3, 1, 0, -4, -4]]
}, {
  name: "ТИТАН · ПОСЛЕДНИЙ РУБЕЖ",
  bpm: 177,
  riffs: [[0, 0, 0, 0, 1, 0, 3, 0, 6, 5, 3, 1, 0, 0, 1, 3], [0, 0, 6, 0, 5, 0, 3, 0, 8, 7, 6, 5, 3, 1, 0, 0], [0, 0, 0, 0, 10, 8, 7, 6, 0, 0, 3, 5, 6, 7, 6, 5], [0, 1, 0, 3, 0, 5, 0, 6, 10, 8, 7, 6, 5, 3, 1, 0]]
}];
