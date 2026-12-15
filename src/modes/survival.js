// Волны, сложность и расписание спавна.
const skWavePlan = skContent.waves;
const skDifficulties = skContent.difficulties;
let skDifficulty = skDifficulties.normal,
  skBossHistory = new Map(),
  skWave = {
    index: 0,
    phase: "mobs",
    spawned: 0,
    total: 36,
    next: 1,
    boss: null,
    until: 0,
    eliteCycle: 0,
    nextElite: 12
  };
function skWaveTotal(index) {
  const firstWaveCount=skWavePlan[0].count;
  const wave=skWavePlan[index];
  return Math.round(Math.round(firstWaveCount*skDifficulty.count)*wave.count/firstWaveCount);
}
function skResetWave() {
  skBossHistory.clear();
  skDifficulty = skDifficulties[ie.difficulty.value] || skDifficulties.normal;
  skWave = {
    index: 0,
    phase: "mobs",
    spawned: 0,
    total: skWaveTotal(0),
    next: 1,
    boss: null,
    until: 0,
    eliteCycle: 0,
    nextElite: 12
  };
}
function skWin() {
  Hs("win");
  ie.eyebrow.textContent = "ОПЕРАЦИЯ ЗАВЕРШЕНА";
  ie.title.innerHTML = "СЕКТОР<br><em>ЗАЧИЩЕН</em>";
  ie.subtitle.textContent = "Все шесть волн побеждены. Титан Креста уничтожен.";
  ie.results.hidden = false;
  ie.results.textContent = Sl(st) + " · УБИТО: " + Rl;
  ie["start-label"].textContent = "НОВЫЙ ЗАБЕГ";
}
function skSafeSpawn(preferred) {
  let counts = new Int16Array(Op.length);
  for (let e of Ht) {
    let i = e.spawnGate;
    if (i == null) continue;
    let p = Op[i],
      v = e.mesh.position;
    if (Math.hypot(v.x - p[0], v.z - p[1]) < 9) counts[i]++;
  }
  let best = -1,
    bscore = -Infinity,
    fx = -Math.sin(O.yaw),
    fz = -Math.cos(O.yaw);
  for (let k = 0; k < Op.length; k++) {
    let i = (preferred + k) % Op.length,
      p = Op[i],
      dx = p[0] - O.x,
      dz = p[1] - O.z,
      d = Math.hypot(dx, dz);
    if (d < 26) continue;
    let ahead = (dx * fx + dz * fz) / Math.max(1, d);
    let score = -k * .38 + Math.min(d, 65) * .028 - counts[i] * .6 - (d < 45 && ahead > .35 ? 2.7 : 0);
    if (score > bscore) {
      bscore = score;
      best = i;
    }
  }
  if (best >= 0) return best;
  return Op.reduce((a, p, i) => Math.hypot(p[0] - O.x, p[1] - O.z) > Math.hypot(Op[a][0] - O.x, Op[a][1] - O.z) ? i : a, 0);
}
function skWaveMob(w) {
  let gate = skSafeSpawn(Ji);
  const shovnik = skShovnikSpawn(w.index, w.spawned + 1);
  if (shovnik) { Wu(gate,shovnik); return; }
  const defeated = [...skBossHistory.entries()].reverse();
  // Defeated bosses return as ordinary wave members, with their exact HP from their original fight.
  if (defeated.length && w.spawned + 1 >= w.nextElite && Ht.filter(e => e.formerBoss).length < 2) {
    const [id, hp] = defeated[w.eliteCycle % defeated.length];
    w.eliteCycle++;
    w.nextElite = w.spawned + 1 + 12;
    Wu(gate, id, hp);
  } else {
    const typical = Jv(),
      slot = w.spawned + 1;
    const cap = skMobBudget >= 115 ? 3 : 2;
    const bio = typical !== "spitter" && (slot === 7 || slot === 19 || slot > 19 && slot % 14 === 7) && Ht.filter(e => e.id === skBioId).length < cap;
    const special = !bio && typical !== "spitter" ? skWaveSpecial(w, slot) : null;
    Wu(gate, bio ? skBioId : special || typical);
  }
}
function skWaveUpdate() {
  if (skGameMode === "campaign") {
    skCampaignUpdate();
    return;
  }
  const w = skWave,
    p = skWavePlan[w.index];
  if (w.phase === "break") {
    if (st >= w.until) {
      w.index++;
      af?.setWave(w.index);
      w.phase = "mobs";
      w.spawned = 0;
      w.total = skWaveTotal(w.index);
      w.next = st + .8;
      w.boss = null;
      w.eliteCycle = 0;
      w.nextElite = 12;
      Pi("ВОЛНА " + (w.index + 1) + " / " + skWavePlan.length);
      sf();
    }
    return;
  }
  if (w.phase === "mobs") {
    if (w.spawned < w.total && Ht.length < Math.min(w.total, skMobBudget) && st >= w.next) {
      skWaveMob(w);
      Ji = (Ji + 1) % Op.length;
      w.spawned++;
      w.next = st + p.delay * (.85 + Math.random() * .3);
    }
    if (w.spawned === w.total && (p.boss === "titan" ? Ht.length === 0 : Ht.length <= Math.min(6, p.cap))) {
      w.phase = "boss";
      const boss = Wu(skSafeSpawn(Ji), p.boss);
      Ji = (Ji + 1) % Op.length;
      w.boss = boss;
      kn = boss;
      Pi((p.boss === "titan" ? "ФИНАЛЬНЫЙ БОСС · " : "БОСС · ") + boss.kind.name + " · " + boss.maxHp + " HP");
      FM();
      sf();
      O.reserve = Math.min(Vt[O.index].reserve * 2, O.reserve + skCap() * 2);
      ri(88, .5, .12, "sawtooth", 40);
    }
  } else if (w.phase === "boss" && !w.boss?.hp && Ht.length === 0) {
    if (w.index === skWavePlan.length - 1) {
      w.phase = "win";
      skWin();
      return;
    }
    if (w.boss) skBossHistory.set(w.boss.id, w.boss.maxHp);
    w.phase = "break";
    w.until = st + 8;
    O.hp = Math.min(skMaxHP(), O.hp + 20);
    O.armor = Math.min(skMaxArmor(), O.armor + 15);
    O.reserve = Math.min(Vt[O.index].reserve * 2, O.reserve + skCap() * 3);
    sf();
    Pi("ВОЛНА ЗАЧИЩЕНА · ПЕРЕДЫШКА");
  }
}
function skWaveHud() {
  if (skGameMode === "campaign") {
    skCampaignHud();
    return;
  }
  document.getElementById("progress-label").textContent = "ВОЛНА";
  let w = skWave;
  ie.wave.textContent = w.index + 1 + "/" + skWavePlan.length;
  ie.music.title = af?.track() || "САУНДТРЕК";
  ie["horde-status"].textContent = "АКТИВНО " + Ht.length + " / " + Math.min(w.total, skMobBudget);
  ie["wave-detail"].textContent = w.phase === "mobs" ? "МОБЫ: " + (w.total - w.spawned + Ht.length) : w.phase === "boss" ? "БОСС · МОБЫ " + Ht.filter(e => !e.isBoss).length : w.phase === "break" ? "ПЕРЕДЫШКА " + Math.max(0, Math.ceil(w.until - st)) + " с" : "СЕКТОР ЗАЧИЩЕН";
}
