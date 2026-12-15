// Резервный рендерер Canvas 2D.
var Go = class {
  constructor() {
    this.domElement = document.createElement("canvas"), this.ctx = this.domElement.getContext("2d", {
      alpha: !1
    }), this.geometryCache = new WeakMap(), this.textureCache = new WeakMap(), this.colorsByMesh = new WeakMap(), this.transform = new ze(), this.vertices = [], this.paths = [];
  }
  setPixelRatio(e) {
    this.ratio = Math.min(e, 1);
  }
  setSize(e, t) {
    let n = Math.min(this.ratio, 1280 / Math.max(1, e));
    this.domElement.width = Math.max(1, Math.round(e * n)), this.domElement.height = Math.max(1, Math.round(t * n));
  }
  geometry(e) {
    if (this.geometryCache.has(e)) return this.geometryCache.get(e);
    let t = e.attributes.position,
      n = e.index?.array,
      s = ["BoxGeometry", "PlaneGeometry"].includes(e.type),
      r = [],
      o = s ? 6 : 3;
    for (let c = 0; c < (n?.length ?? t.count); c += o) {
      let l = s ? [n[c], n[c + 1], n[c + 4], n[c + 2]] : n ? [n[c], n[c + 1], n[c + 2]] : [c, c + 1, c + 2];
      r.push(l);
    }
    let a = {
      position: t,
      faces: r
    };
    return this.geometryCache.set(e, a), a;
  }
  modelColors(e, t, n) {
    let s = e.material.map?.image,
      r = e.geometry.attributes.uv;
    if (!s || s instanceof HTMLCanvasElement || !r) return null;
    let o = this.colorsByMesh.get(e.geometry);
    if (o) return o;
    let a = this.textureCache.get(s);
    if (!a) {
      let l = document.createElement("canvas");
      l.width = s.width, l.height = s.height;
      let h = l.getContext("2d", {
        willReadFrequently: !0
      });
      h.drawImage(s, 0, 0), a = h.getImageData(0, 0, l.width, l.height), this.textureCache.set(s, a);
    }
    let c = t.map(l => {
      let h = l.reduce((m, p) => m + r.getX(p), 0) / l.length,
        u = l.reduce((m, p) => m + r.getY(p), 0) / l.length,
        f = Math.min(a.width - 1, Math.max(0, Math.floor(h * a.width))),
        d = Math.min(a.height - 1, Math.max(0, Math.floor(u * a.height))),
        g = 4 * (f + d * a.width),
        x = a.data;
      return x[g + 3] < 120 ? n : x[g] << 16 | x[g + 1] << 8 | x[g + 2];
    });
    return this.colorsByMesh.set(e.geometry, c), c;
  }
  clip(e) {
    let t = [];
    for (let n = 0; n < e.length; n++) {
      let s = e[n],
        r = e[(n + 1) % e.length],
        o = s[2] > .065,
        a = r[2] > .065;
      if (o && t.push(s), o === a) continue;
      let c = (.065 - s[2]) / (r[2] - s[2]);
      t.push([s[0] + (r[0] - s[0]) * c, s[1] + (r[1] - s[1]) * c, .065]);
    }
    return t;
  }
  collect(e, t, n, s, r, o) {
    if (!e.isMesh || !e.material?.color || e.isSkinnedMesh && !e.userData.sectorSkin) return;
    let {
        position: a,
        faces: c
      } = this.geometry(e.geometry),
      h = this.transform.multiplyMatrices(t.matrixWorldInverse, e.matrixWorld).elements;
    if (-h[14] < -Math.max(Math.abs(e.scale.x), Math.abs(e.scale.y), Math.abs(e.scale.z)) * 1.1) return;
    let u = this.vertices,
      skin = e.isSkinnedMesh ? new L() : null;
    for (let m = 0; m < a.count; m++) {
      let p = u[m] ?? (u[m] = [0, 0, 0]),
        T = a.getX(m),
        v = a.getY(m),
        _ = a.getZ(m);
      if (skin) {
        e.getVertexPosition(m, skin);
        T = skin.x;
        v = skin.y;
        _ = skin.z;
      }
      p[0] = h[0] * T + h[4] * v + h[8] * _ + h[12], p[1] = h[1] * T + h[5] * v + h[9] * _ + h[13], p[2] = -h[2] * T - h[6] * v - h[10] * _ - h[14];
    }
    let f = e.material.color.getHex(),
      d = e.material.isMeshBasicMaterial,
      g = e.material.map?.image,
      x = this.modelColors(e, c, f);
    for (let m = 0; m < c.length; m++) {
      let T = c[m].map(Ue => u[Ue]),
        [v, _, w] = T,
        E = _[0] - v[0],
        R = _[1] - v[1],
        I = _[2] - v[2],
        S = w[0] - v[0],
        b = w[1] - v[1],
        C = w[2] - v[2],
        z = R * C - I * b,
        G = I * S - E * C,
        H = E * b - R * S;
      if (e.material.side !== 2 && z * v[0] + G * v[1] + H * v[2] <= 0 || (T.some(Ue => Ue[2] <= .065) && (T = this.clip(T)), T.length < 3)) continue;
      let Z = T.map(Ue => [r + Ue[0] * n / Ue[2], o - Ue[1] * s / Ue[2]]);
      if (Z.every(Ue => Ue[0] < 0) || Z.every(Ue => Ue[0] > r * 2) || Z.every(Ue => Ue[1] < 0) || Z.every(Ue => Ue[1] > o * 2)) continue;
      let W = T.reduce((Ue, q) => Ue + q[2], 0) / T.length,
        J = Math.hypot(z, G, H) || 1,
        k = d ? 1 : .69 + .32 * Math.abs((G * .8 - z * .44 + H * .38) / J),
        ne = Math.min(.71, .0013 * W * W),
        ae = x?.[m] ?? (g && !d ? 5661543 : f),
        ye = (ae >> 16) * k * (1 - ne) + 31 * ne | 0,
        Ve = (ae >> 8 & 255) * k * (1 - ne) + 52 * ne | 0,
        ft = (ae & 255) * k * (1 - ne) + 58 * ne | 0;
      this.paths.push({
        depth: W,
        points: Z,
        color: "rgb(" + ye + "," + Ve + "," + ft + ")",
        opacity: e.material.transparent ? e.material.opacity : 1,
        border: g && !d && !x,
        alphaSprite: !!e.userData.liquidSplat,
        sign: d && g instanceof HTMLCanvasElement ? g : null
      });
    }
  }
  render(e, t) {
    let n = this.ctx,
      s = this.domElement.width,
      r = this.domElement.height,
      o = s / 2,
      a = r / 2,
      c = t.projectionMatrix.elements[0] * o,
      l = t.projectionMatrix.elements[5] * a;
    this.paths.length = 0, e.updateMatrixWorld(), t.updateMatrixWorld(), e.traverseVisible(h => this.collect(h, t, c, l, o, a)), this.paths.sort((h, u) => u.depth - h.depth), n.fillStyle = "#19292f", n.fillRect(0, 0, s, r);
    for (let h of this.paths) {
      n.globalAlpha = h.opacity;
      let u = h.points;
      n.beginPath(), n.moveTo(u[0][0], u[0][1]);
      for (let f = 1; f < u.length; f++) n.lineTo(u[f][0], u[f][1]);
      if (n.closePath(), n.fillStyle = h.color, !h.alphaSprite && n.fill(), h.border && (n.strokeStyle = "#26363cc0", n.lineWidth = 1, n.stroke()), h.sign && u.length === 4) {
        let [f, d, g, x] = u;
        n.save(), n.beginPath(), n.moveTo(...f), n.lineTo(...d), n.lineTo(...g), n.lineTo(...x), n.closePath(), n.clip(), n.setTransform((x[0] - f[0]) / h.sign.width, (x[1] - f[1]) / h.sign.width, (d[0] - f[0]) / h.sign.height, (d[1] - f[1]) / h.sign.height, f[0], f[1]), n.drawImage(h.sign, 0, 0), n.restore();
      }
    }
    n.globalAlpha = 1;
  }
};
function Np(i, e, t) {
  if (!Number.isFinite(i) || !Number.isFinite(e)) return null;
  let n = Math.hypot(i, e);
  return n === 0 || n > t ? null : {
    x: i,
    y: e
  };
}
