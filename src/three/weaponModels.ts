import * as THREE from 'three';
import { EDITION_INFO } from '../data/gameData';
import { OwnedWeapon } from '../types/game';
import { ProceduralTextureSet } from './proceduralTextures';

function makeExtrudedProfile(
  pts: [number, number][],
  thickness: number,
  bevel = 0.006,
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    shape.lineTo(pts[i][0], pts[i][1]);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.translate(0, 0, -thickness / 2);
  geo.rotateY(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function makeLatheZ(
  profile: [number, number][],
  segments = 16,
): THREE.BufferGeometry {
  // profile is [radius, zPos] -> LatheGeometry revolves [radius, y] around Y, then rotateX(-PI/2) maps +Y to -Z (forward)
  const vecs = profile.map(([r, z]) => new THREE.Vector2(Math.max(0.001, r), z));
  const geo = new THREE.LatheGeometry(vecs, segments);
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function buildGunUnit3D(
  w: OwnedWeapon,
  textures: ProceduralTextureSet,
  isLeftHand = false,
): THREE.Group {
  const g = new THREE.Group();
  const edMeta = EDITION_INFO[w.edition || 'standard'] || EDITION_INFO.standard;
  const paintNum = w.paintHex ? parseInt(w.paintHex.replace('#', ''), 16) : null;
  const editionColor =
    paintNum !== null && !Number.isNaN(paintNum)
      ? paintNum
      : w.edition && w.edition !== 'standard'
      ? edMeta.colorHex
      : w.color || 0x475569;
  const accentColor = parseInt(edMeta.accentHex.replace('#', ''), 16);
  const lensColor = parseInt(edMeta.lensHex.replace('#', ''), 16);

  const primaryMetalMat = new THREE.MeshStandardMaterial({
    color: editionColor,
    map: textures.gunmetalMap,
    bumpMap: textures.gunmetalBump,
    bumpScale: 0.004,
    metalness: w.edition === 'collector' || w.edition === 'cyber' ? 0.86 : 0.68,
    roughness: w.edition === 'collector' ? 0.18 : 0.3,
  });

  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    map: textures.gunmetalMap,
    bumpMap: textures.gunmetalBump,
    bumpScale: 0.003,
    metalness: 0.82,
    roughness: 0.28,
  });

  const carbonGripMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    map: textures.carbonFiberMap,
    metalness: 0.22,
    roughness: 0.6,
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    metalness: 0.78,
    roughness: 0.24,
    emissive: w.edition === 'cyber' || w.edition === 'crimson' ? accentColor : 0x000000,
    emissiveIntensity: w.edition === 'cyber' || w.edition === 'crimson' ? 0.32 : 0,
  });

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x9a5b25,
    map: textures.woodGrainMap,
    metalness: 0.06,
    roughness: 0.68,
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.92,
    roughness: 0.16,
  });

  const opticGlowMat = new THREE.MeshBasicMaterial({ color: lensColor });

  const isPistol =
    w.type === 'Pistol' || w.id === 'shadowfly' || w.id === 'crimson_dualies';
  const isBullpup =
    w.id === 'tavor' || w.id === 'type95' || w.id === 'famas' || w.id === 'aug';
  const isClassicWood =
    !w.paintHex &&
    w.edition === 'standard' &&
    (w.id === 'mondragon' ||
      w.id === 'm870' ||
      w.id === 'thompson' ||
      w.id === 'ak47' ||
      w.id === 'mosin');
  const isHeavyLauncher =
    w.id === 'howitzer' || w.id === 'assault_gl' || w.id === 'bazooka';
  const isFlame =
    w.id === 'flamethrower' || w.id === 'bionic_flame' || w.id === 'fungus_flame';
  const isEnergyOrBio =
    w.id === 'donar' ||
    w.id === 'electric_arc' ||
    w.id === 'biot' ||
    w.id === 'acid_gun' ||
    w.id === 'venomfang' ||
    w.id === 'spider_venom' ||
    w.id === 'scorpion_tail' ||
    w.id === 'heliconia';

  if (isPistol) {
    // Contoured pistol frame + ergonomic beaver-tail grip + trigger guard
    const frameGeo = makeExtrudedProfile(
      [
        [-0.08, -0.005],
        [0.18, -0.005],
        [0.17, 0.025],
        [-0.065, 0.025],
        [-0.09, 0.008],
        [-0.125, -0.14],
        [-0.055, -0.145],
        [-0.03, -0.035],
        [0.035, -0.035],
        [0.045, -0.005],
      ],
      0.034,
      0.004,
    );
    const frame = new THREE.Mesh(frameGeo, carbonGripMat);
    g.add(frame);

    // Sculpted beveled slide with rear serrations & angled front nose
    const slideGeo = makeExtrudedProfile(
      [
        [-0.082, 0.024],
        [0.188, 0.024],
        [0.176, 0.062],
        [-0.072, 0.062],
        [-0.085, 0.046],
      ],
      0.036,
      0.004,
    );
    const slide = new THREE.Mesh(slideGeo, primaryMetalMat);
    g.add(slide);

    // Trigger & trigger guard loop
    const guard = new THREE.Mesh(
      new THREE.TorusGeometry(0.024, 0.0045, 6, 12, Math.PI * 1.15),
      darkSteelMat,
    );
    guard.rotation.y = Math.PI / 2;
    guard.rotation.x = Math.PI;
    guard.position.set(0, -0.022, -0.025);
    const trigger = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.022, 0.008), chromeMat);
    trigger.position.set(0, -0.018, -0.018);
    trigger.rotation.x = 0.35;
    g.add(guard, trigger);

    // Turned steel barrel + muzzle crown
    const pBarrel = new THREE.Mesh(
      makeLatheZ(
        [
          [0.012, 0.14],
          [0.013, 0.21],
          [0.009, 0.215],
        ],
        12,
      ),
      chromeMat,
    );
    pBarrel.position.set(0, 0.042, 0);
    g.add(pBarrel);

    // Iron sights (glowing tritium dots)
    const rearSight = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.014, 0.016), darkSteelMat);
    rearSight.position.set(0, 0.069, 0.065);
    const frontSight = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.014, 0.016), darkSteelMat);
    frontSight.position.set(0, 0.069, -0.165);
    const frontDot = new THREE.Mesh(new THREE.SphereGeometry(0.0035, 6, 6), opticGlowMat);
    frontDot.position.set(0, 0.072, -0.158);
    g.add(rearSight, frontSight, frontDot);

    // Optional suppressor
    if ((w.attachments?.muzzle || 1) >= 2) {
      const supp = new THREE.Mesh(
        makeLatheZ(
          [
            [0.013, 0.2],
            [0.021, 0.21],
            [0.021, 0.34],
            [0.016, 0.345],
          ],
          14,
        ),
        w.edition === 'standard' ? darkSteelMat : accentMat,
      );
      supp.position.set(0, 0.042, 0);
      g.add(supp);
    }

    if (w.edition !== 'standard' || w.paintHex || (w.enhanceLv || 0) >= 5) {
      const railAccent = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.009, 0.19), accentMat);
      railAccent.position.set(0, 0.043, -0.055);
      g.add(railAccent);
    }
  } else {
    // --- FULL RIFLE / SMG / SHOTGUN / SNIPER / HEAVY / ENERGY CHASSIS ---
    // 1) Sculpted beveled receiver profile
    const recLenBack = isBullpup ? -0.22 : -0.14;
    const recLenFwd = w.type === 'SMG' ? 0.16 : 0.21;
    const recGeo = makeExtrudedProfile(
      [
        [recLenBack, -0.02],
        [-0.08, -0.032],
        [0.04, -0.032],
        [0.06, -0.022],
        [recLenFwd, -0.022],
        [recLenFwd, 0.056],
        [recLenBack + 0.015, 0.056],
        [recLenBack, 0.035],
      ],
      0.054,
      0.006,
    );
    const receiver = new THREE.Mesh(recGeo, primaryMetalMat);
    g.add(receiver);

    // Ejection port + chrome bolt carrier detail
    const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.018, 0.075), chromeMat);
    bolt.position.set(0.026, 0.034, -0.03);
    const chargeHandle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.006, 0.006, 0.032, 8),
      darkSteelMat,
    );
    chargeHandle.rotation.z = Math.PI / 2;
    chargeHandle.position.set(0.038, 0.034, -0.05);
    g.add(bolt, chargeHandle);

    // 2) Ergonomic Pistol Grip + Trigger Guard + Curved Trigger
    const gripGeo = makeExtrudedProfile(
      [
        [-0.095, -0.025],
        [-0.042, -0.025],
        [-0.065, -0.145],
        [-0.125, -0.148],
        [-0.105, -0.065],
      ],
      0.036,
      0.005,
    );
    const grip = new THREE.Mesh(gripGeo, carbonGripMat);
    g.add(grip);

    const tGuard = new THREE.Mesh(
      new THREE.TorusGeometry(0.026, 0.0045, 6, 12, Math.PI * 1.1),
      darkSteelMat,
    );
    tGuard.rotation.y = Math.PI / 2;
    tGuard.rotation.x = Math.PI;
    tGuard.position.set(0, -0.032, 0.025);
    const trigger = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.025, 0.008), chromeMat);
    trigger.position.set(0, -0.032, 0.032);
    trigger.rotation.x = 0.35;
    g.add(tGuard, trigger);

    // 3) Segmented Top Picatinny Rail
    const railBase = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.01, 0.32), darkSteelMat);
    railBase.position.set(0, 0.065, -0.04);
    g.add(railBase);
    for (let r = 0; r < 10; r++) {
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.006, 0.016), darkSteelMat);
      tooth.position.set(0, 0.072, 0.1 - r * 0.03);
      g.add(tooth);
    }

    // 4) Edition / Paint / Enhancement side trim rails
    if (w.edition !== 'standard' || w.paintHex || (w.enhanceLv || 0) >= 5) {
      const trimL = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.016, 0.3), accentMat);
      trimL.position.set(-0.032, 0.022, -0.03);
      const trimR = trimL.clone();
      trimR.position.x = 0.032;
      g.add(trimL, trimR);
    }

    // 5) Handguard / Shroud (Wood, Tactical M-LOK, or Heavy Tube)
    const hgLen = w.type === 'Sniper' ? 0.28 : w.type === 'SMG' ? 0.14 : 0.22;
    const hgStart = recLenFwd;
    const hgGeo = makeExtrudedProfile(
      [
        [hgStart - 0.01, -0.014],
        [hgStart + hgLen, -0.008],
        [hgStart + hgLen - 0.015, 0.052],
        [hgStart - 0.01, 0.052],
      ],
      0.048,
      0.005,
    );
    const handguard = new THREE.Mesh(
      hgGeo,
      isClassicWood ? woodMat : w.type === 'SMG' ? carbonGripMat : darkSteelMat,
    );
    g.add(handguard);

    // M-LOK cooling slots on tactical rifles/SMGs/snipers
    if (!isClassicWood) {
      for (let v = 0; v < 4; v++) {
        const slot = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.01, 0.024), accentMat);
        slot.position.set(0, 0.02, -(hgStart + 0.035 + v * 0.045));
        g.add(slot);
      }
    }

    // 6) Turned Lathe Barrel + Gas Block + Fluted Muzzle Brake / Suppressor
    const barrelStart = hgStart + hgLen - 0.02;
    const barrelLen =
      w.type === 'Sniper' ? 0.38 : w.type === 'SMG' ? 0.14 : isHeavyLauncher ? 0.26 : 0.22;
    const bRad = isHeavyLauncher ? 0.034 : w.type === 'Sniper' ? 0.017 : 0.014;
    const barrelEnd = barrelStart + barrelLen;

    const barrelGeo = makeLatheZ(
      [
        [bRad * 1.25, barrelStart],
        [bRad * 1.25, barrelStart + 0.04],
        [bRad, barrelStart + 0.045],
        [bRad, barrelEnd - 0.03],
        [bRad * 1.38, barrelEnd - 0.025],
        [bRad * 1.38, barrelEnd],
        [bRad * 0.72, barrelEnd + 0.002],
      ],
      14,
    );
    const barrel = new THREE.Mesh(barrelGeo, darkSteelMat);
    barrel.position.set(0, 0.026, 0);
    g.add(barrel);

    // Front sight post / gas block
    const gasBlock = new THREE.Mesh(
      makeExtrudedProfile(
        [
          [barrelStart + 0.02, 0.015],
          [barrelStart + 0.055, 0.015],
          [barrelStart + 0.042, 0.078],
          [barrelStart + 0.03, 0.078],
        ],
        0.022,
        0.002,
      ),
      darkSteelMat,
    );
    g.add(gasBlock);

    // Muzzle device (Suppressor when Muzzle Lv >= 2, otherwise slotted compensator)
    if ((w.attachments?.muzzle || 1) >= 2 && !isFlame && !isHeavyLauncher) {
      const supp = new THREE.Mesh(
        makeLatheZ(
          [
            [bRad * 1.1, barrelEnd],
            [0.026, barrelEnd + 0.01],
            [0.026, barrelEnd + 0.135],
            [0.02, barrelEnd + 0.145],
          ],
          16,
        ),
        w.edition === 'standard' ? carbonGripMat : accentMat,
      );
      supp.position.set(0, 0.026, 0);
      g.add(supp);
    } else if (isHeavyLauncher) {
      const bell = new THREE.Mesh(
        makeLatheZ(
          [
            [0.034, barrelEnd - 0.01],
            [0.056, barrelEnd + 0.06],
            [0.056, barrelEnd + 0.09],
            [0.04, barrelEnd + 0.092],
          ],
          16,
        ),
        accentMat,
      );
      bell.position.set(0, 0.026, 0);
      g.add(bell);
    }

    // 7) Buttstock (unless ultra-compact uzi)
    if (w.id !== 'uzi' && !isBullpup) {
      const stockMat = isClassicWood
        ? woodMat
        : (w.attachments?.stock || 1) >= 3
        ? primaryMetalMat
        : carbonGripMat;
      const stockProfile: [number, number][] =
        w.type === 'Sniper'
          ? [
              [recLenBack, 0.044],
              [recLenBack - 0.18, 0.058], // Cheek riser
              [recLenBack - 0.25, 0.045],
              [recLenBack - 0.25, -0.09],
              [recLenBack - 0.16, -0.075],
              [recLenBack - 0.07, -0.025],
              [recLenBack, -0.01],
            ]
          : [
              [recLenBack, 0.044],
              [recLenBack - 0.22, 0.038],
              [recLenBack - 0.23, -0.08],
              [recLenBack - 0.16, -0.07],
              [recLenBack - 0.06, -0.02],
              [recLenBack, -0.01],
            ];
      const stock = new THREE.Mesh(makeExtrudedProfile(stockProfile, 0.042, 0.005), stockMat);
      g.add(stock);
      // Rubber buttpad
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.118, 0.018), darkSteelMat);
      pad.position.set(0, -0.02, -(recLenBack - 0.232));
      g.add(pad);
    }

    // 8) Weapon-specific Magazines, Drums, Pumps, Fuel Tanks & Energy Coils
    if (w.id === 'thompson') {
      const drum = new THREE.Mesh(
        new THREE.CylinderGeometry(0.082, 0.082, 0.05, 18),
        darkSteelMat,
      );
      drum.rotation.z = Math.PI / 2;
      drum.position.set(0, -0.1, -0.06);
      const drumRim = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.008, 8, 18), chromeMat);
      drumRim.rotation.y = Math.PI / 2;
      drumRim.position.set(0.026, -0.1, -0.06);
      g.add(drum, drumRim);
    } else if (w.id === 'howitzer' || w.id === 'assault_gl') {
      const cylinder = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.075, 0.14, 16),
        primaryMetalMat,
      );
      cylinder.rotation.x = Math.PI / 2;
      cylinder.position.set(0, 0.01, -0.14);
      g.add(cylinder);
    } else if (w.type === 'Shotgun') {
      const tube = new THREE.Mesh(
        new THREE.CylinderGeometry(0.015, 0.015, hgLen + barrelLen * 0.72, 12),
        darkSteelMat,
      );
      tube.rotation.x = Math.PI / 2;
      tube.position.set(0, -0.006, -(hgStart + (hgLen + barrelLen * 0.6) * 0.45));
      const pump = new THREE.Mesh(
        makeExtrudedProfile(
          [
            [hgStart + 0.04, -0.032],
            [hgStart + 0.21, -0.032],
            [hgStart + 0.2, 0.005],
            [hgStart + 0.05, 0.005],
          ],
          0.054,
          0.006,
        ),
        isClassicWood ? woodMat : carbonGripMat,
      );
      g.add(tube, pump);
    } else if (isFlame) {
      // Twin pressurized fuel canisters + braided fuel hose
      const tankMat = new THREE.MeshStandardMaterial({
        color: w.id === 'fungus_flame' ? 0x10b981 : 0xdc2626,
        metalness: 0.45,
        roughness: 0.35,
      });
      const tank = new THREE.Mesh(
        makeLatheZ(
          [
            [0.032, -0.08],
            [0.038, -0.06],
            [0.038, 0.09],
            [0.02, 0.115],
          ],
          14,
        ),
        tankMat,
      );
      tank.position.set(0.048, -0.06, 0);
      const hoseCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.048, -0.06, -0.115),
        new THREE.Vector3(0.06, -0.04, -0.24),
        new THREE.Vector3(0.01, 0.01, -0.35),
      ]);
      const hose = new THREE.Mesh(
        new THREE.TubeGeometry(hoseCurve, 10, 0.01, 8, false),
        darkSteelMat,
      );
      const pilotFlame = new THREE.Mesh(
        new THREE.SphereGeometry(0.016, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xf97316 }),
      );
      pilotFlame.position.set(0, 0.01, -(barrelEnd + 0.02));
      g.add(tank, hose, pilotFlame);
    } else {
      // Curved magazine for AK/SMGs, straight tactical mag for ARs/Snipers
      const curved =
        w.id === 'ak47' || w.id === 'type95' || w.id === 'mp5' || w.id === 'vector';
      const magX = isBullpup ? -0.16 : 0.09;
      const magGeo = curved
        ? makeExtrudedProfile(
            [
              [magX - 0.032, -0.028],
              [magX + 0.032, -0.028],
              [magX + 0.062, -0.185],
              [magX + 0.004, -0.195],
              [magX - 0.02, -0.105],
            ],
            0.032,
            0.004,
          )
        : makeExtrudedProfile(
            [
              [magX - 0.028, -0.028],
              [magX + 0.028, -0.028],
              [magX + 0.038, -0.175],
              [magX - 0.018, -0.175],
            ],
            0.032,
            0.004,
          );
      const mag = new THREE.Mesh(magGeo, darkSteelMat);
      g.add(mag);
    }

    // 9) Optics (Turned Sniper Scope with mounts, or Tactical Holo Sight)
    if (w.type === 'Sniper') {
      const scope = new THREE.Mesh(
        makeLatheZ(
          [
            [0.024, -0.12], // Ocular bell
            [0.024, -0.06],
            [0.015, -0.045], // Tube
            [0.015, 0.05],
            [0.03, 0.095], // Objective bell
            [0.03, 0.16],
          ],
          16,
        ),
        darkSteelMat,
      );
      scope.position.set(0, 0.108, 0);
      const ring1 = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.034, 0.022), darkSteelMat);
      ring1.position.set(0, 0.086, 0.035);
      const ring2 = ring1.clone();
      ring2.position.z = -0.04;
      const turret = new THREE.Mesh(
        new THREE.CylinderGeometry(0.011, 0.011, 0.016, 10),
        accentMat,
      );
      turret.position.set(0, 0.126, 0);
      const ocularLens = new THREE.Mesh(new THREE.CircleGeometry(0.02, 12), opticGlowMat);
      ocularLens.position.set(0, 0.108, 0.122);
      g.add(scope, ring1, ring2, turret, ocularLens);

      // Folded tactical bipod under fore-end
      const bipodMount = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.02, 0.036), darkSteelMat);
      bipodMount.position.set(0, -0.018, -(barrelStart - 0.02));
      [-0.026, 0.026].forEach((bx) => {
        const leg = new THREE.Mesh(
          new THREE.CylinderGeometry(0.006, 0.008, 0.16, 8),
          chromeMat,
        );
        leg.rotation.x = Math.PI / 2 - 0.14;
        leg.position.set(bx, -0.034, -(barrelStart - 0.09));
        g.add(leg);
      });
      g.add(bipodMount);
    } else if (
      w.type === 'Assault Rifle' ||
      w.id === 'ump9' ||
      w.id === 'vector' ||
      w.id === 'p90' ||
      w.id === 'ksg' ||
      w.id === 'rds' ||
      w.id === 'lss' ||
      w.id === 'serpent_lss' ||
      w.id === 'bionic_basilisk' ||
      w.id === 'sam_tactical' ||
      (w.attachments?.sight || 1) >= 2
    ) {
      const hoodGeo = makeExtrudedProfile(
        [
          [-0.035, 0.074],
          [0.045, 0.074],
          [0.045, 0.116],
          [0.025, 0.124],
          [-0.025, 0.124],
          [-0.035, 0.108],
        ],
        0.04,
        0.003,
      );
      const hood = new THREE.Mesh(hoodGeo, darkSteelMat);
      const dot = new THREE.Mesh(new THREE.CircleGeometry(0.012, 12), opticGlowMat);
      dot.position.set(0, 0.099, 0.038);
      g.add(hood, dot);
    }

    // 10) Energy / Bio-Weapon glowing accelerator coils + bio canister
    if (isEnergyOrBio) {
      const coilCol =
        w.id === 'biot' || w.id === 'acid_gun' || w.id === 'venomfang' || w.id === 'heliconia'
          ? 0x10b981
          : w.id === 'spider_venom'
          ? 0xc084fc
          : w.id === 'scorpion_tail'
          ? 0xf59e0b
          : 0x22d3ee;
      const coilMat = new THREE.MeshBasicMaterial({ color: coilCol });
      for (let c = 0; c < 3; c++) {
        const coil = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.009, 8, 18), coilMat);
        coil.position.set(0, 0.026, -(barrelStart + 0.02 + c * 0.068));
        g.add(coil);
      }
      const vial = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.018, 0.11, 10),
        coilMat,
      );
      vial.rotation.x = Math.PI / 2;
      vial.position.set(-0.036, 0.036, -0.05);
      g.add(vial);
    }
  }

  if (isLeftHand) {
    g.position.x = -0.64;
  }
  return g;
}

function buildBowOrCrossbow3D(
  w: OwnedWeapon,
  textures: ProceduralTextureSet,
): THREE.Group {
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
    map: w.id === 'simple_bow' ? textures.woodGrainMap : textures.carbonFiberMap,
    metalness: w.id === 'simple_bow' ? 0.08 : 0.65,
    roughness: w.id === 'simple_bow' ? 0.72 : 0.3,
  });
  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    map: textures.gunmetalMap,
    metalness: 0.8,
    roughness: 0.25,
  });
  const stringMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
  const tipMat = new THREE.MeshBasicMaterial({
    color: w.id === 'tidebreaker_bow' || w.id === 'carbon_crossbow' ? 0x22d3ee : accentColor,
  });

  if (w.id === 'carbon_crossbow') {
    const stock = new THREE.Mesh(
      makeExtrudedProfile(
        [
          [-0.26, -0.04],
          [-0.12, -0.02],
          [-0.08, -0.13],
          [-0.03, -0.13],
          [0.01, -0.02],
          [0.34, -0.01],
          [0.34, 0.045],
          [-0.26, 0.04],
        ],
        0.048,
        0.005,
      ),
      limbMat,
    );
    const prodCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.3, 0.02, -0.22),
      new THREE.Vector3(-0.14, 0.03, -0.32),
      new THREE.Vector3(0, 0.03, -0.34),
      new THREE.Vector3(0.14, 0.03, -0.32),
      new THREE.Vector3(0.3, 0.02, -0.22),
    ]);
    const prod = new THREE.Mesh(
      new THREE.TubeGeometry(prodCurve, 16, 0.018, 8, false),
      darkMetal,
    );
    [-0.3, 0.3].forEach((cx) => {
      const cam = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.016, 12), tipMat);
      cam.position.set(cx, 0.02, -0.22);
      g.add(cam);
    });
    const bowString = new THREE.Mesh(
      new THREE.CylinderGeometry(0.003, 0.003, 0.6, 6),
      stringMat,
    );
    bowString.rotation.z = Math.PI / 2;
    bowString.position.set(0, 0.03, -0.16);
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.44, 8), stringMat);
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(0, 0.052, -0.2);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.065, 4), tipMat);
    tip.rotation.x = -Math.PI / 2;
    tip.position.set(0, 0.052, -0.44);
    g.add(stock, prod, bowString, bolt, tip);
  } else {
    // Sculpted recurve / compound bow
    const riser = new THREE.Mesh(
      makeExtrudedProfile(
        [
          [-0.04, -0.13],
          [0.03, -0.09],
          [0.045, 0.0],
          [0.03, 0.09],
          [-0.04, 0.13],
          [-0.06, 0.08],
          [-0.02, 0.0],
          [-0.06, -0.08],
        ],
        0.032,
        0.004,
      ),
      darkMetal,
    );
    riser.position.set(-0.08, 0.03, -0.14);

    const limbCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.08, -0.34, -0.04),
      new THREE.Vector3(-0.08, -0.18, -0.16),
      new THREE.Vector3(-0.08, 0.03, -0.18),
      new THREE.Vector3(-0.08, 0.24, -0.16),
      new THREE.Vector3(-0.08, 0.38, -0.04),
    ]);
    const limbs = new THREE.Mesh(
      new THREE.TubeGeometry(limbCurve, 20, 0.014, 8, false),
      limbMat,
    );
    const bowString = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0035, 0.0035, 0.72, 6),
      stringMat,
    );
    bowString.position.set(-0.08, 0.02, -0.04);
    const arrowShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.007, 0.007, 0.56, 8),
      stringMat,
    );
    arrowShaft.rotation.x = Math.PI / 2;
    arrowShaft.position.set(-0.06, 0.04, -0.24);
    const arrowTip = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.065, 4), tipMat);
    arrowTip.rotation.x = -Math.PI / 2;
    arrowTip.position.set(-0.06, 0.04, -0.54);
    g.add(riser, limbs, bowString, arrowShaft, arrowTip);
  }
  return g;
}

function buildMeleeOrTool3D(
  w: OwnedWeapon,
  textures: ProceduralTextureSet,
): THREE.Group {
  const g = new THREE.Group();
  const edMeta = EDITION_INFO[w.edition || 'standard'] || EDITION_INFO.standard;
  const paintNum = w.paintHex ? parseInt(w.paintHex.replace('#', ''), 16) : null;
  const skinHex =
    paintNum !== null && !Number.isNaN(paintNum)
      ? paintNum
      : w.edition && w.edition !== 'standard'
      ? edMeta.colorHex
      : w.color || 0x94a3b8;
  const accentColor = parseInt(edMeta.accentHex.replace('#', ''), 16);

  const bladeMat = new THREE.MeshStandardMaterial({
    color: skinHex,
    map: textures.gunmetalMap,
    bumpMap: textures.gunmetalBump,
    bumpScale: 0.004,
    metalness: 0.85,
    roughness: 0.2,
  });
  const handleMat = new THREE.MeshStandardMaterial({
    color: w.id === 'axe' || w.id === 'pickaxe' ? 0x9a5b25 : 0x1e293b,
    map: w.id === 'axe' || w.id === 'pickaxe' ? textures.woodGrainMap : textures.carbonFiberMap,
    roughness: 0.72,
    metalness: 0.1,
  });
  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    map: textures.gunmetalMap,
    metalness: 0.8,
    roughness: 0.3,
  });

  if (w.id === 'axe' || w.id === 'pickaxe') {
    const shaftCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.24, 0.16),
      new THREE.Vector3(0, -0.02, 0.02),
      new THREE.Vector3(0, 0.2, -0.18),
    ]);
    const shaft = new THREE.Mesh(
      new THREE.TubeGeometry(shaftCurve, 12, 0.022, 10, false),
      handleMat,
    );
    g.add(shaft);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.09, 10), darkMetal);
    collar.position.set(0, 0.18, -0.16);
    collar.rotation.x = 0.75;
    g.add(collar);

    if (w.id === 'axe') {
      // Sculpted bearded Viking/camping axe blade
      const axeHead = new THREE.Mesh(
        makeExtrudedProfile(
          [
            [-0.02, -0.04],
            [0.14, -0.11],
            [0.16, 0.08],
            [-0.03, 0.04],
          ],
          0.026,
          0.005,
        ),
        bladeMat,
      );
      axeHead.position.set(0, 0.18, -0.18);
      axeHead.rotation.x = 0.65;
      g.add(axeHead);
    } else {
      // Curved forged mining pickaxe head
      const pickGeo = makeExtrudedProfile(
        [
          [-0.2, -0.03],
          [-0.04, 0.025],
          [0.04, 0.025],
          [0.2, -0.03],
          [0.04, -0.01],
          [-0.04, -0.01],
        ],
        0.034,
        0.004,
      );
      const pickHead = new THREE.Mesh(pickGeo, bladeMat);
      pickHead.position.set(0, 0.2, -0.18);
      pickHead.rotation.x = 0.65;
      g.add(pickHead);
    }
    return g;
  }

  if (w.id === 'steel_shield') {
    // Beveled hexagonal tactical ballistic shield with armored glass viewport & rivets
    const plate = new THREE.Mesh(
      new THREE.ExtrudeGeometry(
        (() => {
          const s = new THREE.Shape();
          s.moveTo(-0.18, 0.25);
          s.lineTo(0.18, 0.25);
          s.lineTo(0.22, 0.12);
          s.lineTo(0.19, -0.22);
          s.lineTo(0, -0.32);
          s.lineTo(-0.19, -0.22);
          s.lineTo(-0.22, 0.12);
          s.closePath();
          return s;
        })(),
        { depth: 0.038, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 },
      ),
      bladeMat,
    );
    plate.position.set(-0.14, 0.02, -0.12);

    const visorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.095, 0.06), darkMetal);
    visorFrame.position.set(-0.14, 0.15, -0.1);
    const visorGlass = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.065, 0.064),
      new THREE.MeshBasicMaterial({ color: parseInt(edMeta.lensHex.replace('#', ''), 16) }),
    );
    visorGlass.position.set(-0.14, 0.15, -0.1);
    const boss = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.055, 0),
      new THREE.MeshStandardMaterial({ color: accentColor, metalness: 0.8, roughness: 0.2 }),
    );
    boss.scale.z = 0.4;
    boss.position.set(-0.14, -0.02, -0.08);
    g.add(plate, visorFrame, visorGlass, boss);
    return g;
  }

  // Sculpted Katana / Zanbato / Sawblade
  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.022, 0.26, 10),
    handleMat,
  );
  handle.rotation.x = 0.72;
  const pommel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.018, 0.035, 10),
    darkMetal,
  );
  pommel.rotation.x = 0.72;
  pommel.position.set(0, -0.095, 0.095);

  const tsuba = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.014, 8), darkMetal);
  tsuba.rotation.x = 0.72;
  tsuba.position.set(0, 0.095, -0.095);

  const bladeLen = w.id === 'zanbato' ? 0.84 : 0.64;
  const bladeH = w.id === 'zanbato' ? 0.095 : 0.048;
  const bladeGeo = makeExtrudedProfile(
    [
      [0, -bladeH * 0.45],
      [bladeLen * 0.82, -bladeH * 0.38],
      [bladeLen, bladeH * 0.25],
      [bladeLen * 0.85, bladeH * 0.5],
      [0, bladeH * 0.45],
    ],
    0.012,
    0.003,
  );
  const blade = new THREE.Mesh(bladeGeo, bladeMat);
  blade.position.set(0, 0.095, -0.1);
  blade.rotation.x = -0.78;
  g.add(handle, pommel, tsuba, blade);
  return g;
}

export function buildWeaponViewModel3D(
  w: OwnedWeapon,
  textures: ProceduralTextureSet,
): THREE.Group {
  const root = new THREE.Group();
  if (w.isMelee) {
    root.add(buildMeleeOrTool3D(w, textures));
  } else if (w.type === 'Bow') {
    root.add(buildBowOrCrossbow3D(w, textures));
  } else if (w.id === 'shadowfly' || w.id === 'crimson_dualies') {
    root.add(buildGunUnit3D(w, textures, false), buildGunUnit3D(w, textures, true));
  } else {
    root.add(buildGunUnit3D(w, textures, false));
  }
  return root;
}
