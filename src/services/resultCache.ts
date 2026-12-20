import {
  BputMarksData,
  BputResultListItem,
  BputStudentDetails,
} from '../types/bput';

const CACHE_KEY = 'bput_results_cache_v1';
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes
const MAX_CACHED_STUDENTS = 15;

export interface CachedAllSessionsEntry {
  rollNo: string;
  cachedAt: number;
  studentDetails: BputStudentDetails | null;
  allPublished: Array<{
    session: string;
    items: BputResultListItem[];
    marks?: BputMarksData;
  }>;
}

type CacheStore = Record<string, CachedAllSessionsEntry>;

function readStore(): CacheStore {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as CacheStore) : {};
  } catch {
    return {};
  }
}

function writeStore(store: CacheStore): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(store));
  } catch {
    // If quota is exceeded, prune aggressively to keep only the 5 newest entries
    try {
      const entries = Object.values(store)
        .sort((a, b) => b.cachedAt - a.cachedAt)
        .slice(0, 5);
      const compact: CacheStore = {};
      entries.forEach((e) => {
        compact[e.rollNo] = e;
      });
      localStorage.setItem(CACHE_KEY, JSON.stringify(compact));
    } catch {
      // Ignore storage errors (private mode, disabled storage)
    }
  }
}

export function getCachedStudentSessions(
  rollNo: string
): CachedAllSessionsEntry | null {
  const clean = rollNo.trim().replace(/\D/g, '');
  if (clean.length !== 10) return null;

  const store = readStore();
  const entry = store[clean];
  if (!entry) return null;

  if (Date.now() - entry.cachedAt > CACHE_TTL_MS) {
    delete store[clean];
    writeStore(store);
    return null;
  }

  return entry;
}

export function saveCachedStudentSessions(
  rollNo: string,
  studentDetails: BputStudentDetails | null,
  allPublished: Array<{
    session: string;
    items: BputResultListItem[];
    marks?: BputMarksData;
  }>
): CachedAllSessionsEntry | null {
  const clean = rollNo.trim().replace(/\D/g, '');
  if (clean.length !== 10 || !allPublished || allPublished.length === 0) {
    return null;
  }

  const store = readStore();
  const entry: CachedAllSessionsEntry = {
    rollNo: clean,
    cachedAt: Date.now(),
    studentDetails,
    allPublished,
  };
  store[clean] = entry;

  // Prune expired and enforce max size
  const now = Date.now();
  const kept = Object.values(store)
    .filter((item) => now - item.cachedAt <= CACHE_TTL_MS)
    .sort((a, b) => b.cachedAt - a.cachedAt)
    .slice(0, MAX_CACHED_STUDENTS);

  const pruned: CacheStore = {};
  kept.forEach((item) => {
    pruned[item.rollNo] = item;
  });
  writeStore(pruned);

  return entry;
}

export function formatCacheAge(cachedAt: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - cachedAt) / 1000));
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin === 1) return '1m ago';
  return `${diffMin}m ago`;
}
