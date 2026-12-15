// Инвентарь, выстрелы, трассеры и подбор припасов.
let skIskraReload = 0,
  skIskraReloadStage = 0;
function skIskraSound(key, amp = .58, limit = null) {
  if (wn || !sn || sn.state !== "running") return false;
  return !!skPlayClip(sn, "iskra:" + key, sn.currentTime + .003, amp, 1, 0, sn.destination, limit);
}
function skIskraDraw() {
  if (wn || !sn) return;
  if (sn.state === "running") skIskraSound("draw", .48, .60);else sn.resume().then(() => {
    if (ht === "play" && O.index === 0) skIskraSound("draw", .48, .60);
  }).catch(() => {});
}
function Ml() {
  let i = Vt[O.index];
  if (ht !== "play" || un || O.rounds >= skCap() || !O.reserve) return;
  un = skReloadTime();
  if (O.index === 0) {
    skIskraReload = un;
    skIskraReloadStage = 1;
    if (!skIskraSound("clipout")) ri(300, .09, .055, "triangle", 150);
  } else ri(300, .09, .055, "triangle", 150);
}
function ff() {
  let i = [...En.keys()].map((e, t) => {
    let n = document.createElement("b");
    return n.textContent = String(t + 1), n.title = Vt[e].name, e === O.index && (n.className = "active"), n;
  });
  ie["weapon-slots"].replaceChildren(...i);
}
function df(i) {
  if (ht !== "play" || i === O.index || !En.has(i)) return;
  En.set(O.index, {
    rounds: O.rounds,
    reserve: O.reserve
  });
  let e = En.get(i);
  Object.assign(O, {
    index: i,
    rounds: e.rounds,
    reserve: e.reserve
  }), un = 0, skIskraReloadStage = 0, Ii = Math.max(Ii, .12), Cl(), ff();
  if (i === 0) skIskraDraw();
}
function skAutoWeapon() {
  if (ht !== "play" || O.rounds > 0 || O.reserve > 0 || un) return false;
  const slots = [...En.keys()],
    at = slots.indexOf(O.index);
  for (let i = 1; i < slots.length; i++) {
    let index = slots[(at + i) % slots.length],
      ammo = En.get(index);
    if (ammo && (ammo.rounds > 0 || ammo.reserve > 0)) {
      df(index);
      Pi("АВТОСМЕНА · " + Vt[index].name);
      if (!O.rounds && O.reserve) Ml();
      return true;
    }
  }
  return false;
}
function pf(i) {
  let e = [...En.keys()];
  if (e.length < 2) return;
  let t = (e.indexOf(O.index) + i + e.length) % e.length;
  df(e[t]);
}
function Mm() {
  return skGameMode !== "campaign" && O.y >= Ke - .2 && Math.hypot(O.x - On.x, O.z - On.z) < 1.9;
}
function Sm() {
  if (ht !== "play" || O.climb) return;
  if (skGameMode === "campaign" && skCampaignInteract()) return;
  if (Mm()) {
    if (st < aa) return;
    ca = st + 12, aa = st + 42, gl = st, Pi("\u0421\u0418\u0420\u0415\u041D\u0410 \xB7 \u041E\u0420\u0414\u0410 \u0418\u0414\u0401\u0422 \u041D\u0410 \u0428\u0423\u041C");
    return;
  }
  TM();
}
function bM() {
  let i = st < ca;
  Uv.visible = !i || Math.floor(st * 8) % 2 === 0, !(!i || st < gl) && (gl = st + .68, !(wn || sn?.state !== "running") && la.alarm(...hf(On.x, On.y + 1, On.z, 75)));
}
function TM() {
  if (ht !== "play" || !Tn || Math.abs(O.y - Tn.y) > .6 || Math.hypot(Tn.x - O.x, Tn.z - O.z) > 1.35) return;
  let i = Tn.loot.index,
    e = Vt[i];
  if (i === O.index) O.reserve = Math.min(e.reserve * 2, O.reserve + skCap(i) * 2);else if (En.has(i)) {
    let t = En.get(i);
    t.reserve = Math.min(e.reserve * 2, t.reserve + skCap(i) * 2);
  } else En.set(i, {
    rounds: skCap(i),
    reserve: e.reserve
  }), df(i);
  nf(Tn), Tn = null, Pi(e.name + " \xB7 \u041F\u041E\u0414\u041E\u0411\u0420\u0410\u041D\u041E"), ri(490, .17, .1, "triangle", 770);
}
function wM() {
  Tn = null;
  for (let e of Vs) {
    if (e.mimicOwner?.disguised || !e.loot || Math.abs(O.y - e.y) > .6 || Math.hypot(e.x - O.x, e.z - O.z) > 1.35) continue;
    if (e.loot.kind === "gun") {
      Tn = e;
      continue;
    }
    if (e.loot.kind === "upgrade") {
      skCollectUpgrade(e);
      continue;
    }
    let t = dl[e.loot.kind];
    if (t) {
      let n = O.boost === e.loot.kind;
      if (n && O.boosts >= t.maxCharges) continue;
      O.boost = e.loot.kind, O.boosts = Math.min(t.maxCharges, (n ? O.boosts : 0) + t.count), Pi(t.name + " \xB7 " + O.boosts);
    } else if (e.loot.kind === "armor") {
      if (O.armor >= skMaxArmor()) continue;
      let n = Math.min(45, skMaxArmor() - O.armor);
      O.armor += n;
      Pi("+" + n + " БРОНИ");
      ri(420, .13, .08, "triangle", 690);
    } else if (e.loot.kind === "med") {
      if (O.hp >= skMaxHP()) continue;
      let n = Math.min(35, skMaxHP() - O.hp);
      O.hp += n, Pi("+" + n + " \u0417\u0414\u041E\u0420\u041E\u0412\u042C\u042F");
    } else {
      let n = Vt[O.index],
        s = Math.min(skCap() * 3, n.reserve * 2 - O.reserve);
      if (!s) continue;
      O.reserve += s, Pi("+" + s + " \u041F\u0410\u0422\u0420\u041E\u041D\u041E\u0412");
    }
    nf(e), ri(370, .17, .1, "triangle", 650);
  }
  let i = Nu(O.x, O.z, O.y);
  O.climb ? ie.interact.textContent = "W / S · ДВИЖЕНИЕ ПО ЛЕСТНИЦЕ" : i ? ie.interact.textContent = O.upper ? "S · СПУСК" : "W · ПОДЪЁМ" : skCover.some(b => skOnBox(O.x, O.z, b, 1) && O.y >= b.top - .05 && b.top >= 2) ? ie.interact.textContent = "ВЫСОТА · УКРЫТИЕ" : Mm() ? ie.interact.textContent = st >= aa ? "E \xB7 \u0412\u041A\u041B\u042E\u0427\u0418\u0422\u042C \u0421\u0418\u0420\u0415\u041D\u0423" : "\u0421\u0418\u0420\u0415\u041D\u0410 \xB7 " + Math.ceil(aa - st) + " \u0421" : ie.interact.textContent = Tn ? "E \xB7 " + Vt[Tn.loot.index].name : "";
  if (skGameMode === "campaign") skCampaignPrompt();
}
function EM(i, e) {
  Yu.copy(i).sub(nn);
  let t = Yu.dot(Zt),
    n = Yu.lengthSq() - t * t;
  return n > e * e || t < 0 ? 1 / 0 : Math.max(.02, t - Math.sqrt(Math.max(0, e * e - n)));
}
function AM() {
  let i = Vt[O.index];
  if (skGameMode === "survival" && skLvl("damage")) i = {
    ...i,
    dmg: i.dmg * (1 + skUpgradeDefs.damage.perLevel * skLvl("damage"))
  };
  if (!O.rounds) {
    O.reserve ? Ml() : Ii <= 0 && (Pi("\u041D\u0423\u0416\u041D\u042B \u041F\u0410\u0422\u0420\u041E\u041D\u042B"), Ii = .34, ri(150, .045, .045, "triangle", 80));
    return;
  }
  O.rounds--, Ii = i.rate, Fr = 1, ea = .055, ha.material.color.setHex(i.color), !wn && sn?.state === "running" && la.weapon(i, O.boosts > 0 ? O.boost : null), At.getWorldDirection(Kt), Xr.set(1, 0, 0).applyQuaternion(At.quaternion), yl.set(0, 1, 0).applyQuaternion(At.quaternion), nn.copy(At.position), i.type === "flame" ? mM(i) : i.type === "grenade" ? _m("grenade", nn.x + Kt.x * .21, nn.y - .14, nn.z + Kt.z * .21, Kt.x * i.projectileSpeed, Kt.y * i.projectileSpeed + i.projectileLift, Kt.z * i.projectileSpeed, i.dmg, i) : LM(i), !O.rounds && (O.reserve ? Ml() : skAutoWeapon());
}
var RM = [["head", 0, .91, .26, 2.6], ["armLeft", -.25, .65, .16, .93], ["armRight", .25, .65, .16, .93], ["legLeft", -.107, .24, .14, .95], ["legRight", .107, .24, .14, .95], [null, 0, .56, .34, 1]],
  bm = new L(0, 0, 1),
  CM = [St(16770721), St(10479103), St(16749413)],
  Zu = new L(),
  ta = new L();
const skTracerPaint = new Map();
function skTracerMaterials(n) {
  const key = n.color.getHex();
  if (!skTracerPaint.has(key)) {
    const core = n.color.clone().lerp(new Ce(0xfff6dc), .48);
    skTracerPaint.set(key, [new Tt({
      color: core,
      toneMapped: false,
      fog: false,
      depthWrite: false
    }), new Tt({
      color: n.color,
      transparent: true,
      opacity: .32,
      blending: 2,
      toneMapped: false,
      fog: false,
      depthWrite: false
    })]);
  }
  return skTracerPaint.get(key);
}
function skRemoveTracer(trace) {
  tt.remove(trace.mesh);
}
function Tm(i) {
  const travel = Math.min(i.distance, i.fixed ? i.distance : 8 + i.age * 205);
  const start = i.fixed ? 0 : Math.min(Math.max(0, travel - i.streak), Math.max(0, i.distance - i.streak * .72));
  const width = i.width * Math.max(.22, 1 - (i.age / i.lifetime) ** 2);
  i.mesh.scale.set(width, width, Math.max(.018, travel - start));
  i.mesh.position.copy(i.start).addScaledVector(i.direction, (travel + start) * .5);
}
function skTracerSegment(from, to, paint, width, streak, fixed = false) {
  const distance = from.distanceTo(to);
  if (distance < .16) return;
  if (Vr.length >= 110) skRemoveTracer(Vr.shift());
  const [core, glow] = skTracerMaterials(paint);
  const mesh = new $e(),
    shaft = new je(Rv, core),
    halo = new je(Rv, glow);
  halo.scale.set(2.35, 2.35, 1);
  halo.renderOrder = 3;
  mesh.add(shaft, halo);
  tt.add(mesh);
  const direction = new L().subVectors(to, from).normalize();
  mesh.quaternion.setFromUnitVectors(bm, direction);
  const trace = {
    mesh,
    direction,
    start: from.clone(),
    distance,
    age: 0,
    width,
    streak,
    fixed,
    lifetime: fixed ? .19 : Math.max(.19, Math.min(.62, distance / 205 + .13))
  };
  Vr.push(trace);
  Tm(trace);
}
function IM(x, y, z, paint, pellet) {
  Zu.copy(nn).addScaledVector(Xr, pellet ? .075 : .155).addScaledVector(yl, -.18).addScaledVector(Kt, .39);
  ta.set(x, y, z);
  if (qp(Zu.x, Zu.y, Zu.z)) Zu.copy(nn);
  const ray = new L().subVectors(ta, Zu),
    length = ray.length();
  if (length < .16) return;
  ray.multiplyScalar(1 / length);
  const visible = ku(Zu.x, Zu.y, Zu.z, ray.x, ray.y, ray.z, length);
  ta.copy(Zu).addScaledVector(ray, visible);
  skTracerSegment(Zu, ta, paint, pellet ? .028 : .051, pellet ? 7.4 : 12.4);
}
function PM(i, e, t) {
  if (Zt.copy(Kt), i.pattern === "shotgun" && e > 0) {
    let n = e <= 4,
      s = t + (e - 1) * Math.PI / 2 + (n ? 0 : Math.PI / 4),
      r = i.scatter * (n ? .46 : 1);
    Zt.addScaledVector(Xr, Math.cos(s) * r).addScaledVector(yl, Math.sin(s) * r);
  } else i.pattern !== "shotgun" && Zt.addScaledVector(Xr, (Math.random() - .5) * i.scatter * 2).addScaledVector(yl, (Math.random() - .5) * i.scatter * 2);
  Zt.normalize();
}
function LM(i) {
  let e = O.boosts > 0 ? O.boost : null;
  e && ! --O.boosts && (O.boost = null);
  let t = !1,
    n = i.pattern === "shotgun",
    s = Math.random() * Math.PI * 2;
  for (let r = 0; r < i.rays; r++) {
    PM(i, r, s);
    let o = ku(nn.x, nn.y, nn.z, Zt.x, Zt.y, Zt.z, i.range ?? 100),
      a = [];
    const rope = skHookShot(o);
    if (rope < o) a.push({
      victim: null,
      distance: rope,
      part: "rope",
      factor: 0
    });
    for (let g of Ht) {
      let x = g.mesh.position,
        m = g.mesh.rotation.y,
        p = (g.crawl ? g.standHeight || 1.75 : g.height) / 1.75,
        T = o,
        v = null,
        _ = 1;
      if (g.disguised) {
        im.set(x.x, x.y + (g.kind.equipmentRole==="mimic"?.715:.31), x.z);
        const hit = EM(im, .45);
        if (hit < o) a.push({
          victim: g,
          distance: hit,
          part: null,
          factor: 1
        });
        continue;
      }
      const shield = g.id === "shield" || g.kind.equipmentRole === "staven-head" ? skShieldHit(g, o) : Infinity;
      if (shield < o) {
        a.push({
          victim: g,
          distance: shield,
          part: g.kind.equipmentRole === "staven-head" ? "head-guard" : "shield",
          factor: 1
        });
        continue;
      }
      if (g.id === skBioId) {
        // The head is a compact target. The two wing roots have their own smaller hit volumes.
        for (const [offset, height, forward, radius, factor, part] of [[0, .56, .05, .43, 1.52, "head"], [0, .87, 0, .32, 1.25, "head"], [-.72, .60, -.24, .32, .78, "wingLeft"], [.72, .60, -.24, .32, .78, "wingRight"]]) {
          if (part?.startsWith("wing") && g.visualReady && !g.parts[part]) continue;
          im.set(x.x + offset * g.widthScale * Math.cos(m) + forward * Math.sin(m), x.y + height * g.heightScale, x.z - offset * g.widthScale * Math.sin(m) + forward * Math.cos(m));
          const hit = EM(im, radius);
          if (hit < T) {
            T = hit;
            v = part;
            _ = factor;
          }
        }
        if (T < o) a.push({
          victim: g,
          distance: T,
          part: v,
          factor: _
        });
        continue;
      }
      im.set(x.x, x.y + g.height * .5, x.z);
      if (EM(im, Math.max(.85, g.crawl ? 2.2 : g.height * .70)) >= o) continue;
      for (let [w, E, R, I, S] of RM) {
        if (w && g.visualReady && !g.parts[w]) continue;
        let forward = g.crawl ? (g.standHeight || 1.75) * R * .91 : 0;
        im.set(x.x + E * p * Math.cos(m) + Math.sin(m) * forward, x.y + (g.crawl ? .22 + (g.standHeight || 1.75) * R * .14 : g.height * R), x.z - E * p * Math.sin(m) + Math.cos(m) * forward);
        let b = EM(im, I * p);
        b < T && (T = b, v = w, _ = S);
      }
      T < o && a.push({
        victim: g,
        distance: T,
        part: v,
        factor: _
      });
    }
    a.sort((g, x) => g.distance - x.distance);
    let c = i.pierce ?? 1,
      l = 0,
      h = o;
    for (let {
      victim: g,
      distance: x,
      part: m,
      factor: p
    } of a) {
      if (m === "rope") {
        if (!skHookPull) continue;
        skBreakHook();
        h = x;
        break;
      }
      if (!g?.hp) continue;
      let T = nn.x + Zt.x * x,
        v = nn.y + Zt.y * x,
        _ = nn.z + Zt.z * x,
        w = n ? 1 - .6 * Math.max(0, x - 8) / (i.range - 8) : 1,
        E = (i.dmg + (e === "blast" ? dl.blast.extraDamage : 0)) * p * w * Math.pow(.83, l);
      if (m === "shield" && g.shieldHP > 0) {
        skDamageShield(g, E, T, v, _);
        if (e==="blast") ml(T,v,_,dl.blast.blastRadius,dl.blast.blastDamage);
        h = x;
        break;
      }
      if (oa(g, E, {
        part: m === "shield" ? null : m,
        explosive: e === "blast",
        force: e === "push" ? dl.push.force : 0,
        scatter: e === "blast",
        bleed: !0,
        direction: Zt,
        x: T,
        y: v,
        z: _
      }), skWeaponEffect(i, g, T, v, _, Zt), zs = .13, m === "head" && (Ko = .2), e === "blast" && !t && (t = !0, ml(T, v, _, dl.blast.blastRadius, dl.blast.blastDamage, !1, g)), ++l >= c) {
        h = x;
        break;
      }
    }
    let u = nn.x + Zt.x * h,
      f = nn.y + Zt.y * h,
      d = nn.z + Zt.z * h;
    IM(u, f, d, i.effect ? skEffectMat[i.effect] : CM[e === "blast" ? 2 : c > 1 || e === "push" ? 1 : 0], n), r === i.rays - 1 && e === "blast" && !t && o < (i.range ?? 100) - .01 && ml(u, f, d, dl.blast.blastRadius, dl.blast.blastDamage);
  }
}
function Sl(i) {
  let e = Math.max(0, Math.floor(i));
  return String(Math.floor(e / 60)).padStart(2, "0") + ":" + String(e % 60).padStart(2, "0");
}
