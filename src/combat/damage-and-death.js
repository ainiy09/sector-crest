// Обработка урона, частей тела и смерти врагов.
function skMakeDeath(e, stain, direction) {
  const yaw = e.mesh.rotation.y,
    x = direction?.x || 0,
    z = direction?.z || 0;
  const localX = x * Math.cos(yaw) - z * Math.sin(yaw),
    localZ = x * Math.sin(yaw) + z * Math.cos(yaw);
  const side = Math.abs(localX) > .60 || Math.hypot(x, z) < .06;
  const sign = side ? Math.sign(localX) || e.hitSide || 1 : Math.sign(localZ) || 1;
  const finishX = e.flying ? .97 : e.crawl ? 1.47 : side ? .23 : sign * 1.47;
  const finishZ = e.flying ? sign * .42 : e.crawl ? sign * .21 : side ? -sign * 1.45 : sign * .16;
  const floor = stain.position.y - .028;
  const p = e.mesh.position,
    body = e.body;
  const pose = skPoseKeys.map(key => e.parts[key]?.rotation.clone());
  return {
    age: 0,
    stain,
    side,
    sign,
    floor,
    pose,
    startX: body.rotation.x,
    startY: body.rotation.y,
    startZ: body.rotation.z,
    offsetX: body.position.x,
    offsetY: body.position.y,
    offsetZ: body.position.z,
    finishX,
    finishZ,
    drop: e.flying || !!e.vault,
    vy: e.flying ? .32 : 0,
    touchdown: false,
    duration: e.flying ? .72 : e.crawl ? .48 : e.isBoss ? .98 : e.run ? .55 : .72 + e.pace * .09,
    dirX: x,
    dirZ: z,
    startPx: p.x,
    startPz: p.z
  };
}
function skAnimateDeath(e, dt) {
  const d = e.death,
    p = e.mesh.position;
  d.age += dt;
  if (e.mimicDying) {skMimicCorpseTick(e,dt);return;}
  if (e.matriDying) {
    skMatriDeathTick(e, dt);
    return;
  }
  if (e.heavyCorpse) {
    if (d.age < 2.58 || d.drop && !d.touchdown) skHeavyCorpse(e, dt);
    return;
  }
  if (e.airCorpse) {
    skAirCorpseTick(e, dt);
    return;
  }
  if (e.hitFall) {
    skTickHitFall(e, dt);
    return;
  }
  if (e.ragdoll) {
    skTickRagdoll(e, dt);
    return;
  }
  if (e.gruntDeathAction) {
    if (d.age < 1.42 || d.drop && !d.touchdown) skGruntDeath(e, dt);
    return;
  }
  if (d.age > d.duration + dt && (!d.drop || d.touchdown)) return;
  if (d.drop && !d.touchdown) {
    d.vy -= 10.8 * dt;
    p.y = Math.max(d.floor + .023, p.y + dt * d.vy);
    d.touchdown = p.y <= d.floor + .024;
  }
  const t = Wi.clamp(d.age / d.duration, 0, 1);
  const collapse = 1 - (1 - t * t) ** 2;
  const snap = Math.sin(Math.PI * Math.min(1, t * 3.3)) * (1 - t);
  const settle = t > .78 ? Math.sin((t - .78) / .22 * Math.PI * 2) * (1 - t) * .25 : 0;
  const drift = (e.crawl ? .10 : e.isBoss ? .24 : .42) * collapse;
  const nx = d.startPx + d.dirX * drift,
    nz = d.startPz + d.dirZ * drift;
  if ((d.drop && !d.touchdown || Fs(nx, nz, .20)) && Bn(p.x, p.y + .13, p.z, nx, p.y + .13, nz)) {
    p.x = nx;
    p.z = nz;
  }
  e.body.rotation.x = Wi.lerp(d.startX, d.finishX, collapse) - snap * .21 + settle;
  e.body.rotation.y = Wi.lerp(d.startY, d.sign * .09, collapse);
  e.body.rotation.z = Wi.lerp(d.startZ, d.finishZ, collapse) + (d.side ? d.sign * snap * .21 : 0);
  e.body.position.set(d.offsetX * (1 - t), Wi.lerp(d.offsetY, e.isBoss ? .29 : .16, collapse) + snap * .07 + settle, d.offsetZ * (1 - t));
  for (let k = 0; k < skPoseKeys.length; k++) {
    const part = e.parts[skPoseKeys[k]],
      base = d.pose[k];
    if (!part || !base) continue;
    const left = k % 2 === 1,
      rest = k === 0 ? -.22 : k < 3 ? left ? .55 : -.25 : left ? -1.06 : -.36;
    part.rotation.x = Wi.lerp(base.x, rest, collapse) + (left ? 1 : -1) * snap * (k >= 3 ? .56 : .35);
    part.rotation.z = Wi.lerp(base.z, k >= 3 ? left ? -.48 : .38 : d.sign * .15, collapse);
  }
  if (e.flying) {
    e.wings[0].rotation.z += (.70 - e.wings[0].rotation.z) * Math.min(1, dt * 6);
    e.wings[1].rotation.z += (-.58 - e.wings[1].rotation.z) * Math.min(1, dt * 6);
  }
  if (!d.drop || d.touchdown) {
    d.stain.position.x = p.x;
    d.stain.position.z = p.z;
    d.stain.visible = true;
  }
  d.stain.scale.set(.28 + .55 * t, 1, .22 + .38 * t);
}
function jv(i, hit) {
  let [e] = Ht.splice(i, 1);
  if (!e) return;
  skShovnikDeath(e,hit);
  skRetireNewActor(e);
  skRetireEquipmentActor(e);
  skClearArmorMove(e);
  if (e.special) {
    skDetachSpecial(e);
    if (e.id === "shield" && e.shieldHP > 0 && e.specialGear) e.body.attach(e.specialGear);
  }
  if (e.shadow) {
    e.mesh.remove(e.shadow);
    e.shadow.material.dispose();
  }
  e.walk && (e.walk.paused = true);
  if (e.gibbed || !e.visualReady || !(e.id === "armor" && e.isBoss) && Math.hypot(O.x - e.mesh.position.x, O.z - e.mesh.position.z) > 46) {
    tt.remove(e.mesh);
    e.mixer?.stopAllAction();
    skReleaseGruntRig(e);
    if (e === kn) kn = Ht.find(n => n.isBoss) ?? null;
    return;
  }
  if (!e.mesh.parent) tt.add(e.mesh);
  let t = skGroundSplat(e.id === "venom" && e.isBoss ? "acid" : "blood");
  t.position.set(e.mesh.position.x, (e.flying || e.vault ? skFloor(e.mesh.position.x, e.mesh.position.z, e.mesh.position.y, false) : e.mesh.position.y) + .028, e.mesh.position.z);
  t.scale.set(.27, 1, .2);
  tt.add(t);
  const direction = hit?.direction;
  e.death = skMakeDeath(e, t, direction);
  const front = direction && direction.x * Math.sin(e.mesh.rotation.y) + direction.z * Math.cos(e.mesh.rotation.y) < -.40;
  if (e.id === "venom" && e.isBoss) {
    e.matriDying = true;
    e.matriAction = null;
    e.spitAt = 0;
    e.moveSpeed = 0;
    if (e.gruntRig && !e.matriPhase2) e.matriFallAction = skGruntAction(e, "Sector_ForwardFall", false);
    t.visible = false;
    Bs.push({
      ...e,
      stain: t
    });
    if (Bs.length > 18) rf();
    if (e === kn) kn = Ht.find(n => n.isBoss) ?? null;
    return;
  }
  if (e.kind.equipmentRole === "mimic") {
    e.mimicDying = true;
    Bs.push({...e,stain:t});
    if (Bs.length>18) rf();
    return;
  }
  const heavy = e.id === "brute" || e.id === "armor" && e.isBoss;
  if (heavy) {
    e.heavyCorpse = true;
    t.visible = !e.death.drop;
    if (e.gruntRig) e.heavyFallAction = skGruntAction(e, e.id === "armor" ? "Sector_ForwardFall" : "Shot_and_Slow_Fall_Backward", false);
    Bs.push({
      ...e,
      stain: t
    });
    if (Bs.length > 18) rf();
    if (e === kn) kn = Ht.find(n => n.isBoss) ?? null;
    return;
  }
  const headFall = skStartNewDeath(e,hit) || e.gruntRig && !e.flying && hit?.part === "head" && skStartHitFall(e, hit, front);
  if (e.flying) e.airCorpse = skCreateAirFall(e, hit);else if (!headFall) e.ragdoll = skCreateRagdoll(e, hit);
  t.visible = !e.death.drop && !e.ragdoll && !headFall && !e.airCorpse;
  if (e.gruntRig && !e.flying && !e.ragdoll && !headFall) {
    const clips = e.gruntRig.model.clips;
    const name = front && clips.Shot_and_Blown_Back ? "Shot_and_Blown_Back" : clips.Knock_Down_1 ? "Knock_Down_1" : clips.Dead ? "Dead" : clips.Shot_and_Blown_Back ? "Shot_and_Blown_Back" : "Sector_Crawl";
    e.gruntDeathAction = skGruntAction(e, name, false);
  }
  Bs.push({
    ...e,
    stain: t
  });
  if (Bs.length > 18) rf();
  e === kn && (kn = Ht.find(n => n.isBoss) ?? null);
}
function rf() {
  let i = Bs.shift();
  tt.remove(i.mesh, i.stain);
  i.mixer?.stopAllAction();
  skReleaseGruntRig(i);
}
function Qv(i, e, t, n, s, r) {
  skLiquidSpray("blood", i, e, t, n, s ? (r ? 1.6 : 1.2) : .85, s ? 5 : 3);
}

var Or = [],
  Br = [],
  zr = [],
  kr = [],
  Vr = [],
  ts = [],
  Hr = [],
  ll = [],
  Xu = !1,
  Al = new gr(1, 1),
  eM = St(16746333),
  tM = St(16756799),
  iM = new Tt({
    color: 16768641,
    transparent: !0,
    opacity: .69,
    depthWrite: !1
  }),
  sM = new Tt({
    color: 16743464,
    transparent: !0,
    opacity: .27,
    depthWrite: !1
  }),
  rM = new Tt({
    color: 10390918,
    transparent: !0,
    opacity: .37,
    depthWrite: !1
  }),
  Qp = [St(16770208), St(16745774), St(16210469)],
  oM = new Tt({
    color: 16758634,
    side: qt,
    transparent: !0,
    opacity: .59,
    depthWrite: !1
  }),
  aM = new xr(.93, 1, 32).rotateX(-Math.PI / 2),
  qu = new L(),
  em = new L();
function cM() {
  skResetShovniks();
  skNovaReset();
  skResetBloodMarks();
  skResetSonicWaves();
  for (let i of [Or, Br, zr, kr, Vr, ts, Hr]) {
    for (let e of i) skRemoveEffectPiece(e);
    i.length = 0;
  }
}
function skRemoveEffectPiece(e) {
  tt.remove(e.mesh);
  if (e.ownedGeometry) e.mesh.geometry.dispose();
  if (e.ownedMaterial) e.mesh.material.dispose();
}
function ns(i, e) {
  if (i.length >= e) skRemoveEffectPiece(i.shift());
}
function pl(i) {
  if (ht !== "play" || i <= 0) return;
  let hit = Math.ceil(i * (skGameMode === "survival" ? 1 - skUpgradeDefs.resist.perLevel * skLvl("resist") : 1)),
    absorb = Math.min(O.armor, Math.ceil(hit * skPlayer.armorAbsorbFraction));
  O.armor -= absorb;
  O.hp = Math.max(0, O.hp - (hit - absorb));
  Jo = absorb === hit ? .35 : 1;
  if (absorb) ri(180, .10, .07, "triangle", 80);else ri(60, .2, .12, "triangle", 28);
  O.hp || MM();
}
function tm(i, e, t) {
  if (i.gruntRig) {
    skGruntSever(i, e, t);
    return;
  }
  let n = i.parts[e];
  if (!n?.parent) return;
  i.detached = true;
  ns(kr, 48), n.updateWorldMatrix(!0, !1);
  let s = n.clone(!0);
  n.matrixWorld.decompose(s.position, s.quaternion, s.scale), n.removeFromParent(), i.parts[e] = null, tt.add(s), kr.push({
    mesh: s,
    age: 0,
    vx: t.x * 2.7 + (Math.random() - .5) * 3.1,
    vz: t.z * 2.7 + (Math.random() - .5) * 3.1,
    vy: 1.75 + Math.random() * 1.8
  });
}
function skGib(e, dir) {
  if (e.gibbed) return;
  e.gibbed = true;
  if (!e.visualReady && Math.hypot(O.x - e.mesh.position.x, O.z - e.mesh.position.z) > 55) return;
  e.mesh.updateWorldMatrix(true, true);
  let p = e.mesh.position,
    H = e.standHeight || e.height;
  for (let key of Object.keys(e.parts)) {
    if (!e.parts[key]?.parent) continue;
    let a = Math.random() * Math.PI * 2,
      v = new L(Math.cos(a), .2, Math.sin(a)).addScaledVector(dir, .65).normalize();
    tm(e, key, v);
    let bit = kr.at(-1);
    if (bit) {
      bit.vx *= 1.5;
      bit.vz *= 1.5;
      bit.vy += 1.5;
    }
  }
  for (let k = 0; k < 5; k++) {
    ns(kr, 48);
    let a = k * 2.399 + Math.random() * .55,
      r = .10 + Math.random() * .30,
      scale = H / 1.75,
      mat = k % 2 ? e.kind.skin : e.kind.coat;
    let m = fe(tt, p.x + Math.cos(a) * r, p.y + H * (.40 + k * .10), p.z + Math.sin(a) * r, .18 * scale + Math.random() * .17, .19 * scale + Math.random() * .18, .14 * scale + Math.random() * .17, mat);
    m.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    kr.push({
      mesh: m,
      age: 0,
      vx: Math.cos(a) * (2.3 + Math.random() * 3) + dir.x * 1.7,
      vz: Math.sin(a) * (2.3 + Math.random() * 3) + dir.z * 1.7,
      vy: 2.2 + Math.random() * 3.5
    });
  }
  Qv(p.x, p.y + H * .57, p.z, dir, true, e.isBoss);
}
function skSever(e, part, dir) {
  if (e.kind.equipmentRole === "staven-shield" && (part?.startsWith("leg") || part==="armLeft")) skDropStavenShield(e);
  if (!part) return;
  if (part.startsWith("leg") && e.hp > 0 && !e.isBoss) {
    if (!e.crawl) {
      tm(e, "legLeft", dir);
      tm(e, "legRight", dir);
      e.crawl = true;
      e.crawlBorn = st;
      e.standHeight = e.height;
      e.speed = Math.min(e.speed, .90);
      e.height = .62;
      e.walk && (e.walk.paused = true);
      e.body.rotation.x = Math.PI * .47;
      e.body.position.y = .22;
      e.navAt = 0;
    }
    return;
  }
  tm(e, part, dir);
}
function skSurvivalEnrage(e) {
  if (skGameMode !== "survival" || !e.isBoss || e.enraged || e.hp > e.maxHp * e.kind.phase2HpFraction) return false;
  e.enraged = true;
  e.bossArmor = Math.min(.70, e.bossArmor + .25);
  if (e.id === "venom") skMatriTransition(e);
  e.ability = Math.min(e.ability, 1.2);
  let p = e.mesh.position;
  Pi(e.kind.name + " · ФАЗА 2 · БРОНЯ " + Math.round(e.bossArmor * 100) + "%" + (e.id === "armor" ? " · РЫВКИ" : e.id === "venom" ? " · КИСЛОТНАЯ МУТАЦИЯ" : " · СКОРОСТЬ ×3"));
  Gr(p.x, p.y + e.height * .55, p.z, 2.4, skEffectMat.drone, .65);
  ri(95, .48, .15, "sawtooth", 42);
  return true;
}
function skBossSpeed(e) {
  return skEquipmentSpeed(e) * skRallySpeed(e) * (e.enraged ? skGameMode === "survival" ? e.kind.phase2SpeedMultiplier : e.kind.campaignPhase2SpeedMultiplier : 1);
}
function oa(i, e, {
  part: t = null,
  force: n = 0,
  scatter: s = !1,
  bleed: r = !1,
  direction: o = Zt,
  x: a,
  y: c,
  z: l,
  explosive = false
} = {}) {
  if (!i.hp || e <= 0) return;
  if (i.kind.equipmentRole === "staven-head" && !explosive && (t==="head" || t==="head-guard")) e *= 1-i.kind.ability.headResistance;
  if (skGameMode === "survival" && i.isBoss) e *= 1 - i.bossArmor;
  let near = Math.hypot(O.x - i.mesh.position.x, O.z - i.mesh.position.z);
  if (!i.visualReady && (t || s && near < 55 || e >= i.hp && near < (i.id === "brute" ? 46 : 27))) skEnsureModel(i, near < 36);
  // One firing event cannot both sever the legs and instantly kill the new crawler.
  if (i.crawl && i.crawlBorn === st) return;
  if (i.special) skSpecialHit(i);
  i.lastHit = st;
  if (r || n || t) {
    i.hitEnd = st + .16;
    i.hitSide = Math.sign(o.x * Math.cos(i.mesh.rotation.y) - o.z * Math.sin(i.mesh.rotation.y)) || i.hitSide;
  }
  let h = i.mesh.position,
    oldHp = i.hp,
    nextHp = Math.max(0, oldHp - e),
    legHit = !s && !i.isBoss && !i.crawl && t?.startsWith("leg") && (i.parts.legLeft || i.parts.legRight),
    severed = false;
  if (legHit) {
    i.legTrauma = (i.legTrauma || 0) + e;
    let threshold = Math.max(45, Math.min(90, i.maxHp * .30));
    if (e >= 45 || i.legTrauma >= threshold || nextHp <= 0) {
      i.hp = Math.max(nextHp, Math.min(oldHp, Math.max(8, Math.ceil(i.maxHp * .22))));
      skSever(i, t, o);
      severed = i.crawl;
    }
  }
  if (!severed) {
    if (i.isBoss && !i.enraged && nextHp <= i.maxHp * i.kind.phase2HpFraction && (skGameMode === "survival" || i.id === "venom")) {
      i.hp = Math.max(1, Math.floor(i.maxHp * i.kind.phase2HpFraction));
      if (!skSurvivalEnrage(i)) {
        i.enraged = true;
        skMatriTransition(i);
      }
    } else i.hp = nextHp;
  }
  if (n) {
    const heavy = i.id === "brute" || ["armor", "venom"].includes(i.id) && i.isBoss;
    const u = n * (heavy ? i.hp > 0 && i.id === "brute" ? .18 : 0 : i.isBoss ? .3 : 1);
    if (u && !i.flying && !i.vault && !i.coverTop) of(h, o.x * u, o.z * u, i.isBoss ? .56 : .4, i.height + .05);
    i.flinch = Math.max(i.flinch, heavy ? .09 : .17);
  }
  if (r) Qv(a ?? h.x, c ?? h.y + i.height * .65, l ?? h.z, o, !i.hp, i.isBoss);
  vl(i, i.hp ? "hit" : "dead");
  const dead = i.hp <= 0,
    bomber = i.id === "bomber";
  if (dead && i.kind.deathStyle === "bloodBurst") {
    skSupportDeathBurst(i);
    jv(Ht.indexOf(i),{direction:o});
    Rl++;
    return;
  }
  if (i.flying && t?.startsWith("wing")) skWingPress(i, t, e, o);
  if (t && !severed && (!t.startsWith("leg") || i.isBoss || i.crawl) && i.id !== skBioId && !(i.id === "venom" && i.isBoss) && !(dead && bomber) && (dead || !i.isBoss && t !== "head" && e >= 45)) skSever(i, t, o);
  if (!dead) return;
  // Resolve the bomber's own blast for every killing source, including ordinary bullets and burn damage.
  if (bomber && (!i.visualReady || !i.gruntRig && zn.rigs.bomber && !i.detached)) {
    if (i.visualReady) skDropModel(i, true);
    i.forceAsset = true;
    skEnsureModel(i, false);
  }
  if (bomber && i.gruntRig) i.parts.body = skGruntBone(i.gruntRig.root, "Hips");
  if (i.kind.shovnikRole !== "bug" && (bomber || s && i.id !== "brute" && !((i.id === "armor" || i.id === "venom") && i.isBoss))) skGib(i, o);
  jv(Ht.indexOf(i), {
    direction: o,
    force: n,
    damage: e,
    x: a,
    y: c,
    z: l,
    part: t
  });
  Rl++;
  if (i.isBoss) Pi(i.kind.name + " · ПОВЕРЖЕН");
  if (bomber) ml(h.x, h.y + .72, h.z, i.kind.ability.blastRadius, i.kind.ability.blastDamage, true, null, "nova");
}
function Gr(i, e, t, n, s, r = .29) {
  ns(zr, 22);
  let o = new je(Al, s);
  o.position.set(i, e, t), o.scale.setScalar(.12), tt.add(o), zr.push({
    mesh: o,
    age: 0,
    life: r,
    radius: n
  });
} // Bomber-only VFX. All geometry is visual; damage and collision remain in ml().
