import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EDITION_INFO, getEffectiveWeaponStats } from '../data/gameData';
import { ModalType, OwnedWeapon } from '../types/game';
import {
  ensureAudio,
  playChopSound,
  playGatherSound,
  playGunshot,
  playMineSound,
} from '../utils/audio';

interface IslandCanvasProps {
  equippedWeapon: OwnedWeapon;
  manorLv: number;
  modalOpen: boolean;
  reserveAmmo: number;
  onChopTree: (felled: boolean) => void;
  onMineRock: (depleted: boolean) => void;
  onHarvestBush: (depleted: boolean) => void;
  onHitTarget: (damage: number, isCrit: boolean, isHeadshot: boolean) => void;
  onConsumeShot: () => boolean;
  onOpenModal: (modal: ModalType) => void;
  onCloseModals: () => void;
  onReload: () => void;
  onSelectSlot: (idx: number) => void;
  onToast: (msg: string) => void;
  onPromptChange: (prompt: string | null) => void;
}

// Pre-allocated math helpers (zero GC inside animation loop)
const _moveVec = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);
const _baseDir = new THREE.Vector3();
const _worldQuat = new THREE.Quaternion();
const _sparkOrigin = new THREE.Vector3();
const _rayOrigin = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function makeSignTexture(text: string, borderCol: string, textCol: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 504, 120);
    ctx.fillStyle = textCol;
    ctx.font = 'bold 40px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(text, 256, 78);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildSingleGun3D(w: OwnedWeapon, isLeftHand = false): THREE.Group {
  const g = new THREE.Group();
  const edMeta = EDITION_INFO[w.edition || 'standard'] || EDITION_INFO.standard;
  const paintNum = w.paintHex ? parseInt(w.paintHex.replace('#', ''), 16) : null;
  const editionColor =
    paintNum !== null && !Number.isNaN(paintNum)
      ? paintNum
      : w.edition && w.edition !== 'standard'
      ? edMeta.colorHex
      : w.color || 0x334155;
  const accentColor = parseInt(edMeta.accentHex.replace('#', ''), 16);
  const lensColor = parseInt(edMeta.lensHex.replace('#', ''), 16);

  const mainMat = new THREE.MeshStandardMaterial({
    color: editionColor,
    metalness: w.edition === 'collector' || w.edition === 'cyber' ? 0.84 : 0.58,
    roughness: w.edition === 'collector' ? 0.2 : 0.34,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    metalness: 0.72,
    roughness: 0.28,
    emissive: w.edition === 'cyber' || w.edition === 'crimson' ? accentColor : 0x000000,
    emissiveIntensity: w.edition === 'cyber' || w.edition === 'crimson' ? 0.25 : 0,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    metalness: 0.72,
    roughness: 0.28,
  });
  const woodStockMat = new THREE.MeshStandardMaterial({
    color: 0x78350f,
    metalness: 0.05,
    roughness: 0.78,
  });

  const rec = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.36), mainMat);
  g.add(rec);

  // Side accent trim rails reflecting LifeAfter edition / enhancement
  if (w.edition !== 'standard' || w.paintHex || (w.enhanceLv || 0) >= 5) {
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.086, 0.022, 0.32), accentMat);
    trim.position.set(0, 0.026, -0.01);
    g.add(trim);
  }

  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.14, 0.07), darkMat);
  grip.position.set(0, -0.09, 0.1);
  grip.rotation.x = 0.25;
  g.add(grip);

  const isPistol = w.type === 'Pistol' || w.id === 'shadowfly' || w.id === 'crimson_dualies';
  const barrelLen = w.type === 'Sniper' ? 0.54 : isPistol ? 0.22 : 0.34;
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, barrelLen, 10), darkMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.025, -0.18 - barrelLen / 2);
  g.add(barrel);

  // Muzzle suppressor / brake detail when Muzzle Lv >= 2
  if ((w.attachments?.muzzle || 1) >= 2 && w.id !== 'flamethrower' && w.id !== 'bionic_flame' && w.id !== 'fungus_flame') {
    const supp = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.024, 0.12, 10),
      w.edition === 'standard' ? darkMat : accentMat,
    );
    supp.rotation.x = Math.PI / 2;
    supp.position.set(0, 0.025, -0.18 - barrelLen - 0.05);
    g.add(supp);
  }

  if (!isPistol && w.id !== 'uzi') {
    const isWood =
      !w.paintHex &&
      w.edition === 'standard' &&
      (w.id === 'mondragon' || w.id === 'm870' || w.id === 'thompson' || w.id === 'ak47' || w.id === 'mosin');
    const stock = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.1, 0.24),
      isWood ? woodStockMat : (w.attachments?.stock || 1) >= 3 ? mainMat : darkMat,
    );
    stock.position.set(0, -0.02, 0.28);
    g.add(stock);
  }

  if (w.id === 'thompson') {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.06, 16), darkMat);
    drum.rotation.z = Math.PI / 2;
    drum.position.set(0, -0.1, -0.04);
    g.add(drum);
  } else if (w.id === 'howitzer' || w.id === 'assault_gl') {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.14, 14), mainMat);
    drum.rotation.x = Math.PI / 2;
    drum.position.set(0, -0.01, -0.14);
    g.add(drum);
  } else if (w.type === 'Shotgun') {
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.3, 8), darkMat);
    tube.rotation.x = Math.PI / 2;
    tube.position.set(0, -0.02, -0.32);
    const pump = new THREE.Mesh(
      new THREE.BoxGeometry(0.065, 0.06, 0.18),
      w.id === 'm870' && w.edition === 'standard' && !w.paintHex ? woodStockMat : mainMat,
    );
    pump.position.set(0, -0.025, -0.3);
    g.add(tube, pump);
  } else if (!isPistol) {
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.18, 0.075), darkMat);
    mag.position.set(0, -0.12, w.id === 'tavor' || w.id === 'type95' || w.id === 'famas' || w.id === 'aug' ? 0.18 : -0.04);
    mag.rotation.x = -0.18;
    g.add(mag);
  }

  if (w.type === 'Sniper') {
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.024, 0.28, 12), darkMat);
    scope.rotation.x = Math.PI / 2;
    scope.position.set(0, 0.085, -0.04);
    const lens = new THREE.Mesh(
      new THREE.CircleGeometry(0.024, 12),
      new THREE.MeshBasicMaterial({ color: lensColor }),
    );
    lens.position.set(0, 0.085, 0.105);
    g.add(scope, lens);
  } else if (
    w.type === 'Assault Rifle' ||
    w.id === 'ump9' ||
    w.id === 'ksg' ||
    w.id === 'rds' ||
    w.id === 'lss' ||
    w.id === 'serpent_lss' ||
    w.id === 'bionic_basilisk' ||
    w.id === 'sam_tactical' ||
    (w.attachments?.sight || 1) >= 2
  ) {
    const optic = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.09), darkMat);
    optic.position.set(0, 0.075, 0);
    const dot = new THREE.Mesh(
      new THREE.CircleGeometry(0.015, 10),
      new THREE.MeshBasicMaterial({ color: lensColor }),
    );
    dot.position.set(0, 0.075, 0.046);
    g.add(optic, dot);
  }

  if (
    w.id === 'donar' ||
    w.id === 'electric_arc' ||
    w.id === 'biot' ||
    w.id === 'acid_gun' ||
    w.id === 'venomfang' ||
    w.id === 'spider_venom' ||
    w.id === 'scorpion_tail' ||
    w.id === 'heliconia'
  ) {
    const coilCol =
      w.id === 'biot' || w.id === 'acid_gun' || w.id === 'venomfang' || w.id === 'heliconia'
        ? 0x10b981
        : w.id === 'spider_venom'
        ? 0xc084fc
        : w.id === 'scorpion_tail'
        ? 0xf59e0b
        : 0x22d3ee;
    for (let c = 0; c < 3; c++) {
      const coil = new THREE.Mesh(
        new THREE.TorusGeometry(0.045, 0.012, 8, 16),
        new THREE.MeshBasicMaterial({ color: coilCol }),
      );
      coil.position.set(0, 0.025, -0.24 - c * 0.09);
      g.add(coil);
    }
  }

  if (isLeftHand) {
    g.position.x = -0.64;
  }
  return g;
}

function buildBow3D(w: OwnedWeapon): THREE.Group {
  const g = new THREE.Group();
  const edMeta = EDITION_INFO[w.edition || 'standard'] || EDITION_INFO.standard;
  const paintNum = w.paintHex ? parseInt(w.paintHex.replace('#', ''), 16) : null;
  const bodyColor =
    paintNum !== null && !Number.isNaN(paintNum)
      ? paintNum
      : w.edition && w.edition !== 'standard'
      ? edMeta.colorHex
      : w.color || 0x78350f;
  const accentColor = parseInt(edMeta.accentHex.replace('#', ''), 16);

  const limbMat = new THREE.MeshStandardMaterial({
    color: bodyColor,
    metalness: w.id === 'simple_bow' ? 0.15 : 0.72,
    roughness: w.id === 'simple_bow' ? 0.7 : 0.28,
  });
  const stringMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
  const tipMat = new THREE.MeshBasicMaterial({
    color: w.id === 'tidebreaker_bow' || w.id === 'carbon_crossbow' ? 0x22d3ee : accentColor,
  });

  if (w.id === 'carbon_crossbow') {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.08, 0.62), limbMat);
    const prod = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.04, 0.06), limbMat);
    prod.position.set(0, 0.03, -0.22);
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.44, 6), stringMat);
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(0, 0.05, -0.18);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.06, 6), tipMat);
    tip.rotation.x = -Math.PI / 2;
    tip.position.set(0, 0.05, -0.42);
    g.add(rail, prod, bolt, tip);
  } else {
    const bowArc = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.018, 8, 20, Math.PI),
      limbMat,
    );
    bowArc.rotation.y = Math.PI / 2;
    bowArc.rotation.z = -Math.PI / 2;
    bowArc.position.set(-0.08, 0.04, -0.05);
    const bowString = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.56, 6), stringMat);
    bowString.position.set(-0.08, 0.04, -0.05);
    const arrowShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.52, 6), stringMat);
    arrowShaft.rotation.x = Math.PI / 2;
    arrowShaft.position.set(-0.06, 0.04, -0.22);
    const arrowTip = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.06, 6), tipMat);
    arrowTip.rotation.x = -Math.PI / 2;
    arrowTip.position.set(-0.06, 0.04, -0.5);
    g.add(bowArc, bowString, arrowShaft, arrowTip);
  }
  return g;
}

export const IslandCanvas: React.FC<IslandCanvasProps> = ({
  equippedWeapon,
  manorLv,
  modalOpen,
  reserveAmmo,
  onChopTree,
  onMineRock,
  onHarvestBush,
  onHitTarget,
  onConsumeShot,
  onOpenModal,
  onCloseModals,
  onReload,
  onSelectSlot,
  onToast,
  onPromptChange,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // Store latest props in refs so the Three.js mount effect never tears down
  const propsRef = useRef({
    equippedWeapon,
    manorLv,
    modalOpen,
    reserveAmmo,
    onChopTree,
    onMineRock,
    onHarvestBush,
    onHitTarget,
    onConsumeShot,
    onOpenModal,
    onCloseModals,
    onReload,
    onSelectSlot,
    onToast,
    onPromptChange,
  });
  propsRef.current = {
    equippedWeapon,
    manorLv,
    modalOpen,
    reserveAmmo,
    onChopTree,
    onMineRock,
    onHarvestBush,
    onHitTarget,
    onConsumeShot,
    onOpenModal,
    onCloseModals,
    onReload,
    onSelectSlot,
    onToast,
    onPromptChange,
  };

  const viewModelRebuildRef = useRef<((w: OwnedWeapon) => void) | null>(null);
  const manorRebuildRef = useRef<((lv: number) => void) | null>(null);
  const clearInputsRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    viewModelRebuildRef.current?.(equippedWeapon);
  }, [
    equippedWeapon.id,
    equippedWeapon.edition,
    equippedWeapon.paintHex,
    equippedWeapon.enhanceLv,
    equippedWeapon.attachments?.muzzle,
    equippedWeapon.attachments?.stock,
    equippedWeapon.attachments?.sight,
  ]);

  useEffect(() => {
    manorRebuildRef.current?.(manorLv);
  }, [manorLv]);

  useEffect(() => {
    if (modalOpen) {
      clearInputsRef.current?.();
      if (document.pointerLockElement) {
        try {
          document.exitPointerLock();
        } catch {
          // ignore
        }
      }
    }
  }, [modalOpen]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87ceeb);
    scene.fog = new THREE.Fog(0x87ceeb, 34, 148);

    const camera = new THREE.PerspectiveCamera(
      75,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      300,
    );
    const playerRig = new THREE.Object3D();
    playerRig.position.set(0, 1.7, 9);
    scene.add(playerRig);
    playerRig.add(camera);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // Warm/cool studio outdoor rig
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x3f6212, 0.8);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xfffbeb, 1.2);
    dirLight.position.set(22, 34, 18);
    dirLight.castShadow = !isSoftwareGl;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.left = -22;
    dirLight.shadow.camera.right = 22;
    dirLight.shadow.camera.top = 22;
    dirLight.shadow.camera.bottom = -22;
    dirLight.shadow.bias = -0.0005;
    dirLight.shadow.normalBias = 0.02;
    scene.add(dirLight);

    // Ocean & Island
    const ocean = new THREE.Mesh(
      new THREE.PlaneGeometry(420, 420),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.22, metalness: 0.18 }),
    );
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.y = -0.35;
    scene.add(ocean);

    const sand = new THREE.Mesh(
      new THREE.CylinderGeometry(19.5, 21.5, 1.2, 48),
      new THREE.MeshStandardMaterial({ color: 0xe6c280, roughness: 0.9 }),
    );
    sand.position.y = -0.6;
    sand.receiveShadow = true;
    scene.add(sand);

    const grass = new THREE.Mesh(
      new THREE.CylinderGeometry(16.5, 17.2, 0.35, 48),
      new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.85 }),
    );
    grass.position.y = 0.05;
    grass.receiveShadow = true;
    scene.add(grass);

    // 1) THE ONE TREE
    const treeGroup = new THREE.Group();
    treeGroup.position.set(-8.2, 0.2, -1.8);
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.65, 3.8, 10),
      new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.95 }),
    );
    trunk.position.y = 1.9;
    trunk.castShadow = true;
    treeGroup.add(trunk);

    const leafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.8 });
    [
      [2.7, 3.2, 4.3],
      [2.1, 2.8, 5.8],
      [1.4, 2.2, 7.1],
    ].forEach(([r, h, y]) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 10), leafMat);
      cone.position.y = y;
      cone.castShadow = true;
      treeGroup.add(cone);
    });
    scene.add(treeGroup);
    let treeHP = 100;
    let treeRespawnAt = 0;

    // 2) THE ONE MINING ROCK
    const rockGroup = new THREE.Group();
    rockGroup.position.set(-5.2, 0.2, -7.2);
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.9,
      flatShading: true,
    });
    const mainBoulder = new THREE.Mesh(new THREE.DodecahedronGeometry(1.45, 1), stoneMat);
    mainBoulder.position.set(0, 1.0, 0);
    mainBoulder.scale.set(1.2, 0.95, 1.1);
    mainBoulder.castShadow = true;
    const sideBoulder = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), stoneMat);
    sideBoulder.position.set(1.1, 0.6, 0.5);
    sideBoulder.castShadow = true;
    rockGroup.add(mainBoulder, sideBoulder);

    const oreColors = [0xd97706, 0x38bdf8, 0xfacc15, 0x94a3b8];
    [
      [0.5, 1.4, 0.8],
      [-0.7, 1.3, 0.7],
      [0.1, 1.8, -0.5],
      [1.2, 0.9, 0.6],
    ].forEach(([ox, oy, oz], i) => {
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.28, 0),
        new THREE.MeshStandardMaterial({ color: oreColors[i], metalness: 0.7, roughness: 0.25 }),
      );
      crystal.position.set(ox, oy, oz);
      crystal.rotation.set(i, i * 0.7, 0);
      rockGroup.add(crystal);
    });
    scene.add(rockGroup);
    let rockHP = 100;
    let rockRespawnAt = 0;

    // 3) THE ONE HEMP BUSH
    const bushGroup = new THREE.Group();
    bushGroup.position.set(5.4, 0.2, 2.0);
    const hempLeafMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      roughness: 0.7,
      side: THREE.DoubleSide,
    });
    const hempStemMat = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.8 });
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.05, 1.3 + (i % 2) * 0.3, 6),
        hempStemMat,
      );
      stem.position.set(Math.cos(ang) * 0.28, 0.65, Math.sin(ang) * 0.28);
      stem.rotation.z = Math.cos(ang) * 0.22;
      stem.rotation.x = Math.sin(ang) * 0.22;
      bushGroup.add(stem);

      for (let l = 0; l < 3; l++) {
        const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.85, 5), hempLeafMat);
        leaf.position.set(
          Math.cos(ang) * (0.42 + l * 0.1),
          0.7 + l * 0.28,
          Math.sin(ang) * (0.42 + l * 0.1),
        );
        leaf.rotation.set(0.8, ang, 0.6);
        leaf.castShadow = true;
        bushGroup.add(leaf);
      }
    }
    scene.add(bushGroup);
    let bushHP = 100;
    let bushRespawnAt = 0;

    // 4) GEAR WORKSTATION / CRAFTING WORKBENCH
    const benchGroup = new THREE.Group();
    benchGroup.position.set(0.5, 0.2, -7.2);
    const benchMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.7 });
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.35,
      metalness: 0.6,
    });
    const benchTop = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.22, 1.5), benchMat);
    benchTop.position.set(0, 1.05, 0);
    benchTop.castShadow = true;
    benchGroup.add(benchTop);

    [
      [-1.4, -0.6],
      [1.4, -0.6],
      [-1.4, 0.6],
      [1.4, 0.6],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.05, 0.18), steelMat);
      leg.position.set(lx, 0.52, lz);
      leg.castShadow = true;
      benchGroup.add(leg);
    });

    const anvil = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 0.35, 0.4),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.3 }),
    );
    anvil.position.set(-0.85, 1.32, 0);
    const blueprint = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.03, 0.7),
      new THREE.MeshBasicMaterial({ color: 0x2563eb }),
    );
    blueprint.position.set(0.2, 1.18, 0.1);
    const lampPost = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.2, 8), steelMat);
    lampPost.position.set(1.2, 1.65, -0.45);
    const lampGlow = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xfb923c }),
    );
    lampGlow.position.set(1.2, 2.25, -0.35);
    const benchSign = new THREE.Mesh(
      new THREE.BoxGeometry(2.9, 0.65, 0.12),
      new THREE.MeshBasicMaterial({ map: makeSignTexture('WORKBENCH [C]', '#fb923c', '#fed7aa') }),
    );
    benchSign.position.set(0, 2.55, 0);
    benchGroup.add(anvil, blueprint, lampPost, lampGlow, benchSign);
    scene.add(benchGroup);

    // 5) TRADE SHOP STALL
    const shopGroup = new THREE.Group();
    shopGroup.position.set(8.2, 0.2, -3.8);
    shopGroup.rotation.y = -0.55;
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
    const metalMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.45,
      metalness: 0.45,
    });
    const counter = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.15, 1.4), woodMat);
    counter.position.set(0, 0.57, 0);
    counter.castShadow = true;
    counter.receiveShadow = true;
    shopGroup.add(counter);

    [-1.9, 1.9].forEach((px) => {
      [-0.5, 0.5].forEach((pz) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.1, 0.18), woodMat);
        post.position.set(px, 1.55, pz);
        post.castShadow = true;
        shopGroup.add(post);
      });
    });

    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.22, 2.4), metalMat);
    roof.position.set(0, 3.15, 0);
    roof.castShadow = true;
    shopGroup.add(roof);

    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.75, 0.15),
      new THREE.MeshBasicMaterial({ map: makeSignTexture('TRADE SHOP [E]', '#facc15', '#facc15') }),
    );
    signBoard.position.set(0, 3.65, 0.9);
    shopGroup.add(signBoard);

    const npcBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 1.1, 0.45),
      new THREE.MeshStandardMaterial({ color: 0x1d4ed8 }),
    );
    npcBody.position.set(0, 1.1, -0.35);
    const npcHead = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.45, 0.45),
      new THREE.MeshStandardMaterial({ color: 0xfdba74 }),
    );
    npcHead.position.set(0, 1.95, -0.35);
    shopGroup.add(npcBody, npcHead);
    scene.add(shopGroup);

    // 6) TACTICAL TARGET DUMMY (For Combat Mastery & Gun Upgrade Damage Testing)
    const targetGroup = new THREE.Group();
    targetGroup.position.set(4.8, 0.2, -10.8);
    const targetBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.6, 0.72, 0.16, 16),
      steelMat,
    );
    targetBase.position.y = 0.08;
    const targetPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.1, 1.5, 10),
      woodMat,
    );
    targetPost.position.y = 0.82;

    const dummyPivot = new THREE.Group();
    dummyPivot.position.set(0, 0.8, 0);
    const dummyTorso = new THREE.Mesh(
      new THREE.BoxGeometry(0.82, 0.95, 0.28),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.45, roughness: 0.5 }),
    );
    dummyTorso.position.y = 0.55;
    dummyTorso.castShadow = true;
    dummyTorso.userData = { targetZone: 'body' };

    const bullseye = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.3, 16),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 }),
    );
    bullseye.rotation.x = Math.PI / 2;
    bullseye.position.set(0, 0.6, 0.02);
    bullseye.userData = { targetZone: 'body' };

    const dummyHead = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.42, 0.34),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.55, roughness: 0.35 }),
    );
    dummyHead.position.y = 1.28;
    dummyHead.castShadow = true;
    dummyHead.userData = { targetZone: 'head' };

    const targetSign = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.48, 0.1),
      new THREE.MeshBasicMaterial({ map: makeSignTexture('COMBAT TARGET', '#ef4444', '#fecaca') }),
    );
    targetSign.position.set(0, 1.85, 0);

    dummyPivot.add(dummyTorso, bullseye, dummyHead, targetSign);
    targetGroup.add(targetBase, targetPost, dummyPivot);
    scene.add(targetGroup);

    const targetHitMeshes = [dummyTorso, bullseye, dummyHead];
    let dummyHitTilt = 0;

    // 7) EVOLVING MANOR OUTPOST CABIN / CITADEL
    const manorGroup = new THREE.Group();
    manorGroup.position.set(-7.6, 0.2, 6.2);
    manorGroup.rotation.y = 0.72;
    scene.add(manorGroup);

    const rebuildManor3D = (lv: number) => {
      while (manorGroup.children.length > 0) {
        const child = manorGroup.children[0];
        manorGroup.remove(child);
        if (child instanceof THREE.Mesh) {
          child.geometry.dispose();
        }
      }

      const tier = lv >= 15 ? 5 : lv >= 10 ? 4 : lv >= 6 ? 3 : lv >= 3 ? 2 : 1;
      const wallCol =
        tier >= 5 ? 0x0f172a : tier >= 4 ? 0x334155 : tier >= 3 ? 0x475569 : 0x78350f;
      const accentCol =
        tier >= 5 ? 0x22d3ee : tier >= 4 ? 0xfacc15 : tier >= 3 ? 0x38bdf8 : 0xf59e0b;

      const baseMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75 });
      const wallMat = new THREE.MeshStandardMaterial({
        color: wallCol,
        metalness: tier >= 4 ? 0.55 : 0.12,
        roughness: tier >= 4 ? 0.35 : 0.78,
      });
      const trimMat = new THREE.MeshStandardMaterial({
        color: accentCol,
        metalness: 0.65,
        roughness: 0.3,
        emissive: tier >= 5 ? accentCol : 0x000000,
        emissiveIntensity: tier >= 5 ? 0.35 : 0,
      });

      const foundation = new THREE.Mesh(
        new THREE.BoxGeometry(tier >= 3 ? 4.4 : 3.4, 0.35, tier >= 3 ? 3.8 : 3.0),
        baseMat,
      );
      foundation.position.y = 0.175;
      foundation.receiveShadow = true;
      manorGroup.add(foundation);

      if (tier === 1) {
        // Tier 1: Outpost Shelter Posts + Sloped Plank Roof
        [
          [-1.3, -1.1],
          [1.3, -1.1],
          [-1.3, 1.1],
          [1.3, 1.1],
        ].forEach(([px, pz]) => {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.3, 0.18), wallMat);
          post.position.set(px, 1.32, pz);
          post.castShadow = true;
          manorGroup.add(post);
        });
        const roof = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.18, 3.1), wallMat);
        roof.position.set(0, 2.55, 0);
        roof.rotation.x = 0.12;
        roof.castShadow = true;
        manorGroup.add(roof);
      } else {
        // Tier 2+: Enclosed Manor Walls + Glowing Window + Door
        const h1 = 2.4;
        const w1 = tier >= 3 ? 3.8 : 3.0;
        const d1 = tier >= 3 ? 3.2 : 2.6;
        const body = new THREE.Mesh(new THREE.BoxGeometry(w1, h1, d1), wallMat);
        body.position.set(0, 0.35 + h1 / 2, 0);
        body.castShadow = true;
        body.receiveShadow = true;
        manorGroup.add(body);

        const door = new THREE.Mesh(
          new THREE.BoxGeometry(0.8, 1.65, 0.12),
          new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.8 }),
        );
        door.position.set(0, 1.18, d1 / 2 + 0.02);
        const win1 = new THREE.Mesh(
          new THREE.BoxGeometry(0.65, 0.65, 0.12),
          new THREE.MeshBasicMaterial({ color: 0xfef08a }),
        );
        win1.position.set(-1.0, 1.6, d1 / 2 + 0.02);
        const win2 = win1.clone();
        win2.position.set(1.0, 1.6, d1 / 2 + 0.02);
        manorGroup.add(door, win1, win2);

        if (tier >= 4) {
          // Second Story Upper Wing
          const h2 = 2.0;
          const upper = new THREE.Mesh(new THREE.BoxGeometry(w1 * 0.72, h2, d1 * 0.72), wallMat);
          upper.position.set(0, 0.35 + h1 + h2 / 2, -0.15);
          upper.castShadow = true;
          manorGroup.add(upper);

          const balcony = new THREE.Mesh(new THREE.BoxGeometry(w1 * 0.9, 0.15, 0.8), trimMat);
          balcony.position.set(0, 0.35 + h1 + 0.08, d1 * 0.42);
          manorGroup.add(balcony);
        }

        const roofY = tier >= 4 ? 0.35 + h1 + 2.0 : 0.35 + h1;
        const roof = new THREE.Mesh(
          new THREE.ConeGeometry(tier >= 4 ? 2.4 : 2.7, tier >= 4 ? 1.4 : 1.1, 4),
          trimMat,
        );
        roof.rotation.y = Math.PI / 4;
        roof.position.set(0, roofY + (tier >= 4 ? 0.65 : 0.52), tier >= 4 ? -0.15 : 0);
        roof.castShadow = true;
        manorGroup.add(roof);
      }

      // Tier 3+ Side Watchtower Pillar
      if (tier >= 3) {
        const tower = new THREE.Mesh(
          new THREE.CylinderGeometry(0.45, 0.55, tier >= 5 ? 4.8 : 3.6, 8),
          wallMat,
        );
        tower.position.set(2.35, tier >= 5 ? 2.4 : 1.8, -0.8);
        tower.castShadow = true;
        const beacon = new THREE.Mesh(
          new THREE.SphereGeometry(0.24, 10, 10),
          new THREE.MeshBasicMaterial({ color: accentCol }),
        );
        beacon.position.set(2.35, tier >= 5 ? 5.0 : 3.8, -0.8);
        manorGroup.add(tower, beacon);
      }

      const manorSignY = tier >= 4 ? 5.9 : tier >= 2 ? 4.2 : 3.35;
      const manorSign = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 0.72, 0.14),
        new THREE.MeshBasicMaterial({
          map: makeSignTexture(`MANOR Lv.${lv} [M]`, '#38bdf8', '#e0f2fe'),
        }),
      );
      manorSign.position.set(0, manorSignY, 1.35);
      manorGroup.add(manorSign);
    };

    manorRebuildRef.current = rebuildManor3D;
    rebuildManor3D(propsRef.current.manorLv);

    // First-person viewmodel
    const viewGroup = new THREE.Group();
    viewGroup.position.set(0.32, -0.26, -0.52);
    camera.add(viewGroup);

    const muzzleFlash = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xfef08a }),
    );
    muzzleFlash.position.set(0, 0.05, -0.58);
    muzzleFlash.visible = false;
    viewGroup.add(muzzleFlash);

    const rebuildViewModel = (w: OwnedWeapon) => {
      while (viewGroup.children.length > 1) {
        viewGroup.remove(viewGroup.children[1]);
      }
      const edMeta = EDITION_INFO[w.edition || 'standard'] || EDITION_INFO.standard;
      const paintNum = w.paintHex ? parseInt(w.paintHex.replace('#', ''), 16) : null;
      const skinHex =
        paintNum !== null && !Number.isNaN(paintNum)
          ? paintNum
          : w.edition && w.edition !== 'standard'
          ? edMeta.colorHex
          : w.color || 0x94a3b8;

      if (w.id === 'axe' || w.id === 'pickaxe') {
        const handle = new THREE.Mesh(
          new THREE.CylinderGeometry(0.022, 0.026, 0.62, 8),
          new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 }),
        );
        handle.rotation.x = 0.7;
        viewGroup.add(handle);
        if (w.id === 'axe') {
          const blade = new THREE.Mesh(
            new THREE.BoxGeometry(0.03, 0.18, 0.15),
            new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.55, roughness: 0.35 }),
          );
          blade.position.set(0, 0.15, -0.2);
          viewGroup.add(blade);
        } else {
          const pickHead = new THREE.Mesh(
            new THREE.BoxGeometry(0.04, 0.05, 0.34),
            new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.75, roughness: 0.3 }),
          );
          pickHead.position.set(0, 0.18, -0.21);
          pickHead.rotation.x = 0.5;
          viewGroup.add(pickHead);
        }
      } else if (w.isMelee) {
        if (w.id === 'steel_shield') {
          const shield = new THREE.Mesh(
            new THREE.BoxGeometry(0.38, 0.54, 0.05),
            new THREE.MeshStandardMaterial({ color: skinHex, metalness: 0.72, roughness: 0.3 }),
          );
          shield.position.set(-0.14, 0.04, -0.1);
          const visor = new THREE.Mesh(
            new THREE.BoxGeometry(0.22, 0.08, 0.06),
            new THREE.MeshBasicMaterial({ color: parseInt(edMeta.lensHex.replace('#', ''), 16) }),
          );
          visor.position.set(-0.14, 0.16, -0.1);
          viewGroup.add(shield, visor);
        } else {
          const handle = new THREE.Mesh(
            new THREE.CylinderGeometry(0.02, 0.022, 0.24, 8),
            new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.7 }),
          );
          handle.rotation.x = 0.7;
          const bladeLen = w.id === 'zanbato' ? 0.82 : 0.62;
          const bladeWidth = w.id === 'zanbato' ? 0.12 : 0.055;
          const blade = new THREE.Mesh(
            new THREE.BoxGeometry(0.02, bladeWidth, bladeLen),
            new THREE.MeshStandardMaterial({ color: skinHex, metalness: 0.82, roughness: 0.22 }),
          );
          blade.position.set(0, 0.12, -0.26);
          blade.rotation.x = -0.65;
          viewGroup.add(handle, blade);
        }
      } else if (w.type === 'Bow') {
        viewGroup.add(buildBow3D(w));
      } else if (w.id === 'shadowfly' || w.id === 'crimson_dualies') {
        viewGroup.add(buildSingleGun3D(w, false), buildSingleGun3D(w, true));
      } else {
        viewGroup.add(buildSingleGun3D(w, false));
      }
    };
    viewModelRebuildRef.current = rebuildViewModel;
    rebuildViewModel(propsRef.current.equippedWeapon);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Tracers & sparks
    const tracers: { mesh: THREE.Mesh; vel: THREE.Vector3; life: number; color: number }[] = [];
    const sparks: { mesh: THREE.Mesh; vel: THREE.Vector3; life: number }[] = [];

    const tracerGeo = new THREE.SphereGeometry(0.055, 6, 6);
    const sparkGeo = new THREE.BoxGeometry(0.07, 0.07, 0.07);

    function spawnTracer(dir: THREE.Vector3, tracerColor: number) {
      const mat = new THREE.MeshBasicMaterial({ color: tracerColor });
      const mesh = new THREE.Mesh(tracerGeo, mat);
      mesh.position.copy(playerRig.position).addScaledVector(dir, 0.7);
      scene.add(mesh);
      tracers.push({ mesh, vel: dir.clone().multiplyScalar(92), life: 1.0, color: tracerColor });
    }

    function spawnSparks(pos: THREE.Vector3, color: number, count: number) {
      const mat = new THREE.MeshBasicMaterial({ color });
      for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(sparkGeo, mat);
        m.position.copy(pos);
        scene.add(m);
        sparks.push({
          mesh: m,
          vel: new THREE.Vector3(
            (Math.random() - 0.5) * 5,
            Math.random() * 4 + 1.5,
            (Math.random() - 0.5) * 5,
          ),
          life: 0.45,
        });
      }
    }

    // Controls & Anti-Auto-Run Input Safety
    let yaw = 0;
    let pitch = 0;
    let keys: Record<string, boolean> = {};
    let velocityY = 0;
    let isGrounded = true;
    let rightDragging = false;
    let leftMouseDown = false;
    let recoilOffset = 0;
    let lastShot = 0;
    let lastPrompt = '';

    const clearInputs = () => {
      keys = {};
      rightDragging = false;
      leftMouseDown = false;
    };
    clearInputsRef.current = clearInputs;

    const distTo = (obj: THREE.Object3D) =>
      Math.hypot(playerRig.position.x - obj.position.x, playerRig.position.z - obj.position.z);
    const isNearShop = () => distTo(shopGroup) < 5.2;
    const isNearBench = () => distTo(benchGroup) < 4.5;
    const isNearManor = () => distTo(manorGroup) < 5.2;
    const isNearTree = () => distTo(treeGroup) < 4.5;
    const isNearRock = () => distTo(rockGroup) < 4.5;
    const isNearBush = () => distTo(bushGroup) < 4.0;

    const harvestBush = () => {
      if (!bushGroup.visible) return;
      playGatherSound();
      recoilOffset = 0.2;
      bushHP -= 50;
      const depleted = bushHP <= 0;
      _sparkOrigin.copy(bushGroup.position).add(_upAxis);
      spawnSparks(_sparkOrigin, 0x4ade80, 6);
      if (depleted) {
        bushGroup.visible = false;
        bushRespawnAt = performance.now() + 2000;
      }
      propsRef.current.onHarvestBush(depleted);
    };

    const handlePrimaryAction = () => {
      const p = propsRef.current;
      const w = p.equippedWeapon;

      if ((w.id === 'axe' || w.id === 'pickaxe') && isNearBush() && bushGroup.visible) {
        harvestBush();
        return;
      }

      if (w.id === 'axe') {
        recoilOffset = 0.26;
        if (!treeGroup.visible) {
          p.onToast('Tree is regrowing...');
          return;
        }
        if (!isNearTree()) {
          if (isNearRock()) p.onToast('Equip Stone Pickaxe [2] to mine the Rock!');
          else p.onToast('Walk closer to the Tree to chop it!');
          return;
        }
        playChopSound();
        treeHP -= 34;
        const felled = treeHP <= 0;
        _sparkOrigin.copy(treeGroup.position).setY(1.5);
        spawnSparks(_sparkOrigin, 0xb45309, 6);
        if (felled) {
          treeGroup.visible = false;
          treeRespawnAt = performance.now() + 2000;
        }
        p.onChopTree(felled);
      } else if (w.id === 'pickaxe') {
        recoilOffset = 0.26;
        if (!rockGroup.visible) {
          p.onToast('Mining Rock is respawning...');
          return;
        }
        if (!isNearRock()) {
          if (isNearTree()) p.onToast('Equip Stone Axe [1] to chop the Tree!');
          else p.onToast('Walk closer to the Mining Rock to mine ores!');
          return;
        }
        playMineSound();
        rockHP -= 34;
        const depleted = rockHP <= 0;
        _sparkOrigin.copy(rockGroup.position).setY(1.1);
        spawnSparks(_sparkOrigin, 0x38bdf8, 8);
        if (depleted) {
          rockGroup.visible = false;
          rockRespawnAt = performance.now() + 2000;
        }
        p.onMineRock(depleted);
      } else if (w.isMelee) {
        const now = performance.now();
        const eff = getEffectiveWeaponStats(w, p.manorLv);
        if (now - lastShot < eff.effectiveRate) return;
        lastShot = now;
        recoilOffset = 0.32;
        playChopSound();
        camera.getWorldPosition(_rayOrigin);
        camera.getWorldQuaternion(_worldQuat);
        _baseDir.set(0, 0, -1).applyQuaternion(_worldQuat);
        _raycaster.set(_rayOrigin, _baseDir);
        _raycaster.far = 4.2;
        const hits = _raycaster.intersectObjects(targetHitMeshes, false);
        if (hits.length > 0) {
          const hit = hits[0];
          const isHead = hit.object.userData.targetZone === 'head';
          const isCrit = isHead || Math.random() * 100 < eff.critChance;
          const dmg = Math.round(eff.perPelletDmg * (isHead ? 1.65 : isCrit ? 1.45 : 1));
          spawnSparks(hit.point, isHead ? 0xfacc15 : eff.tracerHex, 7);
          dummyHitTilt = Math.max(-0.45, dummyHitTilt - 0.25);
          p.onHitTarget(dmg, isCrit, isHead);
        }
      } else {
        const now = performance.now();
        const eff = getEffectiveWeaponStats(w, p.manorLv);
        if (now - lastShot < eff.effectiveRate) return;
        const shotAllowed = p.onConsumeShot();
        if (!shotAllowed) return;

        lastShot = now;
        recoilOffset = 0.14;
        (muzzleFlash.material as THREE.MeshBasicMaterial).color.setHex(eff.tracerHex);
        muzzleFlash.visible = w.type !== 'Bow';
        window.setTimeout(() => {
          muzzleFlash.visible = false;
        }, 55);
        playGunshot(
          w.type === 'Shotgun' || w.type === 'Sniper' || w.type === 'Heavy / Evo',
        );

        const pellets = w.pellets || 1;
        camera.getWorldPosition(_rayOrigin);
        camera.getWorldQuaternion(_worldQuat);
        _baseDir.set(0, 0, -1).applyQuaternion(_worldQuat);

        let targetDmgTotal = 0;
        let anyCrit = false;
        let anyHeadshot = false;

        for (let i = 0; i < pellets; i++) {
          const dir = _baseDir.clone();
          dir.x += (Math.random() - 0.5) * eff.effectiveSpread;
          dir.y += (Math.random() - 0.5) * eff.effectiveSpread;
          dir.normalize();
          spawnTracer(dir, eff.tracerHex);

          _raycaster.set(_rayOrigin, dir);
          _raycaster.far = 45;
          const hits = _raycaster.intersectObjects(targetHitMeshes, false);
          if (hits.length > 0) {
            const hit = hits[0];
            const isHead = hit.object.userData.targetZone === 'head';
            const isCrit = isHead || Math.random() * 100 < eff.critChance;
            const dmg = Math.round(eff.perPelletDmg * (isHead ? 1.8 : isCrit ? 1.5 : 1));
            targetDmgTotal += dmg;
            if (isCrit) anyCrit = true;
            if (isHead) anyHeadshot = true;
            spawnSparks(hit.point, isHead ? 0xfacc15 : eff.tracerHex, 5);
          }
        }

        if (targetDmgTotal > 0) {
          dummyHitTilt = Math.max(-0.45, dummyHitTilt - 0.22);
          p.onHitTarget(targetDmgTotal, anyCrit, anyHeadshot);
        }
      }
    };

    const canvas = renderer.domElement;

    const onMouseDown = (e: MouseEvent) => {
      if (propsRef.current.modalOpen) return;
      ensureAudio();
      if (e.button === 2) {
        rightDragging = true;
        return;
      }
      if (document.pointerLockElement !== canvas) {
        try {
          canvas.requestPointerLock();
        } catch {
          // fallback right-drag always works
        }
      }
      if (e.button === 0) {
        leftMouseDown = true;
        handlePrimaryAction();
      }
    };

    const onMouseUp = (e: MouseEvent) => {
      if (e.button === 2) rightDragging = false;
      if (e.button === 0) leftMouseDown = false;
    };

    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    const onMouseMove = (e: MouseEvent) => {
      if (propsRef.current.modalOpen) return;
      if (document.pointerLockElement === canvas || rightDragging) {
        yaw -= e.movementX * 0.0022;
        pitch -= e.movementY * 0.0022;
        pitch = Math.max(-1.4, Math.min(1.4, pitch));
        playerRig.rotation.y = yaw;
        camera.rotation.x = pitch;
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      const activeTag = document.activeElement ? document.activeElement.tagName : '';

      if (code === 'Escape') {
        propsRef.current.onCloseModals();
        return;
      }
      if (activeTag === 'INPUT') return;

      const p = propsRef.current;
      if (!e.repeat) {
        if (code === 'KeyE') {
          if (p.modalOpen) p.onCloseModals();
          else if (isNearBench() && !isNearShop()) p.onOpenModal('bench');
          else if (isNearShop()) p.onOpenModal('shop');
          else if (isNearManor()) p.onOpenModal('profile');
          else p.onToast('Walk closer to the Trade Shop, Workbench, or Manor!');
          return;
        }
        if (code === 'KeyC') {
          if (p.modalOpen) p.onCloseModals();
          else if (isNearBench()) p.onOpenModal('bench');
          else p.onToast('Walk closer to the center Gear Workstation [C]!');
          return;
        }
        if (code === 'KeyB') {
          if (p.modalOpen) p.onCloseModals();
          else p.onOpenModal('bag');
          return;
        }
        if (code === 'KeyU') {
          if (p.modalOpen) p.onCloseModals();
          else p.onOpenModal('upgrade');
          return;
        }
        if (code === 'KeyP' || code === 'KeyM') {
          if (p.modalOpen) p.onCloseModals();
          else p.onOpenModal('profile');
          return;
        }
        if (code === 'KeyF' && !p.modalOpen && isNearBush() && bushGroup.visible) {
          harvestBush();
          return;
        }
        if (code === 'KeyR' && !p.modalOpen) {
          p.onReload();
        }
        if (code.startsWith('Digit') && !p.modalOpen) {
          const idx = parseInt(code.replace('Digit', ''), 10) - 1;
          p.onSelectSlot(idx);
        }
      }

      if (!p.modalOpen) {
        keys[code] = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };

    const onVisibility = () => {
      if (document.hidden) clearInputs();
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => setContextLost(false);

    canvas.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    canvas.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearInputs);
    document.addEventListener('visibilitychange', onVisibility);
    document.addEventListener('pointerlockchange', clearInputs);
    window.addEventListener('resize', onResize);
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    let frameId = 0;
    let disposed = false;
    let prevTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const stateVal = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (stateVal === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;

      if (!treeGroup.visible && now >= treeRespawnAt) {
        treeGroup.visible = true;
        treeHP = 100;
      }
      if (!rockGroup.visible && now >= rockRespawnAt) {
        rockGroup.visible = true;
        rockHP = 100;
      }
      if (!bushGroup.visible && now >= bushRespawnAt) {
        bushGroup.visible = true;
        bushHP = 100;
      }

      const p = propsRef.current;
      if (!p.modalOpen && leftMouseDown) {
        const w = p.equippedWeapon;
        if (w.mag && (w.rate || 200) <= 160) {
          handlePrimaryAction();
        }
      }

      if (!p.modalOpen) {
        _moveVec.set(0, 0, 0);
        if (keys['KeyW'] || keys['ArrowUp']) _moveVec.z -= 1;
        if (keys['KeyS'] || keys['ArrowDown']) _moveVec.z += 1;
        if (keys['KeyA'] || keys['ArrowLeft']) _moveVec.x -= 1;
        if (keys['KeyD'] || keys['ArrowRight']) _moveVec.x += 1;

        if (_moveVec.lengthSq() > 0) {
          _moveVec.normalize().applyAxisAngle(_upAxis, yaw);
          playerRig.position.addScaledVector(_moveVec, 7.5 * dt);
        }

        if (keys['Space'] && isGrounded) {
          velocityY = 6.5;
          isGrounded = false;
        }
        velocityY -= 18 * dt;
        playerRig.position.y += velocityY * dt;
        if (playerRig.position.y <= 1.7) {
          playerRig.position.y = 1.7;
          velocityY = 0;
          isGrounded = true;
        }

        const distFromCenter = Math.hypot(playerRig.position.x, playerRig.position.z);
        if (distFromCenter > 16.0) {
          const ratio = 16.0 / distFromCenter;
          playerRig.position.x *= ratio;
          playerRig.position.z *= ratio;
        }
      }

      recoilOffset = THREE.MathUtils.damp(recoilOffset, 0, 14, dt);
      dummyHitTilt = THREE.MathUtils.damp(dummyHitTilt, 0, 9, dt);
      dummyPivot.rotation.x = dummyHitTilt;
      viewGroup.position.z = -0.52 + recoilOffset;
      viewGroup.rotation.x = recoilOffset * 1.2;

      for (let i = tracers.length - 1; i >= 0; i--) {
        const t = tracers[i];
        t.mesh.position.addScaledVector(t.vel, dt);
        t.life -= dt;
        if (t.mesh.position.y <= 0.15) {
          _sparkOrigin.copy(t.mesh.position).setY(0.2);
          spawnSparks(_sparkOrigin, t.color, 4);
          scene.remove(t.mesh);
          tracers.splice(i, 1);
        } else if (t.life <= 0) {
          scene.remove(t.mesh);
          tracers.splice(i, 1);
        }
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.vel.y -= 14 * dt;
        s.mesh.position.addScaledVector(s.vel, dt);
        s.life -= dt;
        if (s.life <= 0) {
          scene.remove(s.mesh);
          sparks.splice(i, 1);
        }
      }

      let nextPrompt = '';
      if (!p.modalOpen && isNearBench()) {
        nextPrompt = 'Press [C] to Open Gear Workstation (Crafting Workbench)';
      } else if (!p.modalOpen && isNearShop()) {
        nextPrompt = 'Press [E] to Open Trade Shop';
      } else if (!p.modalOpen && isNearManor()) {
        nextPrompt = `Press [M] or [E] to Upgrade Manor (Lv.${p.manorLv})`;
      } else if (!p.modalOpen && isNearBush() && bushGroup.visible) {
        nextPrompt = `Hemp Bush (${bushHP}%) — Press [F] or Left-Click to Harvest`;
      } else if (!p.modalOpen && isNearRock() && rockGroup.visible) {
        nextPrompt = `Mining Rock (${rockHP}%) — Equip Stone Pickaxe [2] & Left-Click to Mine`;
      } else if (!p.modalOpen && isNearTree() && treeGroup.visible) {
        nextPrompt = `Tree (${treeHP}%) — Equip Stone Axe [1] & Left-Click to Chop`;
      }

      if (nextPrompt !== lastPrompt) {
        lastPrompt = nextPrompt;
        p.onPromptChange(nextPrompt || null);
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);

      canvas.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      canvas.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearInputs);
      document.removeEventListener('visibilitychange', onVisibility);
      document.removeEventListener('pointerlockchange', clearInputs);
      window.removeEventListener('resize', onResize);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      envTex.dispose();
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-full">
      <div ref={mountRef} className="w-full h-full" />
      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-950/90 text-slate-200 z-40">
          <p className="text-sm font-medium">3D graphics context paused — restoring island viewport...</p>
        </div>
      )}
    </div>
  );
};
