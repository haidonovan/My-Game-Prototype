import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  EDITION_INFO,
  OPERATION_CHAPTER,
  OPERATION_FALL_FOREST,
  ZOMBIE_STATS,
  generateHordeWave,
  getEffectiveWeaponStats,
  rollZombieCrateDrop,
} from '../data/gameData';
import {
  FiringMode,
  HordeHudState,
  ModalType,
  OperationDifficulty,
  OperationHudState,
  OwnedWeapon,
  ZombieKind,
} from '../types/game';
import { getWeaponFullStats } from '../data/weaponCatalogue';
import { soundEngine } from '../utils/soundEngine';
import { createProceduralTextures } from '../three/proceduralTextures';
import { resolveWeaponViewModel } from '../three/weaponModelRegistry';
import { buildFallForestEnvironment3D } from '../three/fallForestBuilder';
import {
  BROKEN_BRIDGE_HALF_LEN,
  BROKEN_BRIDGE_HALF_W,
  BROKEN_BRIDGE_X,
  BROKEN_BRIDGE_Z,
  FALL_FOREST_PLAYABLE_RADIUS,
  LANDMARKS,
  NORTH_BRIDGE_HALF_LEN,
  NORTH_BRIDGE_HALF_W,
  NORTH_BRIDGE_X,
  NORTH_BRIDGE_Z,
  getWalkableHeight,
  isInRiver,
} from '../three/fallForestLayout';
import {
  buildDrone3D,
  buildGeneratorCore3D,
  buildHelipad3D,
  buildHempBush3D,
  buildLootCrate3D,
  buildMiningRock3D,
  buildShop3D,
  buildTargetDummy3D,
  buildTree3D,
  buildWorkbench3D,
  buildZombie3D,
  populateManorGroup3D,
} from '../three/worldModels';
import {
  FALL_FOREST_GATHER_SPOTS,
  FALL_FOREST_PATROL_SPOTS,
  FALL_FOREST_WILDLIFE_SPOTS,
  GATHER_NODE_DEFS,
  GatherNodeKind,
  OPERATION_DIFFICULTIES,
  WILDLIFE_STATS,
  WildlifeKind,
  rollWildlifeDrop,
} from '../data/fallForestData';
import { buildWildlife3D } from '../three/wildlifeModels';

interface IslandCanvasProps {
  equippedWeapon: OwnedWeapon;
  manorLv: number;
  modalOpen: boolean;
  reserveAmmo: number;
  operationStage: number | null;
  operationChapterId: string;
  operationDifficulty?: OperationDifficulty;
  operationsCleared: number;
  hordeWave: number | null;
  coreHpRatio: number;
  gearDmgMult: number;
  gearCritBonus: number;
  moveSpeedMult: number;
  jumpBonus: number;
  hasJetpack: boolean;
  droneDps: number;
  droneColor: string;
  onChopTree: (felled: boolean) => void;
  onMineRock: (depleted: boolean) => void;
  onHarvestBush: (depleted: boolean) => void;
  onHitTarget: (damage: number, isCrit: boolean, isHeadshot: boolean) => void;
  onHitZombie: (damage: number, isCrit: boolean, isHeadshot: boolean) => void;
  onZombieKilled: (kind: ZombieKind) => void;
  onPickupCrate: (drop: { nd: number; gb: number; ammo: number; itemId: string; qty: number }) => void;
  onStageCleared: (stage: number) => void;
  onHordeWaveCleared: (wave: number) => void;
  onPlayerDamaged: (damage: number) => void;
  onCoreDamaged: (damage: number) => void;
  onOperationHudUpdate: (hud: OperationHudState | null) => void;
  onHordeHudUpdate: (hud: HordeHudState | null) => void;
  onHealPlayer: () => void;
  onRepairCore: () => void;
  onConsumeShot: () => boolean;
  onOpenModal: (modal: ModalType) => void;
  onCloseModals: () => void;
  onReload: () => void;
  onSelectSlot: (idx: number) => void;
  onFiringModeChange?: (mode: FiringMode) => void;
  onReloadProgress?: (ratio: number | null) => void;
  onAdsChange?: (ads: boolean) => void;
  onGatherNode?: (kind: GatherNodeKind, depleted: boolean) => void;
  onWildlifeKilled?: (kind: WildlifeKind) => void;
  extractReady?: boolean;
  onExtractOperation?: () => void;
  onChestOpened?: (chestId: string) => void;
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
const _camWorldPos = new THREE.Vector3();
const _zombieMoveDir = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _sparkLookTarget = new THREE.Vector3();
const _splashOrigin = new THREE.Vector3();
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

export const IslandCanvas: React.FC<IslandCanvasProps> = ({
  equippedWeapon,
  manorLv,
  modalOpen,
  reserveAmmo,
  operationStage,
  operationChapterId,
  operationDifficulty = 'normal',
  operationsCleared,
  hordeWave,
  coreHpRatio,
  gearDmgMult,
  gearCritBonus,
  moveSpeedMult,
  jumpBonus,
  hasJetpack,
  droneDps,
  droneColor,
  onChopTree,
  onMineRock,
  onHarvestBush,
  onHitTarget,
  onHitZombie,
  onZombieKilled,
  onPickupCrate,
  onStageCleared,
  onHordeWaveCleared,
  onPlayerDamaged,
  onCoreDamaged,
  onOperationHudUpdate,
  onHordeHudUpdate,
  onHealPlayer,
  onRepairCore,
  onConsumeShot,
  onOpenModal,
  onCloseModals,
  onReload,
  onSelectSlot,
  onFiringModeChange,
  onReloadProgress,
  onAdsChange,
  onGatherNode,
  onWildlifeKilled,
  extractReady,
  onExtractOperation,
  onChestOpened,
  onToast,
  onPromptChange,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const dmgLayerRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // Store latest props in refs so the Three.js mount effect never tears down
  const propsRef = useRef({
    equippedWeapon,
    manorLv,
    modalOpen,
    reserveAmmo,
    operationStage,
    operationChapterId,
    operationDifficulty,
    operationsCleared,
    hordeWave,
    coreHpRatio,
    gearDmgMult,
    gearCritBonus,
    moveSpeedMult,
    jumpBonus,
    hasJetpack,
    droneDps,
    droneColor,
    onChopTree,
    onMineRock,
    onHarvestBush,
    onHitTarget,
    onHitZombie,
    onZombieKilled,
    onPickupCrate,
    onStageCleared,
    onHordeWaveCleared,
    onPlayerDamaged,
    onCoreDamaged,
    onOperationHudUpdate,
    onHordeHudUpdate,
    onHealPlayer,
    onRepairCore,
    onConsumeShot,
    onOpenModal,
    onCloseModals,
    onReload,
    onSelectSlot,
    onFiringModeChange,
    onReloadProgress,
    onAdsChange,
    onGatherNode,
    onWildlifeKilled,
    extractReady,
    onExtractOperation,
    onChestOpened,
    onToast,
    onPromptChange,
  });
  propsRef.current = {
    equippedWeapon,
    manorLv,
    modalOpen,
    reserveAmmo,
    operationStage,
    operationChapterId,
    operationDifficulty,
    operationsCleared,
    hordeWave,
    coreHpRatio,
    gearDmgMult,
    gearCritBonus,
    moveSpeedMult,
    jumpBonus,
    hasJetpack,
    droneDps,
    droneColor,
    onChopTree,
    onMineRock,
    onHarvestBush,
    onHitTarget,
    onHitZombie,
    onZombieKilled,
    onPickupCrate,
    onStageCleared,
    onHordeWaveCleared,
    onPlayerDamaged,
    onCoreDamaged,
    onOperationHudUpdate,
    onHordeHudUpdate,
    onHealPlayer,
    onRepairCore,
    onConsumeShot,
    onOpenModal,
    onCloseModals,
    onReload,
    onSelectSlot,
    onFiringModeChange,
    onReloadProgress,
    onAdsChange,
    onGatherNode,
    onWildlifeKilled,
    extractReady,
    onExtractOperation,
    onChestOpened,
    onToast,
    onPromptChange,
  };

  const viewModelRebuildRef = useRef<((w: OwnedWeapon) => void) | null>(null);
  const manorRebuildRef = useRef<((lv: number) => void) | null>(null);
  const syncCombatStateRef = useRef<((opStage: number | null, hWave: number | null) => void) | null>(null);
  const clearInputsRef = useRef<(() => void) | null>(null);
  const onWeaponSwitchedRef = useRef<((w: OwnedWeapon) => void) | null>(null);

  useEffect(() => {
    viewModelRebuildRef.current?.(equippedWeapon);
    onWeaponSwitchedRef.current?.(equippedWeapon);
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
    syncCombatStateRef.current?.(operationStage, hordeWave);
    soundEngine.setMusicCombatMode(operationStage !== null || hordeWave !== null);
  }, [operationStage, hordeWave]);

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
    scene.background = new THREE.Color(0xa6bcb6);
    scene.fog = new THREE.Fog(0xa6bcb6, 30, 138);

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

    // Warm/cool misty Fall Forest outdoor rig
    const hemiLight = new THREE.HemisphereLight(0xe2ebe8, 0x4d5b34, 0.88);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xfff3d6, 1.22);
    dirLight.position.set(26, 38, 20);
    dirLight.castShadow = !isSoftwareGl;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.left = -38;
    dirLight.shadow.camera.right = 38;
    dirLight.shadow.camera.top = 38;
    dirLight.shadow.camera.bottom = -38;
    dirLight.shadow.bias = -0.0005;
    dirLight.shadow.normalBias = 0.02;
    scene.add(dirLight);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const textures = createProceduralTextures(maxAnisotropy);

    // Unified LifeAfter Fall Forest Environment (Terrain, River, Roads, Bridges, Cabins, Cave, Watchtower, Flora & Chests)
    const fallForest = buildFallForestEnvironment3D(textures, maxAnisotropy);
    scene.add(fallForest.group);
    const leafPosAttr = fallForest.leafPoints.geometry.attributes.position as THREE.BufferAttribute;

    const getNearbyChest = (maxDist = 3.0) => {
      for (let i = 0; i < fallForest.chests.length; i++) {
        const c = fallForest.chests[i];
        if (c.opened) continue;
        const d = Math.hypot(playerRig.position.x - c.def.x, playerRig.position.z - c.def.z);
        if (d < maxDist) return c;
      }
      return null;
    };

    const openChest = (chest: (typeof fallForest.chests)[number]) => {
      if (chest.opened) return;
      chest.opened = true;
      chest.lid.rotation.x = -1.1;
      chest.lid.position.y = 0.68;
      chest.lid.position.z = -0.22;
      chest.beacon.visible = false;
      chest.marker.visible = false;
      soundEngine.playCoin();
      propsRef.current.onPickupCrate(chest.def.drop);
      propsRef.current.onChestOpened?.(chest.def.id);
      propsRef.current.onToast(`Found ${chest.def.chestTitle} — ${chest.def.landmarkName}!`);
    };

    const getNearbyLandmarkLabel = () => {
      const px = playerRig.position.x;
      const pz = playerRig.position.z;
      const list = [
        LANDMARKS.hiddenCave,
        LANDMARKS.brokenBridge,
        LANDMARKS.northBridge,
        LANDMARKS.loggerCamp,
        LANDMARKS.riverCabin,
        LANDMARKS.overlookCabin,
        LANDMARKS.watchtower,
        LANDMARKS.southGrotto,
        LANDMARKS.caravanTent,
      ];
      for (let i = 0; i < list.length; i++) {
        const lm = list[i];
        if (Math.hypot(px - lm.x, pz - lm.z) < lm.radius + 1.8) {
          return lm.label;
        }
      }
      return '';
    };

    // 1) THE ONE PINE TREE
    const treeGroup = buildTree3D(textures);
    treeGroup.position.set(-8.2, 0.2, -1.8);
    scene.add(treeGroup);
    let treeHP = 100;
    let treeRespawnAt = 0;

    // 2) THE ONE MINING ROCK
    const rockGroup = buildMiningRock3D(textures);
    rockGroup.position.set(-5.2, 0.2, -7.2);
    scene.add(rockGroup);
    let rockHP = 100;
    let rockRespawnAt = 0;

    // 3) THE ONE HEMP BUSH
    const bushGroup = buildHempBush3D(textures);
    bushGroup.position.set(5.4, 0.2, 2.0);
    scene.add(bushGroup);
    let bushHP = 100;
    let bushRespawnAt = 0;

    // 4) GEAR WORKSTATION / CRAFTING WORKBENCH
    const benchGroup = buildWorkbench3D(textures, maxAnisotropy);
    benchGroup.position.set(0.5, 0.2, -7.2);
    scene.add(benchGroup);

    // 5) TRADE SHOP PAVILION & NPC TRADER
    const shopGroup = buildShop3D(textures, maxAnisotropy);
    shopGroup.position.set(8.2, 0.2, -3.8);
    shopGroup.rotation.y = -0.55;
    scene.add(shopGroup);

    // 6) TACTICAL TARGET DUMMY (For Combat Mastery & Gun Upgrade Damage Testing)
    const {
      group: targetGroup,
      dummyPivot,
      targetHitMeshes,
    } = buildTargetDummy3D(textures, maxAnisotropy);
    targetGroup.position.set(4.8, 0.2, -10.8);
    scene.add(targetGroup);
    let dummyHitTilt = 0;

    // 7) EVOLVING MANOR OUTPOST CABIN / CITADEL
    const manorGroup = new THREE.Group();
    manorGroup.position.set(-7.6, 0.2, 6.2);
    manorGroup.rotation.y = 0.72;
    scene.add(manorGroup);

    const rebuildManor3D = (lv: number) => {
      populateManorGroup3D(manorGroup, lv, textures, maxAnisotropy);
    };

    manorRebuildRef.current = rebuildManor3D;
    rebuildManor3D(propsRef.current.manorLv);

    // 8) HELIPAD / STORY AREA OPERATION RADIO BEACON
    const {
      group: opGroup,
      opBeacon,
      radarDish,
    } = buildHelipad3D(textures, maxAnisotropy);
    opGroup.position.set(7.6, 0.2, 6.4);
    opGroup.rotation.y = -0.68;
    scene.add(opGroup);

    // 8A) HELIPAD EXTRACTION BEACON (Active during Fall Forest Operation Extraction phase)
    const extractBeaconGroup = new THREE.Group();
    extractBeaconGroup.position.set(7.6, 0.35, 6.4);
    const extractPillar = new THREE.Mesh(
      new THREE.CylinderGeometry(1.4, 1.9, 12, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.26,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    extractPillar.position.y = 6.0;
    const extractRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.2, 0.1, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0x10b981 }),
    );
    extractRing.rotation.x = Math.PI / 2;
    extractRing.position.y = 0.08;
    extractBeaconGroup.add(extractPillar, extractRing);
    extractBeaconGroup.visible = false;
    scene.add(extractBeaconGroup);

    // 8C) FALL FOREST INTERACTIVE GATHERABLE NODES (Trees, Ore Veins, Hemp, Berries, Mushrooms)
    interface ForestNodeEntity {
      id: string;
      kind: GatherNodeKind;
      group: THREE.Group;
      hp: number;
      maxHp: number;
      respawnAt: number;
    }
    const forestNodes: ForestNodeEntity[] = [];
    const buildSmallForageGroup = (kind: GatherNodeKind): THREE.Group => {
      const g = new THREE.Group();
      if (kind === 'berry_bush') {
        const bush = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.62, 1),
          new THREE.MeshStandardMaterial({ color: 0x2f5e32, roughness: 0.92 }),
        );
        bush.position.y = 0.45;
        bush.castShadow = true;
        g.add(bush);
        const berryMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.4 });
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2;
          const b = new THREE.Mesh(new THREE.SphereGeometry(0.085, 6, 6), berryMat);
          b.position.set(Math.cos(ang) * 0.48, 0.56 + (i % 2) * 0.14, Math.sin(ang) * 0.48);
          g.add(b);
        }
      } else {
        const stemMat = new THREE.MeshStandardMaterial({ color: 0xe7dfd1, roughness: 0.85 });
        const capMat = new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.7 });
        [
          [0, 0, 1.0],
          [0.34, 0.2, 0.72],
          [-0.28, 0.26, 0.8],
        ].forEach(([mx, mz, ms]) => {
          const stem = new THREE.Mesh(
            new THREE.CylinderGeometry(0.07 * ms, 0.1 * ms, 0.36 * ms, 7),
            stemMat,
          );
          stem.position.set(mx, 0.18 * ms, mz);
          const cap = new THREE.Mesh(
            new THREE.ConeGeometry(0.28 * ms, 0.24 * ms, 9),
            capMat,
          );
          cap.position.set(mx, 0.42 * ms, mz);
          g.add(stem, cap);
        });
      }
      return g;
    };

    FALL_FOREST_GATHER_SPOTS.forEach((spot) => {
      const def = GATHER_NODE_DEFS[spot.kind];
      let grp: THREE.Group;
      if (spot.kind === 'cypress_tree' || spot.kind === 'birch_tree') {
        grp = buildTree3D(textures);
      } else if (spot.kind === 'iron_vein' || spot.kind === 'tin_vein') {
        grp = buildMiningRock3D(textures);
      } else if (spot.kind === 'wild_hemp') {
        grp = buildHempBush3D(textures);
      } else {
        grp = buildSmallForageGroup(spot.kind);
      }
      const s = spot.scale ?? 1;
      grp.scale.setScalar(s);
      grp.position.set(spot.x, getWalkableHeight(spot.x, spot.z), spot.z);
      scene.add(grp);
      forestNodes.push({
        id: spot.id,
        kind: spot.kind,
        group: grp,
        hp: def.maxHp,
        maxHp: def.maxHp,
        respawnAt: 0,
      });
    });

    // 8D) FALL FOREST WILDLIFE & AMBIENT INFECTED PATROLS
    interface WildlifeEntity {
      id: number;
      spotId: string;
      kind: WildlifeKind;
      name: string;
      group: THREE.Group;
      body: THREE.Mesh;
      head: THREE.Mesh;
      legs: THREE.Mesh[];
      hpBar: THREE.Group;
      hpFill: THREE.Mesh;
      hp: number;
      maxHp: number;
      homeX: number;
      homeZ: number;
      wanderAngle: number;
      wanderTimer: number;
      nextAttackAt: number;
      flashUntil: number;
      baseBodyHex: number;
      baseHeadHex: number;
      respawnAt: number;
      alive: boolean;
      provoked: boolean;
    }
    interface AmbientPatrolEntity {
      id: number;
      spotId: string;
      kind: ZombieKind;
      group: THREE.Group;
      torso: THREE.Mesh;
      head: THREE.Mesh;
      armL: THREE.Mesh;
      armR: THREE.Mesh;
      legL: THREE.Mesh;
      legR: THREE.Mesh;
      hpBar: THREE.Group;
      hpFill: THREE.Mesh;
      hp: number;
      maxHp: number;
      speed: number;
      dmg: number;
      homeX: number;
      homeZ: number;
      wanderAngle: number;
      wanderTimer: number;
      nextAttackAt: number;
      flashUntil: number;
      baseBodyHex: number;
      baseHeadHex: number;
      respawnAt: number;
      alive: boolean;
    }
    let nextWildlifeId = 1;
    const wildlifeEntities: WildlifeEntity[] = [];
    const wildlifeHitMeshes: THREE.Object3D[] = [];
    const ambientPatrols: AmbientPatrolEntity[] = [];
    const patrolHitMeshes: THREE.Object3D[] = [];

    FALL_FOREST_WILDLIFE_SPOTS.forEach((spot) => {
      const def = WILDLIFE_STATS[spot.kind];
      const wid = nextWildlifeId++;
      const rig = buildWildlife3D(wid, spot.kind, textures);
      rig.group.position.set(spot.x, getWalkableHeight(spot.x, spot.z), spot.z);
      scene.add(rig.group);
      wildlifeHitMeshes.push(rig.body, rig.head);
      wildlifeEntities.push({
        id: wid,
        spotId: spot.id,
        kind: spot.kind,
        name: def.name,
        group: rig.group,
        body: rig.body,
        head: rig.head,
        legs: rig.legs,
        hpBar: rig.hpBar,
        hpFill: rig.hpFill,
        hp: def.hp,
        maxHp: def.hp,
        homeX: spot.x,
        homeZ: spot.z,
        wanderAngle: Math.random() * Math.PI * 2,
        wanderTimer: 2 + Math.random() * 3,
        nextAttackAt: 0,
        flashUntil: 0,
        baseBodyHex: rig.baseBodyHex,
        baseHeadHex: rig.baseHeadHex,
        respawnAt: 0,
        alive: true,
        provoked: false,
      });
    });

    let nextPatrolId = 5000;
    FALL_FOREST_PATROL_SPOTS.forEach((spot) => {
      const st = ZOMBIE_STATS[spot.kind];
      const pid = nextPatrolId++;
      const zRig = buildZombie3D(pid, spot.kind, st.scale, st.bodyHex, st.eyeHex, textures);
      zRig.torso.userData.patrolId = pid;
      zRig.head.userData.patrolId = pid;
      delete zRig.torso.userData.zombieId;
      delete zRig.head.userData.zombieId;
      zRig.group.position.set(spot.x, getWalkableHeight(spot.x, spot.z), spot.z);
      scene.add(zRig.group);
      patrolHitMeshes.push(zRig.torso, zRig.head);
      ambientPatrols.push({
        id: pid,
        spotId: spot.id,
        kind: spot.kind,
        group: zRig.group,
        torso: zRig.torso,
        head: zRig.head,
        armL: zRig.armL,
        armR: zRig.armR,
        legL: zRig.legL,
        legR: zRig.legR,
        hpBar: zRig.hpBar,
        hpFill: zRig.hpFill,
        hp: st.hp,
        maxHp: st.hp,
        speed: st.speed,
        dmg: st.dmg,
        homeX: spot.x,
        homeZ: spot.z,
        wanderAngle: Math.random() * Math.PI * 2,
        wanderTimer: 2 + Math.random() * 3,
        nextAttackAt: 0,
        flashUntil: 0,
        baseBodyHex: st.bodyHex,
        baseHeadHex: zRig.baseHeadHex,
        respawnAt: 0,
        alive: true,
      });
    });

    // 8B) CENTRAL OUTPOST GENERATOR CORE (Horde Defense Objective)
    const {
      group: coreGroup,
      coreCrystal,
      coreCrystalMat,
      coreRing,
      coreRingMat,
    } = buildGeneratorCore3D(textures, maxAnisotropy);
    coreGroup.position.set(0, 0.2, 0);
    scene.add(coreGroup);

    // Outpost surrounding details are now unified inside buildFallForestEnvironment3D

    // 9) STORY OPERATION & INFECTED HORDE ZOMBIES + LOOT CRATES
    interface ZombieEntity {
      id: number;
      kind: ZombieKind;
      name: string;
      group: THREE.Group;
      torso: THREE.Mesh;
      head: THREE.Mesh;
      armL: THREE.Mesh;
      armR: THREE.Mesh;
      legL: THREE.Mesh;
      legR: THREE.Mesh;
      hpBar: THREE.Group;
      hpFill: THREE.Mesh;
      hp: number;
      maxHp: number;
      speed: number;
      dmg: number;
      scale: number;
      role: 'core' | 'player';
      aggroUntil: number;
      nextAttackAt: number;
      flashUntil: number;
      baseBodyHex: number;
      baseHeadHex: number;
    }

    interface LootCrateEntity {
      group: THREE.Group;
      drop: { nd: number; gb: number; ammo: number; itemId: string; qty: number };
    }

    let nextZombieId = 1;
    const activeZombies: ZombieEntity[] = [];
    const zombieHitMeshes: THREE.Object3D[] = [];
    const lootCrates: LootCrateEntity[] = [];
    let stageTotalCount = 0;
    let stageClearedSent = false;
    let lastOpHudKey = '';
    let lastHordeHudKey = '';

    const disposeObjectTree = (root: THREE.Object3D) => {
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
    };

    const emitHudNow = (force = false) => {
      const stage = propsRef.current.operationStage;
      const hWave = propsRef.current.hordeWave;
      const boss = activeZombies.find((z) => z.kind === 'boss');

      if (stage === null) {
        if (force || lastOpHudKey !== 'null') {
          lastOpHudKey = 'null';
          propsRef.current.onOperationHudUpdate(null);
        }
      } else {
        const key = `${stage}|${activeZombies.length}|${stageTotalCount}|${boss ? boss.hp : 0}`;
        if (force || key !== lastOpHudKey) {
          lastOpHudKey = key;
          propsRef.current.onOperationHudUpdate({
            stage,
            aliveCount: activeZombies.length,
            totalCount: stageTotalCount,
            ...(boss
              ? {
                  bossName: boss.name,
                  bossHp: Math.max(0, Math.round(boss.hp)),
                  bossMaxHp: boss.maxHp,
                }
              : {}),
          });
        }
      }

      if (hWave === null) {
        if (force || lastHordeHudKey !== 'null') {
          lastHordeHudKey = 'null';
          propsRef.current.onHordeHudUpdate(null);
        }
      } else {
        const hKey = `${hWave}|${activeZombies.length}|${stageTotalCount}|${boss ? boss.hp : 0}`;
        if (force || hKey !== lastHordeHudKey) {
          lastHordeHudKey = hKey;
          propsRef.current.onHordeHudUpdate({
            wave: hWave,
            aliveCount: activeZombies.length,
            totalCount: stageTotalCount,
            isBossWave: hWave % 5 === 0,
            ...(boss
              ? {
                  bossName: boss.name,
                  bossHp: Math.max(0, Math.round(boss.hp)),
                  bossMaxHp: boss.maxHp,
                }
              : {}),
          });
        }
      }
    };

    const spawnLootCrate = (pos: THREE.Vector3, kind: ZombieKind) => {
      const drop = rollZombieCrateDrop(kind);
      const group = buildLootCrate3D(kind, textures);
      group.position.set(pos.x, 0.45, pos.z);
      scene.add(group);
      lootCrates.push({ group, drop });
    };

    const spawnZombie = (
      kind: ZombieKind,
      angle: number,
      radius: number,
      hpScale: number,
      speedScale = 1,
      dmgScale = 1,
      role: 'core' | 'player' = 'player',
    ) => {
      const stats = ZOMBIE_STATS[kind];
      const id = nextZombieId++;
      const s = stats.scale;
      const zRig = buildZombie3D(id, kind, s, stats.bodyHex, stats.eyeHex, textures);
      const zx = Math.cos(angle) * radius;
      const zz = Math.sin(angle) * radius;
      zRig.group.position.set(zx, getWalkableHeight(zx, zz), zz);

      scene.add(zRig.group);
      zombieHitMeshes.push(zRig.torso, zRig.head);

      const maxHp = Math.round(stats.hp * hpScale);
      activeZombies.push({
        id,
        kind,
        name: stats.name,
        group: zRig.group,
        torso: zRig.torso,
        head: zRig.head,
        armL: zRig.armL,
        armR: zRig.armR,
        legL: zRig.legL,
        legR: zRig.legR,
        hpBar: zRig.hpBar,
        hpFill: zRig.hpFill,
        hp: maxHp,
        maxHp,
        speed: stats.speed * speedScale,
        dmg: Math.max(4, Math.round(stats.dmg * dmgScale)),
        scale: s,
        role,
        aggroUntil: 0,
        nextAttackAt: 0,
        flashUntil: 0,
        baseBodyHex: stats.bodyHex,
        baseHeadHex: zRig.baseHeadHex,
      });
    };

    const syncCombatState = (opStage: number | null, hWave: number | null) => {
      while (activeZombies.length > 0) {
        const z = activeZombies.pop()!;
        scene.remove(z.group);
        disposeObjectTree(z.group);
      }
      zombieHitMeshes.length = 0;

      while (lootCrates.length > 0) {
        const c = lootCrates.pop()!;
        scene.remove(c.group);
        disposeObjectTree(c.group);
      }

      stageTotalCount = 0;
      stageClearedSent = false;

      if (opStage !== null) {
        const activeCh = propsRef.current.operationChapterId === 'fall_forest_adventure' ? OPERATION_FALL_FOREST : OPERATION_CHAPTER;
        const stageDef = activeCh.stages.find((st) => st.stage === opStage);
        if (stageDef) {
          const diff = OPERATION_DIFFICULTIES[propsRef.current.operationDifficulty || 'normal'];
          const hpScale = (1 + Math.min(3, propsRef.current.operationsCleared) * 0.12) * diff.hpMult;
          const spawnList: ZombieKind[] = [];
          stageDef.enemies.forEach((entry) => {
            for (let i = 0; i < entry.count; i++) spawnList.push(entry.kind);
          });
          stageTotalCount = spawnList.length;
          spawnList.forEach((kind, idx) => {
            const angle = (idx / Math.max(1, spawnList.length)) * Math.PI * 2 + Math.random() * 0.35;
            const radius = 11.8 + Math.random() * 3.0;
            spawnZombie(kind, angle, radius, hpScale, diff.speedMult, diff.dmgMult, 'player');
          });
        }
      } else if (hWave !== null) {
        const waveSpec = generateHordeWave(hWave);
        const spawnList: ZombieKind[] = [];
        waveSpec.enemies.forEach((entry) => {
          for (let i = 0; i < entry.count; i++) spawnList.push(entry.kind);
        });
        stageTotalCount = spawnList.length;
        spawnList.forEach((kind, idx) => {
          const angle = (idx / Math.max(1, spawnList.length)) * Math.PI * 2 + Math.random() * 0.35;
          const radius = 12.6 + Math.random() * 2.8;
          const role: 'core' | 'player' =
            kind === 'walker' || kind === 'armored' ? 'core' : 'player';
          spawnZombie(
            kind,
            angle,
            radius,
            waveSpec.hpMult,
            waveSpec.speedMult,
            waveSpec.dmgMult,
            role,
          );
        });
      }

      emitHudNow(true);
    };

    syncCombatStateRef.current = syncCombatState;
    if (propsRef.current.operationStage !== null || propsRef.current.hordeWave !== null) {
      syncCombatState(propsRef.current.operationStage, propsRef.current.hordeWave);
    }

    // First-person viewmodel
    const viewGroup = new THREE.Group();
    viewGroup.position.set(0.32, -0.26, -0.52);
    camera.add(viewGroup);

    const muzzleFlash = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xfef08a }),
    );
    muzzleFlash.position.set(0, 0.03, -0.68);
    muzzleFlash.visible = false;
    viewGroup.add(muzzleFlash);

    const rebuildViewModel = (w: OwnedWeapon) => {
      while (viewGroup.children.length > 1) {
        const old = viewGroup.children[1];
        viewGroup.remove(old);
        disposeObjectTree(old);
      }
      const { group: modelGroup, entry } = resolveWeaponViewModel(
        w,
        textures,
        (glbGroup, glbEntry) => {
          if (disposed || propsRef.current.equippedWeapon.id !== glbEntry.id) {
            disposeObjectTree(glbGroup);
            return;
          }
          while (viewGroup.children.length > 1) {
            const old = viewGroup.children[1];
            viewGroup.remove(old);
            disposeObjectTree(old);
          }
          muzzleFlash.position.set(...glbEntry.muzzleOffset);
          viewGroup.add(glbGroup);
        },
      );
      muzzleFlash.position.set(...entry.muzzleOffset);
      viewGroup.add(modelGroup);
    };
    viewModelRebuildRef.current = rebuildViewModel;
    rebuildViewModel(propsRef.current.equippedWeapon);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // 3D Tactical Drone Companion
    const { droneGroup, droneCoreMat, droneRotors } = buildDrone3D(textures);
    scene.add(droneGroup);

    // Tracers, animated hit sparks, impact flashes & floating damage numbers
    const tracers: { mesh: THREE.Mesh; vel: THREE.Vector3; life: number; color: number }[] = [];
    const sparks: {
      mesh: THREE.Mesh;
      mat: THREE.MeshBasicMaterial;
      vel: THREE.Vector3;
      life: number;
      maxLife: number;
    }[] = [];
    const impactFlashes: {
      mesh: THREE.Mesh;
      mat: THREE.MeshBasicMaterial;
      life: number;
      maxLife: number;
      targetScale: number;
    }[] = [];
    const floatingDamages: {
      el: HTMLSpanElement;
      worldPos: THREE.Vector3;
      velX: number;
      velY: number;
      velZ: number;
      life: number;
      maxLife: number;
      isCrit: boolean;
      isHead: boolean;
    }[] = [];

    const tracerGeo = new THREE.SphereGeometry(0.055, 6, 6);
    const sparkGeo = new THREE.BoxGeometry(0.036, 0.036, 0.24);
    const impactRingGeo = new THREE.RingGeometry(0.08, 0.145, 16);

    function spawnTracer(dir: THREE.Vector3, tracerColor: number) {
      const mat = new THREE.MeshBasicMaterial({ color: tracerColor });
      const mesh = new THREE.Mesh(tracerGeo, mat);
      mesh.position.copy(playerRig.position).addScaledVector(dir, 0.7);
      scene.add(mesh);
      tracers.push({ mesh, vel: dir.clone().multiplyScalar(92), life: 1.0, color: tracerColor });
    }

    function spawnTracerFrom(origin: THREE.Vector3, dir: THREE.Vector3, tracerColor: number) {
      const mat = new THREE.MeshBasicMaterial({ color: tracerColor });
      const mesh = new THREE.Mesh(tracerGeo, mat);
      mesh.position.copy(origin);
      scene.add(mesh);
      tracers.push({ mesh, vel: dir.clone().multiplyScalar(78), life: 0.75, color: tracerColor });
    }

    function spawnSparks(pos: THREE.Vector3, color: number, count: number, boost = 1) {
      for (let i = 0; i < count; i++) {
        const isCoreWhite = count >= 6 && i < Math.max(1, Math.floor(count * 0.28));
        const mat = new THREE.MeshBasicMaterial({
          color: isCoreWhite ? 0xffffff : color,
          transparent: true,
          opacity: 1,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const m = new THREE.Mesh(sparkGeo, mat);
        m.position.copy(pos);
        const theta = Math.random() * Math.PI * 2;
        const speed = (3.8 + Math.random() * 6.2) * boost;
        const vel = new THREE.Vector3(
          Math.cos(theta) * speed,
          (1.6 + Math.random() * 4.4) * boost,
          Math.sin(theta) * speed,
        );
        _sparkLookTarget.copy(m.position).add(vel);
        m.lookAt(_sparkLookTarget);
        scene.add(m);
        const maxLife = 0.26 + Math.random() * 0.2;
        sparks.push({
          mesh: m,
          mat,
          vel,
          life: maxLife,
          maxLife,
        });
      }

      if (count >= 5) {
        const ringMat = new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.92,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const ring = new THREE.Mesh(impactRingGeo, ringMat);
        ring.position.copy(pos);
        ring.quaternion.copy(camera.quaternion);
        scene.add(ring);
        impactFlashes.push({
          mesh: ring,
          mat: ringMat,
          life: 0.18,
          maxLife: 0.18,
          targetScale: boost > 1.15 ? 3.8 : 2.8,
        });
      }
    }

    function spawnFloatingDamage(
      worldPos: THREE.Vector3,
      dmg: number,
      isCrit: boolean,
      isHead: boolean,
      isSplash = false,
      customHex?: number,
    ) {
      const layer = dmgLayerRef.current;
      if (!layer || dmg <= 0) return;

      while (floatingDamages.length >= 36) {
        const oldest = floatingDamages.shift();
        oldest?.el.remove();
      }

      const el = document.createElement('span');
      el.style.position = 'absolute';
      el.style.left = '0';
      el.style.top = '0';
      el.style.pointerEvents = 'none';
      el.style.userSelect = 'none';
      el.style.whiteSpace = 'nowrap';
      el.style.fontFamily = '"Chakra Petch", ui-monospace, monospace';
      el.style.fontWeight = '800';
      el.style.lineHeight = '1';
      el.style.willChange = 'transform, opacity';
      el.style.textShadow =
        '0 2px 6px rgba(2, 6, 23, 0.96), 0 0 2px rgba(0, 0, 0, 0.98)';

      if (isHead) {
        el.textContent = `HEADSHOT ${dmg}!`;
        el.style.color = '#fde047';
        el.style.fontSize = '21px';
      } else if (isCrit) {
        el.textContent = `${dmg}!`;
        el.style.color = '#fb923c';
        el.style.fontSize = '19px';
      } else if (isSplash) {
        el.textContent = `-${dmg}`;
        el.style.color = '#f97316';
        el.style.fontSize = '15px';
      } else if (customHex !== undefined) {
        el.textContent = `${dmg}`;
        el.style.color = `#${customHex.toString(16).padStart(6, '0')}`;
        el.style.fontSize = '15px';
      } else {
        el.textContent = `${dmg}`;
        el.style.color = '#f8fafc';
        el.style.fontSize = '16px';
      }

      layer.appendChild(el);
      const maxLife = isHead || isCrit ? 0.92 : 0.76;
      const startPos = worldPos.clone();
      startPos.x += (Math.random() - 0.5) * 0.28;
      startPos.y += 0.22 + Math.random() * 0.16;
      startPos.z += (Math.random() - 0.5) * 0.28;

      floatingDamages.push({
        el,
        worldPos: startPos,
        velX: (Math.random() - 0.5) * 0.7,
        velY: isHead || isCrit ? 2.3 : 1.85,
        velZ: (Math.random() - 0.5) * 0.7,
        life: maxLife,
        maxLife,
        isCrit,
        isHead,
      });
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
    let recoilPitch = 0;
    let recoilYaw = 0;
    let reloadAnimTime = 0;
    let reloadDuration = 0.85;
    let isReloading = false;
    let lastReloadPct = -1;
    let switchAnimTime = 0;
    let lastWeaponId = propsRef.current.equippedWeapon.id;
    let adsActive = false;
    let adsToggle = false;
    let currentAdsReported = false;
    let rightMouseDown = false;
    let burstRemaining = 0;
    let nextBurstAt = 0;
    let activeFiringMode: FiringMode =
      propsRef.current.equippedWeapon.firingMode ||
      getWeaponFullStats(propsRef.current.equippedWeapon).defaultMode;
    let lastShot = 0;
    let lastPrompt = '';

    const cancelReload = () => {
      if (isReloading) {
        isReloading = false;
        reloadAnimTime = 0;
        if (lastReloadPct !== -1) {
          lastReloadPct = -1;
          propsRef.current.onReloadProgress?.(null);
        }
      }
    };

    const startReload = () => {
      const p = propsRef.current;
      const w = p.equippedWeapon;
      if (!w.mag || isReloading) return;
      const fullStats = getWeaponFullStats(w);
      const effMag = getEffectiveWeaponStats(w, p.manorLv).effectiveMag;
      if (w.ammo >= effMag) {
        p.onToast(`${w.name} magazine is full`);
        return;
      }
      if (p.reserveAmmo <= 0) {
        soundEngine.playDryFire();
        p.onToast('No reserve ammo — buy or craft an Ammo Box');
        return;
      }
      reloadDuration = Math.max(0.55, fullStats.reloadTime || 1.6);
      reloadAnimTime = reloadDuration;
      isReloading = true;
      adsToggle = false;
      burstRemaining = 0;
      soundEngine.playReload();
      p.onReloadProgress?.(0);
    };

    onWeaponSwitchedRef.current = (w: OwnedWeapon) => {
      if (w.id === lastWeaponId) return;
      lastWeaponId = w.id;
      cancelReload();
      burstRemaining = 0;
      adsToggle = false;
      switchAnimTime = 0.28;
      const fullStats = getWeaponFullStats(w);
      activeFiringMode = w.firingMode && fullStats.firingModes.includes(w.firingMode)
        ? w.firingMode
        : fullStats.defaultMode;
      propsRef.current.onFiringModeChange?.(activeFiringMode);
      soundEngine.playWeaponSwitch();
    };
    propsRef.current.onFiringModeChange?.(activeFiringMode);

    const clearInputs = () => {
      keys = {};
      rightDragging = false;
      rightMouseDown = false;
      leftMouseDown = false;
      burstRemaining = 0;
    };
    clearInputsRef.current = clearInputs;

    const distTo = (obj: THREE.Object3D) =>
      Math.hypot(playerRig.position.x - obj.position.x, playerRig.position.z - obj.position.z);
    const isNearShop = () => distTo(shopGroup) < 5.2;
    const isNearBench = () => distTo(benchGroup) < 4.5;
    const isNearManor = () => distTo(manorGroup) < 5.2;
    const isNearOp = () => distTo(opGroup) < 5.0;
    const isNearCore = () => distTo(coreGroup) < 4.8;
    const isNearTree = () => distTo(treeGroup) < 4.5;
    const isNearRock = () => distTo(rockGroup) < 4.5;
    const isNearBush = () => distTo(bushGroup) < 4.0;
    let nextFishAt = 0;
    const isOnAnyBridge = (px: number, pz: number) =>
      (Math.abs(px - NORTH_BRIDGE_X) <= NORTH_BRIDGE_HALF_W + 0.5 &&
        Math.abs(pz - NORTH_BRIDGE_Z) <= NORTH_BRIDGE_HALF_LEN + 0.5) ||
      (Math.abs(px - BROKEN_BRIDGE_X) <= BROKEN_BRIDGE_HALF_W + 0.5 &&
        Math.abs(pz - BROKEN_BRIDGE_Z) <= BROKEN_BRIDGE_HALF_LEN + 0.5);
    const isNearRiverBank = () => {
      const px = playerRig.position.x;
      const pz = playerRig.position.z;
      return isInRiver(px, pz, 2.2) && !isOnAnyBridge(px, pz);
    };
    const tryFishRiver = () => {
      const nowMs = performance.now();
      if (nowMs < nextFishAt) {
        const waitSec = ((nextFishAt - nowMs) / 1000).toFixed(1);
        propsRef.current.onToast(`Line resetting... wait ${waitSec}s`);
        return;
      }
      nextFishAt = nowMs + GATHER_NODE_DEFS.fish_spot.respawnMs;
      recoilOffset = 0.2;
      soundEngine.playTool('harvest');
      _sparkOrigin.set(playerRig.position.x, 0.25, playerRig.position.z);
      spawnSparks(_sparkOrigin, 0x38bdf8, 8);
      propsRef.current.onGatherNode?.('fish_spot', true);
    };

    const getNearestForestNode = (toolFilter?: 'axe' | 'pickaxe' | 'hand', maxDist = 4.6) => {
      let best: ForestNodeEntity | null = null;
      let bestD = maxDist;
      for (let i = 0; i < forestNodes.length; i++) {
        const fn = forestNodes[i];
        if (!fn.group.visible) continue;
        const def = GATHER_NODE_DEFS[fn.kind];
        if (toolFilter && def.tool !== toolFilter) continue;
        const d = distTo(fn.group);
        if (d < bestD) {
          bestD = d;
          best = fn;
        }
      }
      return best;
    };

    const gatherForestNode = (node: ForestNodeEntity) => {
      if (!node.group.visible) return;
      const def = GATHER_NODE_DEFS[node.kind];
      recoilOffset = 0.24;
      soundEngine.playTool(def.tool === 'pickaxe' ? 'pick' : def.tool === 'axe' ? 'axe' : 'harvest');
      node.hp -= def.hitDmg;
      const depleted = node.hp <= 0;
      _sparkOrigin.copy(node.group.position);
      _sparkOrigin.y += def.tool === 'hand' ? 0.8 : 1.35;
      spawnSparks(_sparkOrigin, def.tool === 'pickaxe' ? 0x38bdf8 : def.tool === 'axe' ? 0xb45309 : 0x4ade80, 7);
      if (depleted) {
        node.group.visible = false;
        node.respawnAt = performance.now() + def.respawnMs;
      }
      if (propsRef.current.onGatherNode) {
        propsRef.current.onGatherNode(node.kind, depleted);
      } else if (def.tool === 'axe') {
        propsRef.current.onChopTree(depleted);
      } else if (def.tool === 'pickaxe') {
        propsRef.current.onMineRock(depleted);
      } else {
        propsRef.current.onHarvestBush(depleted);
      }
    };

    const applyWildlifeDamage = (wid: number, dmg: number, hitPoint: THREE.Vector3, isHead: boolean) => {
      const wEnt = wildlifeEntities.find((e) => e.id === wid && e.alive);
      if (!wEnt) return 0;
      wEnt.hp -= dmg;
      wEnt.provoked = true;
      wEnt.flashUntil = performance.now() + 110;
      (wEnt.body.material as THREE.MeshStandardMaterial).color.setHex(0xffffff);
      (wEnt.head.material as THREE.MeshStandardMaterial).color.setHex(0xfef08a);
      wEnt.hpFill.scale.x = Math.max(0.001, wEnt.hp / wEnt.maxHp);
      spawnSparks(hitPoint, isHead ? 0xfacc15 : 0xef4444, isHead ? 9 : 6);
      if (wEnt.hp <= 0) {
        wEnt.alive = false;
        wEnt.group.visible = false;
        wEnt.respawnAt = performance.now() + 45000;
        const drop = rollWildlifeDrop(wEnt.kind);
        const cg = buildLootCrate3D(wEnt.kind === 'bear' ? 'armored' : 'walker', textures);
        cg.position.set(wEnt.group.position.x, getWalkableHeight(wEnt.group.position.x, wEnt.group.position.z) + 0.42, wEnt.group.position.z);
        scene.add(cg);
        lootCrates.push({ group: cg, drop });
        propsRef.current.onWildlifeKilled?.(wEnt.kind);
      }
      return dmg;
    };

    const applyPatrolDamage = (pid: number, dmg: number, hitPoint: THREE.Vector3, isHead: boolean) => {
      const z = ambientPatrols.find((e) => e.id === pid && e.alive);
      if (!z) return 0;
      z.hp -= dmg;
      z.flashUntil = performance.now() + 110;
      (z.torso.material as THREE.MeshStandardMaterial).color.setHex(0xffffff);
      (z.head.material as THREE.MeshStandardMaterial).color.setHex(0xfef08a);
      z.hpFill.scale.x = Math.max(0.001, z.hp / z.maxHp);
      spawnSparks(hitPoint, isHead ? 0xfacc15 : 0xef4444, isHead ? 9 : 6);
      if (z.hp <= 0) {
        z.alive = false;
        z.group.visible = false;
        z.respawnAt = performance.now() + 40000;
        spawnLootCrate(z.group.position, z.kind);
        propsRef.current.onZombieKilled(z.kind);
      }
      return dmg;
    };

    const harvestBush = () => {
      if (!bushGroup.visible) return;
      soundEngine.playTool('harvest');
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

    let nextDroneShotAt = 0;
    let nextJetSparkAt = 0;

    const applyZombieDamage = (
      zombieId: number,
      dmg: number,
      hitPoint: THREE.Vector3,
      isHead: boolean,
      tracerHex: number,
      allowSplash = false,
    ): number => {
      const z = activeZombies.find((item) => item.id === zombieId);
      if (!z || z.hp <= 0) return 0;
      let totalDealt = dmg;
      z.hp = Math.max(0, z.hp - dmg);
      z.aggroUntil = performance.now() + 5000;
      z.flashUntil = performance.now() + 110;
      (z.torso.material as THREE.MeshStandardMaterial).color.setHex(0xffffff);
      (z.head.material as THREE.MeshStandardMaterial).color.setHex(0xffffff);

      const kbX = z.group.position.x - playerRig.position.x;
      const kbZ = z.group.position.z - playerRig.position.z;
      const kbLen = Math.hypot(kbX, kbZ) || 1;
      const kbStrength = z.kind === 'boss' ? 0.14 : 0.38;
      z.group.position.x += (kbX / kbLen) * kbStrength;
      z.group.position.z += (kbZ / kbLen) * kbStrength;

      const barW = 1.15 * Math.min(1.6, z.scale) - 0.04;
      const ratio = Math.max(0, z.hp / z.maxHp);
      z.hpFill.scale.x = Math.max(0.001, ratio);
      z.hpFill.position.x = -((1 - ratio) * barW) / 2;

      spawnSparks(hitPoint, isHead ? 0xfacc15 : tracerHex, isHead ? 10 : 7, isHead ? 1.3 : 1.05);

      if (allowSplash) {
        const splashDmg = Math.round(dmg * 0.65);
        activeZombies.forEach((other) => {
          if (other.id === z.id || other.hp <= 0) return;
          const d = other.group.position.distanceTo(z.group.position);
          if (d <= 3.6) {
            other.hp = Math.max(0, other.hp - splashDmg);
            other.flashUntil = performance.now() + 110;
            (other.torso.material as THREE.MeshStandardMaterial).color.setHex(0xf97316);
            const oBarW = 1.15 * Math.min(1.6, other.scale) - 0.04;
            const oRatio = Math.max(0, other.hp / other.maxHp);
            other.hpFill.scale.x = Math.max(0.001, oRatio);
            other.hpFill.position.x = -((1 - oRatio) * oBarW) / 2;
            _splashOrigin.copy(other.group.position).setY(1.2);
            spawnSparks(_splashOrigin, 0xf97316, 6, 1.15);
            spawnFloatingDamage(_splashOrigin, splashDmg, false, false, true);
            totalDealt += splashDmg;
          }
        });
      }
      return totalDealt;
    };

    const cleanupDeadZombies = () => {
      const p = propsRef.current;
      let anyDied = false;
      for (let i = activeZombies.length - 1; i >= 0; i--) {
        const z = activeZombies[i];
        if (z.hp <= 0) {
          anyDied = true;
          _sparkOrigin.copy(z.group.position).setY(1.1);
          spawnSparks(_sparkOrigin, 0xef4444, 12);
          spawnLootCrate(z.group.position, z.kind);

          const torsoIdx = zombieHitMeshes.indexOf(z.torso);
          if (torsoIdx >= 0) zombieHitMeshes.splice(torsoIdx, 1);
          const headIdx = zombieHitMeshes.indexOf(z.head);
          if (headIdx >= 0) zombieHitMeshes.splice(headIdx, 1);

          scene.remove(z.group);
          disposeObjectTree(z.group);
          activeZombies.splice(i, 1);
          p.onZombieKilled(z.kind);
        }
      }

      if (anyDied) {
        emitHudNow(true);
        if (
          activeZombies.length === 0 &&
          !stageClearedSent &&
          (p.operationStage !== null || p.hordeWave !== null)
        ) {
          stageClearedSent = true;
          while (lootCrates.length > 0) {
            const crate = lootCrates.pop()!;
            p.onPickupCrate(crate.drop);
            scene.remove(crate.group);
            disposeObjectTree(crate.group);
          }
          if (p.operationStage !== null) {
            p.onStageCleared(p.operationStage);
          } else if (p.hordeWave !== null) {
            p.onHordeWaveCleared(p.hordeWave);
          }
        }
      }
    };

    const handlePrimaryAction = () => {
      const p = propsRef.current;
      const w = p.equippedWeapon;

      if ((w.id === 'axe' || w.id === 'pickaxe') && isNearBush() && bushGroup.visible) {
        harvestBush();
        return;
      }
      if (w.id === 'axe' || w.id === 'pickaxe') {
        const nearHand = getNearestForestNode('hand', 3.4);
        if (nearHand && !getNearestForestNode(w.id === 'axe' ? 'axe' : 'pickaxe', 4.6)) {
          gatherForestNode(nearHand);
          return;
        }
      }

      if (w.id === 'axe') {
        const ffTree = getNearestForestNode('axe', 4.8);
        if (ffTree) {
          gatherForestNode(ffTree);
          return;
        }
        recoilOffset = 0.26;
        if (!treeGroup.visible) {
          p.onToast('Tree is regrowing...');
          return;
        }
        if (!isNearTree()) {
          if (isNearRock() || getNearestForestNode('pickaxe', 4.6)) p.onToast('Equip Stone Pickaxe [2] to mine the Rock!');
          else p.onToast('Walk closer to a Pine or Birch Tree to chop it!');
          return;
        }
        soundEngine.playTool('axe');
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
        const ffOre = getNearestForestNode('pickaxe', 4.8);
        if (ffOre) {
          gatherForestNode(ffOre);
          return;
        }
        recoilOffset = 0.26;
        if (!rockGroup.visible) {
          p.onToast('Mining Rock is respawning...');
          return;
        }
        if (!isNearRock()) {
          if (isNearTree() || getNearestForestNode('axe', 4.6)) p.onToast('Equip Stone Axe [1] to chop the Tree!');
          else p.onToast('Walk closer to an Iron or Tin Vein to mine ores!');
          return;
        }
        soundEngine.playTool('pick');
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
        soundEngine.playMelee(true);
        camera.getWorldPosition(_rayOrigin);
        camera.getWorldQuaternion(_worldQuat);
        _baseDir.set(0, 0, -1).applyQuaternion(_worldQuat);
        _raycaster.set(_rayOrigin, _baseDir);
        _raycaster.far = eff.effectiveRange || getWeaponFullStats(w).range || 4.4;
        const hitPool = [...targetHitMeshes, ...zombieHitMeshes, ...wildlifeHitMeshes, ...patrolHitMeshes];
        const hits = _raycaster.intersectObjects(hitPool, false);
        if (hits.length > 0) {
          const hit = hits[0];
          const isHead = hit.object.userData.targetZone === 'head' || Boolean(hit.object.userData.isHead);
          const totalCrit = Math.min(95, eff.critChance + p.gearCritBonus);
          const isCrit = isHead || Math.random() * 100 < totalCrit;
          const dmg = Math.round(
            eff.perPelletDmg * p.gearDmgMult * (isHead ? 1.7 : isCrit ? 1.45 : 1),
          );
          const zombieId = hit.object.userData.zombieId as number | undefined;
          const wid = hit.object.userData.wildlifeId as number | undefined;
          const pid = hit.object.userData.patrolId as number | undefined;
          if (zombieId) {
            const dealt = applyZombieDamage(zombieId, dmg, hit.point, isHead, eff.tracerHex, false);
            if (dealt > 0) spawnFloatingDamage(hit.point, dmg, isCrit, isHead);
            p.onHitZombie(dealt, isCrit, isHead);
            cleanupDeadZombies();
          } else if (wid) {
            const dealt = applyWildlifeDamage(wid, dmg, hit.point, isHead);
            if (dealt > 0) spawnFloatingDamage(hit.point, dmg, isCrit, isHead);
            p.onHitZombie(dealt, isCrit, isHead);
          } else if (pid) {
            const dealt = applyPatrolDamage(pid, dmg, hit.point, isHead);
            if (dealt > 0) spawnFloatingDamage(hit.point, dmg, isCrit, isHead);
            p.onHitZombie(dealt, isCrit, isHead);
          } else {
            spawnSparks(hit.point, isHead ? 0xfacc15 : eff.tracerHex, isHead ? 9 : 7, isHead ? 1.25 : 1.0);
            spawnFloatingDamage(hit.point, dmg, isCrit, isHead);
            dummyHitTilt = Math.max(-0.45, dummyHitTilt - 0.25);
            p.onHitTarget(dmg, isCrit, isHead);
          }
        }
      } else {
        const now = performance.now();
        if (isReloading) return;
        const eff = getEffectiveWeaponStats(w, p.manorLv);
        const fullStats = getWeaponFullStats(w);
        if (now - lastShot < eff.effectiveRate) return;
        if (w.dur <= 0 || w.ammo <= 0) {
          soundEngine.playDryFire();
          if (w.ammo <= 0 && p.reserveAmmo > 0 && w.dur > 0) {
            startReload();
          } else {
            p.onConsumeShot();
          }
          return;
        }
        const shotAllowed = p.onConsumeShot();
        if (!shotAllowed) return;

        lastShot = now;
        const activeRecoil = eff.effectiveRecoil ?? fullStats.recoil;
        const recoilNorm = Math.max(0.15, Math.min(1.5, activeRecoil / 45));
        const adsDamp = adsActive ? 0.58 : 1.0;
        recoilOffset = Math.min(0.26, (0.095 + recoilNorm * 0.08) * adsDamp);
        recoilPitch += (0.012 + recoilNorm * 0.022) * adsDamp;
        recoilYaw += (Math.random() - 0.5) * 0.012 * recoilNorm * adsDamp;

        (muzzleFlash.material as THREE.MeshBasicMaterial).color.setHex(eff.tracerHex);
        muzzleFlash.visible = w.type !== 'Bow';
        window.setTimeout(() => {
          muzzleFlash.visible = false;
        }, 55);
        soundEngine.playShoot(w.type);

        const isExplosive =
          w.id === 'howitzer' || w.id === 'assault_gl' || w.id === 'bazooka';
        const pellets = w.pellets || 1;
        const effectiveRange = Math.max(8, eff.effectiveRange || fullStats.range || 48);
        const spreadMult = adsActive ? 0.35 : 1.0;
        camera.getWorldPosition(_rayOrigin);
        camera.getWorldQuaternion(_worldQuat);
        _baseDir.set(0, 0, -1).applyQuaternion(_worldQuat);

        let targetDmgTotal = 0;
        let lastTargetHitPoint: THREE.Vector3 | null = null;
        let zombieDmgTotal = 0;
        let anyCrit = false;
        let anyHeadshot = false;
        const totalCrit = Math.min(95, eff.critChance + p.gearCritBonus);
        const zombieHitMap = new Map<
          number,
          { dmg: number; pos: THREE.Vector3; isCrit: boolean; isHead: boolean }
        >();
        const hitPool = [...targetHitMeshes, ...zombieHitMeshes, ...wildlifeHitMeshes, ...patrolHitMeshes];

        for (let i = 0; i < pellets; i++) {
          const dir = _baseDir.clone();
          dir.x += (Math.random() - 0.5) * eff.effectiveSpread * spreadMult;
          dir.y += (Math.random() - 0.5) * eff.effectiveSpread * spreadMult;
          dir.normalize();
          spawnTracer(dir, eff.tracerHex);

          _raycaster.set(_rayOrigin, dir);
          _raycaster.far = effectiveRange;
          const hits = _raycaster.intersectObjects(hitPool, false);
          if (hits.length > 0) {
            const hit = hits[0];
            const distRatio = hit.distance / effectiveRange;
            const falloff =
              distRatio <= 0.65 ? 1 : Math.max(0.45, 1 - ((distRatio - 0.65) / 0.35) * 0.55);
            const isHead = hit.object.userData.targetZone === 'head' || Boolean(hit.object.userData.isHead);
            const isCrit = isHead || Math.random() * 100 < totalCrit;
            const dmg = Math.max(
              1,
              Math.round(
                eff.perPelletDmg *
                  p.gearDmgMult *
                  falloff *
                  (isHead ? 1.85 : isCrit ? 1.5 : 1),
              ),
            );
            if (isCrit) anyCrit = true;
            if (isHead) anyHeadshot = true;

            const zombieId = hit.object.userData.zombieId as number | undefined;
            const wid = hit.object.userData.wildlifeId as number | undefined;
            const pid = hit.object.userData.patrolId as number | undefined;
            if (zombieId) {
              zombieDmgTotal += applyZombieDamage(
                zombieId,
                dmg,
                hit.point,
                isHead,
                eff.tracerHex,
                isExplosive,
              );
              const prevEntry = zombieHitMap.get(zombieId);
              if (prevEntry) {
                prevEntry.dmg += dmg;
                prevEntry.isCrit = prevEntry.isCrit || isCrit;
                prevEntry.isHead = prevEntry.isHead || isHead;
              } else {
                zombieHitMap.set(zombieId, {
                  dmg,
                  pos: hit.point.clone(),
                  isCrit,
                  isHead,
                });
              }
            } else if (wid) {
              const dealt = applyWildlifeDamage(wid, dmg, hit.point, isHead);
              zombieDmgTotal += dealt;
              const key = 100000 + wid;
              const prevEntry = zombieHitMap.get(key);
              if (prevEntry) prevEntry.dmg += dealt;
              else zombieHitMap.set(key, { dmg: dealt, pos: hit.point.clone(), isCrit, isHead });
            } else if (pid) {
              const dealt = applyPatrolDamage(pid, dmg, hit.point, isHead);
              zombieDmgTotal += dealt;
              const key = 200000 + pid;
              const prevEntry = zombieHitMap.get(key);
              if (prevEntry) prevEntry.dmg += dealt;
              else zombieHitMap.set(key, { dmg: dealt, pos: hit.point.clone(), isCrit, isHead });
            } else {
              targetDmgTotal += dmg;
              lastTargetHitPoint = hit.point;
              spawnSparks(hit.point, isHead ? 0xfacc15 : eff.tracerHex, isHead ? 7 : 5, isHead ? 1.2 : 1.0);
            }
          }
        }

        if (zombieHitMap.size > 0) {
          zombieHitMap.forEach((entry) => {
            spawnFloatingDamage(entry.pos, entry.dmg, entry.isCrit, entry.isHead);
          });
        }
        if (zombieDmgTotal > 0) {
          p.onHitZombie(zombieDmgTotal, anyCrit, anyHeadshot);
          cleanupDeadZombies();
        }
        if (targetDmgTotal > 0) {
          if (lastTargetHitPoint) {
            spawnFloatingDamage(lastTargetHitPoint, targetDmgTotal, anyCrit, anyHeadshot);
          }
          dummyHitTilt = Math.max(-0.45, dummyHitTilt - 0.22);
          p.onHitTarget(targetDmgTotal, anyCrit, anyHeadshot);
        }
      }
    };

    const canvas = renderer.domElement;

    const onMouseDown = (e: MouseEvent) => {
      if (propsRef.current.modalOpen) return;
      soundEngine.playUIClick();
      soundEngine.startFallForestMusic();
      if (e.button === 2) {
        if (document.pointerLockElement === canvas) {
          rightMouseDown = true;
        } else {
          rightDragging = true;
        }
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
        const w = propsRef.current.equippedWeapon;
        if (w.mag && activeFiringMode === 'burst' && !isReloading) {
          handlePrimaryAction();
          burstRemaining = 2;
          nextBurstAt = performance.now() + 72;
        } else {
          handlePrimaryAction();
        }
      }
    };

    const onMouseUp = (e: MouseEvent) => {
      if (e.button === 2) {
        rightDragging = false;
        rightMouseDown = false;
      }
      if (e.button === 0) leftMouseDown = false;
    };

    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    const onMouseMove = (e: MouseEvent) => {
      if (propsRef.current.modalOpen) return;
      if (document.pointerLockElement === canvas || rightDragging) {
        const sens = adsActive ? 0.00125 : 0.0022;
        yaw -= e.movementX * sens;
        pitch -= e.movementY * sens;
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
          const nearbyChest = getNearbyChest(3.2);
          const nearHandNode = getNearestForestNode('hand', 3.4);
          if (p.modalOpen) p.onCloseModals();
          else if (p.extractReady && isNearOp()) p.onExtractOperation?.();
          else if (nearbyChest) openChest(nearbyChest);
          else if (nearHandNode) gatherForestNode(nearHandNode);
          else if (isNearRiverBank()) tryFishRiver();
          else if (isNearBench() && !isNearShop()) p.onOpenModal('bench');
          else if (isNearShop()) p.onOpenModal('shop');
          else if (isNearManor()) p.onOpenModal('profile');
          else if (isNearOp()) p.onOpenModal('operation');
          else if (isNearCore()) p.onOpenModal('horde');
          else p.onToast('Walk closer to the Shop, Workbench, Manor, Helipad, Resource Node, Riverbank, or Exploration Chest!');
          return;
        }
        if (code === 'KeyO') {
          if (p.modalOpen) p.onCloseModals();
          else p.onOpenModal('operation');
          return;
        }
        if (code === 'KeyG') {
          if (p.modalOpen) p.onCloseModals();
          else p.onOpenModal('horde');
          return;
        }
        if (code === 'KeyV' && !p.modalOpen) {
          p.onRepairCore();
          return;
        }
        if (code === 'KeyH' && !p.modalOpen) {
          p.onHealPlayer();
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
        if (code === 'KeyF' && !p.modalOpen) {
          const nearbyChest = getNearbyChest(3.2);
          if (nearbyChest) {
            openChest(nearbyChest);
            return;
          }
          const nearHandNode = getNearestForestNode('hand', 3.4);
          if (nearHandNode) {
            gatherForestNode(nearHandNode);
            return;
          }
          if (isNearBush() && bushGroup.visible) {
            harvestBush();
            return;
          }
          if (isNearRiverBank()) {
            tryFishRiver();
            return;
          }
        }
        if (code === 'KeyR' && !p.modalOpen) {
          startReload();
          return;
        }
        if (code === 'KeyQ' && !p.modalOpen) {
          if (p.equippedWeapon.mag > 0) {
            adsToggle = !adsToggle;
            soundEngine.playFireModeClick();
          }
          return;
        }
        if (code === 'KeyX' && !p.modalOpen) {
          const w = p.equippedWeapon;
          const fullStats = getWeaponFullStats(w);
          if (fullStats.firingModes.length > 1) {
            const idx = fullStats.firingModes.indexOf(activeFiringMode);
            activeFiringMode = fullStats.firingModes[(idx + 1) % fullStats.firingModes.length];
            soundEngine.playFireModeClick();
            p.onFiringModeChange?.(activeFiringMode);
            p.onToast(`${w.name}: ${activeFiringMode.toUpperCase()} mode`);
          } else {
            p.onToast(`${w.name} only supports ${activeFiringMode.toUpperCase()} mode`);
          }
          return;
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
      for (let i = 0; i < forestNodes.length; i++) {
        const fn = forestNodes[i];
        if (!fn.group.visible && now >= fn.respawnAt) {
          fn.group.visible = true;
          fn.hp = fn.maxHp;
        }
      }

      const p = propsRef.current;
      // Burst queue execution
      if (!p.modalOpen && burstRemaining > 0 && now >= nextBurstAt && !isReloading) {
        burstRemaining--;
        nextBurstAt = now + 72;
        lastShot = 0; // allow burst cadence independent of semi interval
        handlePrimaryAction();
      } else if (!p.modalOpen && leftMouseDown && activeFiringMode === 'auto' && !isReloading) {
        const w = p.equippedWeapon;
        if (w.mag) {
          handlePrimaryAction();
        }
      }

      // ADS zoom toggle / hold
      const canAds = !p.modalOpen && p.equippedWeapon.mag > 0 && !isReloading;
      adsActive = canAds && (adsToggle || rightMouseDown);
      if (adsActive !== currentAdsReported) {
        currentAdsReported = adsActive;
        p.onAdsChange?.(adsActive);
      }
      const wFullStats = getWeaponFullStats(p.equippedWeapon);
      const targetFov = adsActive ? wFullStats.adsFov : 75;
      if (Math.abs(camera.fov - targetFov) > 0.1) {
        camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 14, dt);
        camera.updateProjectionMatrix();
      }

      if (!p.modalOpen) {
        _moveVec.set(0, 0, 0);
        if (keys['KeyW'] || keys['ArrowUp']) _moveVec.z -= 1;
        if (keys['KeyS'] || keys['ArrowDown']) _moveVec.z += 1;
        if (keys['KeyA'] || keys['ArrowLeft']) _moveVec.x -= 1;
        if (keys['KeyD'] || keys['ArrowRight']) _moveVec.x += 1;

        if (_moveVec.lengthSq() > 0) {
          _moveVec.normalize().applyAxisAngle(_upAxis, yaw);
          playerRig.position.addScaledVector(_moveVec, 7.5 * p.moveSpeedMult * dt);
        }

        if (keys['Space'] && isGrounded) {
          velocityY = 6.5 + p.jumpBonus;
          isGrounded = false;
        } else if (keys['Space'] && !isGrounded && p.hasJetpack) {
          velocityY = Math.min(4.6, velocityY + 28 * dt);
          if (now >= nextJetSparkAt) {
            nextJetSparkAt = now + 110;
            _sparkOrigin.copy(playerRig.position).add(new THREE.Vector3(0, -1.1, 0));
            spawnSparks(_sparkOrigin, 0x38bdf8, 3);
          }
        }
        const groundY = getWalkableHeight(playerRig.position.x, playerRig.position.z) + 1.7;
        velocityY -= 18 * dt;
        playerRig.position.y += velocityY * dt;
        if (playerRig.position.y > groundY + 10.5) {
          playerRig.position.y = groundY + 10.5;
          if (velocityY > 0) velocityY = 0;
        }
        if (playerRig.position.y <= groundY) {
          playerRig.position.y = groundY;
          velocityY = 0;
          isGrounded = true;
        }

        const distFromCenter = Math.hypot(playerRig.position.x, playerRig.position.z);
        if (distFromCenter > FALL_FOREST_PLAYABLE_RADIUS) {
          const ratio = FALL_FOREST_PLAYABLE_RADIUS / distFromCenter;
          playerRig.position.x *= ratio;
          playerRig.position.z *= ratio;
        }
      }

      // Update 3D Tactical Drone Companion & Auto-Targeting
      if (p.droneDps > 0) {
        droneGroup.visible = true;
        const dHex = parseInt(p.droneColor.replace('#', ''), 16) || 0x38bdf8;
        droneCoreMat.color.setHex(dHex);
        const sideX = Math.cos(yaw) * 0.95 + Math.sin(yaw) * 0.35;
        const sideZ = -Math.sin(yaw) * 0.95 + Math.cos(yaw) * 0.35;
        droneGroup.position.set(
          playerRig.position.x + sideX,
          playerRig.position.y + 0.45 + Math.sin(now * 0.005) * 0.12,
          playerRig.position.z + sideZ,
        );
        droneRotors.forEach((r) => {
          r.rotation.y += dt * 26;
        });

        if (!p.modalOpen && activeZombies.length > 0 && now >= nextDroneShotAt) {
          let nearest = activeZombies[0];
          let bestDist = Infinity;
          for (let i = 0; i < activeZombies.length; i++) {
            const z = activeZombies[i];
            if (z.hp <= 0) continue;
            const d = droneGroup.position.distanceTo(z.group.position);
            if (d < bestDist) {
              bestDist = d;
              nearest = z;
            }
          }
          if (nearest && nearest.hp > 0 && bestDist < 26) {
            nextDroneShotAt = now + 1150;
            const targetPos = nearest.group.position.clone().setY(1.25);
            droneGroup.lookAt(targetPos);
            const boltDir = targetPos.clone().sub(droneGroup.position).normalize();
            spawnTracerFrom(droneGroup.position, boltDir, dHex);
            const dealt = applyZombieDamage(nearest.id, p.droneDps, targetPos, false, dHex, false);
            if (dealt > 0) {
              spawnFloatingDamage(targetPos, p.droneDps, false, false, false, dHex);
              cleanupDeadZombies();
            }
          }
        } else {
          droneGroup.rotation.y = yaw;
        }
      } else {
        droneGroup.visible = false;
      }

      recoilOffset = THREE.MathUtils.damp(recoilOffset, 0, 14, dt);
      recoilPitch = THREE.MathUtils.damp(recoilPitch, 0, adsActive ? 14 : 9.5, dt);
      recoilYaw = THREE.MathUtils.damp(recoilYaw, 0, 11, dt);
      playerRig.rotation.y = yaw + recoilYaw;
      camera.rotation.x = Math.max(-1.4, Math.min(1.4, pitch + recoilPitch));

      dummyHitTilt = THREE.MathUtils.damp(dummyHitTilt, 0, 9, dt);
      dummyPivot.rotation.x = dummyHitTilt;

      if (switchAnimTime > 0) {
        switchAnimTime = Math.max(0, switchAnimTime - dt);
      }

      const targetViewX = adsActive ? 0 : 0.32;
      const targetViewY = adsActive ? -0.165 : -0.26;
      const targetViewZ = adsActive ? -0.4 : -0.52;
      const drawDrop = switchAnimTime > 0 ? Math.sin((switchAnimTime / 0.28) * Math.PI) * 0.26 : 0;

      if (isReloading && reloadAnimTime > 0) {
        reloadAnimTime = Math.max(0, reloadAnimTime - dt);
        const progress = Math.min(1, 1 - reloadAnimTime / Math.max(0.01, reloadDuration));
        const pct = Math.round(progress * 20) / 20;
        if (pct !== lastReloadPct) {
          lastReloadPct = pct;
          p.onReloadProgress?.(progress);
        }
        viewGroup.rotation.z = Math.sin(progress * Math.PI) * 0.48;
        viewGroup.rotation.x = 0.42 * Math.sin(progress * Math.PI) + recoilOffset * 1.1;
        viewGroup.position.x = THREE.MathUtils.damp(viewGroup.position.x, targetViewX, 12, dt);
        viewGroup.position.y = targetViewY - 0.16 * Math.sin(progress * Math.PI) - drawDrop;
        if (reloadAnimTime <= 0) {
          isReloading = false;
          lastReloadPct = -1;
          soundEngine.playReloadComplete();
          p.onReloadProgress?.(null);
          p.onReload();
        }
      } else {
        viewGroup.rotation.z = THREE.MathUtils.damp(viewGroup.rotation.z, 0, 10, dt);
        viewGroup.rotation.x = THREE.MathUtils.damp(viewGroup.rotation.x, recoilOffset * 1.3, 10, dt);
        viewGroup.position.x = THREE.MathUtils.damp(viewGroup.position.x, targetViewX, 14, dt);
        viewGroup.position.y = THREE.MathUtils.damp(viewGroup.position.y, targetViewY - drawDrop, 12, dt);
      }
      viewGroup.position.z = targetViewZ + recoilOffset;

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
        s.vel.y -= 13 * dt;
        s.vel.multiplyScalar(Math.max(0, 1 - 2.6 * dt));
        s.mesh.position.addScaledVector(s.vel, dt);
        _sparkLookTarget.copy(s.mesh.position).add(s.vel);
        s.mesh.lookAt(_sparkLookTarget);
        s.life -= dt;
        const ratio = Math.max(0, s.life / s.maxLife);
        s.mesh.scale.set(ratio, ratio, 0.45 + ratio * 0.95);
        s.mat.opacity = Math.min(1, ratio * 1.4);
        if (s.life <= 0) {
          scene.remove(s.mesh);
          s.mat.dispose();
          sparks.splice(i, 1);
        }
      }

      for (let i = impactFlashes.length - 1; i >= 0; i--) {
        const f = impactFlashes[i];
        f.life -= dt;
        const progress = Math.min(1, 1 - f.life / f.maxLife);
        f.mesh.quaternion.copy(camera.quaternion);
        f.mesh.scale.setScalar(1 + progress * f.targetScale);
        f.mat.opacity = Math.max(0, 0.9 * (1 - progress));
        if (f.life <= 0) {
          scene.remove(f.mesh);
          f.mat.dispose();
          impactFlashes.splice(i, 1);
        }
      }

      textures.oceanBump.offset.x = (textures.oceanBump.offset.x + dt * 0.025) % 1;
      textures.oceanBump.offset.y = (textures.oceanBump.offset.y + dt * 0.016) % 1;

      const beaconPulse = 0.85 + Math.sin(now * 0.006) * 0.22;
      opBeacon.scale.setScalar(beaconPulse);
      radarDish.rotation.y += dt * 0.85;

      // Fall Forest ambient animations (watchtower beacon, campfires, chests & drifting leaves)
      fallForest.watchtowerBeacon.scale.setScalar(0.82 + Math.sin(now * 0.005) * 0.28);
      for (let i = 0; i < fallForest.fireMeshes.length; i++) {
        const fm = fallForest.fireMeshes[i];
        fm.scale.y = 0.85 + Math.sin(now * 0.013 + i * 2.1) * 0.22;
        fm.rotation.y += dt * (i % 2 === 0 ? 1.8 : -2.2);
      }
      for (let i = 0; i < fallForest.chests.length; i++) {
        const ch = fallForest.chests[i];
        if (!ch.opened) {
          ch.marker.rotation.y += dt * 2.2;
          ch.marker.position.y = 1.42 + Math.sin(now * 0.0045 + i) * 0.14;
          const d = Math.hypot(playerRig.position.x - ch.def.x, playerRig.position.z - ch.def.z);
          if (d < 2.0) openChest(ch);
        }
      }
      const leafT = now * 0.00055;
      const lBase = fallForest.leafBasePos;
      const lPhase = fallForest.leafPhase;
      for (let i = 0; i < lPhase.length; i++) {
        const ph = lPhase[i];
        const i3 = i * 3;
        const drop = ((leafT * 1.4 + ph * 2.1) % 1) * 11.2;
        leafPosAttr.setXYZ(
          i,
          lBase[i3] + Math.sin(leafT * 2.4 + ph) * 2.2,
          12.4 - drop,
          lBase[i3 + 2] + Math.cos(leafT * 1.9 + ph) * 1.8,
        );
      }
      leafPosAttr.needsUpdate = true;

      coreCrystal.rotation.y += dt * 1.4;
      coreCrystal.position.y = 1.55 + Math.sin(now * 0.004) * 0.1;
      const coreHex =
        p.coreHpRatio > 0.5 ? 0x34d399 : p.coreHpRatio > 0.25 ? 0xfbbf24 : 0xf43f5e;
      coreCrystalMat.color.setHex(coreHex);
      coreCrystalMat.emissive.setHex(coreHex);
      coreRing.visible = p.hordeWave !== null;
      coreRingMat.color.setHex(p.coreHpRatio > 0.35 ? 0xf97316 : 0xf43f5e);

      // Update active operation & horde zombies
      if (!p.modalOpen && activeZombies.length > 0) {
        camera.getWorldPosition(_camWorldPos);
        for (let i = 0; i < activeZombies.length; i++) {
          const z = activeZombies[i];
          if (z.flashUntil > 0 && now >= z.flashUntil) {
            z.flashUntil = 0;
            (z.torso.material as THREE.MeshStandardMaterial).color.setHex(z.baseBodyHex);
            (z.head.material as THREE.MeshStandardMaterial).color.setHex(z.baseHeadHex);
          }

          const dxPlayer = playerRig.position.x - z.group.position.x;
          const dzPlayer = playerRig.position.z - z.group.position.z;
          const distPlayer = Math.hypot(dxPlayer, dzPlayer);

          const dxCore = -z.group.position.x;
          const dzCore = -z.group.position.z;
          const distCore = Math.hypot(dxCore, dzCore);

          const attackCore =
            p.hordeWave !== null &&
            z.role === 'core' &&
            now >= z.aggroUntil &&
            distPlayer > 3.6;

          const targetDx = attackCore ? dxCore : dxPlayer;
          const targetDz = attackCore ? dzCore : dzPlayer;
          const targetDist = attackCore ? distCore : distPlayer;
          const stopDist = attackCore ? 2.15 : z.kind === 'boss' ? 1.9 : 1.55;

          z.group.rotation.y = Math.atan2(targetDx, targetDz);

          const moving = targetDist > stopDist;
          if (moving) {
            _zombieMoveDir.set(targetDx / Math.max(0.001, targetDist), 0, targetDz / Math.max(0.001, targetDist));
            z.group.position.addScaledVector(_zombieMoveDir, z.speed * dt);
            const r = Math.hypot(z.group.position.x, z.group.position.z);
            const maxZRad = FALL_FOREST_PLAYABLE_RADIUS - 1.5;
            if (r > maxZRad) {
              z.group.position.x *= maxZRad / r;
              z.group.position.z *= maxZRad / r;
            }
            z.group.position.y = getWalkableHeight(z.group.position.x, z.group.position.z);
          } else if (now >= z.nextAttackAt) {
            z.nextAttackAt = now + 1150;
            if (attackCore) {
              _sparkOrigin.set(0, 1.4, 0);
              spawnSparks(_sparkOrigin, 0xf97316, 6);
              p.onCoreDamaged(z.dmg);
            } else {
              recoilOffset = 0.12;
              p.onPlayerDamaged(z.dmg);
            }
          }

          const swing = Math.sin(now * 0.008 + z.id) * 0.28;
          z.armL.rotation.x = -1.15 + swing;
          z.armR.rotation.x = -1.15 - swing;
          z.legL.rotation.x = moving ? -swing * 1.15 : 0;
          z.legR.rotation.x = moving ? swing * 1.15 : 0;
          z.hpBar.lookAt(_camWorldPos);
        }
        emitHudNow(false);
      }

      // Rotate & auto-pickup glowing loot crates
      for (let i = lootCrates.length - 1; i >= 0; i--) {
        const crate = lootCrates[i];
        crate.group.rotation.y += dt * 1.9;
        crate.group.position.y =
          getWalkableHeight(crate.group.position.x, crate.group.position.z) +
          0.42 +
          Math.sin(now * 0.005 + i) * 0.08;
        const d = Math.hypot(
          playerRig.position.x - crate.group.position.x,
          playerRig.position.z - crate.group.position.z,
        );
        if (d < 2.4) {
          soundEngine.playCoin();
          p.onPickupCrate(crate.drop);
          scene.remove(crate.group);
          disposeObjectTree(crate.group);
          lootCrates.splice(i, 1);
        }
      }

      // Helipad Extraction Beacon visual pulse & auto-check
      extractBeaconGroup.visible = Boolean(p.extractReady);
      if (p.extractReady) {
        extractRing.scale.setScalar(0.95 + Math.sin(now * 0.008) * 0.14);
        extractPillar.rotation.y += dt * 0.9;
      }

      // Update roaming Fall Forest Wildlife (Deer flee, Wolf/Bear territorial chase & leash)
      camera.getWorldPosition(_camWorldPos);
      const safeOutpostFree = p.operationStage === null && p.hordeWave === null;
      for (let i = 0; i < wildlifeEntities.length; i++) {
        const we = wildlifeEntities[i];
        if (!we.alive) {
          if (now >= we.respawnAt) {
            we.alive = true;
            we.hp = we.maxHp;
            we.provoked = false;
            we.group.position.set(we.homeX, getWalkableHeight(we.homeX, we.homeZ), we.homeZ);
            we.hpFill.scale.x = 1;
            we.group.visible = true;
          }
          continue;
        }
        if (we.flashUntil > 0 && now >= we.flashUntil) {
          we.flashUntil = 0;
          (we.body.material as THREE.MeshStandardMaterial).color.setHex(we.baseBodyHex);
          (we.head.material as THREE.MeshStandardMaterial).color.setHex(we.baseHeadHex);
        }
        we.hpBar.lookAt(_camWorldPos);
        if (p.modalOpen) continue;
        const def = WILDLIFE_STATS[we.kind];
        const dxP = playerRig.position.x - we.group.position.x;
        const dzP = playerRig.position.z - we.group.position.z;
        const distP = Math.hypot(dxP, dzP);
        const distHome = Math.hypot(we.group.position.x - we.homeX, we.group.position.z - we.homeZ);
        let speed = 0;
        let dirX = 0;
        let dirZ = 0;

        if (def.behavior === 'passive_flee') {
          if (distP < def.detectRange || we.provoked) {
            dirX = -dxP / Math.max(0.001, distP);
            dirZ = -dzP / Math.max(0.001, distP);
            speed = def.fleeSpeed || def.speed;
            if (distP > def.leashRange) we.provoked = false;
          } else {
            we.wanderTimer -= dt;
            if (we.wanderTimer <= 0) {
              we.wanderTimer = 2.5 + Math.random() * 3.5;
              we.wanderAngle = distHome > 7 ? Math.atan2(we.homeX - we.group.position.x, we.homeZ - we.group.position.z) : Math.random() * Math.PI * 2;
            }
            dirX = Math.sin(we.wanderAngle);
            dirZ = Math.cos(we.wanderAngle);
            speed = def.speed * 0.45;
          }
        } else {
          const aggro = safeOutpostFree && (distP < def.detectRange || we.provoked) && distHome < def.leashRange && Math.hypot(playerRig.position.x, playerRig.position.z) > 12.2;
          if (aggro) {
            if (distP > def.attackRange) {
              dirX = dxP / Math.max(0.001, distP);
              dirZ = dzP / Math.max(0.001, distP);
              speed = def.speed;
            } else if (now >= we.nextAttackAt) {
              we.nextAttackAt = now + def.attackCdMs;
              recoilOffset = 0.1;
              p.onPlayerDamaged(def.dmg);
            }
            we.group.rotation.y = Math.atan2(dxP, dzP);
          } else {
            we.provoked = false;
            if (distHome > 4) {
              dirX = (we.homeX - we.group.position.x) / distHome;
              dirZ = (we.homeZ - we.group.position.z) / distHome;
              speed = def.speed * 0.65;
            } else {
              we.wanderTimer -= dt;
              if (we.wanderTimer <= 0) {
                we.wanderTimer = 2.5 + Math.random() * 3.5;
                we.wanderAngle = Math.random() * Math.PI * 2;
              }
              dirX = Math.sin(we.wanderAngle);
              dirZ = Math.cos(we.wanderAngle);
              speed = def.speed * 0.35;
            }
          }
        }
        if (speed > 0) {
          we.group.position.x += dirX * speed * dt;
          we.group.position.z += dirZ * speed * dt;
          const rW = Math.hypot(we.group.position.x, we.group.position.z);
          if (rW < 12.0 && we.homeX * we.homeX + we.homeZ * we.homeZ > 150) {
            we.group.position.x *= 12.0 / Math.max(0.01, rW);
            we.group.position.z *= 12.0 / Math.max(0.01, rW);
          }
          const maxR = FALL_FOREST_PLAYABLE_RADIUS - 2;
          if (rW > maxR) {
            we.group.position.x *= maxR / rW;
            we.group.position.z *= maxR / rW;
          }
          we.group.position.y = getWalkableHeight(we.group.position.x, we.group.position.z);
          we.group.rotation.y = Math.atan2(dirX, dirZ);
        }
        const legSwing = speed > 0 ? Math.sin(now * 0.012 + we.id) * 0.38 : 0;
        for (let li = 0; li < we.legs.length; li++) {
          we.legs[li].rotation.x = (li % 2 === 0 ? 1 : -1) * legSwing;
        }
      }

      // Update Ambient Infected Patrols (only active outside Op/Horde so wave counts stay clean)
      for (let i = 0; i < ambientPatrols.length; i++) {
        const z = ambientPatrols[i];
        z.group.visible = safeOutpostFree && z.alive;
        if (!z.alive) {
          if (now >= z.respawnAt) {
            z.alive = true;
            z.hp = z.maxHp;
            z.group.position.set(z.homeX, getWalkableHeight(z.homeX, z.homeZ), z.homeZ);
            z.hpFill.scale.x = 1;
          }
          continue;
        }
        if (!safeOutpostFree || p.modalOpen) continue;
        if (z.flashUntil > 0 && now >= z.flashUntil) {
          z.flashUntil = 0;
          (z.torso.material as THREE.MeshStandardMaterial).color.setHex(z.baseBodyHex);
          (z.head.material as THREE.MeshStandardMaterial).color.setHex(z.baseHeadHex);
        }
        const dxP = playerRig.position.x - z.group.position.x;
        const dzP = playerRig.position.z - z.group.position.z;
        const distP = Math.hypot(dxP, dzP);
        const distHome = Math.hypot(z.group.position.x - z.homeX, z.group.position.z - z.homeZ);
        let moving = false;
        if (distP < 14 && distHome < 24 && Math.hypot(playerRig.position.x, playerRig.position.z) > 12.2) {
          z.group.rotation.y = Math.atan2(dxP, dzP);
          if (distP > 1.65) {
            z.group.position.x += (dxP / distP) * z.speed * dt;
            z.group.position.z += (dzP / distP) * z.speed * dt;
            moving = true;
          } else if (now >= z.nextAttackAt) {
            z.nextAttackAt = now + 1200;
            recoilOffset = 0.12;
            p.onPlayerDamaged(z.dmg);
          }
        } else if (distHome > 4.5) {
          const dxH = z.homeX - z.group.position.x;
          const dzH = z.homeZ - z.group.position.z;
          z.group.position.x += (dxH / distHome) * z.speed * 0.6 * dt;
          z.group.position.z += (dzH / distHome) * z.speed * 0.6 * dt;
          z.group.rotation.y = Math.atan2(dxH, dzH);
          moving = true;
        }
        z.group.position.y = getWalkableHeight(z.group.position.x, z.group.position.z);
        const sw = Math.sin(now * 0.008 + z.id) * 0.28;
        z.armL.rotation.x = -1.15 + sw;
        z.armR.rotation.x = -1.15 - sw;
        z.legL.rotation.x = moving ? -sw * 1.15 : 0;
        z.legR.rotation.x = moving ? sw * 1.15 : 0;
        z.hpBar.lookAt(_camWorldPos);
      }

      let nextPrompt = '';
      if (!p.modalOpen && p.extractReady && isNearOp()) {
        nextPrompt = 'Press [E] to Extract by Helicopter & Claim Fall Forest Rewards!';
      } else if (!p.modalOpen && isNearBench()) {
        nextPrompt = 'Press [C] to Open Gear Workstation (Crafting Workbench)';
      } else if (!p.modalOpen && isNearShop()) {
        nextPrompt = 'Press [E] to Open Trade Shop';
      } else if (!p.modalOpen && isNearManor()) {
        nextPrompt = `Press [M] or [E] to Upgrade Manor (Lv.${p.manorLv})`;
      } else if (!p.modalOpen && isNearOp()) {
        const opTitle =
          p.operationChapterId === 'fall_forest_adventure'
            ? 'Operation: Fall Forest Adventure'
            : 'Operation: Black Mire Signal';
        nextPrompt = `Press [O] or [E] for Area ${opTitle}`;
      } else if (!p.modalOpen && isNearCore()) {
        nextPrompt = 'Press [G] or [E] for Infected Horde Defense · [V] Repair Core';
      } else if (!p.modalOpen && isNearBush() && bushGroup.visible) {
        nextPrompt = `Hemp Bush (${bushHP}%) — Press [F] or Left-Click to Harvest`;
      } else if (!p.modalOpen && isNearRock() && rockGroup.visible) {
        nextPrompt = `Mining Rock (${rockHP}%) — Equip Stone Pickaxe [2] & Left-Click to Mine`;
      } else if (!p.modalOpen && isNearTree() && treeGroup.visible) {
        nextPrompt = `Tree (${treeHP}%) — Equip Stone Axe [1] & Left-Click to Chop`;
      } else if (!p.modalOpen) {
        const nearNode = getNearestForestNode(undefined, 4.4);
        const chest = getNearbyChest(3.2);
        if (chest) {
          nextPrompt = `Press [E] or [F] to Open ${chest.def.chestTitle} (${chest.def.landmarkName})`;
        } else if (nearNode) {
          const def = GATHER_NODE_DEFS[nearNode.kind];
          const toolHint =
            def.tool === 'axe'
              ? 'Equip Axe [1] & Left-Click'
              : def.tool === 'pickaxe'
              ? 'Equip Pickaxe [2] & Left-Click'
              : 'Press [E]/[F] to Gather';
          nextPrompt = `${def.name} (${Math.round((nearNode.hp / nearNode.maxHp) * 100)}%) — ${toolHint}`;
        } else if (isNearRiverBank()) {
          nextPrompt = 'Fall Forest River — Press [E] or [F] to Fish (Salmon / Eel / Shrimp)';
        } else {
          const lmLabel = getNearbyLandmarkLabel();
          if (lmLabel) nextPrompt = `Exploring: ${lmLabel}`;
        }
      }

      if (nextPrompt !== lastPrompt) {
        lastPrompt = nextPrompt;
        p.onPromptChange(nextPrompt || null);
      }

      camera.updateMatrixWorld();
      const viewW = container.clientWidth;
      const viewH = container.clientHeight;
      for (let i = floatingDamages.length - 1; i >= 0; i--) {
        const fd = floatingDamages[i];
        fd.life -= dt;
        if (fd.life <= 0) {
          fd.el.remove();
          floatingDamages.splice(i, 1);
          continue;
        }
        fd.velY = Math.max(0.45, fd.velY - 1.6 * dt);
        fd.worldPos.x += fd.velX * dt;
        fd.worldPos.y += fd.velY * dt;
        fd.worldPos.z += fd.velZ * dt;

        _projVec.copy(fd.worldPos).project(camera);
        if (_projVec.z > 1 || _projVec.z < -1) {
          fd.el.style.opacity = '0';
          continue;
        }

        const sx = (_projVec.x * 0.5 + 0.5) * viewW;
        const sy = (-_projVec.y * 0.5 + 0.5) * viewH;
        const progress = 1 - fd.life / fd.maxLife;
        const popScale =
          progress < 0.16
            ? (fd.isHead ? 1.4 : fd.isCrit ? 1.28 : 1.15) -
              (progress / 0.16) * (fd.isHead ? 0.32 : fd.isCrit ? 0.24 : 0.17)
            : 1 - progress * 0.1;
        const opacity = progress < 0.62 ? 1 : Math.max(0, 1 - (progress - 0.62) / 0.38);
        fd.el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${popScale.toFixed(3)})`;
        fd.el.style.opacity = opacity.toFixed(2);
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
      syncCombatStateRef.current = null;
      soundEngine.stopMusic();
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
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
          obj.geometry.dispose();
          const disposeMat = (m: THREE.Material) => {
            if (obj.userData?.disposeMap && 'map' in m && m.map instanceof THREE.Texture) {
              m.map.dispose();
            }
            m.dispose();
          };
          if (Array.isArray(obj.material)) {
            obj.material.forEach(disposeMat);
          } else {
            disposeMat(obj.material);
          }
        }
      });
      while (floatingDamages.length > 0) {
        const fd = floatingDamages.pop();
        fd?.el.remove();
      }
      tracerGeo.dispose();
      sparkGeo.dispose();
      impactRingGeo.dispose();
      textures.dispose();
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
      <div
        ref={dmgLayerRef}
        className="pointer-events-none absolute inset-0 overflow-hidden z-10"
      />
      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-950/90 text-slate-200 z-40">
          <p className="text-sm font-medium">3D graphics context paused — restoring island viewport...</p>
        </div>
      )}
    </div>
  );
};
