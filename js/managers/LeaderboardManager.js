const STORAGE_KEY = 'asteroids_leaderboard_v1';
const MAX_ENTRIES = 10;

/** In-memory fallback so this manager works identically under Node tests. */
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

/** Persists and ranks the top-10 local high scores (Feature 5; also reused per-date for Feature 15's daily leaderboard). */
export class LeaderboardManager {
  constructor(storage = typeof localStorage !== 'undefined' ? localStorage : new MemoryStorage(), storageKey = STORAGE_KEY) {
    this.storage = storage;
    this.storageKey = storageKey;
  }

  getTop(n = MAX_ENTRIES) {
    return this._load().slice(0, n);
  }

  qualifies(score) {
    const list = this._load();
    if (list.length < MAX_ENTRIES) return true;
    return score > list[list.length - 1].score;
  }

  submit(initials, score) {
    const list = this._load();
    list.push({ initials: initials.slice(0, 3).toUpperCase(), score });
    list.sort((a, b) => b.score - a.score);
    const trimmed = list.slice(0, MAX_ENTRIES);
    this._save(trimmed);
    return trimmed;
  }

  _load() {
    try {
      const raw = this.storage.getItem(this.storageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  _save(list) {
    try {
      this.storage.setItem(this.storageKey, JSON.stringify(list));
    } catch {
      // Ignore storage errors (e.g. disabled/unavailable localStorage).
    }
  }
}
