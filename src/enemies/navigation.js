// Навигация, упрощённые модели и дальняя симуляция.
// Collision-tested navigation mesh. Separate nodes at each walkable height, including under the bridge.
const skNavGraphs = new Map(),
  skNavStep = 2;
function skNavProfile(rad, height) {
  return rad > .6 ? [.67, Math.max(4.7, height)] : rad > .45 ? [.57, 3.5] : [.35, 2.18];
}
function skNavLine(a, b, r, height) {
  let y = a.y,
    steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / .16));
  for (let i = 1; i <= steps; i++) {
    let f = i / steps,
      q = zu(a.x + (b.x - a.x) * f, a.z + (b.z - a.z) * f, y, r, height);
    if (q === null) return false;
    y = q;
  }
  return Math.abs(y - b.y) < .12;
}
function skNavGraph(rad, height) {
  let [r, h] = skNavProfile(rad, height),
    key = r.toFixed(2);
  if (skNavGraphs.has(key)) return skNavGraphs.get(key);
  let g = {
      r,
      h,
      nodes: [],
      grid: new Map(),
      fields: new Map()
    },
    cell = (x, z) => x + ',' + z;
  function add(x, z, y) {
    if (!Number.isFinite(y) || zu(x, z, y, r, h) === null || Math.abs(zu(x, z, y, r, h) - y) > .12) return null;
    let id = g.nodes.length,
      n = {
        id,
        x,
        y,
        z,
        edges: []
      };
    g.nodes.push(n);
    let k = cell(Math.round(x / skNavStep), Math.round(z / skNavStep));
    if (!g.grid.has(k)) g.grid.set(k, []);
    g.grid.get(k).push(n);
    return n;
  }
  for (let x = -62; x <= 62; x += skNavStep) for (let z = -62; z <= 62; z += skNavStep) {
    if (!Fs(x, z, r)) continue;
    let ys = [0],
      b = Bu(x, z),
      rp = skRampAt(x, z, -r * .35);
    if (b > .01) ys.push(b);
    if (rp && rp.y > .01) ys.push(rp.y);
    if (wi(x, z) && Lu(x, z, r)) ys.push(Ke);
    for (let y of new Set(ys)) add(x, z, y);
  }
  // Directed edges are sampled with the same physical collision function as NPC locomotion.
  for (let a of g.nodes) {
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      if (!dx && !dz) continue;
      for (let b of g.grid.get(cell(a.x / skNavStep + dx, a.z / skNavStep + dz)) || []) {
        if (Math.abs(a.y - b.y) > 1.5) continue;
        if (skNavLine(a, b, r, h)) a.edges.push({
          to: b,
          cost: Math.hypot(a.x - b.x, a.z - b.z)
        });
      }
    }
  }
  // Ladder approaches are exact, with explicit climb links between the two levels.
  for (let l of Ti) {
    let low = add(l.bx, l.bz, 0),
      high = add(l.bx, l.bz, Ke);
    if (!low || !high) continue;
    for (let a of [low, high]) {
      let cx = Math.round(a.x / skNavStep),
        cz = Math.round(a.z / skNavStep);
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) for (let b of g.grid.get(cell(cx + dx, cz + dz)) || []) {
        if (a === b || Math.abs(a.y - b.y) > .12 || Math.hypot(a.x - b.x, a.z - b.z) > 4) continue;
        let cost = Math.hypot(a.x - b.x, a.z - b.z);
        if (skNavLine(a, b, r, h)) a.edges.push({
          to: b,
          cost
        });
        if (skNavLine(b, a, r, h)) b.edges.push({
          to: a,
          cost
        });
      }
    }
    low.edges.push({
      to: high,
      cost: 6,
      ladder: l
    });
    high.edges.push({
      to: low,
      cost: 6,
      ladder: l
    });
  }
  g.reverse = Array.from({
    length: g.nodes.length
  }, () => []);
  for (let a of g.nodes) for (let edge of a.edges) g.reverse[edge.to.id].push({
    from: a,
    cost: edge.cost,
    ladder: edge.ladder
  });
  skNavGraphs.set(key, g);
  return g;
}
function skNavNearby(g, p, rings = 2) {
  let cx = Math.round(p.x / skNavStep),
    cz = Math.round(p.z / skNavStep),
    all = [];
  for (let dx = -rings; dx <= rings; dx++) for (let dz = -rings; dz <= rings; dz++) for (let n of g.grid.get(cx + dx + ',' + (cz + dz)) || []) all.push(n);
  return all;
}
function skNavAnchor(g, p, r, h, field = null) {
  let choices = skNavNearby(g, p),
    best = null,
    score = Infinity;
  for (let n of choices) {
    let d = Math.hypot(n.x - p.x, n.z - p.z),
      dy = Math.abs(n.y - p.y);
    if (d > 5 || dy > 1.8 || field && !Number.isFinite(field.dist[n.id])) continue;
    let s = d + dy * 2 + (field ? Math.min(12, field.dist[n.id]) * .04 : 0);
    if (s >= score || !skNavLine(p, n, r, h)) continue;
    best = n;
    score = s;
  }
  return best;
}
function skNavGoal(g, p) {
  let best = null,
    score = Infinity;
  for (let n of skNavNearby(g, p, 3)) {
    let dy = Math.abs(n.y - p.y),
      d = Math.hypot(n.x - p.x, n.z - p.z),
      s = d + dy * 3;
    if (!n.edges.length || s >= score) continue;
    best = n;
    score = s;
  }
  return best;
}
function skNavField(g, goal) {
  let found = g.fields.get(goal.id);
  if (found) {
    g.fields.delete(goal.id);
    g.fields.set(goal.id, found);
    return found;
  }
  let count = g.nodes.length,
    dist = new Float32Array(count).fill(Infinity),
    next = new Array(count),
    heap = [];
  dist[goal.id] = 0;
  function push(n, d) {
    let i = heap.length;
    heap.push([n, d]);
    while (i) {
      let p = i - 1 >> 1;
      if (heap[p][1] <= d) break;
      heap[i] = heap[p];
      i = p;
    }
    heap[i] = [n, d];
  }
  function pop() {
    let v = heap[0],
      a = heap.pop();
    if (heap.length) {
      let i = 0;
      while (i * 2 + 1 < heap.length) {
        let c = i * 2 + 1;
        if (c + 1 < heap.length && heap[c + 1][1] < heap[c][1]) c++;
        if (heap[c][1] >= a[1]) break;
        heap[i] = heap[c];
        i = c;
      }
      heap[i] = a;
    }
    return v;
  }
  push(goal, 0);
  while (heap.length) {
    let [n, d] = pop();
    if (d > dist[n.id] + .0001) continue;
    for (let e of g.reverse[n.id]) {
      let v = d + e.cost,
        id = e.from.id;
      if (v + .0001 >= dist[id]) continue;
      dist[id] = v;
      next[id] = {
        to: n,
        ladder: e.ladder
      };
      push(e.from, v);
    }
  }
  found = {
    dist,
    next,
    goal
  };
  g.fields.set(goal.id, found);
  if (g.fields.size > 8) g.fields.delete(g.fields.keys().next().value);
  return found;
}
function skEnemyRoute(e, t, l, rad) {
  let height = e.height + .05,
    dy = Math.abs(t.y - l.y),
    d = Math.hypot(t.x - l.x, t.z - l.z);
  if (d < 9 && dy < .9 && skNavLine(t, l, rad, height)) return l;
  let g = skNavGraph(rad, height),
    goal = skNavGoal(g, l);
  if (!goal) return e.nav || l;
  let f = skNavField(g, goal),
    a = skNavAnchor(g, t, rad, height, f);
  if (!a) {
    e.navStall = (e.navStall || 0) + .2;
    return e.nav || l;
  }
  let edge = f.next[a.id],
    approach = Math.hypot(a.x - t.x, a.z - t.z);
  if (!edge) return approach > .25 ? a : l;
  if (edge.ladder) {
    if (approach < .60) {
      Uu(t, edge.ladder, edge.to.y);
      e.nav = null;
      return null;
    }
    return a;
  }
  // Look ahead only if the real collision model confirms the complete segment.
  let best = approach > .24 ? a : null,
    cur = a;
  for (let k = 0; k < 3; k++) {
    let step = f.next[cur.id];
    if (!step || step.ladder) break;
    let v = step.to;
    if (!skNavLine(t, v, rad, height)) break;
    best = v;
    cur = v;
  }
  return best || edge.to;
}
// Detect genuine movement failure, not intentional ranged attacks, freezing or ladder use.
function skNavProgress(e, t, dt, requested, rad) {
  if (!requested || t.climb || e.freeze > 0) {
    e.navWatch = null;
    return;
  }
  let p = e.navWatch;
  if (!p) {
    e.navWatch = {
      x: t.x,
      y: t.y,
      z: t.z,
      at: st
    };
    return;
  }
  if (st - p.at < 2.5) return;
  let moved = Math.hypot(t.x - p.x, t.y - p.y, t.z - p.z);
  e.navWatch = {
    x: t.x,
    y: t.y,
    z: t.z,
    at: st
  };
  if (moved > .45) {
    e.navStall = 0;
    return;
  }
  e.navStall = (e.navStall || 0) + 1;
  e.navAt = 0;
  e.nav = null;
  let g = skNavGraph(rad, e.height + .05),
    a = skNavAnchor(g, t, rad, e.height + .05);
  if (a && Math.hypot(a.x - t.x, a.z - t.z) > .25) {
    e.navEscape = a;
    e.navEscapeUntil = st + 2.5;
  }
}
const skProxyDummy = new $e(),
  skProxyColor = new Ce(),
  skProxyMax = 1600;
let skProxyRounded = null,
  skProxyLegacy = null;
function skInitProxyMeshes() {
  if (bv || skProxyMeshes) return;
  let material = ut(0xffffff, .93, .02),
    head = new gr(.5, 0),
    group = new $e();
  let shape = (profile, n) => skRing(group, profile, material, n).geometry;
  let torso = shape([[-.5, .08, .08], [-.42, .37, .37], [-.16, .44, .45], [.24, .50, .48], [.40, .43, .38], [.5, .12, .12]], 10),
    limb = shape([[-.5, .08, .08], [-.42, .36, .36], [-.05, .43, .43], [.30, .48, .48], [.43, .34, .34], [.5, .06, .06]], 8),
    skull = new gr(.5, 1);
  skProxyRounded = [torso, skull, limb, limb, limb, limb];
  skProxyLegacy = [Rv, head, Rv, Rv, Rv, Rv];
  skProxyMeshes = Array.from({
    length: 6
  }, (_, k) => {
    let m = new yo(skProxyRounded[k], material, skProxyMax);
    m.count = 0;
    m.frustumCulled = false;
    m.instanceMatrix.setUsage(35048);
    tt.add(m);
    return m;
  });
}
function skProxyPart(k, i, x, y, z, sx, sy, sz, yaw, pitch, color) {
  let m = skProxyMeshes[k],
    o = skProxyDummy;
  o.position.set(x, y, z);
  o.rotation.set(pitch, yaw, 0, "YXZ");
  o.scale.set(sx, sy, sz);
  o.updateMatrix();
  m.setMatrixAt(i, o.matrix);
  const colors = m.userData.colors ??= new Int32Array(skProxyMax).fill(-1);
  if (colors[i] !== color) {
    colors[i] = color;
    skProxyColor.setHex(color);
    m.setColorAt(i, skProxyColor);
    m.userData.colorDirty = true;
  }
}
function skUpdateProxy(now) {
  if (bv) return;
  skInitProxyMeshes();
  let shapes = skGameMode === "survival" ? skProxyRounded : skProxyLegacy;
  for (let k = 0; k < 6; k++) if (skProxyMeshes[k].geometry !== shapes[k]) skProxyMeshes[k].geometry = shapes[k];
  if (now < skProxyAt) return;
  skProxyAt = now + (Ht.length > 480 ? 32 : Ht.length > 210 ? 22 : 14);
  let index = 0;
  for (let e of Ht) {
    if (e.kind.alwaysDetailed || e.detailed || index >= skProxyMax) continue;
    let x = e.renderPos.x,
      y = e.renderPos.y,
      z = e.renderPos.z,
      stand = e.standHeight || e.height,
      yaw = e.mesh.rotation.y,
      sn = Math.sin(yaw),
      cs = Math.cos(yaw),
      phase = e.gaitPhase,
      gait = Math.sin(phase) * e.motionWeight,
      bodyCol = e.kind.clothes,
      skin = e.kind.color;
    let width = (skShapes[e.id]?.width || .52) * (stand / 1.76) * e.widthScale,
      depth = (skShapes[e.id]?.depth || .32) * (stand / 1.76),
      c = e.crawl;
    const strike = skEnemyStrike(e),
      duck = e.vault ? .22 : 0,
      lean = e.motionWeight * e.motionProfile.lean;
    let torso = c ? stand * .53 : stand * (lean * .22 + strike * .11),
      head = c ? stand * .86 : stand * (lean * .43 + strike * .15),
      bob = c ? .02 : Math.abs(gait) * .05 - duck;
    skProxyPart(0, index, x + sn * torso, y + (c ? .27 : stand * .60) + bob, z + cs * torso, width, stand * .42, depth, yaw, c ? Math.PI * .47 : lean + strike * .20 + duck, bodyCol);
    skProxyPart(1, index, x + sn * head, y + (c ? .43 : stand * .88) + bob, z + cs * head, stand * .225, stand * .255, stand * .22, yaw, 0, skin);
    for (let side of [-1, 1]) {
      let k = side < 0 ? 2 : 3,
        armKey = side < 0 ? "armLeft" : "armRight",
        missing = e.visualReady && !e.parts[armKey],
        w = width * .66,
        d = c ? stand * .62 : gait * side * stand * .12,
        pitch = (c ? Math.PI * .33 + gait * side * .55 : gait * side * e.motionProfile.arm - .18) - strike * (side === e.attackSide ? .82 : .40) - (e.vault ? .48 : 0);
      skProxyPart(k, index, x + cs * side * w + sn * d, y + (c ? .24 : stand * .58), z - sn * side * w + cs * d, missing ? 0 : stand * .085, missing ? 0 : stand * .34, missing ? 0 : stand * .085, yaw, pitch, skin);
      let legKey = side < 0 ? "legLeft" : "legRight",
        gone = c || e.visualReady && !e.parts[legKey],
        stride = gait * side * stand * .105;
      skProxyPart(side < 0 ? 4 : 5, index, x + cs * side * width * .25 + sn * stride, y + stand * .23, z - sn * side * width * .25 + cs * stride, gone ? 0 : stand * .10, gone ? 0 : stand * .44, gone ? 0 : stand * .105, yaw, -gait * side * e.motionProfile.leg - (e.vault ? .49 : 0), bodyCol);
    }
    index++;
  }
  for (let m of skProxyMeshes) {
    m.count = index;
    m.instanceMatrix.needsUpdate = true;
    if (m.userData.colorDirty) {
      m.instanceColor.needsUpdate = true;
      m.userData.colorDirty = false;
    }
  }
}
function skHordeLOD(now) {
  if (ht !== "play") {
    if (!Ht.length && skProxyMeshes) for (let m of skProxyMeshes) m.count = 0;
    return;
  }
  skRefreshGruntModels(now);
  for (const e of Ht) if (e.kind.alwaysDetailed) skEnsureModel(e,true);
  if (bv) {
    for (let e of Ht) skEnsureModel(e, true);
    return;
  }
  if (now >= skLODAt) {
    skLODAt = now + 230;
    const survival = skGameMode === "survival";
    let near = Ht.filter(e => !e.flying && !e.special && !e.kind.alwaysDetailed).map(e => {
      const d = Math.hypot(e.mesh.position.x - O.x, e.mesh.position.z - O.z);
      return {
        e,
        d,
        priority: e.isBoss ? -1000 : d - (survival && e.detailed ? 1.5 : 0)
      };
    }).sort((a, b) => a.priority - b.priority);
    let cap = survival ? Math.max(24, skDetailLimit) : skDetailLimit;
    let desired = new Set(near.filter(q => q.e.isBoss || q.d < 39).slice(0, cap).map(q => q.e)),
      builds = 0;
    skProxyAt = 0;
    for (let {
      e,
      d
    } of near) {
      if (desired.has(e)) {
        if (e.visualReady || builds < (skGameMode === "survival" ? 10 : 6) || e.isBoss) {
          if (!e.visualReady) builds++;
          skEnsureModel(e, true);
        }
      } else if (e.detailed) {
        tt.remove(e.mesh);
        e.detailed = false;
        e.lastDetailed = st;
      } else if (e.visualReady && !e.crawl && !e.detached && d > 58 && st - e.lastDetailed > 5 && st - e.lastHit > 8) skDropModel(e);
    }
  }
  skUpdateProxy(now);
}
function skTrackEnemyVisuals(dt) {
  if (ht !== "play") return;
  const detailedBlend = 1 - Math.exp(-dt * 26),
    proxyBlend = 1 - Math.exp(-dt * 15);
  for (const e of Ht) {
    const p = e.mesh.position;
    if (!e.flying) {
      const climbing = !!p.climb;
      const move = climbing ? 2.10 : e.vault ? 0 : e.moveSpeed;
      e.animSpeed = Wi.lerp(e.animSpeed, move, 1 - Math.exp(-dt * 12));
      e.motionWeight = Wi.clamp(e.animSpeed / (e.crawl ? .78 : e.run ? 3.5 : 1.55), 0, 1);
      const stride = climbing ? 1.13 : e.crawl ? 1.0 : e.motionProfile.stride;
      const strideRate = Math.min(23, Math.PI * 2 * e.animSpeed / (stride * (1 + Math.max(0, e.animSpeed - 4) * .12)));
      e.gaitPhase = (e.gaitPhase + strideRate * dt) % (Math.PI * 2);
    }
    if (e.renderPos.distanceToSquared(p) > 16) e.renderPos.copy(p);else e.renderPos.lerp(p, e.detailed ? detailedBlend : proxyBlend);
    skUpdateNewActorVisual(e,dt);
    skUpdateEquipmentVisual(e,dt);
    if (!e.detailed || !e.visualReady) continue;
    const distanceSq = (p.x - O.x) ** 2 + (p.z - O.z) ** 2;
    if (!e.flying) {
      e.animDt += dt;
      if (distanceSq < 26 ** 2 || e.animDt >= .055) {
        if (e.gruntRig) skGruntAnimate(e, e.animDt);else skAnimateZombie(e, e.animDt);
        e.animDt = 0;
      }
    }
    const dx = e.renderPos.x - p.x,
      dz = e.renderPos.z - p.z,
      dy = e.renderPos.y - p.y;
    const c = Math.cos(e.mesh.rotation.y),
      s = Math.sin(e.mesh.rotation.y);
    e.body.position.x = dx * c - dz * s;
    e.body.position.z = dx * s + dz * c;
    // The animation owns the Y bob. Only smooth horizontal movement for detailed models.
    if (e.flying || e.vault) e.body.position.y = dy;
    e.shadow.position.x = dx * c - dz * s;
    e.shadow.position.z = dx * s + dz * c;
    e.shadow.position.y = e.flying || e.vault ? skFloor(e.renderPos.x, e.renderPos.z, e.renderPos.y, false) + .023 - p.y : .019;
    e.shadow.visible = !e.disguised && !e.smokeActive && distanceSq < 26 ** 2;
  }
}
