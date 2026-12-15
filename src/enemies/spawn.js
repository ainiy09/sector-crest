// Создание врагов и подключение их моделей.
function skEnsureModel(e, attach = true) {
  if (!e.visualReady) {
    let l = e.body,
      t = e.kind,
      id = e.id,
      rig = e.kind.alwaysDetailed || !bv || e.cpuGrunt || e.flying || e.forceAsset || e.isBoss && ["armor", "venom"].includes(id) ? zn.rigs[e.matriPhase2 && zn.rigs.venom2 ? "venom2" : id] : null,
      model = !rig ? (zn.simpleEnemies[id] || (id === "grunt" ? zn.portraitZombie : null)) : null;
    l.clear();
    l.position.set(0, 0, 0);
    l.rotation.set(0, 0, 0);
    l.scale.setScalar(1);
    e.parts = {};
    e.limbs = [];
    e.pulse = null;
    e.mixer = null;
    e.walk = null;
    if (rig) {
      if (e.matriPhase2 && rig === zn.rigs.venom2) skInitMatri2(e, rig);else skInitGruntRig(e, rig);
      if (id === "bomber") {
        e.pulse = fe(l, 0, .92, .295, .090, .090, .10, Qi);
        e.pulse.visible = false;
      }
    } else if (model) {
      let v = Lp(model.scene);
      v.scale.setScalar(model.scale);
      v.position.y = -model.floor * v.scale.y;
      l.add(v);
      for (let [key, n] of Object.entries({
        head: "head",
        armLeft: "arm-right",
        armRight: "arm-left",
        legLeft: "leg-right",
        legRight: "leg-left"
      })) e.parts[key] = v.getObjectByName(n);
      if (model.walk) {
        e.mixer = new Do(v);
        e.walk = e.mixer.clipAction(model.walk);
        e.walk.play();
        e.walk.time = e.gaitPhase / (Math.PI * 2) * model.walk.duration;
      }
    } else if (id === skBioId) {
      skBioModel(e);
    } else if (id === "bomber" && zn.bomberModel) {
      e.pulse = skBomberBuild(l, e.limbs, e.parts);
      l.scale.setScalar(t.height / 1.76);
      e.importedBomber = true;
    } else {
      e.pulse = Kv(l, e.limbs, e.parts, id);
      l.scale.setScalar(t.height / 1.76);
      e.importedBomber = false;
    }
    l.scale.x *= e.widthScale;
    l.scale.z *= e.depthScale;
    l.scale.y *= e.heightScale;
    e.original = !!model;
    e.simpleModel = zn.simpleEnemies[id] === model ? model : null;
    e.bindPose = Object.fromEntries(skPoseKeys.filter(key => e.parts[key]).map(key => [key, e.parts[key].rotation.clone()]));
    e.knees = [e.parts.legLeft?.getObjectByName("sk-knee"), e.parts.legRight?.getObjectByName("sk-knee")];
    e.elbows = [e.parts.armLeft?.getObjectByName("sk-elbow"), e.parts.armRight?.getObjectByName("sk-elbow")];
    if (!model && !rig && (id === "grunt" || id === "runner" || id === "spitter")) {
      let mat = skClothing[e.colorVariant];
      l.traverse(k => {
        if (k.isMesh && k.material === skMat.cloth) k.material = mat;
      });
    }
    if (e.special) skSpecialModel(e);
    let shadow = new je(wl, new Tt({
      color: 395530,
      transparent: true,
      opacity: .52,
      depthWrite: false
    }));
    shadow.scale.setScalar(e.isBoss ? .68 : .39);
    shadow.position.y = .019;
    e.mesh.add(shadow);
    e.shadow = shadow;
    e.visualReady = true;
  }
  if (attach) {
    if (!e.mesh.parent) tt.add(e.mesh);
    e.detailed = true;
    e.lastDetailed = st;
    e.body.visible = !e.disguised && !e.smokeActive;
    return true;
  }
  return false;
}
function skDropModel(e, refresh = false) {
  if (!e.visualReady || e.crawl || e.detached || e.flying && !refresh || e.special && !e.kind.equipmentRole && !e.kind.shovnikRole) return;
  if (e.mesh.parent) tt.remove(e.mesh);
  e.mixer?.stopAllAction();
  skEndShovnikHeal(e);
  e.shovnikBugRig=null;
  skReleaseGruntRig(e);
  if (e.shadow) {
    e.mesh.remove(e.shadow);
    e.shadow.material.dispose();
  }
  e.guardShield?.removeFromParent();
  e.guardShield=null;
  e.mimicRig=null;
  e.body.clear();
  e.parts = {};
  e.limbs = [];
  e.bindPose = null;
  e.knees = null;
  e.elbows = null;
  e.shadow = null;
  e.walk = e.mixer = null;
  e.pulse = null;
  e.visualReady = false;
  e.detailed = false;
}
function Wu(i, e = Jv(), formerHp = null) {
  let t = El[e],
    n = !!t.boss && formerHp === null,
    s = e === "runner" || t.behavior === "phantom",
    [r, o] = Op[i % Op.length],
    a = new $e(),
    l = new $e();
  let xx = r + (Math.random() - .5) * 2.7,
    zz = o + (Math.random() - .5) * 2.7;
  if (!Fs(xx, zz, .36)) {
    xx = r;
    zz = o;
  }
  a.position.set(xx, 0, zz);
  a.add(l);
  let variation = .87 + Math.random() * .26,
    depth = .92 + Math.random() * .17,
    hs = .94 + Math.random() * .12,
    m = skWave.index,
    p = formerHp ?? Math.round((n ? t.hp + m * 35 : t.hp * (.76 + Math.min(.36, m * .075))) * skDifficulty.hp);
  let bossStats = skGameMode === "survival" && n ? skSurvivalBossStats[e] : null;
  if (bossStats) p = Math.max(bossStats.min || 1, Math.round(bossStats.hp * skDifficulty.hp * skDifficulty.boss));else if (skGameMode === "survival" && formerHp === null) p = Math.round(t.hp * skWavePlan[m].hpMultiplier * skDifficulty.hp);
  let T = {
    mesh: a,
    body: l,
    mixer: null,
    walk: null,
    shadow: null,
    limbs: [],
    parts: {},
    id: e,
    kind: t,
    pulse: null,
    phase: Math.random() * 6.28,
    run: s,
    isBoss: n,
    formerBoss: formerHp !== null,
    height: t.height * hs,
    hp: p,
    maxHp: p,
    bossArmor: bossStats?.armor || 0,
    speed: (t.speed + Math.min(.45, m * .07) + Math.random() * .30) * skDifficulty.speed * (bossStats?.speed || 1),
    bite: .35,
    fuse: null,
    flinch: 0,
    burn: 0,
    burnTick: 0,
    freeze: 0,
    attack: 0,
    lean: (Math.random() - .5) * .1,
    pace: .86 + Math.random() * .28,
    original: false,
    crawl: false,
    lastHit: -99,
    navAt: 0,
    losAt: 0,
    los: false,
    ability: 0,
    animDt: 0,
    visualReady: false,
    detailed: false,
    spawnGate: i % Op.length,
    widthScale: variation,
    depthScale: depth,
    heightScale: hs,
    colorVariant: Math.floor(Math.random() * skClothing.length),
    lastDetailed: -99,
    moveSpeed: 0,
    animSpeed: 0,
    motionWeight: 0,
    gaitPhase: Math.random() * Math.PI * 2,
    hitEnd: -99,
    hitSide: variation < 1 ? -1 : 1,
    simDt: 0,
    simOffset: Math.random() * .035,
    renderPos: a.position.clone()
  };
  T.motionProfile = skMotionProfile(T);
  if (skSpecialSpecs[e]) {
    T.special = true;
    T.ability = e === "shield" ? 0 : 1.75 + Math.random() * .7;
    if (e === "shield") T.shieldHP = t.ability.shieldHp;
    if (e === "mimic" && !t.equipmentRole) {
      T.disguised = true;
      const at = skMimicSpawn();
      if (at) {
        a.position.set(at.x, 0, at.z);
        T.renderPos.copy(a.position);
      }
    }
  }
  if (e === skBioId) {
    T.flying = true;
    T.bioStrike = 0;
    T.airPlanAt = 0;
    a.position.y = [2.6, 1.55, .62, .20].find(y => skAirClear(xx, y, zz)) ?? .20;
    T.renderPos.copy(a.position);
  }
  if (t.behavior === "phantom") skInitPhantomSmoke(T);
  Ht.push(T);
  if (t.equipmentRole === "mimic") skInitMimicState(T);
  if (T.flying || T.special || t.alwaysDetailed) skEnsureModel(T, true);else if (n) {
    kn = T;
    skEnsureModel(T, true);
  } else if (bv || Ht.length < skDetailLimit && Math.hypot(xx - O.x, zz - O.z) < 18) skEnsureModel(T, true);
  return T;
}
function $v(i) {
  let [e] = Ht.splice(i, 1);
  if (!e) return;
  skRetireEquipmentActor(e);
  skEndShovnikHeal(e);
  if (e.special) skDetachSpecial(e);
  skClearArmorMove(e);
  tt.remove(e.mesh);
  e.mixer?.stopAllAction();
  skReleaseGruntRig(e);
  e.shadow?.material.dispose();
}
const skPoseKeys = ["head", "legLeft", "legRight", "armLeft", "armRight"];
