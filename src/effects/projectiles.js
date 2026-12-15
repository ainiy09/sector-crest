// Пламя, взрывы, плевки и визуальные эффекты.
const skNovas = [],
  skNovaCap = 8,
  skNovaLife = 3.2;
let skNovaGeo = null,
  skNovaPlane = null,
  skNovaRing = null,
  skNovaClipReady = false,
  skNovaDemoActive = false;
const skNovaSourceImage = new Image(),
  skNovaSourceTex = new vs(skNovaSourceImage);
skNovaSourceTex.colorSpace = Mt;
skNovaSourceTex.generateMipmaps = false;
skNovaSourceTex.minFilter = 1006;
skNovaSourceTex.magFilter = 1006;
skNovaSourceImage.onload = () => {
  skNovaSourceTex.needsUpdate = true;
  skNovaClipReady = true;
};
skNovaSourceImage.src = "assets/textures/effects/nova-atlas.webp";
const skNovaPlaneVS = "varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}";
const skNovaVideoFS = `uniform float uTime;uniform sampler2D uAtlas;varying vec2 vUv;vec2 tile(float i){float col=mod(i,8.);float row=8.-floor(i/8.);return (vec2(col*512.,row*288.)+vec2(1.)+vUv*vec2(510.,286.))/vec2(4096.,2592.);}void main(){float frame=clamp(uTime/3.2*71.+2.,0.,71.);float i=floor(frame);vec3 c=mix(texture2D(uAtlas,tile(i)).rgb,texture2D(uAtlas,tile(min(71.,i+1.))).rgb,fract(frame));c*=1.55;gl_FragColor=vec4(c,1.);}`;
const skNovaNoise = `float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);}
float fbm(vec2 p){return .53*noise(p)+.27*noise(p*2.1)+.13*noise(p*4.2)+.07*noise(p*8.4);}`;
const skNovaGlowFS = `uniform float uTime; varying vec2 vUv;
` + skNovaNoise + `
void main(){vec2 p=(vUv-.5)*2.;float t=uTime,r=length(p);float blast=exp(-1.25*t);
float n=fbm(p*5.6+vec2(t*.25,-t*.18));float shell=exp(-pow((r-(.18+.49*(1.-exp(-2.1*t))))/(.21+.09*n),2.));
float cloud=shell*max(0.,n-.23)*(1.30*exp(-1.03*t))*(1.-smoothstep(.69,1.,r));
float halo=exp(-r*5.0)*(1.22*exp(-1.55*t));float line=exp(-abs(p.y)*64.)*exp(-abs(p.x)*2.3)*(1.85*exp(-1.70*t))*(1.-smoothstep(.78,1.,abs(p.x)));
float lens=exp(-pow(length(vec2(p.x*.88,p.y*5.5))*4.1,1.65))*1.65*exp(-1.28*t);
float core=exp(-r*r*(42.+30.*t))*2.5*blast;
vec3 col=vec3(1.6,.22,.018)*cloud+vec3(1.45,.23,.025)*halo+vec3(1.6,.76,.19)*line+vec3(1.4,.39,.025)*lens+vec3(1.0,.96,.73)*core;
float a=clamp(max(max(core,line),max(halo,lens))+cloud,0.,1.);gl_FragColor=vec4(col,a);}`;
const skNovaSmokeFS = `uniform float uTime;varying vec2 vUv;` + skNovaNoise + `
void main(){vec2 p=(vUv-.5)*2.;float t=uTime;float n=fbm(p*6.+vec2(t*.24,-t*.34));float r=length(p+vec2(0.,.12));float edge=(1.-smoothstep(.55,1.,r+n*.18));float fade=smoothstep(0.,.28,t)*exp(-1.25*t);float a=clamp((n-.34)*2.2,0.,1.)*edge*fade*.80;
vec3 c=mix(vec3(.14,.035,.025),vec3(.82,.17,.024),smoothstep(.34,.84,n)*exp(-.6*t));gl_FragColor=vec4(c,a);}`;
const skNovaPointVS = `uniform float uTime,uRadius,uView;attribute vec3 aDir;attribute vec3 aSeed;varying float vAlpha,vHeat;
void main(){float t=max(0.,uTime-aSeed.x*.15);float travel=(1.-exp(-2.0*t))*(.83+aSeed.y*.59);vec3 p=aDir*uRadius*(travel+.018)+vec3(0.,uRadius*(.13*t-.12*t*t),0.);p.y=max(-.48,p.y);
vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
float f=max(.05,1.-t/(1.4+aSeed.z*1.2));vAlpha=pow(f,.72)*smoothstep(0.,.025,t);vHeat=clamp(1.-t*.62+aSeed.z*.16,0.,1.);
gl_PointSize=clamp((.031+.034*aSeed.z)*uRadius*uView/max(1.,-mv.z)*(1.+.15*t),1.,25.);}`;
const skNovaPointFS = `varying float vAlpha,vHeat;void main(){vec2 p=gl_PointCoord-.5;float r=length(p)*2.;float glow=exp(-r*r*6.5)*(1.-smoothstep(.8,1.,r));
vec3 c=mix(vec3(1.,.21,.015),vec3(1.,.92,.64),vHeat);gl_FragColor=vec4(c,glow*vAlpha);}`;
function skNovaInit() {
  if (skNovaGeo) return;
  skNovaPlane = new pi(1, 1);
  skNovaRing = new xr(.94, 1, 64).rotateX(-Math.PI / 2);
  let pos = [],
    dir = [],
    seed = [];
  for (let k = 0; k < 44; k++) {
    let a = k * 2.39996323,
      z = .12 + k / 43 * .94;
    let d = new L(Math.cos(a) * Math.sqrt(Math.max(.05, 1 - z * z)), z - .24, Math.sin(a) * Math.sqrt(Math.max(.05, 1 - z * z))).normalize();
    for (let j = 0; j < 7; j++) {
      pos.push(0, 0, 0);
      dir.push(d.x + (Math.random() - .5) * .042, d.y + (Math.random() - .5) * .042, d.z + (Math.random() - .5) * .042);
      seed.push(j / 6, .17 + j * .128 + Math.random() * .08, Math.random());
    }
  }
  skNovaGeo = new kt();
  skNovaGeo.setAttribute("position", new gt(pos, 3));
  skNovaGeo.setAttribute("aDir", new gt(dir, 3));
  skNovaGeo.setAttribute("aSeed", new gt(seed, 3));
}
function skNovaRemove(e) {
  tt.remove(e.root);
  for (let o of e.root.children) o.material.dispose();
}
function skNovaReset() {
  for (let e of skNovas) skNovaRemove(e);
  skNovas.length = 0;
}
function skNovaSpawn(x, y, z, radius) {
  skNovaInit();
  if (skNovas.length >= skNovaCap) skNovaRemove(skNovas.shift());
  let root = new $e();
  root.position.set(x, y, z);
  tt.add(root);
  let time = {
    value: 0
  };
  let plane = (fragment, blend) => {
    let m = new je(skNovaPlane, new Nn({
      uniforms: {
        uTime: time
      },
      vertexShader: skNovaPlaneVS,
      fragmentShader: fragment,
      transparent: true,
      blending: blend,
      depthWrite: false,
      depthTest: true,
      side: qt
    }));
    m.frustumCulled = false;
    root.add(m);
    return m;
  };
  let smoke = plane(skNovaSmokeFS, 1),
    glow = plane(skNovaGlowFS, 2),
    movie = new je(skNovaPlane, new Nn({
      uniforms: {
        uTime: time,
        uAtlas: {
          value: skNovaSourceTex
        }
      },
      vertexShader: skNovaPlaneVS,
      fragmentShader: skNovaVideoFS,
      transparent: true,
      blending: 2,
      depthWrite: false,
      depthTest: true,
      side: qt
    }));
  movie.frustumCulled = false;
  movie.visible = skNovaClipReady;
  root.add(movie);
  let points = new So(skNovaGeo, new Nn({
    uniforms: {
      uTime: time,
      uRadius: {
        value: radius
      },
      uView: {
        value: 450
      }
    },
    vertexShader: skNovaPointVS,
    fragmentShader: skNovaPointFS,
    transparent: true,
    blending: 2,
    depthWrite: false,
    depthTest: true
  }));
  points.frustumCulled = false;
  root.add(points);
  let ring = new je(skNovaRing, new Tt({
    color: 0xffad50,
    transparent: true,
    opacity: .65,
    blending: 2,
    depthWrite: false,
    side: qt
  }));
  ring.position.y = Yo(x, y, z) - y + .055;
  root.add(ring);
  let e = {
    root,
    time,
    smoke,
    glow,
    movie,
    points,
    ring,
    radius,
    age: 0
  };
  skNovas.push(e);
  skNovaFrame(e);
  return e;
}
function skNovaFrame(e) {
  let t = e.age,
    r = e.radius;
  e.time.value = t;
  e.movie.visible = skNovaClipReady;
  e.glow.visible = e.smoke.visible = e.points.visible = !skNovaClipReady;
  e.movie.quaternion.copy(At.quaternion);
  e.movie.scale.set(r * 3.75, r * 3.75 * 9 / 16, 1);
  e.movie.renderOrder = 5;
  e.movie.position.y = .3;
  e.smoke.quaternion.copy(At.quaternion);
  e.glow.quaternion.copy(At.quaternion);
  let size = r * (1.25 + 1.36 * (1 - Math.exp(-2.3 * t)));
  e.glow.scale.set(size * 1.65, size, .1);
  e.glow.position.y = .18;
  e.smoke.scale.set(size * .98, size * .86, 1);
  e.smoke.position.y = .15 + t * .22;
  e.glow.renderOrder = 3;
  e.points.renderOrder = 4;
  e.smoke.renderOrder = 2;
  e.points.material.uniforms.uView.value = Nt.domElement.height * .65;
  e.ring.scale.setScalar(Math.max(.1, r * (.08 + 1.1 * (1 - Math.exp(-7 * t)))));
  e.ring.material.opacity = .78 * Math.exp(-5.3 * t);
}
function skNovaTick(dt) {
  for (let i = skNovas.length - 1; i >= 0; i--) {
    let e = skNovas[i];
    e.age += dt;
    if (e.age >= skNovaLife) {
      skNovaRemove(e);
      skNovas.splice(i, 1);
    } else skNovaFrame(e);
  }
}
function skNovaDemoReplay() {
  if (ht !== "menu") return;
  skNovaReset();
  skNovaDemoActive = true;
  Zp.hidden = true;
  document.getElementById("nova-demo-panel").hidden = false;
  At.updateMatrixWorld(true);
  let d = At.getWorldDirection(new L()),
    p = At.position.clone().addScaledVector(d, 7.4);
  for (let dist of [7.4, 6.5, 5.6, 4.7, 3.8]) {
    let q = At.position.clone().addScaledVector(d, dist);
    if (Bn(At.position.x, At.position.y, At.position.z, q.x, q.y, q.z)) {
      p = q;
      break;
    }
  }
  skNovaSpawn(p.x, p.y - .28, p.z, 3.15);
}
function skNovaDemoClose() {
  skNovaDemoActive = false;
  skNovaReset();
  document.getElementById("nova-demo-panel").hidden = true;
  Zp.hidden = false;
}
document.getElementById("nova-demo-button").addEventListener("click", skNovaDemoReplay);
document.getElementById("nova-demo-replay").addEventListener("click", skNovaDemoReplay);
document.getElementById("nova-demo-close").addEventListener("click", skNovaDemoClose);
document.addEventListener("keydown", e => {
  if (skNovaDemoActive && e.code === "Escape") skNovaDemoClose();
});
function lM(i, e, t, n) {
  Gr(i, e, t, n * .64, iM, .17), Gr(i, e, t, n * .84, sM, .32);
  let s = Yo(i, e, t) + .044;
  ns(Hr, 12);
  let r = new je(aM, oM);
  r.position.set(i, s, t), tt.add(r), Hr.push({
    mesh: r,
    age: 0,
    radius: n
  });
  for (let o = 0; o < 24; o++) {
    let a = o < 17;
    ns(ts, 165);
    let c = Math.random() * Math.PI * 2,
      l = n * (.6 + Math.random() * 1.55),
      h = a ? .035 + Math.random() * .05 : .19 + Math.random() * .31,
      u = new je(Al, a ? Qp[o % Qp.length] : rM);
    u.position.set(i, e + .1, t), u.scale.setScalar(h), tt.add(u), ts.push({
      mesh: u,
      spark: a,
      age: 0,
      life: a ? .25 + Math.random() * .31 : .57 + Math.random() * .44,
      size: h,
      vx: Math.cos(c) * l,
      vy: a ? 1.45 + Math.random() * 5 : 1.2 + Math.random() * 1.35,
      vz: Math.sin(c) * l
    });
  }
}
function ml(i, e, t, n, s, r = !1, o = null, style = null) {
  if (ll.push({
    x: i,
    y: e,
    z: t,
    radius: n,
    damage: s,
    hostile: r,
    exclude: o,
    style
  }), !Xu) {
    Xu = !0;
    try {
      for (let a = 0; a < ll.length; a++) {
        let c = ll[a];
        c.style === "nova" && !bv ? skNovaSpawn(c.x, Math.max(.35, c.y) + .30, c.z, c.radius) : lM(c.x, Math.max(.35, c.y), c.z, c.radius), !wn && sn?.state === "running" && la.explosion(...hf(c.x, c.y, c.z, 68));
        let l = Math.hypot(O.x - c.x, O.y + .85 - c.y, O.z - c.z);
        c.hostile && l < c.radius && Bn(c.x, c.y, c.z, O.x, O.y + .85, O.z) && pl(Math.round(c.damage * (1 - l / c.radius * .68)));
        for (let h of [...Ht]) {
          if (h === c.exclude || !h.hp) continue;
          let u = h.mesh.position,
            f = u.y + h.height * .5,
            d = Math.hypot(u.x - c.x, f - c.y, u.z - c.z);
          if (d >= c.radius || !Bn(c.x, c.y, c.z, u.x, f, u.z)) continue;
          em.set(u.x - c.x, 0, u.z - c.z).normalize();
          let g = c.hostile ? Math.max(112, c.damage) : c.damage;
          if (c.hostile && skGameMode === "survival" && h.isBoss) g *= .10;
          oa(h, Math.ceil(g * (1 - d / c.radius * .66)), {
            explosive: true,
            force: c.hostile ? 1.03 : .8,
            scatter: !0,
            direction: em
          }), c.hostile || (zs = .13);
        }
      }
    } finally {
      ll.length = 0, Xu = !1;
    }
  }
}
function hM(i) {
  skNovaTick(i);
  skTickBloodMarks(i);
  skTickSonicWaves(i);
  for (let e = Hr.length - 1; e >= 0; e--) {
    let t = Hr[e];
    t.age += i, t.mesh.scale.setScalar(t.radius * (.15 + t.age * 2.7)), t.age > .31 && (tt.remove(t.mesh), Hr.splice(e, 1));
  }
  for (let e = ts.length - 1; e >= 0; e--) {
    let t = ts[e],
      n = t.mesh.position;
    t.age += i, t.vy -= (t.spark ? 9.8 : .65) * i;
    let s = n.x + t.vx * i,
      r = n.y + t.vy * i,
      o = n.z + t.vz * i;
    if (t.age >= t.life || !Bn(n.x, n.y, n.z, s, r, o)) {
      tt.remove(t.mesh), ts.splice(e, 1);
      continue;
    }
    n.set(s, r, o), t.mesh.scale.setScalar(t.spark ? t.size * (1 - .65 * t.age / t.life) : t.size * (1 + t.age * 1.9));
  }
  for (let e = Vr.length - 1; e >= 0; e--) {
    let t = Vr[e];
    t.age += i, Tm(t), t.age >= t.lifetime && (skRemoveTracer(t), Vr.splice(e, 1));
  }
}
function _m(i, e, t, n, s, r, o, a, weapon = null) {
  ns(Or, 32);
  let c = new je(Al, i === "acid" ? ra : eM);
  c.position.set(e, t, n), c.scale.setScalar(i === "acid" ? .17 : .13), tt.add(c), Or.push({
    kind: i,
    mesh: c,
    vx: s,
    vy: r,
    vz: o,
    age: 0,
    damage: a,
    weapon,
    life: weapon?.projectileLifetime
  });
}
function uM(i, e, t, n, s, r) {
  skLiquidSpray("acid", i, e, t, new L(n, s, r).normalize(), .65, 2);
}
function fM(i) {
  if (i.id === "spitter" && i.gruntRig) {
    i.spitAt = st + .36;
    skStartEnemyAction(i, .78, "spit");
    vl(i, "attack");
    return;
  }
  skStartEnemyAction(i, .55, "spit");
  skEmitAcid(i);
}
function skEmitAcid(i) {
  let e = i.mesh.position,
    t = e.y + i.height * .85,
    n = i.kind.ability.spitAngles,
    s = O.x - e.x,
    r = O.z - e.z,
    o = Math.max(.45, Math.hypot(s, r) / 17),
    a = 11;
  for (let c of n) {
    let l = Math.sin(c),
      h = Math.cos(c),
      u = (s * h - r * l) / o,
      f = (s * l + r * h) / o,
      d = (O.y + .14 - t) / o + a * o / 2,
      g = i.height * .165 / Math.max(1, Math.hypot(u, f)),
      x = e.x + u * g,
      m = e.z + f * g;
    _m("acid", x, t, m, u, d, f, i.kind.ability.spitDamage * (i.enraged ? 1.2 : 1)), uM(x, t, m, u, d, f);
  }
  vl(i, "attack");
}
function dM(i, e, t, n) {
  ns(Br, 16);
  let s = skGroundSplat("acid");
  s.position.set(i, Yo(i, e, t) + .034, t);
  let r = n > 15 ? 1.52 : 1.08;
  s.scale.set(r, 1, r * .92), tt.add(s), Br.push({
    mesh: s,
    age: 0,
    radius: r
  });
}
function pM(i) {
  for (let e = Or.length - 1; e >= 0 && ht === "play"; e--) {
    let t = Or[e],
      n = t.mesh.position,
      s = n.x + t.vx * i,
      r = n.z + t.vz * i;
    t.age += i, t.vy -= 11 * i;
    let o = n.y + t.vy * i,
      a = !Bn(n.x, n.y, n.z, s, o, r);
    if (!a) {
      if (t.kind === "grenade" && Math.floor(t.age * 31) !== Math.floor((t.age - i) * 31)) skTracerSegment(n, new L(s, o, r), CM[2], .062, 1, true);
      n.set(s, o, r);
    }
    let c = t.kind === "acid";
    if (c && !a) {
      let h = .085 + .02 * Math.sin(t.age * 46);
      t.mesh.scale.set(h, h * .96, h * 2.35), ta.set(t.vx, t.vy, t.vz).normalize(), t.mesh.quaternion.setFromUnitVectors(bm, ta), Math.floor((t.age - i) * 12) !== Math.floor(t.age * 12) && skLiquidSpray("acid", s, o, r, null, .3, 1);
    }
    let l = c ? n.y > O.y + .16 && n.y < O.y + 1.78 && Math.hypot(n.x - O.x, n.z - O.z) < .53 && Bn(n.x, n.y, n.z, O.x, n.y, O.z) : Ht.some(h => Math.hypot(n.x - h.mesh.position.x, n.z - h.mesh.position.z) < (h.isBoss ? .9 : .56) && n.y >= h.mesh.position.y && n.y < h.mesh.position.y + h.height && Bn(n.x, n.y, n.z, h.mesh.position.x, n.y, h.mesh.position.z));
    (a || o <= .11 || t.age > (t.life || 2.1) || l) && (c ? (dM(n.x, n.y, n.z, t.damage), skLiquidSpray("acid", n.x, Math.max(.16, n.y), n.z, null, 1.1, 4), l && pl(t.damage)) : ml(n.x, n.y, n.z, t.weapon.blastRadius, t.damage), tt.remove(t.mesh), Or.splice(e, 1));
  }
  O.acidTick = Math.max(0, O.acidTick - i);
  for (let e = Br.length - 1; e >= 0; e--) {
    let t = Br[e],
      n = t.mesh.position;
    t.age += i, t.age >= 4.5 ? (tt.remove(t.mesh), Br.splice(e, 1)) : !O.acidTick && Math.abs(O.y - n.y) < .56 && Math.hypot(n.x - O.x, n.z - O.z) < t.radius && Iu(n.x, n.z, O.x, O.z) && (O.acidTick = .48, pl(6));
  }
  for (let e = zr.length - 1; e >= 0; e--) {
    let t = zr[e];
    t.age += i, t.mesh.scale.setScalar(t.radius * Math.sin(Math.min(1, t.age / t.life) * Math.PI)), t.age >= t.life && (tt.remove(t.mesh), zr.splice(e, 1));
  }
  for (let e = kr.length - 1; e >= 0; e--) {
    let t = kr[e],
      n = t.mesh.position;
    t.age += i;
    let s = Yo(n.x, n.y, n.z) + .14;
    (n.y > s || t.vy > 0) && (t.vy -= 10 * i, n.y = Math.max(s, n.y + t.vy * i), Fs(n.x + t.vx * i, n.z + t.vz * i) && (n.x += t.vx * i, n.z += t.vz * i), t.mesh.rotateX(i * 5), t.mesh.rotateZ(i * 3.4)), t.age >= 3 && (skRemoveEffectPiece(t), kr.splice(e, 1));
  }
}
const skFlameMaterials = new Map();
function mM(i) {
  let paint = skFlameMaterials.get(i.id);
  if (!paint) {
    paint = new Tt({
      color: i.flameColor ?? 0xffe23f,
      transparent: true,
      opacity: i.flameOpacity,
      depthWrite: false
    });
    skFlameMaterials.set(i.id, paint);
  }
  let t = At.position;
  for (let n = 0; n < 3; n++) {
    let s = (n + 1) * 1.17,
      r = t.x + Kt.x * s + Xr.x * (Math.random() - .5) * .51,
      o = t.z + Kt.z * s + Xr.z * (Math.random() - .5) * .51;
    Bn(t.x, t.y, t.z, r, t.y + Kt.y * s - .24, o) && Gr(r, t.y + Kt.y * s - .24, o, .46 + n * .24, paint, .19);
  }
  for (let n of [...Ht]) {
    let s = n.mesh.position;
    qu.set(s.x, s.y + n.height * .58, s.z).sub(t);
    let r = qu.length();
    r > i.range || r < .05 || qu.dot(Kt) / r < i.coneDot || !Bn(t.x, t.y, t.z, s.x, s.y + n.height * .58, s.z) || (n.burn = i.burnDuration, n.burnWeapon = i, n.burnTick = Math.min(n.burnTick, .35), oa(n, i.dmg, {
      direction: Kt
    }), zs = .13);
  }
}
function gM(i) {
  for (let e = es.length - 1; e >= 0; e--) {
    let t = es[e];
    t.age += i;
    t.vy -= 11.5 * i;
    const before = t.mesh.position.clone();
    const next = before.clone().add(new L(t.vx, t.vy, t.vz).multiplyScalar(i));
    const floor = Yo(next.x, next.y, next.z);
    const clear = Bn(before.x, before.y, before.z, next.x, next.y, next.z);
    const touchedGround = next.y <= floor + .03;
    const expired = t.age >= t.life;
    if (touchedGround && t.liquidKind === "blood" && clear && Fs(next.x, next.z)) {
      skBloodGroundMark(next.x, floor, next.z, t.size * .9);
    }
    if (expired || touchedGround || !clear || !Fs(next.x, next.z)) {
      skRemoveEffectPiece(t);
      es.splice(e, 1);
      continue;
    }
    t.mesh.position.copy(next);
    t.mesh.quaternion.copy(At.quaternion);
    t.angle += i * t.spin;
    t.mesh.rotateZ(t.angle);
    const spread = 1 + .6 * t.age / t.life;
    t.mesh.scale.set(t.size * spread, t.size * spread, 1);
    t.mesh.material.opacity = t.baseOpacity * Math.min(1, (t.life - t.age) / .16);
  }
  for (const e of Bs) skAnimateDeath(e, i);
  for (; Bs.length && Bs[0].death.age >= 9;) rf();
}
function of(i, e, t, n = .29, s = 1.8) {
  let r = Math.max(1, Math.ceil(Math.hypot(e, t) / .19)),
    o = e / r,
    a = t / r;
  for (let c = 0; c < r; c++) {
    let l = i.x + o,
      h = zu(l, i.z, i.y, n, s);
    h !== null && (i.x = l, i.y = h);
    let u = i.z + a,
      f = zu(i.x, u, i.y, n, s);
    f !== null && (i.z = u, i.y = f);
  }
}
function xM(i, e) {
  let t = i.mesh.position,
    n = bn + 1.25,
    s = i.stairSide ?? (t.x < 0 ? -1 : 1);
  if (e.bridge === true) {
    if (t.y > .06) return {
      x: e.x,
      z: e.z
    };
    if (i.stairSide = s, Math.abs(t.x) >= bn - .35 && Math.abs(t.z) < .87) return {
      x: s * (ti - .7),
      z: 0
    };
    if (Math.abs(t.x) >= bn - .35) return {
      x: s * n,
      z: 0
    };
    let c = t.z < 0 ? -3.12 : 3.12;
    return Math.abs(t.z) < 2.78 ? {
      x: t.x,
      z: c
    } : {
      x: s * n,
      z: c
    };
  }
  if (t.y > .06) return i.exitSide ??= e.x < 0 ? -1 : 1, {
    x: i.exitSide * n,
    z: 0
  };
  i.exitSide = null, i.stairSide = null;
  let r = ti + .4,
    o = bn + .33,
    a = t.z < 0 ? -3.12 : 3.12;
  return Math.abs(e.x) < r && Math.abs(t.x) > r ? Math.abs(t.z) < 2.83 ? {
    x: t.x,
    z: a
  } : {
    x: (t.x < 0 ? -1 : 1) * (r - .25),
    z: a
  } : Math.abs(e.x) > o && Math.abs(t.x) < o && Math.abs(e.z) < 2.8 && Math.abs(t.z) < 4 ? Math.abs(t.z) < 2.83 ? {
    x: t.x,
    z: a
  } : {
    x: (e.x < 0 ? -1 : 1) * n,
    z: a
  } : {
    x: e.x,
    z: e.z
  };
}
