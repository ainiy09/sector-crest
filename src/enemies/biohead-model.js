// Резервная геометрия летающего моба.
const skBioId = "biohead";
El[skBioId].skin = ut(El[skBioId].color, .84);
El[skBioId].coat = ut(El[skBioId].clothes, .78);
Up[skBioId] = {
  pitch: 178,
  rasp: 1480,
  duration: .32,
  wave: "sawtooth"
};
let skBioTemplate = null;
function skBuildBioHead() {
  const root = new $e(),
    head = new $e(),
    kind = El[skBioId];
  head.name = "bio-cranium";
  root.add(head);
  const meat = ut(0x71404a, .79),
    vein = ut(0x935175, .65),
    bone = ut(0xd1bb7e, .7);
  const mouth = ut(0x260d19, .94),
    cloth = ut(0x231828, .98),
    cuff = ut(0x3e2942, .94);
  const eye = St(0xe5ff54),
    pupil = St(0x1d0b1c),
    glint = St(0xfffcd3);
  const flesh = (x, y, z, w, h, d, mat) => skOval(head, x, y, z, w, h, d, mat);
  flesh(0, .55, 0, .92, .78, .70, kind.skin);
  flesh(-.18, .44, .17, .50, .40, .48, meat);
  flesh(.20, .39, .14, .53, .44, .46, kind.skin);
  flesh(.015, .39, .319, .62, .34, .25, mouth).rotation.z = -.12;
  for (let i = 0; i < 7; i++) {
    const x = -.224 + i * .073,
      y = .465 + .038 * Math.cos((i - 3) * .65) - x * .12;
    flesh(x, y, .421 - .095 * Math.abs(x), .052, .065 + .045 * (i % 3 === 0), .044, bone).rotation.z = (i - 3) * .14;
    if (i < 6) flesh(x + .028, .295 + .022 * Math.sin(i), .398, .037, .062, .032, bone).rotation.z = (3 - i) * .12;
  }
  for (const [x, y, z, size] of [[-.19, .647, .301, .24], [.197, .583, .324, .16]]) {
    flesh(x, y, z, size * 1.35, size * 1.14, .20, mouth);
    flesh(x, y, z + .092, size, size * .8, .10, eye);
    flesh(x + .021, y, z + .139, size * .24, size * .66, .025, pupil).rotation.z = -.24;
    flesh(x - .032, y + .025, z + .143, size * .23, size * .17, .025, glint);
  }
  flesh(.014, .554, .408, .13, .166, .14, meat).rotation.z = -.29;
  for (const [x, y, z, len] of [[-.28, .65, .25, .16], [.27, .55, .26, .18], [-.34, .44, .19, .14], [.24, .27, .25, .14], [.04, .74, .34, .17]]) {
    skBone(head, [x, y, z], [x + .043, y - .052, z + .026], .014, .013, vein);
    skBone(head, [x + .043, y - .052, z + .026], [x + .023, y - len, z + .014], .013, .003, vein);
  }
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.6) * .112;
    skBone(head, [x, .28, .05], [x + .05, .13 - i % 2 * .045, .07], .041, .023, meat);
    skBone(head, [x + .05, .13 - i % 2 * .045, .07], [x - .03, .025 + i % 3 * .024, .025], .023, .008, vein);
  }
  const hat = new $e();
  hat.position.set(.007, .783, 0);
  hat.rotation.z = -.12;
  head.add(hat);
  skOval(hat, 0, .119, 0, .89, .34, .71, cloth);
  skRing(hat, [[-.055, .46, .353], [0, .481, .376], [.091, .458, .354]], cuff, 24);
  for (let i = 0; i < 20; i++) {
    const a = i / 20 * Math.PI * 2;
    skBone(hat, [Math.cos(a) * .456, -.029, Math.sin(a) * .352], [Math.cos(a) * .457, .069, Math.sin(a) * .357], .011, .010, cloth);
  }
  const patch = document.createElement("canvas");
  patch.width = 256;
  patch.height = 112;
  const ctx = patch.getContext("2d");
  ctx.fillStyle = "#2b2132";
  ctx.fillRect(0, 0, 256, 112);
  ctx.strokeStyle = "#b09163";
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 248, 104);
  ctx.fillStyle = "#ffdf91";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "900 88px monospace";
  ctx.fillText("228", 128, 60);
  const tex = new vs(patch);
  tex.colorSpace = Mt;
  const badge = new je(new pi(.374, .161), new Tt({
    map: tex,
    color: 0xffffff
  }));
  badge.name = "bio-cap-228";
  badge.position.set(0, .065, .377);
  hat.add(badge);
  const membrane = new Yn({
      color: 0x672b47,
      roughness: .94,
      side: qt
    }),
    wingBone = ut(0x472934, .83);
  for (const side of [-1, 1]) {
    const wing = new $e();
    wing.name = side < 0 ? "bio-wing-left" : "bio-wing-right";
    wing.position.set(side * .32, .54, -.205);
    root.add(wing);
    const points = [[0, 0, 0], [.40, .33, -.073], [.87, .59, -.19], [1.27, .44, -.31], [1.04, .09, -.24], [1.01, -.31, -.34], [.71, -.13, -.25], [.54, -.43, -.30], [.33, -.23, -.16], [.17, -.28, -.16], [.36, .035, .01]];
    const geometry = new kt();
    geometry.setAttribute("position", new gt(points.flatMap(([x, y, z]) => [x * side, y, z]), 3));
    geometry.setIndex([0, 1, 10, 1, 2, 10, 2, 3, 10, 3, 4, 10, 4, 5, 10, 5, 6, 10, 6, 7, 10, 7, 8, 10, 8, 9, 10, 9, 0, 10]);
    geometry.computeVertexNormals();
    wing.add(new je(geometry, membrane));
    for (const [a, b] of [[0, 1], [1, 2], [2, 3], [2, 5], [1, 7], [0, 9]]) {
      const point = j => [points[j][0] * side, points[j][1], points[j][2] + .012];
      skBone(wing, point(a), point(b), a === 0 ? .051 : .029, b === 1 ? .036 : .008, wingBone);
    }
    skOval(wing, side * .116, .05, -.015, .255, .24, .14, meat);
  }
  skMergeRigid(root);
  return root;
}
function skBioModel(e) {
  const model = (skBioTemplate ??= skBuildBioHead()).clone(true);
  e.body.add(model);
  e.parts.head = model.getObjectByName("bio-cranium");
  e.wings = [model.getObjectByName("bio-wing-left"), model.getObjectByName("bio-wing-right")];
  e.parts.wingLeft = e.wings[0];
  e.parts.wingRight = e.wings[1];
}
