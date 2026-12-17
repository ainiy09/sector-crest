// Финальная инициализация и запуск кадров.
var sm = performance.now(),
  rm = 0,
  skHudFrame = 0,
  skScale = 1,
  skAvg = 1 / 60,
  skScaleAt = 0;
function skAdjustHorde(avg) {
  if (bv) return;
  if (avg < .023) {
    skMobBudget = Math.min(1500, Math.ceil(skMobBudget * 1.17 + 24));
    skDetailLimit = Math.min(52, skDetailLimit + 2);
  } else if (avg < .029) {
    skMobBudget = Math.min(1500, skMobBudget + 12);
  } else if (avg > .039) {
    skMobBudget = Math.max(30, Math.floor(skMobBudget * .80));
    skDetailLimit = Math.max(12, skDetailLimit - 4);
  } else if (avg > .033) {
    skDetailLimit = Math.max(16, skDetailLimit - 1);
  }
}
function skAdaptive(dt, now) {
  if (bv || ht !== "play") return;
  skAvg = skAvg * .95 + dt * .05;
  if (now < skScaleAt) return;
  skScaleAt = now + 2300;
  skAdjustHorde(skAvg);
  let s = skScale;
  if (skAvg > .034) s = Math.max(.65, s - .12);else if (skAvg < .019) s = Math.min(1, s + .06);
  if (Math.abs(s - skScale) > .01) {
    skScale = s;
    Nt.setPixelRatio(Math.min(devicePixelRatio, s));
    Nt.setSize(ie.game.clientWidth, ie.game.clientHeight, false);
  }
}
function wm(i) {
  let e = Math.min(.15, (i - sm) / 1e3);
  sm = i;
  let t = i / 1e3;
  if (ht === "play" && DM(e), ht === "menu" ? (At.position.set(-2.8, 1.85 + Math.sin(t * .25) * .038, 6.6), At.lookAt(1.74, 1.81, -18), Ci.visible = !1) : (Ci.visible = ht !== "dead", Ci.position.set(At.aspect < 1 ? .225 : .29, -.23 + Math.sin(_l * 2) * .009 - un * .071, -.53 + Fr * .105), Ci.rotation.set(.025 + Fr * .21 - un * .27, -.052, .035 + un * .23), O.index === 0 && zn.viewModels[0] ? (Ci.position.set(At.aspect < 1 ? .12 : Vt[0].viewOffset[0], Vt[0].viewOffset[1] + Math.sin(_l * 2) * .009, Vt[0].viewOffset[2]), ha.position.copy(new L(0, .065, -.235).applyQuaternion(Ci.quaternion).add(Ci.position))) : ha.position.set(.22, -.19, -.74)), Fr = Math.max(0, Fr - e * 7), zs = Math.max(0, zs - e), Ko = Math.max(0, Ko - e), Jo = Math.max(0, Jo - e * 2.1), ea = Math.max(0, ea - e), ha.visible = ht === "play" && ea > 0, ie.crosshair.classList.toggle("hit", zs > 0), ie.crosshair.classList.toggle("headshot", Ko > 0), ie["spread-ring"].hidden = ht !== "play" || Vt[O.index].pattern !== "shotgun", !ie["spread-ring"].hidden) {
    let s = Vt[O.index].scatter;
    ie["spread-ring"].style.width = ie["spread-ring"].style.height = s * ie.game.clientHeight * At.projectionMatrix.elements[5] + "px";
  }
  skIskraMuzzleFlash();
  let n = O.climb ? "ЛЕСТНИЦА" : O.upper ? "ЭТАЖ 02" : O.y > .35 ? "ЭТАЖ 01 · ВЫСОТА" : "ЭТАЖ 01";
  ie["floor-state"].textContent = n + " · " + O.y.toFixed(1) + " м", ie["map-floor"].textContent = O.climb ? "ЛЕСТНИЦА" : O.upper ? "ЭТАЖ 02" : "ЭТАЖ 01", ie.hurt.style.opacity = String(Jo * .8);
  for (let s = 0; s < Vs.length; s++) {
    let r = Vs[s].loot;
    r && (r.display.rotation.y = t * .85 + s, r.display.position.y = .69 + Math.sin(t * 2.7 + s) * .12);
  }
  if (i - rm > 85) {
    rm = i, ie.clock.textContent = Sl(st), skWaveHud(), skUpgradeHud(), ie.kills.textContent = String(Rl).padStart(2, "0"), ie.supply.textContent = Sl(Math.ceil(xl - st)), ie.hp.textContent = O.hp, ie["hp-bar"].style.width = 100 * O.hp / skMaxHP() + "%", ie.armor.textContent = O.armor, ie["armor-bar"].style.width = 100 * O.armor / skMaxArmor() + "%", ie["hero-portrait"].classList.toggle("critical", O.hp <= skMaxHP() * .3), ie["hero-portrait"].classList.toggle("defeated", O.hp === 0), ie["weapon-name"].textContent = Vt[O.index].name;
    let s = ie["ammo-boost"];
    if (s.hidden = !O.boost, O.boost) {
      s.dataset.kind = O.boost;
      let r = !Vt[O.index].type;
      s.textContent = dl[O.boost].name + " \xB7 " + O.boosts + (r ? "" : " \xB7 \u0412 \u0417\u0410\u041F\u0410\u0421\u0415");
    }
    ie.ammo.textContent = O.rounds, ie.reserve.textContent = O.reserve, ie.reload.style.setProperty("--progress", un ? 100 * (1 - un / skReloadTime()) + "%" : "0%"), NM();
  }
  skNovaDemoActive && ht === "menu" && skNovaTick(e), skAdaptive(e, i), skTrackEnemyVisuals(e), skHordeLOD(i), skUpdateLights(i), skWaterTex.offset.set(t * .003, t * .0012), Nt.render(tt, At), i - skHudFrame > 140 && (skHudFrame = i, FM()), requestAnimationFrame(wm);
}
Nt && (En.set(skContent.startWeapon, {
  rounds: skStarter.cap,
  reserve: skStarter.reserve
}), ff(), sf(), requestAnimationFrame(wm));
