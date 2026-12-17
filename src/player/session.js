// Состояние игрока, меню, ввод и перезапуск.
var O = {
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    pitch: 0,
    hp: skPlayer.hp,
    armor: skPlayer.armor,
    index: skContent.startWeapon,
    rounds: skStarter.cap,
    reserve: skStarter.reserve,
    boost: null,
    boosts: 0,
    acidTick: 0,
    upper: false,
    grounded: true,
    vy: 0,
    ladderCooldown: 0,
    ladderKick: null,
    ladderExit: null,
    fallPeak: 0
  },
  ji = new Set(),
  En = new Map(),
  nm = 0,
  ym = 0,
  Zo = 0,
  ca = 0,
  aa = 0,
  gl = 0,
  Nr = null,
  ht = "menu",
  st = 0,
  $u = 3,
  xl = 30,
  Rl = 0,
  Ji = 0,
  Wr = !1,
  Ii = 0,
  un = 0,
  zs = 0,
  Ko = 0,
  Jo = 0,
  Fr = 0,
  _l = 0,
  Tn = null,
  ul = 0,
  $o = 0,
  jo = 0,
  sn = null,
  la = null,
  af = null,
  wn = !1,
  $i = !1,
  ju = !1,
  Ri = null,
  Qo = 0;
try {
  Qo = Number(localStorage.getItem("sektor-krest-best")) || 0;
} catch {}
var nn = new L(),
  Kt = new L(),
  Xr = new L(),
  yl = new L(),
  Zt = new L(),
  im = new L(),
  Yu = new L(),
  ha = new je(new gr(.085, 0), St(16761209)),
  ea = 0;
ha.position.set(.22, -.19, -.74);
ha.visible = !1;
At.add(ha);
function vm() {
  if (!Nt) return;
  let i = ie.game.clientWidth,
    e = ie.game.clientHeight;
  At.aspect = i / e, At.fov = i < e ? 81 : 68, At.updateProjectionMatrix(), Nt.setSize(i, e, !1), ie["enemy-hud"].width = i, ie["enemy-hud"].height = e;
}
window.addEventListener("resize", vm);
vm();
function Cl() {
  skIskraUnbind();
  Ci.clear();
  if (zn.viewModels[O.index]) {
    const view=Lp(zn.viewModels[O.index]);
    if(O.index===0)view.scale.setScalar(Vt[0].viewScale||1);
    Ci.add(view);
    if(O.index===0)skIskraBind(view);
    return;
  }
  Ci.add(zn.guns[O.index]?.clone(!0) ?? fm(O.index));
  let i = ut(5464164);
  fe(Ci, .062, -.105, .1, .126, .13, .24, i).rotation.x = .34, fe(Ci, .065, -.145, .25, .14, .12, .19, ks).rotation.x = .48;
}
Cl();
function cf() {
  if (wn && $i) return;
  let i = window.AudioContext || window.webkitAudioContext;
  i && (sn ??= new i(), la ??= Fp(sn), af ??= Yp(sn), sn.state === "suspended" && sn.resume().then(lf).catch(() => {}));
}
function lf() {
  af?.setWave(skGameMode === "campaign" ? skWave.index % skTracks.length : skWave.index);
  af?.setPlaying(ht === "play" && !$i);
}
function hf(i, e, t, n) {
  let s = i - O.x,
    r = t - O.z,
    o = Math.hypot(s, e - (O.y + .85), r),
    a = (s * Math.cos(O.yaw) - r * Math.sin(O.yaw)) / Math.max(1, o);
  return [Math.max(0, 1 - o / n) ** 1.35, a];
}
function vl(i, e) {
  if (wn || sn?.state !== "running") return;
  let t = i.mesh.position,
    y = t.y + i.height * .65,
    [gain, pan] = hf(t.x, y, t.z, e === "ambient" ? 29 : 34);
  if (gain < .035) return;
  let muffled = e === "ambient" && !Bn(O.x, O.y + 1.5, O.z, t.x, y, t.z);
  la.monster(i.id, e, gain, pan, muffled);
}
let skVoiceAt = 0;
function skVoiceTick() {
  if (wn || sn?.state !== "running" || st < skVoiceAt) return;
  skVoiceAt = st + .36 + Math.random() * .40;
  let best = null,
    score = 0;
  for (let e of Ht) {
    let p = e.mesh.position,
      d = Math.hypot(O.x - p.x, O.y - p.y, O.z - p.z);
    if (d > 28 || !e.hp) continue;
    e.voiceAt ??= st + Math.random() * 1.4;
    if (st < e.voiceAt) continue;
    let v = (1 - d / 29) * (.65 + Math.random() * .6);
    if (v > score) {
      score = v;
      best = e;
    }
  }
  if (best) {
    best.voiceAt = st + (best.isBoss ? 3.5 : 4.6) + Math.random() * 4;
    vl(best, "ambient");
  }
}
function ri(i, e, t, n = "sine", s = i * .65) {
  if (wn || !sn || sn.state !== "running") return;
  let r = sn.currentTime,
    o = sn.createOscillator(),
    a = sn.createGain();
  o.type = n, o.frequency.setValueAtTime(i, r), o.frequency.exponentialRampToValueAtTime(s, r + e), a.gain.setValueAtTime(t, r), a.gain.exponentialRampToValueAtTime(.001, r + e), o.connect(a).connect(sn.destination), o.start(r), o.stop(r + e);
}
ie.sound.addEventListener("click", () => {
  wn = !wn, ie.sound.setAttribute("aria-pressed", String(wn)), ie.sound.setAttribute("aria-label", wn ? "\u0412\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u0437\u0432\u0443\u043A" : "\u0412\u044B\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u0437\u0432\u0443\u043A"), ie.sound.querySelector("span").textContent = wn ? "\u0412\u042B\u041A\u041B" : "\u0412\u041A\u041B", wn || cf();
});
ie.music.addEventListener("click", () => {
  $i = !$i, ie.music.setAttribute("aria-pressed", String($i)), ie.music.setAttribute("aria-label", $i ? "\u0412\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u043C\u0443\u0437\u044B\u043A\u0443" : "\u0412\u044B\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u043C\u0443\u0437\u044B\u043A\u0443"), ie.music.querySelector("span").textContent = $i ? "\u0412\u042B\u041A\u041B" : "\u0412\u041A\u041B", $i || cf(), lf();
});
function Pi(i) {
  ie.notice.textContent = i, ul = 2.3;
}
function yM() {
  skIskraReloadStage = 0;
  skIskraReset();
  skResetHorde();
  skVoiceAt = 0;
  skResetSupport();
  skResetSpecial();
  skResetWave();
  skResetUpgrades();
  for (Object.assign(O, {
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    pitch: 0,
    hp: skPlayer.hp,
    armor: skPlayer.armor,
    index: skContent.startWeapon,
    rounds: skStarter.cap,
    reserve: skStarter.reserve,
    boost: null,
    boosts: 0,
    acidTick: 0,
    climb: null,
    upper: false,
    grounded: true,
    vy: 0,
    ladderCooldown: 0,
    ladderKick: null,
    ladderExit: null,
    fallPeak: 0
  }), ca = 0, aa = 0, gl = 0, En.clear(), En.set(skContent.startWeapon, {
    rounds: skStarter.cap,
    reserve: skStarter.reserve
  }), ff(), Zo = 0, af?.reset(), st = 0, Rl = 0, $u = 3, xl = 30, Ji = Math.floor(Math.random() * Op.length), Jo = 0, zs = 0, Ko = 0, Ii = 0, un = 0, Fr = 0, _l = 0, ea = 0; Ht.length;) $v(Ht.length - 1);
  for (; Bs.length;) rf();
  for (let i of es) skRemoveEffectPiece(i);
  es.length = 0, kn = null, hl = 180, Ju = 0, cM(), sf(), Tn = null, ie.notice.textContent = "", ie.interact.textContent = "", Cl();
}
function vM() {
  Wr = !1, ji.clear(), Ri = null, Nr = null, $o = 0, jo = 0, ie.stick.firstElementChild.style.transform = "";
}
function Hs(i) {
  if (i !== "play") skHuntUI.box.hidden = true;
  document.getElementById("campaign-hud").hidden = i !== "play" || skGameMode !== "campaign";
  document.getElementById("menu-back").hidden = !(i === "pause" || i === "dead" || i === "win");
  document.getElementById("campaign-resume-label").hidden = true;
  ht = i, lf(), ie.game.classList.toggle("playing", i === "play"), Zp.hidden = i === "play", Zp.dataset.mode = i, i !== "play" && (vM(), ie.interact.textContent = "", ie.notice.textContent = "", document.pointerLockElement && document.exitPointerLock(), ie.results.hidden = i !== "dead", i === "pause" ? (ie.eyebrow.textContent = "\u0420\u0415\u0416\u0418\u041C \u0412\u042B\u0416\u0418\u0412\u0410\u041D\u0418\u042F", ie.title.innerHTML = "\u041F\u0410\u0423\u0417\u0410", ie.subtitle.textContent = "\u041A\u043E\u0440\u0438\u0434\u043E\u0440\u044B \u043F\u043E\u0434\u043E\u0436\u0434\u0443\u0442.", ie["start-label"].textContent = "\u041F\u0420\u041E\u0414\u041E\u041B\u0416\u0418\u0422\u042C") : i === "dead" && (ie.eyebrow.textContent = "\u0417\u0410\u0411\u0415\u0413 \u0417\u0410\u0412\u0415\u0420\u0428\u0401\u041D", ie.title.innerHTML = "\u0422\u0415\u0411\u042F<br><em>\u0421\u041E\u0416\u0420\u0410\u041B\u0418</em>", ie.subtitle.textContent = "\u041E\u0440\u0434\u0430 \u0437\u0430\u0431\u0440\u0430\u043B\u0430 \u044D\u0442\u043E\u0442 \u0440\u0430\u0443\u043D\u0434.", ie.results.textContent = Sl(st) + " \u0432 \u0436\u0438\u0432\u044B\u0445 \xB7 \u0417\u043E\u043C\u0431\u0438: " + Rl + " \xB7 \u0420\u0435\u043A\u043E\u0440\u0434: " + Sl(Qo), ie["start-label"].textContent = "\u0415\u0429\u0401 \u0417\u0410\u0411\u0415\u0413"));
}
function MM() {
  if (skGameMode === "campaign") {
    Hs("dead");
    ie.eyebrow.textContent = "КАМПАНИЯ · ОПЕРАЦИЯ ПРЕРВАНА";
    ie.subtitle.textContent = "Возвращение к началу текущей миссии. Оружие и ресурсы из контрольной точки сохранены.";
    ie.results.textContent = "МИССИЯ " + (skCampaign.index + 1) + " / " + skCampaignPlans.length + " · УБИТО " + Rl;
    ie["start-label"].textContent = "ПОВТОРИТЬ МИССИЮ";
    return;
  }
  Qo = Math.max(Qo, Math.floor(st));
  try {
    localStorage.setItem("sektor-krest-best", Qo);
  } catch {}
  Hs("dead");
}
function SM() {
  if (!(bl || !Nt?.domElement.requestPointerLock)) try {
    Nt.domElement.requestPointerLock()?.catch(() => {});
  } catch {}
}
ie.start.addEventListener("click", () => {
  if (!Nt) return;
  cf();
  let fresh = ht !== "pause";
  if (fresh) skStartSelected();
  Hs("play");
  if (fresh && O.index === 0) skIskraDraw();
  SM();
});
function Qu(i, e, t = .00245, n = 136) {
  let s = Np(i, e, n);
  s && (O.yaw = (O.yaw - s.x * t) % (2 * Math.PI), O.pitch = Wi.clamp(O.pitch - s.y * t, -1.23, 1.23));
}
document.addEventListener("pointerlockchange", () => {
  let i = document.pointerLockElement === Nt?.domElement;
  Ri = null, ym = performance.now() + 95, ju && !i && ht === "play" && Hs("pause"), ju = i;
});
window.addEventListener("keydown", i => {
  if (ht === "play") {
    if (ji.add(i.code), ["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(i.code) && i.preventDefault(), i.code === "Escape") {
      Hs("pause");
      return;
    }
    i.repeat || (i.code === "Space" && skJump(), i.code === "KeyR" && Ml(), i.code === "KeyE" && Sm(), i.code === "KeyQ" && pf(1), /^Digit[1-9]$/.test(i.code) && df([...En.keys()][Number(i.code[5]) - 1]));
  }
});
window.addEventListener("keyup", i => ji.delete(i.code));
window.addEventListener("blur", () => {
  ht === "play" && Hs("pause");
});
document.addEventListener("visibilitychange", () => {
  document.hidden && ht === "play" && Hs("pause");
});
Nt && Nt.domElement.addEventListener("mousedown", i => {
  i.button !== 0 || ht !== "play" || bl || (ju || (Ri = {
    x: i.clientX,
    y: i.clientY
  }), Wr = !0);
});
window.addEventListener("mousemove", i => {
  if (!(ht !== "play" || bl)) {
    if (document.pointerLockElement === Nt?.domElement) {
      performance.now() >= ym && Qu(i.movementX, i.movementY);
      return;
    }
    if (Ri) {
      if (!(i.buttons & 1)) {
        Ri = null;
        return;
      }
      Qu(i.clientX - Ri.x, i.clientY - Ri.y, .00245, 156), Ri = {
        x: i.clientX,
        y: i.clientY
      };
    }
  }
});
ie.game.addEventListener("wheel", i => {
  if (ht !== "play" || !i.deltaY || i.ctrlKey) return;
  i.preventDefault();
  let e = performance.now();
  e < nm || (nm = e + 125, pf(Math.sign(i.deltaY)));
}, {
  passive: !1
});
window.addEventListener("mouseup", i => {
  i.button === 0 && (Wr = !1, Ri = null);
});
function uf(i, e, t) {
  let n = null,
    s = o => {
      o.pointerId === n && e(o);
    };
  i.addEventListener("pointerdown", o => {
    n === null && (n = o.pointerId, i.setPointerCapture(n), s(o));
  }), i.addEventListener("pointermove", s);
  let r = o => {
    o.pointerId === n && (n = null, t());
  };
  i.addEventListener("lostpointercapture", r), i.addEventListener("pointerup", r), i.addEventListener("pointercancel", r);
}
uf(ie.stick, i => {
  let e = ie.stick.getBoundingClientRect(),
    t = i.clientX - e.left - e.width / 2,
    n = i.clientY - e.top - e.height / 2,
    s = Math.max(36, Math.hypot(t, n));
  $o = t / s, jo = n / s, ie.stick.firstElementChild.style.transform = "translate(" + $o * 30 + "px," + jo * 30 + "px)";
}, () => {
  $o = 0, jo = 0, ie.stick.firstElementChild.style.transform = "";
});
uf(ie["touch-look"], i => {
  ht === "play" && (Nr && i.type !== "pointerdown" && Qu(i.clientX - Nr.x, i.clientY - Nr.y, .0045, 105), Nr = {
    x: i.clientX,
    y: i.clientY
  });
}, () => {
  Nr = null;
});
uf(ie["touch-fire"], () => {
  Wr = !0;
}, () => {
  Wr = !1;
});
ie["touch-reload"].addEventListener("click", Ml);
ie["touch-use"].addEventListener("click", Sm);
ie["touch-jump"].addEventListener("click", skJump);
ie["touch-swap"].addEventListener("click", () => pf(1));
ie["touch-pause"].addEventListener("click", () => Hs("pause"));
