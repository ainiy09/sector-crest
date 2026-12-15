// Движение, прыжки, ближние атаки и тактика мобов.
function skVaultClear(x, y, z, r, h) {
  if (!Fs(x, z, r)) return false;
  for (const box of skNearCover(x, z)) {
    if (skOnBox(x, z, box, r) && y < box.top - .04 && y + h > box.base + .03) return false;
  }
  const foot = y + .075,
    head = y + h - .08;
  for (const [xx, zz] of [[x, z], [x + r, z], [x - r, z], [x, z + r], [x, z - r]]) {
    const deck = wi(xx, zz) && !ol(xx, zz) ? Ke : 0,
      ramp = skRampAt(xx, zz)?.y || 0,
      bridge = Bu(xx, zz);
    if (deck && foot < deck && head > deck - Pr || ramp > .05 && foot < ramp && head > ramp - .25 || bridge && foot < bridge && head > bridge - Yi) return false;
  }
  return true;
}
// Use the same footprint during navigation, takeoff, flight and landing.
function skEnemyRadius(e) {
  return e.crawl ? .29 : e.id === "titan" ? .66 : e.isBoss || e.formerBoss ? .56 : .34;
}
function skVaultPosition(j, t) {
  const a = Wi.clamp((t - (j.travelStart || 0)) / (j.travelDuration || j.duration), 0, 1);
  return {x: j.x + j.dx * a, y: j.y + j.velocity * t - skPlayer.gravity * .5 * t * t, z: j.z + j.dz * a};
}
function skVaultArc(e, x, y, z, box = null) {
  const p = e.mesh.position, dx = x - p.x, dz = z - p.z, dy = y - p.y;
  const d = Math.hypot(dx, dz), gravity = skPlayer.gravity;
  const r = skEnemyRadius(e), h = e.crawl ? Math.min(e.height, .65) : e.height;
  const maxHeight = e.kind.jumpHeight + .12;
  if (e.flying || !(e.kind.jumpHeight > 0) || dy > e.kind.jumpHeight + .001 || d > 3.9 || d < .14) return false;
  // Try a low hop first, then higher arcs. Delay forward travel on ascent so the
  // feet clear the crate face. Downward hops leave the support before falling.
  const minimum = Math.max(.24, dy + .10);
  for (const apex of [...new Set([minimum, Math.max(minimum, .72), Math.max(minimum, 1.24), maxHeight])]) {
    if (apex > maxHeight) continue;
    const velocity = Math.sqrt(2 * gravity * apex);
    const duration = (velocity + Math.sqrt(velocity * velocity - 2 * gravity * dy)) / gravity;
    const clearTime = dy > .15 ? (velocity - Math.sqrt(Math.max(0, velocity * velocity - 2 * gravity * (dy + .04)))) / gravity : 0;
    for (const delay of [...new Set([0, clearTime * .65, clearTime])]) {
      const travelDuration = duration - delay;
      if (travelDuration <= .08 || d / travelDuration > 9) continue;
      const jump = {x:p.x, y:p.y, z:p.z, dx, dz, velocity, duration, time:0, box,
        travelStart:delay, travelDuration, landingY:y,
        climbType:dy < -.32 ? "Jumping_Down" : "Regular_Jump"};
      let clear = true;
      const steps = Math.max(32, Math.ceil(duration * 90), Math.ceil(d / .045));
      for (let k = 1; k <= steps; k++) {
        const q = skVaultPosition(jump, duration * k / steps);
        if (!skVaultClear(q.x, q.y, q.z, r, h)) { clear = false; break; }
      }
      if (!clear) continue;
      e.vault = jump;
      e.moveSpeed = 0;
      e.mesh.rotation.y = Math.atan2(dx, dz);
      e.vaultAt = st + duration + .25;
      return true;
    }
  }
  return false;
}
function skVaultTick(e, dt) {
  const p = e.mesh.position, j = e.vault;
  j.time = Math.min(j.duration, j.time + dt * (e.freeze > 0 ? .55 : 1));
  const q = skVaultPosition(j, j.time);
  p.set(q.x, q.y, q.z);
  e.moveSpeed = 0;
  if (j.time === j.duration) {
    p.y = j.landingY;
    e.coverTop = j.box;
    e.vault = null;
    e.nav = null;
    e.navAt = 0;
    e.vaultAt = st + .25;
  }
}
function skTryEnemyVault(e, target, dist, dt) {
  if (e.vault) { skVaultTick(e, dt); return true; }
  const p = e.mesh.position, radius = skEnemyRadius(e);
  if (e.flying || !(e.kind.jumpHeight > 0) || p.climb) return false;
  // Restore support after spawning/knockback, and discard stale references.
  e.coverTop = skNearCover(p.x, p.z).find(b => Math.abs(b.top - p.y) < .08 && skOnBox(p.x, p.z, b, .02)) || null;
  if (e.flinch || e.fuse != null || e.freeze > 0 || st < (e.vaultAt || 0)) return false;
  const dx = target.x - p.x, dz = target.z - p.z, length = Math.hypot(dx, dz);
  if (length < .1) return false;
  const ux = dx / length, uz = dz / length;
  const near = new Set();
  const playerBox = skNearCover(target.x, target.z).find(b => Math.abs(b.top - target.y) < .17 && skOnBox(target.x, target.z, b, .13));
  if (playerBox) near.add(playerBox);
  for (const d of [0, .8, 1.6, 2.4]) for (const b of skNearCover(p.x + ux * d, p.z + uz * d)) near.add(b);
  for (const b of near) {
    const rise = b.top - p.y;
    if (rise < .20 || rise > e.kind.jumpHeight + .001 || b.base > p.y + .25) continue;
    const edge = Math.hypot(Math.max(0, Math.abs(b.x - p.x) - b.w / 2), Math.max(0, Math.abs(b.z - p.z) - b.d / 2));
    if (edge < radius - .02 || edge > 1.85 || b.w < radius * 2 + .08 || b.d < radius * 2 + .08) continue;
    const inset = radius + .04;
    const x = Wi.clamp(p.x, b.x - b.w / 2 + inset, b.x + b.w / 2 - inset);
    const z = Wi.clamp(p.z, b.z - b.d / 2 + inset, b.z + b.d / 2 - inset);
    if (b !== playerBox && ((x - p.x) * ux + (z - p.z) * uz < .22 || Math.abs((x - p.x) * uz - (z - p.z) * ux) > .65)) continue;
    if (skVaultArc(e, x, b.top, z, b)) return true;
  }
  if (e.coverTop) {
    const box = e.coverTop;
    if (skOnBox(target.x, target.z, box, -.05) && Math.abs(target.y - p.y) < .75) {
      if (length <= (e.kind.ability?.meleeRange || 1.3) - .25) return false;
    } else {
      for (const angle of [0, .6, -.6, 1.2, -1.2, Math.PI]) {
        const heading = Math.atan2(dx, dz) + angle, sx = Math.sin(heading), sz = Math.cos(heading);
        for (const step of [1.1, 1.65, 2.3, 3.1, 3.85]) {
          const x = p.x + sx * step, z = p.z + sz * step;
          if (skOnBox(x, z, box, radius + .08)) continue;
          const floor = skFloor(x, z, p.y, true);
          const landingBox = skNearCover(x, z).find(b => Math.abs(b.top - floor) < .02 && skOnBox(x, z, b, -radius));
          if (!landingBox && skNearCover(x, z).some(b => Math.abs(b.top - floor) < .02 && skOnBox(x, z, b, .22))) continue;
          if (floor > p.y + .02 || p.y - floor > Ke + .5 || !skVaultArc(e, x, floor, z, landingBox || null)) continue;
          return true;
        }
      }
    }
    // Wide cover requires walking toward its edge before a safe dismount.
    const step = Math.min(length, skBossSpeed(e) * dt);
    const h = e.crawl ? Math.min(e.height, .65) : e.height;
    for (const angle of [0, .6, -.6, 1.2, -1.2]) {
      const sx = ux * Math.cos(angle) - uz * Math.sin(angle), sz = uz * Math.cos(angle) + ux * Math.sin(angle);
      const x = p.x + sx * step, z = p.z + sz * step;
      if (!skOnBox(x, z, box, -.03) || !skVaultClear(x, p.y, z, radius, h)) continue;
      p.x = x; p.z = z;
      e.moveSpeed = step / Math.max(dt, .001);
      e.mesh.rotation.y = Math.atan2(sx, sz);
      return true;
    }
    e.moveSpeed = 0;
    return true;
  }
  e.vaultAt = st + .32;
  return false;
}
function _M(frame) {
  const buckets = new Map();
  for (let e of Ht) {
    if (e.flying || e.vault) continue;
    let p = e.mesh.position,
      k = Math.floor(p.x / 2) * 1000 + Math.floor(p.z / 2);
    if (!buckets.has(k)) buckets.set(k, []);
    buckets.get(k).push(e);
  }
  for (let e of [...Ht]) {
    if (!e.hp || ht !== "play") continue;
    let t = e.mesh.position,
      dist = Math.hypot(O.x - t.x, O.z - t.z);
    let interval = e.isBoss || e.flying || e.vault || dist < 13 ? Ht.length > 220 ? .021 : 0 : dist < 32 ? .037 + e.simOffset * .3 : dist < 65 ? .066 + e.simOffset * .55 : .09 + e.simOffset;
    e.simDt = (e.simDt || 0) + frame;
    if (e.simDt < interval) continue;
    let i = Math.min(.32, e.simDt);
    e.simDt = 0;
    if (e.isBoss && !e.enraged && e.hp <= e.maxHp * e.kind.phase2HpFraction && !skSurvivalEnrage(e)) {
      e.enraged = true;
      e.ability = Math.min(e.ability, 1.2);
      Pi(e.kind.name + " · ФАЗА 2");
      Gr(t.x, t.y + e.height * .55, t.z, 1.7, skEffectMat.drone, .42);
      ri(95, .38, .13, "sawtooth", 42);
    }
    e.freeze = Math.max(0, e.freeze - i);
    e.attack = Math.max(0, e.attack - i);
    e.flinch = Math.max(0, e.flinch - i);
    e.ability = Math.max(0, e.ability - i * (e.id === "venom" && e.isBoss ? 1 : e.enraged ? 1.27 : 1));
    e.haste = Math.max(0, (e.haste || 0) - i);
    e.bite -= i * (e.enraged ? 1.18 : 1);
    if (e.burn > 0) {
      e.burn -= i;
      e.burnTick -= i;
      if (e.burnTick <= 0) {
        e.burnTick = e.burnWeapon.burnInterval;
        oa(e, e.burnWeapon.burnDamage, {
          direction: Kt
        });
        if (!e.hp) continue;
      }
    }
    if (e.id === skBioId) {
      skBioFlight(e, i);
      continue;
    }
    // Finish flight before any AI action can consume this simulation step.
    if (e.vault) { skVaultTick(e, i); continue; }
    if (skEnemyBehaviors[e.id]?.({
      enemy: e,
      player: O,
      dt: i,
      distance: dist,
      time: st,
      damagePlayer: pl
    }) === true) continue;
    if (skShovnikThink(e,i,dist)) continue;
    if (skNewActorThink(e,i,dist)) continue;
    if (skEquipmentThink(e,i,dist)) continue;
    if (skSpecialThink(e, dist)) {
      e.moveSpeed = 0;
      continue;
    }
    if (skArmorThink(e, i, dist) || skMatriThink(e, i, dist)) continue;
    let n = dist,
      rad = skEnemyRadius(e),
      r = t.y + e.height * .7;
    let c = st < ca && !e.isBoss,
      l = e.intentTarget || (c ? {
        ...On,
        upper: true
      } : O),
      G = ["spitter", "venom", "oracle"].includes(e.id) && !(e.id === "venom" && e.isBoss),
      range = e.kind.ability?.spitRange ?? 11;
    if (st >= e.losAt && n < range + 3) {
      e.losAt = st + .14 + Math.random() * .15;
      e.los = n < Math.max(range + 2, 6) && Math.abs(O.y - t.y) < 5 && Bn(t.x, r, t.z, O.x, O.y + 1.1, O.z);
    } else if (n >= range + 3) e.los = false;
    let o = e.los,
      a = o && Math.abs(O.y - t.y) < .75;
    if (e.gruntHitAt > 0 && st >= e.gruntHitAt) {
      e.gruntHitAt = 0;
      if (ht === "play" && a && n < (e.kind.equipmentRole ? e.kind.ability.meleeRange+.15 : 1.44) && !e.flinch && e.freeze <= 0) pl(Math.round((e.formerBoss ? 20 : e.kind.meleeDamage) * skDifficulty.damage));
    }
    if (e.spitAt && st >= e.spitAt) {
      e.spitAt = 0;
      if (!e.flinch && n < range + 1 && o) skEmitAcid(e);
    }
    let z = e.kind.equipmentRole ? e.kind.ability.meleeRange : e.isBoss ? 1.85 : 1.3,
      Z = !c && G && o && n < range * .78 && n > 2.5;
    if (skTryEnemyVault(e, l, n, i)) continue;
    if (t.climb) {
      let J = t.climb.ladder,
        k = Math.sign(t.climb.target - t.y);
      if (Fu(t, k * i * (e.crawl ? .65 : e.run ? 2.65 : e.id === "brute" ? 1.22 : 1.85)) && k > 0 && (e.id === "brute" || e.kind.animations?.ladderFinish)) e.ladderExitAt = st + .52;
      e.mesh.rotation.y = Math.atan2(J.x - J.bx, J.z - J.bz);
      e.moveSpeed = 1.85;
      continue;
    }
    if (!e.nav || st >= e.navAt || Math.hypot(e.nav.x - t.x, e.nav.z - t.z) < .40) {
      e.navAt = st + (dist < 18 ? .24 : dist < 45 ? .48 : .85) + Math.random() * .25;
      e.nav = e.navEscape && st < e.navEscapeUntil && Math.hypot(e.navEscape.x - t.x, e.navEscape.z - t.z) > .22 ? e.navEscape : skEnemyRoute(e, t, l, rad);
      if (t.climb) continue;
    }
    let d = e.nav || l,
      R = d.x - t.x,
      I = d.z - t.z,
      S = Math.hypot(R, I) || .001,
      b = R / S,
      C = I / S;
    let bx = Math.floor(t.x / 2),
      bz = Math.floor(t.z / 2);
    let crowdChecks = 0;
    if (n < 32) neighbors: for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) for (let J of buckets.get((bx + dx) * 1000 + bz + dz) || []) {
      if (crowdChecks++ >= 22) break neighbors;
      if (J === e || Math.abs(J.mesh.position.y - t.y) > .75) continue;
      let k = t.x - J.mesh.position.x,
        j = t.z - J.mesh.position.z,
        dist = Math.hypot(k, j),
        gap = e.isBoss || J.isBoss ? 1.06 : .76;
      if (dist > .001 && dist < gap) {
        b += k / dist * (gap - dist) * 1.5;
        C += j / dist * (gap - dist) * 1.5;
      }
    }
    if (e.id === "bomber" && a && n < e.kind.ability.fuseRange && e.fuse === null) {
      e.fuse = e.kind.ability.fuseSeconds;
      vl(e, "attack");
    }
    if (e.fuse !== null) {
      e.fuse -= i;
      if (e.pulse) e.pulse.visible = Math.floor(e.fuse * 12) % 2 === 0;
      if (e.fuse <= 0) {
        oa(e, e.hp, {
          scatter: true,
          direction: Kt
        });
        continue;
      }
    }
    if (!c && e.ability <= 0) {
      if ((e.id === "phantom") && o && n > e.kind.ability.dashMinRange && n < e.kind.ability.dashRange) {
        e.ability = e.kind.ability.dashCooldown;
        e.haste = e.kind.ability.dashDuration;
        Gr(t.x, t.y + .6, t.z, .6, skEffectMat.ice, .2);
      }
      if ((e.id === "crusher" || e.id === "titan") && o && n < e.kind.ability.slamRange) {
        e.ability = e.kind.ability.slamCooldown;
        e.slam = {
          x: O.x,
          z: O.z,
          y: O.y,
          at: st + .75
        };
        Gr(O.x, O.y + .12, O.z, 3.2, skEffectMat.drone, .74);
        ri(110, .30, .07, "triangle", 55);
      }
      if (e.id === "oracle" && o && n < e.kind.ability.volleyRange) {
        e.ability = e.kind.ability.volleyCooldown;
        fM(e);
      }
    }
    if (e.slam && st >= e.slam.at) {
      let q = e.slam;
      e.slam = null;
      skStartEnemyAction(e, .48, "slam");
      Gr(q.x, q.y + .3, q.z, 3.2, skEffectMat.drone, .28);
      if (Math.abs(O.y - q.y) < 1.2 && Math.hypot(O.x - q.x, O.z - q.z) < e.kind.ability.slamRadius) pl(Math.round(e.kind.ability.slamDamage * (e.enraged ? 1.2 : 1) * skDifficulty.damage));
      ri(54, .28, .10, "triangle", 27);
    }
    let W = !e.flinch && !(e.ladderExitAt > st) && !e.spitAt && !(e.gruntHitAt > 0) && e.fuse === null && !Z && (c ? S > .65 : !a || n > z - .38);
    const speed = skBossSpeed(e) * (e.freeze > 0 ? e.isBoss ? .7 : .36 : 1) * (e.haste > 0 ? e.isBoss ? 1.42 : 1.50 : 1);
    const beforeX = t.x,
      beforeZ = t.z;
    if (W && !e.coverTop) {
      let blend = e.navStall || skRampAt(t.x, t.z, .2) ? .18 : .55;
      b = R / S + (b - R / S) * blend;
      C = I / S + (C - I / S) * blend;
      let m = Math.max(1, Math.hypot(b, C));
      skZombieMove(t, b / m, C / m, Math.min(speed * i, S + .04), rad, e.height + .05);
    }
    skNavProgress(e, t, i, W, rad);
    if (Math.abs(R) + Math.abs(I) > .01) {
      let target = Math.atan2(R, I),
        turn = Math.atan2(Math.sin(target - e.mesh.rotation.y), Math.cos(target - e.mesh.rotation.y));
      e.mesh.rotation.y += turn * Math.min(1, i * (e.shieldHP > 0 ? 4.7 : 12));
    }
    e.moveSpeed = Math.min(speed, Math.hypot(t.x - beforeX, t.z - beforeZ) / Math.max(i, .001));
    if (!o || e.bite > 0 || e.fuse !== null || e.flinch) continue;
    if (a && n < z && e.gruntRig && !e.crawl && !t.climb) {
      const moves = skEquipmentMelee(e) || e.kind.animations?.melee || skMeleeByRig[e.id] || skGruntMelee;
      const anim = moves[(e.gruntAttackIndex || 0) % moves.length];
      e.gruntAttackIndex = (e.gruntAttackIndex || 0) + 1;
      e.gruntAttack = anim;
      e.gruntHitAt = st + anim.contact;
      e.bite = Math.max(.84, anim.length + .11);
      skStartEnemyAction(e, anim.length, "melee");
      vl(e, "attack");
    } else if (a && n < z) {
      e.bite = e.isBoss ? 1.06 : e.crawl ? 1.15 : .84;
      skStartEnemyAction(e, e.isBoss ? .61 : .48, "melee");
      vl(e, "attack");
      pl(Math.round((e.formerBoss ? 20 : e.crawl ? 5 : e.kind.meleeDamage) * (e.enraged ? 1.2 : 1) * skDifficulty.damage));
    } else if (!c && G && n < range) {
      e.bite = e.kind.ability.spitCooldown;
      fM(e);
    }
  }
}
