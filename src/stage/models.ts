import * as THREE from 'three';
import type { ActorId, CustomKind, WallColors } from './types';
import {
  makeBatikTexture,
  makeContactShadowTexture,
  makeFabricTextures,
  makePlasterTextures,
  makeRattanTextures,
  makeWoodTextures,
} from './textures';

export interface SharedMaterialSet {
  wallTop: THREE.MeshStandardMaterial;
  wallBot: THREE.MeshStandardMaterial;
  wallGandokTop: THREE.MeshStandardMaterial;
  wallGandokBot: THREE.MeshStandardMaterial;
  teak: THREE.MeshStandardMaterial;
  teakDark: THREE.MeshStandardMaterial;
  canopy: THREE.MeshStandardMaterial;
  sofaCloth: THREE.MeshStandardMaterial;
  sofaCushion: THREE.MeshStandardMaterial;
  pillowBatik: THREE.MeshStandardMaterial;
  pillowGold: THREE.MeshStandardMaterial;
  metalDark: THREE.MeshStandardMaterial;
  chrome: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  rattan: THREE.MeshStandardMaterial;
  foliageDark: THREE.MeshStandardMaterial;
  foliageLight: THREE.MeshStandardMaterial;
  pot: THREE.MeshStandardMaterial;
  cardboard: THREE.MeshStandardMaterial;
  bananaLeaf: THREE.MeshStandardMaterial;
  glassGlow: THREE.MeshStandardMaterial;
  rosterGlow: THREE.MeshStandardMaterial;
  fabricTex: THREE.CanvasTexture;
  fabricBump: THREE.CanvasTexture;
  contactShadowTex: THREE.CanvasTexture;
}

export function createSharedMaterials(
  wallColors: WallColors,
  anisotropy: number,
): SharedMaterialSet {
  const pl = makePlasterTextures(anisotropy);
  const wd = makeWoodTextures(anisotropy);
  const rt = makeRattanTextures(anisotropy);
  const fb = makeFabricTextures(anisotropy);
  const contactShadowTex = makeContactShadowTexture();

  return {
    wallTop: new THREE.MeshStandardMaterial({
      color: wallColors.wallTop,
      map: pl.diff,
      bumpMap: pl.bump,
      bumpScale: 0.012,
      roughness: 0.9,
      metalness: 0.02,
    }),
    wallBot: new THREE.MeshStandardMaterial({
      color: wallColors.wallBot,
      map: pl.diff,
      bumpMap: pl.bump,
      bumpScale: 0.012,
      roughness: 0.92,
      metalness: 0.02,
    }),
    wallGandokTop: new THREE.MeshStandardMaterial({
      color: '#d7c6a8',
      map: pl.diff,
      bumpMap: pl.bump,
      bumpScale: 0.012,
      roughness: 0.9,
    }),
    wallGandokBot: new THREE.MeshStandardMaterial({
      color: '#6b4d3c',
      map: pl.diff,
      bumpMap: pl.bump,
      bumpScale: 0.012,
      roughness: 0.92,
    }),
    teak: new THREE.MeshStandardMaterial({
      color: wallColors.wood,
      map: wd.diff,
      bumpMap: wd.bump,
      bumpScale: 0.01,
      roughness: 0.56,
      metalness: 0.05,
    }),
    teakDark: new THREE.MeshStandardMaterial({
      color: '#311b0f',
      map: wd.diff,
      bumpMap: wd.bump,
      bumpScale: 0.01,
      roughness: 0.48,
      metalness: 0.08,
    }),
    canopy: new THREE.MeshStandardMaterial({
      color: wallColors.canopy,
      roughness: 0.74,
      metalness: 0.06,
    }),
    sofaCloth: new THREE.MeshStandardMaterial({
      color: '#7a2717',
      map: fb.diff,
      bumpMap: fb.bump,
      bumpScale: 0.008,
      roughness: 0.88,
    }),
    sofaCushion: new THREE.MeshStandardMaterial({
      color: '#8f311b',
      map: fb.diff,
      bumpMap: fb.bump,
      bumpScale: 0.008,
      roughness: 0.86,
    }),
    pillowBatik: new THREE.MeshStandardMaterial({
      map: makeBatikTexture('#683016', '#e0a957', anisotropy),
      roughness: 0.9,
    }),
    pillowGold: new THREE.MeshStandardMaterial({
      color: '#c98a2e',
      map: fb.diff,
      roughness: 0.88,
    }),
    metalDark: new THREE.MeshStandardMaterial({
      color: '#1b2230',
      roughness: 0.36,
      metalness: 0.78,
    }),
    chrome: new THREE.MeshStandardMaterial({
      color: '#d4dce6',
      roughness: 0.2,
      metalness: 0.94,
    }),
    brass: new THREE.MeshStandardMaterial({
      color: '#d6b148',
      roughness: 0.24,
      metalness: 0.9,
    }),
    rattan: new THREE.MeshStandardMaterial({
      map: rt.diff,
      bumpMap: rt.bump,
      bumpScale: 0.015,
      color: '#e6b880',
      roughness: 0.86,
    }),
    foliageDark: new THREE.MeshStandardMaterial({
      color: '#14532d',
      roughness: 0.65,
      side: THREE.DoubleSide,
    }),
    foliageLight: new THREE.MeshStandardMaterial({
      color: '#21703a',
      roughness: 0.62,
      side: THREE.DoubleSide,
    }),
    pot: new THREE.MeshStandardMaterial({
      color: '#8a391e',
      roughness: 0.82,
    }),
    cardboard: new THREE.MeshStandardMaterial({
      color: '#c49b63',
      roughness: 0.92,
    }),
    bananaLeaf: new THREE.MeshStandardMaterial({
      color: '#15803d',
      roughness: 0.62,
      side: THREE.DoubleSide,
    }),
    glassGlow: new THREE.MeshStandardMaterial({
      color: '#fff3cc',
      emissive: 0xf59e0b,
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.68,
      roughness: 0.18,
    }),
    rosterGlow: new THREE.MeshStandardMaterial({
      color: '#fde68a',
      emissive: 0xf59e0b,
      emissiveIntensity: 0.95,
      roughness: 0.35,
    }),
    fabricTex: fb.diff,
    fabricBump: fb.bump,
    contactShadowTex,
  };
}

export function makeBox(
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  cast = true,
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = true;
  return m;
}

export function makeRoundedCushion(
  w: number,
  h: number,
  d: number,
  r: number,
  mat: THREE.Material,
): THREE.Mesh {
  const shape = new THREE.Shape();
  const hw = w / 2 - r;
  const hh = h / 2 - r;
  shape.moveTo(-hw, -h / 2);
  shape.lineTo(hw, -h / 2);
  shape.quadraticCurveTo(w / 2, -h / 2, w / 2, -hh);
  shape.lineTo(w / 2, hh);
  shape.quadraticCurveTo(w / 2, h / 2, hw, h / 2);
  shape.lineTo(-hw, h / 2);
  shape.quadraticCurveTo(-w / 2, h / 2, -w / 2, hh);
  shape.lineTo(-w / 2, -hh);
  shape.quadraticCurveTo(-w / 2, -h / 2, -hw, -h / 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.02, d - 0.04),
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.02,
    bevelThickness: 0.02,
  });
  geo.center();
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function makeTurnedLeg(
  h: number,
  rTop: number,
  rBot: number,
  mat: THREE.Material,
): THREE.Mesh {
  const pts = [
    new THREE.Vector2(rBot * 0.85, 0),
    new THREE.Vector2(rBot, h * 0.14),
    new THREE.Vector2(rBot * 0.72, h * 0.28),
    new THREE.Vector2(rTop * 0.88, h * 0.56),
    new THREE.Vector2(rTop * 1.05, h * 0.82),
    new THREE.Vector2(rTop, h),
  ];
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 12), mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function makePleatedCurtain(
  width: number,
  height: number,
  folds: number,
  mat: THREE.Material,
): THREE.Group {
  const grp = new THREE.Group();
  const fw = width / folds;
  for (let i = 0; i < folds; i++) {
    const x = -width / 2 + fw * (i + 0.5);
    const fMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(
        fw * 0.56,
        fw * 0.64,
        height,
        10,
        1,
        false,
        0,
        Math.PI * 1.25,
      ),
      mat,
    );
    fMesh.position.set(x, 0, i % 2 === 0 ? 0.012 : -0.008);
    fMesh.rotation.y = -Math.PI * 0.62;
    fMesh.scale.set(1.0, 1.0, 0.72);
    fMesh.castShadow = true;
    fMesh.receiveShadow = true;
    grp.add(fMesh);
  }
  return grp;
}

export function makeDetailedWall(
  w: number,
  h: number,
  d: number,
  isGandok: boolean,
  mats: SharedMaterialSet,
): THREE.Group {
  const grp = new THREE.Group();
  const topH = h * 0.62;
  const botH = h * 0.38;
  const matTop = isGandok ? mats.wallGandokTop : mats.wallTop;
  const matBot = isGandok ? mats.wallGandokBot : mats.wallBot;
  grp.add(makeBox(w, topH, d, matTop, 0, botH + topH / 2, 0));
  grp.add(makeBox(w, botH, d, matBot, 0, botH / 2, 0));
  grp.add(makeBox(w + 0.015, 0.075, d + 0.04, mats.teakDark, 0, h - 0.038, 0.012, false));
  grp.add(makeBox(w + 0.02, 0.055, d + 0.045, mats.teak, 0, botH, 0.014, false));
  grp.add(makeBox(w + 0.015, 0.1, d + 0.035, mats.teakDark, 0, 0.05, 0.01, false));
  const pw = Math.max(0.32, w * 0.68);
  const ph = botH - 0.28;
  const py = 0.1 + ph / 2 + 0.08;
  grp.add(makeBox(pw, 0.022, 0.02, mats.teakDark, 0, py + ph / 2, d / 2 + 0.012, false));
  grp.add(makeBox(pw, 0.022, 0.02, mats.teakDark, 0, py - ph / 2, d / 2 + 0.012, false));
  grp.add(makeBox(0.022, ph, 0.02, mats.teakDark, -pw / 2, py, d / 2 + 0.012, false));
  grp.add(makeBox(0.022, ph, 0.02, mats.teakDark, pw / 2, py, d / 2 + 0.012, false));
  return grp;
}

export function buildClassicSofa(
  seatCount: number,
  width: number,
  mats: SharedMaterialSet,
): { group: THREE.Group; seatMeshes: THREE.Mesh[] } {
  const g = new THREE.Group();
  const legPositions: Array<[number, number]> = [
    [-width / 2 + 0.08, -0.27],
    [width / 2 - 0.08, -0.27],
    [-width / 2 + 0.08, 0.27],
    [width / 2 - 0.08, 0.27],
  ];
  legPositions.forEach(([lx, lz]) => {
    const leg = makeTurnedLeg(0.2, 0.036, 0.024, mats.teakDark);
    leg.position.set(lx, 0, lz);
    g.add(leg);
  });
  g.add(makeBox(width - 0.04, 0.08, 0.66, mats.teakDark, 0, 0.23, 0));
  const armL = makeRoundedCushion(0.1, 0.4, 0.68, 0.04, mats.teak);
  armL.position.set(-width / 2 + 0.04, 0.44, 0);
  const armR = armL.clone();
  armR.position.x = width / 2 - 0.04;
  g.add(armL, armR);
  g.add(makeBox(width - 0.06, 0.56, 0.08, mats.teakDark, 0, 0.58, -0.29));

  const innerW = width - 0.22;
  const cw = innerW / seatCount;
  const seatMeshes: THREE.Mesh[] = [];
  for (let i = 0; i < seatCount; i++) {
    const cx = -innerW / 2 + cw * (i + 0.5);
    const sc = makeRoundedCushion(cw - 0.02, 0.145, 0.58, 0.04, mats.sofaCushion);
    sc.position.set(cx, 0.34, 0.03);
    seatMeshes.push(sc);
    const bc = makeRoundedCushion(cw - 0.02, 0.44, 0.13, 0.04, mats.sofaCloth);
    bc.position.set(cx, 0.62, -0.21);
    bc.rotation.x = -0.14;
    seatMeshes.push(bc);
    g.add(sc, bc);
  }
  return { group: g, seatMeshes };
}

export function buildLushPlant(
  x: number,
  y: number,
  z: number,
  scale: number,
  mats: SharedMaterialSet,
): THREE.Group {
  const pg = new THREE.Group();
  pg.position.set(x, y, z);
  pg.scale.setScalar(scale);

  const pPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.11, 0),
    new THREE.Vector2(0.16, 0.26),
    new THREE.Vector2(0.185, 0.28),
    new THREE.Vector2(0.185, 0.32),
    new THREE.Vector2(0.155, 0.32),
    new THREE.Vector2(0.14, 0.28),
    new THREE.Vector2(0, 0.28),
  ];
  const pot = new THREE.Mesh(new THREE.LatheGeometry(pPts, 16), mats.pot);
  pot.castShadow = true;
  pot.receiveShadow = true;
  pg.add(pot);

  const soil = new THREE.Mesh(
    new THREE.CircleGeometry(0.15, 14),
    new THREE.MeshStandardMaterial({ color: '#2b1b12', roughness: 1 }),
  );
  soil.rotation.x = -Math.PI / 2;
  soil.position.y = 0.275;
  pg.add(soil);

  const ls = new THREE.Shape();
  ls.moveTo(0, 0);
  ls.quadraticCurveTo(0.08, 0.1, 0.06, 0.24);
  ls.quadraticCurveTo(0.02, 0.33, 0, 0.38);
  ls.quadraticCurveTo(-0.02, 0.33, -0.06, 0.24);
  ls.quadraticCurveTo(-0.08, 0.1, 0, 0);
  const leafGeo = new THREE.ShapeGeometry(ls, 6);

  for (let i = 0; i < 9; i++) {
    const ang = i * ((Math.PI * 2) / 9) + (i % 2) * 0.18;
    const h = 0.56 + (i % 3) * 0.14;
    const reach = 0.22 + (i % 2) * 0.12;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.26, 0),
      new THREE.Vector3(
        Math.cos(ang) * reach * 0.45,
        h * 0.72,
        Math.sin(ang) * reach * 0.45,
      ),
      new THREE.Vector3(Math.cos(ang) * reach, h, Math.sin(ang) * reach),
    ]);
    const stem = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 8, 0.009, 6, false),
      mats.foliageDark,
    );
    pg.add(stem);
    const leaf = new THREE.Mesh(leafGeo, i % 2 === 0 ? mats.foliageDark : mats.foliageLight);
    leaf.position.set(Math.cos(ang) * reach, h, Math.sin(ang) * reach);
    leaf.rotation.order = 'YXZ';
    leaf.rotation.y = -ang + Math.PI / 2;
    leaf.rotation.x = 0.95 + (i % 3) * 0.18;
    leaf.castShadow = true;
    pg.add(leaf);
  }
  return pg;
}

export interface BuiltActor {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  torso: THREE.Mesh;
  bellyMesh?: THREE.Mesh;
  suciBag?: THREE.Group;
  setPose: (pose: 'stand' | 'sit' | 'crouch') => void;
}

export function buildStyledActor(
  def: {
    id: ActorId | 'extra';
    color: string;
    bottomColor: string;
    skin?: string;
    h: number;
    female: boolean;
    skirt?: boolean;
    hijab?: boolean;
    hijabColor?: string;
    bun?: boolean;
    earrings?: boolean;
    daunPisang?: boolean;
  },
  mats: SharedMaterialSet,
): BuiltActor {
  const grp = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({
    color: def.skin || '#d9a476',
    roughness: 0.65,
  });
  const topMat = new THREE.MeshStandardMaterial({
    color: def.color,
    map: mats.fabricTex,
    roughness: 0.72,
  });
  const botMat = new THREE.MeshStandardMaterial({
    color: def.bottomColor,
    roughness: 0.84,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: '#1b1411',
    roughness: 0.86,
  });

  const bodyPivot = new THREE.Group();
  grp.add(bodyPivot);

  const legH = def.h * 0.43;
  const torsoH = def.h * 0.31;
  const headY = legH + torsoH + 0.145;

  const lowerGroup = new THREE.Group();
  bodyPivot.add(lowerGroup);

  if (def.skirt) {
    const skirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.115, 0.185, legH - 0.02, 18),
      botMat,
    );
    skirt.position.y = legH / 2 + 0.02;
    skirt.castShadow = true;
    lowerGroup.add(skirt);
    [-0.055, 0.055].forEach((sx) => {
      lowerGroup.add(makeBox(0.062, 0.04, 0.11, mats.metalDark, sx, 0.02, 0.04, false));
    });
  } else {
    [-0.068, 0.068].forEach((lx) => {
      const leg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.058, 0.046, legH - 0.04, 12),
        botMat,
      );
      leg.position.set(lx, (legH - 0.04) / 2 + 0.04, 0);
      leg.castShadow = true;
      lowerGroup.add(leg);
      const shoe = makeBox(
        0.072,
        0.042,
        0.135,
        new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.6 }),
        lx,
        0.021,
        0.028,
        false,
      );
      lowerGroup.add(shoe);
    });
  }

  const upperGroup = new THREE.Group();
  bodyPivot.add(upperGroup);

  const rTop = def.female ? 0.128 : 0.156;
  const rBot = def.female ? 0.106 : 0.124;
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(rTop, rBot, torsoH, 16),
    topMat,
  );
  torso.position.y = legH + torsoH / 2;
  torso.scale.set(1.14, 1, 0.78);
  torso.castShadow = true;
  upperGroup.add(torso);

  // Subtle collar accent
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(def.female ? 0.068 : 0.078, 0.014, 8, 16),
    new THREE.MeshStandardMaterial({ color: '#f3ede2', roughness: 0.8 }),
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, legH + torsoH - 0.01, 0.01);
  upperGroup.add(collar);

  // Arms with subtle natural bend
  [-1, 1].forEach((side) => {
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 10), topMat);
    shoulder.position.set(side * (rTop * 1.1), legH + torsoH - 0.045, 0);
    upperGroup.add(shoulder);

    const upperArm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.041, 0.035, torsoH * 0.5, 10),
      topMat,
    );
    upperArm.position.set(side * (rTop * 1.24), legH + torsoH * 0.62, 0.012);
    upperArm.rotation.z = side * 0.16;
    upperArm.castShadow = true;
    upperGroup.add(upperArm);

    const foreArm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.033, 0.028, torsoH * 0.45, 10),
      skinMat,
    );
    foreArm.position.set(side * (rTop * 1.28), legH + torsoH * 0.25, 0.058);
    foreArm.rotation.x = -0.35;
    foreArm.rotation.z = side * 0.08;
    foreArm.castShadow = true;
    upperGroup.add(foreArm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), skinMat);
    hand.position.set(side * (rTop * 1.28), legH + 0.01, 0.095);
    upperGroup.add(hand);
  });

  // Tatik's banana-leaf wrapped pecel element (per meeting notes!)
  if (def.daunPisang) {
    const parcel = new THREE.Group();
    parcel.position.set(0.18, legH + 0.04, 0.14);
    parcel.rotation.set(0.15, -0.3, 0.1);
    parcel.add(makeBox(0.2, 0.028, 0.15, mats.bananaLeaf, 0, 0, 0, false));
    parcel.add(
      makeBox(
        0.13,
        0.04,
        0.1,
        new THREE.MeshStandardMaterial({ color: '#d6be8e', roughness: 0.85 }),
        0,
        0.022,
        0,
        false,
      ),
    );
    upperGroup.add(parcel);
  }

  // Suci's large travel bag (visible in Babak 3 exit beat)
  let suciBag: THREE.Group | undefined;
  if (def.id === 'suci') {
    suciBag = new THREE.Group();
    suciBag.position.set(-0.28, 0.22, 0.06);
    suciBag.add(
      makeRoundedCushion(
        0.16,
        0.34,
        0.42,
        0.05,
        new THREE.MeshStandardMaterial({ color: '#7f1d1d', roughness: 0.82 }),
      ),
    );
    const strap = new THREE.Mesh(
      new THREE.TorusGeometry(0.08, 0.012, 6, 12, Math.PI),
      mats.metalDark,
    );
    strap.rotation.y = Math.PI / 2;
    strap.position.y = 0.17;
    suciBag.add(strap);
    suciBag.visible = false;
    upperGroup.add(suciBag);
  }

  // Neck & head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.048, 0.08, 10), skinMat);
  neck.position.y = legH + torsoH + 0.03;
  upperGroup.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.118, 18, 18), skinMat);
  head.position.y = headY;
  head.castShadow = true;
  upperGroup.add(head);

  if (def.hijab) {
    const hjMat = new THREE.MeshStandardMaterial({
      color: def.hijabColor || def.color,
      roughness: 0.84,
    });
    const hjCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.132, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.72),
      hjMat,
    );
    hjCap.position.y = headY + 0.008;
    const hjDrape = new THREE.Mesh(
      new THREE.CylinderGeometry(0.118, 0.152, 0.2, 14),
      hjMat,
    );
    hjDrape.position.set(0, headY - 0.105, -0.02);
    upperGroup.add(hjCap, hjDrape);
  } else {
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.125, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairMat,
    );
    hairCap.position.set(0, headY + 0.015, -0.012);
    upperGroup.add(hairCap);
    if (def.bun) {
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 10), hairMat);
      bun.position.set(0, headY - 0.01, -0.115);
      upperGroup.add(bun);
    }
    if (def.earrings) {
      [-0.118, 0.118].forEach((ex) => {
        const er = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), mats.brass);
        er.position.set(ex, headY - 0.028, 0.01);
        upperGroup.add(er);
      });
    }
  }

  let bellyMesh: THREE.Mesh | undefined;
  if (def.id === 'riya') {
    bellyMesh = new THREE.Mesh(new THREE.SphereGeometry(0.148, 16, 14), topMat);
    bellyMesh.position.set(0, legH + 0.09, 0.11);
    bellyMesh.visible = false;
    upperGroup.add(bellyMesh);
  }

  // Soft grounded contact shadow + thin stage blocking ring
  const shadowDisc = new THREE.Mesh(
    new THREE.PlaneGeometry(0.68, 0.68),
    new THREE.MeshBasicMaterial({
      map: mats.contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    }),
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.012;
  shadowDisc.userData.nonSelectable = true;
  grp.add(shadowDisc);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.215, 0.238, 28),
    new THREE.MeshBasicMaterial({
      color: def.color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.24,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.014;
  ring.userData.nonSelectable = true;
  grp.add(ring);

  const setPose = (pose: 'stand' | 'sit' | 'crouch') => {
    bodyPivot.position.y = 0;
    if (pose === 'crouch') {
      // Yuni deprok menangis trauma di balik sketsel (tetap menapak lantai)
      lowerGroup.scale.y = 0.48;
      lowerGroup.rotation.x = -0.25;
      upperGroup.position.set(0, -legH * 0.54, -0.02);
      upperGroup.rotation.x = 0.42;
    } else if (pose === 'sit') {
      // Duduk santai/termenung di sofa tanpa tenggelam ke lantai
      lowerGroup.scale.y = 0.62;
      lowerGroup.rotation.x = -0.35;
      upperGroup.position.set(0, -legH * 0.34, 0.02);
      upperGroup.rotation.x = 0.14;
    } else {
      lowerGroup.scale.y = 1.0;
      lowerGroup.rotation.x = 0;
      upperGroup.position.set(0, 0, 0);
      upperGroup.rotation.x = 0;
    }
  };

  return { group: grp, bodyPivot, torso, bellyMesh, suciBag, setPose };
}

export function buildCustomObjectMesh(
  kind: CustomKind,
  colorHex: string,
  mats: SharedMaterialSet,
): { group: THREE.Group; colorMeshes: THREE.Mesh[]; meta: string } {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.72 });
  let meshes: THREE.Mesh[] = [];
  let meta = 'Objek Tambahan';

  if (kind === 'kursi') {
    const built = buildClassicSofa(1, 0.74, mats);
    return { group: built.group, colorMeshes: built.seatMeshes, meta: 'Kursi Tambahan' };
  }
  if (kind === 'meja') {
    const top = makeBox(0.92, 0.055, 0.56, mat, 0, 0.44, 0);
    g.add(top);
    [
      [-0.38, -0.2],
      [0.38, -0.2],
      [-0.38, 0.2],
      [0.38, 0.2],
    ].forEach(([lx, lz]) => {
      const l = makeTurnedLeg(0.42, 0.028, 0.02, mats.teakDark);
      l.position.set(lx, 0, lz);
      g.add(l);
    });
    meshes = [top];
    meta = 'Meja Tambahan';
  } else if (kind === 'panel') {
    const p = makeBox(1.2, 2.4, 0.08, mat, 0, 1.2, 0);
    g.add(p);
    meshes = [p];
    meta = 'Panel KD 120×240 cm';
  } else if (kind === 'tiang') {
    const t = makeBox(0.14, 2.4, 0.14, mat, 0, 1.2, 0);
    g.add(t);
    meshes = [t];
    meta = 'Tiang Soko Berongga';
  } else if (kind === 'tanaman') {
    return { group: buildLushPlant(0, 0, 0, 0.92, mats), colorMeshes: [], meta: 'Tanaman Hias' };
  } else if (kind === 'kardus') {
    const b = makeBox(0.42, 0.32, 0.36, mat, 0, 0.16, 0);
    g.add(b);
    meshes = [b];
    meta = 'Kardus Properti';
  } else if (kind === 'tas') {
    const bag = makeRoundedCushion(0.46, 0.28, 0.24, 0.06, mat);
    bag.position.y = 0.14;
    g.add(bag);
    meshes = [bag];
    meta = 'Tas / Koper';
  } else {
    const act = buildStyledActor(
      { id: 'extra', color: colorHex, h: 1.65, female: false, bottomColor: '#1e293b' },
      mats,
    );
    return { group: act.group, colorMeshes: [act.torso], meta: 'Figur Tambahan' };
  }

  return { group: g, colorMeshes: meshes, meta };
}

export function buildTBJTLightPlotOverlay(): THREE.Group {
  const grp = new THREE.Group();
  grp.visible = false;

  const barMat = new THREE.MeshBasicMaterial({
    color: 0x64748b,
    transparent: true,
    opacity: 0.72,
  });
  const parMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
  const fresnelMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const profMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

  // Bars matching PDF page 3: 1 (FOH), 2 (DS), 3 (MDS), 4 (Center), 5-8 (Side booms), 9 (US), 10 (Back)
  const bars: Array<{ z: number; w: number; lamps: Array<{ x: number; mat: THREE.Material }> }> = [
    { z: 3.1, w: 6.4, lamps: [{ x: -1.4, mat: parMat }, { x: 1.4, mat: parMat }] }, // Bar 1
    { z: 1.85, w: 7.4, lamps: [{ x: -2.2, mat: fresnelMat }, { x: 0, mat: fresnelMat }, { x: 2.2, mat: fresnelMat }] }, // Bar 2
    { z: 0.7, w: 7.8, lamps: [{ x: -2.2, mat: profMat }, { x: -0.2, mat: fresnelMat }, { x: 2.1, mat: parMat }] }, // Bar 3
    { z: -0.65, w: 8.2, lamps: [{ x: -1.0, mat: fresnelMat }, { x: 1.2, mat: fresnelMat }] }, // Bar 4
    { z: -2.15, w: 8.4, lamps: [{ x: -2.4, mat: parMat }, { x: -0.1, mat: profMat }, { x: 2.2, mat: parMat }] }, // Bar 9
    { z: -3.25, w: 8.4, lamps: [{ x: -2.4, mat: parMat }, { x: 0, mat: parMat }, { x: 2.4, mat: parMat }] }, // Bar 10
  ];

  bars.forEach((b) => {
    const pipe = makeBox(b.w, 0.04, 0.04, barMat, 0, 4.95, b.z, false);
    grp.add(pipe);
    b.lamps.forEach((lp) => {
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.28, 10), lp.mat);
      can.position.set(lp.x, 4.78, b.z);
      can.rotation.x = Math.PI * 0.25;
      grp.add(can);
    });
  });

  // Side booms (Bars 5–8 Left & Right)
  [-4.45, 4.45].forEach((sx) => {
    const boom = makeBox(0.04, 0.04, 4.8, barMat, sx, 4.55, -0.5, false);
    grp.add(boom);
    [1.3, 0.1, -1.1, -2.3].forEach((bz, idx) => {
      const can = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.13, 0.25, 10),
        idx % 2 === 0 ? parMat : profMat,
      );
      can.position.set(sx, 4.4, bz);
      can.rotation.z = sx < 0 ? -Math.PI / 3 : Math.PI / 3;
      grp.add(can);
    });
  });

  return grp;
}

export function buildSightlineCones(): THREE.Group {
  const grp = new THREE.Group();
  grp.visible = false;

  const makeCone = (from: THREE.Vector3, target: THREE.Vector3, color: number) => {
    const mat = new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity: 0.72,
    });
    const fanAngles = [-0.42, -0.18, 0, 0.18, 0.42];
    const baseDir = new THREE.Vector3().subVectors(target, from);
    fanAngles.forEach((ang) => {
      const d = baseDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), ang);
      const end = from.clone().add(d);
      const geo = new THREE.BufferGeometry().setFromPoints([from, end]);
      grp.add(new THREE.Line(geo, mat));
    });
  };

  makeCone(new THREE.Vector3(0, 1.3, 4.6), new THREE.Vector3(0, 1.15, -1.6), 0x38bdf8); // Center
  makeCone(new THREE.Vector3(-5.1, 1.4, -0.4), new THREE.Vector3(0.4, 1.1, -1.4), 0xf59e0b); // Left
  makeCone(new THREE.Vector3(5.1, 1.4, -0.4), new THREE.Vector3(-0.4, 1.1, -1.4), 0x34d399); // Right

  return grp;
}

export function buildProseniumMask(): THREE.Group {
  const grp = new THREE.Group();
  grp.visible = false;
  const blackMat = new THREE.MeshStandardMaterial({
    color: 0x0b0d12,
    roughness: 0.96,
    metalness: 0.02,
    transparent: true,
    opacity: 0.88,
  });
  // Wing legs (kiri & kanan prosenium adaptation)
  grp.add(makeBox(1.15, 3.6, 0.14, blackMat, -4.18, 1.8, 1.45, false));
  grp.add(makeBox(1.15, 3.6, 0.14, blackMat, 3.88, 1.8, 1.45, false));
  // Top teaser border
  grp.add(makeBox(9.2, 0.72, 0.18, blackMat, -0.15, 3.92, 1.45, false));
  return grp;
}

export function createSoftBeamMaterial(colorHex: number, baseOpacity: number) {
  const uniforms = {
    uColor: { value: new THREE.Color(colorHex) },
    uOpacity: { value: baseOpacity },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: [
      'varying vec2 vUv;',
      'varying vec3 vNormalV;',
      'varying vec3 vViewPos;',
      'void main() {',
      '  vUv = uv;',
      '  vec4 mvPos = modelViewMatrix * vec4(position, 1.0);',
      '  vViewPos = -mvPos.xyz;',
      '  vNormalV = normalize(normalMatrix * normal);',
      '  gl_Position = projectionMatrix * mvPos;',
      '}',
    ].join('\n'),
    fragmentShader: [
      'uniform vec3 uColor;',
      'uniform float uOpacity;',
      'varying vec2 vUv;',
      'varying vec3 vNormalV;',
      'varying vec3 vViewPos;',
      'void main() {',
      '  vec3 n = normalize(vNormalV);',
      '  vec3 v = normalize(vViewPos);',
      '  float edge = pow(max(abs(dot(n, v)), 0.0), 1.9);',
      '  float topFade = smoothstep(1.0, 0.86, vUv.y);',
      '  float botFade = smoothstep(0.0, 0.65, vUv.y);',
      '  float alpha = edge * topFade * botFade * uOpacity;',
      '  gl_FragColor = vec4(uColor, alpha);',
      '}',
    ].join('\n'),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  return { mat, uniforms, baseOpacity };
}
