const STORAGE_KEY = 'asteroids_stardust_v1';

export const PERKS = Object.freeze({
  EXTRA_LIFE: { id: 'EXTRA_LIFE', label: 'EXTRA LIFE', baseCost: 50, maxLevel: 3 },
  FASTER_FIRE: { id: 'FASTER_FIRE', label: 'FASTER FIRE', baseCost: 40, maxLevel: 3 },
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

/** Persists a meta-progression currency and permanent perk levels (Feature 8). */
export class StardustManager {
  constructor(storage = typeof localStorage !== 'undefined' ? localStorage : new MemoryStorage()) {
    this.storage = storage;
    const state = this._load();
    this.balance = state.balance;
    this.levels = state.levels;
  }

  earn(amount) {
    this.balance += Math.max(0, Math.round(amount));
    this._save();
  }

  getLevel(perkId) {
    return this.levels[perkId] || 0;
  }

  costFor(perk) {
    return perk.baseCost * (this.getLevel(perk.id) + 1);
  }

  canPurchase(perk) {
    return this.getLevel(perk.id) < perk.maxLevel && this.balance >= this.costFor(perk);
  }

  purchase(perk) {
    if (!this.canPurchase(perk)) return false;
    this.balance -= this.costFor(perk);
    this.levels[perk.id] = this.getLevel(perk.id) + 1;
    this._save();
    return true;
  }

  _load() {
    try {
      const raw = this.storage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      if (!parsed) return { balance: 0, levels: {} };
      return { balance: parsed.balance || 0, levels: parsed.levels || {} };
    } catch {
      return { balance: 0, levels: {} };
    }
  }

  _save() {
    try {
      this.storage.setItem(STORAGE_KEY, JSON.stringify({ balance: this.balance, levels: this.levels }));
    } catch {
      // Ignore storage errors (e.g. disabled/unavailable localStorage).
    }
  }
}
