// Редкие модули, формулы улучшений и их подбор.
const skUpgradeDefs = skContent.upgrades;
let skUpgradeNext = 70,
  skUpgradeLast = null,
  skUpgradeBag = [],
  skUpgradePrev = null;
function skChooseUpgrade(eligible) {
  skUpgradeBag = skUpgradeBag.filter(k => eligible.includes(k));
  if (!skUpgradeBag.length) {
    skUpgradeBag = eligible.slice();
    for (let i = skUpgradeBag.length - 1; i > 0; i--) {
      let j = Math.floor(Math.random() * (i + 1));
      [skUpgradeBag[i], skUpgradeBag[j]] = [skUpgradeBag[j], skUpgradeBag[i]];
    }
    if (skUpgradeBag.length > 1 && skUpgradeBag.at(-1) === skUpgradePrev) [skUpgradeBag[0], skUpgradeBag[skUpgradeBag.length - 1]] = [skUpgradeBag.at(-1), skUpgradeBag[0]];
  }
  return skUpgradePrev = skUpgradeBag.pop();
}
const skLvl = k => O.upgrades?.[k] || 0;
const skMaxHP = () => skPlayer.maxHp + skUpgradeDefs.health.perLevel * skLvl("health"),
  skMaxArmor = () => skPlayer.maxArmor + skUpgradeDefs.armor.perLevel * skLvl("armor");
const skCap = (i = O.index) => Math.ceil(Vt[i].cap * (1 + skLvl("mag") * skUpgradeDefs.mag.perLevel));
const skReloadTime = (i = O.index) => Vt[i].reload * (1 - skLvl("reload") * skUpgradeDefs.reload.perLevel);
function skResetUpgrades() {
  O.upgrades = {
    health: 0,
    armor: 0,
    mag: 0,
    reload: 0,
    drone: 0
  };
  skUpgradeNext = 55 + Math.random() * 30;
  skUpgradeLast = null;
  skUpgradeBag = [];
  skUpgradePrev = null;
  for (let p of Vs) if (p.upgradePad) nf(p);
}
function skUpgradeTick() {
  if (skGameMode === "campaign") return;
  if (ht !== "play" || st < skUpgradeNext || Vs.some(p => p.upgradePad && p.loot)) return;
  const eligible = Object.keys(skUpgradeDefs).filter(k => skLvl(k) < skUpgradeDefs[k].max);
  if (!eligible.length) return;
  const pads = Vs.filter(p => p.upgradePad && p !== skUpgradeLast);
  if (!pads.length) return;
  let p = pads[Math.random() * pads.length | 0],
    kind = skChooseUpgrade(eligible);
  ni(p, "upgrade", kind);
  skUpgradeLast = p;
  Pi("РЕДКИЙ МОДУЛЬ · " + skUpgradeDefs[kind].name + " · ЭТАЖ 02");
  ri(530, .22, .08, "triangle", 820);
}
function skCollectUpgrade(p) {
  if (!p.upgradePad || p.y !== Ke || !O.upper || p.loot?.kind !== "upgrade") return false;
  let k = p.loot.index,
    d = skUpgradeDefs[k];
  if (!d || skLvl(k) >= d.max) return false;
  O.upgrades ??= {
    health: 0,
    armor: 0,
    mag: 0,
    reload: 0,
    drone: 0
  };
  O.upgrades[k] = skLvl(k) + 1;
  if (k === "health") O.hp = Math.min(skMaxHP(), O.hp + d.perLevel);
  if (k === "armor") O.armor = Math.min(skMaxArmor(), O.armor + d.perLevel);
  if (k === "mag") {
    let add = skCap() - O.rounds;
    if (add > 0 && O.reserve > 0) {
      let amount = Math.min(add, O.reserve);
      O.rounds += amount;
      O.reserve -= amount;
      un = 0;
    }
  }
  if (k === "reload" && un) un = Math.min(un, skReloadTime());
  nf(p);
  skUpgradeNext = st + 55 + Math.random() * 25;
  Pi(d.name + " · УР. " + skLvl(k));
  ri(490, .26, .11, "triangle", 960);
  return true;
}
function skUpgradeHud() {
  let n = Object.keys(skUpgradeDefs).reduce((s, k) => s + skLvl(k), 0),
    drop = Vs.find(p => p.upgradePad && p.loot?.kind === "upgrade"),
    active = !!drop;
  ie["upgrade-status"].textContent = active ? "ЭТАЖ 02 · " + skUpgradeDefs[drop.loot.index].name : "МОДУЛИ " + n + " · ДРОН " + skLvl("drone");
  ie["upgrade-status"].classList.toggle("available", active);
  ie["hp-max"].textContent = "/" + skMaxHP();
  ie["armor-max"].textContent = "/" + skMaxArmor();
  ie["mag-cap"].textContent = " · МАГ. " + skCap();
}
