// Физика скелета и столкновения тела с уровнем.
const skRagBones = [["Hips", null, .165, .48, "Spine"], ["Spine", "Hips", .151, .56, "Spine1"], ["Spine1", "Spine", .176, .58, "Spine2"], ["Spine2", "Spine1", .171, .53, "Neck"], ["Neck", "Spine2", .076, .78, "Head"], ["Head", "Neck", .093, .70, "HeadTop_End"], ["HeadTop_End", "Head", .072, .95, null], ...["Left", "Right"].flatMap(side => [[side + "Shoulder", "Spine2", .090, .75, side + "Arm"], [side + "Arm", side + "Shoulder", .086, .81, side + "ForeArm"], [side + "ForeArm", side + "Arm", .072, 1.0, side + "Hand"], [side + "Hand", side + "ForeArm", .072, 1.3, null], [side + "UpLeg", "Hips", .099, .61, side + "Leg"], [side + "Leg", side + "UpLeg", .087, .86, side + "Foot"], [side + "Foot", side + "Leg", .077, 1.0, side + "ToeBase"], [side + "ToeBase", side + "Foot", .052, 1.3, null]])];
const skRagFrame = new ze(),
  skRagA = new L(),
  skRagB = new L(),
  skRagC = new L();
const skRagQuat = new jt();
function skRagPelvisFrame(nodes, out) {
  const hips = nodes.Hips.p,
    up = skRagB.subVectors(nodes.Spine1.p, hips).normalize();
  const across = skRagA.subVectors(nodes.LeftUpLeg.p, nodes.RightUpLeg.p);
  across.addScaledVector(up, -across.dot(up)).normalize();
  if (across.lengthSq() < .5 || up.lengthSq() < .5) return false;
  skRagC.crossVectors(across, up).normalize();
  out.setFromRotationMatrix(skRagFrame.makeBasis(across, up, skRagC));
  return true;
}
function skCreateRagdoll(e, hit) {
  const rig = e.gruntRig;
  if (!rig || Bs.filter(q => q.ragdoll && !q.ragdoll.sleeping).length >= (bv ? 4 : 8)) return null;
  e.mesh.updateWorldMatrix(true, true);
  const nodes = {};
  for (const [name, parent, radius, mass, child] of skRagBones) {
    if (e.crawl && /(UpLeg|Leg|Foot|Toe)/.test(name)) continue;
    if (rig.removed.has("armLeft") && /^Left(Arm|ForeArm|Hand)$/.test(name) || rig.removed.has("armRight") && /^Right(Arm|ForeArm|Hand)$/.test(name) || rig.removed.has("head") && /^Head/.test(name)) continue;
    const bone = skGruntBone(rig.root, name);
    if (!bone) continue;
    const p = bone.getWorldPosition(new L());
    const rotation = bone.getWorldQuaternion(new jt());
    nodes[name] = {
      bone,
      parent,
      child,
      p,
      old: p.clone(),
      last: p.clone(),
      start: p.clone(),
      rotation,
      radius: radius * e.heightScale,
      inv: mass
    };
  }
  if (!nodes.Hips || !nodes.Spine1) return null;
  const direction = new L(hit?.direction?.x || 0, hit?.direction?.y || 0, hit?.direction?.z || 0);
  if (direction.lengthSq() < .01) direction.set(Math.sin(e.mesh.rotation.y), .04, Math.cos(e.mesh.rotation.y));
  direction.normalize();
  const mass = e.id === "runner" ? 1.68 : e.id === "spitter" ? .91 : 1;
  const impulse = Wi.clamp((1.91 + (hit?.force || 0) * 1.52 + Math.sqrt(Math.max(0, hit?.damage || 0)) * .155) * mass * (hit?.afterClip ? .62 : 1), 1.1, 7.9);
  const travel = Math.min(3.0, e.moveSpeed || 0) * .33,
    yaw = e.mesh.rotation.y;
  const motion = new L(Math.sin(yaw) * travel, 0, Math.cos(yaw) * travel);
  if (e.vault) {
    const v = e.vault,
      u = Math.max(v.duration, .1);
    motion.set(v.dx / u, v.velocity - 11.5 * v.time, v.dz / u).clampLength(0, 4.0);
  } else if (e.mesh.position.climb) motion.y = (e.mesh.position.climb.target >= e.mesh.position.y ? 1 : -1) * 1.5;
  const loc = new L(hit?.x ?? nodes.Spine2?.p.x ?? nodes.Hips.p.x, hit?.y ?? nodes.Spine2?.p.y ?? nodes.Hips.p.y, hit?.z ?? nodes.Spine2?.p.z ?? nodes.Hips.p.z);
  for (const [name, n] of Object.entries(nodes)) {
    const focus = 1 / (1 + 2.6 * n.p.distanceToSquared(loc));
    const strength = (/(Foot|Toe)/.test(name) ? .47 : /(UpLeg|Leg)/.test(name) ? .71 : 1) * (.72 + focus * .57);
    n.old.addScaledVector(motion, -1 / 90).addScaledVector(direction, -impulse * strength / 90);
    n.old.y -= ((e.vault ? 0 : .31) + focus * .23 + (hit?.part === "head" ? .23 : 0)) / 90;
  }
  const bonds = [];
  const link = (a, b, k, minOnly = false) => {
    if (!nodes[a] || !nodes[b]) return;
    const l = nodes[a].p.distanceTo(nodes[b].p);
    if (l > .001) bonds.push({
      a: nodes[a],
      b: nodes[b],
      l: l * (minOnly ? .64 : 1),
      k,
      minOnly
    });
  };
  for (const [name, n] of Object.entries(nodes)) {
    if (n.parent) link(name, n.parent, .96);
    if (nodes[n.child]) n.axis = nodes[n.child].p.clone().sub(n.p).normalize();
  }
  for (const [a, b, k] of [["LeftUpLeg", "RightUpLeg", .98], ["LeftUpLeg", "Spine1", .91], ["RightUpLeg", "Spine1", .91], ["Hips", "Spine1", .95], ["Hips", "Spine2", .84], ["Spine", "Spine2", .91], ["Spine1", "Neck", .86], ["LeftShoulder", "RightShoulder", .94], ["LeftArm", "RightArm", .80], ["LeftArm", "Spine1", .85], ["RightArm", "Spine1", .85], ["LeftArm", "Neck", .82], ["RightArm", "Neck", .82], ["Neck", "HeadTop_End", .57]]) link(a, b, k);
  for (const side of ["Left", "Right"]) {
    link(side + "Arm", side + "Hand", .70, true);
    link(side + "UpLeg", side + "Foot", .80, true);
  }
  const basis = new jt();
  const pelvis = nodes.LeftUpLeg && nodes.RightUpLeg && skRagPelvisFrame(nodes, basis) ? basis.invert() : null;
  const points = Object.values(nodes);
  return {
    nodes,
    points,
    bonds,
    pelvis,
    pending: 0,
    resting: 0,
    sleeping: false,
    contacts: 0
  };
}
function skRagSurface(x, z, bottom, r) {
  const tolerance = .12;
  let y = 0;
  if (bottom >= Ke - tolerance && wi(x, z) && !ol(x, z)) y = Ke;
  const ramp = skRampAt(x, z)?.y || 0,
    bridge = Bu(x, z);
  if (ramp <= bottom + tolerance) y = Math.max(y, ramp);
  if (bridge <= bottom + tolerance) y = Math.max(y, bridge);
  for (const b of skNearCover(x, z)) {
    if (b.top > y && bottom >= b.top - tolerance && skOnBox(x, z, b, r * .64)) y = b.top;
  }
  return y;
}
function skRagSideBlocked(x, y, z, r) {
  return qp(x, y, z) || qp(x + r, y, z) || qp(x - r, y, z) || qp(x, y, z + r) || qp(x, y, z - r);
}
function skRagContact(n) {
  const {
    p,
    last,
    old,
    radius: r
  } = n;
  const height = skRagSurface(p.x, p.z, Math.max(p.y, last.y) - r, r) + r;
  if (p.y < height || last.y >= height && p.y < height + .006) {
    p.y = height;
    old.y = height;
    if (!n.contact) {
      old.x = Wi.lerp(old.x, p.x, .36);
      old.z = Wi.lerp(old.z, p.z, .36);
    }
    n.contact = true;
  }
  if (skRagSideBlocked(p.x, p.y, p.z, r * .83)) {
    if (!skRagSideBlocked(last.x, p.y, p.z, r * .83)) {
      p.x = last.x;
      old.x = p.x;
    } else if (!skRagSideBlocked(p.x, p.y, last.z, r * .83)) {
      p.z = last.z;
      old.z = p.z;
    } else if (!skRagSideBlocked(last.x, p.y, last.z, r * .83)) {
      p.x = last.x;
      p.z = last.z;
      old.x = p.x;
      old.z = p.z;
    }
  }
  if (p.y > last.y && qp(p.x, p.y + r, p.z) && !qp(p.x, last.y + r, p.z)) {
    p.y = last.y;
    old.y = p.y;
  }
}
function skRagSolve(r) {
  for (const n of r.points) {
    const {
      p,
      old,
      last
    } = n;
    n.contact = false;
    last.copy(p);
    p.set(p.x + (p.x - old.x) * .982, p.y + (p.y - old.y) * .982 - 11.3 / (90 * 90), p.z + (p.z - old.z) * .982);
    old.copy(last);
    skRagContact(n);
  }
  for (let step = 0; step < 5; step++) {
    for (const {
      a,
      b,
      l,
      k,
      minOnly
    } of r.bonds) {
      const delta = skRagA.subVectors(b.p, a.p),
        dist = delta.length();
      if (dist < 1e-5 || minOnly && dist >= l) continue;
      const shift = k * (dist - l) / (dist * (a.inv + b.inv));
      a.p.addScaledVector(delta, shift * a.inv);
      b.p.addScaledVector(delta, -shift * b.inv);
    }
    for (const n of r.points) skRagContact(n);
  }
  let v = 0,
    contacts = 0;
  for (const n of r.points) {
    v += n.p.distanceToSquared(n.last);
    if (n.contact) contacts++;
  }
  r.contacts = contacts;
  if (contacts >= 3 && v / r.points.length < .000015) r.resting += 1 / 90;else r.resting = 0;
}
const skRagRotation = new jt(),
  skRagParent = new jt(),
  skRagDelta = new jt();
function skRagPose(r) {
  for (const [name, n] of Object.entries(r.nodes)) {
    const b = n.bone;
    b.position.copy(b.parent.worldToLocal(skRagA.copy(n.p)));
    skRagRotation.copy(n.rotation);
    if (name === "Hips" && r.pelvis && skRagPelvisFrame(r.nodes, skRagQuat)) {
      skRagRotation.premultiply(skRagQuat.multiply(r.pelvis));
    } else if (n.axis && r.nodes[n.child]) {
      skRagB.subVectors(r.nodes[n.child].p, n.p);
      if (skRagB.lengthSq() > 1e-6) skRagRotation.premultiply(skRagQuat.setFromUnitVectors(n.axis, skRagB.normalize()));
    } else if (r.nodes[n.parent]) {
      const parent = r.nodes[n.parent];
      const changed = parent.bone.getWorldQuaternion(skRagQuat).multiply(skRagDelta.copy(parent.rotation).invert());
      skRagRotation.premultiply(changed);
    }
    b.quaternion.copy(b.parent.getWorldQuaternion(skRagParent).invert().multiply(skRagRotation));
    b.updateWorldMatrix(false, false);
  }
}
function skTickRagdoll(e, dt) {
  const r = e.ragdoll;
  if (r.sleeping) return;
  r.pending = Math.min(.09, r.pending + dt);
  let changed = false;
  while (r.pending >= 1 / 90) {
    skRagSolve(r);
    r.pending -= 1 / 90;
    changed = true;
  }
  if (!changed) return;
  skRagPose(r);
  const d = e.death,
    body = r.nodes.Spine1;
  const landed = r.contacts >= 3;
  if (landed) {
    const y = skRagSurface(body.p.x, body.p.z, body.p.y - body.radius, body.radius);
    d.stain.visible = true;
    d.stain.position.set(body.p.x, y + .028, body.p.z);
    const spread = Math.min(1, d.age * .93);
    d.stain.scale.set(.28 + .55 * spread, 1, .22 + .38 * spread);
  }
  if (r.resting > .36 || landed && d.age > 5.0) r.sleeping = true;
}
