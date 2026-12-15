// Кампания, геометрия миссий, цели и сохранения.
// Operation Zero Signal: original hand-designed tile levels, independent of the island map.
const skCampaignPlans = skContent.campaign;
let skCampaign = null,
  skCampaignRoot = null,
  skMenuMode = "survival",
  skCampaignCheckpoint = null,
  skCampaignStorageOK = true;
const skCampaignKey = "sektor-krest-campaign-v2",
  skCampaignUI = Object.fromEntries(["campaign-hud", "campaign-title", "campaign-chapter", "campaign-task", "campaign-arrow", "campaign-range", "campaign-progress", "mode-campaign", "mode-survival", "campaign-resume-label", "campaign-resume", "menu-back", "progress-label"].map(k => [k, document.getElementById(k)]));
const skIslandState = {
  zp: [...zp],
  cells: [...Us],
  walls: [...rl],
  upper: [...Wo],
  edges: [...Ou],
  ladders: [...Ti],
  gates: Op.map(p => [...p]),
  cover: [...skCover],
  coverMap: new Map(skCoverCells),
  pads: [...Vs],
  bg: tt.background.clone(),
  fog: tt.fog.clone()
};
const skCoord = p => ({
  x: p[0] * 4 + 2,
  y: 0,
  z: p[1] * 4 + 2
});
function skCampaignSign(text) {
  let c = document.createElement("canvas");
  c.width = 768;
  c.height = 128;
  let g = c.getContext("2d");
  g.fillStyle = "#16242b";
  g.fillRect(0, 0, 768, 128);
  g.fillStyle = "#9be5cc";
  g.fillRect(0, 7, 768, 5);
  g.fillRect(0, 116, 768, 5);
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "bold 58px monospace";
  let width = g.measureText(text).width;
  if (width > 712) g.font = "bold " + Math.floor(58 * 712 / width) + "px monospace";
  g.fillText(text, 384, 65);
  let tex = new vs(c);
  tex.colorSpace = Mt;
  return new Tt({
    map: tex
  });
}
function skReplaceArray(a, b) {
  a.splice(0, a.length, ...b);
}
function skReadCheckpoint() {
  try {
    let c = JSON.parse(localStorage.getItem(skCampaignKey) || "null");
    if (!c || !Number.isInteger(c.index) || c.index < 0 || c.index >= skCampaignPlans.length || !Array.isArray(c.inventory)) return null;
    return c;
  } catch {
    return null;
  }
}
function skMakeCheckpoint() {
  let inventory = [...En].map(([id, a]) => [id, id === O.index ? {
    rounds: O.rounds,
    reserve: O.reserve
  } : {
    ...a
  }]);
  return {
    index: skCampaign.index,
    inventory,
    weapon: O.index,
    hp: O.hp,
    armor: O.armor,
    upgrades: {
      ...O.upgrades
    },
    kills: Rl,
    time: st,
    difficulty: ie.difficulty.value
  };
}
function skSaveCheckpoint() {
  skCampaignCheckpoint = skMakeCheckpoint();
  try {
    localStorage.setItem(skCampaignKey, JSON.stringify(skCampaignCheckpoint));
  } catch {
    skCampaignStorageOK = false;
  }
}
function skRestoreIsland() {
  if (skCampaignRoot) {
    tt.remove(skCampaignRoot);
    skCampaignRoot.traverse(m => {
      if (m.isMesh && m.geometry !== Rv) m.geometry.dispose?.();
    });
    skCampaignRoot = null;
  }
  for (let p of Vs) if (!skIslandState.pads.includes(p)) p.group.removeFromParent();
  skReplaceArray(zp, skIslandState.zp);
  skReplaceArray(Us, skIslandState.cells);
  skReplaceArray(rl, skIslandState.walls);
  skReplaceArray(Wo, skIslandState.upper);
  skReplaceArray(Ou, skIslandState.edges);
  Vp.clear();
  for (let p of Wo) Vp.add(p);
  skReplaceArray(Ti, skIslandState.ladders);
  skReplaceArray(Op, skIslandState.gates);
  skReplaceArray(skCover, skIslandState.cover);
  skCoverCells.clear();
  for (let [k, v] of skIslandState.coverMap) skCoverCells.set(k, v);
  Vs = skIslandState.pads;
  for (let p of Vs) p.group.visible = true;
  Ru.clear();
  Pu.clear();
  skNavGraphs.clear();
  Ot.visible = true;
  skIsland.visible = true;
  skSea.visible = true;
  for (let l of skLightPool) l.visible = true;
  tt.background = skIslandState.bg.clone();
  tt.fog = skIslandState.fog.clone();
  skLightAt = 0;
  skCampaign = null;
}
function skCampaignPad(p, root) {
  let n = new $e();
  n.position.set(p.x, .015, p.z);
  root.add(n);
  hn(n, 0, .025, 0, .72, .05, ks, "y", 8);
  let ring = new je(new xr(.52, .62, 32), new Tt({
    color: 9689564,
    side: qt
  }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = .054;
  n.add(ring);
  return {
    x: p.x,
    z: p.z,
    y: 0,
    group: n,
    ring,
    loot: null,
    upgradePad: false
  };
}
function skCampaignDecor(root, p, kind, wall, trim, mark) {
  let g = new $e();
  root.add(g);
  g.position.set(p.x, 0, p.z);
  let w = 2.2,
    d = 1.75,
    top = 2.1,
    metal = ut(0x52606a, .57, .2),
    edge = ut(0x809091, .65),
    paint = ut(0x8d5535, .82);
  if (kind === "container") {
    w = 3.1;
    d = 2.35;
    top = 2.40;
    fe(g, 0, 1.2, 0, w, top, d, paint);
    for (let a of [-1, 1]) {
      fe(g, 0, .08, a * 1.15, 3.14, .16, .10, trim);
      fe(g, 0, 2.32, a * 1.15, 3.14, .15, .10, trim);
      for (let x = -1.35; x <= 1.35; x += .45) fe(g, x, 1.18, a * 1.19, .07, 2.20, .06, metal);
    }
    fe(g, 0, 1.45, 1.20, 1.80, .38, .05, skCampaignSign("ГРУЗ 17"));
  } else if (kind === "generator") {
    w = 2.4;
    d = 1.9;
    top = 1.9;
    fe(g, 0, .24, 0, 2.5, .48, 1.95, trim);
    for (let x of [-.62, .62]) {
      hn(g, x, .91, 0, .50, 1.25, metal, "y", 18);
      hn(g, x, 1.57, 0, .54, .12, edge, "y", 18);
      hn(g, x, .99, 0, .505, .12, mark, "y", 18);
      hn(g, x, 1.5, -.49, .11, .76, paint, "z", 12);
    }
    fe(g, 0, 1.43, .92, .77, .42, .18, trim);
    fe(g, 0, 1.43, 1.03, .46, .18, .04, mark);
    for (let x of [-.83, .83]) hn(g, x, 1.68, -.55, .085, .43, edge, "y", 10);
  } else if (kind === "medical") {
    w = 1.8;
    d = 2.5;
    top = 1.55;
    fe(g, 0, .22, 0, 1.75, .44, 2.5, trim);
    fe(g, 0, .79, 0, 1.56, .22, 2.16, metal);
    for (let z of [-1.03, 1.03]) fe(g, 0, 1.14, z, 1.65, .92, .16, edge);
    for (let x of [-.74, .74]) fe(g, x, 1.23, 0, .10, .20, 2.17, mark);
    fe(g, 0, .97, 0, 1.28, .18, 1.75, ut(0x55695b, .69));
    fe(g, 0, 1.23, 1.06, .76, .23, .08, skCampaignSign("СТАСИС"));
  } else if (kind === "tank") {
    w = 1.85;
    d = 1.85;
    top = 3.05;
    hn(g, 0, .17, 0, .9, .34, trim, "y", 20);
    hn(g, 0, 1.53, 0, .67, 2.56, new Yn({
      color: 0x69b7a5,
      transparent: true,
      opacity: .29,
      roughness: .28,
      metalness: .05,
      depthWrite: false
    }), "y", 24);
    hn(g, 0, 1.54, 0, .35, 2.35, mark, "y", 18);
    for (let y of [.38, 2.72]) hn(g, 0, y, 0, .82, .24, edge, "y", 20);
    for (let a of [0, Math.PI / 2, Math.PI, 3 * Math.PI / 2]) hn(g, Math.cos(a) * .78, 1.54, Math.sin(a) * .78, .07, 2.5, metal, "y", 12);
    fe(g, 0, 2.92, 0, 1.7, .25, 1.7, trim);
  } else if (kind === "barrier") {
    w = 2.8;
    d = .85;
    top = 1.25;
    fe(g, 0, .25, 0, 2.9, .5, .9, trim);
    fe(g, 0, .84, 0, 2.75, .82, .6, metal);
    for (let x = -1.1; x <= 1.1; x += .55) {
      let a = fe(g, x, .86, .31, .19, .75, .03, paint);
      a.rotation.z = -.45;
    }
    fe(g, 0, 1.23, 0, 2.85, .08, .70, edge);
  } else {
    w = 2.4;
    d = 1.6;
    top = 2.25;
    for (let x of [-1.12, 1.12]) for (let z of [-.7, .7]) fe(g, x, 1.12, z, .13, 2.25, .13, metal);
    for (let y of [.18, 1.1, 2.15]) fe(g, 0, y, 0, 2.4, .13, 1.6, trim);
    for (let x of [-.56, .56]) {
      fe(g, x, .65, 0, .86, .79, 1.23, paint);
      fe(g, x, 1.57, 0, .85, .80, 1.23, wall);
      fe(g, x, 1.55, .63, .5, .12, .03, mark);
    }
  }
  skCover.push({
    x: p.x,
    z: p.z,
    w,
    d,
    base: 0,
    top
  });
  return g;
}
function skCampaignBuild(plan) {
  if (skCampaignRoot) {
    tt.remove(skCampaignRoot);
    skCampaignRoot.traverse(m => {
      if (m.isMesh && m.geometry !== Rv) m.geometry.dispose?.();
    });
  }
  for (let p of Vs) p.group.visible = false;
  Ot.visible = false;
  skIsland.visible = false;
  skSea.visible = false;
  for (let l of skLightPool) l.visible = false;
  skCampaignRoot = new $e();
  let root = skCampaignRoot;
  tt.add(root);
  zp.fill(null);
  Us.length = 0;
  rl.length = 0;
  Wo.length = 0;
  Ou.length = 0;
  Ti.length = 0;
  Vp.clear();
  Ru.clear();
  Pu.clear();
  skNavGraphs.clear();
  skCover.length = 0;
  skCoverCells.clear();
  let cells = new Set();
  for (let [x0, z0, x1, z1] of plan.rooms) for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) cells.add(x + "," + z);
  for (let q of cells) {
    let [x, z] = q.split(",").map(Number),
      p = skCoord([x, z]),
      col = x + 16,
      row = z + 16,
      c = {
        column: col,
        row,
        x: p.x,
        z: p.z,
        loop: true,
        neighbors: []
      };
    zp[row * qi + col] = c;
    Us.push(c);
  }
  for (let c of Us) for (let [dx, dz] of _v) {
    let n = Cu(c.column + dx, c.row + dz);
    if (n) c.neighbors.push(n);else rl.push({
      x: c.x + dx * 2,
      z: c.z + dz * 2,
      dx,
      dz,
      loop: true
    });
  }
  let palette = [0xb6c8c4, 0xc3b3a5, 0xa3c8d5, 0xc7afb6, 0xa1b2bf, 0xb7a778, 0xc8d2d0, 0xa4a0c5, 0x91b6a2],
    wallColors = [0x627a7f, 0x7d7267, 0x7b969c, 0x65636e, 0x506879, 0x7c7048, 0x94aaab, 0x5b5677, 0x4b7568],
    lights = [0xb2e6d0, 0xffc280, 0x88e7e4, 0xff8880, 0x87bce8, 0xffd476, 0xa5ffc4, 0xc79cff, 0x81efd0],
    base = am.clone(),
    wall = ut(wallColors[plan.theme], .85),
    trim = ut(0x354149, .78),
    mark = St(lights[plan.theme]);
  base.color.setHex(palette[plan.theme]);
  tt.background = new Ce(plan.theme === 4 ? 0x34495b : 0x202a2e);
  tt.fog = new po(plan.theme === 4 ? 0x34495b : 0x223139, plan.theme === 4 ? .008 : .012);
  // Geometry follows collision grid exactly; floor, wall and overhead frames, with distinct themes.
  for (let c of Us) {
    Iv(root, c.x, c.z, 4, 4);
    let floor = root.children.at(-1);
    floor.material = base;
    fe(root, c.x, -.10, c.z, 4, .15, 4, trim);
    if (plan.theme !== 0 && plan.theme !== 4) fe(root, c.x, 4.13, c.z, 4, .17, 4, trim);
    if ((c.column + c.row) % 4 === 0) fe(root, c.x, .012, c.z, 3.20, .024, .06, trim);
    if ((c.column + c.row) % 7 === 0) {
      if (plan.theme === 0 || plan.theme === 4) fe(root, c.x, .016, c.z, .94, .025, .14, mark);else {
        fe(root, c.x, 4.00, c.z, 3.8, .13, .20, trim);
        fe(root, c.x, 3.918, c.z, .94, .05, .14, mark);
      }
    }
  }
  for (let w of rl) {
    let a = w.dx ? .23 : 4.08,
      b = w.dz ? .23 : 4.08;
    fe(root, w.x, 1.95, w.z, a, 3.9, b, wall);
    fe(root, w.x, 2.4, w.z, a + .025, .09, b + .025, mark);
    fe(root, w.x, .20, w.z, a + .1, .4, b + .1, trim);
    fe(root, w.x, 3.72, w.z, a + .12, .32, b + .12, trim);
    let side = w.dx ? {
      x: 0,
      z: 1.78
    } : {
      x: 1.78,
      z: 0
    };
    fe(root, w.x + side.x, 1.93, w.z + side.z, .21, 3.6, .21, Ev);
  }
  let reserved = [plan.start, plan.exit, ...plan.spawns, ...plan.terminals, ...plan.loot, ...plan.cover].map(skCoord),
    props = plan.cover.map(skCoord);
  let limit = plan.theme === 1 ? 18 : plan.theme === 2 ? 15 : 12;
  for (let c of Us) {
    if (props.length >= limit) break;
    if (c.neighbors.length < 4 || (c.column * 13 + c.row * 7) % 11 !== 0 || reserved.some(p => Math.hypot(p.x - c.x, p.z - c.z) < 4.5) || props.some(p => Math.hypot(p.x - c.x, p.z - c.z) < 6)) continue;
    props.push({
      x: c.x,
      z: c.z
    });
  }
  for (let [j, q] of props.entries()) {
    let b = {
      x: q.x,
      z: q.z,
      w: 1.65,
      d: 1.65,
      base: 0,
      top: 1.55
    };
    skCover.push(b);
    if ([2, 3, 6, 7, 8].includes(plan.theme)) {
      hn(root, q.x, .72, q.z, .61, 1.44, hm, "y", 12);
      hn(root, q.x, .85, q.z, .62, .22, mark, "y", 12);
      hn(root, q.x, 1.52, q.z, .70, .11, trim, "y", 12);
      if (plan.theme === 2) {
        fe(root, q.x, 1.72, q.z, .92, .20, .73, Ev);
        fe(root, q.x, 1.83, q.z, .56, .035, .44, mark);
      }
    } else {
      let m = plan.theme === 1 && j % 2 === 0 ? ut(0x9a7246, .9) : hm;
      fe(root, q.x, .775, q.z, b.w, b.top, b.d, m);
      fe(root, q.x, 1.56, q.z, 1.75, .08, 1.75, sa);
      for (let j = -1; j <= 1; j += 2) fe(root, q.x + j * .72, .75, q.z, .10, 1.47, 1.7, trim);
      fe(root, q.x, .85, q.z + .84, 1.10, .30, .025, ia(plan.theme === 1 ? "ГРУЗ" : "КОНТЕЙНЕР"));
    }
  }
  if (plan.decor) for (let [x, z, kind] of plan.decor) skCampaignDecor(root, skCoord([x, z]), kind, wall, trim, mark);
  for (let b of skCover) {
    for (let x = Math.floor((b.x - b.w / 2 - 1) / 4); x <= Math.floor((b.x + b.w / 2 + 1) / 4); x++) for (let z = Math.floor((b.z - b.d / 2 - 1) / 4); z <= Math.floor((b.z + b.d / 2 + 1) / 4); z++) {
      let q = x * 1000 + z;
      if (!skCoverCells.has(q)) skCoverCells.set(q, []);
      skCoverCells.get(q).push(b);
    }
  }
  // Each mission owns its terminals, loot pads and locked exit gate presentation.
  let metalCampaign = ut(0x566369, .60, .20);
  let consoles = [];
  for (let [j, p] of [...plan.terminals, plan.exit].entries()) {
    let q = skCoord(p),
      group = new $e();
    group.position.set(q.x, 0, q.z);
    root.add(group);
    let exit = j === plan.terminals.length,
      doors = [],
      task = plan.tasks?.[j],
      fx = null;
    if (exit) {
      for (let side of [-1, 1]) {
        let d = new $e();
        d.position.set(side * .68, 0, -.65);
        group.add(d);
        fe(d, 0, 1.38, 0, 1.3, 2.75, .20, wall);
        fe(d, 0, 1.38, .12, 1.0, .14, .08, mark);
        doors.push(d);
      }
      for (let side of [-1, 1]) fe(group, side * 1.52, 1.5, -.65, .23, 3, .35, Ev);
      fe(group, 0, 3.0, -.65, 3.25, .22, .35, Ev);
    } else {
      fe(group, 0, .36, 0, 1.1, .7, .75, trim);
      fe(group, 0, .86, 0, 1.35, .26, .85, hm);
      if (task?.kind === "seal") {
        fx = new $e();
        group.add(fx);
        let hoop = new je(new xr(.86, 1.03, 48), new Tt({
          color: 0xc285ff,
          side: qt
        }));
        hoop.position.set(0, 1.89, 0);
        fx.add(hoop);
        let inner = new je(new xr(.51, .60, 40), new Tt({
          color: 0x7eaeff,
          side: qt
        }));
        inner.position.set(0, 1.89, .012);
        fx.add(inner);
        for (let s of [-1, 1]) hn(fx, s * .78, 1.33, 0, .12, .66, mark, "y", 12);
      } else if (task?.kind === "power") {
        for (let s of [-1, 1]) hn(group, s * .48, 1.34, 0, .18, .65, metalCampaign, "y", 12);
      } else if (task?.kind === "sample") {
        hn(group, 0, 1.30, 0, .27, .58, mark, "y", 16);
        hn(group, 0, 1.62, 0, .31, .11, trim, "y", 16);
      } else if (task?.kind === "scan") {
        fe(group, 0, 1.34, 0, .87, .24, .12, trim);
        fe(group, 0, 1.35, .075, .74, .16, .03, mark);
      }
    }
    let panel = fe(group, 0, exit ? 2.80 : 1.05, exit ? -.50 : 0, exit ? 2.5 : 1.2, .12, .8, St(0xff6c55));
    if (!exit) for (const side of [-1, 1]) fe(group, side * .54, 1.17, 0, .085, .36, .15, Ev);
    fe(group, 0, exit ? 3.28 : 1.55, exit ? -.65 : 0, exit ? 2.55 : 1.65, .48, .12, skCampaignSign(exit ? "ВЫХОД" : task?.sign || "УЗЕЛ " + (j + 1)));
    let ring = hn(group, 0, .025, 0, 1.2, .045, St(0x69d9a8), "y", 32);
    consoles.push({
      group,
      p: q,
      panel,
      ring,
      exit,
      doors,
      task,
      fx
    });
  }
  if (plan.theme === 3) {
    let q = skCoord(plan.terminals[0]);
    for (let r of [1.6, 2.2]) {
      let ring = new je(new xr(r, r + .10, 48), mark);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(q.x, .015, q.z);
      root.add(ring);
    }
    for (let j = 0; j < 4; j++) {
      let a = j * Math.PI / 2,
        x = q.x + Math.cos(a) * 1.6,
        z = q.z + Math.sin(a) * 1.6;
      fe(root, x, 3.95, z, .12, .24, .12, trim);
      fe(root, x, 3.55, z, .30, .60, .30, mark);
    }
  }
  for (let p of [plan.start, ...plan.terminals, plan.exit, ...plan.spawns.slice(0, 3)]) {
    let q = skCoord(p);
    let l = new bs(lights[plan.theme], plan.powerOut ? 2.5 : 15, 18, 2);
    l.position.set(q.x, 3.1, q.z);
    l.userData.chapterLight = true;
    root.add(l);
  }
  skMergeRigid(root); // terminal status meshes have unique materials and remain separately addressable.
  skReplaceArray(Op, plan.spawns.map(p => {
    let q = skCoord(p);
    return [q.x, q.z];
  }));
  Vs = plan.loot.map(p => skCampaignPad(skCoord(p), root));
  return consoles;
}
function skCampaignSupplies() {
  if (!Vs.length) return;
  let c = skCampaign;
  if (!c) return;
  for (let [n, p] of Vs.entries()) {
    if (p.loot) continue;
    let kind = n % 3 === 0 ? "ammo" : n % 3 === 1 ? "med" : "armor";
    ni(p, kind);
  }
  let q = Vs[Vs.length - 1];
  if (!q.loot || q.loot.kind !== "gun" && c.index > 0 && st < 3) ni(q, "gun", Math.min(6, c.index + 1));
}
function skCampaignGrant(plan) {
  let weapon = Vt[O.index];
  O.hp = Math.min(skMaxHP(), O.hp + 45);
  O.armor = Math.min(skMaxArmor(), O.armor + 35);
  O.reserve = Math.max(O.reserve, weapon.reserve);
  for (let k of plan.rewards) {
    if (!En.has(k)) En.set(k, {
      rounds: skCap(k),
      reserve: Vt[k].reserve
    });
  }
  for (let [k, a] of En) {
    if (k !== O.index) a.reserve = Math.max(a.reserve, Vt[k].reserve);
  }
  ff();
}
function skCampaignLoad(index, checkpoint = null) {
  while (Ht.length) $v(Ht.length - 1);
  while (Bs.length) rf();
  for (let q of es) skRemoveEffectPiece(q);
  es.length = 0;
  cM();
  kn = null;
  skResetSupport();
  skResetSpecial();
  skResetHorde();
  let plan = skCampaignPlans[index],
    consoles = skCampaignBuild(plan),
    p = skCoord(plan.start);
  skCampaign = {
    index,
    plan,
    consoles,
    terminal: 0,
    phase: "travel",
    holdLeft: 0,
    holdLast: st,
    patrol: Math.round(plan.patrol * skDifficulty.count),
    patrolSpawned: 0,
    next: st + .6
  };
  skWave = {
    index,
    phase: "travel",
    spawned: 0,
    total: 0,
    next: st,
    boss: null,
    until: 0,
    eliteCycle: 0,
    nextElite: 12
  };
  if (checkpoint) {
    En.clear();
    for (let [k, a] of checkpoint.inventory) {
      if (Number.isInteger(k) && Vt[k] && a && Number.isFinite(a.rounds) && Number.isFinite(a.reserve)) En.set(k, {
        rounds: Math.max(0, Math.round(a.rounds)),
        reserve: Math.max(0, Math.round(a.reserve))
      });
    }
    if (!En.size) En.set(skContent.startWeapon, {
      rounds: skStarter.cap,
      reserve: skStarter.reserve
    });
    let k = En.has(checkpoint.weapon) ? checkpoint.weapon : [...En.keys()][0],
      a = En.get(k);
    Object.assign(O, {
      index: k,
      rounds: a.rounds,
      reserve: a.reserve,
      upgrades: {
        health: 0,
        armor: 0,
        mag: 0,
        reload: 0,
        drone: 0,
        ...checkpoint.upgrades
      }
    });
    O.hp = Math.max(1, Math.min(skMaxHP(), checkpoint.hp || skPlayer.hp));
    O.armor = Math.max(0, Math.min(skMaxArmor(), checkpoint.armor || 0));
    Rl = Number(checkpoint.kills) || 0;
    st = Number(checkpoint.time) || 0;
    skCampaign.next = st + .6;
  }
  Object.assign(O, {
    x: p.x,
    z: p.z,
    y: 0,
    upper: false,
    yaw: plan.startYaw || 0,
    pitch: 0,
    grounded: true,
    climb: null,
    vy: 0,
    fallPeak: 0,
    acidTick: 0,
    boost: null,
    boosts: 0
  });
  Zo = 0;
  At.position.set(O.x, skPlayer.eyeHeight, O.z);
  At.rotation.copy(Mv.set(O.pitch, O.yaw, 0, "YXZ"));
  At.updateMatrixWorld();
  un = 0;
  Ii = .15;
  ca = 0;
  aa = 0;
  Fr = 0;
  ea = 0;
  Tn = null;
  Ji = 0;
  xl = st + 30;
  skCampaignSupplies();
  ff();
  Cl();
  af?.setWave(index % skTracks.length);
  skCampaignMark();
  skSaveCheckpoint();
  Pi("МИССИЯ " + (index + 1) + " · " + plan.title);
  ri(530, .35, .10, "triangle", 810);
}
function skCampaignMark() {
  let c = skCampaign;
  if (!c) return;
  if (c.plan.powerOut && c.terminal === 0 && c.phase === "combat") skCampaignRoot.traverse(o => {
    if (o.userData.chapterLight) o.intensity = 15;
  });
  for (let [i, q] of c.consoles.entries()) {
    let done = i < c.terminal,
      active = c.phase === "travel" && i === c.terminal || c.phase === "exit" && q.exit;
    q.panel.material.color.setHex(done ? 0x68907f : active ? 0x75ffba : 0xff7758);
    q.ring.visible = active;
    if (q.fx) q.fx.visible = !done;
    if (q.exit) for (let k = 0; k < q.doors.length; k++) q.doors[k].position.x = (k === 0 ? -1 : 1) * (active ? 2.12 : .68);
  }
}
function skCampaignTarget() {
  let c = skCampaign;
  if (!c) return null;
  return c.phase === "exit" ? c.consoles.at(-1) : c.phase === "travel" || c.phase === "combat" && c.holdLeft > 0 ? c.consoles[c.terminal] : null;
}
function skCampaignClose(t) {
  return t && Math.abs(O.y) < 1.2 && Math.hypot(O.x - t.p.x, O.z - t.p.z) < 2.3;
}
function skCampaignInteract() {
  let c = skCampaign,
    t = skCampaignTarget();
  if (!skCampaignClose(t)) return false;
  if (c.phase === "exit") {
    if (c.index === skCampaignPlans.length - 1) {
      c.phase = "win";
      skWave.phase = "win";
      try {
        localStorage.removeItem(skCampaignKey);
      } catch {}
      skCampaignCheckpoint = null;
      Hs("win");
      ie.eyebrow.textContent = "КАМПАНИЯ ЗАВЕРШЕНА";
      ie.title.innerHTML = "НУЛЕВОЙ<br><em>СИГНАЛ</em>";
      ie.subtitle.textContent = "Реактор отключён. Данные сохранены. Эвакуация успешна.";
      ie.results.hidden = false;
      ie.results.textContent = skCampaignPlans.length + "/" + skCampaignPlans.length + " МИССИЙ · " + Sl(st) + " · УБИТО " + Rl;
      ie["start-label"].textContent = "НОВАЯ КАМПАНИЯ";
      return true;
    }
    skCampaignGrant(c.plan);
    skCampaignLoad(c.index + 1);
    return true;
  }
  if (c.phase === "travel") {
    let count = c.plan.counts[c.terminal];
    c.phase = "combat";
    c.holdLeft = t.task?.hold || 0;
    c.holdLast = st;
    skWave.phase = "mobs";
    skWave.spawned = 0;
    skWave.total = Math.round(count * skDifficulty.count);
    skWave.next = st + .2;
    skCampaignMark();
    Pi(t.task?.kind === "power" ? "ПИТАНИЕ ВОССТАНОВЛЕНО · ТРЕВОГА" : c.holdLeft ? "УДЕРЖИВАЙТЕ ЗОНУ · НЕ ОТХОДИТЕ" : "УЗЕЛ АКТИВЕН · ЗАЧИСТИТЕ СЕКТОР");
    skCampaignSupplies();
    ri(230, .28, .10, "triangle", 450);
    return true;
  }
  return false;
}
function skCampaignPrompt() {
  let c = skCampaign,
    t = skCampaignTarget();
  if (skCampaignClose(t)) ie.interact.textContent = c.phase === "exit" ? "E · ПОКИНУТЬ УРОВЕНЬ" : c.phase === "combat" ? "УДЕРЖИВАЙТЕ ЗОНУ · " + Math.ceil(c.holdLeft) + " С" : "E · " + (t.task?.action || "АКТИВИРОВАТЬ УЗЕЛ");else if (c && c.phase !== "exit" && Math.hypot(O.x - c.consoles.at(-1).p.x, O.z - c.consoles.at(-1).p.z) < 2.3) ie.interact.textContent = "ВЫХОД ЗАБЛОКИРОВАН";
}
function skCampaignSpawn() {
  let gate = skSafeSpawn(Ji);
  skCampaign.shovnikSpawnSlot = (skCampaign.shovnikSpawnSlot || 0) + 1;
  Wu(gate, skShovnikSpawn(skCampaign.index,skCampaign.shovnikSpawnSlot) || Jv());
  Ji = (Ji + 1) % Op.length;
}
function skCampaignUpdate() {
  let c = skCampaign;
  if (!c) return;
  let w = skWave;
  if (c.phase === "travel") {
    if (c.patrolSpawned < c.patrol && st >= c.next && Ht.length < skMobBudget) {
      skCampaignSpawn();
      c.patrolSpawned++;
      c.next = st + .45;
    }
    return;
  }
  if (c.phase === "combat") {
    if (c.holdLeft > 0) {
      let dt = Math.min(.15, Math.max(0, st - c.holdLast)),
        q = c.consoles[c.terminal].p;
      c.holdLast = st;
      if (Math.hypot(O.x - q.x, O.z - q.z) <= 9) c.holdLeft = Math.max(0, c.holdLeft - dt);
    }
    if (w.spawned < w.total && st >= w.next && Ht.length < Math.min(skMobBudget, Math.max(24, w.total))) {
      skCampaignSpawn();
      w.spawned++;
      w.next = st + c.plan.delay;
    }
    if (w.spawned >= w.total && !Ht.length && c.holdLeft <= 0) {
      if (c.terminal === c.plan.terminals.length - 1 && c.plan.boss) {
        c.phase = "boss";
        w.phase = "boss";
        Wu(skSafeSpawn(Ji), c.plan.boss);
        w.boss = kn;
        if (kn) kn.hp = kn.maxHp = Math.round(kn.maxHp * skDifficulty.boss);
        Pi("БОСС · " + kn.kind.name);
      } else skCampaignSecure();
    }
  } else if (c.phase === "boss" && !Ht.length) skCampaignSecure();
}
function skCampaignSecure() {
  let c = skCampaign;
  c.holdLeft = 0;
  c.terminal++;
  O.hp = Math.min(skMaxHP(), O.hp + 15);
  O.reserve = Math.min(Vt[O.index].reserve * 2, O.reserve + skCap() * 2);
  if (c.terminal < c.plan.terminals.length) {
    c.phase = "travel";
    skWave.phase = "travel";
    c.patrolSpawned = c.patrol;
    Pi("УЗЕЛ ЗАЧИЩЕН · СЛЕДУЮЩАЯ ЦЕЛЬ");
  } else {
    c.phase = "exit";
    skWave.phase = "exit";
    Pi("ВЫХОД РАЗБЛОКИРОВАН");
  }
  ;
  skCampaignMark();
  skCampaignSupplies();
  ri(570, .30, .08, "triangle", 920);
}
function skCampaignHud() {
  let c = skCampaign;
  if (!c) return;
  let u = skCampaignUI,
    w = skWave,
    p = c.plan,
    t = skCampaignTarget();
  u["progress-label"].textContent = "МИССИЯ";
  ie.wave.textContent = c.index + 1 + "/" + skCampaignPlans.length;
  ie.music.title = af?.track() || "САУНДТРЕК";
  ie["horde-status"].textContent = "АКТИВНО " + Ht.length;
  ie["wave-detail"].textContent = c.phase === "travel" ? "НАЙТИ УЗЕЛ" : c.phase === "combat" ? "ОСТАЛОСЬ " + (w.total - w.spawned + Ht.length) : c.phase === "boss" ? "БОСС" : c.phase === "exit" ? "ВЫХОД ОТКРЫТ" : "МИССИЯ ЗАВЕРШЕНА";
  u["campaign-chapter"].textContent = "МИССИЯ " + (c.index + 1) + " / " + skCampaignPlans.length;
  u["campaign-title"].textContent = p.title;
  u["campaign-task"].textContent = c.phase === "travel" ? (p.tasks?.[c.terminal]?.label || p.brief) + " · " + (c.terminal + 1) + "/" + p.terminals.length : c.phase === "combat" ? (c.holdLeft > 0 ? "Удерживайте зону: " + Math.ceil(c.holdLeft) + " с · " : "Зачистите сектор · ") + (w.total - w.spawned + Ht.length) + " врагов" : c.phase === "boss" ? "Уничтожьте босса" : c.phase === "exit" ? "Доберитесь до открытого выхода" : "Миссия завершена";
  u["campaign-arrow"].hidden = !t;
  u["campaign-range"].hidden = !t;
  if (t) {
    u["campaign-arrow"].style.transform = "rotate(" + (Math.atan2(t.p.x - O.x, -(t.p.z - O.z)) + O.yaw) + "rad)";
    u["campaign-range"].textContent = Math.round(Math.hypot(t.p.x - O.x, t.p.z - O.z)) + " м · " + (t.exit ? "ВЫХОД" : "ЦЕЛЬ");
  }
  ;
  let frac = c.phase === "combat" ? Math.max(0, 1 - (w.total - w.spawned + Ht.length) / Math.max(1, w.total)) : c.phase === "exit" ? 1 : 0;
  u["campaign-progress"].value = Math.min(1, (c.terminal + frac) / p.terminals.length);
}
function skCampaignMap() {
  let t = skCampaignTarget(),
    c = skCampaign;
  if (!c) return;
  let exit = c.consoles.at(-1),
    [ex, ez] = Zi(exit.p.x, exit.p.z);
  Te.save();
  Te.strokeStyle = c.phase === "exit" ? "#76ffba" : "#fa7357";
  Te.lineWidth = 1.4;
  Te.strokeRect(ex - 3, ez - 3, 6, 6);
  if (t) {
    let [x, z] = Zi(t.p.x, t.p.z);
    Te.fillStyle = "#8effc4";
    Te.beginPath();
    Te.moveTo(x, z - 5);
    Te.lineTo(x + 5, z);
    Te.lineTo(x, z + 5);
    Te.lineTo(x - 5, z);
    Te.closePath();
    Te.fill();
    Te.strokeStyle = "#b9ffdb";
    Te.beginPath();
    Te.arc(x, z, 8 + Math.sin(st * 4), 0, Math.PI * 2);
    Te.stroke();
  }
  Te.restore();
}
function skCampaignWorld() {
  let t = skCampaignTarget();
  if (!t) return;
  Ki.set(t.p.x, 2.1, t.p.z);
  UM.copy(Ki).applyMatrix4(At.matrixWorldInverse);
  if (UM.z >= -.1) return;
  Ki.project(At);
  if (Math.abs(Ki.x) > .85 || Math.abs(Ki.y) > .8 || Ki.z > 1) return;
  let x = (Ki.x + 1) * tn.canvas.width / 2,
    y = (1 - Ki.y) * tn.canvas.height / 2;
  tn.save();
  tn.fillStyle = "#a3ffcf";
  tn.strokeStyle = "#101d1d";
  tn.lineWidth = 3;
  tn.beginPath();
  tn.moveTo(x, y - 8);
  tn.lineTo(x + 8, y);
  tn.lineTo(x, y + 8);
  tn.lineTo(x - 8, y);
  tn.closePath();
  tn.stroke();
  tn.fill();
  tn.textAlign = "center";
  tn.font = "bold 12px monospace";
  let s = (t.exit ? "ВЫХОД" : "УЗЕЛ") + " · " + Math.round(Math.hypot(t.p.x - O.x, t.p.z - O.z)) + " м";
  tn.strokeText(s, x, y - 15);
  tn.fillText(s, x, y - 15);
  tn.restore();
}
function skMenuSelect(mode) {
  skMenuMode = mode;
  let u = skCampaignUI,
    save = skReadCheckpoint();
  u["mode-campaign"].setAttribute("aria-pressed", String(mode === "campaign"));
  u["mode-survival"].setAttribute("aria-pressed", String(mode === "survival"));
  u["campaign-resume-label"].hidden = mode !== "campaign" || !save;
  u["campaign-resume"].checked = !!save;
  ie.eyebrow.textContent = mode === "campaign" ? "КАМПАНИЯ · ОПЕРАЦИЯ НУЛЕВОЙ СИГНАЛ" : "РЕЖИМ ВЫЖИВАНИЯ";
  ie.subtitle.innerHTML = mode === "campaign" ? "Пять отдельных 3D-уровней новой кампании. Разведка, восстановление связи, карантин и зачистка.<br>Прогресс сохраняется между миссиями." : "Балтийский остров · секретный сектор на побережье.<br>Шесть волн. Шесть боссов. Последний — один на один.";
  ie["start-label"].textContent = mode === "campaign" ? save ? "ПРОДОЛЖИТЬ КАМПАНИЮ" : "НАЧАТЬ КАМПАНИЮ" : "НАЧАТЬ ВЫЖИВАНИЕ";
}
function skStartSelected() {
  let checkpoint = skGameMode === "campaign" && ht === "dead" ? skCampaignCheckpoint || skReadCheckpoint() : skMenuMode === "campaign" && skCampaignUI["campaign-resume"].checked ? skReadCheckpoint() : null;
  let mode = skMenuMode;
  if (skGameMode === "campaign" && ht === "dead") mode = "campaign";
  skRestoreIsland();
  skGameMode = "survival";
  if (checkpoint?.difficulty && skDifficulties[checkpoint.difficulty]) ie.difficulty.value = checkpoint.difficulty;
  yM();
  if (mode === "campaign") {
    skGameMode = "campaign";
    skCampaignLoad(checkpoint?.index || 0, checkpoint);
  } else {
    skCampaign = null;
    document.getElementById("progress-label").textContent = "ВОЛНА";
  }
}
function skBackToMenu() {
  skRestoreIsland();
  skGameMode = "survival";
  yM();
  Hs("menu");
  ie.title.innerHTML = "СЕКТОР<br><em>КРЕСТ</em>";
  ie.results.hidden = true;
  skMenuSelect(skMenuMode);
}
skCampaignUI["mode-campaign"].addEventListener("click", () => skMenuSelect("campaign"));
skCampaignUI["mode-survival"].addEventListener("click", () => skMenuSelect("survival"));
skCampaignUI["menu-back"].addEventListener("click", skBackToMenu);
skCampaignUI["campaign-resume"].addEventListener("change", () => {
  ie["start-label"].textContent = skCampaignUI["campaign-resume"].checked ? "ПРОДОЛЖИТЬ КАМПАНИЮ" : "НАЧАТЬ КАМПАНИЮ";
});
skMenuSelect("survival");
