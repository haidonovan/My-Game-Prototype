import * as THREE from 'three';
import {
  BROKEN_BRIDGE_HALF_LEN,
  BROKEN_BRIDGE_HALF_W,
  BROKEN_BRIDGE_X,
  BROKEN_BRIDGE_Z,
  EXPLORATION_CHESTS,
  ExplorationChestDef,
  FALL_FOREST_WORLD_SIZE,
  LANDMARKS,
  NORTH_BRIDGE_HALF_LEN,
  NORTH_BRIDGE_HALF_W,
  NORTH_BRIDGE_X,
  NORTH_BRIDGE_Z,
  RIVER_WATER_Y,
  ROAD_PATHS,
  createSeededRandom,
  distanceToNearestRoad,
  getTerrainHeight,
  isClearForVegetation,
  isInRiver,
  riverCenterZ,
  riverHalfWidth,
} from './fallForestLayout';
import { ProceduralTextureSet, makeSignTexture } from './proceduralTextures';

export interface ExplorationChestEntity {
  def: ExplorationChestDef;
  group: THREE.Group;
  lid: THREE.Mesh;
  beacon: THREE.Mesh;
  marker: THREE.Mesh;
  opened: boolean;
}

export interface FallForestEnvResult {
  group: THREE.Group;
  chests: ExplorationChestEntity[];
  watchtowerBeacon: THREE.Mesh;
  fireMeshes: THREE.Mesh[];
  leafPoints: THREE.Points;
  leafBasePos: Float32Array;
  leafPhase: Float32Array;
}

function buildTerrainMesh(textures: ProceduralTextureSet): THREE.Mesh {
  const segs = 112;
  const geo = new THREE.PlaneGeometry(FALL_FOREST_WORLD_SIZE, FALL_FOREST_WORLD_SIZE, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();

  const cClearing = new THREE.Color(0x5d7a36);
  const cMoss = new THREE.Color(0x4b6431);
  const cAutumnFloor = new THREE.Color(0x7c6a38);
  const cLeafPatch = new THREE.Color(0x9a5f2b);
  const cDirt = new THREE.Color(0x6d543a);
  const cBank = new THREE.Color(0x726958);
  const cRiverbed = new THREE.Color(0x403c32);
  const cCliff = new THREE.Color(0x565d63);
  const cCliffMoss = new THREE.Color(0x4a5543);
  const cTmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = getTerrainHeight(x, z);
    pos.setY(i, y);

    const r = Math.hypot(x, z);
    const leafWave =
      0.5 +
      0.5 * Math.sin(x * 0.14 + Math.cos(z * 0.11) * 1.4) * Math.cos(z * 0.12 - 0.6);

    // Base moss + autumn floor blend
    c.copy(cMoss).lerp(cAutumnFloor, THREE.MathUtils.clamp(leafWave * 0.75, 0, 1));
    if (leafWave > 0.72) {
      c.lerp(cLeafPatch, (leafWave - 0.72) * 1.9);
    }

    // Keep camp clearing slightly brighter trimmed meadow
    if (r < 17) {
      const t = 1 - THREE.MathUtils.smoothstep(r, 11.5, 17);
      c.lerp(cClearing, t * 0.72);
    }

    // Blend damp earth along dirt trails
    const roadDist = distanceToNearestRoad(x, z);
    if (roadDist < 2.9 && y > RIVER_WATER_Y + 0.08) {
      const rt = 1 - THREE.MathUtils.smoothstep(roadDist, 0.9, 2.9);
      c.lerp(cDirt, rt * 0.72);
    }

    // Riverbanks & submerged bed
    if (y < RIVER_WATER_Y + 0.42) {
      const bt = 1 - THREE.MathUtils.smoothstep(y, RIVER_WATER_Y - 0.25, RIVER_WATER_Y + 0.42);
      cTmp.copy(y < RIVER_WATER_Y - 0.12 ? cRiverbed : cBank);
      c.lerp(cTmp, Math.min(1, bt * 0.95));
    }

    // Outer rocky mountain walls
    if (r > 49) {
      const ct = THREE.MathUtils.smoothstep(r, 49, 60);
      cTmp.copy(cCliff).lerp(cCliffMoss, leafWave * 0.45);
      c.lerp(cTmp, ct * 0.92);
    }

    // Subtle ridge rock near Hidden Cave cliffside
    const caveDist = Math.hypot(x + 30.5, z + 42.5);
    if (caveDist < 12) {
      const kt = 1 - THREE.MathUtils.smoothstep(caveDist, 4.5, 12);
      c.lerp(cCliff, kt * 0.72);
    }

    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    map: textures.autumnGrassMap,
    vertexColors: true,
    roughness: 0.95,
    metalness: 0.02,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'fallForestTerrain';
  mesh.receiveShadow = true;
  return mesh;
}

function buildRiverRibbon(textures: ProceduralTextureSet): THREE.Mesh {
  const xMin = -FALL_FOREST_WORLD_SIZE * 0.49;
  const xMax = FALL_FOREST_WORLD_SIZE * 0.49;
  const segsX = 88;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segsX; i++) {
    const t = i / segsX;
    const x = xMin + (xMax - xMin) * t;
    const cz = riverCenterZ(x);
    const hw = riverHalfWidth(x) + 2.9;

    positions.push(x, RIVER_WATER_Y, cz - hw);
    uvs.push(t * 14, 0);

    positions.push(x, RIVER_WATER_Y, cz + hw);
    uvs.push(t * 14, 1);

    if (i < segsX) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    color: 0x1d6473,
    roughness: 0.16,
    metalness: 0.24,
    bumpMap: textures.oceanBump,
    bumpScale: 0.09,
    transparent: true,
    opacity: 0.87,
  });
  const river = new THREE.Mesh(geo, mat);
  river.name = 'fallForestRiver';
  river.receiveShadow = true;
  return river;
}

function buildDirtRoads(textures: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const roadMat = new THREE.MeshStandardMaterial({
    map: textures.dirtRoadMap,
    color: 0xc2ab8e,
    roughness: 0.96,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  ROAD_PATHS.forEach((pts, pIdx) => {
    const vectors = pts.map(([x, z]) => new THREE.Vector3(x, 0, z));
    const curve = new THREE.CatmullRomCurve3(vectors);
    const totalLen = curve.getLength();
    const samples = Math.max(18, Math.ceil(totalLen * 1.4));
    const halfW = pIdx === 0 || pIdx === 4 ? 1.48 : 1.18;

    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    const up = new THREE.Vector3(0, 1, 0);

    for (let i = 0; i <= samples; i++) {
      const u = i / samples;
      const pt = curve.getPointAt(u);
      const tan = curve.getTangentAt(u).setY(0).normalize();
      const side = new THREE.Vector3().crossVectors(up, tan).normalize();

      const lx = pt.x - side.x * halfW;
      const lz = pt.z - side.z * halfW;
      const rx = pt.x + side.x * halfW;
      const rz = pt.z + side.z * halfW;

      // Skip placing dirt strip directly over open river water (bridges handle crossings)
      const inNorthBridge =
        Math.abs(pt.x - NORTH_BRIDGE_X) < NORTH_BRIDGE_HALF_W + 0.5 &&
        Math.abs(pt.z - NORTH_BRIDGE_Z) < NORTH_BRIDGE_HALF_LEN - 0.5;
      const inBrokenBridge =
        Math.abs(pt.x - BROKEN_BRIDGE_X) < BROKEN_BRIDGE_HALF_W + 0.5 &&
        Math.abs(pt.z - BROKEN_BRIDGE_Z) < BROKEN_BRIDGE_HALF_LEN - 0.5;

      const overWater = inNorthBridge || inBrokenBridge;
      const ly = overWater ? RIVER_WATER_Y - 0.55 : getTerrainHeight(lx, lz) + 0.045;
      const ry = overWater ? RIVER_WATER_Y - 0.55 : getTerrainHeight(rx, rz) + 0.045;

      positions.push(lx, ly, lz, rx, ry, rz);
      uvs.push(0, u * (totalLen / 4.5), 1, u * (totalLen / 4.5));

      if (i < samples) {
        const a = i * 2;
        indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const mesh = new THREE.Mesh(geo, roadMat);
    mesh.receiveShadow = true;
    g.add(mesh);
  });

  // Stepping stone cobbles connecting existing Outpost Core to nearby stations
  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.stoneMap,
    color: 0x9aa3ab,
    roughness: 0.88,
    metalness: 0.04,
  });
  const cobbleGeo = new THREE.CylinderGeometry(0.42, 0.48, 0.07, 7);
  const spokeTargets: [number, number][] = [
    [0.5, -7.2],
    [8.2, -3.8],
    [-7.6, 6.2],
    [7.6, 6.4],
    [0, 9.0],
  ];
  const cobbleMatrices: THREE.Matrix4[] = [];
  const dummy = new THREE.Object3D();
  const rand = createSeededRandom(4409);

  spokeTargets.forEach(([tx, tz]) => {
    const dist = Math.hypot(tx, tz);
    const steps = Math.floor(dist / 1.15);
    for (let s = 2; s < steps; s++) {
      const t = s / steps;
      const sx = tx * t + (rand() - 0.5) * 0.25;
      const sz = tz * t + (rand() - 0.5) * 0.25;
      dummy.position.set(sx, 0.22, sz);
      dummy.rotation.set(0, rand() * Math.PI, 0);
      const sc = 0.78 + rand() * 0.42;
      dummy.scale.set(sc, 1, sc * (0.75 + rand() * 0.35));
      dummy.updateMatrix();
      cobbleMatrices.push(dummy.matrix.clone());
    }
  });
  const cobbles = new THREE.InstancedMesh(cobbleGeo, stoneMat, cobbleMatrices.length);
  cobbleMatrices.forEach((m, i) => cobbles.setMatrixAt(i, m));
  cobbles.computeBoundingSphere();
  cobbles.receiveShadow = true;
  g.add(cobbles);

  return g;
}

function buildLantern(
  glowHex: number,
  ironMat: THREE.Material,
  x: number,
  y: number,
  z: number,
): THREE.Group {
  const lg = new THREE.Group();
  lg.position.set(x, y, z);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.1, 6), ironMat);
  cap.position.y = 0.2;
  lg.add(cap);
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.08, 0.2, 6),
    new THREE.MeshStandardMaterial({
      color: glowHex,
      emissive: glowHex,
      emissiveIntensity: 1.5,
      roughness: 0.25,
    }),
  );
  glass.position.y = 0.06;
  lg.add(glass);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.06, 6), ironMat);
  base.position.y = -0.06;
  lg.add(base);
  return lg;
}

function buildNorthTimberBridge(textures: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  g.position.set(NORTH_BRIDGE_X, 0, NORTH_BRIDGE_Z);

  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.woodGrainMap,
    color: 0xa47a52,
    roughness: 0.88,
    metalness: 0.04,
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({
    map: textures.barkMap,
    color: 0x61442c,
    roughness: 0.94,
    metalness: 0.02,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x2c3338,
    roughness: 0.45,
    metalness: 0.78,
  });

  const deckW = NORTH_BRIDGE_HALF_W * 2;
  const halfLen = NORTH_BRIDGE_HALF_LEN;
  const archAt = (dz: number) => {
    const t = Math.abs(dz) / halfLen;
    return 0.22 + (1 - t * t) * 0.85;
  };

  // Arched plank slats matching getWalkableHeight
  const plankCount = 26;
  const plankGeo = new THREE.BoxGeometry(deckW, 0.14, 0.42);
  for (let i = 0; i < plankCount; i++) {
    const u = i / (plankCount - 1);
    const dz = -halfLen + u * halfLen * 2;
    const py = archAt(dz);
    const dyNext = archAt(dz + 0.15) - py;
    const slope = Math.atan2(dyNext, 0.15);
    const plank = new THREE.Mesh(plankGeo, woodMat);
    plank.position.set(0, py - 0.07, dz);
    plank.rotation.x = -slope;
    plank.castShadow = true;
    plank.receiveShadow = true;
    g.add(plank);
  }

  // Twin side stringers & cross-braced trestle piers
  const pierZs = [-4.6, -1.6, 1.6, 4.6];
  pierZs.forEach((pz) => {
    const py = archAt(pz);
    const postH = py + 1.5;
    [-NORTH_BRIDGE_HALF_W + 0.22, NORTH_BRIDGE_HALF_W - 0.22].forEach((px) => {
      const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, postH, 8), darkWoodMat);
      pier.position.set(px, py - postH * 0.5, pz);
      pier.castShadow = true;
      pier.receiveShadow = true;
      g.add(pier);

      // Guardrail upright
      const railPost = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.02, 0.15), darkWoodMat);
      railPost.position.set(px, py + 0.48, pz);
      railPost.castShadow = true;
      g.add(railPost);
    });
    // Cross tie
    const tie = new THREE.Mesh(new THREE.BoxGeometry(deckW + 0.18, 0.18, 0.18), darkWoodMat);
    tie.position.set(0, py - 0.24, pz);
    g.add(tie);
  });

  // Side handrail beams following the arch
  [-NORTH_BRIDGE_HALF_W + 0.22, NORTH_BRIDGE_HALF_W - 0.22].forEach((px) => {
    for (let i = 0; i < pierZs.length - 1; i++) {
      const z0 = pierZs[i];
      const z1 = pierZs[i + 1];
      const y0 = archAt(z0) + 0.88;
      const y1 = archAt(z1) + 0.88;
      const len = Math.hypot(z1 - z0, y1 - y0);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, len + 0.1), woodMat);
      rail.position.set(px, (y0 + y1) * 0.5, (z0 + z1) * 0.5);
      rail.rotation.x = -Math.atan2(y1 - y0, z1 - z0);
      rail.castShadow = true;
      g.add(rail);
    }
    // Diagonal entry/exit rails
    [
      [pierZs[0], -halfLen + 0.2],
      [pierZs[3], halfLen - 0.2],
    ].forEach(([za, zb]) => {
      const ya = archAt(za) + 0.88;
      const yb = archAt(zb) + 0.58;
      const len = Math.hypot(zb - za, yb - ya);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, len), woodMat);
      rail.position.set(px, (ya + yb) * 0.5, (za + zb) * 0.5);
      rail.rotation.x = -Math.atan2(yb - ya, zb - za);
      g.add(rail);
    });
  });

  // Warm lanterns on the south & north bridgeheads
  const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.2, 6), darkWoodMat);
  postL.position.set(-NORTH_BRIDGE_HALF_W + 0.2, 1.05, halfLen - 0.6);
  g.add(postL);
  g.add(buildLantern(0xfbbf24, ironMat, -NORTH_BRIDGE_HALF_W + 0.2, 2.02, halfLen - 0.35));

  const postR = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.2, 6), darkWoodMat);
  postR.position.set(NORTH_BRIDGE_HALF_W - 0.2, 1.05, -halfLen + 0.6);
  g.add(postR);
  g.add(buildLantern(0xfbbf24, ironMat, NORTH_BRIDGE_HALF_W - 0.2, 2.02, -halfLen + 0.35));

  return g;
}

function buildBrokenConcreteBridge(textures: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  g.position.set(BROKEN_BRIDGE_X, 0, BROKEN_BRIDGE_Z);

  const concMat = new THREE.MeshStandardMaterial({
    map: textures.concreteMap,
    color: 0xa2a7aa,
    roughness: 0.92,
    metalness: 0.04,
  });
  const darkConcMat = new THREE.MeshStandardMaterial({
    map: textures.concreteMap,
    color: 0x676d71,
    roughness: 0.96,
    metalness: 0.04,
  });
  const rebarMat = new THREE.MeshStandardMaterial({
    color: 0x5c3422,
    roughness: 0.72,
    metalness: 0.68,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x2c3338,
    roughness: 0.45,
    metalness: 0.78,
  });

  const w = BROKEN_BRIDGE_HALF_W * 2;
  const halfLen = BROKEN_BRIDGE_HALF_LEN;

  // North & south intact concrete decks
  [-1, 1].forEach((side) => {
    const slabLen = 4.2;
    const cz = side * (halfLen - slabLen * 0.5);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.44, slabLen), concMat);
    slab.position.set(0, 0.48, cz);
    slab.rotation.x = side * 0.065;
    slab.castShadow = true;
    slab.receiveShadow = true;
    g.add(slab);

    // Chipped concrete parapet side walls
    [-w * 0.5 + 0.22, w * 0.5 - 0.22].forEach((px, pIdx) => {
      const pLen = pIdx === 0 ? slabLen * 0.9 : slabLen * 0.72;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.72, pLen), darkConcMat);
      wall.position.set(px, 0.98, cz + (side > 0 ? 0.25 : -0.25));
      wall.rotation.x = side * 0.065;
      wall.castShadow = true;
      g.add(wall);
    });

    // Heavy river piers
    [-1.4, 1.4].forEach((px) => {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.75, 2.2, 0.85), darkConcMat);
      pier.position.set(px, -0.5, side * 2.55);
      pier.castShadow = true;
      pier.receiveShadow = true;
      g.add(pier);
    });
  });

  // Collapsed slumped central span (walkable across shallow river)
  const centerSlab = new THREE.Mesh(new THREE.BoxGeometry(w - 0.3, 0.42, 4.9), concMat);
  centerSlab.position.set(0.12, 0.14, 0.08);
  centerSlab.rotation.set(0.05, 0.03, -0.09);
  centerSlab.castShadow = true;
  centerSlab.receiveShadow = true;
  g.add(centerSlab);

  // Fallen concrete rubble in water & protruding rusted rebar
  const rand = createSeededRandom(9011);
  for (let i = 0; i < 8; i++) {
    const chunk = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.35 + rand() * 0.38, 0),
      i % 2 === 0 ? concMat : darkConcMat,
    );
    chunk.position.set((rand() - 0.5) * 6.5, -0.18 + rand() * 0.28, (rand() - 0.5) * 3.8);
    chunk.rotation.set(rand() * 2, rand() * 2, rand() * 2);
    chunk.scale.set(1.2, 0.65, 1.0);
    chunk.castShadow = true;
    chunk.receiveShadow = true;
    g.add(chunk);
  }
  for (let i = 0; i < 6; i++) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.9 + rand() * 0.4, 5), rebarMat);
    rod.position.set(-1.8 + i * 0.7, 0.32 + rand() * 0.2, (i % 2 === 0 ? 1 : -1) * 2.1);
    rod.rotation.set(0.8 * (i % 2 === 0 ? -1 : 1), rand() * 0.5, (rand() - 0.5) * 0.6);
    g.add(rod);
  }

  // Hazard sawhorse warning on south approach
  const hazardMat = new THREE.MeshStandardMaterial({
    map: textures.crateHazardMap,
    roughness: 0.7,
    metalness: 0.2,
  });
  const bar = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.26, 0.08), hazardMat);
  bar.position.set(-1.1, 0.96, halfLen - 0.4);
  bar.rotation.y = 0.22;
  bar.castShadow = true;
  g.add(bar);
  [-0.6, 0.6].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.85, 0.08), ironMat);
    leg.position.set(-1.1 + lx, 0.6, halfLen - 0.4 + (lx * 0.22));
    g.add(leg);
  });

  // Warm explorer lantern guiding players toward the Bridge Remains chest
  const lPost = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.65, 6), ironMat);
  lPost.position.set(2.55, 0.8, 3.85);
  g.add(lPost);
  g.add(buildLantern(0xf59e0b, ironMat, 2.55, 1.56, 3.85));

  return g;
}

interface CabinOpts {
  width: number;
  depth: number;
  wallH: number;
  stilts?: number;
  porch?: boolean;
  warmWindow?: boolean;
}

function buildLogCabinAssembly(textures: ProceduralTextureSet, opts: CabinOpts): THREE.Group {
  const g = new THREE.Group();
  const { width, depth, wallH, stilts = 0, porch = true, warmWindow = true } = opts;
  const floorY = stilts > 0 ? stilts : 0.45;

  const logMat = new THREE.MeshStandardMaterial({
    map: textures.logWallMap,
    color: 0xd9bfa2,
    roughness: 0.9,
    metalness: 0.03,
  });
  const darkTrimMat = new THREE.MeshStandardMaterial({
    map: textures.barkMap,
    color: 0x5c3e26,
    roughness: 0.94,
    metalness: 0.02,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    map: textures.roofShingleMap,
    color: 0x9b8e84,
    roughness: 0.92,
    metalness: 0.04,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.stoneMap,
    color: 0x8d959b,
    roughness: 0.92,
    metalness: 0.04,
  });
  const winMat = new THREE.MeshStandardMaterial({
    color: warmWindow ? 0xfcd34d : 0x26323d,
    emissive: warmWindow ? 0xf59e0b : 0x0f172a,
    emissiveIntensity: warmWindow ? 1.1 : 0.2,
    roughness: 0.25,
    metalness: 0.15,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x262b30,
    roughness: 0.45,
    metalness: 0.78,
  });

  // Stone foundation or elevated hunter stilts
  if (stilts > 0) {
    const legH = stilts + 0.5;
    [-width * 0.46, width * 0.46].forEach((lx) => {
      [-depth * 0.44, depth * 0.44 + (porch ? 1.35 : 0)].forEach((lz) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, legH, 8), darkTrimMat);
        post.position.set(lx, legH * 0.5 - 0.35, lz);
        post.castShadow = true;
        g.add(post);
      });
    });
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.5, 0.24, depth + (porch ? 1.8 : 0.4)),
      darkTrimMat,
    );
    deck.position.set(0, floorY - 0.1, porch ? 0.7 : 0);
    deck.castShadow = true;
    deck.receiveShadow = true;
    g.add(deck);
  } else {
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.38, floorY + 0.3, depth + 0.38),
      stoneMat,
    );
    plinth.position.y = (floorY - 0.3) * 0.5;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    g.add(plinth);
  }

  // Main log walls
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, wallH, depth), logMat);
  body.position.y = floorY + wallH * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Interlocking corner log notches for authentic log-cabin silhouette
  [-width * 0.5, width * 0.5].forEach((cx) => {
    [-depth * 0.5, depth * 0.5].forEach((cz) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, wallH + 0.15, 7), darkTrimMat);
      col.position.set(cx, floorY + wallH * 0.5, cz);
      col.castShadow = true;
      g.add(col);
    });
  });

  // Gable roof slopes + ridge beam
  const roofRise = width * 0.34;
  const slopeLen = Math.hypot(width * 0.58, roofRise) + 0.32;
  const slopeAngle = Math.atan2(roofRise, width * 0.58);
  [-1, 1].forEach((side) => {
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(slopeLen, 0.16, depth + (porch ? 1.85 : 0.9)),
      roofMat,
    );
    slab.position.set(
      side * (width * 0.29 + 0.1),
      floorY + wallH + roofRise * 0.48,
      porch ? 0.55 : 0,
    );
    slab.rotation.z = -side * slopeAngle;
    slab.castShadow = true;
    slab.receiveShadow = true;
    g.add(slab);
  });

  const ridge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.13, depth + (porch ? 2.0 : 1.05), 8),
    darkTrimMat,
  );
  ridge.rotation.x = Math.PI / 2;
  ridge.position.set(0, floorY + wallH + roofRise - 0.04, porch ? 0.55 : 0);
  ridge.castShadow = true;
  g.add(ridge);

  // Triangular gable ends filling roof peak
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-width * 0.5, 0);
  gableShape.lineTo(width * 0.5, 0);
  gableShape.lineTo(0, roofRise);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.22, bevelEnabled: false });
  [-depth * 0.5, depth * 0.5 - 0.22].forEach((gz) => {
    const gable = new THREE.Mesh(gableGeo, logMat);
    gable.position.set(0, floorY + wallH, gz);
    gable.castShadow = true;
    g.add(gable);
  });

  // Stone chimney
  const chim = new THREE.Mesh(new THREE.BoxGeometry(0.68, wallH + roofRise + 1.0, 0.68), stoneMat);
  chim.position.set(-width * 0.3, floorY + (wallH + roofRise + 1.0) * 0.5 - 0.1, -depth * 0.16);
  chim.castShadow = true;
  g.add(chim);

  // Front wooden door
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.08, 0.16), darkTrimMat);
  doorFrame.position.set(0, floorY + 1.04, depth * 0.5 + 0.04);
  g.add(doorFrame);
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(0.98, 1.94, 0.1),
    new THREE.MeshStandardMaterial({ map: textures.woodGrainMap, color: 0x6b4528, roughness: 0.85 }),
  );
  door.position.set(0, floorY + 0.98, depth * 0.5 + 0.08);
  g.add(door);

  // Mullioned warm glowing windows
  const addWindow = (wx: number, wy: number, wz: number, rotY: number) => {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    wg.rotation.y = rotY;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.96, 0.14), darkTrimMat);
    wg.add(frame);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.74, 0.16), winMat);
    wg.add(pane);
    const barH = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.06, 0.19), darkTrimMat);
    wg.add(barH);
    const barV = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.78, 0.19), darkTrimMat);
    wg.add(barV);
    g.add(wg);
  };

  addWindow(-width * 0.3, floorY + wallH * 0.56, depth * 0.5 + 0.04, 0);
  addWindow(width * 0.3, floorY + wallH * 0.56, depth * 0.5 + 0.04, 0);
  addWindow(-width * 0.5 - 0.04, floorY + wallH * 0.56, 0, Math.PI / 2);
  addWindow(width * 0.5 + 0.04, floorY + wallH * 0.56, 0, Math.PI / 2);

  // Front Porch, posts, steps & lantern
  if (porch) {
    if (stilts === 0) {
      const porchDeck = new THREE.Mesh(new THREE.BoxGeometry(width + 0.1, 0.2, 1.55), darkTrimMat);
      porchDeck.position.set(0, floorY - 0.08, depth * 0.5 + 0.76);
      porchDeck.castShadow = true;
      porchDeck.receiveShadow = true;
      g.add(porchDeck);
    }
    [-width * 0.44, width * 0.44].forEach((px) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, wallH, 7), darkTrimMat);
      p.position.set(px, floorY + wallH * 0.5, depth * 0.5 + 1.38);
      p.castShadow = true;
      g.add(p);
    });
    // Porch railings
    [-1, 1].forEach((side) => {
      const r = new THREE.Mesh(new THREE.BoxGeometry(width * 0.32, 0.1, 0.1), darkTrimMat);
      r.position.set(side * (width * 0.3), floorY + 0.78, depth * 0.5 + 1.38);
      g.add(r);
    });
    // Front wooden stairs
    const stepCount = stilts > 0 ? 4 : 2;
    for (let s = 0; s < stepCount; s++) {
      const sy = floorY - (s + 1) * (floorY / (stepCount + 0.2));
      const sz = depth * 0.5 + 1.65 + s * 0.36;
      const step = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 0.36), darkTrimMat);
      step.position.set(0, Math.max(0.06, sy), sz);
      step.castShadow = true;
      step.receiveShadow = true;
      g.add(step);
    }
    g.add(buildLantern(0xfbbf24, ironMat, width * 0.44, floorY + wallH - 0.55, depth * 0.5 + 1.24));
  }

  // Stacked firewood rack by the side wall
  const logGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.72, 6);
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4 - row; col++) {
      const lw = new THREE.Mesh(logGeo, darkTrimMat);
      lw.rotation.z = Math.PI / 2;
      lw.position.set(
        width * 0.5 + 0.48,
        floorY * 0.2 + 0.14 + row * 0.19,
        -0.55 + col * 0.22 + row * 0.11,
      );
      g.add(lw);
    }
  }

  return g;
}

function buildCampfire(
  textures: ProceduralTextureSet,
  fireMeshes: THREE.Mesh[],
  withBarrel = false,
): THREE.Group {
  const cg = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.stoneMap,
    color: 0x6f757a,
    roughness: 0.94,
  });
  const charMat = new THREE.MeshStandardMaterial({ color: 0x2b1e16, roughness: 0.96 });
  const flameMat = new THREE.MeshStandardMaterial({
    color: 0xff8a1e,
    emissive: 0xff5a00,
    emissiveIntensity: 1.8,
    roughness: 0.35,
    transparent: true,
    opacity: 0.9,
  });
  const innerMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xf59e0b,
    emissiveIntensity: 2.0,
    roughness: 0.3,
  });

  if (withBarrel) {
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.36, 0.85, 10),
      new THREE.MeshStandardMaterial({ color: 0x452d21, roughness: 0.65, metalness: 0.72 }),
    );
    barrel.position.y = 0.42;
    barrel.castShadow = true;
    cg.add(barrel);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.62, 6), flameMat);
    flame.position.y = 1.05;
    cg.add(flame);
    fireMeshes.push(flame);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 6), innerMat);
    inner.position.y = 0.96;
    cg.add(inner);
    fireMeshes.push(inner);
  } else {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 0), stoneMat);
      st.position.set(Math.cos(a) * 0.62, 0.1, Math.sin(a) * 0.62);
      st.scale.set(1.2, 0.65, 1.0);
      cg.add(st);
    }
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.3;
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.76, 6), charMat);
      log.position.set(Math.cos(a) * 0.14, 0.16, Math.sin(a) * 0.14);
      log.rotation.set(0.55 * Math.cos(a), a, 0.55 * Math.sin(a));
      cg.add(log);
    }
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.64, 6), flameMat);
    flame.position.y = 0.4;
    cg.add(flame);
    fireMeshes.push(flame);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.42, 5), innerMat);
    inner.position.y = 0.34;
    cg.add(inner);
    fireMeshes.push(inner);
  }

  return cg;
}

function buildLoggerCamp(textures: ProceduralTextureSet, fireMeshes: THREE.Mesh[]): THREE.Group {
  const g = new THREE.Group();
  const baseY = getTerrainHeight(LANDMARKS.loggerCamp.x, LANDMARKS.loggerCamp.z);
  g.position.set(LANDMARKS.loggerCamp.x, baseY, LANDMARKS.loggerCamp.z);

  // Main foreman cabin on north edge
  const cabin = buildLogCabinAssembly(textures, {
    width: 6.2,
    depth: 4.8,
    wallH: 2.8,
    porch: true,
    warmWindow: true,
  });
  cabin.position.set(-2.4, 0, -2.2);
  cabin.rotation.y = 0.2;
  g.add(cabin);

  // Open timber sawmill shed on east side
  const darkWood = new THREE.MeshStandardMaterial({
    map: textures.barkMap,
    color: 0x5c3e26,
    roughness: 0.94,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.woodGrainMap,
    color: 0xa47a52,
    roughness: 0.88,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    map: textures.roofShingleMap,
    color: 0x8e8074,
    roughness: 0.92,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    map: textures.gunmetalMap,
    color: 0x9aa4af,
    roughness: 0.32,
    metalness: 0.82,
  });

  const shed = new THREE.Group();
  shed.position.set(3.8, 0, -0.4);
  shed.rotation.y = -0.35;
  [-2.1, 2.1].forEach((px) => {
    [-1.4, 1.4].forEach((pz) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.0, 7), darkWood);
      post.position.set(px, 1.45, pz);
      post.castShadow = true;
      shed.add(post);
    });
  });
  const shedRoof = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.18, 3.7), roofMat);
  shedRoof.position.set(0, 3.05, 0);
  shedRoof.rotation.x = 0.14;
  shedRoof.castShadow = true;
  shed.add(shedRoof);
  // Sawbench + spinning saw blade (static CAD detail)
  const bench = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.82, 0.95), woodMat);
  bench.position.set(0, 0.42, 0);
  bench.castShadow = true;
  shed.add(bench);
  const saw = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.05, 18), metalMat);
  saw.rotation.x = Math.PI / 2;
  saw.position.set(0, 0.96, 0);
  shed.add(saw);
  g.add(shed);

  // Stacked felled timber log piles
  const logGeo = new THREE.CylinderGeometry(0.24, 0.27, 4.4, 8);
  const pile = new THREE.Group();
  pile.position.set(3.6, 0, 3.8);
  pile.rotation.y = 0.25;
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4 - row; col++) {
      const log = new THREE.Mesh(logGeo, darkWood);
      log.rotation.z = Math.PI / 2;
      log.position.set(0, 0.24 + row * 0.42, -0.8 + col * 0.52 + row * 0.26);
      log.castShadow = true;
      log.receiveShadow = true;
      pile.add(log);
    }
  }
  g.add(pile);

  // Barrel campfire warming the logger yard
  const fire = buildCampfire(textures, fireMeshes, true);
  fire.position.set(-0.6, 0, 3.5);
  g.add(fire);

  // Split-rail timber fence segments framing camp edge
  const addFence = (fx: number, fz: number, rotY: number) => {
    const fg = new THREE.Group();
    fg.position.set(fx, 0, fz);
    fg.rotation.y = rotY;
    [-1.4, 1.4].forEach((px) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.18, 6), darkWood);
      p.position.set(px, 0.55, 0);
      p.castShadow = true;
      fg.add(p);
    });
    [0.42, 0.85].forEach((ry) => {
      const r = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.1, 0.08), woodMat);
      r.position.set(0, ry, 0);
      r.castShadow = true;
      fg.add(r);
    });
    g.add(fg);
  };
  addFence(-5.6, 3.4, 0.55);
  addFence(6.4, 1.4, 1.35);

  return g;
}

function buildHiddenCave(textures: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const baseY = getTerrainHeight(LANDMARKS.hiddenCave.x, LANDMARKS.hiddenCave.z);
  g.position.set(LANDMARKS.hiddenCave.x, baseY, LANDMARKS.hiddenCave.z);
  g.rotation.y = LANDMARKS.hiddenCave.rotationY ?? 0.78;

  const rockMat = new THREE.MeshStandardMaterial({
    map: textures.stoneMap,
    color: 0x5c6369,
    roughness: 0.96,
    metalness: 0.05,
  });
  const darkRockMat = new THREE.MeshStandardMaterial({
    map: textures.stoneMap,
    color: 0x2b3035,
    roughness: 0.98,
    metalness: 0.04,
  });
  const timberMat = new THREE.MeshStandardMaterial({
    map: textures.barkMap,
    color: 0x5a3b22,
    roughness: 0.94,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x2f353b,
    roughness: 0.48,
    metalness: 0.78,
  });

  // Layered cliff massif enclosing a walk-in cavern tunnel along -Z
  const boulders: [number, number, number, number, number, number][] = [
    [-4.6, 2.8, -1.8, 3.2, 3.8, 3.6],
    [4.6, 2.8, -1.8, 3.2, 3.8, 3.6],
    [-4.4, 3.4, -6.2, 3.8, 4.4, 4.4],
    [4.4, 3.4, -6.2, 3.8, 4.4, 4.4],
    [0, 5.4, -3.5, 5.6, 2.8, 4.6],
    [0, 6.2, -7.2, 6.4, 3.5, 4.8],
    [0, 3.2, -9.8, 6.2, 4.8, 3.0],
    [-5.8, 1.4, 1.2, 2.2, 2.2, 2.0],
    [5.8, 1.4, 1.2, 2.2, 2.2, 2.0],
  ];
  boulders.forEach(([bx, by, bz, sx, sy, sz], idx) => {
    const b = new THREE.Mesh(new THREE.DodecahedronGeometry(1.0, 1), idx >= 6 ? darkRockMat : rockMat);
    b.position.set(bx, by, bz);
    b.scale.set(sx, sy, sz);
    b.rotation.set(idx * 0.4, idx * 0.9, idx * 0.2);
    b.castShadow = true;
    b.receiveShadow = true;
    g.add(b);
  });

  // Timber mine-entrance arches leading inside
  [1.0, -1.8, -4.6].forEach((az) => {
    [-2.15, 2.15].forEach((ax) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.6, 0.32), timberMat);
      post.position.set(ax, 1.75, az);
      post.castShadow = true;
      g.add(post);
    });
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(4.95, 0.34, 0.36), timberMat);
    lintel.position.set(0, 3.5, az);
    lintel.castShadow = true;
    g.add(lintel);
    // Knee braces
    [-1, 1].forEach((side) => {
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.95, 0.22), timberMat);
      brace.position.set(side * 1.72, 3.05, az);
      brace.rotation.z = side * 0.72;
      g.add(brace);
    });
  });

  // Wooden rail sleepers & steel minecart tracks
  for (let i = 0; i < 11; i++) {
    const sl = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.08, 0.22), timberMat);
    sl.position.set(0, 0.04, 3.2 - i * 0.95);
    g.add(sl);
  }
  [-0.58, 0.58].forEach((rx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 10.5), ironMat);
    rail.position.set(rx, 0.1, -1.5);
    g.add(rail);
  });

  // Multi-part wooden & iron ore minecart
  const cart = new THREE.Group();
  cart.position.set(0, 0.15, -2.5);
  const cartBody = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.68, 1.65), ironMat);
  cartBody.position.y = 0.55;
  cartBody.castShadow = true;
  cart.add(cartBody);
  [-0.56, 0.56].forEach((wx) => {
    [-0.52, 0.52].forEach((wz) => {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.1, 10), ironMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.22, wz);
      cart.add(wheel);
    });
  });
  g.add(cart);

  // Glowing rare mineral ore veins inside the cave
  const oreMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 1.4,
    roughness: 0.22,
    metalness: 0.4,
  });
  const amberOreMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 1.25,
    roughness: 0.26,
    metalness: 0.35,
  });
  [
    [-2.5, 1.35, -3.5, oreMat],
    [2.55, 1.15, -4.8, amberOreMat],
    [-2.1, 0.9, -6.4, amberOreMat],
    [2.2, 1.6, -2.9, oreMat],
  ].forEach(([ox, oy, oz, mat], i) => {
    const cluster = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.38, 0),
      mat as THREE.Material,
    );
    cluster.position.set(ox as number, oy as number, oz as number);
    cluster.scale.set(0.85, 1.55, 0.9);
    cluster.rotation.set(i * 0.5, i * 0.8, 0.35);
    g.add(cluster);
  });

  // Hanging lanterns at entrance & deep inside cavern
  g.add(buildLantern(0xf59e0b, ironMat, -1.95, 2.75, 1.0));
  g.add(buildLantern(0xf59e0b, ironMat, 1.95, 2.75, -1.8));
  g.add(buildLantern(0x38bdf8, ironMat, 0, 2.95, -4.6));

  // Supply barrels framing poacher hideout
  const barrelMat = new THREE.MeshStandardMaterial({
    map: textures.woodGrainMap,
    color: 0x7c5432,
    roughness: 0.86,
  });
  [
    [2.75, 0.45, 2.25],
    [3.35, 0.45, 1.75],
    [-2.85, 0.45, 2.15],
  ].forEach(([bx, by, bz]) => {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.9, 10), barrelMat);
    b.position.set(bx, by, bz);
    b.castShadow = true;
    g.add(b);
  });

  return g;
}

function buildWatchtower(textures: ProceduralTextureSet): {
  group: THREE.Group;
  beacon: THREE.Mesh;
} {
  const g = new THREE.Group();
  const baseY = getTerrainHeight(LANDMARKS.watchtower.x, LANDMARKS.watchtower.z);
  g.position.set(LANDMARKS.watchtower.x, baseY, LANDMARKS.watchtower.z);
  g.rotation.y = LANDMARKS.watchtower.rotationY ?? 0.6;

  const timberMat = new THREE.MeshStandardMaterial({
    map: textures.barkMap,
    color: 0x62442c,
    roughness: 0.92,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.woodGrainMap,
    color: 0xa47a52,
    roughness: 0.88,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    map: textures.roofShingleMap,
    color: 0x86786d,
    roughness: 0.92,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x2c3338,
    roughness: 0.45,
    metalness: 0.78,
  });

  const towerH = 6.2;
  const botOff = 1.85;
  const topOff = 1.35;

  // 4 splayed corner legs
  [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ].forEach(([sx, sz]) => {
    const pBot = new THREE.Vector3(sx * botOff, -0.35, sz * botOff);
    const pTop = new THREE.Vector3(sx * topOff, towerH, sz * topOff);
    const len = pBot.distanceTo(pTop);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, len, 7), timberMat);
    leg.position.copy(pBot).add(pTop).multiplyScalar(0.5);
    leg.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      pTop.clone().sub(pBot).normalize(),
    );
    leg.castShadow = true;
    g.add(leg);
  });

  // 2 horizontal girt tiers + X cross-braces
  [2.0, 4.1].forEach((hy) => {
    const t = hy / towerH;
    const off = THREE.MathUtils.lerp(botOff, topOff, t);
    const span = off * 2;
    [
      [0, hy, -off, 0],
      [0, hy, off, 0],
      [-off, hy, 0, Math.PI / 2],
      [off, hy, 0, Math.PI / 2],
    ].forEach(([gx, gy, gz, ry]) => {
      const girt = new THREE.Mesh(new THREE.BoxGeometry(span, 0.14, 0.14), timberMat);
      girt.position.set(gx, gy, gz);
      girt.rotation.y = ry;
      g.add(girt);
    });
  });

  // Vertical ladder on front face
  [-0.36, 0.36].forEach((lx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, towerH + 0.1, 0.08), woodMat);
    rail.position.set(lx, towerH * 0.5, 1.62);
    rail.rotation.x = -0.075;
    g.add(rail);
  });
  for (let i = 0; i < 14; i++) {
    const y = 0.4 + i * 0.42;
    const z = THREE.MathUtils.lerp(botOff, topOff, y / towerH) + 0.06;
    const rung = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.06, 0.06), woodMat);
    rung.position.set(0, y, z);
    g.add(rung);
  }

  // Elevated deck & railings
  const deck = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.24, 4.1), woodMat);
  deck.position.y = towerH;
  deck.castShadow = true;
  deck.receiveShadow = true;
  g.add(deck);

  const railOff = 1.9;
  [
    [0, -railOff, 0],
    [0, railOff, 0],
    [-railOff, 0, Math.PI / 2],
    [railOff, 0, Math.PI / 2],
  ].forEach(([rx, rz, rot]) => {
    const r = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.12, 0.12), timberMat);
    r.position.set(rx, towerH + 0.96, rz);
    r.rotation.y = rot;
    g.add(r);
  });

  // Upper lookout cabin walls (open band for sightlines)
  const cabWall = new THREE.Mesh(new THREE.BoxGeometry(2.75, 1.15, 2.75), woodMat);
  cabWall.position.y = towerH + 0.68;
  cabWall.castShadow = true;
  g.add(cabWall);

  [
    [-1.25, -1.25],
    [1.25, -1.25],
    [-1.25, 1.25],
    [1.25, 1.25],
  ].forEach(([cx, cz]) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.35, 0.16), timberMat);
    p.position.set(cx, towerH + 1.32, cz);
    p.castShadow = true;
    g.add(p);
  });

  // Pyramidal shingled lookout roof
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.75, 1.55, 4), roofMat);
  roof.position.y = towerH + 3.05;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  g.add(roof);

  // Radio mast & pulsing amber beacon
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 2.2, 6), ironMat);
  mast.position.set(0.9, towerH + 4.4, -0.8);
  g.add(mast);

  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 12, 10),
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 2.0,
      roughness: 0.2,
    }),
  );
  beacon.position.set(0.9, towerH + 5.5, -0.8);
  g.add(beacon);

  return { group: g, beacon };
}

function buildSouthGrotto(textures: ProceduralTextureSet, fireMeshes: THREE.Mesh[]): THREE.Group {
  const g = new THREE.Group();
  const baseY = getTerrainHeight(LANDMARKS.southGrotto.x, LANDMARKS.southGrotto.z);
  g.position.set(LANDMARKS.southGrotto.x, baseY, LANDMARKS.southGrotto.z);
  g.rotation.y = LANDMARKS.southGrotto.rotationY ?? -2.45;

  const rockMat = new THREE.MeshStandardMaterial({
    map: textures.stoneMap,
    color: 0x626b63,
    roughness: 0.95,
  });
  const rocks: [number, number, number, number, number, number][] = [
    [-2.8, 1.6, -2.0, 2.4, 2.6, 2.2],
    [2.8, 1.5, -2.0, 2.3, 2.4, 2.1],
    [0, 3.0, -3.2, 3.9, 2.2, 2.6],
    [-1.4, 1.1, -3.8, 2.2, 1.8, 2.2],
    [1.4, 1.1, -3.8, 2.2, 1.8, 2.2],
  ];
  rocks.forEach(([rx, ry, rz, sx, sy, sz], i) => {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(1.0, 1), rockMat);
    m.position.set(rx, ry, rz);
    m.scale.set(sx, sy, sz);
    m.rotation.set(i * 0.4, i * 0.6, 0.2);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  });

  const fire = buildCampfire(textures, fireMeshes, false);
  fire.position.set(0, 0, 0.6);
  g.add(fire);

  const crateMat = new THREE.MeshStandardMaterial({
    map: textures.woodGrainMap,
    color: 0x8b6239,
    roughness: 0.86,
  });
  const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.65, 0.72), crateMat);
  c1.position.set(-1.35, 0.32, -1.1);
  c1.rotation.y = 0.35;
  c1.castShadow = true;
  g.add(c1);

  return g;
}

function buildCaravanCamp(textures: ProceduralTextureSet, fireMeshes: THREE.Mesh[]): THREE.Group {
  const g = new THREE.Group();
  const baseY = getTerrainHeight(LANDMARKS.caravanTent.x, LANDMARKS.caravanTent.z);
  g.position.set(LANDMARKS.caravanTent.x, baseY, LANDMARKS.caravanTent.z);
  g.rotation.y = LANDMARKS.caravanTent.rotationY ?? -0.78;

  const canvasMat = new THREE.MeshStandardMaterial({
    color: 0x526146,
    roughness: 0.94,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const poleMat = new THREE.MeshStandardMaterial({
    map: textures.barkMap,
    color: 0x61442c,
    roughness: 0.92,
  });
  const bagMat = new THREE.MeshStandardMaterial({
    color: 0xa59472,
    roughness: 0.96,
  });

  // A-frame pitched canvas evacuation tent
  const tentGeo = new THREE.CylinderGeometry(0.18, 2.15, 3.8, 3);
  tentGeo.rotateZ(Math.PI / 2);
  tentGeo.rotateY(Math.PI / 2);
  const tent = new THREE.Mesh(tentGeo, canvasMat);
  tent.scale.set(1.0, 0.92, 1.0);
  tent.position.set(0, 1.05, 0);
  tent.castShadow = true;
  tent.receiveShadow = true;
  g.add(tent);

  // Ridge pole & front stakes
  [-1.92, 1.92].forEach((pz) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.25, 6), poleMat);
    pole.position.set(0, 1.1, pz);
    g.add(pole);
  });

  // Sandbag defense arc
  for (let i = 0; i < 6; i++) {
    const a = -0.8 + i * 0.32;
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.24, 0.32), bagMat);
    bag.position.set(Math.sin(a) * 2.55, 0.14, 1.25 + Math.cos(a) * 0.85);
    bag.rotation.y = a;
    bag.castShadow = true;
    g.add(bag);
  }

  // Caravan brazier fire
  const fire = buildCampfire(textures, fireMeshes, true);
  fire.position.set(-2.3, 0, 1.4);
  g.add(fire);

  return g;
}

function buildTrailSignposts(textures: ProceduralTextureSet, maxAnisotropy: number): THREE.Group {
  const g = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({
    map: textures.barkMap,
    color: 0x5c3e26,
    roughness: 0.94,
  });

  const signs: { x: number; z: number; rotY: number; text: string; border: string; ink: string }[] = [
    {
      x: 2.3,
      z: -13.6,
      rotY: -0.25,
      text: '▲ LOGGER CAMP · CAVE',
      border: '#f59e0b',
      ink: '#fef3c7',
    },
    {
      x: 13.8,
      z: -6.2,
      rotY: -0.9,
      text: 'BROKEN BRIDGE ▶',
      border: '#ef4444',
      ink: '#fee2e2',
    },
    {
      x: -11.6,
      z: 1.0,
      rotY: 1.1,
      text: '◀ RIVER CABIN',
      border: '#38bdf8',
      ink: '#e0f2fe',
    },
  ];

  signs.forEach((s) => {
    const sg = new THREE.Group();
    sg.position.set(s.x, getTerrainHeight(s.x, s.z), s.z);
    sg.rotation.y = s.rotY;

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.35, 7), postMat);
    post.position.y = 1.12;
    post.castShadow = true;
    sg.add(post);

    const tex = makeSignTexture(s.text, s.border, s.ink, maxAnisotropy);
    const boardMat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.65,
      metalness: 0.08,
    });
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.56, 0.09), boardMat);
    board.position.set(0, 1.96, 0.08);
    board.castShadow = true;
    board.userData.disposeMap = true;
    sg.add(board);

    g.add(sg);
  });

  return g;
}

function buildForestVegetation(textures: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const rand = createSeededRandom(202612);

  // 1) Dense Instanced Pine Trees (170 trees)
  const pinePositions: { x: number; z: number; scale: number; rot: number; tint: THREE.Color }[] = [];
  const pineTints = [
    new THREE.Color(0x2d502b),
    new THREE.Color(0x3a6131),
    new THREE.Color(0x264428),
    new THREE.Color(0x4a6b33),
  ];

  let tries = 0;
  while (pinePositions.length < 175 && tries < 2400) {
    tries++;
    const angle = rand() * Math.PI * 2;
    const rad = 16.5 + Math.pow(rand(), 0.72) * 44.5;
    const x = Math.cos(angle) * rad;
    const z = Math.sin(angle) * rad;
    if (isClearForVegetation(x, z, 0.65)) continue;
    pinePositions.push({
      x,
      z,
      scale: 0.8 + rand() * 0.75,
      rot: rand() * Math.PI * 2,
      tint: pineTints[Math.floor(rand() * pineTints.length)],
    });
  }

  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 2.5, 6);
  const trunkMat = new THREE.MeshStandardMaterial({
    map: textures.barkMap,
    color: 0x6b472b,
    roughness: 0.94,
  });
  const bough1Geo = new THREE.ConeGeometry(1.9, 3.0, 7);
  const bough2Geo = new THREE.ConeGeometry(1.45, 2.6, 7);
  const bough3Geo = new THREE.ConeGeometry(0.98, 2.1, 7);
  const pineMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.9,
    metalness: 0.02,
  });

  const pTrunks = new THREE.InstancedMesh(trunkGeo, trunkMat, pinePositions.length);
  const pBough1 = new THREE.InstancedMesh(bough1Geo, pineMat, pinePositions.length);
  const pBough2 = new THREE.InstancedMesh(bough2Geo, pineMat, pinePositions.length);
  const pBough3 = new THREE.InstancedMesh(bough3Geo, pineMat, pinePositions.length);
  const dummy = new THREE.Object3D();

  pinePositions.forEach((p, i) => {
    const gy = getTerrainHeight(p.x, p.z);
    const s = p.scale;

    dummy.position.set(p.x, gy + 1.15 * s, p.z);
    dummy.rotation.set(0, p.rot, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    pTrunks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(p.x, gy + 2.8 * s, p.z);
    dummy.updateMatrix();
    pBough1.setMatrixAt(i, dummy.matrix);
    pBough1.setColorAt(i, p.tint);

    dummy.position.set(p.x, gy + 4.4 * s, p.z);
    dummy.rotation.set(0, p.rot + 0.5, 0);
    dummy.updateMatrix();
    pBough2.setMatrixAt(i, dummy.matrix);
    pBough2.setColorAt(i, p.tint);

    dummy.position.set(p.x, gy + 5.75 * s, p.z);
    dummy.rotation.set(0, p.rot + 1.1, 0);
    dummy.updateMatrix();
    pBough3.setMatrixAt(i, dummy.matrix);
    pBough3.setColorAt(i, p.tint);
  });

  [pTrunks, pBough1, pBough2, pBough3].forEach((im) => {
    im.castShadow = false;
    im.receiveShadow = true;
    im.computeBoundingSphere();
    g.add(im);
  });

  // 2) Autumn Maple & Birch Trees (golden-amber, sienna, crimson)
  const autumnPositions: { x: number; z: number; scale: number; rot: number; tint: THREE.Color }[] =
    [];
  const autumnTints = [
    new THREE.Color(0xd98a22),
    new THREE.Color(0xb8521c),
    new THREE.Color(0x9e3424),
    new THREE.Color(0xcfa32b),
  ];

  tries = 0;
  while (autumnPositions.length < 56 && tries < 1400) {
    tries++;
    const angle = rand() * Math.PI * 2;
    const rad = 16.0 + rand() * 34.0;
    const x = Math.cos(angle) * rad;
    const z = Math.sin(angle) * rad;
    if (isClearForVegetation(x, z, 0.35)) continue;
    autumnPositions.push({
      x,
      z,
      scale: 0.78 + rand() * 0.58,
      rot: rand() * Math.PI * 2,
      tint: autumnTints[Math.floor(rand() * autumnTints.length)],
    });
  }

  const aTrunkGeo = new THREE.CylinderGeometry(0.14, 0.24, 3.1, 6);
  const aCrownGeo = new THREE.DodecahedronGeometry(1.75, 1);
  const aCrownMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.88,
    metalness: 0.02,
  });
  const aTrunks = new THREE.InstancedMesh(aTrunkGeo, trunkMat, autumnPositions.length);
  const aCrowns = new THREE.InstancedMesh(aCrownGeo, aCrownMat, autumnPositions.length);

  autumnPositions.forEach((p, i) => {
    const gy = getTerrainHeight(p.x, p.z);
    const s = p.scale;

    dummy.position.set(p.x, gy + 1.45 * s, p.z);
    dummy.rotation.set(0, p.rot, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    aTrunks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(p.x, gy + 3.45 * s, p.z);
    dummy.scale.set(s * 1.15, s * 0.85, s * 1.12);
    dummy.updateMatrix();
    aCrowns.setMatrixAt(i, dummy.matrix);
    aCrowns.setColorAt(i, p.tint);
  });
  [aTrunks, aCrowns].forEach((im) => {
    im.receiveShadow = true;
    im.computeBoundingSphere();
    g.add(im);
  });

  // 3) Crossed Grass & Fern Tufts across the forest floor
  const grassPositions: { x: number; z: number; scale: number; rot: number; tint: THREE.Color }[] =
    [];
  const grassTints = [
    new THREE.Color(0x5d7a36),
    new THREE.Color(0x4b6a2c),
    new THREE.Color(0x787433),
    new THREE.Color(0x8e6b2e),
  ];

  tries = 0;
  while (grassPositions.length < 880 && tries < 3600) {
    tries++;
    const x = (rand() - 0.5) * 96;
    const z = (rand() - 0.5) * 96;
    if (Math.hypot(x, z) > 52) continue;
    if (Math.hypot(x, z) < 12.8) continue;
    if (distanceToNearestRoad(x, z) < 1.65) continue;
    if (isInRiver(x, z, 0.55)) continue;
    const gy = getTerrainHeight(x, z);
    if (gy < RIVER_WATER_Y + 0.14) continue;
    grassPositions.push({
      x,
      z,
      scale: 0.6 + rand() * 0.9,
      rot: rand() * Math.PI,
      tint: grassTints[Math.floor(rand() * grassTints.length)],
    });
  }

  const gGeo = new THREE.PlaneGeometry(0.55, 0.55);
  gGeo.translate(0, 0.25, 0);
  const gMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.94,
    side: THREE.DoubleSide,
  });
  const grassA = new THREE.InstancedMesh(gGeo, gMat, grassPositions.length);
  const grassB = new THREE.InstancedMesh(gGeo, gMat, grassPositions.length);
  grassPositions.forEach((p, i) => {
    const gy = getTerrainHeight(p.x, p.z);
    dummy.position.set(p.x, gy - 0.02, p.z);
    dummy.scale.set(p.scale, p.scale * (0.85 + (i % 3) * 0.15), p.scale);
    dummy.rotation.set(0, p.rot, 0);
    dummy.updateMatrix();
    grassA.setMatrixAt(i, dummy.matrix);
    grassA.setColorAt(i, p.tint);

    dummy.rotation.set(0, p.rot + Math.PI / 2, 0);
    dummy.updateMatrix();
    grassB.setMatrixAt(i, dummy.matrix);
    grassB.setColorAt(i, p.tint);
  });
  [grassA, grassB].forEach((im) => {
    im.computeBoundingSphere();
    g.add(im);
  });

  // 4) Mossy Boulders along riverbanks & forest cliffs
  const rockGeo = new THREE.DodecahedronGeometry(0.95, 0);
  const rockMat = new THREE.MeshStandardMaterial({
    map: textures.stoneMap,
    color: 0x80888b,
    roughness: 0.94,
  });
  const rocksData: { x: number; z: number; sx: number; sy: number; sz: number; ry: number }[] = [];
  tries = 0;
  while (rocksData.length < 78 && tries < 1400) {
    tries++;
    const x = (rand() - 0.5) * 102;
    const z = (rand() - 0.5) * 102;
    if (Math.hypot(x, z) < 16.5) continue;
    if (distanceToNearestRoad(x, z) < 2.2) continue;
    if (isInRiver(x, z, -0.4)) continue;
    // Favor riverbanks & outer cliffs for realistic placement
    const rz = riverCenterZ(x);
    const nearBank = Math.abs(z - rz) < riverHalfWidth(x) + 3.2;
    const nearRim = Math.hypot(x, z) > 36;
    if (!nearBank && !nearRim && rand() > 0.25) continue;
    rocksData.push({
      x,
      z,
      sx: 0.7 + rand() * 1.15,
      sy: 0.45 + rand() * 0.75,
      sz: 0.7 + rand() * 1.05,
      ry: rand() * Math.PI * 2,
    });
  }
  const boulders = new THREE.InstancedMesh(rockGeo, rockMat, rocksData.length);
  rocksData.forEach((rk, i) => {
    const gy = getTerrainHeight(rk.x, rk.z);
    dummy.position.set(rk.x, gy + rk.sy * 0.2, rk.z);
    dummy.rotation.set(0.2 * (i % 3), rk.ry, 0.15 * ((i + 1) % 3));
    dummy.scale.set(rk.sx, rk.sy, rk.sz);
    dummy.updateMatrix();
    boulders.setMatrixAt(i, dummy.matrix);
  });
  boulders.receiveShadow = true;
  boulders.computeBoundingSphere();
  g.add(boulders);

  // 5) Riverbank Reeds & Fallen Logs
  const reedGeo = new THREE.CylinderGeometry(0.03, 0.05, 1.3, 5);
  const reedMat = new THREE.MeshStandardMaterial({ color: 0x6f7c3c, roughness: 0.92 });
  const reeds = new THREE.InstancedMesh(reedGeo, reedMat, 52);
  let ri = 0;
  for (let i = 0; i < 52; i++) {
    const x = -46 + i * 1.8 + (rand() - 0.5) * 1.1;
    if (Math.abs(x - NORTH_BRIDGE_X) < 3.5 || Math.abs(x - BROKEN_BRIDGE_X) < 3.8) continue;
    const side = i % 2 === 0 ? -1 : 1;
    const z = riverCenterZ(x) + side * (riverHalfWidth(x) - 0.2 + rand() * 0.7);
    dummy.position.set(x, RIVER_WATER_Y + 0.45, z);
    dummy.rotation.set((rand() - 0.5) * 0.15, rand() * Math.PI, (rand() - 0.5) * 0.15);
    dummy.scale.set(1, 0.7 + rand() * 0.55, 1);
    dummy.updateMatrix();
    reeds.setMatrixAt(ri++, dummy.matrix);
  }
  reeds.count = ri;
  reeds.computeBoundingSphere();
  g.add(reeds);

  const fLogGeo = new THREE.CylinderGeometry(0.28, 0.34, 4.2, 8);
  const fLogs = new THREE.InstancedMesh(fLogGeo, trunkMat, 12);
  const logSpots: [number, number, number][] = [
    [-14.5, -14.2, 0.65],
    [13.5, 14.8, -0.45],
    [-31.2, 7.5, 1.12],
    [28.5, 14.2, -0.82],
    [-9.5, -31.5, 0.28],
    [11.5, -30.0, 0.92],
    [-25.0, 12.2, -0.34],
    [24.2, -11.5, 0.55],
    [6.5, 29.5, 0.18],
    [-12.2, 32.0, -0.68],
    [34.5, 8.2, 1.35],
    [-34.0, -18.5, -0.5],
  ];
  logSpots.forEach(([lx, lz, ry], i) => {
    dummy.position.set(lx, getTerrainHeight(lx, lz) + 0.18, lz);
    dummy.rotation.set(0, ry, Math.PI / 2);
    dummy.scale.set(1, 0.8 + (i % 3) * 0.15, 1);
    dummy.updateMatrix();
    fLogs.setMatrixAt(i, dummy.matrix);
  });
  fLogs.receiveShadow = true;
  fLogs.computeBoundingSphere();
  g.add(fLogs);

  return g;
}

function buildExplorationChests(textures: ProceduralTextureSet): ExplorationChestEntity[] {
  const chestWood = new THREE.MeshStandardMaterial({
    map: textures.woodGrainMap,
    color: 0x6b4423,
    roughness: 0.72,
    metalness: 0.12,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd9a441,
    roughness: 0.34,
    metalness: 0.82,
  });

  return EXPLORATION_CHESTS.map((def) => {
    const cg = new THREE.Group();
    const gy = getTerrainHeight(def.x, def.z) + (def.yOffset ?? 0);
    cg.position.set(def.x, gy, def.z);

    // Chest base box
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.48, 0.64), chestWood);
    base.position.y = 0.24;
    base.castShadow = true;
    base.receiveShadow = true;
    cg.add(base);

    // Brass straps
    [-0.36, 0.36].forEach((bx) => {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.67), brassMat);
      strap.position.set(bx, 0.25, 0);
      cg.add(strap);
    });
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.08), brassMat);
    clasp.position.set(0, 0.42, 0.33);
    cg.add(clasp);

    // Hinged lid
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.22, 0.66), chestWood);
    lid.position.set(0, 0.56, 0);
    lid.castShadow = true;
    cg.add(lid);

    // Soft glowing beacon shaft + floating diamond indicator
    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.24, 5.2, 8, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    beacon.position.y = 2.6;
    cg.add(beacon);

    const marker = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.22, 0),
      new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.8,
        roughness: 0.2,
      }),
    );
    marker.position.y = 1.42;
    cg.add(marker);

    return { def, group: cg, lid, beacon, marker, opened: false };
  });
}

function buildDriftingAutumnLeaves(): {
  points: THREE.Points;
  basePos: Float32Array;
  phase: Float32Array;
} {
  const count = 160;
  const positions = new Float32Array(count * 3);
  const basePos = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const phase = new Float32Array(count);
  const rand = createSeededRandom(7331);
  const palette = [
    new THREE.Color(0xd98a22),
    new THREE.Color(0xc2541c),
    new THREE.Color(0xeab308),
    new THREE.Color(0xa63a2a),
  ];

  for (let i = 0; i < count; i++) {
    const x = (rand() - 0.5) * 86;
    const y = 1.4 + rand() * 11.5;
    const z = (rand() - 0.5) * 86;
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    basePos[i * 3] = x;
    basePos[i * 3 + 1] = y;
    basePos[i * 3 + 2] = z;
    phase[i] = rand() * Math.PI * 2;
    const col = palette[Math.floor(rand() * palette.length)];
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.PointsMaterial({
    size: 0.24,
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });

  const points = new THREE.Points(geo, mat);
  points.name = 'fallForestLeaves';
  return { points, basePos, phase };
}

export function buildFallForestEnvironment3D(
  textures: ProceduralTextureSet,
  maxAnisotropy = 4,
): FallForestEnvResult {
  const group = new THREE.Group();
  group.name = 'fallForestWorld';
  const fireMeshes: THREE.Mesh[] = [];

  // Core terrain, river, roads & cobbles
  group.add(buildTerrainMesh(textures));
  group.add(buildRiverRibbon(textures));
  group.add(buildDirtRoads(textures));

  // Bridges
  group.add(buildNorthTimberBridge(textures));
  group.add(buildBrokenConcreteBridge(textures));

  // Safe-house cabins, logger camp, hidden cave, grotto, watchtower & caravan camp
  const riverCabin = buildLogCabinAssembly(textures, {
    width: 5.2,
    depth: 4.4,
    wallH: 2.65,
    porch: true,
    warmWindow: true,
  });
  riverCabin.position.set(
    LANDMARKS.riverCabin.x,
    getTerrainHeight(LANDMARKS.riverCabin.x, LANDMARKS.riverCabin.z),
    LANDMARKS.riverCabin.z,
  );
  riverCabin.rotation.y = LANDMARKS.riverCabin.rotationY ?? 1.15;
  group.add(riverCabin);

  const overlookCabin = buildLogCabinAssembly(textures, {
    width: 4.8,
    depth: 4.0,
    wallH: 2.55,
    stilts: 1.15,
    porch: true,
    warmWindow: true,
  });
  overlookCabin.position.set(
    LANDMARKS.overlookCabin.x,
    getTerrainHeight(LANDMARKS.overlookCabin.x, LANDMARKS.overlookCabin.z),
    LANDMARKS.overlookCabin.z,
  );
  overlookCabin.rotation.y = LANDMARKS.overlookCabin.rotationY ?? -1.42;
  group.add(overlookCabin);

  group.add(buildLoggerCamp(textures, fireMeshes));
  group.add(buildHiddenCave(textures));
  group.add(buildSouthGrotto(textures, fireMeshes));
  const { group: watchtowerGroup, beacon: watchtowerBeacon } = buildWatchtower(textures);
  group.add(watchtowerGroup);
  group.add(buildCaravanCamp(textures, fireMeshes));
  group.add(buildTrailSignposts(textures, maxAnisotropy));

  // Dense instanced pines, autumn maples, grass tufts, boulders & fallen logs
  group.add(buildForestVegetation(textures));

  // Exploration chests
  const chests = buildExplorationChests(textures);
  chests.forEach((c) => group.add(c.group));

  // Drifting autumn leaves
  const { points: leafPoints, basePos: leafBasePos, phase: leafPhase } = buildDriftingAutumnLeaves();
  group.add(leafPoints);

  return {
    group,
    chests,
    watchtowerBeacon,
    fireMeshes,
    leafPoints,
    leafBasePos,
    leafPhase,
  };
}
