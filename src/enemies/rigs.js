// Клипы скелетных моделей и управление анимацией.
const skGruntBones = {
  head: "Head",
  armLeft: "LeftArm",
  armRight: "RightArm",
  legLeft: "LeftUpLeg",
  legRight: "RightUpLeg"
};
function skGruntBone(root, name) {
  return root.getObjectByName("mixamorig" + name) || root.getObjectByName("mixamorig:" + name);
}
function skGruntPartition(mesh, flying = false) {
  const g = mesh.geometry,
    idx = g.index.array,
    joints = g.attributes.skinIndex,
    weights = g.attributes.skinWeight;
  const keys = flying ? ["wingLeft", "wingRight"] : ["head", "armLeft", "armRight", "legLeft", "legRight"];
  const bones = mesh.skeleton.bones.map(b => {
    const name = b.name.replace(/^mixamorig:?/, "");
    if (flying) {
      const code = Number(name.split("_").at(-1));
      if (code >= 10 && code <= 16 || code === 1 || code === 2) return 2;
      if (code >= 17 && code <= 23 || code === 3 || code === 4) return 1;
      return 0;
    }
    if (/^head/i.test(name)) return 1;
    if (/^Left(ForeArm|Arm|Hand)/.test(name)) return 2;
    if (/^Right(ForeArm|Arm|Hand)/.test(name)) return 3;
    if (/^Left(UpLeg|Leg|Foot|Toe)/.test(name)) return 4;
    if (/^Right(UpLeg|Leg|Foot|Toe)/.test(name)) return 5;
    return 0;
  });
  const out = new Map([["body", []], ...keys.map(k => [k, []])]);
  const scores = new Float32Array(6);
  for (let i = 0; i < idx.length; i += 3) {
    scores.fill(0);
    for (let k = 0; k < 3; k++) {
      const j = idx[i + k],
        ids = [joints.getX(j), joints.getY(j), joints.getZ(j), joints.getW(j)];
      const wt = [weights.getX(j), weights.getY(j), weights.getZ(j), weights.getW(j)];
      for (let c = 0; c < 4; c++) scores[bones[ids[c]] ?? 0] += wt[c];
    }
    let best = 0;
    for (let x = 1; x < 6; x++) if (scores[x] > scores[best]) best = x;
    out.get(best ? keys[best - 1] : "body").push(idx[i], idx[i + 1], idx[i + 2]);
  }
  return out;
}
function skPrepareGrunt(asset, id = "grunt") {
  const clips = Object.fromEntries(asset.animations.map(clip => [clip.name, clip]));
  for (const [name, clip] of Object.entries(clips)) {
    const track = clip.tracks.find(t => /Hips\.position$/.test(t.name));
    if (!track) continue;
    const v = track.values,
      ax = v[0],
      az = v[2];
    const jump = name === "Regular_Jump" || name === "Back_Jump_inplace";
    const drop = name === "Jumping_Down",
      dead = ["Knock_Down_1", "Shot_and_Blown_Back", "Dead"].includes(name);
    const ascent = ["Fast_Ladder_Climb", "Slow_Ladder_Climb", "Fast_Stair_Climb", "Ladder_Climb_Finish"].includes(name);
    const vault = ["Jump_Over_Obstacle_2", "Run_and_Jump", "Jump_with_Arms_Open"].includes(name),
      base = v[1],
      endY = v[v.length - 2];
    for (let j = 0; j < v.length; j += 3) {
      if (dead) {
        v[j] = Wi.clamp(v[j] - ax, -.12, .12);
        v[j + 2] = .34 * Math.tanh((v[j + 2] - az) * .72);
      } else if (name === "Crouch_Walk_Left_with_Torch_inplace") {
        v[j] = (v[j] - ax) * .15;
        v[j + 2] = (v[j + 2] - az) * .15;
      } else if (name === "Shot_and_Slow_Fall_Backward") {
        v[j] = Wi.clamp((v[j] - ax) * .12, -.07, .07);
        v[j + 2] = Wi.clamp((v[j + 2] - az) * .12, -.15, .15);
      } else if (jump || drop || vault) {
        v[j] = 0;
        v[j + 2] = 0;
      } else if (ascent) {
        v[j] = (v[j] - ax) * .32;
        v[j + 2] = (v[j + 2] - az) * .22;
        v[j + 1] = 1.01 + (v[j + 1] - Wi.lerp(base, endY, track.times[j / 3] / clip.duration)) * .66;
      } else if (["Attack", "Left_Hook_from_Guard", "Boxing_Guard_Right_Straight_Kick", "Spartan_Kick", "Step_in_High_Kick", "Charged_Upward_Slash", "Skill_01"].includes(name)) {
        v[j] = Wi.clamp(v[j] - ax, -.10, .10);
        v[j + 2] = Wi.clamp((v[j + 2] - az) * .45, -.08, .19);
      }
      if (jump || vault) v[j + 1] = Math.min(v[j + 1], id === "armor" ? 1.62 : 1.025);
      if (drop) v[j + 1] -= Wi.clamp((1.60 - track.times[j / 3]) / .36, 0, 1) * .84;
    }
  }
  let skin;
  asset.scene.traverse(n => {
    if (n.isSkinnedMesh) {
      skin = n;
      n.frustumCulled = false;
      n.userData.sectorSkin = true;
    }
  });
  if (!skin || id !== "biohead" && id !== "venom2" && (!clips.Walking || !clips.Running)) return;
  const model = {
    scene: asset.scene,
    clips,
    partition: skGruntPartition(skin, id === "biohead"),
    scale: (id === "venom2" ? El.venom : El[id]).height / (id === "venom2" ? El.venom : El[id]).modelHeight
  };
  zn.rigs[id] = model;
  if (id === "grunt") zn.gruntRig = model;
}
function skInitGruntRig(e, model) {
  if (e.kind.shovnikRole === "bug") { skInitShovnikBug(e,model); return; }
  if (e.kind.equipmentRole === "mimic") {
    skInitMimicRig(e,model);
    return;
  }
  if (e.kind.rigMode === "spider") {
    skInitSpider(e,model);
    return;
  }
  const root = Lp(model.scene);
  root.scale.setScalar(model.scale);
  e.body.add(root);
  let skin;
  root.traverse(n => {
    if (n.isSkinnedMesh) skin = n;
  });
  for (const [key, name] of Object.entries(skGruntBones)) e.parts[key] = skGruntBone(root, name);
  e.gruntRig = {
    root,
    skin,
    model,
    removed: new Set(),
    action: null,
    name: ""
  };
  if (e.kind.headless) e.parts.head = null;
  if (e.flying) {
    skSetupFlyer(e);
    return;
  }
  e.mixer = new Do(root);
  skGruntAction(e, "Sector_Idle", true);
  if (e.id === "venom") {
    root.updateWorldMatrix(true, true);
    const head = skGruntBone(root, "Head");
    e.matriNozzle = head.worldToLocal(root.localToWorld(new L(0, 2.91, .37)));
  }
}
function skGruntAction(e, name, loop, phase = 0) {
  const rig = e.gruntRig,
    clip = rig.model.clips[name];
  if (rig.name === name && rig.action) return rig.action;
  if (!clip) return null;
  const previous = rig.action,
    action = e.mixer.clipAction(clip);
  if (action.isRunning()) action.stop();
  action.reset().setLoop(loop ? 2201 : 2200, loop ? Infinity : 1);
  action.clampWhenFinished = !loop;
  action.time = phase * clip.duration;
  action.setEffectiveTimeScale(1).setEffectiveWeight(1).play();
  if (previous && previous !== action) {
    previous.fadeOut(.105);
    action.fadeIn(.105);
  }
  rig.action = action;
  rig.name = name;
  return action;
}
const skGruntMelee = [{
  name: "Attack",
  length: .80,
  contact: .35
}, {
  name: "Left_Hook_from_Guard",
  length: .63,
  contact: .29
}, {
  name: "Boxing_Guard_Right_Straight_Kick",
  length: .74,
  contact: .38
}];
function skGruntAnimate(e, dt) {
  if (e.kind.shovnikRole) { skAnimateShovnik(e,dt); return; }
  if (e.kind.equipmentRole) {
    skAnimateEquipmentActor(e,dt);
    return;
  }
  if (e.kind.behavior) {
    skAnimateNewActor(e,dt);
    return;
  }
  if (e.matriPhase2 && e.matriRest) {
    skAnimateMatri2(e);
    return;
  }
  const p = e.mesh.position,
    rig = e.gruntRig;
  let name,
    loop = true,
    rate = 1,
    phase = null;
  if (e.id === "venom" && e.matriAction) {
    const a = e.matriAction;
    if (a.kind === "spray") {
      name = "Crouch_Walk_Left_with_Torch_inplace";
      loop = false;
      phase = .10 + .72 * Wi.clamp(a.time / 1.1, 0, 1);
    } else if (a.kind === "melee") {
      name = "Boxing_Guard_Right_Straight_Kick";
      loop = false;
      phase = a.time / .85;
    } else name = "Sector_Idle";
  } else if (e.id === "armor" && e.armorMove) {
    const m = e.armorMove;
    if (m.kind === "slam") {
      name = "Sector_RightSlam";
      loop = false;
      phase = m.time / 1.27;
    } else if (m.kind === "melee") {
      name = "Sector_RightPunch";
      loop = false;
      phase = m.time / .85;
    } else {
      name = "Sector_Charge";
      rate = 1.63;
      if (m.kind === "chargeWindup") phase = .10 + m.time * .21;
    }
  } else if (e.vault) {
    const j = e.vault,
      t = Wi.clamp(j.time / j.duration, 0, 1);
    name = j.climbType;
    if (e.id === "runner" && name === "Regular_Jump") name = Math.hypot(j.dx, j.dz) > 2.50 ? "Run_and_Jump" : "Jump_Over_Obstacle_2";
    if (e.id === "brute" && name !== "Jumping_Down") name = "Jump_with_Arms_Open";
    if (!rig.model.clips[name]) name = ["Regular_Jump", "Jump_with_Arms_Open", "Run_and_Jump", "Back_Jump_inplace"].find(key => rig.model.clips[key]) || "Sector_Idle";
    loop = false;
    phase = name === "Jumping_Down" ? Wi.lerp(.206, .646, t) : name === "Back_Jump_inplace" ? Wi.lerp(.13, .78, t) : name === "Run_and_Jump" ? Wi.lerp(.30, .75, t) : name === "Jump_Over_Obstacle_2" ? Wi.lerp(.05, .94, t) : Wi.lerp(.17, .79, t);
  } else if (e.id === "brute" && e.ladderExitAt > st) {
    name = "Ladder_Climb_Finish";
    loop = false;
    phase = .68 + .31 * (1 - (e.ladderExitAt - st) / .52);
  } else if (p.climb) {
    name = rig.model.clips.Fast_Ladder_Climb ? "Fast_Ladder_Climb" : rig.model.clips.Slow_Ladder_Climb ? "Slow_Ladder_Climb" : "Sector_Ladder";
    rate = (p.climb.target >= p.y ? 1 : -1) * (name === "Slow_Ladder_Climb" ? 2.45 : name === "Fast_Ladder_Climb" ? 1.38 : 1.86);
  } else if (e.crawl) {
    name = "Sector_Crawl";
    rate = Math.max(.08, e.animSpeed / .67);
  } else if (e.id === "bomber" && e.fuse !== null) {
    name = "Attack";
    loop = false;
    phase = .15 + .47 * (1 - Wi.clamp(e.fuse / .85, 0, 1));
  } else if (e.id === "spitter" && e.attackKind === "spit" && e.attack > 0) {
    name = "Skill_01";
    loop = false;
    phase = 1 - e.attack / e.attackMax;
  } else if (e.attack > 0 && e.gruntAttack) {
    name = e.gruntAttack.name;
    loop = false;
    phase = 1 - e.attack / e.attackMax;
  } else if (e.animSpeed > 2.12 || rig.name === "Running" && e.animSpeed > 1.92) {
    name = e.id === "runner" && e.animSpeed > 3.65 ? "run_fast_2_inplace" : "Running";
    rate = Wi.clamp(e.animSpeed / 3.15, .62, 1.52);
  } else if (e.id === "brute" && e.animSpeed > .17) {
    name = "Unsteady_Walk";
    rate = Wi.clamp(e.animSpeed / .92, .48, 1.22);
  } else if (e.animSpeed > .20 || rig.name === "Walking" && e.animSpeed > .12) {
    name = "Walking";
    rate = Wi.clamp(e.animSpeed / 1.65, .18, 1.45);
  } else name = "Sector_Idle";
  const action = skGruntAction(e, name, loop, loop && (name === "Running" || name === "Walking") ? e.gaitPhase / (2 * Math.PI) : 0);
  if (!action) return;
  if (phase !== null) {
    action.paused = true;
    action.time = Math.max(0, Math.min(.9999, phase)) * action.getClip().duration;
  } else {
    action.paused = false;
    action.setEffectiveTimeScale(rate);
  }
  e.body.rotation.set(0, 0, (e.hitSide || 1) * Math.max(0, e.hitEnd - st) * .51);
  e.body.position.y = 0;
  e.mixer.update(dt);
}
function skGruntDeath(e, dt) {
  const d = e.death,
    p = e.mesh.position,
    fall = e.gruntDeathAction;
  if (d.drop && !d.touchdown) {
    d.vy -= 10.8 * dt;
    p.y = Math.max(d.floor + .023, p.y + dt * d.vy);
    d.touchdown = p.y <= d.floor + .024;
  }
  const clip = fall.getClip();
  const t = Wi.clamp(d.age / (e.gruntRig.name === "Shot_and_Blown_Back" ? 1.28 : 1.38), 0, 1);
  fall.time = (e.gruntRig.name === "Shot_and_Blown_Back" ? Wi.lerp(.225, 1, t) : t) * (clip.duration - .00001);
  fall.paused = true;
  e.mixer.update(dt);
  e.body.rotation.set(0, 0, 0);
  e.body.position.multiplyScalar(Math.max(0, 1 - dt * 14));
  d.stain.visible = !d.drop || d.touchdown;
  d.stain.scale.set(.28 + .55 * t, 1, .22 + .38 * t);
}
function skGruntSever(e, part, direction) {
  const rig = e.gruntRig,
    skin = rig.skin,
    bone = e.parts[part],
    group = rig.model.partition.get(part);
  if (!bone || !group?.length || rig.removed.has(part)) return;
  rig.root.updateWorldMatrix(true, true);
  const pivot = bone.getWorldPosition(new L()),
    sample = new L(),
    pos = [],
    uv = [],
    indices = [],
    used = new Map();
  for (const old of group) {
    if (!used.has(old)) {
      used.set(old, used.size);
      skin.getVertexPosition(old, sample).applyMatrix4(skin.matrixWorld).sub(pivot);
      pos.push(sample.x, sample.y, sample.z);
      uv.push(skin.geometry.attributes.uv.getX(old), skin.geometry.attributes.uv.getY(old));
    }
    indices.push(used.get(old));
  }
  const geo = new kt();
  geo.setAttribute("position", new gt(pos, 3));
  geo.setAttribute("uv", new gt(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const piece = new je(geo, skin.material);
  piece.position.copy(pivot);
  tt.add(piece);
  ns(kr, 48);
  kr.push({
    mesh: piece,
    ownedGeometry: true,
    age: 0,
    vx: direction.x * 2.7 + (Math.random() - .5) * 3.1,
    vz: direction.z * 2.7 + (Math.random() - .5) * 3.1,
    vy: 1.75 + Math.random() * 1.8
  });
  if (!rig.privateGeometry) {
    skin.geometry = skin.geometry.clone();
    rig.privateGeometry = true;
  }
  rig.removed.add(part);
  e.parts[part] = null;
  e.detached = true;
  const retained = [];
  for (const [key, ix] of rig.model.partition) if (!rig.removed.has(key)) retained.push(...ix);
  skin.geometry.setIndex(retained);
  Nt.geometryCache?.delete(skin.geometry);
  Nt.colorsByMesh?.delete(skin.geometry);
}
function skReleaseGruntRig(e) {
  if (!e.gruntRig) return;
  if (e.gruntRig.privateGeometry) e.gruntRig.skin.geometry.dispose();
  e.gruntRig.skin.skeleton.dispose();
  e.gruntRig = null;
}
let skGruntRefreshAt = 0;
function skRefreshGruntModels(now) {
  if (now < skGruntRefreshAt) return;
  skGruntRefreshAt = now + 320;
  if (Object.keys(zn.simpleEnemies).length) {
    for (const enemy of Ht) {
      const model = zn.simpleEnemies[enemy.id];
      if (!model || !enemy.detailed || enemy.simpleModel === model || enemy.crawl || enemy.detached || enemy.special) continue;
      skDropModel(enemy, true);
      skEnsureModel(enemy, true);
    }
  }
  const grunts = Ht.filter(e => zn.rigs[e.id] && !e.crawl && !e.detached);
  const detailed = bv ? new Set(grunts.map(e => ({
    e,
    d: (O.x - e.mesh.position.x) ** 2 + (O.z - e.mesh.position.z) ** 2
  })).filter(q => !q.e.flying && !((q.e.id === "armor" || q.e.id === "venom") && q.e.isBoss) && q.d < 29 ** 2).sort((a, b) => a.d - b.d).slice(0, 5).map(q => q.e)) : null;
  for (const e of grunts) {
    e.cpuGrunt = !!detailed?.has(e);
    const wantsRig = e.kind.alwaysDetailed || !bv || e.cpuGrunt || e.flying || e.isBoss && ["armor", "venom"].includes(e.id);
    if (e.id === "venom" && e.matriPhase2 && zn.rigs.venom2 && e.visualReady && e.gruntRig?.model !== zn.rigs.venom2) {
      const attached = e.detailed;
      skDropModel(e, true);
      if (attached) skEnsureModel(e, true);
    }
    if (e.visualReady && !!e.gruntRig !== wantsRig) {
      const attached = e.detailed;
      if (attached || e.gruntRig) {
        skDropModel(e, true);
        if (attached) skEnsureModel(e, true);
      }
    }
  }
}
