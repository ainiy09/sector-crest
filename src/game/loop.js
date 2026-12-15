// Игровой кадр, HUD и мини-карта.
function DM(i) {
  if (O.index === 0 && un && skIskraReloadStage === 1 && un <= skIskraReload * .57) {
    skIskraReloadStage = 2;
    skIskraSound("clipin", .63, Math.max(.07, un - .12));
  }
  if (O.index === 0 && un && skIskraReloadStage === 2 && un <= skIskraReload * .20) {
    skIskraReloadStage = 3;
    skIskraSound("slideback", .42, Math.max(.06, un));
  }
  if (st += i, Ii = Math.max(0, Ii - i), un && (un = Math.max(0, un - i), !un)) {
    let l = Math.min(Math.max(0, skCap() - O.rounds), O.reserve);
    O.rounds += l, O.reserve -= l, O.index === 0 ? (skIskraReloadStage = 0, skIskraSound("sliderelease", .65) || ri(520, .07, .07, "triangle", 310)) : ri(520, .07, .07, "triangle", 310);
  }
  if (st >= xl && (sf(), xl += 30, Pi("\u0421\u041D\u0410\u0411\u0416\u0415\u041D\u0418\u0415 \u041E\u0411\u041D\u041E\u0412\u0418\u041B\u041E\u0421\u042C"), ri(430, .28, .09, "sine", 860))) ;
  skWaveUpdate();
  if (ht !== "play") return;
  skUpgradeTick();
  let e = (l, h) => Number(ji.has(l) || ji.has(h)),
    t = e("KeyD", "ArrowRight") - e("KeyA", "ArrowLeft") + $o,
    n = e("KeyW", "ArrowUp") - e("KeyS", "ArrowDown") - jo,
    s = ji.has("ShiftLeft") || ji.has("ShiftRight"),
    r = (s ? skPlayer.runSpeed : skPlayer.walkSpeed) * (skGameMode === "survival" ? 1 + skUpgradeDefs.mobility.perLevel * skLvl("mobility") : 1) * i * (skStumble > 0 ? .48 : 1) / Math.max(1, Math.hypot(n, t)),
    o = Math.cos(O.yaw),
    a = Math.sin(O.yaw),
    pull = skHookMotion(i);
  skMove(i, (t * o - n * a) * r + (pull?.x || 0), (-n * o - t * a) * r + (pull?.z || 0), Wi.clamp(n, -1, 1)), bM(), _l += t || n ? i * (s ? 16 : 11) : 0, Zo = Wi.lerp(Zo, O.y, 1 - Math.exp(-i * 20)), At.position.set(O.x, Zo + skPlayer.eyeHeight - (skStumble > 0 ? Math.sin(skStumble / .48 * Math.PI) * .17 : 0) + (t || n ? Math.sin(_l) * .032 : 0), O.z), At.rotation.copy(Mv.set(O.pitch, O.yaw, 0, "YXZ")), At.updateMatrixWorld(), Wr && !Ii && !un && AM(), gM(i), hM(i);
  let c = Math.max(1, Math.ceil(i / .026));
  for (let l = 0; l < c; l++) pM(i / c);
  ht === "play" && (_M(i), skTickShock(i), skArmorTickWaves(i), skMatriFieldsTick(i), skShovnikEffectsTick(i), skVoiceTick(), skDroneUpdate(i), skEffectUpdate(i), ht === "play" && (wM(), ul > 0 && (ul -= i, ul <= 0 && (ie.notice.textContent = ""))));
}
var Te = ie.map.getContext("2d"),
  na = 65 / skHalf,
  Zi = (i, e) => [80 + i * na, 80 + e * na]; // Reveal remaining enemies only after all regular spawns have finished.
const skHuntUI = {
  box: document.getElementById("hunt-status"),
  arrow: document.getElementById("hunt-arrow"),
  target: document.getElementById("hunt-target"),
  floor: document.getElementById("hunt-floor")
};
function skHuntTargets() {
  let w = skWave;
  if (ht !== "play" || !(w.phase === "mobs" && w.spawned >= w.total || w.phase === "boss") || Ht.length > 10) return [];
  return Ht.filter(e => e.hp > 0);
}
function skHuntLevel(e) {
  let p = e.mesh.position;
  return p.y >= Ke - .12 && wi(p.x, p.z) ? 2 : skRampAt(p.x, p.z) && p.y > .3 ? 0 : 1;
}
function skHuntNearest(list) {
  let nearest = null,
    best = Infinity;
  for (let e of list) {
    let p = e.mesh.position,
      d = Math.hypot(p.x - O.x, p.y - O.y, p.z - O.z);
    if (d < best) {
      nearest = e;
      best = d;
    }
  }
  return nearest ? {
    enemy: nearest,
    distance: best
  } : null;
}
function skHuntBearing(e) {
  let p = e.mesh.position,
    dx = p.x - O.x,
    dz = p.z - O.z;
  return Math.atan2(dx, -dz) + O.yaw;
}
function skHuntUpdate(list) {
  let q = skHuntNearest(list);
  skHuntUI.box.hidden = !q;
  if (!q) return;
  let e = q.enemy,
    level = skHuntLevel(e),
    p = e.mesh.position;
  skHuntUI.box.querySelector("strong").textContent = "ПОИСК · " + list.length + " / 10";
  skHuntUI.arrow.style.transform = "rotate(" + skHuntBearing(e) + "rad)";
  skHuntUI.target.textContent = Math.round(q.distance) + " м";
  skHuntUI.floor.textContent = (e.id === skBioId ? "В ВОЗДУХЕ" : level === 0 ? "ПАНДУС" : level === 2 ? "ЭТАЖ 02" : "ЭТАЖ 01") + (Math.abs(p.y - O.y) > 1 ? p.y > O.y ? " · ВЫШЕ ↑" : " · НИЖЕ ↓" : "");
}
function skHuntMap(list) {
  let q = skHuntNearest(list);
  if (!q) return;
  let playerLevel = O.upper ? 2 : 1;
  Te.save();
  for (let e of list) {
    let p = e.mesh.position,
      [x, y] = Zi(p.x, p.z),
      level = skHuntLevel(e),
      other = level !== playerLevel && level !== 0;
    Te.strokeStyle = "#171819";
    Te.fillStyle = other ? "#77e6ff" : "#ffe08b";
    Te.lineWidth = 1.3;
    Te.beginPath();
    if (other) {
      Te.moveTo(x, y - 4);
      Te.lineTo(x + 4, y);
      Te.lineTo(x, y + 4);
      Te.lineTo(x - 4, y);
      Te.closePath();
    } else Te.arc(x, y, 3.5, 0, Math.PI * 2);
    Te.fill();
    Te.stroke();
    if (e === q.enemy) {
      Te.strokeStyle = "#fff5c7";
      Te.beginPath();
      Te.arc(x, y, 6.5 + Math.sin(st * 5) * 1.2, 0, Math.PI * 2);
      Te.stroke();
    }
  }
  Te.restore();
}
function skHuntWorld(list) {
  let q = skHuntNearest(list);
  if (!q) return;
  let p = q.enemy.mesh.position,
    w = tn.canvas.width,
    h = tn.canvas.height;
  Ki.set(p.x, p.y + (q.enemy.crawl ? .65 : q.enemy.height + .3), p.z);
  UM.copy(Ki).applyMatrix4(At.matrixWorldInverse);
  if (UM.z >= -.1) return;
  Ki.project(At);
  if (Math.abs(Ki.x) > .87 || Math.abs(Ki.y) > .75 || Ki.z > 1) return;
  let x = (Ki.x + 1) * w / 2,
    y = (1 - Ki.y) * h / 2 - 18;
  tn.save();
  tn.strokeStyle = "#151a20";
  tn.fillStyle = "#ffe08b";
  tn.lineWidth = 3;
  tn.beginPath();
  tn.moveTo(x, y - 6);
  tn.lineTo(x + 6, y);
  tn.lineTo(x, y + 6);
  tn.lineTo(x - 6, y);
  tn.closePath();
  tn.stroke();
  tn.fill();
  tn.textAlign = "center";
  tn.font = "bold 12px monospace";
  tn.lineWidth = 4;
  let text = Math.round(q.distance) + " м";
  tn.strokeText(text, x, y - 11);
  tn.fillText(text, x, y - 11);
  tn.restore();
}
function NM() {
  Te.clearRect(0, 0, 160, 160), Te.fillStyle = "#244a60", Te.fillRect(0, 0, 160, 160), Te.strokeStyle = "#293c44", Te.lineWidth = 1;
  for (let c = 10; c < 160; c += 10) Te.beginPath(), Te.moveTo(c, 0), Te.lineTo(c, 160), Te.moveTo(0, c), Te.lineTo(160, c), Te.stroke();
  let i = !!O.upper,
    e = i ? Wo : Us,
    t = i ? Ou : rl,
    n = 4 * na;
  for (let c of e) {
    let [l, h] = Zi(c.x, c.z);
    Te.fillStyle = c.loop ? "#33564e" : "#304650", Te.fillRect(l - n / 2, h - n / 2, n + .35, n + .35);
  }
  Te.strokeStyle = "#799196", Te.beginPath();
  for (let c of t) {
    let [l, h] = Zi(c.x, c.z);
    Te.moveTo(l - c.dz * n / 2, h - c.dx * n / 2), Te.lineTo(l + c.dz * n / 2, h + c.dx * n / 2);
  }
  Te.stroke(), Te.fillStyle = "#c2cdc9", Te.font = "9px monospace", Te.textAlign = "center", Te.fillText("N", 80, 11), Te.fillText("S", 80, 156), Te.fillText("W", 8, 83), Te.fillText("E", 152, 83);
  for (let c of Vs) {
    if (i !== (c.y === Ke)) continue;
    let [l, h] = Zi(c.x, c.z),
      u = c.loot ? c.loot.kind === "gun" ? Vt[c.loot.index].color : c.loot.kind === "upgrade" ? skUpgradeDefs[c.loot.index].color : dm[c.loot.kind] : 7835798;
    Te.fillStyle = "#" + u.toString(16).padStart(6, "0"), Te.fillRect(l - 2, h - 2, 4, 4);
  }
  for (let c of Ht) {
    if (c.disguised || i !== c.mesh.position.y >= Ke - .01) continue;
    let [l, h] = Zi(c.mesh.position.x, c.mesh.position.z);
    c.isBoss ? (Te.fillStyle = "#ff4358", Te.beginPath(), Te.moveTo(l, h - 5), Te.lineTo(l + 5, h), Te.lineTo(l, h + 5), Te.lineTo(l - 5, h), Te.fill()) : (Te.fillStyle = "#ff784f", Te.fillRect(l - 1.6, h - 1.6, 3.2, 3.2));
  }
  if (!i) for (let c of skCover.filter(b => b.top >= 2)) {
    let [l, h] = Zi(c.x, c.z);
    Te.fillStyle = "#ffce70";
    Te.fillRect(l - 3, h - 3, 6, 6);
  }
  for (let ramp of skGameMode === "campaign" ? [] : skRamps) {
    let [a, b] = Zi(ramp.bottom.x, ramp.bottom.z),
      [c, d] = Zi(ramp.top.x, ramp.top.z);
    Te.strokeStyle = "#80d6f0";
    Te.lineWidth = 2;
    Te.beginPath();
    Te.moveTo(a, b);
    Te.lineTo(c, d);
    Te.stroke();
    Te.lineWidth = 1;
  }
  for (let c of Ti) {
    let [l, h] = Zi(c.x, c.z);
    Te.fillStyle = "#b9e8ff", Te.fillRect(l - 1.6, h - 2.7, 3.2, 5.4);
  }
  if (i) {
    let [c, l] = Zi(On.x, On.z);
    Te.fillStyle = st < ca ? "#ffd66c" : "#f99942", Te.fillRect(c - 2.1, l - 2.1, 4.2, 4.2);
  }
  let [s, r] = Zi(-bn, -Ei);
  Te.strokeStyle = "#7edce9", Te.setLineDash([2, 2]), i || skGameMode === "campaign" || Te.strokeRect(s, r, 2 * bn * na, 2 * Ei * na), Te.setLineDash([]);
  let [o, a] = Zi(O.x, O.z);
  Te.save(), Te.translate(o, a), Te.rotate(-O.yaw), Te.fillStyle = O.y > .1 ? "#81eaf7" : "#f0f8e9", Te.beginPath(), Te.moveTo(0, -6), Te.lineTo(4, 4), Te.lineTo(0, 2), Te.lineTo(-4, 4), Te.closePath(), Te.fill(), Te.restore();
  let targets = skHuntTargets();
  skHuntMap(targets);
  skHuntUpdate(targets);
  if (skGameMode === "campaign") skCampaignMap();
}
var tn = ie["enemy-hud"].getContext("2d"),
  Ki = new L(),
  UM = new L();
function FM() {
  let {
    width: i,
    height: e
  } = tn.canvas;
  if (tn.clearRect(0, 0, i, e), ie["boss-hud"].hidden = !kn || ht !== "play", ht === "play") {
    kn && (ie["boss-name"].textContent = kn.kind.name + (kn.enraged ? " · ФАЗА 2" : "") + (skGameMode === "survival" && kn.bossArmor ? " · БРОНЯ " + Math.round(kn.bossArmor * 100) + "%" + (kn.enraged ? kn.id === "armor" ? " · РЫВКИ" : kn.id === "venom" ? " · МУТАЦИЯ" : " · ×3" : "") : ""), ie["boss-hp"].textContent = Math.ceil(kn.hp) + " / " + kn.maxHp + " HP", ie["boss-bar"].style.setProperty("--boss-health", 100 * kn.hp / kn.maxHp + "%"));
    for (let t of Ht) {
      if (t.smokeActive || !t.isBoss && st - t.lastHit > 3.5) continue;
      let n = t.mesh.position,
        s = Math.hypot(n.x - O.x, n.z - O.z);
      if (s > 52 || !Bn(O.x, Zo + skPlayer.eyeHeight, O.z, n.x, n.y + t.height * .8, n.z) || (Ki.set(n.x, n.y + t.height + .24, n.z), UM.copy(Ki).applyMatrix4(At.matrixWorldInverse).z >= -.1) || (Ki.project(At), Ki.z > 1 || Math.abs(Ki.x) > 1.1 || Math.abs(Ki.y) > 1.1)) continue;
      let r = (Ki.x + 1) * i / 2,
        o = (1 - Ki.y) * e / 2,
        a = Wi.clamp((t.isBoss ? 570 : 340) / Math.max(s, 1), 20, t.isBoss ? 87 : 50),
        c = t.isBoss ? 6 : 4;
      if (tn.fillStyle = "#111619ed", tn.fillRect(r - a / 2 - 2, o - 2, a + 4, c + 4), tn.fillStyle = "#983442", tn.fillRect(r - a / 2, o, a, c), tn.fillStyle = t.isBoss ? "#ff5365" : t.id === skBioId ? "#e99af3" : t.id === "shield" && t.shieldHP > 0 ? "#69c7ee" : t.id === "healer" ? "#75edab" : t.special ? "#ffd385" : t.id === "bomber" ? "#ffab57" : t.id === "spitter" ? "#b8ff6b" : t.id === "runner" ? "#a6d9fc" : "#92ed8d", tn.fillRect(r - a / 2, o, a * t.hp / t.maxHp, c), s < 14 || t.isBoss) {
        tn.font = "bold 11px monospace", tn.textAlign = "center", tn.lineWidth = 3, tn.strokeStyle = "#111619", tn.fillStyle = "#fff5ec";
        let l = (t.id !== "grunt" ? t.kind.name + " \xB7 " : "") + Math.ceil(t.hp);
        tn.strokeText(l, r, o - 5), tn.fillText(l, r, o - 5);
      }
    }
    skHuntWorld(skHuntTargets());
    if (skGameMode === "campaign") skCampaignWorld();
  }
}
