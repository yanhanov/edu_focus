import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  normalizeReadingProgress,
  type ReadingProgress,
} from '@/features/materials/lib/reading-progress';

const STORAGE_KEY = 'edu-focus.reading-state.v1';

type StateMap = Record<string, ReadingProgress>;

type Listener = () => void;
const listeners = new Set<Listener>();
let cached: StateMap | null = null;
let writeChain: Promise<void> = Promise.resolve();

function notify() {
  listeners.forEach((listener) => listener());
}

export function subscribeReadingStates(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export async function loadReadingStates(): Promise<StateMap> {
  if (cached) {
    return cached;
  }
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : null;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const map: StateMap = {};
      for (const [id, value] of Object.entries(parsed as Record<string, unknown>)) {
        map[id] = normalizeReadingProgress(value);
      }
      cached = map;
    } else {
      cached = {};
    }
  } catch {
    cached = {};
  }
  return cached;
}

export async function loadReadingState(fileId: string): Promise<ReadingProgress | null> {
  const map = await loadReadingStates();
  return map[fileId] ?? null;
}

export function saveReadingState(fileId: string, progress: ReadingProgress): void {
  if (!fileId) {
    return;
  }
  const normalized = normalizeReadingProgress({ ...progress, updatedAt: Date.now() });
  // Optimistic in-memory update so lists / headers refresh immediately.
  cached = { ...(cached ?? {}), [fileId]: normalized };
  notify();
  writeChain = writeChain
    .then(async () => {
      const map = await loadReadingStates();
      map[fileId] = normalized;
      cached = map;
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(map));
    })
    .catch(() => {
      // Reading position is best-effort; never break the viewer.
    });
}

export async function deleteReadingState(fileId: string): Promise<void> {
  if (cached) {
    const next = { ...cached };
    delete next[fileId];
    cached = next;
  }
  notify();
  writeChain = writeChain
    .then(async () => {
      const map = await loadReadingStates();
      delete map[fileId];
      cached = map;
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(map));
    })
    .catch(() => {});
  await writeChain;
}
