import * as THREE from 'three';
import { ZombieKind } from '../types/game';
import { makeSignTexture, ProceduralTextureSet } from './proceduralTextures';

function makePrismProfile(
  pts: [number, number][],
  depth: number,
  bevel = 0.04,
): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();
  return geo;
}

export function buildIslandEnvironment3D(textures: ProceduralTextureSet): THREE.Group {
  const env = new THREE.Group();

  // Animated shimmering ocean surface
  const ocean = new THREE.Mesh(
    new THREE.PlaneGeometry(440, 440),
    new THREE.MeshStandardMaterial({
      color: 0x0369a1,
      bumpMap: textures.oceanBump,
      bumpScale: 0.14,
      roughness: 0.2,
      metalness: 0.28,
    }),
  );
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.y = -0.35;
  ocean.name = 'oceanMesh';
  env.add(ocean);

  // Contoured island sand bank + stone reef edge
  const sandProfile = [
    new THREE.Vector2(0, -1.2),
    new THREE.Vector2(22.2, -1.2),
    new THREE.Vector2(21.4, -0.35),
    new THREE.Vector2(19.6, 0.02),
    new THREE.Vector2(17.4, 0.12),
    new THREE.Vector2(0, 0.12),
  ];
  const sand = new THREE.Mesh(
    new THREE.LatheGeometry(sandProfile, 48),
    new THREE.MeshStandardMaterial({
      color: 0xe6c280,
      map: textures.sandMap,
      roughness: 0.92,
      metalness: 0.02,
    }),
  );
  sand.receiveShadow = true;
  env.add(sand);

  // Grassy plateau with chamfered rim
  const grassProfile = [
    new THREE.Vector2(0, 0.08),
    new THREE.Vector2(17.3, 0.08),
    new THREE.Vector2(16.6, 0.22),
    new THREE.Vector2(0, 0.22),
  ];
  const grass = new THREE.Mesh(
    new THREE.LatheGeometry(grassProfile, 48),
    new THREE.MeshStandardMaterial({
      color: 0x568214,
      map: textures.grassMap,
      roughness: 0.88,
      metalness: 0.02,
    }),
  );
  grass.receiveShadow = true;
  env.add(grass);

  // Stone cobblestone walkways radiating from the Central Core
  const stonePathMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    map: textures.stoneMap,
    roughness: 0.86,
    metalness: 0.08,
  });
  const targets: [number, number][] = [
    [-7.6, 6.2], // Manor
    [7.6, 6.4], // Helipad
    [8.2, -3.8], // Shop
    [0.5, -7.2], // Workbench
  ];
  targets.forEach(([tx, tz]) => {
    const dist = Math.hypot(tx, tz);
    const angle = Math.atan2(tx, tz);
    const steps = Math.floor(dist / 1.15);
    for (let s = 2; s < steps; s++) {
      const f = (s / steps) * dist;
      const paver = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.06, 7), stonePathMat);
      paver.position.set(
        Math.sin(angle) * f + (s % 2 === 0 ? 0.14 : -0.14),
        0.21,
        Math.cos(angle) * f,
      );
      paver.rotation.y = s * 0.8;
      paver.receiveShadow = true;
      env.add(paver);
    }
  });

  // Coastal shoreline boulders & distant reef outcrops
  const coastRockMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    map: textures.stoneMap,
    roughness: 0.92,
    flatShading: true,
  });
  for (let i = 0; i < 18; i++) {
    const ang = (i / 18) * Math.PI * 2 + 0.15;
    const rad = 18.2 + (i % 3) * 0.9;
    const boulder = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.55 + (i % 3) * 0.25, 0),
      coastRockMat,
    );
    boulder.position.set(Math.cos(ang) * rad, -0.02, Math.sin(ang) * rad);
    boulder.scale.set(1.3, 0.7, 1.1);
    boulder.rotation.set(i * 0.4, ang, i * 0.2);
    boulder.castShadow = true;
    boulder.receiveShadow = true;
    env.add(boulder);
  }

  // Distant sea stacks / horizon islands so the ocean isn't barren
  const distantRockMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.95,
    flatShading: true,
  });
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + 0.4;
    const dist = 68 + (i % 2) * 24;
    const island = new THREE.Mesh(
      new THREE.ConeGeometry(7 + (i % 3) * 3, 9 + (i % 3) * 4, 7),
      distantRockMat,
    );
    island.position.set(Math.cos(ang) * dist, 2.2, Math.sin(ang) * dist);
    island.rotation.y = i;
    env.add(island);
  }

  return env;
}

export function buildTree3D(textures: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const barkMat = new THREE.MeshStandardMaterial({
    color: 0x7c4a26,
    map: textures.barkMap,
    roughness: 0.94,
  });

  // Flared root-buttress trunk via LatheGeometry
  const trunk = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.88, 0),
        new THREE.Vector2(0.62, 0.55),
        new THREE.Vector2(0.5, 1.8),
        new THREE.Vector2(0.4, 3.4),
        new THREE.Vector2(0.24, 5.2),
        new THREE.Vector2(0.08, 6.8),
      ],
      12,
    ),
    barkMat,
  );
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  // Curved root spurs + mid-trunk limbs
  for (let r = 0; r < 4; r++) {
    const ang = (r / 4) * Math.PI * 2 + 0.3;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(ang) * 0.42, 0.7, Math.sin(ang) * 0.42),
      new THREE.Vector3(Math.cos(ang) * 0.78, 0.2, Math.sin(ang) * 0.78),
      new THREE.Vector3(Math.cos(ang) * 1.05, 0.0, Math.sin(ang) * 1.05),
    ]);
    const root = new THREE.Mesh(new THREE.TubeGeometry(curve, 6, 0.14, 6, false), barkMat);
    root.castShadow = true;
    g.add(root);
  }

  // Layered sculptural pine boughs with slight tint variation
  const tiers: [number, number, number, number][] = [
    [2.85, 2.3, 3.2, 0x166534],
    [2.45, 2.1, 4.4, 0x15803d],
    [1.95, 1.9, 5.5, 0x16a34a],
    [1.35, 1.7, 6.5, 0x22c55e],
    [0.72, 1.3, 7.45, 0x16a34a],
  ];
  tiers.forEach(([r, h, y, col], idx) => {
    const mat = new THREE.MeshStandardMaterial({
      color: col,
      roughness: 0.82 - idx * 0.02,
      flatShading: true,
    });
    const bough = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9), mat);
    bough.position.y = y;
    bough.rotation.y = idx * 0.45;
    bough.castShadow = true;
    bough.receiveShadow = true;
    g.add(bough);
  });

  return g;
}

export function buildMiningRock3D(textures: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    map: textures.stoneMap,
    roughness: 0.88,
    metalness: 0.08,
    flatShading: true,
  });
  const darkStoneMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    map: textures.stoneMap,
    roughness: 0.92,
    flatShading: true,
  });

  const mainBoulder = new THREE.Mesh(new THREE.IcosahedronGeometry(1.5, 1), stoneMat);
  mainBoulder.position.set(0, 1.0, 0);
  mainBoulder.scale.set(1.25, 0.92, 1.1);
  mainBoulder.castShadow = true;
  mainBoulder.receiveShadow = true;

  const sideA = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), darkStoneMat);
  sideA.position.set(1.15, 0.58, 0.52);
  sideA.rotation.set(0.3, 0.8, 0.2);
  sideA.castShadow = true;

  const sideB = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 0), darkStoneMat);
  sideB.position.set(-1.05, 0.5, -0.45);
  sideB.rotation.set(-0.2, 1.4, 0.4);
  sideB.castShadow = true;
  g.add(mainBoulder, sideA, sideB);

  // Faceted hexagonal crystal ore spires protruding from mineral veins
  const ores: [number, number, number, number, number, number][] = [
    [0.52, 1.45, 0.82, 0xd97706, 0.35, 0.2],
    [-0.72, 1.35, 0.72, 0x38bdf8, -0.4, 0.25],
    [0.12, 1.88, -0.46, 0xfacc15, 0.15, -0.3],
    [1.22, 0.98, 0.62, 0x38bdf8, 0.5, 0.4],
    [-0.25, 1.68, 0.38, 0xf59e0b, -0.25, -0.2],
  ];
  ores.forEach(([ox, oy, oz, col, rx, rz]) => {
    const crysMat = new THREE.MeshStandardMaterial({
      color: col,
      emissive: col,
      emissiveIntensity: 0.22,
      metalness: 0.65,
      roughness: 0.18,
      flatShading: true,
    });
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.2, 0.68, 6), crysMat);
    spire.position.set(ox, oy, oz);
    spire.rotation.set(rx, ox, rz);
    spire.castShadow = true;
    g.add(spire);
  });

  return g;
}

export function buildHempBush3D(textures: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const mound = new THREE.Mesh(
    new THREE.SphereGeometry(0.85, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
    new THREE.MeshStandardMaterial({ color: 0x3f2e1d, map: textures.barkMap, roughness: 0.95 }),
  );
  mound.scale.y = 0.25;
  mound.receiveShadow = true;
  g.add(mound);

  const stemMat = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.8 });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    roughness: 0.65,
    side: THREE.DoubleSide,
  });

  // Extruded serrated leaf blade shape
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.lineTo(-0.14, 0.26);
  leafShape.lineTo(-0.07, 0.26);
  leafShape.lineTo(-0.11, 0.52);
  leafShape.lineTo(0, 0.72);
  leafShape.lineTo(0.11, 0.52);
  leafShape.lineTo(0.07, 0.26);
  leafShape.lineTo(0.14, 0.26);
  leafShape.closePath();
  const leafGeo = new THREE.ShapeGeometry(leafShape);

  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const h = 1.25 + (i % 2) * 0.35;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(ang) * 0.14, 0.05, Math.sin(ang) * 0.14),
      new THREE.Vector3(Math.cos(ang) * 0.32, h * 0.55, Math.sin(ang) * 0.32),
      new THREE.Vector3(Math.cos(ang) * 0.44, h, Math.sin(ang) * 0.44),
    ]);
    const stem = new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.032, 6, false), stemMat);
    stem.castShadow = true;
    g.add(stem);

    for (let l = 0; l < 3; l++) {
      const frond = new THREE.Mesh(leafGeo, leafMat);
      frond.position.set(
        Math.cos(ang) * (0.28 + l * 0.08),
        0.52 + l * 0.3,
        Math.sin(ang) * (0.28 + l * 0.08),
      );
      frond.rotation.set(0.95, ang + l * 0.6, 0.25);
      frond.castShadow = true;
      g.add(frond);
    }
  }
  return g;
}

export function buildWorkbench3D(
  textures: ProceduralTextureSet,
  maxAnisotropy: number,
): THREE.Group {
  const g = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    map: textures.gunmetalMap,
    bumpMap: textures.gunmetalBump,
    bumpScale: 0.008,
    metalness: 0.72,
    roughness: 0.34,
  });
  const woodTopMat = new THREE.MeshStandardMaterial({
    color: 0xb45309,
    map: textures.woodGrainMap,
    roughness: 0.68,
    metalness: 0.05,
  });
  const anvilMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    map: textures.gunmetalMap,
    metalness: 0.85,
    roughness: 0.28,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    metalness: 0.85,
    roughness: 0.24,
  });

  // Beveled butcher-block benchtop
  const topGeo = makePrismProfile(
    [
      [-1.65, 0.96],
      [1.65, 0.96],
      [1.68, 1.16],
      [-1.68, 1.16],
    ],
    1.52,
    0.03,
  );
  const benchTop = new THREE.Mesh(topGeo, woodTopMat);
  benchTop.castShadow = true;
  benchTop.receiveShadow = true;
  g.add(benchTop);

  // Lower steel shelf + 4 flanged steel legs
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.08, 1.18), steelMat);
  shelf.position.set(0, 0.34, 0);
  shelf.receiveShadow = true;
  g.add(shelf);

  [
    [-1.42, -0.58],
    [1.42, -0.58],
    [-1.42, 0.58],
    [1.42, 0.58],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.98, 0.16), steelMat);
    leg.position.set(lx, 0.49, lz);
    leg.castShadow = true;
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.06, 8), steelMat);
    foot.position.set(lx, 0.03, lz);
    g.add(leg, foot);
  });

  // Horned Blacksmith Anvil (CAD side profile)
  const anvilGeo = makePrismProfile(
    [
      [-0.3, 0],
      [0.3, 0],
      [0.24, 0.12],
      [0.14, 0.24],
      [0.44, 0.32],
      [0.44, 0.38],
      [-0.28, 0.38],
      [-0.28, 0.28],
      [-0.14, 0.22],
      [-0.22, 0.12],
    ],
    0.26,
    0.015,
  );
  const anvil = new THREE.Mesh(anvilGeo, anvilMat);
  anvil.position.set(-0.92, 1.19, 0.05);
  anvil.castShadow = true;
  g.add(anvil);

  // Mechanical bench vise on front-right corner
  const viseBody = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.3), steelMat);
  viseBody.position.set(1.25, 1.24, 0.62);
  const viseScrew = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.3, 10), brassMat);
  viseScrew.rotation.z = Math.PI / 2;
  viseScrew.position.set(1.25, 1.24, 0.8);
  g.add(viseBody, viseScrew);

  // Blueprint Schematic Mat
  const bpMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    emissive: 0x1e40af,
    emissiveIntensity: 0.35,
    roughness: 0.4,
  });
  const blueprint = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.025, 0.72), bpMat);
  blueprint.position.set(0.18, 1.2, 0.08);
  g.add(blueprint);

  // Back tool pegboard + hanging wrench + curved gooseneck work lamp
  const pegboard = new THREE.Mesh(new THREE.BoxGeometry(3.1, 1.05, 0.08), steelMat);
  pegboard.position.set(0, 1.72, -0.72);
  pegboard.castShadow = true;
  g.add(pegboard);

  const lampCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.28, 1.18, -0.52),
    new THREE.Vector3(1.32, 2.05, -0.48),
    new THREE.Vector3(1.1, 2.25, -0.15),
  ]);
  const lampArm = new THREE.Mesh(new THREE.TubeGeometry(lampCurve, 12, 0.032, 8, false), brassMat);
  const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.22, 12), steelMat);
  lampShade.position.set(1.05, 2.15, -0.05);
  lampShade.rotation.x = 0.5;
  const lampBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xfef08a }),
  );
  lampBulb.position.set(1.05, 2.07, -0.02);

  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(2.9, 0.65, 0.12),
    new THREE.MeshBasicMaterial({
      map: makeSignTexture('WORKBENCH [C]', '#fb923c', '#fed7aa', maxAnisotropy),
    }),
  );
  sign.position.set(0, 2.68, -0.68);
  g.add(lampArm, lampShade, lampBulb, sign);

  return g;
}

export function buildShop3D(
  textures: ProceduralTextureSet,
  maxAnisotropy: number,
): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x92400e,
    map: textures.woodGrainMap,
    roughness: 0.78,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    map: textures.gunmetalMap,
    metalness: 0.6,
    roughness: 0.38,
  });
  const canvasRoofMat = new THREE.MeshStandardMaterial({
    color: 0xb45309,
    roughness: 0.72,
  });

  // Chamfered wooden deck + L-trimmed counter
  const counter = new THREE.Mesh(
    makePrismProfile(
      [
        [-2.2, 0],
        [2.2, 0],
        [2.32, 1.15],
        [-2.32, 1.15],
      ],
      1.35,
      0.03,
    ),
    woodMat,
  );
  counter.castShadow = true;
  counter.receiveShadow = true;
  g.add(counter);

  // Turned timber canopy posts
  [-1.95, 1.95].forEach((px) => {
    [-0.55, 0.55].forEach((pz) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.15, 8), woodMat);
      post.position.set(px, 1.57, pz);
      post.castShadow = true;
      g.add(post);
    });
  });

  // Gabled pavilion roof + overhang awning
  const roof = new THREE.Mesh(
    makePrismProfile(
      [
        [-2.55, 3.05],
        [0, 3.72],
        [2.55, 3.05],
        [2.55, 2.9],
        [-2.55, 2.9],
      ],
      2.5,
      0.03,
    ),
    canvasRoofMat,
  );
  roof.castShadow = true;
  g.add(roof);

  // Coopered Supply Barrel (LatheGeometry) + Metal Hoops
  const barrel = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.32, 0),
        new THREE.Vector2(0.42, 0.45),
        new THREE.Vector2(0.32, 0.9),
      ],
      14,
    ),
    woodMat,
  );
  barrel.position.set(-2.6, 0, 0.35);
  barrel.castShadow = true;
  const hoop1 = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.02, 6, 16), darkMetalMat);
  hoop1.rotation.x = Math.PI / 2;
  hoop1.position.set(-2.6, 0.25, 0.35);
  const hoop2 = hoop1.clone();
  hoop2.position.y = 0.65;
  g.add(barrel, hoop1, hoop2);

  // Sculpted Trader NPC (Tactical vest, articulated arms, sculpted head + trader cap & goggles)
  const vestMat = new THREE.MeshStandardMaterial({
    color: 0x1e40af,
    map: textures.carbonFiberMap,
    roughness: 0.65,
  });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfdba74, roughness: 0.6 });
  const npcTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.85, 10), vestMat);
  npcTorso.position.set(0, 1.38, -0.36);
  const npcHead = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), skinMat);
  npcHead.position.set(0, 2.02, -0.36);
  const capCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.255, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
    darkMetalMat,
  );
  capCrown.position.set(0, 2.04, -0.36);
  const capBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.04, 12, 1, false, -0.9, 1.8), darkMetalMat);
  capBrim.position.set(0, 2.08, -0.22);
  const goggles = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.09, 0.14),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
  );
  goggles.position.set(0, 2.04, -0.18);

  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.75, 0.15),
    new THREE.MeshBasicMaterial({
      map: makeSignTexture('TRADE SHOP [E]', '#facc15', '#facc15', maxAnisotropy),
    }),
  );
  signBoard.position.set(0, 3.85, 1.05);
  g.add(npcTorso, npcHead, capCrown, capBrim, goggles, signBoard);

  return g;
}

export function buildTargetDummy3D(
  textures: ProceduralTextureSet,
  maxAnisotropy: number,
): {
  group: THREE.Group;
  dummyPivot: THREE.Group;
  targetHitMeshes: THREE.Object3D[];
} {
  const group = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    map: textures.gunmetalMap,
    metalness: 0.75,
    roughness: 0.3,
  });

  // Heavy flanged tripod base
  const base = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.75, 0),
        new THREE.Vector2(0.68, 0.14),
        new THREE.Vector2(0.22, 0.22),
        new THREE.Vector2(0.12, 0.9),
      ],
      16,
    ),
    steelMat,
  );
  base.castShadow = true;
  group.add(base);

  const dummyPivot = new THREE.Group();
  dummyPivot.position.set(0, 0.85, 0);

  // Sculpted armored silhouette torso plate
  const torsoGeo = makePrismProfile(
    [
      [-0.36, 0.1],
      [0.36, 0.1],
      [0.46, 0.78],
      [0.24, 1.02],
      [-0.24, 1.02],
      [-0.46, 0.78],
    ],
    0.22,
    0.03,
  );
  const dummyTorso = new THREE.Mesh(
    torsoGeo,
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      map: textures.carbonFiberMap,
      metalness: 0.45,
      roughness: 0.45,
    }),
  );
  dummyTorso.castShadow = true;
  dummyTorso.userData = { targetZone: 'body' };

  const bullseye = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.25, 0.26, 20),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 }),
  );
  bullseye.rotation.x = Math.PI / 2;
  bullseye.position.set(0, 0.62, 0.02);
  bullseye.userData = { targetZone: 'body' };

  const innerRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.12, 0.275, 16),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.4 }),
  );
  innerRing.rotation.x = Math.PI / 2;
  innerRing.position.set(0, 0.62, 0.02);

  // Contoured helmet head target
  const dummyHead = new THREE.Mesh(
    new THREE.CylinderGeometry(0.21, 0.23, 0.42, 14),
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      map: textures.gunmetalMap,
      metalness: 0.6,
      roughness: 0.3,
    }),
  );
  dummyHead.position.y = 1.28;
  dummyHead.castShadow = true;
  dummyHead.userData = { targetZone: 'head' };

  const targetSign = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.48, 0.1),
    new THREE.MeshBasicMaterial({
      map: makeSignTexture('COMBAT TARGET', '#ef4444', '#fecaca', maxAnisotropy),
    }),
  );
  targetSign.position.set(0, 1.88, 0);

  dummyPivot.add(dummyTorso, bullseye, innerRing, dummyHead, targetSign);
  group.add(dummyPivot);

  return { group, dummyPivot, targetHitMeshes: [dummyTorso, bullseye, dummyHead] };
}

export function populateManorGroup3D(
  manorGroup: THREE.Group,
  lv: number,
  textures: ProceduralTextureSet,
  maxAnisotropy: number,
) {
  while (manorGroup.children.length > 0) {
    const child = manorGroup.children[0];
    manorGroup.remove(child);
    child.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (obj.userData.disposeMap && m.map) m.map.dispose();
          m.dispose();
        });
      }
    });
  }

  const tier = lv >= 15 ? 5 : lv >= 10 ? 4 : lv >= 6 ? 3 : lv >= 3 ? 2 : 1;
  const wallCol =
    tier >= 5 ? 0x0f172a : tier >= 4 ? 0x334155 : tier >= 3 ? 0x475569 : 0x854d0e;
  const accentCol =
    tier >= 5 ? 0x22d3ee : tier >= 4 ? 0xfacc15 : tier >= 3 ? 0x38bdf8 : 0xf59e0b;

  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    map: textures.stoneMap,
    roughness: 0.85,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    color: wallCol,
    map: tier >= 3 ? textures.gunmetalMap : textures.woodGrainMap,
    metalness: tier >= 4 ? 0.65 : tier >= 3 ? 0.35 : 0.08,
    roughness: tier >= 4 ? 0.32 : 0.72,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: accentCol,
    metalness: 0.72,
    roughness: 0.25,
    emissive: tier >= 5 ? accentCol : 0x000000,
    emissiveIntensity: tier >= 5 ? 0.38 : 0,
  });

  // Chamfered stone plinth + front steps
  const fw = tier >= 3 ? 4.5 : 3.5;
  const fd = tier >= 3 ? 3.9 : 3.1;
  const foundation = new THREE.Mesh(
    makePrismProfile(
      [
        [-fw / 2, 0],
        [fw / 2, 0],
        [fw / 2 - 0.12, 0.36],
        [-fw / 2 + 0.12, 0.36],
      ],
      fd,
      0.03,
    ),
    baseMat,
  );
  foundation.receiveShadow = true;
  manorGroup.add(foundation);

  const steps = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.18, 0.65), baseMat);
  steps.position.set(0, 0.09, fd / 2 + 0.25);
  manorGroup.add(steps);

  if (tier === 1) {
    // Tier 1: Outpost Cabin with angled timber rafters & pitched roof
    [
      [-1.35, -1.15],
      [1.35, -1.15],
      [-1.35, 1.15],
      [1.35, 1.15],
    ].forEach(([px, pz]) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.35, 8), wallMat);
      post.position.set(px, 1.52, pz);
      post.castShadow = true;
      manorGroup.add(post);
    });
    const roof = new THREE.Mesh(
      makePrismProfile(
        [
          [-1.95, 2.55],
          [0, 3.25],
          [1.95, 2.55],
          [1.95, 2.42],
          [-1.95, 2.42],
        ],
        3.2,
        0.03,
      ),
      wallMat,
    );
    roof.castShadow = true;
    manorGroup.add(roof);
  } else {
    const h1 = 2.45;
    const w1 = tier >= 3 ? 3.8 : 3.0;
    const d1 = tier >= 3 ? 3.2 : 2.6;
    const body = new THREE.Mesh(new THREE.BoxGeometry(w1, h1, d1), wallMat);
    body.position.set(0, 0.36 + h1 / 2, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    manorGroup.add(body);

    // Corner pilasters
    [-w1 / 2, w1 / 2].forEach((cx) => {
      [-d1 / 2, d1 / 2].forEach((cz) => {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.24, h1 + 0.08, 0.24), trimMat);
        pil.position.set(cx, 0.36 + h1 / 2, cz);
        manorGroup.add(pil);
      });
    });

    const door = new THREE.Mesh(
      new THREE.BoxGeometry(0.86, 1.72, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x451a03, map: textures.woodGrainMap, roughness: 0.72 }),
    );
    door.position.set(0, 1.22, d1 / 2 + 0.03);
    const winMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const win1 = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.68, 0.12), winMat);
    win1.position.set(-1.02, 1.62, d1 / 2 + 0.03);
    const win2 = win1.clone();
    win2.position.x = 1.02;
    manorGroup.add(door, win1, win2);

    if (tier >= 4) {
      const h2 = 2.05;
      const upper = new THREE.Mesh(new THREE.BoxGeometry(w1 * 0.74, h2, d1 * 0.74), wallMat);
      upper.position.set(0, 0.36 + h1 + h2 / 2, -0.15);
      upper.castShadow = true;
      manorGroup.add(upper);

      const balcony = new THREE.Mesh(new THREE.BoxGeometry(w1 * 0.92, 0.14, 0.85), trimMat);
      balcony.position.set(0, 0.36 + h1 + 0.07, d1 * 0.44);
      manorGroup.add(balcony);
    }

    const roofY = tier >= 4 ? 0.36 + h1 + 2.05 : 0.36 + h1;
    const roofW = tier >= 4 ? w1 * 0.85 : w1 * 1.15;
    const roof = new THREE.Mesh(
      makePrismProfile(
        [
          [-roofW / 2, 0],
          [0, tier >= 4 ? 1.35 : 1.1],
          [roofW / 2, 0],
        ],
        tier >= 4 ? d1 * 0.84 : d1 * 1.12,
        0.03,
      ),
      trimMat,
    );
    roof.position.set(0, roofY, tier >= 4 ? -0.15 : 0);
    roof.castShadow = true;
    manorGroup.add(roof);
  }

  if (tier >= 3) {
    const towerH = tier >= 5 ? 4.8 : 3.6;
    const tower = new THREE.Mesh(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.62, 0),
          new THREE.Vector2(0.46, towerH),
          new THREE.Vector2(0.56, towerH + 0.25),
        ],
        10,
      ),
      wallMat,
    );
    tower.position.set(2.38, 0, -0.82);
    tower.castShadow = true;
    const beacon = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.28, 0),
      new THREE.MeshBasicMaterial({ color: accentCol }),
    );
    beacon.position.set(2.38, towerH + 0.6, -0.82);
    manorGroup.add(tower, beacon);
  }

  const manorSignY = tier >= 4 ? 6.1 : tier >= 2 ? 4.35 : 3.55;
  const manorSign = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.72, 0.14),
    new THREE.MeshBasicMaterial({
      map: makeSignTexture(`MANOR Lv.${lv} [M]`, '#38bdf8', '#e0f2fe', maxAnisotropy),
    }),
  );
  manorSign.userData = { disposeMap: true };
  manorSign.position.set(0, manorSignY, 1.35);
  manorGroup.add(manorSign);
}

export function buildHelipad3D(
  textures: ProceduralTextureSet,
  maxAnisotropy: number,
): { group: THREE.Group; opBeacon: THREE.Mesh; radarDish: THREE.Mesh } {
  const group = new THREE.Group();
  const padMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    map: textures.stoneMap,
    roughness: 0.82,
    metalness: 0.24,
  });
  const hazardMat = new THREE.MeshStandardMaterial({
    map: textures.crateHazardMap,
    roughness: 0.6,
    metalness: 0.25,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    map: textures.gunmetalMap,
    metalness: 0.72,
    roughness: 0.3,
  });

  const padBase = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(2.45, 0),
        new THREE.Vector2(2.3, 0.18),
        new THREE.Vector2(0, 0.18),
      ],
      8,
    ),
    padMat,
  );
  padBase.receiveShadow = true;
  group.add(padBase);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.08, 8, 8), hazardMat);
  rim.rotation.x = Math.PI / 2;
  rim.rotation.z = Math.PI / 8;
  rim.position.y = 0.19;
  group.add(rim);

  const hMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
  const hLeft = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 1.5), hMat);
  hLeft.position.set(-0.45, 0.19, 0);
  const hRight = hLeft.clone();
  hRight.position.x = 0.45;
  const hCross = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.04, 0.18), hMat);
  hCross.position.set(0, 0.19, 0);
  group.add(hLeft, hRight, hCross);

  // Lattice Radio Mast + Parabolic Radar Dish
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.16, 3.4, 8), steelMat);
  mast.position.set(1.42, 1.7, -0.95);
  mast.castShadow = true;

  const dish = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.01, 0),
        new THREE.Vector2(0.24, 0.06),
        new THREE.Vector2(0.45, 0.2),
      ],
      16,
    ),
    steelMat,
  );
  dish.position.set(1.42, 2.75, -0.95);
  dish.rotation.x = Math.PI / 3;

  const opBeacon = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24, 0),
    new THREE.MeshBasicMaterial({ color: 0xf43f5e }),
  );
  opBeacon.position.set(1.42, 3.55, -0.95);

  const opSign = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.68, 0.12),
    new THREE.MeshBasicMaterial({
      map: makeSignTexture('AREA OP [O]', '#f43f5e', '#fecdd3', maxAnisotropy),
    }),
  );
  opSign.position.set(0, 2.85, -1.35);
  group.add(mast, dish, opBeacon, opSign);

  return { group, opBeacon, radarDish: dish };
}

export function buildGeneratorCore3D(
  textures: ProceduralTextureSet,
  maxAnisotropy: number,
): {
  group: THREE.Group;
  coreCrystal: THREE.Mesh;
  coreCrystalMat: THREE.MeshStandardMaterial;
  coreRing: THREE.Mesh;
  coreRingMat: THREE.MeshBasicMaterial;
} {
  const group = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    map: textures.stoneMap,
    roughness: 0.78,
    metalness: 0.35,
  });
  const pylonMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    map: textures.gunmetalMap,
    metalness: 0.75,
    roughness: 0.28,
  });

  const coreBase = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(1.92, 0),
        new THREE.Vector2(1.72, 0.24),
        new THREE.Vector2(0.85, 0.38),
        new THREE.Vector2(0, 0.38),
      ],
      8,
    ),
    baseMat,
  );
  coreBase.receiveShadow = true;
  group.add(coreBase);

  // 4 angled containment pylons + curved copper/cyan power conduits
  const conduitMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    metalness: 0.6,
    roughness: 0.3,
  });
  [
    [-1.08, -1.08],
    [1.08, -1.08],
    [-1.08, 1.08],
    [1.08, 1.08],
  ].forEach(([px, pz]) => {
    const pylon = new THREE.Mesh(
      makePrismProfile(
        [
          [-0.14, 0],
          [0.14, 0],
          [0.08, 1.65],
          [-0.12, 1.65],
        ],
        0.24,
        0.02,
      ),
      pylonMat,
    );
    pylon.position.set(px, 0.2, pz);
    pylon.rotation.y = Math.atan2(-px, -pz);
    pylon.castShadow = true;
    group.add(pylon);

    const conduitCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(px * 0.9, 1.68, pz * 0.9),
      new THREE.Vector3(px * 0.55, 1.88, pz * 0.55),
      new THREE.Vector3(px * 0.24, 1.55, pz * 0.24),
    ]);
    const conduit = new THREE.Mesh(
      new THREE.TubeGeometry(conduitCurve, 10, 0.045, 8, false),
      conduitMat,
    );
    group.add(conduit);
  });

  const coreCrystalMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 0.6,
    roughness: 0.18,
    metalness: 0.48,
  });
  const coreCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 0), coreCrystalMat);
  coreCrystal.position.set(0, 1.55, 0);
  group.add(coreCrystal);

  const coreRingMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
  const coreRing = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.055, 8, 36), coreRingMat);
  coreRing.rotation.x = Math.PI / 2;
  coreRing.position.y = 0.08;
  coreRing.visible = false;
  group.add(coreRing);

  const coreSign = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.64, 0.12),
    new THREE.MeshBasicMaterial({
      map: makeSignTexture('HORDE CORE [G]', '#f97316', '#fed7aa', maxAnisotropy),
    }),
  );
  coreSign.position.set(0, 2.65, 0);
  group.add(coreSign);

  return { group, coreCrystal, coreCrystalMat, coreRing, coreRingMat };
}

export function buildDrone3D(textures: ProceduralTextureSet): {
  droneGroup: THREE.Group;
  droneCoreMat: THREE.MeshBasicMaterial;
  droneRotors: THREE.Mesh[];
} {
  const droneGroup = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    map: textures.carbonFiberMap,
    metalness: 0.65,
    roughness: 0.28,
  });
  const alloyMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    map: textures.gunmetalMap,
    metalness: 0.82,
    roughness: 0.26,
  });

  // Sculpted hex fuselage + under-slung micro turret
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.13, 6), hullMat);
  const canopy = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
    alloyMat,
  );
  canopy.position.y = 0.05;
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.22, 8), alloyMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, -0.09, 0.14);

  const droneCoreMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const droneCore = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), droneCoreMat);
  droneCore.position.set(0, 0, 0.21);
  droneGroup.add(hull, canopy, barrel, droneCore);

  const droneRotors: THREE.Mesh[] = [];
  const rotorOffsets: [number, number][] = [
    [-0.28, -0.28],
    [0.28, -0.28],
    [-0.28, 0.28],
    [0.28, 0.28],
  ];
  rotorOffsets.forEach(([rx, rz]) => {
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(rx * 0.35, 0, rz * 0.35),
      new THREE.Vector3(rx * 0.72, 0.04, rz * 0.72),
      new THREE.Vector3(rx, 0.03, rz),
    ]);
    const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 6, 0.02, 6, false), alloyMat);
    const shroud = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.014, 6, 16), alloyMat);
    shroud.rotation.x = Math.PI / 2;
    shroud.position.set(rx, 0.05, rz);

    const rotor = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.012, 0.032),
      new THREE.MeshBasicMaterial({ color: 0x94a3b8 }),
    );
    rotor.position.set(rx, 0.06, rz);
    droneGroup.add(arm, shroud, rotor);
    droneRotors.push(rotor);
  });

  droneGroup.visible = false;
  return { droneGroup, droneCoreMat, droneRotors };
}

export function buildLootCrate3D(
  kind: ZombieKind,
  textures: ProceduralTextureSet,
): THREE.Group {
  const group = new THREE.Group();
  const isBoss = kind === 'boss';
  const body = new THREE.Mesh(
    makePrismProfile(
      [
        [-0.31, -0.24],
        [0.31, -0.24],
        [0.34, 0.22],
        [-0.34, 0.22],
      ],
      0.56,
      0.03,
    ),
    new THREE.MeshStandardMaterial({
      color: isBoss ? 0xd97706 : 0x0284c7,
      map: textures.carbonFiberMap,
      metalness: 0.55,
      roughness: 0.32,
      emissive: isBoss ? 0x92400e : 0x0369a1,
      emissiveIntensity: 0.35,
    }),
  );
  const hazardTrim = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.1, 0.62),
    new THREE.MeshStandardMaterial({
      map: textures.crateHazardMap,
      emissive: isBoss ? 0xf59e0b : 0x38bdf8,
      emissiveIntensity: 0.25,
    }),
  );
  hazardTrim.position.y = 0.12;
  const latch = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.12, 0.64),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 }),
  );
  latch.position.y = 0.16;
  group.add(body, hazardTrim, latch);
  return group;
}

export function buildZombie3D(
  id: number,
  kind: ZombieKind,
  scale: number,
  bodyHex: number,
  eyeHex: number,
  textures: ProceduralTextureSet,
): {
  group: THREE.Group;
  torso: THREE.Mesh;
  head: THREE.Mesh;
  armL: THREE.Mesh;
  armR: THREE.Mesh;
  legL: THREE.Mesh;
  legR: THREE.Mesh;
  hpBar: THREE.Group;
  hpFill: THREE.Mesh;
  baseHeadHex: number;
} {
  const s = scale;
  const g = new THREE.Group();
  const baseHeadHex = kind === 'boss' ? 0x7f1d1d : bodyHex;

  const bodyMat = new THREE.MeshStandardMaterial({
    color: bodyHex,
    map: textures.stoneMap,
    roughness: 0.72,
    metalness: kind === 'armored' ? 0.55 : 0.12,
  });
  const headMat = new THREE.MeshStandardMaterial({
    color: baseHeadHex,
    roughness: 0.62,
  });
  const legMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    map: textures.carbonFiberMap,
    roughness: 0.82,
  });
  const eyeMat = new THREE.MeshBasicMaterial({ color: eyeHex });

  // Tapered legs
  const legL = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12 * s, 0.09 * s, 0.78 * s, 8),
    legMat,
  );
  legL.position.set(-0.16 * s, 0.39 * s, 0);
  legL.castShadow = true;
  const legR = legL.clone();
  legR.position.x = 0.16 * s;

  // Sculpted beveled V-tapered zombie torso (torso hit mesh)
  const torsoGeo = makePrismProfile(
    [
      [-0.25 * s, -0.42 * s],
      [0.25 * s, -0.42 * s],
      [0.36 * s, 0.42 * s],
      [-0.36 * s, 0.42 * s],
    ],
    0.34 * s,
    0.04 * s,
  );
  const torso = new THREE.Mesh(torsoGeo, bodyMat);
  torso.position.y = 1.2 * s;
  torso.castShadow = true;
  torso.userData = { zombieId: id, targetZone: 'body' };

  // Sculpted cranium head (head hit mesh) + brow + jaw
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24 * s, 12, 10), headMat);
  head.scale.set(0.95, 1.08, 1.05);
  head.position.y = 1.9 * s;
  head.castShadow = true;
  head.userData = { zombieId: id, targetZone: 'head' };

  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.042 * s, 6, 6), eyeMat);
  eyeL.position.set(-0.085 * s, 1.92 * s, 0.21 * s);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.085 * s;

  // Tapered outstretched arms
  const armL = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095 * s, 0.065 * s, 0.76 * s, 8),
    bodyMat,
  );
  armL.position.set(-0.46 * s, 1.28 * s, 0.24 * s);
  armL.rotation.x = -1.15;
  const armR = armL.clone();
  armR.position.x = 0.46 * s;

  g.add(legL, legR, torso, head, eyeL, eyeR, armL, armR);

  if (kind === 'armored' || kind === 'boss') {
    const armorMat = new THREE.MeshStandardMaterial({
      color: kind === 'boss' ? 0xfacc15 : 0x64748b,
      map: textures.gunmetalMap,
      metalness: 0.78,
      roughness: 0.28,
    });
    const chestPlate = new THREE.Mesh(
      makePrismProfile(
        [
          [-0.36 * s, -0.15 * s],
          [0.36 * s, -0.15 * s],
          [0.42 * s, 0.18 * s],
          [-0.42 * s, 0.18 * s],
        ],
        0.42 * s,
        0.03 * s,
      ),
      armorMat,
    );
    chestPlate.position.y = 1.42 * s;
    g.add(chestPlate);
  }

  if (kind === 'sprinter' || kind === 'boss') {
    const spikeMat = new THREE.MeshStandardMaterial({
      color: kind === 'boss' ? 0xf43f5e : 0xa855f7,
      emissive: kind === 'boss' ? 0xe11d48 : 0x7e22ce,
      emissiveIntensity: 0.3,
      roughness: 0.4,
    });
    [-0.18 * s, 0.18 * s].forEach((sx) => {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.08 * s, 0.34 * s, 6), spikeMat);
      spike.position.set(sx, 1.66 * s, -0.14 * s);
      spike.rotation.x = -0.5;
      g.add(spike);
    });
  }

  if (kind === 'boss') {
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24 * s, 0),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e }),
    );
    core.position.set(0, 1.24 * s, 0.24 * s);
    g.add(core);
  }

  const barW = 1.15 * Math.min(1.6, s);
  const hpBar = new THREE.Group();
  hpBar.position.set(0, 2.42 * s, 0);
  const hpBg = new THREE.Mesh(
    new THREE.PlaneGeometry(barW, 0.13),
    new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide }),
  );
  const hpFill = new THREE.Mesh(
    new THREE.PlaneGeometry(barW - 0.04, 0.09),
    new THREE.MeshBasicMaterial({
      color: kind === 'boss' ? 0xf43f5e : 0xef4444,
      side: THREE.DoubleSide,
    }),
  );
  hpFill.position.z = 0.01;
  hpBar.add(hpBg, hpFill);
  g.add(hpBar);

  return {
    group: g,
    torso,
    head,
    armL,
    armR,
    legL,
    legR,
    hpBar,
    hpFill,
    baseHeadHex,
  };
}

export function buildPond3D(textures: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  
  // Water surface
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(4.5, 32),
    new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      bumpMap: textures.oceanBump,
      bumpScale: 0.12,
      roughness: 0.15,
      metalness: 0.3,
    }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.05;
  g.add(water);

  // Bank stones
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    map: textures.stoneMap,
    roughness: 0.88,
    flatShading: true,
  });
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2;
    const rad = 4.6 + (i % 2) * 0.3;
    const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.5 + (i % 2) * 0.2, 0), stoneMat);
    stone.position.set(Math.cos(ang) * rad, 0.08, Math.sin(ang) * rad);
    stone.scale.set(1.2, 0.6, 1.1);
    stone.rotation.y = ang;
    stone.castShadow = true;
    g.add(stone);
  }

  // Lily pads & reeds
  const lilyMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.6 });
  for (let l = 0; l < 4; l++) {
    const pad = new THREE.Mesh(new THREE.CircleGeometry(0.35, 8), lilyMat);
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(Math.sin(l * 1.5) * 2.2, 0.07, Math.cos(l * 1.5) * 2.2);
    g.add(pad);
  }

  return g;
}

export function buildCabin3D(textures: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x7c2d12,
    map: textures.woodGrainMap,
    roughness: 0.84,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    map: textures.stoneMap,
    roughness: 0.72,
    metalness: 0.2,
  });
  const glassMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    map: textures.stoneMap,
    roughness: 0.88,
    flatShading: true,
  });

  // Main cabin body
  const base = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.4, 4.2), woodMat);
  base.position.y = 1.2;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  // Pitched roof
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.8, 4), roofMat);
  roof.position.y = 3.1;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  g.add(roof);

  // Chimney
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.6, 2.2, 0.6), stoneMat);
  chimney.position.set(1.1, 3.2, -1.0);
  chimney.castShadow = true;
  g.add(chimney);

  // Windows & door
  const windowL = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.7, 0.1), glassMat);
  windowL.position.set(-1.81, 1.3, 0);
  const windowR = windowL.clone();
  windowR.position.x = 1.81;

  const door = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.8, 0.1), woodMat);
  door.position.set(0, 0.9, 2.11);
  g.add(windowL, windowR, door);

  return g;
}

export function buildForestCluster3D(textures: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  // 3 trees + 2 boulders + bushes
  const barkMat = new THREE.MeshStandardMaterial({ color: 0x7c4a26, map: textures.barkMap, roughness: 0.92 });
  const foliageMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.8, flatShading: true });

  const offsets: [number, number, number, number][] = [
    [0, 0, 2.2, 0],
    [-2.4, 1.8, 1.8, 0.5],
    [2.1, -1.9, 2.0, 1.2],
  ];
  offsets.forEach(([x, z, scale, rot]) => {
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3 * scale, 0.45 * scale, 3.2 * scale, 8), barkMat);
    trunk.position.y = 1.6 * scale;
    trunk.castShadow = true;
    const top = new THREE.Mesh(new THREE.ConeGeometry(1.6 * scale, 3.5 * scale, 7), foliageMat);
    top.position.y = 3.8 * scale;
    top.castShadow = true;
    tree.add(trunk, top);
    tree.position.set(x, 0, z);
    tree.rotation.y = rot;
    g.add(tree);
  });

  return g;
}

export function buildMeadowGrass3D(): THREE.Group {
  const g = new THREE.Group();
  const grassMat = new THREE.MeshBasicMaterial({ color: 0x4ade80, side: THREE.DoubleSide });
  for (let i = 0; i < 8; i++) {
    const blade = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.45), grassMat);
    blade.position.set((Math.random() - 0.5) * 1.5, 0.22, (Math.random() - 0.5) * 1.5);
    blade.rotation.y = i * 0.8;
    blade.rotation.z = (Math.random() - 0.5) * 0.3;
    g.add(blade);
  }
  return g;
}

