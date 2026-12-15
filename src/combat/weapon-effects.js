// Плазма, заморозка, цепные разряды и дрон.
const skEffectMat = {
  plasma: St(0x9c62ff),
  ice: St(0x5be4ff),
  chain: St(0x7cffac),
  drone: St(0xffd373)
};
const skTransient = [];
let skDrone = null,
  skDroneFire = 0;
function skBeam(a, b, material, width = .065, life = .16) {
  let d = new L().subVectors(b, a),
    n = d.length();
  if (n < .02) return;
  let m = fe(tt, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, width, width, n, material);
  m.quaternion.setFromUnitVectors(new L(0, 0, 1), d.normalize());
  skTransient.push({
    m,
    life
  });
  if (skTransient.length > 45) tt.remove(skTransient.shift().m);
}
function skEffectUpdate(dt) {
  for (let i = skTransient.length - 1; i >= 0; i--) {
    let e = skTransient[i];
    e.life -= dt;
    if (e.life <= 0) {
      tt.remove(e.m);
      skTransient.splice(i, 1);
    }
  }
}
function skWeaponEffect(w, g, x, y, z, d) {
  if (!w.effect) return;
  let a = new L(x, y, z);
  if (w.effect === "plasma") {
    Gr(x, y, z, 2.1, skEffectMat.plasma, .24);
    for (let e of [...Ht]) {
      if (e === g || !e.hp) continue;
      let p = e.mesh.position,
        q = p.y + e.height * .55,
        dist = Math.hypot(p.x - x, q - y, p.z - z);
      if (dist < w.splashRadius && Bn(x, y, z, p.x, q, p.z)) oa(e, Math.ceil(w.splashDamage * Math.max(0, 1 - dist / w.splashFalloffRange)), {
        direction: d
      });
    }
    ri(185, .18, .09, "sine", 520);
  } else if (w.effect === "ice") {
    if (g.hp) g.freeze = Math.max(g.freeze, g.isBoss ? w.bossFreezeDuration : w.freezeDuration);
    Gr(x, y, z, .57, skEffectMat.ice, .24);
    ri(610, .10, .06, "triangle", 260);
  } else {
    let pool = Ht.filter(e => e !== g && e.hp),
      src = a,
      seen = new Set([g]);
    for (let k = 0; k < w.chainJumps; k++) {
      let best = null,
        range = w.chainRange;
      for (let e of pool) {
        if (seen.has(e) || !e.hp) continue;
        let p = e.mesh.position,
          q = p.y + e.height * .56,
          d = src.distanceTo(new L(p.x, q, p.z));
        if (d < range && Bn(src.x, src.y, src.z, p.x, q, p.z)) {
          range = d;
          best = e;
        }
      }
      if (!best) break;
      seen.add(best);
      let p = best.mesh.position,
        dst = new L(p.x, p.y + best.height * .56, p.z);
      skBeam(src, dst, skEffectMat.chain, .09, .20);
      Gr(dst.x, dst.y, dst.z, .45, skEffectMat.chain, .16);
      oa(best, Math.max(0, w.chainDamage - k * w.chainDamageDrop), {
        direction: new L().subVectors(dst, src).normalize()
      });
      src = dst;
    }
    ri(780, .12, .07, "triangle", 175);
  }
}
function skMakeDrone() {
  const m = new $e(),
    light = skEffectMat.drone,
    metal = ut(0x485864, .33, .6),
    dark = ut(0x17262d);
  fe(m, 0, 0, 0, .68, .23, .55, metal);
  fe(m, 0, .16, 0, .45, .10, .37, dark);
  fe(m, 0, -.09, .28, .27, .13, .16, light);
  const rotors = [];
  for (let sx of [-1, 1]) for (let sz of [-1, 1]) {
    let ax = sx * .51,
      az = sz * .41;
    fe(m, ax * .52, .02, az * .52, .48, .075, .085, metal).rotation.y = -Math.atan2(az, ax);
    hn(m, ax, .075, az, .115, .12, dark, "y", 12);
    let rotor = new $e();
    rotor.position.set(ax, .16, az);
    m.add(rotor);
    fe(rotor, 0, 0, 0, .48, .025, .066, metal);
    fe(rotor, 0, 0, 0, .06, .025, .48, metal);
    hn(rotor, 0, 0, 0, .065, .04, light, "y", 10);
    rotors.push(rotor);
  }
  let eye = hn(m, 0, -.13, .16, .10, .15, light, "z", 12);
  tt.add(m);
  m.position.set(O.x, O.y + 2.45, O.z);
  return {
    m,
    rotors,
    eye
  };
}
function skResetSupport() {
  if (skDrone) {
    tt.remove(skDrone.m);
    skDrone = null;
  }
  skDroneFire = 0;
  for (let e of skTransient) tt.remove(e.m);
  skTransient.length = 0;
}
function skDroneUpdate(dt) {
  if (skGameMode === "campaign" && skCampaign?.index < 2) return;
  if (st < 180) return;
  if (skWave.phase === "boss" && (skGameMode === "campaign" ? skCampaign?.plan.boss === "titan" : skWavePlan[skWave.index].boss === "titan")) {
    if (skDrone) skDrone.m.visible = false;
    return;
  }
  if (skDrone) skDrone.m.visible = true;
  if (!skDrone) {
    skDrone = skMakeDrone();
    skDroneFire = st + .4;
    Pi("ПОДДЕРЖКА · ДРОН АКТИВИРОВАН");
    ri(350, .45, .10, "triangle", 880);
  }
  const d = skDrone,
    m = d.m,
    p = m.position,
    a = st * .75,
    r = 1.65;
  let x = O.x + Math.cos(a) * r,
    z = O.z + Math.sin(a) * r,
    y = O.y + 2.40 + .10 * Math.sin(st * 3);
  if (!O.upper && wi(x, z) && y > Ke - Pr - .35) y = Ke - Pr - .35;
  if (!Fs(x, z, .22) && !O.upper || !Bn(O.x, O.y + 1.65, O.z, x, y, z)) {
    x = O.x;
    z = O.z;
    y = O.y + 1.96;
  }
  p.lerp(new L(x, y, z), 1 - Math.exp(-dt * 6));
  m.rotation.y = a + Math.PI;
  for (let k = 0; k < d.rotors.length; k++) d.rotors[k].rotation.y += dt * (k % 2 ? 24 : -24);
  d.eye.scale.setScalar(1 + .12 * Math.sin(st * 9) + skLvl("drone") * .055);
  if (st < skDroneFire) return;
  let target = null,
    dist = 22 + skLvl("drone") * skUpgradeDefs.drone.rangePerLevel;
  for (let e of Ht) {
    let q = e.mesh.position,
      l = Math.hypot(q.x - p.x, q.y + e.height * .55 - p.y, q.z - p.z);
    if (e.hp && l < dist && Bn(p.x, p.y, p.z, q.x, q.y + e.height * .55, q.z)) {
      target = e;
      dist = l;
    }
  }
  if (!target) {
    skDroneFire = st + .24;
    return;
  }
  skDroneFire = st + Math.max(.85, 1.85 * (1 - skLvl("drone") * skUpgradeDefs.drone.intervalReduction));
  let q = target.mesh.position,
    end = new L(q.x, q.y + target.height * .55, q.z);
  m.rotation.y = Math.atan2(end.x - p.x, end.z - p.z);
  skBeam(p.clone(), end, skEffectMat.drone, .065, .15);
  Gr(end.x, end.y, end.z, .32, skEffectMat.drone, .22);
  oa(target, Math.round((target.isBoss ? 44 : 96) * (1 + skLvl("drone") * skUpgradeDefs.drone.perLevel)), {
    direction: new L().subVectors(end, p).normalize()
  });
  ri(690, .12, .07, "triangle", 260);
}
