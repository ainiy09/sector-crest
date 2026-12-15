// Удары, волны, рывок и тяжёлое падение.
const skArmorAbility = skContent.enemies.armor.ability;
const skArmorRange = skArmorAbility.waveRange,
  skArmorDashRange = skArmorAbility.dashRange;
const skArmorWaveSpeed = skArmorAbility.waveSpeed,
  skArmorWaveGap = skArmorAbility.waveInterval,
  skArmorSectors = 64;
const skArmorBursts = [],
  skArmorPulses = [];
let skArmorWaveMaterial, skArmorDashMaterial;
function skClearArmorMove(e) {
  if (!e.armorMove) return;
  e.armorMove.marker?.removeFromParent();
  e.armorMove = null;
}
function skClearArmorWaves() {
  for (const w of skArmorPulses) {
    w.mesh.removeFromParent();
    w.mesh.geometry.dispose();
  }
  skArmorPulses.length = 0;
  skArmorBursts.length = 0;
}
function skFaceArmor(e, dx, dz, dt) {
  const yaw = Math.atan2(dx, dz),
    current = e.mesh.rotation.y;
  const delta = Math.atan2(Math.sin(yaw - current), Math.cos(yaw - current));
  e.mesh.rotation.y = current + delta * Math.min(1, dt * 11);
}
function skBeginArmorSlam(e, locked = false) {
  skClearArmorMove(e);
  e.armorMove = {
    kind: "slam",
    time: 0,
    locked,
    impact: false
  };
  e.ability = locked ? skArmorAbility.dashSlamCooldown : skArmorAbility.slamCooldown;
  e.moveSpeed = 0;
  vl(e, "attack");
  ri(100, .27, .12, "triangle", 49);
}
function skBeginArmorDash(e, dx, dz, d) {
  const p = e.mesh.position,
    ux = dx / d,
    uz = dz / d;
  const length = Math.min(skArmorDashRange, d - .50);
  e.mesh.rotation.y = Math.atan2(ux, uz);
  skArmorDashMaterial ??= new Tt({
    color: 0xff9a55,
    transparent: true,
    opacity: .43,
    depthWrite: false,
    toneMapped: false
  });
  const marker = fe(tt, p.x + ux * length * .50, p.y + .036, p.z + uz * length * .50, .23, .023, length, skArmorDashMaterial);
  marker.rotation.y = e.mesh.rotation.y;
  e.armorMove = {
    kind: "chargeWindup",
    time: 0,
    ux,
    uz,
    yaw: e.mesh.rotation.y,
    left: length,
    marker,
    hit: false
  };
  e.moveSpeed = 0;
  ri(120, .34, .15, "triangle", 62);
}
function skArmorBurst(e) {
  const p = e.mesh.position,
    yaw = e.mesh.rotation.y,
    s = Math.sin(yaw),
    c = Math.cos(yaw);
  const x = p.x + s * 1.07 - c * .39,
    z = p.z + c * 1.07 + s * .39;
  const usable = Bn(p.x, p.y + .27, p.z, x, p.y + .27, z);
  const bursts = {
    x: usable ? x : p.x,
    y: p.y,
    z: usable ? z : p.z,
    at: st,
    left: skArmorAbility.waveCount,
    damage: Math.round((e.enraged ? skArmorAbility.phase2WaveDamage : skArmorAbility.waveDamage) * skDifficulty.damage),
    sectors: null
  };
  skArmorBursts.push(bursts);
  Gr(bursts.x, p.y + .12, bursts.z, 1.35, skSpecialPaint.gold, .23);
  ri(62, .29, .19, "triangle", 29);
}
function skArmorSpawnWave(origin) {
  skArmorWaveMaterial ??= new Tt({
    color: 0xffb05e,
    transparent: true,
    opacity: .77,
    side: qt,
    depthWrite: false,
    toneMapped: false
  });
  if (!origin.sectors) origin.sectors = Array.from({
    length: skArmorSectors + 1
  }, (_, k) => {
    const a = k / skArmorSectors * 2 * Math.PI,
      x = Math.sin(a),
      z = Math.cos(a);
    return {
      x,
      z,
      range: ku(origin.x, origin.y + .22, origin.z, x, 0, z, skArmorRange)
    };
  });
  const g = new kt(),
    verts = new Float32Array((skArmorSectors + 1) * 6),
    indices = [];
  for (let k = 0; k < skArmorSectors; k++) {
    const a = k * 2;
    indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  g.setAttribute("position", new gt(verts, 3));
  g.setIndex(indices);
  const mesh = new je(g, skArmorWaveMaterial);
  mesh.frustumCulled = false;
  tt.add(mesh);
  const wave = {
    mesh,
    origin,
    radius: .24,
    tested: false
  };
  skArmorPulses.push(wave);
  skArmorDrawWave(wave);
  ri(83, .12, .08, "triangle", 43);
}
function skArmorDrawWave(w) {
  const o = w.origin,
    r = w.radius,
    points = w.mesh.geometry.attributes.position;
  for (let k = 0; k <= skArmorSectors; k++) {
    const d = o.sectors[k],
      outer = Math.min(r, d.range),
      inner = r > d.range + .43 ? outer : Math.min(d.range, Math.max(0, r - .43));
    points.setXYZ(k * 2, o.x + d.x * inner, o.y + .045, o.z + d.z * inner);
    points.setXYZ(k * 2 + 1, o.x + d.x * outer, o.y + .074, o.z + d.z * outer);
  }
  points.needsUpdate = true;
}
function skArmorTickWaves(dt) {
  for (let k = skArmorBursts.length - 1; k >= 0; k--) {
    const burst = skArmorBursts[k];
    while (burst.left && st >= burst.at) {
      skArmorSpawnWave(burst);
      burst.left--;
      burst.at += skArmorWaveGap;
    }
    if (!burst.left) skArmorBursts.splice(k, 1);
  }
  for (let k = skArmorPulses.length - 1; k >= 0; k--) {
    const w = skArmorPulses[k],
      o = w.origin,
      old = w.radius;
    w.radius = Math.min(skArmorRange, w.radius + dt * skArmorWaveSpeed);
    const d = Math.hypot(O.x - o.x, O.z - o.z);
    if (!w.tested && d >= old - .56 && d <= w.radius + .27 && d <= skArmorRange) {
      w.tested = true;
      if (!O.climb && Math.abs(O.y - o.y) < .55 && Bn(o.x, o.y + .25, o.z, O.x, o.y + .25, O.z)) pl(o.damage);
    }
    if (w.radius >= skArmorRange) {
      w.mesh.removeFromParent();
      w.mesh.geometry.dispose();
      skArmorPulses.splice(k, 1);
    } else skArmorDrawWave(w);
  }
}
function skArmorThink(e, dt, d) {
  if (e.id !== "armor" || !e.isBoss) return false;
  const p = e.mesh.position,
    dx = O.x - p.x,
    dz = O.z - p.z,
    move = e.armorMove;
  if (move) {
    move.time += dt;
    if (move.kind === "slam") {
      if (!move.locked && move.time < .38) skFaceArmor(e, dx, dz, dt);
      if (!move.impact && move.time >= .66) {
        move.impact = true;
        skArmorBurst(e);
      }
      if (move.time >= 1.27) skClearArmorMove(e);
    } else if (move.kind === "melee") {
      if (move.time < .20) skFaceArmor(e, dx, dz, dt);
      if (!move.impact && move.time >= .39) {
        move.impact = true;
        const facing = dx * Math.sin(e.mesh.rotation.y) + dz * Math.cos(e.mesh.rotation.y);
        if (d <= 2.6 && facing >= d * .36 && Math.abs(O.y - p.y) < .88 && Bn(p.x, p.y + 1.23, p.z, O.x, O.y + 1.02, O.z)) pl(Math.round((e.enraged ? skArmorAbility.phase2MeleeDamage : e.kind.meleeDamage) * skDifficulty.damage));
      }
      if (move.time >= .85) skClearArmorMove(e);
    } else if (move.kind === "chargeWindup") {
      if (move.time >= skArmorAbility.dashWindup) {
        move.marker?.removeFromParent();
        move.marker = null;
        move.kind = "charging";
        move.time = 0;
        ri(78, .22, .115, "sawtooth", 47);
      }
    } else if (move.kind === "charging") {
      e.mesh.rotation.y = move.yaw;
      let travel = Math.min(move.left, skArmorAbility.dashSpeed * dt),
        done = false;
      while (travel > .001) {
        const step = Math.min(.17, travel),
          x = p.x + move.ux * step,
          z = p.z + move.uz * step;
        const y = zu(x, z, p.y, .62, e.height + .04);
        if (y === null) {
          done = true;
          break;
        }
        p.set(x, y, z);
        travel -= step;
        move.left -= step;
        if (!move.hit && Math.hypot(O.x - p.x, O.z - p.z) < 1.02 && Math.abs(O.y - p.y) < .80) {
          move.hit = true;
          pl(Math.round(skArmorAbility.dashDamage * skDifficulty.damage));
          done = true;
          break;
        }
      }
      if (done || move.left <= .001 || move.time > 1.55) {
        skBeginArmorSlam(e, true);
        return true;
      }
      e.moveSpeed = skArmorAbility.dashSpeed;
      return true;
    }
    e.moveSpeed = 0;
    return true;
  }
  if (p.climb || e.vault || Math.abs(O.y - p.y) > .80) return false;
  if (d <= 2.35 && Bn(p.x, p.y + 1.23, p.z, O.x, O.y + 1.02, O.z)) {
    e.moveSpeed = 0;
    if (e.bite <= 0) {
      e.bite = e.enraged ? 1.12 : 1.28;
      e.armorMove = {
        kind: "melee",
        time: 0,
        impact: false
      };
      vl(e, "attack");
    }
    return true;
  }
  if (e.ability <= 0) {
    const limit = e.enraged ? skArmorDashRange : skArmorRange / 2;
    if (d <= limit && Bn(p.x, p.y + 1.16, p.z, O.x, O.y + 1.02, O.z)) {
      if (e.enraged) skBeginArmorDash(e, dx, dz, d);else skBeginArmorSlam(e);
      return true;
    }
  }
  return false;
}
function skHeavyCorpse(e, dt) {
  const d = e.death,
    p = e.mesh.position,
    isArmor = e.id === "armor";
  const seconds = isArmor ? 2.16 : 2.55,
    t = Math.min(1, d.age / seconds);
  if (d.drop && !d.touchdown) {
    d.vy -= 11.1 * dt;
    p.y = Math.max(d.floor + .023, p.y + dt * d.vy);
    d.touchdown = p.y <= d.floor + .024;
  }
  if (e.heavyFallAction) {
    const action = e.heavyFallAction;
    action.paused = true;
    action.time = (action.getClip().duration - .00001) * t;
    e.mixer.update(dt);
  } else {
    const f = t * t * (3 - 2 * t);
    e.body.rotation.x = Wi.lerp(d.startX, isArmor ? 1.43 : -1.43, f);
    e.body.position.y = Wi.lerp(d.offsetY, isArmor ? .20 : .13, f);
  }
  d.stain.visible = !d.drop || d.touchdown;
  d.stain.scale.set(.32 + .45 * t, 1, .28 + .36 * t);
}
