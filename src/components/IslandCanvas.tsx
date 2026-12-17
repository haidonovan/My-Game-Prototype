import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  EDITION_INFO,
  OPERATION_CHAPTER,
  ZOMBIE_STATS,
  generateHordeWave,
  getEffectiveWeaponStats,
  rollZombieCrateDrop,
} from '../data/gameData';
import {
  HordeHudState,
  ModalType,
  OperationHudState,
  OwnedWeapon,
  ZombieKind,
} from '../types/game';
import { soundEngine } from '../utils/soundEngine';
import { createProceduralTextures } from '../three/proceduralTextures';
import { buildWeaponViewModel3D } from '../three/weaponModels';
import {
  buildCabin3D,
  buildDrone3D,
  buildForestCluster3D,
  buildGeneratorCore3D,
  buildHelipad3D,
  buildHempBush3D,
  buildIslandEnvironment3D,
  buildLootCrate3D,
  buildMeadowGrass3D,
  buildMiningRock3D,
  buildPond3D,
  buildShop3D,
  buildTargetDummy3D,
  buildTree3D,
  buildWorkbench3D,
  buildZombie3D,
  populateManorGroup3D,
} from '../three/worldModels';

interface IslandCanvasProps {
  equippedWeapon: OwnedWeapon;
  manorLv: number;
  modalOpen: boolean;
  reserveAmmo: number;
  operationStage: number | null;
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
    onToast,
    onPromptChange,
  });
  propsRef.current = {
    equippedWeapon,
    manorLv,
    modalOpen,
    reserveAmmo,
    operationStage,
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
    onToast,
    onPromptChange,
  };

  const viewModelRebuildRef = useRef<((w: OwnedWeapon) => void) | null>(null);
  const manorRebuildRef = useRef<((lv: number) => void) | null>(null);
  const syncCombatStateRef = useRef<((opStage: number | null, hWave: number | null) => void) | null>(null);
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
    syncCombatStateRef.current?.(operationStage, hordeWave);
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

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const textures = createProceduralTextures(maxAnisotropy);

    // Ocean, Island Terrain, Cobblestone Paths & Horizon Sea Stacks
    const islandEnv = buildIslandEnvironment3D(textures);
    scene.add(islandEnv);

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

    // LUSH ENVIRONMENT DETAILS (Pond, Cabins, Forest Clusters, Grass Meadows)
    const pondGroup = buildPond3D(textures);
    pondGroup.position.set(-11.5, 0.2, -6.5);
    scene.add(pondGroup);

    const cabinGroup = buildCabin3D(textures);
    cabinGroup.position.set(11.0, 0.2, 3.5);
    cabinGroup.rotation.y = -0.8;
    scene.add(cabinGroup);

    const forest1 = buildForestCluster3D(textures);
    forest1.position.set(-12.5, 0.2, 5.0);
    scene.add(forest1);

    const forest2 = buildForestCluster3D(textures);
    forest2.position.set(12.0, 0.2, -7.5);
    scene.add(forest2);

    const grassGroup = buildMeadowGrass3D();
    grassGroup.position.set(3.5, 0.2, 4.5);
    scene.add(grassGroup);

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
      zRig.group.position.set(Math.cos(angle) * radius, 0.2, Math.sin(angle) * radius);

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
        const stageDef = OPERATION_CHAPTER.stages.find((st) => st.stage === opStage);
        if (stageDef) {
          const hpScale = 1 + Math.min(3, propsRef.current.operationsCleared) * 0.12;
          const spawnList: ZombieKind[] = [];
          stageDef.enemies.forEach((entry) => {
            for (let i = 0; i < entry.count; i++) spawnList.push(entry.kind);
          });
          stageTotalCount = spawnList.length;
          spawnList.forEach((kind, idx) => {
            const angle = (idx / Math.max(1, spawnList.length)) * Math.PI * 2 + Math.random() * 0.35;
            const radius = 11.8 + Math.random() * 3.0;
            spawnZombie(kind, angle, radius, hpScale, 1, 1, 'player');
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
      const isPistol =
        w.type === 'Pistol' || w.id === 'shadowfly' || w.id === 'crimson_dualies';
      muzzleFlash.position.set(
        0,
        0.032,
        w.type === 'Sniper' ? -0.88 : isPistol ? -0.32 : -0.68,
      );
      viewGroup.add(buildWeaponViewModel3D(w, textures));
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
    let reloadAnimTime = 0;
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
    const isNearOp = () => distTo(opGroup) < 5.0;
    const isNearCore = () => distTo(coreGroup) < 4.8;
    const isNearTree = () => distTo(treeGroup) < 4.5;
    const isNearRock = () => distTo(rockGroup) < 4.5;
    const isNearBush = () => distTo(bushGroup) < 4.0;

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
        _raycaster.far = 4.4;
        const hits = _raycaster.intersectObjects([...targetHitMeshes, ...zombieHitMeshes], false);
        if (hits.length > 0) {
          const hit = hits[0];
          const isHead = hit.object.userData.targetZone === 'head';
          const totalCrit = Math.min(95, eff.critChance + p.gearCritBonus);
          const isCrit = isHead || Math.random() * 100 < totalCrit;
          const dmg = Math.round(
            eff.perPelletDmg * p.gearDmgMult * (isHead ? 1.7 : isCrit ? 1.45 : 1),
          );
          const zombieId = hit.object.userData.zombieId as number | undefined;
          if (zombieId) {
            const dealt = applyZombieDamage(zombieId, dmg, hit.point, isHead, eff.tracerHex, false);
            if (dealt > 0) {
              spawnFloatingDamage(hit.point, dmg, isCrit, isHead);
            }
            p.onHitZombie(dealt, isCrit, isHead);
            cleanupDeadZombies();
          } else {
            spawnSparks(hit.point, isHead ? 0xfacc15 : eff.tracerHex, isHead ? 9 : 7, isHead ? 1.25 : 1.0);
            spawnFloatingDamage(hit.point, dmg, isCrit, isHead);
            dummyHitTilt = Math.max(-0.45, dummyHitTilt - 0.25);
            p.onHitTarget(dmg, isCrit, isHead);
          }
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
        soundEngine.playShoot(w.type);

        const isExplosive =
          w.id === 'howitzer' || w.id === 'assault_gl' || w.id === 'bazooka';
        const pellets = w.pellets || 1;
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

        for (let i = 0; i < pellets; i++) {
          const dir = _baseDir.clone();
          dir.x += (Math.random() - 0.5) * eff.effectiveSpread;
          dir.y += (Math.random() - 0.5) * eff.effectiveSpread;
          dir.normalize();
          spawnTracer(dir, eff.tracerHex);

          _raycaster.set(_rayOrigin, dir);
          _raycaster.far = 48;
          const hits = _raycaster.intersectObjects([...targetHitMeshes, ...zombieHitMeshes], false);
          if (hits.length > 0) {
            const hit = hits[0];
            const isHead = hit.object.userData.targetZone === 'head';
            const isCrit = isHead || Math.random() * 100 < totalCrit;
            const dmg = Math.round(
              eff.perPelletDmg * p.gearDmgMult * (isHead ? 1.85 : isCrit ? 1.5 : 1),
            );
            if (isCrit) anyCrit = true;
            if (isHead) anyHeadshot = true;

            const zombieId = hit.object.userData.zombieId as number | undefined;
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
          else if (isNearOp()) p.onOpenModal('operation');
          else if (isNearCore()) p.onOpenModal('horde');
          else p.onToast('Walk closer to the Shop, Workbench, Manor, Helipad, or Outpost Core!');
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
        if (code === 'KeyF' && !p.modalOpen && isNearBush() && bushGroup.visible) {
          harvestBush();
          return;
        }
        if (code === 'KeyR' && !p.modalOpen) {
          reloadAnimTime = 0.85;
          soundEngine.playReload();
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
        velocityY -= 18 * dt;
        playerRig.position.y += velocityY * dt;
        if (playerRig.position.y > 11.5) {
          playerRig.position.y = 11.5;
          if (velocityY > 0) velocityY = 0;
        }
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
      dummyHitTilt = THREE.MathUtils.damp(dummyHitTilt, 0, 9, dt);
      dummyPivot.rotation.x = dummyHitTilt;

      if (reloadAnimTime > 0) {
        reloadAnimTime -= dt;
        const progress = 1 - (reloadAnimTime / 0.85);
        viewGroup.rotation.z = Math.sin(progress * Math.PI) * 0.45;
        viewGroup.rotation.x = 0.38 * Math.sin(progress * Math.PI) + recoilOffset * 1.2;
        viewGroup.position.y = -0.26 - 0.14 * Math.sin(progress * Math.PI);
      } else {
        viewGroup.rotation.z = THREE.MathUtils.damp(viewGroup.rotation.z, 0, 10, dt);
        viewGroup.rotation.x = THREE.MathUtils.damp(viewGroup.rotation.x, recoilOffset * 1.2, 10, dt);
        viewGroup.position.y = THREE.MathUtils.damp(viewGroup.position.y, -0.26, 10, dt);
      }
      viewGroup.position.z = -0.52 + recoilOffset;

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
            if (r > 15.8) {
              z.group.position.x *= 15.8 / r;
              z.group.position.z *= 15.8 / r;
            }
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
        crate.group.position.y = 0.45 + Math.sin(now * 0.005 + i) * 0.08;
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

      let nextPrompt = '';
      if (!p.modalOpen && isNearBench()) {
        nextPrompt = 'Press [C] to Open Gear Workstation (Crafting Workbench)';
      } else if (!p.modalOpen && isNearShop()) {
        nextPrompt = 'Press [E] to Open Trade Shop';
      } else if (!p.modalOpen && isNearManor()) {
        nextPrompt = `Press [M] or [E] to Upgrade Manor (Lv.${p.manorLv})`;
      } else if (!p.modalOpen && isNearOp()) {
        nextPrompt = 'Press [O] or [E] for Area Operation: Black Mire Signal';
      } else if (!p.modalOpen && isNearCore()) {
        nextPrompt = 'Press [G] or [E] for Infected Horde Defense · [V] Repair Core';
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
