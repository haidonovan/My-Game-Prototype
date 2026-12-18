import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { WEAPON_CATALOGUE } from '../data/weaponCatalogue';
import { OwnedWeapon } from '../types/game';
import { ProceduralTextureSet } from './proceduralTextures';
import { buildWeaponViewModel3D } from './weaponModels';

export interface WeaponModelRegistryEntry {
  id: string;
  glbUrl: string;
  glbAvailable: boolean;
  scale: [number, number, number];
  position: [number, number, number];
  rotation: [number, number, number];
  muzzleOffset: [number, number, number];
  supportsAttachments: boolean;
  placeholderNote: string;
}

const DEFAULT_SCALE: [number, number, number] = [1, 1, 1];
const DEFAULT_POS: [number, number, number] = [0, 0, 0];
const DEFAULT_ROT: [number, number, number] = [0, 0, 0];

function defaultMuzzleOffset(id: string): [number, number, number] {
  const cat = WEAPON_CATALOGUE[id]?.category || '';
  if (cat === 'Sniper Rifles') return [0, 0.032, -0.88];
  if (cat === 'Pistols & Dualies') return [0, 0.032, -0.32];
  if (cat === 'Shotguns') return [0, 0.032, -0.66];
  if (cat === 'Bows & Crossbows') return [0, 0.04, -0.58];
  if (cat === 'Melee & Shields' || cat === 'Gathering Tool') return [0, 0.04, -0.45];
  if (cat === 'Heavy & Evolved') return [0, 0.032, -0.78];
  return [0, 0.032, -0.68];
}

// Explicit GLB model registry mapping EVERY weapon ID to its own Sand3D GLB slot.
// When you add exported .glb files under public/models/weapons/<id>.glb,
// call registerWeaponGlb('<id>', '/models/weapons/<id>.glb') or flip glbAvailable: true.
export const WEAPON_MODEL_REGISTRY: Record<string, WeaponModelRegistryEntry> = (() => {
  const registry: Record<string, WeaponModelRegistryEntry> = {};
  Object.keys(WEAPON_CATALOGUE).forEach((id) => {
    const cat = WEAPON_CATALOGUE[id].category;
    const isMeleeOrTool = cat === 'Melee & Shields' || cat === 'Gathering Tool';
    registry[id] = {
      id,
      glbUrl: `/models/weapons/${id}.glb`,
      glbAvailable: false,
      scale: DEFAULT_SCALE,
      position: DEFAULT_POS,
      rotation: DEFAULT_ROT,
      muzzleOffset: defaultMuzzleOffset(id),
      supportsAttachments: !isMeleeOrTool,
      placeholderNote: 'Using procedural Sand3D CAD placeholder (drop .glb into public/models/weapons/)',
    };
  });
  return registry;
})();

const gltfLoader = new GLTFLoader();
const glbCache = new Map<string, THREE.Group>();

export function registerWeaponGlb(
  id: string,
  glbUrl: string,
  overrides?: Partial<Pick<WeaponModelRegistryEntry, 'scale' | 'position' | 'rotation' | 'muzzleOffset'>>,
) {
  const existing = WEAPON_MODEL_REGISTRY[id];
  WEAPON_MODEL_REGISTRY[id] = {
    id,
    glbUrl,
    glbAvailable: true,
    scale: overrides?.scale || existing?.scale || DEFAULT_SCALE,
    position: overrides?.position || existing?.position || DEFAULT_POS,
    rotation: overrides?.rotation || existing?.rotation || DEFAULT_ROT,
    muzzleOffset: overrides?.muzzleOffset || existing?.muzzleOffset || defaultMuzzleOffset(id),
    supportsAttachments: existing?.supportsAttachments ?? true,
    placeholderNote: 'Sand3D GLB registered',
  };
  glbCache.delete(id);
}

export function getWeaponRegistryEntry(id: string): WeaponModelRegistryEntry {
  return (
    WEAPON_MODEL_REGISTRY[id] || {
      id,
      glbUrl: `/models/weapons/${id}.glb`,
      glbAvailable: false,
      scale: DEFAULT_SCALE,
      position: DEFAULT_POS,
      rotation: DEFAULT_ROT,
      muzzleOffset: [0, 0.032, -0.68],
      supportsAttachments: true,
      placeholderNote: 'Unregistered weapon ID — using procedural placeholder',
    }
  );
}

export function getWeaponRegistryStats() {
  const entries = Object.values(WEAPON_MODEL_REGISTRY);
  const glbLoaded = entries.filter((e) => e.glbAvailable).length;
  return { total: entries.length, glbLoaded, placeholders: entries.length - glbLoaded };
}

/**
 * Resolves a weapon viewmodel from the registry:
 * 1) Synchronously returns the individual procedural CAD placeholder tagged with userData.modelSource = 'placeholder'
 *    so rendering is instant and zero 404s occur for missing GLBs.
 * 2) If entry.glbAvailable is true, asynchronously loads/caches the individual .glb via GLTFLoader,
 *    preserving original materials, geometry, attachments, and registry transform, then calls onGlbLoaded.
 */
export function resolveWeaponViewModel(
  w: OwnedWeapon,
  textures: ProceduralTextureSet,
  onGlbLoaded?: (glbGroup: THREE.Group, entry: WeaponModelRegistryEntry) => void,
): { group: THREE.Group; entry: WeaponModelRegistryEntry; source: 'glb' | 'placeholder' } {
  const entry = getWeaponRegistryEntry(w.id);

  if (entry.glbAvailable && glbCache.has(w.id)) {
    const cloned = glbCache.get(w.id)!.clone(true);
    cloned.scale.set(...entry.scale);
    cloned.position.set(...entry.position);
    cloned.rotation.set(...entry.rotation);
    cloned.userData.modelSource = 'glb';
    cloned.userData.weaponId = w.id;
    return { group: cloned, entry, source: 'glb' };
  }

  // Immediate individual procedural CAD placeholder (zero missing-asset crashes or 404 spam)
  const placeholder = buildWeaponViewModel3D(w, textures);
  placeholder.scale.set(...entry.scale);
  placeholder.position.set(...entry.position);
  placeholder.rotation.set(...entry.rotation);
  placeholder.userData.modelSource = 'placeholder';
  placeholder.userData.weaponId = w.id;

  if (entry.glbAvailable && onGlbLoaded) {
    gltfLoader.load(
      entry.glbUrl,
      (gltf) => {
        const root = gltf.scene;
        root.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.castShadow = false;
            obj.receiveShadow = false;
          }
        });
        glbCache.set(w.id, root);
        const clone = root.clone(true);
        clone.scale.set(...entry.scale);
        clone.position.set(...entry.position);
        clone.rotation.set(...entry.rotation);
        clone.userData.modelSource = 'glb';
        clone.userData.weaponId = w.id;
        onGlbLoaded(clone, entry);
      },
      undefined,
      () => {
        // Keep placeholder silently if GLB fails to fetch
      },
    );
  }

  return { group: placeholder, entry, source: 'placeholder' };
}
