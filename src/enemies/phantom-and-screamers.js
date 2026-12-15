// Фантом, направленный Крикун и шестиногий Крикун поддержки.
const skSonicWaves = [];
const skSonicRingGeometry = new xr(.93, 1, 40);
const skSonicMaterial = new Tt({
  color: 0xc2eaff,
  transparent: true,
  opacity: .44,
  side: qt,
  depthWrite: false
});
const skRallyMaterial = new Tt({
  color: 0xb8db6b,
  transparent: true,
  opacity: .4,
  side: qt,
  depthWrite: false
});
function skAvailableMob(id) {
  const variants = El[id].spawnVariants || [id];
  const available = variants.filter(variant => !El[variant].maxAlive ||
    Ht.filter(enemy => enemy.hp > 0 && enemy.id === variant).length < El[variant].maxAlive);
  return available.length ? available[Math.floor(Math.random()*available.length)] : "grunt";
}
function skRallySpeed(enemy) {
  return enemy.rallyUntil > st ? enemy.rallyMultiplier : 1;
}
function skPrepareNewActor(asset, id) {
  const definition = El[id];
  const clips = Object.fromEntries(asset.animations.map(clip => [clip.name, clip]));
  const hips = skGruntBone(asset.scene, "Hips");
  for (const clip of Object.values(clips)) {
    const track = clip.tracks.find(track => /Hips\.position$/.test(track.name));
    if (!track) continue;
    const values = track.values;
    const startX = values[0],
      startZ = values[2],
      restY = hips.position.y;
    const death = definition.animations.death.includes(clip.name);
    const locomotion = [...definition.animations.walk, ...definition.animations.run].includes(clip.name);
    for (let index = 0; index < values.length; index += 3) {
      values[index] = death ? Wi.clamp(values[index] - startX, -.12, .12) : 0;
      values[index + 2] = death ? Wi.clamp(values[index + 2] - startZ, -.35, .35) : 0;
      if (!death) {
        const lower = clip.name === definition.animations.scream ? .42 : locomotion ? .13 : .20;
        values[index + 1] = Wi.clamp(values[index + 1], restY - lower, restY + .15);
      }
    }
  }
  if (definition.animations) {
    const idle = clips[definition.animations.walk[0]].clone();
    idle.name = "Sector_Idle";
    idle.duration = 2;
    for (const track of idle.tracks) {
      const first = Array.from(track.values.slice(0, track.getValueSize()));
      track.times = new Float32Array([0, 2]);
      track.values = new Float32Array([...first, ...first]);
    }
    clips.Sector_Idle = idle;
  }
  let skin;
  asset.scene.traverse(node => {
    if (node.isSkinnedMesh) {
      skin = node;
      node.frustumCulled = false;
      node.userData.sectorSkin = true;
    }
  });
  if (!skin) throw new Error(`У ${id} отсутствует скелетная модель`);
  zn.rigs[id] = {
    scene: asset.scene,
    clips,
    partition: skGruntPartition(skin),
    scale: definition.height / definition.modelHeight
  };
}
function skInitSpider(enemy, model) {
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
  enemy.gruntRig = {
    root,
    skin,
    model,
    removed: new Set(),
    action: null,
    name: "procedural-spider"
  };
  enemy.mixer = new Do(root);
  root.updateWorldMatrix(true, true);
  const rest = new Map();
  root.traverse(node => {
    if (node.isBone) rest.set(node, {
      position: node.position.clone(),
      quaternion: node.quaternion.clone()
    });
  });
  const legs = enemy.kind.skeleton.legs.map((names, index) => {
    const bones = names.map(name => root.getObjectByName(name));
    if (bones.some(bone => !bone)) throw new Error(`Не найдена цепь ног ${names.join(", ")}`);
    return {
      bones,
      index,
      foot: root.worldToLocal(bones[2].getWorldPosition(new L()))
    };
  });
  enemy.spiderRig = {
    rest,
    legs,
    head: enemy.kind.skeleton.head.map(name => root.getObjectByName(name))
  };
  enemy.parts.head = enemy.spiderRig.head[0];
  enemy.parts.armLeft = legs[2].bones[0];
  enemy.parts.armRight = legs[3].bones[0];
}
function skSpiderLegPose(root, leg, target) {
  const [hip, knee, tip] = leg.bones;
  const start = hip.getWorldPosition(new L());
  const joint = knee.getWorldPosition(new L());
  const end = tip.getWorldPosition(new L());
  const upper = start.distanceTo(joint),
    lower = joint.distanceTo(end);
  const line = target.clone().sub(start);
  const distance = Wi.clamp(line.length(), Math.abs(upper - lower) + .002, upper + lower - .002);
  line.normalize();
  const pole = joint.clone().sub(start);
  pole.addScaledVector(line, -pole.dot(line)).normalize();
  const along = (distance * distance + upper * upper - lower * lower) / (2 * distance);
  const bend = start.clone().addScaledVector(line, along).addScaledVector(pole, Math.sqrt(Math.max(0, upper * upper - along * along)));
  skMatriAim(root, hip, knee, bend);
  skMatriAim(root, knee, tip, target);
}
function skAnimateSpider(enemy) {
  const {
    root
  } = enemy.gruntRig;
  const rig = enemy.spiderRig;
  for (const [bone, rest] of rig.rest) {
    bone.position.copy(rest.position);
    bone.quaternion.copy(rest.quaternion);
  }
  const action = enemy.newAction;
  const tuck = enemy.vault ? Math.sin(Math.PI * Wi.clamp(enemy.vault.time / enemy.vault.duration, 0, 1)) : 0;
  const scream = action?.kind === "rally" ? Math.sin(Math.PI * action.time / action.duration) : 0;
  enemy.body.position.y = Math.sin(enemy.gaitPhase * 2) * .025 * enemy.motionWeight + scream * .035;
  enemy.body.rotation.set(scream * -.08, 0, Math.sin(enemy.gaitPhase) * .018 * enemy.motionWeight);
  root.updateWorldMatrix(true, true);
  for (const leg of rig.legs) {
    const phase = enemy.gaitPhase + ([0, 3, 4].includes(leg.index) ? 0 : Math.PI);
    const target = leg.foot.clone();
    target.y += .22 * tuck;
    target.x *= 1 - .20 * tuck;
    target.z += Math.cos(phase) * .16 * enemy.motionWeight;
    target.y += Math.max(0, Math.sin(phase)) * .13 * enemy.motionWeight;
    if (action?.kind === "spiderMelee" && action.variant < 2 && leg.index === action.variant + 2) {
      const reach = Math.sin(Math.PI * Wi.clamp(action.time / action.duration, 0, 1));
      target.y += .36 * reach;
      target.z += .48 * reach;
    }
    skSpiderLegPose(root, leg, root.localToWorld(target));
  }
  for (let index = 0; index < rig.head.length; index++) {
    const bone = rig.head[index],
      rest = rig.rest.get(bone);
    const strike = action?.kind === "spiderMelee" && action.variant === 2 ? Math.sin(Math.PI * Wi.clamp(action.time / action.duration, 0, 1)) * .42 : 0;
    bone.quaternion.copy(rest.quaternion).multiply(new jt().setFromAxisAngle(new L(1, 0, 0), scream * (.10 + index * .045) + strike + Math.sin(st * 2.7 + index) * .018));
  }
  root.updateWorldMatrix(true, true);
}
function skAnimateNewActor(enemy, dt) {
  if (enemy.spiderRig) {
    skAnimateSpider(enemy);
    return;
  }
  const roles = enemy.kind.animations;
  const p = enemy.mesh.position,
    action = enemy.newAction;
  let name = roles.idle,
    loop = true,
    phase = null,
    rate = 1;
  if (action) {
    loop = false;
    name = action.kind === "sonic" ? roles.scream : action.kind === "recover" ? roles.back : action.clip;
    phase = action.kind === "windup" ? .08 + .10 * action.time / action.duration : action.kind === "leap" ? .18 + .65 * action.time / action.duration : action.time / action.duration;
  } else if (enemy.vault) {
    const jump = enemy.vault;
    name = jump.climbType === "Jumping_Down" ? roles.drop : jump.climbType === "Back_Jump_inplace" ? roles.back : roles.jump;
    loop = false;
    phase = .17 + .62 * Wi.clamp(jump.time / jump.duration, 0, 1);
  } else if (enemy.ladderExitAt > st && roles.ladderFinish) {
    name = roles.ladderFinish;
    loop = false;
    phase = .68 + .31 * (1 - (enemy.ladderExitAt - st) / .52);
  } else if (p.climb) {
    name = roles.ladder || roles.stairs;
    rate = p.climb.target >= p.y ? 1.5 : -1.5;
  } else if (enemy.attack > 0 && enemy.gruntAttack) {
    name = enemy.gruntAttack.name;
    loop = false;
    phase = 1 - enemy.attack / enemy.attackMax;
  } else if (enemy.crawl) {
    name = roles.walk[0];
    rate = .35;
  } else if (enemy.animSpeed > .15) {
    const ramp = skRampAt(p.x, p.z, .12);
    const running = enemy.animSpeed > 2.2;
    const options = running ? roles.run : roles.walk;
    const choice = enemy.kind.behavior === "phantom" && running ? enemy.animSpeed > 4.1 ? 1 : 0 : Math.floor(enemy.phase * 10) % options.length;
    name = options[choice];
    rate = Wi.clamp(enemy.animSpeed / (running ? 4 : 1.55), .45, 1.6);
  }
  const clip = skGruntAction(enemy, name, loop);
  if (!clip) return;
  clip.paused = phase !== null;
  if (phase !== null) clip.time = Wi.clamp(phase, 0, .9999) * clip.getClip().duration;else clip.setEffectiveTimeScale(rate);
  enemy.body.rotation.set(0, 0, (enemy.hitSide || 1) * Math.max(0, enemy.hitEnd - st) * .4);
  enemy.body.position.y = 0;
  enemy.mixer.update(dt);
}
function skInitPhantomSmoke(enemy) {
  const group = new $e();
  for (let index = 0; index < 5; index++) {
    const puff = new je(skSplatPlane, skPhantomSmokeMaterial);
    puff.userData.liquidSplat = true;
    group.add(puff);
  }
  enemy.mesh.add(group);
  enemy.phantomSmoke = group;
  skUpdateNewActorVisual(enemy, 0);
}
const skPhantomSmokeCanvas = document.createElement("canvas");
skPhantomSmokeCanvas.width = skPhantomSmokeCanvas.height = 128;
{
  const ctx = skPhantomSmokeCanvas.getContext("2d");
  for (let index = 0; index < 17; index++) {
    const angle = index * 2.39996,
      spread = 16 + index % 4 * 5;
    const x = 64 + Math.sin(angle) * spread,
      y = 64 + Math.cos(angle) * spread;
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, 32);
    gradient.addColorStop(0, "rgba(9,8,13,.32)");
    gradient.addColorStop(.55, "rgba(14,12,19,.17)");
    gradient.addColorStop(1, "rgba(14,12,19,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);
  }
}
const skPhantomSmokeMap = new vs(skPhantomSmokeCanvas);
skPhantomSmokeMap.colorSpace = Mt;
const skPhantomSmokeMaterial = new Tt({
  map: skPhantomSmokeMap,
  transparent: true,
  opacity: .65,
  side: qt,
  depthWrite: false,
  toneMapped: false
});
function skUpdateNewActorVisual(enemy, dt) {
  if (!enemy.phantomSmoke) return;
  const p = enemy.mesh.position;
  const distant = Math.hypot(p.x - O.x, p.y - O.y, p.z - O.z) > enemy.kind.ability.revealDistance;
  enemy.smokeActive = distant;
  enemy.body.visible = !distant;
  if (enemy.shadow) enemy.shadow.visible = !distant;
  enemy.phantomSmoke.visible = distant;
  const inverse = enemy.mesh.getWorldQuaternion(new jt()).invert();
  for (let index = 0; index < enemy.phantomSmoke.children.length; index++) {
    const puff = enemy.phantomSmoke.children[index];
    puff.position.set(Math.sin(st * 1.1 + index) * .17, enemy.height * (.18 + index * .15), Math.cos(st + index) * .14);
    puff.quaternion.copy(inverse).multiply(At.quaternion);
    puff.rotateZ(st * .15 + index * 1.8);
    puff.scale.setScalar(.52 + Math.sin(st * 1.4 + index) * .07 + index * .045);
  }
}
function skSpawnSonicWave(enemy, rally = false) {
  while (skSonicWaves.length >= 12) {
    skSonicWaves.shift().mesh.removeFromParent();
  }
  const ability = enemy.kind.ability,
    p = enemy.mesh.position;
  const mesh = new $e();
  mesh.position.set(p.x, p.y + (rally ? .06 : enemy.height * .65), p.z);
  mesh.rotation.y = enemy.mesh.rotation.y;
  for (let index = 0; index < 3; index++) {
    const ring = new je(skSonicRingGeometry, rally ? skRallyMaterial : skSonicMaterial);
    if (rally) ring.rotation.x = -Math.PI / 2;
    mesh.add(ring);
  }
  tt.add(mesh);
  skSonicWaves.push({
    mesh,
    age: 0,
    life: .55,
    rally,
    range: rally ? ability.radius : ability.range,
    height: ability.verticalRange || .2,
    width: Math.tan((ability.halfAngle || 30) * Math.PI / 180)
  });
}
function skTickSonicWaves(dt) {
  for (let index = skSonicWaves.length - 1; index >= 0; index--) {
    const wave = skSonicWaves[index];
    wave.age += dt;
    if (wave.age >= wave.life) {
      wave.mesh.removeFromParent();
      skSonicWaves.splice(index, 1);
      continue;
    }
    for (let ringIndex = 0; ringIndex < wave.mesh.children.length; ringIndex++) {
      const ring = wave.mesh.children[ringIndex];
      const progress = Wi.clamp(wave.age / wave.life - ringIndex * .15, 0, 1);
      const distance = wave.range * progress;
      ring.visible = progress > 0;
      if (wave.rally) ring.scale.setScalar(Math.max(.02, distance));else {
        ring.position.z = distance;
        ring.scale.set(Math.max(.02, distance * wave.width), Math.max(.02, wave.height * progress), 1);
      }
    }
  }
}
function skResetSonicWaves() {
  for (const wave of skSonicWaves) wave.mesh.removeFromParent();
  skSonicWaves.length = 0;
}
function skSonicHit(enemy) {
  const p = enemy.mesh.position,
    ability = enemy.kind.ability;
  const dx = O.x - p.x,
    dz = O.z - p.z,
    distance = Math.hypot(dx, dz);
  const dot = distance < .001 ? 1 : (dx * Math.sin(enemy.mesh.rotation.y) + dz * Math.cos(enemy.mesh.rotation.y)) / distance;
  if (distance <= ability.range && Math.abs(O.y - p.y) <= ability.verticalRange && dot >= Math.cos(ability.halfAngle * Math.PI / 180) && Bn(p.x, p.y + enemy.height * .65, p.z, O.x, O.y + 1, O.z)) pl(Math.round(ability.damage * skDifficulty.damage));
  skSpawnSonicWave(enemy);
}
function skRallyTargets(enemy) {
  const p = enemy.mesh.position;
  return Ht.filter(other => other !== enemy && other.hp > 0 && other.mesh.position.distanceTo(p) <= enemy.kind.ability.radius && Bn(p.x, p.y + .7, p.z, other.mesh.position.x, other.mesh.position.y + .7, other.mesh.position.z));
}
function skRallyCast(enemy) {
  const ability = enemy.kind.ability;
  for (const target of skRallyTargets(enemy)) {
    target.rallyUntil = Math.max(target.rallyUntil || 0, st + ability.buffDuration);
    target.rallyMultiplier = Math.max(target.rallyMultiplier || 1, 1 + ability.speedBonus);
  }
  skSpawnSonicWave(enemy, true);
}
function skBeginPhantomLeap(enemy, distance) {
  const p = enemy.mesh.position,
    ability = enemy.kind.ability;
  const dx = O.x - p.x,
    dz = O.z - p.z;
  const options = enemy.kind.animations.lunge;
  const clip = options[Math.floor(Math.random() * options.length)];
  enemy.mesh.rotation.y = Math.atan2(dx, dz);
  enemy.newAction = {
    kind: "windup",
    time: 0,
    duration: ability.windup,
    clip,
    x: p.x,
    y: p.y,
    z: p.z,
    ux: dx / distance,
    uz: dz / distance,
    travel: Math.min(distance + .35, ability.jumpTravel),
    hit: false
  };
  enemy.ability = ability.cooldown;
  enemy.moveSpeed = 0;
  vl(enemy, "attack");
}
function skPhantomLeapTick(enemy, dt) {
  const action = enemy.newAction,
    ability = enemy.kind.ability,
    p = enemy.mesh.position;
  action.time += dt;
  if (action.kind === "windup") {
    enemy.moveSpeed = 0;
    if (action.time >= action.duration) {
      action.kind = "leap";
      action.time = 0;
      action.duration = ability.jumpDuration;
    }
    return true;
  }
  if (action.kind === "recover") {
    enemy.moveSpeed = 0;
    if (action.time >= action.duration) enemy.newAction = null;
    return true;
  }
  const progress = Wi.clamp(action.time / action.duration, 0, 1);
  const x = action.x + action.ux * action.travel * progress;
  const z = action.z + action.uz * action.travel * progress;
  const y = action.y + Math.sin(Math.PI * progress) * ability.jumpHeight;
  const steps = Math.max(1, Math.ceil(Math.hypot(x - p.x, z - p.z) / .15));
  const before = p.clone();
  let blocked = false;
  for (let step = 1; step <= steps; step++) {
    const t = step / steps,
      nx = Wi.lerp(before.x, x, t),
      ny = Wi.lerp(before.y, y, t),
      nz = Wi.lerp(before.z, z, t);
    if (!skVaultClear(nx, ny, nz, .34, enemy.height)) {
      blocked = true;
      break;
    }
    p.set(nx, ny, nz);
    if (!action.hit && Math.hypot(O.x - p.x, O.z - p.z) < .85 && Math.abs(O.y - p.y) < 1.25) {
      action.hit = true;
      pl(Math.round(ability.jumpDamage * skDifficulty.damage));
    }
  }
  enemy.moveSpeed = action.travel / action.duration;
  if (blocked || progress >= 1) {
    p.y = skFloor(p.x, p.z, p.y, false);
    enemy.newAction = {
      kind: "recover",
      time: 0,
      duration: ability.recovery
    };
    enemy.moveSpeed = 0;
    enemy.nav = null;
  }
  return true;
}
function skNewActorThink(enemy, dt, distance) {
  const behavior = enemy.kind.behavior;
  if (!behavior || enemy.crawl || enemy.mesh.position.climb || enemy.vault) return false;
  const p = enemy.mesh.position,
    ability = enemy.kind.ability;
  if (behavior === "phantom" && enemy.newAction) return skPhantomLeapTick(enemy, dt);
  if (enemy.newAction) {
    const action = enemy.newAction;
    enemy.moveSpeed = 0;
    if (enemy.freeze > 0) return true;
    if (enemy.flinch > 0) {
      enemy.newAction = null;
      return true;
    }
    action.time += dt;
    if (!action.fired && action.time >= action.contact) {
      action.fired = true;
      if (action.kind === "sonic") skSonicHit(enemy);else if (action.kind === "rally") skRallyCast(enemy);else if (distance < ability.meleeRange && Math.abs(O.y - p.y) < .9 && Bn(p.x, p.y + .6, p.z, O.x, O.y + 1, O.z)) pl(Math.round(enemy.kind.meleeDamage * skDifficulty.damage));
    }
    if (action.time >= action.duration) enemy.newAction = null;
    return true;
  }
  if (enemy.freeze > 0 || enemy.flinch > 0) return false;
  const visible = Bn(p.x, p.y + enemy.height * .65, p.z, O.x, O.y + 1, O.z);
  if (behavior === "phantom") {
    if (enemy.ability <= 0 && distance >= ability.jumpMinRange && distance <= ability.jumpRange && Math.abs(O.y - p.y) < .75 && visible) {
      skBeginPhantomLeap(enemy, distance);
      return true;
    }
  } else if (behavior === "sonic") {
    if (enemy.ability <= 0 && distance >= ability.triggerMinRange && distance <= ability.triggerMaxRange && Math.abs(O.y - p.y) <= ability.verticalRange && visible) {
      enemy.mesh.rotation.y = Math.atan2(O.x - p.x, O.z - p.z);
      enemy.newAction = {
        kind: "sonic",
        time: 0,
        duration: ability.duration,
        contact: ability.contact,
        fired: false
      };
      enemy.ability = ability.cooldown;
      enemy.moveSpeed = 0;
      vl(enemy, "attack");
      return true;
    }
  } else {
    if (distance < ability.meleeRange && Math.abs(O.y - p.y) < .9 && visible && enemy.bite <= 0) {
      enemy.newAction = {
        kind: "spiderMelee",
        time: 0,
        duration: ability.meleeDuration,
        contact: ability.meleeContact,
        fired: false,
        variant: Math.floor(Math.random() * 3)
      };
      enemy.bite = 1.3;
      enemy.moveSpeed = 0;
      vl(enemy, "attack");
      return true;
    }
    if (enemy.ability <= 0 && skRallyTargets(enemy).length >= ability.minAllies) {
      enemy.newAction = {
        kind: "rally",
        time: 0,
        duration: ability.duration,
        contact: ability.contact,
        fired: false
      };
      enemy.ability = ability.cooldown;
      enemy.moveSpeed = 0;
      vl(enemy, "attack");
      return true;
    }
  }
  return false;
}
function skRetireNewActor(enemy) {
  if (enemy.phantomSmoke) {
    enemy.phantomSmoke.visible = false;
    enemy.body.visible = true;
    enemy.smokeActive = false;
  }
  const action = enemy.newAction;
  if (action?.kind === "leap") {
    const ability = enemy.kind.ability;
    enemy.vault = {
      time: action.time,
      duration: action.duration,
      dx: action.ux * action.travel,
      dz: action.uz * action.travel,
      velocity: Math.cos(Math.PI * action.time / action.duration) * Math.PI * ability.jumpHeight / action.duration + 11.5 * action.time
    };
  }
  enemy.newAction = null;
}
function skStartNewDeath(enemy, hit) {
  if (!enemy.kind.animations || !enemy.gruntRig || !enemy.mixer) return false;
  const names = enemy.kind.animations.death;
  const clip = names[hit?.part === "head" ? names.length - 1 : Math.floor(Math.random() * names.length)];
  const action = skGruntAction(enemy, clip, false);
  enemy.hitFall = {
    action,
    clip,
    span: .55,
    dir: new L(hit?.direction?.x || 0, 0, hit?.direction?.z || 0).normalize(),
    hit: {
      ...hit,
      direction: hit?.direction || new L(0, 0, 1)
    }
  };
  return true;
}
function skSupportDeathBurst(enemy) {
  const p = enemy.mesh.position;
  skLiquidSpray("blood", p.x, p.y + enemy.height * .4, p.z, null, 1.6, 12);
  for (let index = 0; index < 5; index++) {
    const angle = index * 2.39996;
    skBloodGroundMark(p.x + Math.sin(angle) * .55, skFloor(p.x, p.z, p.y, false), p.z + Math.cos(angle) * .55, .65);
  }
  enemy.gibbed = true;
}
