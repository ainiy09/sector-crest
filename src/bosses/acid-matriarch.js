// Обе фазы Матриарха, кислота и анимация второго скелета.
const skMatriAbility = skContent.enemies.venom.ability;
const skMatriPhase = e => e.matriPhase2 ? skMatriAbility.phase2 : skMatriAbility.phase1;
const skMatriFields = [];
let skMatriMistMat;
function skMatriAlive(e) {
  return e.id === "venom" && e.isBoss;
}
function skResetMatriFields() {
  for (const f of skMatriFields) f.mesh.removeFromParent();
  skMatriFields.length = 0;
}
function skMatriField(x, y, z, radius, seconds, cloud = false) {
  skMatriMistMat ??= new Tt({
    color: 0x7fbb52,
    transparent: true,
    opacity: .20,
    depthWrite: false
  });
  const mesh = new $e();
  mesh.position.set(x, y + .035, z);
  tt.add(mesh);
  const stains = new $e();
  const center = skGroundSplat("acid");
  center.scale.set(radius * .84, 1, radius * .84);
  stains.add(center);
  for (let index = 0; index < 5; index++) {
    const angle = index * Math.PI * 2 / 5 + Math.random() * .25;
    const patch = skGroundSplat("acid");
    patch.position.set(Math.sin(angle) * radius * .48, .001 * (index + 1), Math.cos(angle) * radius * .48);
    patch.scale.set(radius * .47, 1, radius * .47);
    stains.add(patch);
  }
  mesh.add(stains);
  if (cloud) {
    for (let k = 0; k < 8; k++) {
      const a = k * 2.39996,
        r = .26 + k % 3 * .17;
      const puff = new je(Al, skMatriMistMat);
      puff.position.set(Math.sin(a) * radius * r, .56 + k % 3 * .58, Math.cos(a) * radius * r);
      puff.scale.set(radius * .49, .66 + k % 2 * .24, radius * .49);
      mesh.add(puff);
    }
  }
  skMatriFields.push({
    mesh,
    x,
    y,
    z,
    radius,
    seconds,
    age: 0,
    tick: 0,
    cloud
  });
}
function skMatriFieldsTick(dt) {
  for (let k = skMatriFields.length - 1; k >= 0; k--) {
    const f = skMatriFields[k];
    f.age += dt;
    if (f.age >= f.seconds) {
      f.mesh.removeFromParent();
      skMatriFields.splice(k, 1);
      continue;
    }
    const fade = Math.min(1, f.age / .18, (f.seconds - f.age) / .55);
    f.mesh.scale.setScalar(.97 + .03 * fade);
    if (f.cloud) for (let j = 1; j < f.mesh.children.length; j++) {
      f.mesh.children[j].position.y = .56 + (j - 1) % 3 * .58 + Math.sin(f.age * 1.15 + j) * .11;
      f.mesh.children[j].rotation.y = f.age * .10 + j;
    }
    f.tick -= dt;
    if (f.tick <= 0) {
      f.tick = .5;
      const vertical = f.cloud ? O.y + 1.5 >= f.y + .05 && O.y < f.y + 2.6 : Math.abs(O.y - f.y) < .46;
      if (ht === "play" && vertical && Math.hypot(O.x - f.x, O.z - f.z) < f.radius && Bn(f.x, f.y + .45, f.z, O.x, f.y + .45, O.z)) pl(Math.round((f.cloud ? skMatriAbility.death.tickDamage : skMatriAbility.transition.tickDamage) * skDifficulty.damage));
    }
  }
}
function skMatriExplode(e, transition) {
  const p = e.mesh.position,
    settings = transition ? skMatriAbility.transition : skMatriAbility.death,
    r = settings.radius;
  skLiquidSpray("acid", p.x, p.y + .6, p.z, null, r * .60, 9);
  ri(57, .48, .17, "sawtooth", 25);
  if (ht === "play" && Math.hypot(O.x - p.x, O.z - p.z) < r && Math.abs(O.y - p.y) < 2.4 && Bn(p.x, p.y + .56, p.z, O.x, O.y + .8, O.z)) pl(Math.round(settings.blastDamage * skDifficulty.damage));
  skMatriField(p.x, skFloor(p.x, p.z, p.y, false), p.z, r, settings.duration, !transition);
}
function skMatriTransition(e) {
  if (e.matriPhase2) return;
  e.matriPhase2 = true;
  e.spitAt = 0;
  e.gruntHitAt = 0;
  e.matriAction = {
    kind: "morph",
    time: 0
  };
  e.moveSpeed = 0;
  skMatriExplode(e, true);
  e.ability = .95;
  e.bite = .95;
  if (e.visualReady && !e.detached) {
    skDropModel(e, true);
    skEnsureModel(e, true);
  }
}
function skInitMatri2(e, model) {
  const root = Lp(model.scene);
  root.scale.setScalar(model.scale);
  e.body.add(root);
  let skin;
  root.traverse(n => {
    if (n.isSkinnedMesh) {
      skin = n;
      n.frustumCulled = false;
      n.userData.sectorSkin = true;
    }
  });
  e.gruntRig = {
    root,
    skin,
    model,
    removed: new Set(),
    flightJoints: null
  };
  e.parts = {
    head: root.getObjectByName("Bone_050"),
    armLeft: root.getObjectByName("Bone_045"),
    armRight: root.getObjectByName("Bone_049"),
    legLeft: root.getObjectByName("Bone_007"),
    legRight: root.getObjectByName("Bone_011")
  };
  e.matriRest = new Map();
  root.traverse(n => {
    if (n.isBone) e.matriRest.set(n, {
      p: n.position.clone(),
      q: n.quaternion.clone()
    });
  });
  e.matriLegs = [["045", "044", "043", "042"], ["049", "048", "047", "046"], ["007", "006", "005", "004"], ["011", "010", "009", "008"]].map((names, k) => {
    const bones = names.map(n => root.getObjectByName("Bone_" + n));
    root.updateWorldMatrix(true, true);
    return {
      bones,
      index: k,
      foot: root.worldToLocal(bones[3].getWorldPosition(new L())),
      upper: root.worldToLocal(bones[0].getWorldPosition(new L()))
    };
  });
  e.matriAimBones = ["050", "078", "086", "085"].map(n => root.getObjectByName("Bone_" + n));
}
const skMatriTarget = new L(),
  skMatriNow = new L(),
  skMatriDir = new L(),
  skMatriAxis = new L(),
  skMatriQuat = new jt(),
  skMatriParent = new jt();
function skMatriAim(root, a, b, target) {
  const from = a.getWorldPosition(skMatriNow);
  skMatriDir.copy(target).sub(from).normalize();
  skMatriAxis.copy(b.getWorldPosition(skMatriTarget)).sub(from).normalize();
  const original = a.getWorldQuaternion(skMatriQuat);
  const delta = new jt().setFromUnitVectors(skMatriAxis, skMatriDir);
  a.quaternion.copy(a.parent.getWorldQuaternion(skMatriParent).invert().multiply(delta.multiply(original)));
  a.updateWorldMatrix(false, true);
}
function skMatriLegIK(root, leg, target, knee) {
  const [a, b, c, foot] = leg.bones;
  const start = a.getWorldPosition(new L()),
    joint = b.getWorldPosition(new L()),
    end = foot.getWorldPosition(new L());
  const l1 = start.distanceTo(joint),
    l2 = joint.distanceTo(end);
  const line = target.clone().sub(start),
    d = Wi.clamp(line.length(), Math.abs(l1 - l2) + .005, l1 + l2 - .005);
  line.normalize();
  const pole = knee.clone().sub(start).addScaledVector(line, -knee.clone().sub(start).dot(line)).normalize();
  const along = (d * d + l1 * l1 - l2 * l2) / (2 * d);
  const mid = start.clone().addScaledVector(line, along).addScaledVector(pole, Math.sqrt(Math.max(0, l1 * l1 - along * along)));
  skMatriAim(root, a, b, mid);
  skMatriAim(root, b, foot, target);
}
function skAnimateMatri2(e, deadTime = null) {
  const rig = e.gruntRig;
  if (!e.matriRest || !rig) return;
  const root = rig.root;
  for (const [bone, rest] of e.matriRest) {
    bone.position.copy(rest.p);
    bone.quaternion.copy(rest.q);
  }
  const tuck = e.vault && deadTime === null ? Math.sin(Math.PI * Wi.clamp(e.vault.time / e.vault.duration, 0, 1)) : 0;
  const dying = deadTime !== null,
    collapse = dying ? Wi.clamp(deadTime / 1.2, 0, 1) : 0;
  e.body.rotation.set(dying ? collapse * .43 : Math.sin(e.gaitPhase * .5) * .026, 0, dying ? collapse * .075 : Math.cos(e.gaitPhase) * .024 * e.motionWeight);
  e.body.position.y = dying ? -.70 * collapse : Math.sin(e.gaitPhase * 2) * .036 * e.motionWeight;
  root.updateWorldMatrix(true, true);
  for (const leg of e.matriLegs) {
    const front = leg.index < 2,
      side = leg.index % 2 ? 1 : -1,
      phase = e.gaitPhase + (leg.index === 0 || leg.index === 3 ? 0 : Math.PI);
    const reach = leg.foot.clone(),
      moving = e.motionWeight;
    if (!dying) {
      reach.y += .30 * tuck;
      reach.x *= 1 - .14 * tuck;
      reach.z += Math.cos(phase) * moving * .27;
      reach.y += Math.max(0, Math.sin(phase)) * moving * .18;
      if (e.matriAction?.kind === "melee" && leg.index === 1) {
        const t = e.matriAction.time / .85,
          hit = Math.sin(Math.min(1, t) * Math.PI);
        reach.y += hit * .58;
        reach.z += hit * .69;
      }
      if (e.matriAction?.kind === "spray") reach.x += side * .045 * Math.sin(e.matriAction.time * 7);
    }
    const target = root.localToWorld(reach),
      knee = root.localToWorld(leg.upper.clone().add(new L(side * .50, -.34, front ? .31 : -.39)));
    skMatriLegIK(root, leg, target, knee);
  }
  for (let k = 0; k < e.matriAimBones.length; k++) {
    const bone = e.matriAimBones[k];
    if (!bone) continue;
    const rest = e.matriRest.get(bone);
    bone.quaternion.copy(rest.q).multiply(skMatriQuat.setFromAxisAngle(skMatriAxis.set(1, 0, 0), dying ? collapse * .25 : Math.sin(st * 2.2 + k) * .026 + (e.matriAction?.kind === "spray" ? .075 : 0)));
  }
  root.updateWorldMatrix(true, true);
}
function skMatriMouth(e, index) {
  const root = e.gruntRig?.root;
  const out = new L();
  if (root && e.matriPhase2) {
    if (index < 2) {
      const b = root.getObjectByName(index === 0 ? "Bone_080" : "Bone_083");
      if (b) return b.getWorldPosition(out);
    }
    const point = [[-.80, 2.10, -.58], [.72, 2.12, -.62], [-.42, 2.38, -.72], [.34, 2.42, -.75]][index - 2];
    if (point) return root.localToWorld(out.set(...point));
  }
  if (root) {
    const head = skGruntBone(root, "Head");
    if (head) return head.localToWorld(out.copy(e.matriNozzle || new L(0, .39, .39)));
  }
  const p = e.mesh.position;
  return out.set(p.x, p.y + e.height * .88, p.z);
}
function skMatriSpray(e) {
  const phase2 = e.matriPhase2,
    count = skMatriPhase(e).projectiles,
    speed = phase2 ? 24 : 18;
  e.mesh.updateWorldMatrix(true, true);
  for (let k = 0; k < count; k++) {
    const mouth = skMatriMouth(e, phase2 ? k : 0),
      dx = O.x - mouth.x,
      dz = O.z - mouth.z,
      flight = Wi.clamp(Math.hypot(dx, dz) / speed, .24, phase2 ? 1.40 : .95);
    const yaw = (k - (count - 1) * .5) * (phase2 ? .055 : .115),
      s = Math.sin(yaw),
      c = Math.cos(yaw);
    const vx = (dx * c - dz * s) / flight,
      vz = (dx * s + dz * c) / flight,
      vy = (O.y + .65 - mouth.y) / flight + 5.5 * flight;
    _m("acid", mouth.x, mouth.y, mouth.z, vx, vy, vz, skMatriPhase(e).spitDamage);
    Or.at(-1).life = phase2 ? 2.45 : 1.75;
    uM(mouth.x, mouth.y, mouth.z, vx, vy, vz);
  }
  vl(e, "attack");
}
function skMatriThink(e, dt, d) {
  if (!skMatriAlive(e)) return false;
  if (e.enraged && !e.matriPhase2) skMatriTransition(e);
  const p = e.mesh.position,
    a = e.matriAction;
  if (a) {
    a.time += dt;
    e.moveSpeed = 0;
    if (a.kind === "spray") {
      if (a.time < .54) skFaceArmor(e, O.x - p.x, O.z - p.z, dt);
      if (!a.fired && a.time >= .60) {
        a.fired = true;
        skMatriSpray(e);
      }
      if (a.time >= (e.matriPhase2 ? .97 : 1.10)) e.matriAction = null;
    } else if (a.kind === "melee") {
      if (a.time < .24) skFaceArmor(e, O.x - p.x, O.z - p.z, dt);
      if (!a.fired && a.time >= .42) {
        a.fired = true;
        if (d < (e.matriPhase2 ? 2.8 : 2.55) && Math.abs(p.y - O.y) < 1.02 && Bn(p.x, p.y + 1.1, p.z, O.x, O.y + 1, O.z)) pl(Math.round(skMatriPhase(e).meleeDamage * skDifficulty.damage));
      }
      if (a.time > .85) e.matriAction = null;
    } else if (a.time >= .80) e.matriAction = null;
    return true;
  }
  if (p.climb || e.vault) return false;
  const see = Math.abs(O.y - p.y) < 5 && Bn(p.x, p.y + e.height * .72, p.z, O.x, O.y + .85, O.z);
  if (!see) return false;
  if (d < 2.35 && Math.abs(p.y - O.y) < .9) {
    e.moveSpeed = 0;
    if (e.bite <= 0) {
      e.bite = e.matriPhase2 ? 1.15 : 1.40;
      e.matriAction = {
        kind: "melee",
        time: 0,
        fired: false
      };
      vl(e, "attack");
    }
    return true;
  }
  const attack = skMatriPhase(e);
  if (d <= attack.range && e.ability <= 0) {
    e.ability = attack.interval;
    e.matriAction = {
      kind: "spray",
      time: 0,
      fired: false
    };
    e.moveSpeed = 0;
    ri(128, .28, .08, "sawtooth", 60);
    return true;
  }
  return false;
}
function skMatriDeathTick(e, dt) {
  const d = e.death,
    t = Wi.clamp(d.age / 1.2, 0, 1),
    p = e.mesh.position;
  if (e.matriPhase2 && e.matriRest) skAnimateMatri2(e, d.age);else if (e.matriFallAction) {
    e.matriFallAction.paused = true;
    e.matriFallAction.time = t * (e.matriFallAction.getClip().duration - .00001);
    e.mixer.update(dt);
  } else {
    e.body.rotation.x = t * 1.4;
    e.body.position.y = .12 * t;
  }
  if (!e.matriDeadBurst && t >= 1) {
    e.matriDeadBurst = true;
    skMatriExplode(e, false);
    e.body.visible = false;
    d.stain.visible = true;
  }
  d.stain.scale.set(.4 + .70 * t, 1, .35 + .60 * t);
}
