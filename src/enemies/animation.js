// Процедурные движения и удары врагов.
function skZombieMove(p, b, c, d, r, h) {
  let x = p.x,
    z = p.z;
  of(p, b * d, c * d, r, h);
  if (Math.hypot(p.x - x, p.z - z) < d * .12) {
    for (let a of [.45, -.45, .9, -.9]) {
      let s = Math.sin(a),
        t = Math.cos(a),
        nx = p.x + (b * t - c * s) * d,
        nz = p.z + (c * t + b * s) * d;
      if (zu(nx, nz, p.y, r, h) === null) continue;
      of(p, (b * t - c * s) * d, (c * t + b * s) * d, r, h);
      if (Math.hypot(p.x - x, p.z - z) > d * .2) break;
    }
  }
}
const skMotionProfiles = {
  walk: {
    stride: 1.55,
    leg: .48,
    arm: .33,
    lean: .10,
    sway: .080,
    bob: .058
  },
  sprint: {
    stride: 2.08,
    leg: .81,
    arm: .52,
    lean: .24,
    sway: .060,
    bob: .086
  },
  heavy: {
    stride: 1.92,
    leg: .42,
    arm: .26,
    lean: .12,
    sway: .100,
    bob: .044
  },
  bomber: {
    stride: 1.35,
    leg: .39,
    arm: .17,
    lean: .17,
    sway: .100,
    bob: .055
  },
  spitter: {
    stride: 1.40,
    leg: .49,
    arm: .31,
    lean: .14,
    sway: .105,
    bob: .052
  },
  stalker: {
    stride: 1.82,
    leg: .63,
    arm: .23,
    lean: .25,
    sway: .075,
    bob: .041
  }
};
function skMotionProfile(e) {
  if (e.run) return skMotionProfiles.sprint;
  if (e.id === "bomber") return skMotionProfiles.bomber;
  if (e.id === "stalker" || e.id === "phantom") return skMotionProfiles.stalker;
  if (e.id === "spitter" || e.id === "venom") return skMotionProfiles.spitter;
  return e.isBoss || e.formerBoss || e.id === "brute" ? skMotionProfiles.heavy : skMotionProfiles.walk;
}
function skStartEnemyAction(e, duration, kind) {
  e.attack = duration;
  e.attackMax = duration;
  e.attackKind = kind;
  if (kind === "melee") {
    e.attackSide = -(e.attackSide || 1);
  }
}
function skEnemyStrike(e) {
  if (e.attack <= 0) return 0;
  const t = 1 - e.attack / Math.max(.01, e.attackMax || .48);
  return t < .16 ? Wi.lerp(.46, 1, t / .16) : (1 - t) ** 1.62 * 1.33;
}
function skAnimateZombie(e, dt) {
  const profile = e.motionProfile,
    m = e.motionWeight,
    p = e.gaitPhase,
    rock = Math.cos(p),
    swing = Math.sin(p);
  const climbing = !!e.mesh.position.climb,
    breath = Math.sin(st * 3.1 + e.phase);
  const hit = Wi.clamp((e.hitEnd - st) * 6.25, 0, 1),
    strike = skEnemyStrike(e);
  const spit = e.attackKind === "spit",
    slam = e.attackKind === "slam";
  const preparing = e.slam ? Wi.clamp(1 - (e.slam.at - st) / .75, 0, 1) : 0;
  const fuse = e.fuse === null ? 0 : 1 - Wi.clamp(e.fuse / .85, 0, 1);
  const side = e.attackSide || 1;
  const lean = profile.lean * m - (spit ? -.18 * strike : 0) + (!spit ? strike * .20 : 0) + fuse * .27;
  const tilt = Math.sin(p - .36) * profile.sway * m + e.lean * .38 + hit * .17 * e.hitSide + (!spit && !slam ? strike * side * .11 : 0);
  e.body.rotation.set(climbing ? .13 : lean - hit * .17 - preparing * .14, rock * .069 * m + strike * side * .065, tilt);
  e.body.position.y = (1 - Math.cos(2 * p)) * .5 * profile.bob * m + breath * .017 * (1 - m) - hit * .047 - preparing * .045;
  if (e.crawl) {
    e.body.rotation.set(Math.PI * .46 - hit * .12, .07 * rock * m, e.lean * .3 + swing * .072 * m);
    e.body.position.y = .23 + Math.abs(swing) * .042 * m;
  } else if (climbing) e.body.position.y = Math.abs(swing) * .028;
  if (e.original && e.walk && !e.crawl && !climbing) {
    for (const key of skPoseKeys) {
      const part = e.parts[key];
      if (part) part.rotation.copy(e.bindPose[key]);
    }
    e.walk.paused = false;
    e.walk.setEffectiveWeight(Wi.lerp(.06, 1, m));
    e.walk.setEffectiveTimeScale(Wi.clamp(e.animSpeed / 1.82, .12, 2.50));
    e.mixer.update(dt);
  } else {
    const legSwing = climbing ? .38 : profile.leg * m,
      armSwing = climbing ? .49 : profile.arm * m;
    const tuck = e.crawl ? 1 : 0;
    for (let k = 0; k < 2; k++) {
      const sign = k === 0 ? -1 : 1,
        step = Math.sin(p + sign * .16) * sign;
      const legKey = k === 0 ? "legLeft" : "legRight",
        armKey = k === 0 ? "armLeft" : "armRight";
      const leg = e.parts[legKey],
        arm = e.parts[armKey];
      if (leg) {
        const base = e.bindPose[legKey];
        leg.rotation.set(base.x + step * legSwing, base.y + rock * .059 * m * sign, base.z + sign * (.020 + m * .037) + hit * .038 * sign);
        const knee = e.knees[k];
        if (knee) knee.rotation.x = .075 + m * Math.max(0, -step) ** 1.22 * (e.run ? 1.05 : climbing ? .78 : .73) + hit * .21;
      }
      if (arm) {
        const base = e.bindPose[armKey],
          limp = e.id === "bomber" ? -.37 : e.id === "spitter" && sign > 0 ? -.40 : -.13;
        arm.rotation.set(base.x - step * armSwing + (tuck ? -.48 + step * .60 : limp) - (climbing ? .93 : 0), base.y + sign * (.04 + Math.abs(step) * m * .08), base.z + sign * (.10 + Math.abs(step) * m * .065) + breath * .025);
        const elbow = e.elbows[k];
        if (elbow) elbow.rotation.x = -(climbing ? .47 : .19) - Math.max(0, step) * m * (e.run ? .72 : .38) - strike * .38;
      }
    }
    if (e.parts.head) e.parts.head.rotation.copy(e.bindPose.head);
  }
  if (e.id === "armor" && e.armorMove && e.parts.armRight) {
    const move = e.armorMove;
    if (move.kind === "slam") {
      const t = Math.min(1, move.time / 1.27);
      e.parts.armRight.rotation.x = -2.64 * Math.sin(Math.PI * Math.min(1, t / .65));
      e.body.rotation.x = t > .40 && t < .81 ? .41 : 0;
    } else e.parts.armRight.rotation.x = move.kind === "melee" ? -1.6 * Math.sin(Math.PI * Math.min(1, move.time / .85)) : -1.17;
  }
  if (e.parts.head) {
    e.parts.head.rotation.x += -lean * .53 + breath * .055 + hit * .24 + (spit ? strike * .25 : -strike * .13);
    e.parts.head.rotation.y += Math.sin(p * .51) * .095 * (.45 + m * .55);
    e.parts.head.rotation.z += tilt * -.57 + hit * .13 * e.hitSide;
  }
  for (let k = 0; k < 2; k++) {
    const sign = k === 0 ? -1 : 1,
      arm = e.parts[k === 0 ? "armLeft" : "armRight"];
    if (!arm) continue;
    const reach = spit ? sign > 0 ? .76 : .27 : slam ? 1.02 : sign === side ? 1.10 : .51;
    arm.rotation.x += -reach * strike - fuse * .26 - preparing * .82 + hit * .21;
    arm.rotation.z += sign * (strike * .18 + hit * .15);
  }
  if (e.vault) {
    const tuck = Math.sin(Math.PI * Wi.clamp(e.vault.time / e.vault.duration, 0, 1));
    e.body.rotation.x += .20 * tuck;
    e.body.position.y -= .04 * tuck;
    for (const key of ["legLeft", "legRight"]) if (e.parts[key]) e.parts[key].rotation.x -= .75 * tuck;
    for (const key of ["armLeft", "armRight"]) if (e.parts[key]) e.parts[key].rotation.x -= .60 * tuck;
  }
}
