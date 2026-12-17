import { PlayerState } from '../types/game';

const DB_NAME = 'outpost_island_local_db';
const DB_VERSION = 1;
const STORE_ACTIVE = 'active_save';
const STORE_SLOTS = 'test_slots';
const SLOTS_FALLBACK_KEY = 'outpost_island_test_slots_v1';

export interface LocalTestSaveSlot {
  id: string;
  label: string;
  savedAt: number;
  manorLv: number;
  combatLv: number;
  bestHordeWave: number;
  operationsCleared: number;
  nd: number;
  gb: number;
  gunsCount: number;
  data: PlayerState;
}

function openLocalDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_ACTIVE)) {
          db.createObjectStore(STORE_ACTIVE);
        }
        if (!db.objectStoreNames.contains(STORE_SLOTS)) {
          db.createObjectStore(STORE_SLOTS, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveActivePlayerToLocalDb(state: PlayerState): Promise<void> {
  const db = await openLocalDb();
  if (!db) return;
  try {
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_ACTIVE, 'readwrite');
      tx.objectStore(STORE_ACTIVE).put(state, 'current_player');
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    });
  } catch {
    db.close();
  }
}

export async function loadActivePlayerFromLocalDb(): Promise<PlayerState | null> {
  const db = await openLocalDb();
  if (!db) return null;
  try {
    return await new Promise<PlayerState | null>((resolve) => {
      const tx = db.transaction(STORE_ACTIVE, 'readonly');
      const req = tx.objectStore(STORE_ACTIVE).get('current_player');
      req.onsuccess = () => {
        db.close();
        resolve((req.result as PlayerState | undefined) || null);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    });
  } catch {
    db.close();
    return null;
  }
}

function readFallbackSlots(): LocalTestSaveSlot[] {
  try {
    const raw = localStorage.getItem(SLOTS_FALLBACK_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeFallbackSlots(slots: LocalTestSaveSlot[]): void {
  try {
    localStorage.setItem(SLOTS_FALLBACK_KEY, JSON.stringify(slots));
  } catch {
    // Ignore storage quota issues
  }
}

export async function listTestSaveSlots(): Promise<LocalTestSaveSlot[]> {
  const db = await openLocalDb();
  if (!db) return readFallbackSlots().sort((a, b) => b.savedAt - a.savedAt);
  try {
    return await new Promise<LocalTestSaveSlot[]>((resolve) => {
      const tx = db.transaction(STORE_SLOTS, 'readonly');
      const req = tx.objectStore(STORE_SLOTS).getAll();
      req.onsuccess = () => {
        db.close();
        const rows = (req.result as LocalTestSaveSlot[]) || [];
        resolve(rows.sort((a, b) => b.savedAt - a.savedAt));
      };
      req.onerror = () => {
        db.close();
        resolve(readFallbackSlots());
      };
    });
  } catch {
    db.close();
    return readFallbackSlots();
  }
}

export async function createTestSaveSlot(
  label: string,
  state: PlayerState,
): Promise<LocalTestSaveSlot> {
  const cleanLabel = label.trim().slice(0, 32) || `Test Save (${state.profile.name})`;
  const slot: LocalTestSaveSlot = {
    id: `slot_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    label: cleanLabel,
    savedAt: Date.now(),
    manorLv: state.profile.manorLv,
    combatLv: state.profile.combatLv,
    bestHordeWave: state.profile.bestHordeWave || 0,
    operationsCleared: state.profile.operationsCleared || 0,
    nd: state.nd,
    gb: state.gb,
    gunsCount: state.ownedWeapons.filter((w) => w.mag > 0 || w.isMelee).length,
    data: JSON.parse(JSON.stringify(state)) as PlayerState,
  };

  const db = await openLocalDb();
  if (!db) {
    const existing = readFallbackSlots();
    writeFallbackSlots([slot, ...existing].slice(0, 12));
    return slot;
  }

  try {
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_SLOTS, 'readwrite');
      tx.objectStore(STORE_SLOTS).put(slot);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    });
  } catch {
    db.close();
  }
  return slot;
}

export async function deleteTestSaveSlot(id: string): Promise<void> {
  const db = await openLocalDb();
  if (!db) {
    writeFallbackSlots(readFallbackSlots().filter((s) => s.id !== id));
    return;
  }
  try {
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_SLOTS, 'readwrite');
      tx.objectStore(STORE_SLOTS).delete(id);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    });
  } catch {
    db.close();
  }
}
