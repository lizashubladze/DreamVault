export type GameState =
  | 'TITLE_MENU'
  | 'LEVEL_SELECT'
  | 'PLAYING'
  | 'PAUSED'
  | 'LEVEL_COMPLETE'
  | 'GAME_OVER'
  | 'VICTORY';

export type RealmThemeId =
  | 'room'
  | 'cloud'
  | 'scanner'
  | 'maze'
  | 'village'
  | 'treasury'
  | 'vault';

export type PlatformKind =
  | 'solid'
  | 'oneway'
  | 'moving'
  | 'bouncy'
  | 'crumbling'
  | 'gate';

export type CollectibleKind =
  | 'page'
  | 'spark'
  | 'crystal'
  | 'clue'
  | 'fragment'
  | 'token'
  | 'user'
  | 'coin'
  | 'key'
  | 'lantern'
  | 'gem'
  | 'relic'
  | 'bonus';

export type StationKind = 'scanner' | 'revenue' | 'grant';

export interface StationDef {
  id: string;
  kind: StationKind;
  x: number;
  y: number;
  label: string;
}

export interface GrantAllocation {
  aiDevelopment: number;
  marketing: number;
  testing: number;
}

export type HazardKind = 'wisp' | 'phantom' | 'sentinel' | 'guardian';

export interface PlatformDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: PlatformKind;
  moveX?: number;
  moveY?: number;
  speed?: number;
  phase?: number;
  bounceVelocity?: number;
  gateId?: string;
}

export interface CollectibleDef {
  id: string;
  x: number;
  y: number;
  kind: CollectibleKind;
  bonus?: boolean;
}

export interface HazardDef {
  id: string;
  kind: HazardKind;
  x: number;
  y: number;
  patrolLeft: number;
  patrolRight: number;
  speed: number;
  bobAmp?: number;
  phase?: number;
}

export interface BeamDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  period: number;
  activeDuration: number;
  warningDuration: number;
  phase: number;
}

export interface WindZoneDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  forceX: number;
  forceY?: number;
}

export interface CheckpointDef {
  id: string;
  x: number;
  y: number;
}

export interface SwitchDef {
  id: string;
  x: number;
  y: number;
  gateId: string;
}

export interface RealmPalette {
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  auroraA: string;
  auroraB: string;
  farSilhouette: string;
  midSilhouette: string;
  platformTop: string;
  platformBody: string;
  platformGlow: string;
  accent: string;
  particle: string;
  ambientGlow: string;
}

export interface LevelDefinition {
  index: number; // 0..6
  number: number; // 1..7
  title: string;
  pillar: string;
  theme: RealmThemeId;
  collectibleLabel: string;
  collectibleKind: CollectibleKind;
  collectibleMultiplier?: number; // e.g., 10 for Dream Village (10 symbols = 100 users)
  progressUnitLabel?: string; // e.g., "Users"
  introObjective: string;
  startupMessage: string;
  worldWidth: number;
  worldHeight: number;
  parTimeSec: number;
  requiredCount: number;
  spawn: { x: number; y: number };
  portal: { x: number; y: number };
  station?: StationDef;
  palette: RealmPalette;
  platforms: PlatformDef[];
  collectibles: CollectibleDef[];
  hazards: HazardDef[];
  beams: BeamDef[];
  windZones: WindZoneDef[];
  checkpoints: CheckpointDef[];
  switches: SwitchDef[];
}

export interface SoundSettings {
  muted: boolean;
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
}

export interface LevelProgress {
  completed: boolean;
  bestScore: number;
  bestStars: number;
  bestBonus: number;
}

export interface SaveProgress {
  version: number;
  highestUnlockedIndex: number; // 0..6
  lastPlayedIndex: number; // 0..6
  unlockedLevels: number[]; // indices 0..6
  completedLevels: number[]; // indices 0..6
  totalScore: number;
  totalHighScore: number;
  achievements: string[];
  sound: SoundSettings;
  audioMuted: boolean; // kept synced for compatibility
  showTouchControls: boolean;
  levels: Record<number, LevelProgress>;
}

export interface LevelCompletionSummary {
  levelIndex: number;
  levelNumber: number;
  title: string;
  pillar: string;
  startupMessage: string;
  collectibleLabel: string;
  collectedRequired: number;
  totalRequired: number;
  bonusCollected: number;
  totalBonus: number;
  heartsRemaining: number;
  elapsedSec: number;
  playScore: number;
  portalBonus: number;
  heartBonus: number;
  speedBonus: number;
  levelTotalScore: number;
  cumulativeScore: number;
  stars: number;
  isNewBestLevel: boolean;
  isNewHighScore: boolean;
  hasNextLevel: boolean;
  extraNote?: string;
  newlyUnlockedAchievements: AchievementDef[];
}

export interface RuntimeSnapshot {
  gameState: GameState;
  activeChallenge: StationKind | null;
  stationReady: boolean;
  stationCompleted: boolean;
  stationLabel: string | null;
  levelIndex: number;
  levelNumber: number;
  levelTitle: string;
  levelPillar: string;
  collectibleLabel: string;
  collectibleMultiplier: number;
  progressUnitLabel: string | null;
  introObjective: string;
  introKey: number;
  toastText: string | null;
  toastKey: number;
  score: number;
  levelScore: number;
  totalScore: number;
  highScore: number;
  hearts: number;
  maxHearts: number;
  collectedRequired: number;
  totalRequired: number;
  bonusCollected: number;
  totalBonus: number;
  portalUnlocked: boolean;
  elapsedSec: number;
  audioMuted: boolean;
  sound: SoundSettings;
  showTouchControls: boolean;
  progress: SaveProgress;
  completion: LevelCompletionSummary | null;
}

export type SpritePose = 'idle' | 'walk' | 'jump' | 'collect';

export interface ProcessedSpriteFrame {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  anchorX: number;
  anchorY: number;
}

export type LumiSprites = Record<SpritePose, ProcessedSpriteFrame>;
