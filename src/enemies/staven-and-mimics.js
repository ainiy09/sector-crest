// Ставни с защитой и Мимики, маскирующиеся на настоящих точках лута.
let skStavenShieldTemplate = null;
const skEquipmentLoads = [Jp(El.shield.ability.shieldModel).then(asset => {
  const bounds = new Xt().setFromObject(asset.scene);
  const height = bounds.max.y - bounds.min.y;
  if (!(height > 0)) throw new Error("Пустая модель щита Ставня");
  const wrapper = new $e();
  asset.scene.position.sub(bounds.getCenter(new L()));
  asset.scene.rotation.y = Math.PI / 2;
  wrapper.add(asset.scene);
  wrapper.scale.setScalar(El.shield.ability.shieldHeight / height);
  skStavenShieldTemplate = wrapper;
  for (const enemy of Ht) if (enemy.kind.equipmentRole === "staven-shield") skInitEquipmentVisual(enemy);
})];
function skPrepareEquipmentActor(asset, id) {
  skPrepareNewActor(asset, id);
  const model = zn.rigs[id],
    definition = El[id];
  if (definition.equipmentRole === "staven-shield") {
    const upper = model.clips[definition.animations.guard].clone();
    upper.name = "Sector_Guard";
    upper.tracks = upper.tracks.filter(track => !/(Hips|UpLeg|LeftLeg|RightLeg|Foot|Toe)/.test(track.name));
    model.clips[upper.name] = upper;
    const lower = model.clips.Walking.clone();
    lower.name = "Sector_GuardWalk";
    lower.tracks = lower.tracks.filter(track => /(Hips|UpLeg|LeftLeg|RightLeg|Foot|Toe)/.test(track.name));
    model.clips[lower.name] = lower;
  }
}
function skEquipmentGuarding(enemy) {
  return !enemy.crawl && enemy.guardUntil > st && (enemy.kind.equipmentRole !== "staven-shield" || enemy.shieldHP > 0);
}
function skEquipmentSpeed(enemy) {
  const role = enemy.kind.equipmentRole;
  let speed = enemy.speed;
  if (role === "staven-shield" && !enemy.crawl && !(enemy.shieldHP > 0)) speed = enemy.kind.ability.brokenSpeed * skDifficulty.speed;
  return skEquipmentGuarding(enemy) ? speed * enemy.kind.ability.guardSpeedMultiplier : speed;
}
function skEquipmentMelee(enemy) {
  if (enemy.kind.equipmentRole === "staven-shield" && !(enemy.shieldHP > 0)) return enemy.kind.animations.unshieldedMelee;
  return null;
}
function skEquipmentHit(enemy) {
  if (enemy.kind.equipmentRole === "mimic") {
    skRevealEquipmentMimic(enemy);
    return;
  }
  enemy.guardUntil = st + enemy.kind.ability.guardDuration;
}
function skEquipmentGuardHit(enemy, limit) {
  const guarding = skEquipmentGuarding(enemy);
  const headArmor = enemy.kind.equipmentRole === "staven-head";
  if (!headArmor && !guarding) return Infinity;
  const p = enemy.mesh.position,
    yaw = enemy.mesh.rotation.y;
  const forwardX = Math.sin(yaw),
    forwardZ = Math.cos(yaw);
  const toward = Zt.x * forwardX + Zt.z * forwardZ;
  if (toward >= -.16) return Infinity;
  const distance = ((p.x - nn.x) * forwardX + (p.z - nn.z) * forwardZ + .48) / toward;
  if (distance <= .02 || distance >= limit) return Infinity;
  const side = (nn.x + Zt.x * distance - p.x) * forwardZ - (nn.z + Zt.z * distance - p.z) * forwardX;
  const height = nn.y + Zt.y * distance - p.y;
  const width = headArmor ? .73 : .42;
  const lower = headArmor && !guarding ? .70 : .24;
  return Math.abs(side) <= width * enemy.widthScale && height >= enemy.height * lower && height <= enemy.height * 1.02 ? distance : Infinity;
}
function skInitEquipmentVisual(enemy) {
  if (enemy.kind.equipmentRole === "staven-shield") {
    if (!enemy.guardShield && enemy.shieldHP > 0 && skStavenShieldTemplate) {
      enemy.guardShield = skStavenShieldTemplate.clone(true);
      enemy.body.add(enemy.guardShield);
    }
    return;
  }
  if (enemy.kind.equipmentRole === "mimic") skRefreshMimicDecoy(enemy);
}
function skDropStavenShield(enemy, destroyed = false) {
  const shield = enemy.guardShield;
  enemy.shieldHP = 0;
  enemy.guardUntil = 0;
  if (!shield) return;
  enemy.mesh.updateWorldMatrix(true, true);
  shield.matrixWorld.decompose(shield.position, shield.quaternion, shield.scale);
  shield.removeFromParent();
  enemy.guardShield = null;
  if (destroyed) {
    for (let index = 0; index < 7; index++) {
      ns(kr, 48);
      const p = enemy.mesh.position;
      const chunk = fe(tt, p.x, p.y + 1, p.z, .12 + Math.random() * .1, .18, .07, skSpecialPaint.steel);
      kr.push({
        mesh: chunk,
        age: 0,
        vx: (Math.random() - .5) * 3,
        vz: (Math.random() - .5) * 3,
        vy: 1 + Math.random() * 2
      });
    }
  } else {
    tt.add(shield);
    ns(kr, 48);
    kr.push({
      mesh: shield,
      age: 0,
      vx: Math.sin(enemy.mesh.rotation.y) * .65,
      vz: Math.cos(enemy.mesh.rotation.y) * .65,
      vy: .6
    });
  }
}
function skInitMimicRig(enemy, model) {
  const root = Lp(model.scene);
  root.scale.setScalar(model.scale);
  enemy.body.add(root);
  let skin;
  root.traverse(node => {
    if (node.isSkinnedMesh) {
      skin = node;
      node.frustumCulled = false;
      node.userData.sectorSkin = true;
    }
  });
  const rest = new Map();
  root.traverse(node => {
    if (node.isBone) rest.set(node, {
      position: node.position.clone(),
      quaternion: node.quaternion.clone()
    });
  });
  root.updateWorldMatrix(true, true);
  const legs = enemy.kind.skeleton.legs.map((names, index) => {
    const bones = names.map(name => root.getObjectByName(name));
    if (bones.some(bone => !bone)) throw new Error(`У Мимика не найдена цепь ${names.join(", ")}`);
    return {
      bones,
      index,
      foot: root.worldToLocal(bones.at(-1).getWorldPosition(new L()))
    };
  });
  enemy.mimicRig = {
    rest,
    legs,
    jaws: enemy.kind.skeleton.jaws.map(name => root.getObjectByName(name))
  };
  enemy.gruntRig = {
    root,
    skin,
    model,
    removed: new Set(),
    action: null,
    name: "procedural-mimic"
  };
  enemy.mixer = new Do(root);
  enemy.parts.head = enemy.mimicRig.jaws[0];
  enemy.parts.armLeft = legs[0].bones[0];
  enemy.parts.armRight = legs[1].bones[0];
}
function skAnimateMimic(enemy, deadProgress = 0) {
  const rig = enemy.mimicRig,
    root = enemy.gruntRig.root;
  for (const [bone, rest] of rig.rest) {
    bone.position.copy(rest.position);
    bone.quaternion.copy(rest.quaternion);
  }
  const action = enemy.equipmentAction;
  const tuck = enemy.vault && !deadProgress ? Math.sin(Math.PI * Wi.clamp(enemy.vault.time / enemy.vault.duration, 0, 1)) : 0;
  const strike = action?.kind === "attack" ? Math.sin(Math.PI * Wi.clamp(action.time / action.duration, 0, 1)) : 0;
  const opening = action?.kind === "reveal" ? Wi.clamp(action.time / action.duration, 0, 1) : 1;
  root.scale.setScalar(enemy.gruntRig.model.scale * (action?.kind === "reveal" ? .5 + .5 * opening : 1));
  enemy.body.rotation.set(enemy.mesh.position.climb ? -.4 : deadProgress * 1.1 + strike * -.15, 0, Math.sin(enemy.gaitPhase) * .045 * enemy.motionWeight * (1 - deadProgress));
  enemy.body.position.y = -deadProgress * .12 + Math.sin(enemy.gaitPhase * 2) * .018 * enemy.motionWeight;
  root.updateWorldMatrix(true, true);
  for (const leg of rig.legs) {
    const phase = enemy.gaitPhase + (leg.index % 2 ? Math.PI : 0);
    const target = leg.foot.clone();
    target.z += Math.cos(phase) * .034 * enemy.motionWeight * (1 - deadProgress);
    target.y += Math.max(0, Math.sin(phase)) * .027 * enemy.motionWeight * (1 - deadProgress);
    target.x *= 1 - deadProgress * .28 - .18 * tuck;
    target.y += .045 * tuck;
    if (leg.index < 2) {
      target.z += strike * .045;
      target.y += strike * .035;
    }
    skSpiderLegPose(root, leg, root.localToWorld(target));
  }
  for (let index = 0; index < rig.jaws.length; index++) {
    const bone = rig.jaws[index],
      rest = rig.rest.get(bone);
    const bend = (index % 2 ? -1 : 1) * (.16 * strike - .23 * (1 - opening) - deadProgress * .12);
    bone.quaternion.copy(rest.quaternion).multiply(new jt().setFromAxisAngle(new L(1, 0, 0), bend));
  }
  root.updateWorldMatrix(true, true);
}
function skAnimateEquipmentActor(enemy, dt) {
  if (enemy.mimicRig) {
    skAnimateMimic(enemy);
    return;
  }
  const roles = enemy.kind.animations,
    p = enemy.mesh.position;
  const guarded = skEquipmentGuarding(enemy),
    carrying = enemy.shieldHP > 0;
  let name = roles.idle,
    loop = true,
    phase = null,
    rate = 1;
  if (enemy.vault) {
    const jump = enemy.vault;
    name = jump.climbType === "Jumping_Down" ? roles.drop : jump.climbType === "Back_Jump_inplace" ? roles.back : Math.hypot(jump.dx, jump.dz) > 2.7 && roles.longJump ? roles.longJump : roles.jump;
    loop = false;
    phase = .17 + .62 * Wi.clamp(jump.time / jump.duration, 0, 1);
  } else if (p.climb) {
    name = !carrying && roles.stairs ? roles.stairs : roles.ladder;
    rate = p.climb.target >= p.y ? 1 : -1;
  } else if (enemy.attack > 0 && enemy.gruntAttack) {
    name = enemy.gruntAttack.name;
    loop = false;
    phase = 1 - enemy.attack / enemy.attackMax;
  } else if (guarded && enemy.kind.equipmentRole === "staven-shield") {
    name = "Sector_Guard";
    if (!enemy.guardWalkAction) {
      enemy.guardWalkAction = enemy.mixer.clipAction(enemy.gruntRig.model.clips.Sector_GuardWalk);
      enemy.guardWalkAction.setLoop(2201, Infinity).play();
    }
    if (!enemy.guardWalkAction.isRunning()) enemy.guardWalkAction.play();
    enemy.guardWalkAction.enabled = true;
    enemy.guardWalkAction.setEffectiveTimeScale(Math.max(.12, enemy.animSpeed / 1.6));
    enemy.guardWalkAction.setEffectiveWeight(1);
    rate = .65;
  } else if (enemy.animSpeed > .15) {
    const running = enemy.kind.equipmentRole === "staven-head" || !carrying && !enemy.crawl;
    const options = running ? roles.run : roles.walk;
    name = options[Math.floor(enemy.phase * 10) % options.length];
    rate = Wi.clamp(enemy.animSpeed / (running ? 3.15 : 1.55), .28, 1.35);
  }
  if (enemy.guardWalkAction && name !== "Sector_Guard") enemy.guardWalkAction.stop();
  const action = skGruntAction(enemy, name, loop);
  if (!action) return;
  action.paused = phase !== null;
  if (phase !== null) action.time = Wi.clamp(phase, 0, .9999) * action.getClip().duration;else action.setEffectiveTimeScale(rate);
  enemy.body.rotation.set(enemy.crawl ? Math.PI * .40 : 0, 0, 0);
  enemy.body.position.y = enemy.crawl ? .16 : 0;
  enemy.mixer.update(dt);
  if (guarded && enemy.kind.equipmentRole === "staven-head") {
    const head = skGruntBone(enemy.gruntRig.root, "Head");
    const neck = skGruntBone(enemy.gruntRig.root, "Neck");
    if (neck) neck.rotateX(.32);
    if (head) head.rotateX(.54);
    enemy.gruntRig.root.updateWorldMatrix(true, true);
  }
}
function skUpdateEquipmentVisual(enemy, dt) {
  const shield = enemy.guardShield;
  if (shield) {
    const guarding = skEquipmentGuarding(enemy);
    const strike = enemy.attackKind === "melee" && enemy.attack > 0 && enemy.shieldHP > 0 ? Math.sin(Math.PI * (1 - enemy.attack / enemy.attackMax)) * .25 : 0;
    shield.position.set(guarding ? -.03 : -.47, enemy.height * .57, .28 + (guarding ? .22 : 0) + strike);
    shield.rotation.set(0, guarding ? 0 : -.32, guarding ? 0 : -.1);
    if (enemy.gruntRig && !enemy.mesh.position.climb) {
      const root = enemy.gruntRig.root;
      const bones = ["LeftArm", "LeftForeArm", "LeftHand"].map(name => skGruntBone(root, name));
      if (bones.every(Boolean)) {
        enemy.body.updateWorldMatrix(true, true);
        const target = enemy.body.localToWorld(new L(shield.position.x - .12, shield.position.y + .1, shield.position.z - .08));
        skSpiderLegPose(root, {
          bones
        }, target);
      }
    }
  }
  if (enemy.kind.equipmentRole === "mimic") {
    skRefreshMimicDecoy(enemy);
    if (enemy.mimicDecoy) {
      enemy.mimicDecoy.visible = enemy.disguised;
      enemy.mimicDecoy.rotation.y = st * .8;
      enemy.mimicDecoy.position.y = .715 + Math.sin(st * 2 + enemy.phase) * .06;
    }
  }
}
function skMimicCandidate(enemy) {
  const settings = enemy.kind.ability;
  return Vs.filter(pad => pad.loot?.kind === enemy.kind.lootKind && !pad.mimicOwner && Math.hypot(pad.x - O.x, pad.z - O.z) >= settings.seekMinDistance && Math.hypot(pad.x - O.x, pad.z - O.z) <= Math.min(settings.seekMaxDistance, settings.relocateDistance - .5)).sort((a, b) => Math.abs(Math.hypot(a.x - O.x, a.z - O.z) - 12) - Math.abs(Math.hypot(b.x - O.x, b.z - O.z) - 12))[0] || null;
}
function skReserveMimicPad(enemy, pad) {
  enemy.mimicPad = pad;
  pad.mimicOwner = enemy;
  enemy.intentTarget = {
    x: pad.x,
    y: pad.y,
    z: pad.z,
    upper: pad.y === Ke
  };
}
function skInitMimicState(enemy) {
  enemy.mimicState = "seek";
  const pad = skMimicCandidate(enemy);
  if (!pad) return;
  skReserveMimicPad(enemy, pad);
  enemy.mesh.position.set(pad.x, pad.y, pad.z);
  enemy.renderPos.copy(enemy.mesh.position);
  skConcealEquipmentMimic(enemy);
}
function skRefreshMimicDecoy(enemy) {
  const template = zn.pickups[enemy.kind.lootKind];
  if (!template || enemy.mimicDecoySource === template) return;
  enemy.mimicDecoy?.removeFromParent();
  enemy.mimicDecoy = template.clone(true);
  enemy.mimicDecoySource = template;
  enemy.mimicDecoy.visible = enemy.disguised;
  enemy.mesh.add(enemy.mimicDecoy);
}
function skConcealEquipmentMimic(enemy) {
  const pad = enemy.mimicPad;
  if (!pad || pad.mimicOwner !== enemy || pad.loot?.kind !== enemy.kind.lootKind) return;
  enemy.disguised = true;
  enemy.mimicState = "hidden";
  enemy.moveSpeed = 0;
  enemy.body.visible = false;
  pad.loot.display.visible = false;
  if (enemy.shadow) enemy.shadow.visible = false;
  skRefreshMimicDecoy(enemy);
  if (enemy.mimicDecoy) enemy.mimicDecoy.visible = true;
}
function skReleaseMimicPad(enemy) {
  const pad = enemy.mimicPad;
  if (pad?.mimicOwner === enemy) {
    if (pad.loot) pad.loot.display.visible = true;
    pad.mimicOwner = null;
  }
  enemy.mimicPad = null;
  enemy.intentTarget = null;
  enemy.disguised = false;
  if (enemy.mimicDecoy) enemy.mimicDecoy.visible = false;
  enemy.body.visible = true;
  if (enemy.mimicState === "hidden") enemy.mimicState = "seek";
}
function skRevealEquipmentMimic(enemy) {
  if (enemy.mimicState === "hunt" || enemy.mimicState === "reveal") return;
  skReleaseMimicPad(enemy);
  enemy.mimicState = "reveal";
  enemy.equipmentAction = {
    kind: "reveal",
    time: 0,
    duration: enemy.kind.ability.revealTime
  };
  enemy.moveSpeed = 0;
  vl(enemy, "attack");
}
function skEquipmentThink(enemy, dt, distance) {
  if (enemy.kind.equipmentRole !== "mimic") return false;
  const p = enemy.mesh.position,
    settings = enemy.kind.ability;
  if (enemy.equipmentAction) {
    const action = enemy.equipmentAction;
    enemy.moveSpeed = 0;
    if (enemy.freeze > 0) return true;
    action.time += dt;
    if (action.kind === "attack" && !action.hit && action.time >= settings.meleeContact) {
      action.hit = true;
      if (distance < settings.meleeRange + .15 && Math.abs(O.y - p.y) < .9 && Bn(p.x, p.y + .5, p.z, O.x, O.y + .7, O.z)) pl(Math.round(enemy.kind.meleeDamage * skDifficulty.damage));
    }
    if (action.time >= action.duration) {
      if (action.kind === "reveal") enemy.mimicState = "hunt";
      enemy.equipmentAction = null;
    }
    return true;
  }
  if (enemy.disguised) {
    const pad = enemy.mimicPad;
    if (!pad || pad.loot?.kind !== enemy.kind.lootKind || distance > settings.relocateDistance) {
      skReleaseMimicPad(enemy);
      enemy.mimicState = "seek";
    } else {
      enemy.moveSpeed = 0;
      if (distance <= settings.ambushRange && Math.abs(O.y - p.y) < 1 && Bn(p.x, p.y + .5, p.z, O.x, O.y + .8, O.z)) skRevealEquipmentMimic(enemy);
      return true;
    }
  }
  if (enemy.mimicState === "hunt" && distance > settings.relocateDistance && st - enemy.lastHit > 3) enemy.mimicState = "seek";
  if (enemy.mimicState === "hunt") {
    enemy.intentTarget = null;
    if (distance < settings.meleeRange && enemy.bite <= 0 && !enemy.crawl && !p.climb && Math.abs(O.y - p.y) < .9 && Bn(p.x, p.y + .5, p.z, O.x, O.y + .7, O.z)) {
      enemy.equipmentAction = {
        kind: "attack",
        time: 0,
        duration: settings.meleeDuration,
        hit: false
      };
      enemy.bite = 1.1;
      return true;
    }
    return false;
  }
  if (distance <= settings.ambushRange && Math.abs(O.y - p.y) < 1 && Bn(p.x, p.y + .5, p.z, O.x, O.y + .8, O.z)) {
    skRevealEquipmentMimic(enemy);
    return true;
  }
  if (enemy.mimicPad && (enemy.mimicPad.loot?.kind !== enemy.kind.lootKind || enemy.mimicPad.mimicOwner !== enemy)) skReleaseMimicPad(enemy);
  if (!enemy.mimicPad && st >= (enemy.mimicSearchAt || 0)) {
    enemy.mimicSearchAt = st + 1;
    const pad = skMimicCandidate(enemy);
    if (pad) skReserveMimicPad(enemy, pad);
  }
  const target = enemy.mimicPad;
  if (target) {
    enemy.intentTarget = {
      x: target.x,
      y: target.y,
      z: target.z,
      upper: target.y === Ke
    };
    if (Math.hypot(p.x - target.x, p.z - target.z) < .55 && Math.abs(p.y - target.y) < .2) {
      p.set(target.x, target.y, target.z);
      skConcealEquipmentMimic(enemy);
      return true;
    }
  } else {
    const length = Math.hypot(p.x - O.x, p.z - O.z) || 1;
    enemy.intentTarget = {
      x: O.x + (p.x - O.x) / length * settings.standoffDistance,
      y: O.y,
      z: O.z + (p.z - O.z) / length * settings.standoffDistance,
      upper: O.upper
    };
  }
  return false;
}
function skRetireEquipmentActor(enemy) {
  if (enemy.kind.equipmentRole === "mimic") {
    skReleaseMimicPad(enemy);
    enemy.equipmentAction = null;
    enemy.mimicDecoy?.removeFromParent();
  }
  if (enemy.kind.equipmentRole === "staven-shield") skDropStavenShield(enemy);
  enemy.guardWalkAction?.stop();
}
function skMimicCorpseTick(enemy, dt) {
  const death = enemy.death,
    p = enemy.mesh.position;
  if (death.drop && !death.touchdown) {
    death.vy -= 11.5 * dt;
    p.y = Math.max(death.floor + .02, p.y + death.vy * dt);
    death.touchdown = p.y <= death.floor + .021;
  }
  const t = Wi.clamp(death.age / .75, 0, 1);
  if (enemy.mimicRig) skAnimateMimic(enemy, t);else {
    enemy.body.rotation.x = t * 1.1;
    enemy.body.position.y = -t * .1;
  }
  death.stain.visible = !death.drop || death.touchdown;
  death.stain.scale.set(.3 + t * .3, 1, .25 + t * .25);
}
Promise.allSettled(skEquipmentLoads).then(results => {
  for (const result of results) if (result.status === "rejected") console.warn("Не удалось загрузить щит Ставня", result.reason);
});
