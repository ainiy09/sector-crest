// Полёт, повреждение крыльев и падение.
const skAirCruise = Ke + 2.35;
const skAirRadius = .31;
function skAirClear(x, y, z) {
  if (Math.max(Math.abs(x), Math.abs(z)) > skHalf - 1.6 || y < .08 || y > skAirCruise + 1) return false;
  const low = y + .08,
    high = y + .98,
    r = skAirRadius;
  for (const b of skNearCover(x, z)) {
    if (skOnBox(x, z, b, r) && high > b.base && low < b.top - .015) return false;
  }
  for (const [xx, zz] of [[x, z], [x - r, z], [x + r, z], [x, z - r], [x, z + r]]) {
    if (low < Ke - Pr && !Fs(xx, zz)) return false;
    if (low < Ke && high > Ke - Pr && wi(xx, zz) && !ol(xx, zz)) return false;
    const ramp = skRampAt(xx, zz)?.y || 0,
      bridge = Bu(xx, zz);
    if (ramp > .05 && low < ramp + .02 && high > ramp - .25 || bridge > 0 && low < bridge && high > bridge - Yi) return false;
  }
  return true;
}
function skAirLine(ax, ay, az, bx, by, bz) {
  const steps = Math.max(1, Math.ceil(Math.hypot(ax - bx, ay - by, az - bz) / .22));
  for (let k = 1; k <= steps; k++) {
    const t = k / steps;
    if (!skAirClear(Wi.lerp(ax, bx, t), Wi.lerp(ay, by, t), Wi.lerp(az, bz, t))) return false;
  }
  return true;
}
function skAirOpening(origin, target, height) {
  let best = null,
    score = Infinity;
  for (const radius of [0, 2.1, 4.2, 6.8, 10, 14, 20]) {
    const count = radius ? 12 : 1;
    for (let k = 0; k < count; k++) {
      const yaw = k / count * Math.PI * 2;
      const x = target.x + Math.cos(yaw) * radius,
        z = target.z + Math.sin(yaw) * radius;
      const cost = radius * 1.35 + .32 * Math.hypot(x - origin.x, z - origin.z);
      if (cost >= score || !skAirClear(x, height, z)) continue;
      if (!skAirLine(x, height, z, x, skAirCruise, z) || !skAirLine(x, height, z, target.x, height, target.z)) continue;
      best = {
        x,
        z
      };
      score = cost;
    }
    if (best && radius >= 6.8) break;
  }
  return best;
}
function skAirPlan(e, target, height, p) {
  const dest = {
    x: target.x,
    y: height,
    z: target.z
  };
  if (skAirLine(p.x, p.y, p.z, dest.x, dest.y, dest.z)) {
    e.airRoute = null;
    return dest;
  }
  if (p.y < skAirCruise - .3 && skAirLine(p.x, p.y, p.z, p.x, skAirCruise, p.z)) return {
    x: p.x,
    y: skAirCruise,
    z: p.z
  };
  if (p.y < skAirCruise - .3) {
    let exit = e.airExit;
    if (!exit || st >= e.airExitAt) {
      e.airExitAt = st + 1.2;
      exit = e.airExit = skAirOpening(target, p, p.y);
    }
    return exit ? {
      x: exit.x,
      y: p.y,
      z: exit.z
    } : null;
  }
  if (!e.airRoute || Math.hypot(target.x - e.airRoute.tx, target.z - e.airRoute.tz) > 2.6 || Math.abs(height - e.airRoute.height) > .9 || st >= e.airRoute.at) {
    e.airRoute = {
      entry: skAirOpening(p, target, height),
      tx: target.x,
      tz: target.z,
      height,
      at: st + 1.8
    };
  }
  const entry = e.airRoute.entry;
  if (!entry) return {
    x: target.x,
    y: skAirCruise,
    z: target.z
  };
  return Math.hypot(entry.x - p.x, entry.z - p.z) > .27 ? {
    x: entry.x,
    y: skAirCruise,
    z: entry.z
  } : {
    x: entry.x,
    y: height,
    z: entry.z
  };
}
function skBioFlight(e, dt) {
  const p = e.mesh.position,
    target = st < ca ? On : O;
  if (e.visualReady && !e.parts.wingLeft && !e.parts.wingRight) {
    oa(e, e.hp, {
      direction: Kt
    });
    return;
  }
  const distance = Math.hypot(target.x - p.x, target.z - p.z);
  const reach = 1.38,
    preparing = e.bioStrike > 0;
  e.phase += dt * (e.freeze > 0 ? 5 : 13);
  const bob = Math.sin(e.phase * .43) * .145;
  const damagedWing = e.visualReady && (!e.parts.wingLeft || !e.parts.wingRight);
  const height = target.y + (preparing ? .66 : distance < 3 ? 1.10 : 1.75) + bob - (damagedWing ? .41 : 0);
  const goal = {
    x: target.x,
    y: height,
    z: target.z
  };
  if (!skAirClear(goal.x, goal.y, goal.z)) goal.y = Math.max(target.y + .27, height - .64);
  // Preserve a selected descent until it has cleared the roof.
  if (e.airDescent && (p.y <= e.airDescent.y + .19 || Math.hypot(target.x - e.airDescent.tx, target.z - e.airDescent.tz) > 3)) e.airDescent = null;
  if (e.airDescent && skAirLine(p.x, p.y, p.z, goal.x, goal.y, goal.z)) e.airDescent = null;
  if (!e.airDescent && (st >= e.airPlanAt || !e.airWaypoint)) {
    e.airPlanAt = st + .25;
    e.airWaypoint = skAirPlan(e, goal, goal.y, p);
    if (p.y >= skAirCruise - .3 && e.airWaypoint && e.airWaypoint.y < skAirCruise - 1) e.airDescent = {
      ...e.airWaypoint,
      tx: target.x,
      tz: target.z
    };
  }
  const waypoint = e.airDescent || e.airWaypoint;
  const heading = Math.atan2(target.x - p.x, target.z - p.z);
  let bank = 0;
  if (distance > .06) {
    const turn = Math.atan2(Math.sin(heading - e.mesh.rotation.y), Math.cos(heading - e.mesh.rotation.y));
    e.mesh.rotation.y += turn * Math.min(1, dt * 9);
    bank = Wi.clamp(turn * .45, -.5, .5);
  }
  if (waypoint && !e.flinch) {
    let x = waypoint.x - p.x,
      y = waypoint.y - p.y,
      z = waypoint.z - p.z;
    if (distance < reach * .86 && Math.abs(goal.y - p.y) < .8 && Math.hypot(x, z) < reach * 1.2) {
      x = 0;
      z = 0;
    }
    const length = Math.hypot(x, y, z);
    if (length > .005) {
      const speed = e.speed * skRallySpeed(e) * (damagedWing ? e.kind.ability.damagedWingSpeedMultiplier : e.kind.ability.flightSpeedMultiplier) * (e.freeze > 0 ? .36 : 1) * (e.haste > 0 ? 1.5 : 1);
      const ratio = Math.min(1, dt * speed / length),
        nx = p.x + x * ratio,
        ny = p.y + y * ratio,
        nz = p.z + z * ratio;
      if (skAirLine(p.x, p.y, p.z, nx, ny, nz)) p.set(nx, ny, nz);else {
        e.airWaypoint = null;
        e.airPlanAt = 0;
        e.airDescent = null;
      }
    }
  }
  const canBite = target === O && Math.hypot(O.x - p.x, O.z - p.z) < reach && Math.abs(p.y + .57 - O.y - 1.23) < .94 && Bn(p.x, p.y + .57, p.z, O.x, O.y + 1.23, O.z);
  if (preparing) {
    e.bioStrike = Math.max(0, e.bioStrike - dt);
    if (!e.bioStrike && canBite && !e.flinch) pl(Math.round(e.kind.meleeDamage * skDifficulty.damage));
  } else if (canBite && e.bite <= 0 && !e.flinch) {
    e.bite = e.kind.ability.biteCooldown;
    e.bioStrike = e.kind.ability.biteWindup;
    e.airPlanAt = 0;
    vl(e, "attack");
  }
  if (e.visualReady) {
    const flap = Math.sin(e.phase) * (preparing ? .86 : .67),
      wingFlex = Math.cos(e.phase - .46) * .20;
    skWingPose(e, flap, wingFlex, bank);
    const tilt = e.bioStrike > 0 ? .34 : .045 + Math.sin(e.phase * .43) * .10 + Wi.clamp(((waypoint?.y ?? p.y) - p.y) * .15, -.34, .34);
    e.body.rotation.x = Wi.lerp(e.body.rotation.x, tilt, Math.min(1, dt * 10));
    e.body.rotation.z = Wi.lerp(e.body.rotation.z, bank + Math.sin(e.phase * .26) * .10, Math.min(1, dt * 10));
  }
}
const skMeleeByRig = {
  brute: [{
    name: "Axe_Spin_Attack",
    length: 1.03,
    contact: .52
  }, {
    name: "Charged_Upward_Slash",
    length: 1.15,
    contact: .54
  }],
  armor: [{
    name: "Attack",
    length: .84,
    contact: .37
  }],
  runner: [{
    name: "Spartan_Kick",
    length: .58,
    contact: .29
  }, {
    name: "Boxing_Guard_Right_Straight_Kick",
    length: .64,
    contact: .33
  }, {
    name: "Step_in_High_Kick",
    length: .65,
    contact: .34
  }, {
    name: "Charged_Upward_Slash",
    length: .78,
    contact: .36
  }],
  bomber: [{
    name: "Attack",
    length: .80,
    contact: .35
  }],
  spitter: [{
    name: "Sector_Swipe",
    length: .67,
    contact: .32
  }]
};
function skWingPress(e, part, damage, dir) {
  if (!e.wings || !e.parts[part]) return;
  if (!e.wingHP) e.wingHP = {
    wingLeft: 27,
    wingRight: 27
  };
  e.wingHP[part] -= damage;
  if (e.wingHP[part] <= 0) tm(e, part, dir);
}
function skWingPose(e, flap, flex, bank) {
  if (!e.gruntRig) {
    for (let i = 0; i < 2; i++) if (e.parts[i ? "wingRight" : "wingLeft"]) {
      const f = i ? -1 : 1;
      e.wings[i].rotation.set(.08 + flex, f * flap * .38, f * (flap + .14) - bank * .3);
    }
    return;
  }
  const list = e.gruntRig.flightJoints;
  for (const {
    bone,
    rest,
    basis,
    sign,
    index,
    part
  } of list) {
    if (!e.parts[part]) continue;
    const amount = index === 0 ? flap * .74 : flap * .32 + flex * .40;
    skWingAngle.set(1, 0, 0).applyQuaternion(basis);
    skWingTwist.setFromAxisAngle(skWingAngle, flex * (index === 0 ? .37 : .25));
    skWingAngle.set(0, 0, 1).applyQuaternion(basis);
    bone.quaternion.copy(rest).premultiply(skWingTurn.setFromAxisAngle(skWingAngle, sign * (amount + .12) - bank * .14)).premultiply(skWingTwist);
  }
  const jaw = e.gruntRig.jaw;
  if (jaw) {
    skWingAngle.set(1, 0, 0).applyQuaternion(jaw.basis);
    const bite = e.bioStrike > 0 ? .31 + Math.sin(e.bioStrike * Math.PI / .28) * .29 : .06 + .032 * Math.sin(e.phase * .52);
    jaw.bone.quaternion.copy(jaw.rest).premultiply(skWingTurn.setFromAxisAngle(skWingAngle, bite));
  }
}
const skWingAngle = new L(),
  skWingTwist = new jt(),
  skWingTurn = new jt();
function skSetupFlyer(e) {
  const rig = e.gruntRig,
    model = rig.root;
  const negative = model.getObjectByName("Bone_004"),
    positive = model.getObjectByName("Bone_002");
  e.wings = [negative, positive];
  e.parts.head = model.getObjectByName("Bone_000");
  e.parts.wingLeft = negative;
  e.parts.wingRight = positive;
  model.updateWorldMatrix(true, true);
  function joint(bone) {
    return {
      bone,
      rest: bone.quaternion.clone(),
      basis: bone.parent.getWorldQuaternion(new jt()).invert().multiply(model.getWorldQuaternion(new jt()))
    };
  }
  rig.flightJoints = [["004", "003"], ["002", "001"]].flatMap((side, i) => side.map((n, index) => ({
    ...joint(model.getObjectByName("Bone_" + n)),
    sign: i ? 1 : -1,
    index,
    part: i ? "wingRight" : "wingLeft"
  })));
  rig.jaw = joint(model.getObjectByName("Bone_007"));
}
function skCreateAirFall(e, hit) {
  const p = e.mesh.position.clone();
  p.y += .46;
  const n = {
    p,
    last: p.clone(),
    old: p.clone(),
    radius: .37,
    contact: false
  };
  const kick = new L(hit?.direction?.x || 0, hit?.direction?.y || 0, hit?.direction?.z || 0);
  if (kick.lengthSq() < .001) kick.set(Math.sin(e.mesh.rotation.y), .1, Math.cos(e.mesh.rotation.y));
  kick.normalize().multiplyScalar(3.9 + Math.min(2.4, (hit?.force || 0) * 1.5));
  kick.y = Math.max(-2.2, kick.y * .54) + .48;
  n.old.addScaledVector(kick, -1 / 90);
  return {
    n,
    time: 0,
    sleeping: false,
    rest: 0,
    turn: Math.sign(kick.x * Math.cos(e.mesh.rotation.y) - kick.z * Math.sin(e.mesh.rotation.y)) || e.hitSide || 1
  };
}
function skAirCorpseTick(e, dt) {
  const air = e.airCorpse,
    n = air.n,
    p = n.p,
    d = e.death;
  if (air.sleeping) return;
  air.time = Math.min(.09, air.time + dt);
  while (air.time >= 1 / 90) {
    const v = skRagA.subVectors(p, n.old).multiplyScalar(.983);
    v.y -= 11.3 / (90 * 90);
    n.last.copy(p);
    n.old.copy(p);
    n.contact = false;
    p.add(v);
    skRagContact(n);
    if (n.contact && n.last.distanceToSquared(p) < .00014) air.rest += 1 / 90;else air.rest = 0;
    air.time -= 1 / 90;
  }
  const t = Math.min(1, d.age / .96);
  const rot = e.body.rotation;
  rot.x = Wi.lerp(rot.x, 1.35 * t, Math.min(1, dt * 4.8));
  rot.z = Wi.lerp(rot.z, air.turn * .96 * t, Math.min(1, dt * 4.1));
  e.mesh.position.set(p.x, p.y - .46, p.z);
  const shift = new L(0, .46, 0).applyQuaternion(e.body.quaternion);
  e.body.position.set(-shift.x, .46 - shift.y, -shift.z);
  if (!e.gruntRig || e.gruntRig.flightJoints) skWingPose(e, Math.sin(d.age * 16) * Math.exp(-5 * d.age) * .45, -.10, .18);
  if (n.contact) {
    d.touchdown = true;
    d.stain.visible = true;
    d.stain.position.set(p.x, p.y - n.radius + .025, p.z);
    d.stain.scale.set(.34 + .37 * t, 1, .24 + .26 * t);
  }
  if (air.rest > .26 || n.contact && d.age > 4.5) air.sleeping = true;
}
function skStartHitFall(e, hit, front) {
  const rig = e.gruntRig;
  if (!rig || e.flying) return false;
  const clips = rig.model.clips;
  const clip = front && clips.Shot_and_Blown_Back ? "Shot_and_Blown_Back" : front && e.run && clips.Dead ? "Dead" : clips.Knock_Down_1 ? "Knock_Down_1" : clips.Dead ? "Dead" : clips.Shot_and_Blown_Back ? "Shot_and_Blown_Back" : null;
  if (!clip) return false;
  const action = skGruntAction(e, clip, false);
  const dir = new L(hit.direction.x, 0, hit.direction.z).normalize();
  e.hitFall = {
    action,
    clip,
    dir,
    hit
  };
  return true;
}
function skTickHitFall(e, dt) {
  const f = e.hitFall,
    d = e.death,
    p = e.mesh.position;
  const span = f.span || .34,
    t = Wi.clamp(d.age / span, 0, 1);
  const stride = (e.run ? 4.7 : 3.60) * (1 - .50 * t) * dt;
  const x = p.x + f.dir.x * stride,
    z = p.z + f.dir.z * stride;
  if (!skRagSideBlocked(x, p.y + .54, z, .23) && Bn(p.x, p.y + .48, p.z, x, p.y + .48, z)) {
    p.x = x;
    p.z = z;
  }
  const action = f.action,
    duration = action.getClip().duration;
  action.paused = true;
  action.time = (f.clip === "Shot_and_Blown_Back" ? Wi.lerp(.215, .355, t) : Wi.lerp(.065, .295, t)) * duration;
  e.mixer.update(dt);
  if (t < 1) return;
  e.hitFall = null;
  e.ragdoll = skCreateRagdoll(e, {
    ...f.hit,
    afterClip: true
  });
  if (e.ragdoll) return;
  e.gruntDeathAction = action;
}
