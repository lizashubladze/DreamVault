import { SaveProgress, SoundSettings } from './types';

export const STORAGE_KEY = 'dreamvault_progress_v2';
const LEGACY_KEY = 'dreamvault_progress_v1';
export const TOTAL_LEVELS = 7;

export function detectTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0 ||
    window.matchMedia('(pointer: coarse)').matches
  );
}

export function createDefaultSound(): SoundSettings {
  return {
    muted: false,
    musicVolume: 0.65,
    sfxVolume: 0.85,
  };
}

export function createDefaultSave(): SaveProgress {
  const sound = createDefaultSound();
  return {
    version: 2,
    highestUnlockedIndex: 0,
    lastPlayedIndex: 0,
    unlockedLevels: [0],
    completedLevels: [],
    totalScore: 0,
    totalHighScore: 0,
    achievements: [],
    sound,
    audioMuted: sound.muted,
    showTouchControls: detectTouchDevice(),
    levels: {},
  };
}

function clampVolume(v: unknown, fallback: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
  return Math.max(0, Math.min(1, v));
}

function normalizeIndices(arr: unknown, fallback: number[]): number[] {
  if (!Array.isArray(arr)) return fallback;
  const set = new Set<number>();
  for (const item of arr) {
    if (typeof item === 'number' && Number.isInteger(item) && item >= 0 && item < TOTAL_LEVELS) {
      set.add(item);
    }
  }
  return Array.from(set).sort((a, b) => a - b);
}

export function isLevelUnlocked(progress: SaveProgress, index: number): boolean {
  if (index <= 0) return true;
  if (index >= TOTAL_LEVELS) return false;
  // Strictly unlock future levels only once the previous level is completed
  return (
    progress.completedLevels.includes(index - 1) ||
    Boolean(progress.levels[index - 1]?.completed) ||
    progress.unlockedLevels.includes(index)
  );
}

export function normalizeSave(parsed: Partial<SaveProgress>): SaveProgress {
  const levelsObj =
    parsed.levels && typeof parsed.levels === 'object' ? parsed.levels : {};

  // Build authoritative completedLevels from both saved array and level entries
  const completedSet = new Set<number>(normalizeIndices(parsed.completedLevels, []));
  for (let i = 0; i < TOTAL_LEVELS; i++) {
    if (levelsObj[i]?.completed) completedSet.add(i);
  }
  const completedLevels = Array.from(completedSet).sort((a, b) => a - b);

  // Build unlockedLevels strictly from Level 0 + level right after each completed level
  const unlockedSet = new Set<number>([0]);
  for (const c of completedLevels) {
    unlockedSet.add(c);
    if (c + 1 < TOTAL_LEVELS) unlockedSet.add(c + 1);
  }
  const unlockedLevels = Array.from(unlockedSet).sort((a, b) => a - b);
  const highestUnlockedIndex = unlockedLevels[unlockedLevels.length - 1] ?? 0;

  const rawLastPlayed =
    typeof parsed.lastPlayedIndex === 'number' && Number.isInteger(parsed.lastPlayedIndex)
      ? parsed.lastPlayedIndex
      : highestUnlockedIndex;
  const lastPlayedIndex = unlockedSet.has(rawLastPlayed)
    ? rawLastPlayed
    : highestUnlockedIndex;

  const sumBestScore = Object.values(levelsObj).reduce(
    (sum, entry) =>
      sum + (typeof entry?.bestScore === 'number' && Number.isFinite(entry.bestScore) ? Math.max(0, Math.floor(entry.bestScore)) : 0),
    0
  );

  const savedTotal =
    typeof parsed.totalScore === 'number' && Number.isFinite(parsed.totalScore)
      ? Math.max(0, Math.floor(parsed.totalScore))
      : sumBestScore;

  const totalScore = Math.max(savedTotal, sumBestScore);

  const savedHigh =
    typeof parsed.totalHighScore === 'number' && Number.isFinite(parsed.totalHighScore)
      ? Math.max(0, Math.floor(parsed.totalHighScore))
      : 0;
  const totalHighScore = Math.max(savedHigh, totalScore);

  const achievements = Array.isArray(parsed.achievements)
    ? Array.from(new Set(parsed.achievements.filter((a): a is string => typeof a === 'string')))
    : [];

  const rawSound = parsed.sound as Partial<SoundSettings> | undefined;
  const muted =
    typeof rawSound?.muted === 'boolean'
      ? rawSound.muted
      : Boolean(parsed.audioMuted);

  const sound: SoundSettings = {
    muted,
    musicVolume: clampVolume(rawSound?.musicVolume, 0.65),
    sfxVolume: clampVolume(rawSound?.sfxVolume, 0.85),
  };

  return {
    version: 2,
    highestUnlockedIndex,
    lastPlayedIndex,
    unlockedLevels,
    completedLevels,
    totalScore,
    totalHighScore,
    achievements,
    sound,
    audioMuted: sound.muted,
    showTouchControls:
      typeof parsed.showTouchControls === 'boolean'
        ? parsed.showTouchControls
        : detectTouchDevice(),
    levels: levelsObj,
  };
}

export function loadProgress(): SaveProgress {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createDefaultSave();
  }
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ??
      window.localStorage.getItem(LEGACY_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveProgress>;
    if (typeof parsed !== 'object' || parsed === null) return createDefaultSave();
    const normalized = normalizeSave(parsed);
    // Persist migrated v2 format cleanly
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    return normalized;
  } catch {
    return createDefaultSave();
  }
}

export function saveProgress(progress: SaveProgress): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const synced: SaveProgress = {
      ...progress,
      version: 2,
      audioMuted: progress.sound.muted,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(synced));
  } catch {
    // Ignore storage quota or sandbox errors gracefully.
  }
}

export function resetProgress(
  keepSound: SoundSettings,
  keepTouch: boolean
): SaveProgress {
  const fresh = createDefaultSave();
  fresh.sound = { ...keepSound };
  fresh.audioMuted = keepSound.muted;
  fresh.showTouchControls = keepTouch;
  saveProgress(fresh);
  return fresh;
}
