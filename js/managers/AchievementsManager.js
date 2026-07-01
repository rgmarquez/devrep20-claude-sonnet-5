const STORAGE_KEY = 'asteroids_achievements_v1';

export const ACHIEVEMENTS = Object.freeze({
  FIRST_BLOOD: { id: 'FIRST_BLOOD', label: 'FIRST BLOOD' },
  UFO_HUNTER: { id: 'UFO_HUNTER', label: 'UFO HUNTER' },
  SURVIVOR: { id: 'SURVIVOR', label: 'SURVIVOR' },
  SHARPSHOOTER: { id: 'SHARPSHOOTER', label: 'SHARPSHOOTER' },
  COLLECTOR: { id: 'COLLECTOR', label: 'COLLECTOR' },
});

class MemoryStorage {
  constructor() {
    this._data = new Map();
  }
  getItem(key) {
    return this._data.has(key) ? this._data.get(key) : null;
  }
  setItem(key, value) {
    this._data.set(key, value);
  }
}

/** Tracks one-time unlockable achievements, persisted locally (Feature 6). */
export class AchievementsManager {
  constructor(storage = typeof localStorage !== 'undefined' ? localStorage : new MemoryStorage()) {
    this.storage = storage;
    this.unlocked = new Set(this._load());
  }

  isUnlocked(id) {
    return this.unlocked.has(id);
  }

  /** Unlocks the achievement if not already unlocked; returns true the first time. */
  unlock(id) {
    if (this.unlocked.has(id)) return false;
    this.unlocked.add(id);
    this._save();
    return true;
  }

  _load() {
    try {
      const raw = this.storage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  _save() {
    try {
      this.storage.setItem(STORAGE_KEY, JSON.stringify([...this.unlocked]));
    } catch {
      // Ignore storage errors (e.g. disabled/unavailable localStorage).
    }
  }
}
