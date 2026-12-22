import { getAchievementById } from './achievements';
import { DreamAudioEngine } from './audio';
import { LEVELS } from './levels';
import {
  AmbientMote,
  CheckpointRuntime,
  CollectibleRuntime,
  FloatingText,
  getBeamPhaseState,
  HazardRuntime,
  Particle,
  PlatformRuntime,
  PlayerRuntime,
  renderDreamWorld,
  SwitchRuntime,
} from './renderer';
import { createFallbackSprites, loadLumiSprites } from './spriteProcessor';
import {
  isLevelUnlocked,
  loadProgress,
  resetProgress,
  saveProgress,
} from './storage';
import {
  AchievementDef,
  GameState,
  GrantAllocation,
  LevelCompletionSummary,
  LevelDefinition,
  LumiSprites,
  RuntimeSnapshot,
  SaveProgress,
  SoundSettings,
  StationKind,
} from './types';

const GRAVITY = 1120;
const MAX_FALL_SPEED = 780;
const MOVE_ACCEL_GROUND = 2200;
const MOVE_ACCEL_AIR = 1550;
const MOVE_FRICTION_GROUND = 1950;
const MOVE_FRICTION_AIR = 520;
const MAX_MOVE_SPEED = 290;
const JUMP_VELOCITY = -515;
const DOUBLE_JUMP_VELOCITY = -480;
const COYOTE_DURATION = 0.125;
const JUMP_BUFFER_DURATION = 0.125;
const MAX_HEARTS = 3;
const PLAYER_W = 34;
const PLAYER_H = 62;

interface InputState {
  left: boolean;
  right: boolean;
  jumpHeld: boolean;
  touchLeft: boolean;
  touchRight: boolean;
}

function rectsOverlap(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number
): boolean {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

export class DreamVaultEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onSnapshot: (snap: RuntimeSnapshot) => void;
  private audio: DreamAudioEngine;
  private sprites: LumiSprites;
  private progress: SaveProgress;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private time = 0;
  private disposed = false;

  private gameState: GameState = 'TITLE_MENU';
  private levelIndex = 0;
  private level: LevelDefinition = LEVELS[0];

  private platforms: PlatformRuntime[] = [];
  private collectibles: CollectibleRuntime[] = [];
  private hazards: HazardRuntime[] = [];
  private checkpoints: CheckpointRuntime[] = [];
  private switches: SwitchRuntime[] = [];
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private motes: AmbientMote[] = [];

  private player: PlayerRuntime;
  private respawnPoint = { x: 110, y: 500 };

  private hearts = MAX_HEARTS;
  private runScore = 0; // accumulated score across consecutive levels
  private levelScore = 0;
  private collectedRequired = 0;
  private bonusCollected = 0;
  private streakCount = 0;
  private lastCollectTime = -10;
  private portalUnlocked = false;
  private portalPulse = 0;
  private stationCompleted = false;
  private activeChallenge: StationKind | null = null;
  private challengeDismissCooldown = 0;
  private completionExtraNote: string | undefined = undefined;
  private runEarnedAchievements: string[] = [];
  private levelElapsedSec = 0;
  private completion: LevelCompletionSummary | null = null;

  private cameraX = 480;
  private cameraY = 380;
  private shakeTimer = 0;
  private shakeIntensity = 0;

  private introKey = 0;
  private toastText: string | null = null;
  private toastKey = 0;
  private toastTimer = 0;

  private input: InputState = {
    left: false,
    right: false,
    jumpHeld: false,
    touchLeft: false,
    touchRight: false,
  };

  private keyDownBound: (e: KeyboardEvent) => void;
  private keyUpBound: (e: KeyboardEvent) => void;
  private resizeBound: () => void;
  private visibilityBound: () => void;

  private viewW = 1280;
  private viewH = 720;

  constructor(
    canvas: HTMLCanvasElement,
    onSnapshot: (snap: RuntimeSnapshot) => void
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.onSnapshot = onSnapshot;
    this.progress = loadProgress();
    this.audio = new DreamAudioEngine(this.progress.sound);
    this.sprites = createFallbackSprites();
    this.player = this.createPlayer(LEVELS[0].spawn.x, LEVELS[0].spawn.y);

    this.initAmbientMotes();
    this.loadLevelEntities(0, false);

    // Load user-uploaded Lumi sprite sheet asynchronously with seamless swap
    void loadLumiSprites(92).then((loaded) => {
      if (!this.disposed) {
        this.sprites = loaded;
      }
    });

    this.keyDownBound = this.handleKeyDown.bind(this);
    this.keyUpBound = this.handleKeyUp.bind(this);
    this.resizeBound = this.handleResize.bind(this);
    this.visibilityBound = this.handleVisibilityChange.bind(this);

    window.addEventListener('keydown', this.keyDownBound);
    window.addEventListener('keyup', this.keyUpBound);
    window.addEventListener('resize', this.resizeBound);
    document.addEventListener('visibilitychange', this.visibilityBound);

    this.handleResize();
    this.emitSnapshot();
    this.lastTimestamp = performance.now();
    this.rafId = window.requestAnimationFrame(this.loop);
  }

  private createPlayer(x: number, y: number): PlayerRuntime {
    return {
      x,
      y,
      w: PLAYER_W,
      h: PLAYER_H,
      vx: 0,
      vy: 0,
      facing: 1,
      grounded: false,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      jumpsRemaining: 2,
      invincibleTimer: 0,
      collectPoseTimer: 0,
      walkCycle: 0,
      squashX: 1,
      squashY: 1,
    };
  }

  private initAmbientMotes(): void {
    this.motes = [];
    for (let i = 0; i < 36; i++) {
      this.motes.push({
        x: Math.random() * 1800,
        y: Math.random() * 720,
        size: 1.5 + Math.random() * 3,
        speedX: 8 + Math.random() * 14,
        speedY: -6 + Math.random() * 12,
        alpha: 0.25 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  private loadLevelEntities(index: number, resetScoreForLevel = true): void {
    const safeIdx = Math.max(0, Math.min(LEVELS.length - 1, index));
    this.levelIndex = safeIdx;
    this.level = LEVELS[safeIdx];

    this.platforms = this.level.platforms.map((p) => ({
      id: p.id,
      x: p.x,
      y: p.y,
      baseX: p.x,
      baseY: p.y,
      w: p.w,
      h: p.h,
      vx: 0,
      vy: 0,
      kind: p.kind,
      moveX: p.moveX ?? 0,
      moveY: p.moveY ?? 0,
      speed: p.speed ?? 1,
      phase: p.phase ?? 0,
      bounceVelocity: p.bounceVelocity ?? -720,
      bounceAnim: 0,
      gateId: p.gateId,
      gateOpen: 0,
      crumbleState: 'intact',
      crumbleTimer: 0,
    }));

    this.collectibles = this.level.collectibles.map((c, i) => ({
      id: c.id,
      x: c.x,
      y: c.y,
      kind: c.kind,
      bonus: Boolean(c.bonus),
      collected: false,
      bobPhase: i * 0.75,
    }));

    this.hazards = this.level.hazards.map((h) => ({
      id: h.id,
      kind: h.kind,
      x: h.x,
      y: h.y,
      baseY: h.y,
      patrolLeft: h.patrolLeft,
      patrolRight: h.patrolRight,
      speed: h.speed,
      dir: 1,
      bobAmp: h.bobAmp ?? 6,
      phase: h.phase ?? 0,
    }));

    this.checkpoints = this.level.checkpoints.map((cp) => ({
      id: cp.id,
      x: cp.x,
      y: cp.y,
      active: false,
      bloom: 0,
    }));

    this.switches = this.level.switches.map((sw) => ({
      id: sw.id,
      x: sw.x,
      y: sw.y,
      gateId: sw.gateId,
      pressed: false,
      glow: 0,
    }));

    this.particles = [];
    this.floatingTexts = [];
    this.respawnPoint = { ...this.level.spawn };
    this.player = this.createPlayer(this.level.spawn.x, this.level.spawn.y);
    this.hearts = MAX_HEARTS;
    this.collectedRequired = 0;
    this.bonusCollected = 0;
    this.streakCount = 0;
    this.lastCollectTime = -10;
    this.portalUnlocked = false;
    this.portalPulse = 0;
    this.stationCompleted = false;
    this.activeChallenge = null;
    this.challengeDismissCooldown = 0;
    this.completionExtraNote = undefined;
    this.runEarnedAchievements = [];
    this.levelElapsedSec = 0;
    this.completion = null;
    if (resetScoreForLevel) {
      this.levelScore = 0;
    }
    this.cameraX = Math.max(380, this.player.x + 260);
    this.cameraY = 390;
    this.input.left = false;
    this.input.right = false;
    this.input.touchLeft = false;
    this.input.touchRight = false;
  }

  // ---------- Public UI Commands ----------

  public startNewGame(): void {
    this.audio.unlock();
    this.audio.startAmbience();
    this.runScore = 0;
    this.startLevel(0, false);
  }

  public continueGame(): void {
    this.audio.unlock();
    this.audio.startAmbience();
    const candidate = this.progress.lastPlayedIndex;
    const target = isLevelUnlocked(this.progress, candidate)
      ? candidate
      : this.progress.highestUnlockedIndex;
    this.startLevel(Math.min(target, LEVELS.length - 1), false);
  }

  public startLevel(index: number, preserveRunScore = false): void {
    if (!isLevelUnlocked(this.progress, index)) return;
    this.audio.unlock();
    this.audio.startAmbience();
    if (!preserveRunScore) {
      this.runScore = 0;
    }
    this.progress = {
      ...this.progress,
      lastPlayedIndex: index,
    };
    saveProgress(this.progress);
    this.loadLevelEntities(index, true);
    this.gameState = 'PLAYING';
    this.introKey += 1;
    this.toastText = null;
    this.emitSnapshot();
  }

  public nextLevel(): void {
    if (this.levelIndex < LEVELS.length - 1) {
      this.startLevel(this.levelIndex + 1, true);
    } else {
      this.gameState = 'VICTORY';
      this.audio.playVictory();
      this.emitSnapshot();
    }
  }

  public restartLevel(): void {
    this.audio.unlock();
    this.loadLevelEntities(this.levelIndex, true);
    this.gameState = 'PLAYING';
    this.introKey += 1;
    this.toastText = null;
    this.emitSnapshot();
  }

  public openLevelSelect(): void {
    this.audio.unlock();
    this.gameState = 'LEVEL_SELECT';
    this.emitSnapshot();
  }

  public goToTitle(): void {
    this.gameState = 'TITLE_MENU';
    this.loadLevelEntities(0, true);
    this.emitSnapshot();
  }

  public togglePause(): void {
    if (this.gameState === 'PLAYING') {
      this.gameState = 'PAUSED';
      this.clearDirectionalInput();
      this.emitSnapshot();
    } else if (this.gameState === 'PAUSED') {
      this.gameState = 'PLAYING';
      this.emitSnapshot();
    }
  }

  public toggleMute(): void {
    this.updateSoundSettings({
      ...this.progress.sound,
      muted: !this.progress.sound.muted,
    });
  }

  public updateSoundSettings(next: SoundSettings): void {
    this.audio.unlock();
    const clamped: SoundSettings = {
      muted: Boolean(next.muted),
      musicVolume: Math.max(0, Math.min(1, next.musicVolume)),
      sfxVolume: Math.max(0, Math.min(1, next.sfxVolume)),
    };
    this.audio.applySettings(clamped);
    this.progress = {
      ...this.progress,
      sound: clamped,
      audioMuted: clamped.muted,
    };
    saveProgress(this.progress);
    this.emitSnapshot();
  }

  public playTestChime(): void {
    this.audio.playTestChime();
  }

  public playButtonClick(): void {
    this.audio.playButtonClick();
  }

  public toggleTouchControls(): void {
    const next = !this.progress.showTouchControls;
    this.progress = { ...this.progress, showTouchControls: next };
    saveProgress(this.progress);
    this.emitSnapshot();
  }

  public clearSavedProgress(): void {
    this.progress = resetProgress(
      this.progress.sound,
      this.progress.showTouchControls
    );
    this.runScore = 0;
    this.emitSnapshot();
  }

  private awardAchievement(id: string): boolean {
    if (this.progress.achievements.includes(id)) return false;
    const def = getAchievementById(id);
    if (!def) return false;
    const updated = [...this.progress.achievements, id];
    this.progress = { ...this.progress, achievements: updated };
    this.runEarnedAchievements.push(id);
    saveProgress(this.progress);
    this.audio.playAchievement();
    this.showToast(`Achievement: ${def.title}`);
    return true;
  }

  public setTouchMove(dir: 'left' | 'right', active: boolean): void {
    this.audio.unlock();
    if (dir === 'left') this.input.touchLeft = active;
    if (dir === 'right') this.input.touchRight = active;
  }

  public triggerTouchJump(): void {
    this.audio.unlock();
    if (this.gameState !== 'PLAYING') return;
    this.player.jumpBufferTimer = JUMP_BUFFER_DURATION;
    this.input.jumpHeld = true;
  }

  public releaseTouchJump(): void {
    this.input.jumpHeld = false;
  }

  public closeChallengeModal(): void {
    if (this.activeChallenge) {
      this.activeChallenge = null;
      this.challengeDismissCooldown = 2.0;
      this.clearDirectionalInput();
      this.emitSnapshot();
    }
  }

  public completeScannerChallenge(): void {
    if (this.level.station?.kind !== 'scanner') return;
    this.activeChallenge = null;
    this.stationCompleted = true;
    this.portalUnlocked = true;
    this.portalPulse = 1;
    this.levelScore += 200;
    this.completionExtraNote = 'AI Dream Reconstruction complete (+200 pts)';
    this.awardAchievement('dream_reconstructor');
    this.audio.playPortalUnlock();
    this.spawnBurst(this.level.station.x, this.level.station.y - 70, '#7dd3fc', 28);
    this.spawnBurst(this.level.portal.x, this.level.portal.y, '#fde68a', 24);
    this.addFloatingText(
      this.level.station.x,
      this.level.station.y - 105,
      'Memory Reconstructed +200',
      '#7dd3fc'
    );
    this.showToast('AI Scanner complete — enter the portal!');
    this.emitSnapshot();
  }

  public completeRevenueChallenge(selectedCount: number): void {
    if (this.level.station?.kind !== 'revenue') return;
    this.activeChallenge = null;
    this.stationCompleted = true;
    this.portalUnlocked = true;
    this.portalPulse = 1;
    const bonus = selectedCount * 100;
    this.levelScore += bonus;
    this.completionExtraNote = `All ${selectedCount} revenue streams activated (+${bonus} pts)`;
    this.awardAchievement('revenue_strategist');
    this.audio.playPortalUnlock();
    this.spawnBurst(this.level.station.x, this.level.station.y - 70, '#fde68a', 28);
    this.spawnBurst(this.level.portal.x, this.level.portal.y, '#fde68a', 24);
    this.addFloatingText(
      this.level.station.x,
      this.level.station.y - 105,
      `Model Locked +${bonus}`,
      '#fde68a'
    );
    this.showToast('Revenue model confirmed — enter the portal!');
    this.emitSnapshot();
  }

  public completeGrantChallenge(allocation: GrantAllocation): void {
    if (this.level.station?.kind !== 'grant') return;
    this.activeChallenge = null;
    this.stationCompleted = true;
    this.portalUnlocked = true;
    this.portalPulse = 1;

    const matchesTarget =
      allocation.aiDevelopment === 15000 &&
      allocation.marketing === 9000 &&
      allocation.testing === 6000;
    const bonus = matchesTarget ? 400 : 250;
    this.levelScore += bonus;
    if (matchesTarget) {
      this.awardAchievement('grant_master');
    }
    this.completionExtraNote = matchesTarget
      ? `Optimal 30,000 GEL MVP plan (15k / 9k / 6k) (+${bonus} pts)`
      : `30,000 GEL allocated (${allocation.aiDevelopment.toLocaleString()} / ${allocation.marketing.toLocaleString()} / ${allocation.testing.toLocaleString()}) (+${bonus} pts)`;
    this.audio.playPortalUnlock();
    this.spawnBurst(this.level.station.x, this.level.station.y - 70, '#fde68a', 34);
    this.spawnBurst(this.level.portal.x, this.level.portal.y, '#f9a8d4', 28);
    this.addFloatingText(
      this.level.station.x,
      this.level.station.y - 105,
      `Grant Funded +${bonus}`,
      '#fde68a'
    );
    this.showToast('Grant approved — enter the DreamVault portal!');
    this.emitSnapshot();
  }

  private clearDirectionalInput(): void {
    this.input.left = false;
    this.input.right = false;
    this.input.touchLeft = false;
    this.input.touchRight = false;
    this.input.jumpHeld = false;
  }

  // ---------- Event Handlers ----------

  private handleKeyDown(e: KeyboardEvent): void {
    const target = e.target as HTMLElement | null;
    if (target?.closest('[data-website-shell]')) return;

    const code = e.code;
    if (
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'ArrowUp' ||
      code === 'Space'
    ) {
      e.preventDefault();
    }

    this.audio.unlock();

    if (code === 'Escape' || code === 'KeyP') {
      if (this.activeChallenge) {
        this.closeChallengeModal();
      } else if (this.gameState === 'PLAYING' || this.gameState === 'PAUSED') {
        this.togglePause();
      }
      return;
    }

    if (this.activeChallenge) return;

    if (code === 'KeyR' && (this.gameState === 'PLAYING' || this.gameState === 'GAME_OVER')) {
      this.restartLevel();
      return;
    }

    if (this.gameState !== 'PLAYING') return;

    if (code === 'ArrowLeft' || code === 'KeyA') this.input.left = true;
    if (code === 'ArrowRight' || code === 'KeyD') this.input.right = true;
    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
      if (!e.repeat) {
        this.player.jumpBufferTimer = JUMP_BUFFER_DURATION;
      }
      this.input.jumpHeld = true;
    }
  }

  private handleKeyUp(e: KeyboardEvent): void {
    const code = e.code;
    if (code === 'ArrowLeft' || code === 'KeyA') this.input.left = false;
    if (code === 'ArrowRight' || code === 'KeyD') this.input.right = false;
    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
      this.input.jumpHeld = false;
    }
  }

  private handleVisibilityChange(): void {
    if (document.hidden && this.gameState === 'PLAYING') {
      this.togglePause();
    }
  }

  private handleResize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const parent = this.canvas.parentElement;
    this.viewW = Math.max(1, parent?.clientWidth || window.innerWidth);
    this.viewH = Math.max(1, parent?.clientHeight || window.innerHeight);
    this.canvas.width = Math.max(1, Math.floor(this.viewW * dpr));
    this.canvas.height = Math.max(1, Math.floor(this.viewH * dpr));
    this.canvas.style.width = `${this.viewW}px`;
    this.canvas.style.height = `${this.viewH}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // ---------- Main Simulation Loop ----------

  private loop = (timestamp: number): void => {
    if (this.disposed) return;

    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    const dt = Math.min(0.045, Math.max(0.001, rawDt));

    this.time += dt;

    if (this.gameState === 'PLAYING' && !this.activeChallenge) {
      const substeps = dt > 0.02 ? 2 : 1;
      const stepDt = dt / substeps;
      for (let s = 0; s < substeps; s++) {
        if (this.gameState !== 'PLAYING' || this.activeChallenge) break;
        this.stepSimulation(stepDt);
      }
    } else if (
      this.gameState === 'TITLE_MENU' ||
      this.gameState === 'LEVEL_SELECT' ||
      this.gameState === 'VICTORY'
    ) {
      this.stepAmbientShowcase(dt);
    }

    this.stepParticlesAndTexts(dt);
    this.stepAmbientMotes(dt);

    const shakeX =
      this.shakeTimer > 0 ? (Math.random() - 0.5) * this.shakeIntensity * 2 : 0;
    const shakeY =
      this.shakeTimer > 0 ? (Math.random() - 0.5) * this.shakeIntensity * 2 : 0;

    renderDreamWorld(this.ctx, this.viewW, this.viewH, {
      level: this.level,
      player: this.player,
      sprites: this.sprites,
      platforms: this.platforms,
      collectibles: this.collectibles,
      hazards: this.hazards,
      beams: this.level.beams,
      checkpoints: this.checkpoints,
      switches: this.switches,
      particles: this.particles,
      floatingTexts: this.floatingTexts,
      motes: this.motes,
      cameraX: this.cameraX,
      cameraY: this.cameraY,
      shakeX,
      shakeY,
      time: this.time,
      collectedRequired: this.collectedRequired,
      portalUnlocked: this.portalUnlocked,
      portalPulse: this.portalPulse,
      stationReady:
        Boolean(this.level.station) &&
        this.collectedRequired >= this.level.requiredCount &&
        !this.stationCompleted,
      stationCompleted: this.stationCompleted,
      titleShowcase: this.gameState === 'TITLE_MENU' || this.gameState === 'LEVEL_SELECT',
    });

    this.rafId = window.requestAnimationFrame(this.loop);
  };

  private stepAmbientShowcase(dt: number): void {
    // Gentle floating camera showcase on Title/Victory screens
    this.cameraX = 420 + Math.sin(this.time * 0.25) * 110;
    this.cameraY = 390;
    this.player.x = 220;
    this.player.y = 518;
    this.player.grounded = true;
    this.player.facing = 1;
    this.player.vx = 0;

    if (Math.random() < dt * 8) {
      this.spawnParticle(
        220 + (Math.random() - 0.5) * 60,
        520 + (Math.random() - 0.5) * 40,
        (Math.random() - 0.5) * 24,
        -25 - Math.random() * 35,
        1.1,
        3.5,
        '#fde68a',
        'star'
      );
    }
  }

  private stepAmbientMotes(dt: number): void {
    for (const m of this.motes) {
      m.x += m.speedX * dt;
      m.y += m.speedY * dt;
      if (m.x > 1800) m.x -= 1800;
      if (m.y < 0) m.y += 720;
      if (m.y > 720) m.y -= 720;
    }
  }

  private stepSimulation(dt: number): void {
    let hudDirty = false;
    this.levelElapsedSec += dt;
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toastText = null;
        hudDirty = true;
      }
    }
    if (this.portalPulse > 0) {
      this.portalPulse = Math.max(0, this.portalPulse - dt * 1.4);
    }
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }

    // 1. Update platforms (moving, crumbling, bounce animation, gates)
    for (const p of this.platforms) {
      const prevX = p.x;
      const prevY = p.y;

      if (p.kind === 'moving') {
        const s = Math.sin(this.time * p.speed + p.phase);
        p.x = p.baseX + s * p.moveX;
        p.y = p.baseY + s * p.moveY;
      }
      p.vx = (p.x - prevX) / dt;
      p.vy = (p.y - prevY) / dt;

      if (p.bounceAnim > 0) {
        p.bounceAnim = Math.max(0, p.bounceAnim - dt * 4);
      }

      if (p.crumbleState === 'shaking') {
        p.crumbleTimer -= dt;
        if (p.crumbleTimer <= 0) {
          p.crumbleState = 'gone';
          p.crumbleTimer = 2.8;
          this.spawnBurst(p.x + p.w * 0.5, p.y + p.h * 0.5, '#f9a8d4', 12);
        }
      } else if (p.crumbleState === 'gone') {
        p.crumbleTimer -= dt;
        if (p.crumbleTimer <= 0) {
          p.crumbleState = 'intact';
          p.crumbleTimer = 0;
        }
      }

      if (p.kind === 'gate' && p.gateId) {
        const isOpened = this.switches.some(
          (sw) => sw.gateId === p.gateId && sw.pressed
        );
        if (isOpened && p.gateOpen < 1) {
          p.gateOpen = Math.min(1, p.gateOpen + dt * 2.2);
        }
      }
    }

    // 2. Update Player timers & squash/stretch springback
    const pl = this.player;
    pl.invincibleTimer = Math.max(0, pl.invincibleTimer - dt);
    pl.collectPoseTimer = Math.max(0, pl.collectPoseTimer - dt);
    pl.coyoteTimer = Math.max(0, pl.coyoteTimer - dt);
    pl.jumpBufferTimer = Math.max(0, pl.jumpBufferTimer - dt);
    pl.squashX += (1 - pl.squashX) * Math.min(1, dt * 14);
    pl.squashY += (1 - pl.squashY) * Math.min(1, dt * 14);

    // 3. Horizontal movement
    const moveLeft = this.input.left || this.input.touchLeft;
    const moveRight = this.input.right || this.input.touchRight;
    const moveDir = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);

    const accel = pl.grounded ? MOVE_ACCEL_GROUND : MOVE_ACCEL_AIR;
    const friction = pl.grounded ? MOVE_FRICTION_GROUND : MOVE_FRICTION_AIR;

    if (moveDir !== 0) {
      pl.vx += moveDir * accel * dt;
      pl.facing = moveDir > 0 ? 1 : -1;
      pl.vx = Math.max(-MAX_MOVE_SPEED, Math.min(MAX_MOVE_SPEED, pl.vx));
      if (pl.grounded) pl.walkCycle += dt;
    } else {
      if (Math.abs(pl.vx) <= friction * dt) {
        pl.vx = 0;
      } else {
        pl.vx -= Math.sign(pl.vx) * friction * dt;
      }
    }

    // Apply gentle wind gust forces
    for (const wz of this.level.windZones) {
      if (rectsOverlap(pl.x, pl.y, pl.w, pl.h, wz.x, wz.y, wz.w, wz.h)) {
        pl.vx += wz.forceX * dt;
        pl.vx = Math.max(-MAX_MOVE_SPEED - 110, Math.min(MAX_MOVE_SPEED + 110, pl.vx));
        if (wz.forceY) {
          pl.vy += wz.forceY * dt;
        }
      }
    }

    // 4. Jump / Double-Jump with Coyote Time & Jump Buffer
    if (pl.jumpBufferTimer > 0) {
      if (pl.grounded || pl.coyoteTimer > 0) {
        pl.vy = JUMP_VELOCITY;
        pl.grounded = false;
        pl.coyoteTimer = 0;
        pl.jumpBufferTimer = 0;
        pl.jumpsRemaining = 1;
        pl.squashX = 0.86;
        pl.squashY = 1.15;
        this.audio.playJump();
        this.spawnBurst(pl.x + pl.w * 0.5, pl.y + pl.h, '#e9d5ff', 6);
      } else if (pl.jumpsRemaining > 0) {
        pl.vy = DOUBLE_JUMP_VELOCITY;
        pl.jumpBufferTimer = 0;
        pl.jumpsRemaining -= 1;
        pl.squashX = 0.82;
        pl.squashY = 1.18;
        this.audio.playDoubleJump();
        this.spawnParticle(
          pl.x + pl.w * 0.5,
          pl.y + pl.h - 4,
          0,
          15,
          0.45,
          20,
          '#93c5fd',
          'ring'
        );
        this.spawnBurst(pl.x + pl.w * 0.5, pl.y + pl.h - 4, '#fde68a', 8);
      }
    }

    // Variable jump height (short hop when releasing jump early while rising)
    if (!this.input.jumpHeld && pl.vy < -180) {
      pl.vy += GRAVITY * 0.85 * dt;
    }

    // 5. Gravity
    pl.vy = Math.min(MAX_FALL_SPEED, pl.vy + GRAVITY * dt);

    // 6. Resolve Horizontal Collisions
    pl.x += pl.vx * dt;
    pl.x = Math.max(8, Math.min(this.level.worldWidth - pl.w - 8, pl.x));

    for (const p of this.platforms) {
      if (p.kind === 'oneway' || p.crumbleState === 'gone') continue;
      if (p.kind === 'gate' && p.gateOpen >= 0.85) continue;

      const ph = p.kind === 'gate' ? p.h * (1 - p.gateOpen) : p.h;
      if (rectsOverlap(pl.x, pl.y, pl.w, pl.h, p.x, p.y, p.w, ph)) {
        if (pl.vx > 0) {
          pl.x = p.x - pl.w;
          pl.vx = 0;
        } else if (pl.vx < 0) {
          pl.x = p.x + p.w;
          pl.vx = 0;
        }
      }
    }

    // 7. Resolve Vertical Collisions & Top Boundary
    const wasGrounded = pl.grounded;
    const prevTop = pl.y;
    const prevBottom = pl.y + pl.h;
    pl.y += pl.vy * dt;
    if (pl.y < 16) {
      pl.y = 16;
      if (pl.vy < 0) pl.vy = 0;
    }
    pl.grounded = false;

    for (const p of this.platforms) {
      if (p.crumbleState === 'gone') continue;
      if (p.kind === 'gate' && p.gateOpen >= 0.85) continue;

      const ph = p.kind === 'gate' ? p.h * (1 - p.gateOpen) : p.h;
      const moveTolerance = p.kind === 'moving' ? Math.max(0, -p.vy * dt) + 6 : 0;

      if (p.kind === 'oneway') {
        if (
          pl.vy >= 0 &&
          prevBottom <= p.y + 14 &&
          rectsOverlap(pl.x + 4, pl.y, pl.w - 8, pl.h, p.x, p.y, p.w, ph)
        ) {
          pl.y = p.y - pl.h;
          pl.vy = 0;
          pl.grounded = true;
          pl.jumpsRemaining = 2;
        }
        continue;
      }

      if (rectsOverlap(pl.x + 2, pl.y, pl.w - 4, pl.h, p.x, p.y, p.w, ph)) {
        if (pl.vy >= 0 && prevBottom <= p.y + 24 + moveTolerance) {
          pl.y = p.y - pl.h;
          if (p.kind === 'bouncy') {
            pl.vy = p.bounceVelocity;
            pl.grounded = false;
            pl.jumpsRemaining = 2;
            p.bounceAnim = 1;
            pl.squashX = 0.78;
            pl.squashY = 1.24;
            this.audio.playBounce();
            this.spawnBurst(pl.x + pl.w * 0.5, p.y, '#93c5fd', 12);
          } else {
            if (!wasGrounded && pl.vy > 210) {
              pl.squashX = 1.15;
              pl.squashY = 0.85;
              this.audio.playLand();
            }
            pl.vy = 0;
            pl.grounded = true;
            pl.jumpsRemaining = 2;
            // Ride moving platform horizontally
            if (p.kind === 'moving') {
              pl.x += p.vx * dt;
              pl.x = Math.max(8, Math.min(this.level.worldWidth - pl.w - 8, pl.x));
            }
            if (p.kind === 'crumbling' && p.crumbleState === 'intact') {
              p.crumbleState = 'shaking';
              p.crumbleTimer = 0.65;
            }
          }
        } else if (pl.vy < 0 && p.kind === 'solid' && prevTop >= p.y + ph - 22) {
          pl.y = p.y + ph;
          pl.vy = 0;
        }
      }
    }

    if (wasGrounded && !pl.grounded && pl.vy >= 0) {
      pl.coyoteTimer = COYOTE_DURATION;
    }

    // Fall into dream abyss check
    if (pl.y > this.level.worldHeight + 80) {
      this.damagePlayer(true);
      hudDirty = true;
    }

    // 8. Check Switches
    for (const sw of this.switches) {
      if (sw.pressed) continue;
      if (rectsOverlap(pl.x, pl.y, pl.w, pl.h, sw.x - 24, sw.y - 26, 48, 28)) {
        sw.pressed = true;
        this.audio.playSwitch();
        this.spawnBurst(sw.x, sw.y - 12, '#fde68a', 18);
        this.addFloatingText(sw.x, sw.y - 36, 'Gate Unlocked!', '#fde68a');
        this.showToast('Vault gate opened');
        hudDirty = true;
      }
    }

    // 9. Check Checkpoints
    for (const cp of this.checkpoints) {
      if (cp.active) continue;
      if (rectsOverlap(pl.x, pl.y, pl.w, pl.h, cp.x - 20, cp.y - 72, 52, 74)) {
        cp.active = true;
        this.respawnPoint = { x: cp.x - pl.w * 0.5, y: cp.y - pl.h - 4 };
        this.levelScore += 50;
        this.audio.playCheckpoint();
        this.spawnBurst(cp.x + 14, cp.y - 54, '#fef08a', 18);
        this.addFloatingText(cp.x + 14, cp.y - 82, 'Checkpoint +50', '#fef08a');
        this.showToast('Checkpoint saved');
        hudDirty = true;
      }
    }

    if (this.challengeDismissCooldown > 0) {
      this.challengeDismissCooldown = Math.max(0, this.challengeDismissCooldown - dt);
    }

    // 10. Collectibles
    for (const c of this.collectibles) {
      if (c.collected) continue;
      if (rectsOverlap(pl.x - 4, pl.y - 4, pl.w + 8, pl.h + 8, c.x - 18, c.y - 18, 36, 36)) {
        c.collected = true;
        pl.collectPoseTimer = 0.45;
        if (c.bonus) {
          this.bonusCollected += 1;
          this.levelScore += 150;
          this.audio.playBonus();
          this.spawnBurst(c.x, c.y, '#fde047', 16);
          this.addFloatingText(c.x, c.y - 18, '+150', '#fde047');
        } else {
          if (this.time - this.lastCollectTime <= 4.5) {
            this.streakCount += 1;
          } else {
            this.streakCount = 0;
          }
          this.lastCollectTime = this.time;
          const pts = 100 + Math.min(this.streakCount, 4) * 25;
          this.collectedRequired += 1;
          this.levelScore += pts;
          this.audio.playCollect(this.streakCount);
          this.spawnBurst(c.x, c.y, '#f9a8d4', 16);

          const mult = this.level.collectibleMultiplier ?? 1;
          const popupLabel =
            mult > 1 && this.level.progressUnitLabel
              ? `+${mult} ${this.level.progressUnitLabel}!`
              : this.streakCount > 0
              ? `+${pts} Streak`
              : `+${pts}`;
          this.addFloatingText(c.x, c.y - 18, popupLabel, '#f9a8d4');

          if (this.collectedRequired >= this.level.requiredCount) {
            if (this.level.station && !this.stationCompleted) {
              this.audio.playCheckpoint();
              this.showToast(`Reach the ${this.level.station.label} ahead!`);
            } else if (!this.portalUnlocked) {
              this.portalUnlocked = true;
              this.portalPulse = 1;
              this.audio.playPortalUnlock();
              this.spawnBurst(this.level.portal.x, this.level.portal.y, '#fde68a', 28);
              this.showToast('The Dream Portal is unlocked!');
            }
          }
        }
        hudDirty = true;
      }
    }

    // 10b. Interactive Station Trigger (Levels 3, 6, 7)
    if (
      this.level.station &&
      !this.stationCompleted &&
      this.collectedRequired >= this.level.requiredCount &&
      this.challengeDismissCooldown <= 0
    ) {
      const st = this.level.station;
      if (rectsOverlap(pl.x, pl.y, pl.w, pl.h, st.x - 42, st.y - 98, 84, 102)) {
        this.activeChallenge = st.kind;
        this.clearDirectionalInput();
        this.audio.playSwitch();
        this.emitSnapshot();
        return;
      }
    }

    // 11. Patrolling Hazards
    for (const h of this.hazards) {
      h.x += h.dir * h.speed * dt;
      if (h.x <= h.patrolLeft) {
        h.x = h.patrolLeft;
        h.dir = 1;
      } else if (h.x >= h.patrolRight) {
        h.x = h.patrolRight;
        h.dir = -1;
      }
      h.y = h.baseY + Math.sin(this.time * 3 + h.phase) * h.bobAmp;

      if (
        pl.invincibleTimer <= 0 &&
        rectsOverlap(pl.x + 5, pl.y + 6, pl.w - 10, pl.h - 10, h.x - 16, h.y - 16, 32, 30)
      ) {
        this.damagePlayer(false, pl.x + pl.w * 0.5 < h.x ? -1 : 1);
        hudDirty = true;
      }
    }

    // 12. Scan Beams
    for (const beam of this.level.beams) {
      if (getBeamPhaseState(beam, this.time) === 'active' && pl.invincibleTimer <= 0) {
        if (rectsOverlap(pl.x + 6, pl.y + 6, pl.w - 12, pl.h - 10, beam.x, beam.y, beam.w, beam.h)) {
          this.damagePlayer(false, pl.facing === 1 ? -1 : 1);
          hudDirty = true;
        }
      }
    }

    // 13. Portal Entry Check
    if (this.portalUnlocked) {
      const dist = Math.hypot(
        pl.x + pl.w * 0.5 - this.level.portal.x,
        pl.y + pl.h * 0.5 - this.level.portal.y
      );
      if (dist < 56) {
        this.completeCurrentLevel();
        return;
      }
      if (Math.random() < dt * 10) {
        this.spawnParticle(
          this.level.portal.x + (Math.random() - 0.5) * 80,
          this.level.portal.y + (Math.random() - 0.5) * 90,
          (Math.random() - 0.5) * 25,
          -35 - Math.random() * 45,
          0.9,
          3.8,
          '#fde68a',
          'star'
        );
      }
    }

    // 14. Smooth Camera Tracking
    const targetCamX = Math.max(
      360,
      Math.min(this.level.worldWidth - 360, pl.x + pl.w * 0.5 + pl.facing * 90)
    );
    const targetCamY = Math.max(290, Math.min(410, pl.y - 30));
    this.cameraX += (targetCamX - this.cameraX) * Math.min(1, dt * 6.5);
    this.cameraY += (targetCamY - this.cameraY) * Math.min(1, dt * 4.5);

    if (hudDirty) {
      this.emitSnapshot();
    }
  }

  private damagePlayer(fellOut: boolean, knockDir = -1): void {
    this.hearts -= 1;
    this.audio.playHurt();
    this.shakeTimer = 0.24;
    this.shakeIntensity = 7;

    if (this.hearts <= 0) {
      this.hearts = 0;
      this.gameState = 'GAME_OVER';
      this.clearDirectionalInput();
      this.audio.playGameOver();
      this.emitSnapshot();
      return;
    }

    if (fellOut) {
      this.player.x = this.respawnPoint.x;
      this.player.y = this.respawnPoint.y;
      this.player.vx = 0;
      this.player.vy = -120;
      this.showToast('Returned to last checkpoint');
    } else {
      this.player.vx = knockDir * 240;
      this.player.vy = -310;
      this.spawnBurst(
        this.player.x + this.player.w * 0.5,
        this.player.y + this.player.h * 0.5,
        '#fda4af',
        14
      );
    }
    this.player.invincibleTimer = 1.65;
  }

  private completeCurrentLevel(): void {
    this.clearDirectionalInput();
    this.audio.playPortalEnter();
    this.spawnBurst(this.level.portal.x, this.level.portal.y, '#fde68a', 32);

    const portalBonus = 300;
    const heartBonus = this.hearts * 100;
    const speedBonus = Math.max(
      0,
      Math.round((this.level.parTimeSec - this.levelElapsedSec) * 4)
    );
    const clampedSpeedBonus = Math.min(200, speedBonus);
    const levelTotal = this.levelScore + portalBonus + heartBonus + clampedSpeedBonus;
    const totalBonusAvailable = this.level.collectibles.filter((c) => c.bonus).length;

    let stars = 1;
    if (this.hearts >= 2 || this.bonusCollected >= 1) stars = 2;
    if (this.bonusCollected >= totalBonusAvailable && this.hearts >= 2) stars = 3;

    const prevLevel = this.progress.levels[this.levelIndex];
    const isNewBestLevel = !prevLevel || levelTotal > prevLevel.bestScore;

    const updatedLevels = {
      ...this.progress.levels,
      [this.levelIndex]: {
        completed: true,
        bestScore: Math.max(prevLevel?.bestScore ?? 0, levelTotal),
        bestStars: Math.max(prevLevel?.bestStars ?? 0, stars),
        bestBonus: Math.max(prevLevel?.bestBonus ?? 0, this.bonusCollected),
      },
    };

    const completedSet = new Set<number>(this.progress.completedLevels);
    completedSet.add(this.levelIndex);
    const completedLevels = Array.from(completedSet).sort((a, b) => a - b);

    const unlockedSet = new Set<number>(this.progress.unlockedLevels);
    unlockedSet.add(this.levelIndex);
    if (this.levelIndex + 1 < LEVELS.length) unlockedSet.add(this.levelIndex + 1);
    const unlockedLevels = Array.from(unlockedSet).sort((a, b) => a - b);

    const nextUnlocked = Math.min(
      LEVELS.length - 1,
      Math.max(this.progress.highestUnlockedIndex, this.levelIndex + 1)
    );

    const cumulativeScore = this.runScore + levelTotal;
    this.runScore = cumulativeScore;

    // Best cumulative total across all completed levels + live totalScore
    const sumOfBest = Object.values(updatedLevels).reduce(
      (sum, entry) => sum + entry.bestScore,
      0
    );
    const totalScore = Math.max(this.progress.totalScore, sumOfBest, cumulativeScore);
    const bestOverall = Math.max(this.progress.totalHighScore, totalScore);
    const isNewHighScore = bestOverall > this.progress.totalHighScore;

    // Update level/progress first so achievement unlocks persist accurately
    this.progress = {
      ...this.progress,
      highestUnlockedIndex: nextUnlocked,
      lastPlayedIndex: nextUnlocked,
      unlockedLevels,
      completedLevels,
      totalScore,
      totalHighScore: bestOverall,
      levels: updatedLevels,
    };
    saveProgress(this.progress);

    // Check realm & mastery achievements
    if (this.levelIndex === 0) this.awardAchievement('first_light');
    if (this.levelIndex === 1) this.awardAchievement('cloud_drifter');
    if (this.levelIndex === 4 && this.collectedRequired >= this.level.requiredCount) {
      this.awardAchievement('community_builder');
    }
    if (this.hearts === MAX_HEARTS) this.awardAchievement('unscathed');
    if (completedLevels.length === LEVELS.length) this.awardAchievement('vault_restored');

    const newlyUnlockedAchievements = this.runEarnedAchievements
      .map((id) => getAchievementById(id))
      .filter((item): item is AchievementDef => Boolean(item));

    this.completion = {
      levelIndex: this.levelIndex,
      levelNumber: this.level.number,
      title: this.level.title,
      pillar: this.level.pillar,
      startupMessage: this.level.startupMessage,
      collectibleLabel: this.level.collectibleLabel,
      collectedRequired: this.collectedRequired,
      totalRequired: this.level.requiredCount,
      bonusCollected: this.bonusCollected,
      totalBonus: totalBonusAvailable,
      heartsRemaining: this.hearts,
      elapsedSec: Math.round(this.levelElapsedSec),
      playScore: this.levelScore,
      portalBonus,
      heartBonus,
      speedBonus: clampedSpeedBonus,
      levelTotalScore: levelTotal,
      cumulativeScore,
      stars,
      isNewBestLevel,
      isNewHighScore,
      hasNextLevel: this.levelIndex < LEVELS.length - 1,
      extraNote: this.completionExtraNote,
      newlyUnlockedAchievements,
    };

    this.gameState = 'LEVEL_COMPLETE';
    this.emitSnapshot();
  }

  private showToast(text: string): void {
    this.toastText = text;
    this.toastKey += 1;
    this.toastTimer = 2.2;
  }

  private spawnParticle(
    x: number,
    y: number,
    vx: number,
    vy: number,
    maxLife: number,
    size: number,
    color: string,
    kind: Particle['kind']
  ): void {
    this.particles.push({ x, y, vx, vy, life: maxLife, maxLife, size, color, kind });
  }

  private spawnBurst(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 65 + Math.random() * 145;
      this.spawnParticle(
        x,
        y,
        Math.cos(ang) * spd,
        Math.sin(ang) * spd - 35,
        0.55 + Math.random() * 0.35,
        3.5 + Math.random() * 3.5,
        color,
        i % 2 === 0 ? 'star' : 'dot'
      );
    }
  }

  private addFloatingText(x: number, y: number, text: string, color: string): void {
    this.floatingTexts.push({ x, y, vy: -48, text, color, life: 1.05, maxLife: 1.05 });
  }

  private stepParticlesAndTexts(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind !== 'ring') p.vy += 180 * dt;
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
        continue;
      }
      ft.y += ft.vy * dt;
    }
  }

  private emitSnapshot(): void {
    const totalBonus = this.level.collectibles.filter((c) => c.bonus).length;
    this.onSnapshot({
      gameState: this.gameState,
      activeChallenge: this.activeChallenge,
      stationReady:
        Boolean(this.level.station) &&
        this.collectedRequired >= this.level.requiredCount &&
        !this.stationCompleted,
      stationCompleted: this.stationCompleted,
      stationLabel: this.level.station?.label ?? null,
      levelIndex: this.levelIndex,
      levelNumber: this.level.number,
      levelTitle: this.level.title,
      levelPillar: this.level.pillar,
      collectibleLabel: this.level.collectibleLabel,
      collectibleMultiplier: this.level.collectibleMultiplier ?? 1,
      progressUnitLabel: this.level.progressUnitLabel ?? null,
      introObjective: this.level.introObjective,
      introKey: this.introKey,
      toastText: this.toastText,
      toastKey: this.toastKey,
      score: this.runScore + this.levelScore,
      levelScore: this.levelScore,
      totalScore: this.progress.totalScore,
      highScore: this.progress.totalHighScore,
      hearts: this.hearts,
      maxHearts: MAX_HEARTS,
      collectedRequired: this.collectedRequired,
      totalRequired: this.level.requiredCount,
      bonusCollected: this.bonusCollected,
      totalBonus,
      portalUnlocked: this.portalUnlocked,
      elapsedSec: Math.round(this.levelElapsedSec),
      audioMuted: this.progress.sound.muted,
      sound: this.progress.sound,
      showTouchControls: this.progress.showTouchControls,
      progress: this.progress,
      completion: this.completion,
    });
  }

  public dispose(): void {
    this.disposed = true;
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('keydown', this.keyDownBound);
    window.removeEventListener('keyup', this.keyUpBound);
    window.removeEventListener('resize', this.resizeBound);
    document.removeEventListener('visibilitychange', this.visibilityBound);
    this.audio.dispose();
  }
}
