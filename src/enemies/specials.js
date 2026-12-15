// Барабанщик, Ставень, Крюкарь, Шовник и Мимик.
const skSpecialSpecs = skContent.specialEnemies;
for (const [id, spec] of Object.entries(skSpecialSpecs)) {
  El[id] = spec;
  skShapes[id] = {
    ...skShapes[spec.shape],
    coat: spec.clothes
  };
  mm[id] = mm[spec.shape] || mm.grunt;
  Up[id] = {
    pitch: spec.pitch,
    rasp: id === "hook" ? 835 : 1060,
    duration: .32,
    wave: "triangle"
  };
}
const skSpecialPaint = {
  steel: ut(0x667176, .64, .34),
  dark: ut(0x292a21, .9),
  amber: St(0xffbf55),
  gold: St(0xffe491),
  green: St(0x75edab),
  blue: St(0x69c7ee),
  drum: ut(0xa65242, .72),
  crate: ut(0x6a6950, .90)
};
const skSpecialGear = new Map();
function skBuildSpecialGear(id) {
  const g = new $e(),
    {
      steel,
      dark,
      amber,
      green,
      blue,
      drum,
      crate
    } = skSpecialPaint;
  if (id === "shield") {
    fe(g, 0, 0, 0, 1.31, 1.36, .108, steel);
    for (const sign of [-1, 1]) {
      fe(g, sign * .59, 0, .065, .09, 1.28, .054, dark);
      for (const y of [-.53, .53]) hn(g, sign * .52, y, .08, .033, .062, blue, "z", 8);
    }
    for (const y of [-.54, .20, .53]) fe(g, 0, y, .07, 1.02, .054, .04, dark);
    fe(g, 0, .33, .083, .46, .070, .032, blue);
  } else if (id === "drummer") {
    hn(g, 0, 1.04, .36, .34, .44, drum, "z");
    hn(g, 0, 1.04, .60, .345, .061, steel, "z");
    hn(g, 0, 1.04, .636, .29, .020, amber, "z");
    for (const side of [-1, 1]) skBone(g, [side * .19, 1.34, .04], [side * .22, .91, .37], .034, .029, dark);
  } else if (id === "hook") {
    hn(g, -.30, 1.02, .22, .115, .39, steel, "z", 10);
    skBone(g, [-.30, 1.02, .31], [-.30, 1.11, .61], .035, .030, steel);
    skBone(g, [-.30, 1.11, .61], [-.17, 1.12, .66], .030, .018, steel);
    skBone(g, [-.17, 1.12, .66], [-.14, 1.07, .59], .018, .005, steel);
    hn(g, -.20, 1.20, .23, .055, .16, amber, "z", 10);
  } else if (id === "healer") {
    for (const side of [-1, 1]) {
      hn(g, side * .18, 1.13, -.25, .12, .58, steel, "y", 12);
      hn(g, side * .18, 1.13, -.26, .126, .31, green, "y", 12);
      skBone(g, [side * .18, 1.38, -.24], [side * .25, 1.18, .27], .028, .018, dark);
    }
    fe(g, 0, 1.04, .22, .10, .27, .11, green);
    fe(g, 0, 1.08, .23, .24, .08, .12, green);
  } else {
    fe(g, 0, .23, 0, .93, .46, .61, crate);
    for (const side of [-1, 1]) fe(g, side * .35, .25, .318, .08, .41, .035, steel);
    fe(g, 0, .29, .326, .35, .10, .023, dark);
    for (const x of [-.083, 0, .083]) fe(g, x, .29, .342, .034, .054, .016, amber);
    const lid = new $e();
    lid.name = "mimic-lid";
    lid.position.set(0, .462, -.29);
    g.add(lid);
    fe(lid, 0, .021, .285, .96, .092, .64, crate);
    fe(lid, 0, .024, .615, .15, .058, .031, steel);
    for (const x of [-.20, .20]) fe(g, x, .435, .307, .04, .034, .017, amber);
  }
  skMergeRigid(g);
  return g;
}
function skSpecialModel(e) {
  if (e.kind.shovnikRole) return;
  if (e.kind.equipmentRole) {
    skInitEquipmentVisual(e);
    return;
  }
  if (!skSpecialGear.has(e.id)) skSpecialGear.set(e.id, skBuildSpecialGear(e.id));
  const gear = skSpecialGear.get(e.id).clone(true);
  if (e.id === "shield") {
    gear.position.set(0, e.height * .48, .45);
    gear.scale.set(e.widthScale, e.height / 1.94, 1);
    e.mesh.add(gear);
    gear.visible = e.shieldHP > 0;
  } else if (e.id === "mimic") {
    e.mesh.add(gear);
    e.decoyLid = gear.getObjectByName("mimic-lid");
    gear.visible = e.disguised;
    e.body.visible = !e.disguised;
  } else e.body.add(gear);
  e.specialGear = gear;
}
function skRevealMimic(e) {
  if (!e.disguised) return;
  e.disguised = false;
  e.specialAction = null;
  if (e.specialGear) e.specialGear.visible = false;
  e.body.visible = true;
}
function skDetachSpecial(e) {
  if (e.specialAction?.line) tt.remove(e.specialAction.line);
  e.specialAction = null;
  if (skHookPull?.source === e) skBreakHook();
  if (e.id === "mimic" && e.disguised) skRevealMimic(e);
}
const skLineForward = new L(0, 0, 1),
  skLineVector = new L();
function skLinkMesh(paint, width) {
  const m = fe(tt, 0, 0, 0, width, width, 1, paint);
  m.frustumCulled = false;
  return m;
}
function skSetLink(m, ax, ay, az, bx, by, bz) {
  skLineVector.set(bx - ax, by - ay, bz - az);
  const len = skLineVector.length();
  m.position.set((ax + bx) * .5, (ay + by) * .5, (az + bz) * .5);
  m.scale.z = Math.max(.02, len);
  if (len > 1e-4) m.quaternion.setFromUnitVectors(skLineForward, skLineVector.multiplyScalar(1 / len));
}
function skSpecialSameFloor(e, limit = .80) {
  return Math.abs(e.mesh.position.y - O.y) < limit && !O.climb;
}
let skHookPull = null,
  skStumble = 0;
const skShockWaves = [];
let skShockGeo, skShockMat;
function skBreakHook() {
  if (!skHookPull) return;
  tt.remove(skHookPull.line);
  skHookPull = null;
}
function skResetSpecial() {
  skResetShovniks();
  skResetMatriFields();
  skClearArmorWaves();
  skBreakHook();
  skStumble = 0;
  for (const wave of skShockWaves) tt.remove(wave.mesh);
  skShockWaves.length = 0;
}
function skSpecialHit(e) {
  if (e.kind.equipmentRole) skEquipmentHit(e);
  else if (e.disguised) skRevealMimic(e);
  if (e.id === "healer" && e.specialAction) {
    skDetachSpecial(e);
    e.ability = Math.max(e.ability, 2.4);
  }
  if (skHookPull?.source === e) skBreakHook();
}
function skStartHook(e) {
  const p = e.mesh.position,
    line = skLinkMesh(skSpecialPaint.amber, .030);
  const a = {
    x: O.x,
    y: O.y + 1.02,
    z: O.z,
    line,
    at: st + e.kind.ability.attackWindup
  };
  skSetLink(line, p.x, p.y + 1.15, p.z, a.x, a.y, a.z);
  e.specialAction = a;
  e.ability = e.kind.ability.attackCooldown;
  e.moveSpeed = 0;
  ri(179, .16, .09, "triangle", 390);
}
function skTickHook(e) {
  const a = e.specialAction,
    p = e.mesh.position;
  if (st < a.at) {
    skSetLink(a.line, p.x, p.y + 1.15, p.z, a.x, a.y, a.z);
    return true;
  }
  skDetachSpecial(e);
  const close = Math.hypot(O.x - a.x, O.z - a.z) < .73 && Math.abs(O.y + 1.02 - a.y) < .63;
  skStartEnemyAction(e, .48, "melee");
  if (skHookPull || !close || !skSpecialSameFloor(e, 1.15) || !Bn(p.x, p.y + 1.13, p.z, O.x, O.y + 1.03, O.z)) return true;
  const line = skLinkMesh(skSpecialPaint.gold, .059);
  skSetLink(line, p.x, p.y + 1.13, p.z, O.x, O.y + 1.03, O.z);
  skHookPull = {
    source: e,
    line,
    until: st + e.kind.ability.pullDuration
  };
  pl(Math.round(e.kind.ability.hookDamage * skDifficulty.damage));
  return true;
}
function skHookShot(limit) {
  const pull = skHookPull;
  if (!pull || !pull.source.hp) return Infinity;
  const p = pull.source.mesh.position,
    ax = p.x,
    ay = p.y + 1.13,
    az = p.z;
  const u = new L(O.x - ax, O.y + 1.03 - ay, O.z - az),
    w = new L(nn.x - ax, nn.y - ay, nn.z - az);
  const len = u.lengthSq(),
    du = Zt.dot(u),
    wu = w.dot(u),
    dw = Zt.dot(w);
  if (len < .1) return Infinity;
  const denom = len - du * du;
  const rope = Wi.clamp(denom > 1e-6 ? (wu - du * dw) / denom : wu / len, .06, .80);
  const d = Wi.clamp(du * rope - dw, .24, limit);
  w.addScaledVector(Zt, d).addScaledVector(u, -rope);
  return w.lengthSq() < .10 ** 2 ? d : Infinity;
}
function skHookMotion(dt) {
  if (!skHookPull) return null;
  const e = skHookPull.source,
    p = e.mesh.position,
    dx = p.x - O.x,
    dz = p.z - O.z,
    len = Math.hypot(dx, dz);
  if (!e.hp || st >= skHookPull.until || O.climb || len < 1.38 || !Bn(p.x, p.y + 1.13, p.z, O.x, O.y + 1.03, O.z)) {
    skBreakHook();
    return null;
  }
  skSetLink(skHookPull.line, p.x, p.y + 1.13, p.z, O.x, O.y + 1.03, O.z);
  const shift = Math.min(len - 1.26, e.kind.ability.pullSpeed * dt);
  return {
    x: dx / len * shift,
    z: dz / len * shift
  };
}
function skFindHealTarget(e) {
  const p = e.mesh.position;
  let best = null,
    score = 0;
  for (const q of Ht) {
    if (q === e || !q.hp || q.isBoss || q.formerBoss || q.disguised || q.fuse != null) continue;
    const n = q.mesh.position,
      missing = q.maxHp - q.hp;
    const d = Math.hypot(n.x - p.x, n.y - p.y, n.z - p.z),
      value = missing - d * 2;
    if (missing < 14 || value <= score || d > e.kind.ability.healRange || Math.abs(n.y - p.y) > 1.3 || !Bn(p.x, p.y + 1.16, p.z, n.x, n.y + q.height * .56, n.z)) continue;
    best = q;
    score = value;
  }
  return best;
}
function skTickHeal(e) {
  const a = e.specialAction,
    p = e.mesh.position,
    q = a.target,
    n = q.mesh.position;
  if (!q.hp || q.hp >= q.maxHp || st >= a.until || Math.hypot(n.x - p.x, n.y - p.y, n.z - p.z) > 9 || !Bn(p.x, p.y + 1.16, p.z, n.x, n.y + q.height * .56, n.z)) {
    skDetachSpecial(e);
    return true;
  }
  skSetLink(a.line, p.x, p.y + 1.16, p.z, n.x, n.y + q.height * .56, n.z);
  if (st >= a.next) {
    q.hp = Math.min(q.maxHp, q.hp + a.amount);
    a.next += e.kind.ability.healInterval;
    ri(456, .1, .036, "sine", 570);
  }
  return true;
}
function skStartHeal(e, target) {
  e.ability = e.kind.ability.attackCooldown;
  e.moveSpeed = 0;
  e.specialAction = {
    target,
    line: skLinkMesh(skSpecialPaint.green, .049),
    next: st + e.kind.ability.healInterval,
    until: st + e.kind.ability.healDuration,
    amount: Math.min(e.kind.ability.maxHeal, Math.max(e.kind.ability.minHeal, Math.round(target.maxHp * e.kind.ability.healFraction)))
  };
  ri(410, .17, .050, "sine", 645);
  skTickHeal(e);
}
function skStartDrum(e) {
  e.ability = e.kind.ability.attackCooldown;
  e.moveSpeed = 0;
  e.specialAction = {
    at: st + e.kind.ability.windup,
    tap: st + .35
  };
  skStartEnemyAction(e, e.kind.ability.windup, "slam");
  ri(79, .18, .16, "triangle", 38);
}
function skTickDrum(e) {
  const a = e.specialAction,
    p = e.mesh.position;
  if (!a.tapped && st >= a.tap) {
    a.tapped = true;
    ri(99, .19, .16, "triangle", 42);
  }
  if (st < a.at) return true;
  skDetachSpecial(e);
  skStartEnemyAction(e, .38, "slam");
  skShockGeo ??= new xr(.89, 1, 44).rotateX(-Math.PI / 2);
  skShockMat ??= new Tt({
    color: 0xffa64c,
    transparent: true,
    opacity: .68,
    side: qt,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2
  });
  const mesh = new je(skShockGeo, skShockMat);
  mesh.position.set(p.x, p.y + .13, p.z);
  mesh.scale.setScalar(.3);
  tt.add(mesh);
  skShockWaves.push({
    mesh,
    x: p.x,
    y: p.y,
    z: p.z,
    radius: .3,
    tested: false
  });
  ri(64, .24, .16, "triangle", 31);
  return true;
}
function skTickShock(dt) {
  skStumble = Math.max(0, skStumble - dt);
  for (let i = skShockWaves.length - 1; i >= 0; i--) {
    const w = skShockWaves[i],
      old = w.radius;
    w.radius += dt * skContent.enemies.drummer.ability.waveSpeed;
    w.mesh.scale.setScalar(w.radius);
    if (w.radius > skContent.enemies.drummer.ability.waveRadius) {
      tt.remove(w.mesh);
      skShockWaves.splice(i, 1);
      continue;
    }
    const d = Math.hypot(O.x - w.x, O.z - w.z);
    if (!w.tested && d >= old - .49 && d <= w.radius + .26) {
      w.tested = true;
      if (!O.climb && Math.abs(O.y - w.y) < .46 && Bn(w.x, w.y + .26, w.z, O.x, w.y + .26, O.z)) {
        skStumble = skContent.enemies.drummer.ability.stumbleSeconds;
        pl(Math.round(skContent.enemies.drummer.ability.waveDamage * skDifficulty.damage));
        ri(69, .19, .075, "triangle", 31);
      }
    }
  }
}
function skShieldHit(e, limit) {
  if (e.kind.equipmentRole) return skEquipmentGuardHit(e,limit);
  if (!(e.shieldHP > 0)) return Infinity;
  const p = e.mesh.position,
    yaw = e.mesh.rotation.y,
    s = Math.sin(yaw),
    c = Math.cos(yaw);
  const dot = Zt.x * s + Zt.z * c;
  if (dot >= -.16) return Infinity;
  const distance = ((p.x - nn.x) * s + (p.z - nn.z) * c + .50) / dot;
  if (distance <= .02 || distance >= limit) return Infinity;
  const side = (nn.x + Zt.x * distance - p.x) * c - (nn.z + Zt.z * distance - p.z) * s;
  const y = (nn.y + Zt.y * distance - p.y) / e.height;
  return Math.abs(side) <= .655 * e.widthScale && y >= .13 && y <= .83 ? distance : Infinity;
}
function skDamageShield(e, damage, x, y, z) {
  if (e.kind.equipmentRole === "staven-shield") {
    skEquipmentHit(e);
    e.shieldHP = Math.max(0,e.shieldHP-damage);
    if (!e.shieldHP) skDropStavenShield(e,true);
    Gr(x,y,z,.22,skSpecialPaint.gold,.13);
    return;
  }
  e.shieldHP = Math.max(0, e.shieldHP - damage);
  if (!e.shieldHP) {
    e.specialGear.visible = false;
    e.flinch = Math.max(e.flinch, .25);
    Gr(x, y, z, .54, skSpecialPaint.blue, .20);
    ri(252, .17, .09, "triangle", 84);
  } else {
    Gr(x, y, z, .15, skSpecialPaint.gold, .115);
    if (st >= (e.shieldSoundAt || 0)) {
      e.shieldSoundAt = st + .11;
      ri(715, .06, .043, "triangle", 388);
    }
  }
}
function skTryMimic(e, dist) {
  if (!e.disguised) return false;
  const p = e.mesh.position;
  if (e.decoyLid) e.decoyLid.rotation.x = e.specialAction ? -.26 + .11 * Math.sin(st * 21) : -.037 - .066 * Math.max(0, Math.sin(st * 4.2 + e.phase));
  if (e.specialAction) {
    if (st < e.specialAction.at) return true;
    skRevealMimic(e);
    e.haste = e.kind.ability.dashDuration;
    skStartEnemyAction(e, .43, "melee");
    const dx = O.x - p.x,
      dz = O.z - p.z,
      d = Math.hypot(dx, dz);
    if (d > .88 && d < 4 && skSpecialSameFloor(e, .72)) {
      const a = Math.min(2.35, d - .61) / d,
        x = p.x + dx * a,
        z = p.z + dz * a;
      skVaultArc(e, x, skFloor(x, z, p.y, false), z);
    }
    return true;
  }
  if (dist < e.kind.ability.ambushRange && skSpecialSameFloor(e, .91) && Bn(p.x, p.y + .51, p.z, O.x, O.y + .88, O.z)) {
    e.specialAction = {
      at: st + e.kind.ability.ambushWindup
    };
    e.mesh.rotation.y = Math.atan2(O.x - p.x, O.z - p.z);
    ri(131, .26, .12, "sawtooth", 73);
  }
  return true;
}
function skSpecialThink(e, dist) {
  if (e.kind.shovnikRole) return false;
  if (!e.special || e.kind.equipmentRole) return false;
  if (e.id === "mimic") return skTryMimic(e, dist);
  const a = e.specialAction,
    p = e.mesh.position;
  if (a) {
    if (e.id === "hook") return skTickHook(e);
    if (e.id === "healer") return skTickHeal(e);
    if (e.id === "drummer") return skTickDrum(e);
  }
  if (e.ability > 0 || e.freeze > 0 || e.flinch || p.climb || e.vault) return false;
  if (e.id === "hook" && dist > 3.1 && dist < e.kind.ability.attackRange && skSpecialSameFloor(e, 1.05) && !skHookPull && Bn(p.x, p.y + 1.13, p.z, O.x, O.y + 1.02, O.z)) {
    skStartHook(e);
    return true;
  }
  if (e.id === "drummer" && dist > 2.7 && dist < e.kind.ability.attackRange && skSpecialSameFloor(e) && !skShockWaves.length && Bn(p.x, p.y + .48, p.z, O.x, O.y + .48, O.z)) {
    skStartDrum(e);
    return true;
  }
  if (e.id === "healer" && dist < e.kind.ability.attackRange) {
    const q = skFindHealTarget(e);
    if (q) {
      skStartHeal(e, q);
      return true;
    }
    e.ability = .62;
  }
  return false;
}
const skSpecialRoster = skContent.specialRoster;
const skSpecialWaveQuota = [1, 2, 4, 6, 9, 12];
const skSpecialLiveCap = [1, 2, 2, 3, 3, 3];
function skWaveSpecial(w, slot) {
  if (w.specialWave !== w.index) {
    w.specialWave = w.index;
    w.specialCount = 0;
    w.specialCursor = 0;
    w.specialNext = w.index === 0 ? 12 : Math.max(10, Math.floor(w.total / (skSpecialWaveQuota[w.index] + 1) * .55));
  }
  if (slot < w.specialNext || w.specialCount >= skSpecialWaveQuota[w.index]) return null;
  const roster = skSpecialRoster[w.index],
    active = new Set();
  for (const e of Ht) if (e.special && !e.kind.equipmentRole && !e.kind.shovnikRole && e.hp) active.add(e.id);
  if (active.size >= skSpecialLiveCap[w.index]) {
    w.specialNext = slot + 5;
    return null;
  }
  const start = w.specialCursor || 0;
  let id = null;
  for (let shift = 0; shift < roster.length; shift++) {
    const i = (start + shift) % roster.length;
    if (!active.has(roster[i])) {
      id = roster[i];
      w.specialCursor = i + 1;
      break;
    }
  }
  if (!id) {
    w.specialNext = slot + 5;
    return null;
  }
  w.specialCount++;
  w.specialNext = slot + Math.max(17, Math.floor(w.total / (skSpecialWaveQuota[w.index] + 1)));
  return id;
}
function skMimicSpawn() {
  let best = null,
    score = Infinity;
  for (const p of Vs) {
    if (p.y !== 0) continue;
    const d = Math.hypot(p.x - O.x, p.z - O.z);
    if (d < 15 || d > 38) continue;
    for (const [dx, dz] of [[3.5, 0], [-3.5, 0], [0, 3.5], [0, -3.5]]) {
      const x = p.x + dx,
        z = p.z + dz,
        r = Math.hypot(x - O.x, z - O.z),
        cost = Math.abs(r - 23);
      if (cost >= score || r < 16 || !Fs(x, z, .58) || Math.abs(Bu(x, z)) > .1 || skNearCover(x, z).some(b => skOnBox(x, z, b, .59))) continue;
      if (Vs.some(q => q.y === 0 && Math.hypot(q.x - x, q.z - z) < 2.0)) continue;
      if (Ht.some(e => Math.hypot(e.mesh.position.x - x, e.mesh.position.z - z) < 2)) continue;
      best = {
        x,
        z
      };
      score = cost;
    }
  }
  return best;
}
