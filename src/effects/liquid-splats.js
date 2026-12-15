// PNG-маски общие для красной крови и кислотных брызг.
const skLiquidVisuals = skContent.visuals;
const skSplatPlane = new pi(2, 2);
const skSplatGround = new pi(2, 2).rotateX(-Math.PI / 2);
const skSplatMaterials = {};
const skBloodMarks = [];

for (const kind of ["blood", "acid"]) {
  const settings = skLiquidVisuals[kind];
  skSplatMaterials[kind] = skContent.splatImages.map(image => {
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext("2d");
    context.drawImage(image, 0, 0);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
    const red = settings.color >> 16 & 255;
    const green = settings.color >> 8 & 255;
    const blue = settings.color & 255;
    for (let offset = 0; offset < pixels.data.length; offset += 4) {
      pixels.data[offset] *= red / 255;
      pixels.data[offset + 1] *= green / 255;
      pixels.data[offset + 2] *= blue / 255;
    }
    context.putImageData(pixels, 0, 0);
    const map = new vs(canvas);
    map.colorSpace = Mt;
    return new Tt({
      map,
      transparent: true,
      opacity: settings.opacity,
      alphaTest: .015,
      depthWrite: false,
      side: qt,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1
    });
  });
}

function skGroundSplat(kind) {
  const materials = skSplatMaterials[kind];
  const mesh = new je(skSplatGround, materials[Math.floor(Math.random() * materials.length)]);
  mesh.rotation.y = Math.random() * Math.PI * 2;
  mesh.userData.liquidSplat = true;
  mesh.userData.liquidKind = kind;
  return mesh;
}

function skLiquidSpray(kind, x, y, z, direction, size = 1, count = 3) {
  const settings = skLiquidVisuals[kind];
  const materials = skSplatMaterials[kind];
  for (let index = 0; index < count; index++) {
    while (es.length >= skLiquidVisuals.maxAirborne) skRemoveEffectPiece(es.shift());
    const material = materials[Math.floor(Math.random() * materials.length)].clone();
    const mesh = new je(skSplatPlane, material);
    mesh.userData.liquidSplat = true;
    mesh.userData.liquidKind = kind;
    mesh.position.set(x, y, z);
    mesh.quaternion.copy(At.quaternion);
    const angle = Math.random() * Math.PI * 2;
    mesh.rotateZ(angle);
    const scale = size * (.22 + Math.random() * .23);
    mesh.scale.set(scale, scale * (.75 + Math.random() * .45), 1);
    tt.add(mesh);
    es.push({
      mesh,
      age: 0,
      life: settings.sprayLifetime * (.8 + Math.random() * .4),
      size: scale,
      angle,
      spin: (Math.random() - .5) * 2.4,
      vx: (direction?.x || 0) * (1 + Math.random()) + (Math.random() - .5) * 2.3,
      vy: .6 + Math.random() * 1.8 + (direction?.y || 0) * .5,
      vz: (direction?.z || 0) * (1 + Math.random()) + (Math.random() - .5) * 2.3,
      liquidKind: kind,
      baseOpacity: material.opacity,
      ownedMaterial: true
    });
  }
}

function skBloodGroundMark(x, y, z, size) {
  while (skBloodMarks.length >= skLiquidVisuals.maxGroundMarks) skRemoveEffectPiece(skBloodMarks.shift());
  const mesh = skGroundSplat("blood");
  mesh.material = mesh.material.clone();
  mesh.position.set(x, y + .028, z);
  mesh.scale.set(size, 1, size * (.75 + Math.random() * .35));
  tt.add(mesh);
  skBloodMarks.push({mesh, age: 0, baseOpacity: mesh.material.opacity, ownedMaterial: true});
}

function skTickBloodMarks(dt) {
  for (let index = skBloodMarks.length - 1; index >= 0; index--) {
    const mark = skBloodMarks[index];
    mark.age += dt;
    const remaining = skLiquidVisuals.blood.markLifetime - mark.age;
    mark.mesh.material.opacity = mark.baseOpacity * Wi.clamp(remaining, 0, 1);
    if (remaining <= 0) {
      skRemoveEffectPiece(mark);
      skBloodMarks.splice(index, 1);
    }
  }
}

function skResetBloodMarks() {
  for (const mark of skBloodMarks) skRemoveEffectPiece(mark);
  skBloodMarks.length = 0;
}
