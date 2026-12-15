async function load(path) {
  const response = await fetch(path, {cache: 'no-store'});
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
  return response;
}

async function json(path) {
  try {
    return await (await load(path)).json();
  } catch (error) {
    throw new Error(`${path}: ${error.message}`);
  }
}

async function records(paths, validate) {
  const entries = await Promise.all(paths.map(async path => {
    const record = await json(path);
    if (!/^[a-z][a-z0-9-]*$/.test(record.id) || typeof record.name !== 'string' || !record.name.trim()) {
      throw new Error(`${path}: укажите id и name`);
    }
    validate?.(record, path);
    return record;
  }));
  if (new Set(entries.map(record => record.id)).size !== entries.length) {
    throw new Error(`Повторяются id: ${paths.join(', ')}`);
  }
  return entries;
}

function numbers(record, path, keys, minimum) {
  for (const key of keys) {
    if (!Number.isFinite(record[key]) || record[key] < minimum) {
      throw new Error(`${path}: ${key} должно быть числом ≥ ${minimum}`);
    }
  }
}

function validateWeapon(weapon, path) {
  numbers(weapon, path, ['damage', 'reserve', 'color', 'soundPitch'], 0);
  numbers(weapon, path, ['magazine'], 1);
  numbers(weapon, path, ['shotInterval', 'reloadTime'], 0.001);
  if (!Number.isInteger(weapon.magazine) || !Number.isInteger(weapon.reserve)) {
    throw new Error(`${path}: запас и ёмкость магазина задаются целыми числами`);
  }
  if (weapon.type === 'grenade') {
    numbers(weapon, path, ['blastRadius', 'projectileSpeed', 'projectileLifetime'], 0.001);
    if (!Number.isFinite(weapon.projectileLift)) throw new Error(`${path}: нужен projectileLift`);
  } else {
    numbers(weapon, path, ['range'], 0.001);
    if (weapon.type === 'flame') {
      numbers(weapon, path, ['burnDuration', 'burnDamage', 'burnInterval', 'flameOpacity', 'coneDot'], 0);
      if (weapon.burnInterval <= 0) throw new Error(`${path}: burnInterval должен быть больше нуля`);
    } else {
      numbers(weapon, path, ['pellets'], 1);
      numbers(weapon, path, ['scatter'], 0);
    }
  }
}

function validateEnemy(enemy, path) {
  numbers(enemy, path, ['hp', 'height'], 0.01);
  numbers(enemy, path, ['speed', 'jumpHeight', 'meleeDamage', 'color', 'clothes'], 0);
  if (enemy.model && enemy.modelMode !== 'static') numbers(enemy, path, ['modelHeight'], 0.01);
}

function decodePcm(buffer, path) {
  const view = new DataView(buffer);
  const label = offset => String.fromCharCode(...new Uint8Array(buffer, offset, 4));
  let format, data;
  if (view.byteLength >= 12 && label(0) === 'RIFF' && label(8) === 'WAVE') {
    for (let offset = 12; offset + 8 <= view.byteLength;) {
      const size = view.getUint32(offset + 4, true);
      const start = offset + 8;
      if (start + size > view.byteLength) break;
      if (label(offset) === 'fmt ' && size >= 16) format = start;
      if (label(offset) === 'data') data = {start, size};
      offset = start + size + size % 2;
    }
  }
  if (!format || !data || data.size % 2 || view.getUint16(format, true) !== 1 ||
      view.getUint16(format + 2, true) !== 1 || view.getUint16(format + 14, true) !== 16) {
    throw new Error(`${path}: нужен WAV PCM 16 бит, моно`);
  }
  const rate = view.getUint32(format + 4, true);
  const samples = new Int16Array(data.size / 2);
  for (let index = 0; index < samples.length; index++) {
    samples[index] = view.getInt16(data.start + index * 2, true);
  }
  return {rate, samples};
}

async function soundBank(path) {
  const manifest = await json(path);
  const entries = Object.entries(manifest);
  const clips = new Map();
  for (let offset = 0; offset < entries.length; offset += 12) {
    await Promise.all(entries.slice(offset, offset + 12).map(async ([name, file]) => {
      const result = await load(file);
      clips.set(name, decodePcm(await result.arrayBuffer(), file));
    }));
  }
  return clips;
}

async function loadImage(path) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Не удалось загрузить текстуру ${path}`));
    image.src = path;
  });
}

async function content() {
  const catalog = await json('config/catalog.json');
  const visuals = await json(catalog.visuals);
  if (!Array.isArray(visuals.splats) || !visuals.splats.length) throw new Error('В visuals.json отсутствуют PNG-маски');
  numbers(visuals, catalog.visuals, ['maxAirborne', 'maxGroundMarks'], 1);
  numbers(visuals.blood, catalog.visuals, ['color', 'opacity', 'sprayLifetime', 'markLifetime'], 0.001);
  numbers(visuals.acid, catalog.visuals, ['color', 'opacity', 'sprayLifetime'], 0.001);
  for (const pickup of Object.values(visuals.pickups)) numbers(pickup, catalog.visuals, ['maxDimension'], 0.01);
  const splatImages = await Promise.all(visuals.splats.map(loadImage));
  const [player, guns, mobs, bosses, upgrades, ammo, music, clips, difficulties, waves, campaign,
    mobPools, specialRoster] = await Promise.all([
    json(catalog.player), records(catalog.weapons, validateWeapon), records(catalog.mobs, validateEnemy),
    records(catalog.bosses, validateEnemy), records(catalog.upgrades), records(catalog.ammo),
    json(catalog.music), soundBank(catalog.clips), json(catalog.difficulties), json(catalog.waves),
    json(catalog.campaign), json(catalog.mobPools), json(catalog.specialRoster)
  ]);
  numbers(player, catalog.player, ['maxHp', 'maxArmor', 'hp', 'eyeHeight', 'gravity', 'collisionRadius'], 0.001);
  numbers(player, catalog.player, ['armor', 'walkSpeed', 'runSpeed', 'jumpHeight', 'ladderSpeed',
    'ladderJumpSpeed', 'ladderPushSpeed', 'armorAbsorbFraction'], 0);
  const weapons = guns.map(gun => ({
    ...gun, cap: gun.magazine, dmg: gun.damage, rate: gun.shotInterval, reload: gun.reloadTime,
    rays: gun.pellets, pierce: gun.penetration, tone: gun.soundPitch
  }));
  const byId = items => Object.fromEntries(items.map(item => [item.id, item]));
  const startWeapon = weapons.findIndex(weapon => weapon.id === player.startWeapon);
  if (startWeapon < 0) throw new Error(`Не найдено стартовое оружие ${player.startWeapon}`);
  const actors = [...mobs, ...bosses.map(boss => ({...boss, boss: true}))];
  const enemies = byId(actors);
  if (Object.keys(enemies).length !== actors.length) throw new Error('В списках мобов и боссов совпадают id');
  for (const id of [...mobPools.flat(), ...specialRoster.flat(), ...waves.map(wave => wave.boss),
    ...campaign.map(mission => mission.boss).filter(Boolean)]) {
    if (!Object.hasOwn(enemies, id)) throw new Error(`В сценарии указан неизвестный противник ${id}`);
  }
  const enemyModels = Object.fromEntries(actors.filter(enemy => enemy.model).map(enemy => [enemy.id, enemy.model]));
  if (enemies.venom?.phase2Model) enemyModels.venom2 = enemies.venom.phase2Model;
  const survivalBosses = Object.fromEntries(bosses.map(boss => [boss.id, boss.survival]));
  return {
    visuals, splatImages, player, weapons, startWeapon, weaponById: byId(weapons), enemies, enemyModels, survivalBosses,
    specialEnemies: byId(mobs.filter(enemy => enemy.special)),
    ammo: byId(ammo), upgrades: byId(upgrades), music, clips, difficulties, waves, campaign, mobPools, specialRoster
  };
}

function showError(error) {
  const pane = document.getElementById('boot-error');
  pane.hidden = false;
  pane.textContent = `Сектор Крест не запустился.\n${error.message}\n\nПроверьте конфиги и перезагрузите страницу.`;
}

async function boot() {
  globalThis.sectorContent = await content();
  if (globalThis.sectorContent.player.portrait) {
    document.getElementById('hero-portrait').src = globalThis.sectorContent.player.portrait;
  }
  const script = document.createElement('script');
  script.src = 'game.js';
  script.onerror = () => showError(new Error('Не удалось получить game.js'));
  const checkRuntime = event => {
    if (event.filename?.endsWith('/game.js')) showError(new Error(event.message));
  };
  window.addEventListener('error', checkRuntime);
  script.onload = () => {
    window.removeEventListener('error', checkRuntime);
    if (document.getElementById('boot-error').textContent) return;
    document.getElementById('start').disabled = false;
    document.getElementById('nova-demo-button').disabled = false;
  };
  document.head.append(script);
}

boot().catch(showError);
