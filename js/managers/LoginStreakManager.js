import { getDailyDateKey } from '../utils/seededRandom.js';

const STORAGE_KEY = 'asteroids_login_streak_v1';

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

/** Returns the local-calendar-day key immediately before `date` (YYYY-MM-DD). */
function getPreviousDayKey(date) {
  const prev = new Date(date);
  prev.setDate(prev.getDate() - 1);
  return getDailyDateKey(prev);
}

/**
 * Feature 18: rewards the player for returning on a new calendar day, and tracks
 * a consecutive-day streak (reset if a day is skipped). Persisted via localStorage.
 */
export class LoginStreakManager {
  constructor(storage = typeof localStorage !== 'undefined' ? localStorage : new MemoryStorage()) {
    this.storage = storage;
  }

  /** Call once at startup. Returns { rewarded, streak } - rewarded is false if already checked in today. */
  checkIn(now = new Date()) {
    const todayKey = getDailyDateKey(now);
    const state = this._load();

    if (state.lastDate === todayKey) {
      return { rewarded: false, streak: state.streak };
    }

    const streak = state.lastDate === getPreviousDayKey(now) ? state.streak + 1 : 1;
    this._save({ lastDate: todayKey, streak });
    return { rewarded: true, streak };
  }

  _load() {
    try {
      const raw = this.storage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      if (parsed && typeof parsed.lastDate === 'string' && Number.isFinite(parsed.streak)) return parsed;
      return { lastDate: null, streak: 0 };
    } catch {
      return { lastDate: null, streak: 0 };
    }
  }

  _save(state) {
    try {
      this.storage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage errors (e.g. disabled/unavailable localStorage).
    }
  }
}
