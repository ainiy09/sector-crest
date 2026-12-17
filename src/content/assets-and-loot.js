// Загрузка GLB, внешний вид оружия и точки снабжения.
var qr = new $e();
qr.position.set(On.x, Ke, On.z);
Ot.add(qr);
fe(qr, 0, .52, 0, .79, 1.04, .65, tf);
fe(qr, 0, 1.11, 0, .62, .18, .55, sa);
fe(qr, 0, .77, .353, .74, .24, .055, ia("\u0421\u0418\u0420\u0415\u041D\u0410"));
var Uv = hn(qr, 0, 1.27, 0, .17, .19, Qi, "y", 12),
  Fv = new il(),
  zn = {
    zombie: null,
    portraitZombie: null,
    gruntRig: null,
    rigs: {},
    simpleEnemies: {},
    guns: [],
    viewModels: [],
    weaponClips: {},
    pickups: {}
  };
async function Jp(i) {
  const response = await fetch(i);
  if (!response.ok) throw new Error(`Модель ${i}: HTTP ${response.status}`);
  return Fv.parseAsync(await response.arrayBuffer(), new URL(".", response.url).href);
}
function fm(i) {
  let e = new $e(),
    t = ut(Vt[i].color, .55, .34),
    n = Vt[i].type;
  if (Vt[i].effect) {
    let k = Vt[i].effect,
      g = St(Vt[i].color);
    fe(e, 0, 0, 0, .19, .17, .54, ks);
    fe(e, 0, -.095, .13, .10, .21, .12, Hu);
    fe(e, 0, .08, .13, .19, .055, .21, t);
    hn(e, 0, .018, -.27, .064, .36, Ai, "z", 12);
    for (let side of [-1, 1]) {
      fe(e, side * .11, .015, -.19, .04, .12, .42, t);
      if (k === "ice") hn(e, side * .11, .055, .06, .049, .25, g, "z", 10);
      if (k === "chain") fe(e, side * .12, .07, -.42, .035, .07, .21, g);
    }
    for (let n = 0; n < 3; n++) hn(e, 0, .018, -.22 - n * .09, k === "plasma" ? .095 : .074, .04, g, "z", 12);
    fe(e, 0, .12, .02, .055, .045, .06, g);
    return e;
  }
  if (n) {
    if (fe(e, 0, 0, 0, .19, .16, .52, ks), fe(e, 0, -.1, .1, .1, .2, .12, Hu), n === "flame") {
      for (let r of [-.095, .095]) hn(e, r, -.062, .07, .07, .28, t, "z", 10);
      hn(e, 0, .044, -.29, .047, .31, Ai, "z", 12), hn(e, 0, .044, -.42, .066, .06, t, "z", 12);
    } else hn(e, 0, .053, -.12, .097, .56, Hu, "z", 12), hn(e, 0, .053, -.39, .109, .067, t, "z", 12), fe(e, 0, -.035, .13, .2, .14, .18, t);
    return e;
  }
  let s = .32 + i * .047;
  return fe(e, 0, 0, 0, .15, .14, s, ks), fe(e, 0, .058, -.04, .16, .065, s * .8, t), fe(e, 0, -.105, .075, .082, .16, .09, Hu), hn(e, 0, .015, -s * .54, .043, .19, Ai, "z"), fe(e, 0, .111, -.1, .048, .045, .055, t), e;
}
var Hu = ut(4346971);
function Bv(i, e) {
  let t = new $e(),
    n = i.clone(!0),
    s = new Xt().setFromObject(n),
    r = s.getCenter(new L()),
    o = s.getSize(new L()),
    a = e === 2 || e === 3 || e === 4;
  if (e===0) { n.getObjectByName("IskraHands")?.removeFromParent(); n.getObjectByName("IskraSpareMagazine")?.removeFromParent(); s.setFromObject(n); s.getCenter(r); s.getSize(o); }
  n.position.copy(r).multiplyScalar(-1);
  let c = new $e();
  return c.add(n), c.rotation.y = o.x > o.z ? -Math.PI / 2 : a ? Math.PI : 0, c.scale.setScalar((.47 + .045 * e) / Math.max(o.x, o.y, o.z)), t.add(c), t;
}
function skLoadEnemyModel(asset, id) {
  if (El[id]?.shovnikRole) { skPrepareShovnik(asset,id); return; }
  if (El[id]?.equipmentRole) {
    skPrepareEquipmentActor(asset,id);
    return;
  }
  if (El[id]?.behavior) {
    skPrepareNewActor(asset,id);
    return;
  }
  const definition = El[id];
  if (definition?.modelMode !== "static") {
    skPrepareGrunt(asset, id);
    return;
  }
  const bounds = new Xt().setFromObject(asset.scene);
  const height = bounds.max.y - bounds.min.y;
  if (!Number.isFinite(height) || height <= 0) throw new Error(`Модель ${id}: отсутствует геометрия`);
  zn.simpleEnemies[id] = {
    scene: asset.scene,
    walk: asset.animations.find(clip => clip.name === definition.walkAnimation),
    floor: bounds.min.y,
    scale: definition.height / height
  };
}
function skPreparePickup(asset, kind, definition) {
  const bounds = new Xt().setFromObject(asset.scene);
  const size = bounds.getSize(new L());
  const longest = Math.max(size.x, size.y, size.z);
  if (!Number.isFinite(longest) || longest <= 0) throw new Error(`Пустая модель предмета ${kind}`);
  const wrapper = new $e();
  const model = asset.scene;
  model.position.sub(bounds.getCenter(new L()));
  wrapper.add(model);
  wrapper.scale.setScalar(definition.maxDimension / longest);
  wrapper.userData.pickupKind = kind;
  zn.pickups[kind] = wrapper;
  for (const pad of Vs) {
    if (pad.loot?.kind === kind) pm(pad.loot);
  }
}
const skPickupLoads = Object.entries(skContent.visuals.pickups).map(([kind, definition]) =>
  Jp(definition.file).then(asset => skPreparePickup(asset, kind, definition))
);
const skRigActorKeys = skContent.enemyModels;
Promise.allSettled([...skPickupLoads, ...Object.entries(skRigActorKeys).map(([id, path]) => Jp(path).then(asset => skLoadEnemyModel(asset, id))), Jp("assets/models/legacy/bomber-import.glb").then(q => {
  zn.bomberModel = q.scene;
}), ...(bv ? [] : [Jp("assets/models/legacy/zombie.glb").then(i => {
  let e = new Xt().setFromObject(i.scene);
  zn.zombie = {
    scene: i.scene,
    walk: i.animations.find(t => t.name === "walk"),
    scale: 1.74 / (e.max.y - e.min.y),
    floor: e.min.y
  };
})]), ...[Jp("assets/models/legacy/portrait.glb").then(i => {
  let e = new Xt().setFromObject(i.scene);
  zn.portraitZombie = {
    scene: i.scene,
    walk: i.animations.find(t => t.name === "walk"),
    scale: 1.74 / (e.max.y - e.min.y),
    floor: e.min.y
  };
})], ...Vt.flatMap((i, e) => i.model ? [Jp(i.model).then(t => {
  if (i.viewScene != null) zn.viewModels[e] = t.scenes[i.viewScene];
  zn.weaponClips[e]=t.animations;
  const pickup = i.pickupScene == null ? t.scene : t.scenes[i.pickupScene];
  if (!pickup || (i.viewScene != null && !zn.viewModels[e])) throw new Error(`Некорректный индекс сцены в ${i.model}`);
  zn.guns[e] = Bv(pickup, e);
  if (O.index === e) Cl();
  for (let n of Vs) n.loot?.kind === "gun" && n.loot.index === e && pm(n.loot);
})] : [])]).then(results => {
  for (const result of results) {
    if (result.status === "rejected") console.warn("Сектор Крест: модель заменена резервной.", result.reason);
  }
});
var Vs = [...Bp.map(([i, e]) => [i, e, 0]), ...Hp.map(([i, e]) => [i, e, Ke]), ...[[-14, -22], [14, -22], [-14, 22], [14, 22]].map(([i, e]) => [i, e, Ke, true])].map(([i, e, t, upgradePad]) => {
    let n = new $e();
    n.position.set(i, t + .015, e), Ot.add(n), hn(n, 0, .025, 0, .92, .05, ks, "y", 8);
    let s = new je(new xr(.69, .78, 40), new Tt({
      color: 9689564,
      side: qt
    }));
    return s.rotation.x = -Math.PI / 2, s.position.y = .054, n.add(s), {
      x: i,
      y: t,
      z: e,
      group: n,
      ring: s,
      loot: null,
      upgradePad: !!upgradePad
    };
  }),
  dl = skContent.ammo,
  dm = {
    med: 7728555,
    ammo: 16763249,
    gun: 9165309,
    armor: 0x65c7ff,
    upgrade: 0xc68cff,
    push: dl.push.color,
    blast: dl.blast.color
  };
function pm(i) {
  i.display.clear();
  let e = i.kind === "gun" ? Vt[i.index].color : i.kind === "upgrade" ? skUpgradeDefs[i.index].color : dm[i.kind],
    t = ut(2307393, .6, .35),
    n = St(e);
  if (zn.pickups[i.kind]) {
    i.display.add(zn.pickups[i.kind].clone(true));
  } else if (i.kind === "gun") {
    let s = zn.guns[i.index]?.clone(!0) ?? fm(i.index);
    s.scale.setScalar(1.63), i.display.add(s);
  } else if (i.kind === "upgrade") {
    fe(i.display, 0, 0, 0, .56, .33, .44, t);
    fe(i.display, 0, .19, 0, .48, .08, .35, n);
    for (let side of [-1, 1]) {
      fe(i.display, side * .28, .02, 0, .055, .23, .40, n);
      fe(i.display, side * .14, .035, .228, .13, .07, .022, n);
    }
    let core = fe(i.display, 0, .10, .235, .12, .12, .055, n);
    core.rotation.z = Math.PI / 4;
  } else if (i.kind === "armor") {
    fe(i.display, 0, .02, 0, .50, .46, .27, t);
    for (let side of [-1, 1]) {
      fe(i.display, side * .20, .10, 0, .11, .50, .28, skMat.iron);
      fe(i.display, side * .13, .27, 0, .12, .13, .22, skMat.strap);
    }
    fe(i.display, 0, .04, .151, .32, .31, .035, n);
    for (let row of [-.085, .025, .135]) fe(i.display, 0, row, .18, .27, .045, .025, t);
    fe(i.display, 0, .22, .15, .16, .045, .04, n);
  } else if (i.kind === "med") fe(i.display, 0, 0, 0, .52, .36, .34, t), fe(i.display, 0, 0, .178, .24, .075, .012, n), fe(i.display, 0, 0, .18, .075, .24, .012, n), fe(i.display, 0, .203, 0, .2, .06, .1, t);else {
    fe(i.display, 0, -.05, 0, .58, .23, .32, t);
    for (let s of [-.16, 0, .16]) hn(i.display, s, .07, 0, .051, .23, n);
  }
  i.pad.ring.material.color.setHex(e);
  if (i.pad.mimicOwner?.disguised) i.display.visible=false;
}
function ni(i, e, t = 0) {
  nf(i);
  let n = new $e();
  n.position.y = .7, i.group.add(n), i.loot = {
    kind: e,
    index: t,
    display: n,
    pad: i
  }, pm(i.loot);
}
function nf(i) {
  if (i.mimicOwner) skReleaseMimicPad(i.mimicOwner);
  i.loot && i.group.remove(i.loot.display), i.loot = null, i.ring.material.color.setHex(9689564);
}
function sf() {
  if (skGameMode === "campaign" && skCampaign) {
    skCampaignSupplies();
    return;
  }
  let i = Math.floor(st / 60),
    e = Math.min(6, 1 + i),
    t = Math.max(0, e - 2),
    n = () => t + Math.floor(Math.random() * (e - t + 1)),
    s = Vs.filter(a => a.y === 0);
  for (let a = s.length - 1; a > 0; a--) {
    let c = Math.floor(Math.random() * (a + 1));
    [s[a], s[c]] = [s[c], s[a]];
  }
  ni(s[0], "gun", e), ni(s[1], "med"), ni(s[2], "ammo"), ni(s[3], Math.random() < .5 ? "push" : "blast");
  let r = ["med", "ammo", "gun"];
  for (let a of s.slice(4)) ni(a, r[Math.floor(Math.random() * r.length)], n());
  i >= 1 && ni(s[4], "gun", i >= 2 && Math.floor(st / 30) % 2 === 0 ? 8 : 7);
  if (i >= 2) ni(s[5], "gun", 9 + Math.floor(st / 30) % 3);
  if (i >= 3) ni(s[6], "gun", 9 + (Math.floor(st / 30) + 1) % 3);
  ni(s[7], "armor");
  let o = Vs.filter(a => a.y === Ke && !a.upgradePad);
  Math.floor(st / 30) % 2 && o.reverse(), ni(o[0], "med"), ni(o[1], "ammo"), ni(o[2], Math.floor(st / 30) % 2 ? "armor" : Math.random() < .5 ? "push" : "blast"), ni(o[3], "gun", i >= 2 ? Math.min(8, e + 1) : n());
  const customDrops = Vt.map((weapon, index) => ({
    weapon,
    index
  })).filter(({
    weapon
  }) => weapon.dropAfterSeconds != null && st >= weapon.dropAfterSeconds);
  if (customDrops.length) ni(o[3], "gun", customDrops[Math.floor(st / 30) % customDrops.length].index);
}
var zv = ut(3753809),
  kv = St(16749143),
  Gu = ut(4076344, .65, .3),
  Vv = ut(9585455),
  $p = St(16730935),
  jp = [St(16726070), ut(11538977), ut(7409175)],
  Hv = ut(6427930),
  wl = new To(1, 11);
wl.rotateX(-Math.PI / 2);
var Bs = [],
  es = [],
  Ht = [],
  kn = null,
  hl = 180,
  Ju = 0,
  Gv = new pi(1, 1),
  mm = {
    grunt: Dr(ie["face-grunt"], "#8da778"),
    runner: Dr(ie["face-runner"], "#9ea481"),
    bomber: Dr(ie["face-bomber"], "#cc9e68"),
    spitter: Dr(ie["face-spitter"], "#9ce278"),
    armor: Dr(ie["hero-portrait"], "#be7555"),
    venom: Dr(ie["face-spitter"], "#8be059")
  },
  El = skContent.enemies;
for (let i of Object.values(El)) i.skin = ut(i.color), i.coat = ut(i.clothes);
var ra = St(10944341),
  Wv = St(16751938),
  Xv = St(16736570),
  qv = ut(12882754, .33, .31),
  Yv = ut(6500137),
  Zv = ut(13161416, .35, .42),
  gm = St(13692533);
function Dr(i, e) {
  let t = document.createElement("canvas");
  t.width = 120, t.height = 130;
  let n = t.getContext("2d"),
    s = [{
      start: 0,
      width: 24
    }, {
      start: 24,
      width: 72
    }, {
      start: 96,
      width: 24
    }];
  for (let o of s) {
    o.canvas = document.createElement("canvas"), o.canvas.width = o.width, o.canvas.height = t.height;
    let a = new vs(o.canvas);
    a.colorSpace = Mt, o.material = new Tt({
      map: a
    });
  }
  function r() {
    if (!i.naturalWidth) return;
    let o = Math.min(i.naturalHeight, i.naturalWidth * t.height / t.width),
      a = o * t.width / t.height;
    n.drawImage(i, (i.naturalWidth - a) / 2, (i.naturalHeight - o) * .59, a, o, 0, 0, t.width, t.height), n.globalAlpha = .3, n.globalCompositeOperation = "multiply", n.fillStyle = e, n.fillRect(0, 0, t.width, t.height), n.globalCompositeOperation = "source-over", n.globalAlpha = 1;
    for (let c of s) c.canvas.getContext("2d").drawImage(t, c.start, 0, c.width, t.height, 0, 0, c.width, t.height), c.material.map.needsUpdate = !0;
  }
  let full = new vs(t);
  full.colorSpace = Mt;
  let faceMat = new Tt({
    map: full
  });
  let update = () => {
    r();
    full.needsUpdate = !0;
  };
  return i.complete ? update() : i.addEventListener("load", update, {
    once: !0
  }), {
    photo: i,
    sections: s,
    faceMat
  };
}
function xm(i, e, t, n, s, r) {
  let o = s * .6,
    a = s * .32,
    c = .76,
    l = new $e();
  l.visible = e.photo.naturalWidth > 0, l.visible || e.photo.addEventListener("load", () => {
    l.visible = !0;
  }, {
    once: !0
  }), i.add(l);
  for (let [h, u] of e.sections.entries()) {
    let f = h - 1,
      d = new je(Gv, u.material);
    d.position.set(f * (o + a * Math.cos(c)) / 2, t, n - Math.abs(f) * a * Math.sin(c) / 2), d.rotation.y = f * c, d.scale.set(f ? a : o, r, 1), l.add(d);
  }
}
