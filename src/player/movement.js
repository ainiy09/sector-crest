// Коллизии игрока, лестницы, прыжки и падения.
function skOnBox(x, z, b, margin = 0) {
  return Math.abs(x - b.x) <= b.w / 2 + margin && Math.abs(z - b.z) <= b.d / 2 + margin;
}
function skFloor(x, z, y, upper) {
  let base = wi(x, z) && !ol(x, z) && y >= Ke - .10 ? Ke : 0;
  let ramp = skRampAt(x, z, .035);
  if (ramp && y >= ramp.y - .31 && ramp.y > base) base = ramp.y;
  if (!base) {
    let b = Bu(x, z);
    if (b > 0 && y >= b - .30) base = b;
  }
  for (let b of skNearCover(x, z)) if (skOnBox(x, z, b, .22) && y >= b.top - .06 && b.top > base) base = b.top;
  return base;
}
function skTryXY(x, z) {
  const airborne = !O.grounded,
    r = skPlayer.collisionRadius,
    fromUpper = O.upper;
  let oldRamp = skRampAt(O.x, O.z, .02),
    newRamp = skRampAt(x, z, -.06);
  if (fromUpper) {
    if (!Lu(x, z, r)) {
      if (!(newRamp && Math.abs(newRamp.y - O.y) < .32 || skRampOpen(x, z) && wi(x, z) && !ol(x, z) && Fs(x, z, r)) && (!airborne || O.y < Ke + .88 || !Fs(x, z, r))) return false;
    }
  } else if (!Fs(x, z, r)) return false;
  if (oldRamp && O.y >= oldRamp.y - .08 && oldRamp.y > .38 && !newRamp && !wi(x, z) && (!airborne || O.y < oldRamp.y + .86)) return false;
  if (newRamp && newRamp.y > O.y + .31 && O.y + skPlayer.eyeHeight > newRamp.y - .25) return false;
  if (!fromUpper) {
    let old = Bu(O.x, O.z),
      next = Bu(x, z);
    if (next > O.y + .30 && O.y + skPlayer.eyeHeight > next - Yi) return false;
    if (old > .3 && O.y >= old - .08 && Math.abs(z) > Ei - r && Math.abs(O.z) <= Ei - r && Math.abs(x) < bn - .1 && (!airborne || O.y < old + .9)) return false;
  }
  for (let b of skNearCover(x, z)) {
    if (!skOnBox(x, z, b, r) || O.y >= b.top - .045 || O.y + 1.62 <= b.base + .02) continue;
    // If an overlap already exists, let the player escape, not walk deeper inside.
    let dist = (xx, zz) => Math.max(Math.abs(xx - b.x) - b.w / 2, Math.abs(zz - b.z) - b.d / 2);
    if (!skOnBox(O.x, O.z, b, r) || dist(x, z) <= dist(O.x, O.z) + .0001) return false;
  }
  return true;
}
function skFindLadder(dx, dz) {
  if (skGameMode === "campaign" || O.ladderCooldown > 0 || O.y > Ke + .25) return null;
  for (const l of Ti) {
    if (l === O.ladderExit) continue;
    const length = Math.hypot(l.x - l.bx, l.z - l.bz),
      ux = (l.x - l.bx) / length,
      uz = (l.z - l.bz) / length;
    const ax = O.x - l.x,
      az = O.z - l.z,
      along = ax * ux + az * uz,
      side = ax * uz - az * ux;
    const inward = dx * ux + dz * uz,
      sideMotion = dx * uz - dz * ux;
    const top = O.y >= Ke - .15;
    if (Math.abs(side) > .58 || along < -(top ? 1.32 : .54) || along > .60) continue;
    const toward = along < .04 && inward > .001 || along > .20 && inward < -.001;
    const sideways = Math.abs(side) > .20 && side * sideMotion < -.001;
    const inShaft = !O.grounded && Math.abs(side) < .43 && along > -.32 && along < .47;
    if (toward || sideways || inShaft) return l;
  }
  return null;
}
function skMountLadder(l, forward) {
  const atTop = O.y >= Ke - .15;
  Uu(O, l, atTop ? 0 : Ke);
  if (atTop) {
    O.y = Math.min(Ke - .075, O.y);
    O.climb.entryInput = Math.sign(forward);
  }
  O.upper = false;
  O.grounded = false;
  O.vy = 0;
  O.fallPeak = O.y;
  O.ladderKick = null;
}
function skClimbPlayer(dt, forward) {
  const climb = O.climb;
  if (Math.abs(forward) < .08) {
    climb.entryInput = 0;
    return;
  }
  const topEntry = climb.entryInput === Math.sign(forward);
  const direction = topEntry ? -Math.abs(forward) : forward * (O.pitch < -.34 ? -1 : 1);
  if (Fu(O, skPlayer.ladderSpeed * dt * direction)) {
    O.upper = O.y >= Ke - .01;
    O.grounded = true;
    O.vy = 0;
    O.fallPeak = O.y;
    O.ladderCooldown = .34;
    O.ladderExit = climb.ladder;
  }
}
function skJump() {
  if (ht !== "play") return;
  if (O.climb) {
    const l = O.climb.ladder,
      x = l.bx - l.x,
      z = l.bz - l.z,
      length = Math.hypot(x, z);
    O.climb = null;
    O.ladderCooldown = .54;
    O.ladderKick = {
      x: x / length * skPlayer.ladderPushSpeed,
      z: z / length * skPlayer.ladderPushSpeed
    };
    O.vy = skPlayer.ladderJumpSpeed;
    O.fallPeak = O.y;
    return;
  }
  if (!O.grounded) return;
  O.vy = Math.sqrt(2 * skPlayer.gravity * skPlayer.jumpHeight);
  O.grounded = false;
  O.fallPeak = O.y;
}
function skLand(y) {
  let drop = (O.fallPeak ?? y) - y;
  O.y = y;
  O.vy = 0;
  O.grounded = true;
  O.upper = y === Ke && !!wi(O.x, O.z) && !ol(O.x, O.z);
  O.fallPeak = y;
  if (drop > 3.2) {
    let d = Math.max(0, Math.min(48, Math.ceil((drop - 2.4) * 5.4)));
    if (d) {
      O.hp = Math.max(0, O.hp - d);
      Jo = .8;
      Pi("ПАДЕНИЕ · −" + d + " HP");
      ri(65, .23, .10, "triangle", 35);
      if (!O.hp) MM();
    }
  }
}
function skMove(dt, dx, dz, forward) {
  if (O.climb) {
    skClimbPlayer(dt, forward);
    return;
  }
  O.ladderCooldown = Math.max(0, O.ladderCooldown - dt);
  if (O.ladderExit && (Math.hypot(dx, dz) < .001 || Math.hypot(O.x - O.ladderExit.x, O.z - O.ladderExit.z) > 2.35)) O.ladderExit = null;
  if (O.ladderKick) {
    dx += O.ladderKick.x * dt;
    dz += O.ladderKick.z * dt;
    const decay = Math.exp(-dt * 5.2);
    O.ladderKick.x *= decay;
    O.ladderKick.z *= decay;
    if (O.grounded || Math.hypot(O.ladderKick.x, O.ladderKick.z) < .25) O.ladderKick = null;
  }
  let steps = Math.max(1, Math.ceil(Math.max(Math.hypot(dx, dz) / .075, dt / .016))),
    h = dt / steps;
  for (let k = 0; k < steps; k++) {
    const ladder = skFindLadder(dx, dz);
    if (ladder) {
      skMountLadder(ladder, forward);
      skClimbPlayer(h, forward);
      return;
    }
    let x = O.x + dx / steps,
      z = O.z + dz / steps;
    if (skTryXY(x, O.z)) O.x = x;
    if (skTryXY(O.x, z)) O.z = z;
    let support = skFloor(O.x, O.z, O.y, O.upper);
    if (O.upper && !wi(O.x, O.z)) O.upper = false;
    if (O.grounded && Math.abs(support - O.y) < .31) {
      O.y = support;
      O.upper = support === Ke && !!wi(O.x, O.z) && !ol(O.x, O.z);
      O.vy = 0;
      O.fallPeak = O.y;
      continue;
    }
    if (O.grounded) {
      O.fallPeak = O.y;
      O.grounded = false;
    }
    let before = O.y;
    O.vy = (O.vy || 0) - skPlayer.gravity * h;
    let next = before + O.vy * h;
    O.fallPeak = Math.max(O.fallPeak ?? before, before, next);
    if (!O.upper && O.vy > 0 && before + skPlayer.eyeHeight <= Ke - Pr && next + skPlayer.eyeHeight > Ke - Pr && wi(O.x, O.z) && !ol(O.x, O.z)) {
      next = Ke - Pr - skPlayer.eyeHeight;
      O.vy = 0;
    }
    let rr = skRampAt(O.x, O.z);
    if (rr && O.vy > 0 && before + skPlayer.eyeHeight <= rr.y - .25 && next + skPlayer.eyeHeight > rr.y - .25) {
      next = rr.y - .25 - skPlayer.eyeHeight;
      O.vy = 0;
    }
    let floor = skFloor(O.x, O.z, before, O.upper);
    if (O.vy <= 0 && next <= floor && (before >= floor - .08 || floor === 0)) skLand(floor);else O.y = Math.max(0, next);
    const touched = skFindLadder(dx, dz);
    if (touched) {
      skMountLadder(touched, forward);
      return;
    }
  }
}
