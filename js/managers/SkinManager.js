const STORAGE_KEY = 'asteroids_selected_skin_v1';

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

/** Persists the player's chosen ship skin id (Feature 9). */
export class SkinManager {
  constructor(storage = typeof localStorage !== 'undefined' ? localStorage : new MemoryStorage()) {
    this.storage = storage;
    this.selectedId = this._load();
  }

  select(id) {
    this.selectedId = id;
    try {
      this.storage.setItem(STORAGE_KEY, id);
    } catch {
      // Ignore storage errors (e.g. disabled/unavailable localStorage).
    }
  }

  _load() {
    try {
      return this.storage.getItem(STORAGE_KEY) || 'DEFAULT';
    } catch {
      return 'DEFAULT';
    }
  }
}
