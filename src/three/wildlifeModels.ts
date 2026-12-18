import * as THREE from 'three';
import { WildlifeKind } from '../data/fallForestData';
import { ProceduralTextureSet } from './proceduralTextures';

export interface WildlifeRig3D {
  group: THREE.Group;
  body: THREE.Mesh;
  head: THREE.Mesh;
  legs: THREE.Mesh[];
  hpBar: THREE.Group;
  hpFill: THREE.Mesh;
  baseBodyHex: number;
  baseHeadHex: number;
}

function makeHpBar(yPos: number, width: number, barHex: number) {
  const hpBar = new THREE.Group();
  hpBar.position.set(0, yPos, 0);
  const bg = new THREE.Mesh(
    new THREE.PlaneGeometry(width, 0.14),
    new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide }),
  );
  const fillGeo = new THREE.PlaneGeometry(width - 0.06, 0.09);
  fillGeo.translate((width - 0.06) / 2, 0, 0);
  const hpFill = new THREE.Mesh(
    fillGeo,
    new THREE.MeshBasicMaterial({ color: barHex, side: THREE.DoubleSide }),
  );
  hpFill.position.set(-(width - 0.06) / 2, 0, 0.01);
  hpBar.add(bg, hpFill);
  return { hpBar, hpFill };
}

export function buildWildlife3D(
  wildlifeId: number,
  kind: WildlifeKind,
  textures: ProceduralTextureSet,
): WildlifeRig3D {
  const group = new THREE.Group();
  const legs: THREE.Mesh[] = [];

  if (kind === 'deer') {
    const coatHex = 0x9f764b;
    const bellyHex = 0xd6c3a5;
    const coatMat = new THREE.MeshStandardMaterial({
      color: coatHex,
      roughness: 0.88,
      map: textures.woodGrainMap,
    });
    const accentMat = new THREE.MeshStandardMaterial({ color: bellyHex, roughness: 0.9 });
    const antlerMat = new THREE.MeshStandardMaterial({ color: 0xe7dfd1, roughness: 0.72 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.56, 1.38), coatMat);
    body.position.set(0, 1.02, 0);
    body.castShadow = true;
    body.userData.wildlifeId = wildlifeId;
    body.userData.isHead = false;
    group.add(body);

    const belly = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 1.1), accentMat);
    belly.position.set(0, 0.74, 0);
    group.add(belly);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.62, 8), coatMat);
    neck.position.set(0, 1.42, 0.56);
    neck.rotation.x = 0.35;
    group.add(neck);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.52), coatMat.clone());
    head.position.set(0, 1.72, 0.78);
    head.castShadow = true;
    head.userData.wildlifeId = wildlifeId;
    head.userData.isHead = true;
    group.add(head);

    // Antlers
    [-1, 1].forEach((side) => {
      const main = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.48, 6), antlerMat);
      main.position.set(side * 0.14, 1.98, 0.72);
      main.rotation.z = side * -0.35;
      main.rotation.x = -0.15;
      group.add(main);
      const tine = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, 0.22, 6), antlerMat);
      tine.position.set(side * 0.24, 2.04, 0.82);
      tine.rotation.x = 0.55;
      group.add(tine);
    });

    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.14), accentMat);
    tail.position.set(0, 1.12, -0.72);
    group.add(tail);

    const legPos: [number, number][] = [
      [-0.2, 0.48],
      [0.2, 0.48],
      [-0.2, -0.48],
      [0.2, -0.48],
    ];
    legPos.forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.76, 0.12), coatMat);
      leg.position.set(lx, 0.38, lz);
      leg.castShadow = true;
      group.add(leg);
      legs.push(leg);
    });

    const { hpBar, hpFill } = makeHpBar(2.45, 1.1, 0x34d399);
    group.add(hpBar);

    return { group, body, head, legs, hpBar, hpFill, baseBodyHex: coatHex, baseHeadHex: coatHex };
  }

  if (kind === 'wolf') {
    const furHex = 0x525d69;
    const muzzleHex = 0xb8bec6;
    const furMat = new THREE.MeshStandardMaterial({
      color: furHex,
      roughness: 0.9,
      map: textures.stoneMap,
    });
    const muzzleMat = new THREE.MeshStandardMaterial({ color: muzzleHex, roughness: 0.85 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.46, 1.24), furMat);
    body.position.set(0, 0.74, 0);
    body.castShadow = true;
    body.userData.wildlifeId = wildlifeId;
    body.userData.isHead = false;
    group.add(body);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.3, 0.42), furMat.clone());
    head.position.set(0, 0.98, 0.68);
    head.castShadow = true;
    head.userData.wildlifeId = wildlifeId;
    head.userData.isHead = true;
    group.add(head);

    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.28), muzzleMat);
    snout.position.set(0, 0.91, 0.95);
    group.add(snout);

    [-0.11, 0.11].forEach((ex) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 4), furMat);
      ear.position.set(ex, 1.18, 0.64);
      group.add(ear);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), eyeMat);
      eye.position.set(ex * 0.85, 1.02, 0.89);
      group.add(eye);
    });

    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.56), furMat);
    tail.position.set(0, 0.78, -0.82);
    tail.rotation.x = -0.35;
    group.add(tail);

    const legPos: [number, number][] = [
      [-0.17, 0.44],
      [0.17, 0.44],
      [-0.17, -0.44],
      [0.17, -0.44],
    ];
    legPos.forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.56, 0.13), furMat);
      leg.position.set(lx, 0.28, lz);
      leg.castShadow = true;
      group.add(leg);
      legs.push(leg);
    });

    const { hpBar, hpFill } = makeHpBar(1.55, 1.1, 0xf97316);
    group.add(hpBar);

    return { group, body, head, legs, hpBar, hpFill, baseBodyHex: furHex, baseHeadHex: furHex };
  }

  // Grizzly Bear
  const furHex = 0x563922;
  const snoutHex = 0x8d6949;
  const furMat = new THREE.MeshStandardMaterial({
    color: furHex,
    roughness: 0.94,
    map: textures.barkMap,
  });
  const snoutMat = new THREE.MeshStandardMaterial({ color: snoutHex, roughness: 0.86 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.96, 1.82), furMat);
  body.position.set(0, 1.02, 0);
  body.castShadow = true;
  body.userData.wildlifeId = wildlifeId;
  body.userData.isHead = false;
  group.add(body);

  const hump = new THREE.Mesh(new THREE.SphereGeometry(0.54, 10, 8), furMat);
  hump.position.set(0, 1.38, 0.46);
  hump.scale.set(1.0, 0.65, 1.0);
  group.add(hump);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.58, 0.68), furMat.clone());
  head.position.set(0, 1.32, 1.05);
  head.castShadow = true;
  head.userData.wildlifeId = wildlifeId;
  head.userData.isHead = true;
  group.add(head);

  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.3), snoutMat);
  snout.position.set(0, 1.2, 1.44);
  group.add(snout);

  [-0.24, 0.24].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), furMat);
    ear.position.set(ex, 1.62, 0.98);
    group.add(ear);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), eyeMat);
    eye.position.set(ex * 0.78, 1.38, 1.38);
    group.add(eye);
  });

  const legPos: [number, number][] = [
    [-0.38, 0.58],
    [0.38, 0.58],
    [-0.38, -0.58],
    [0.38, -0.58],
  ];
  legPos.forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.74, 0.28), furMat);
    leg.position.set(lx, 0.37, lz);
    leg.castShadow = true;
    group.add(leg);
    legs.push(leg);
  });

  const { hpBar, hpFill } = makeHpBar(2.15, 1.5, 0xef4444);
  group.add(hpBar);

  return { group, body, head, legs, hpBar, hpFill, baseBodyHex: furHex, baseHeadHex: furHex };
}
