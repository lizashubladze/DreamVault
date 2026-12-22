import { SoundSettings } from './types';

export type SoundAssetKey =
  | 'bgm'
  | 'jump'
  | 'collect'
  | 'collision'
  | 'portal'
  | 'levelComplete'
  | 'gameOver'
  | 'click';

export const AUDIO_ASSET_URLS: Record<SoundAssetKey, string> = {
  bgm: '/assets/audio/bgm_dreamvault.wav',
  jump: '/assets/audio/sfx_jump.wav',
  collect: '/assets/audio/sfx_collect.wav',
  collision: '/assets/audio/sfx_collision.wav',
  portal: '/assets/audio/sfx_portal.wav',
  levelComplete: '/assets/audio/sfx_level_complete.wav',
  gameOver: '/assets/audio/sfx_game_over.wav',
  click: '/assets/audio/sfx_click.wav',
};

const SFX_COOLDOWNS_MS: Record<SoundAssetKey, number> = {
  bgm: 0,
  jump: 70,
  collect: 55,
  collision: 160,
  portal: 250,
  levelComplete: 300,
  gameOver: 300,
  click: 45,
};

const MAX_CONCURRENT_SFX = 6;
const PENTATONIC_SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 659.25];
const DREAM_MELODY_INDICES = [0, 2, 3, 4, 3, 2, 1, 4, 5, 3, 2, 6, 4, 3, 1, 2];

export class DreamAudioEngine {
  private ctx: AudioContext | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private settings: SoundSettings;

  private buffers: Partial<Record<SoundAssetKey, AudioBuffer>> = {};
  private loadingStarted = false;

  private bgmSource: AudioBufferSourceNode | null = null;
  private fallbackMusicTimer: number | null = null;
  private melodyStep = 0;
  private playingAmbience = false;

  private activeSfxVoices: AudioBufferSourceNode[] = [];
  private lastPlayedAt: Partial<Record<SoundAssetKey, number>> = {};

  constructor(initialSettings: SoundSettings) {
    this.settings = { ...initialSettings };
  }

  public getSettings(): SoundSettings {
    return { ...this.settings };
  }

  public isMuted(): boolean {
    return this.settings.muted;
  }

  public applySettings(next: SoundSettings): void {
    this.settings = {
      muted: Boolean(next.muted),
      musicVolume: Math.max(0, Math.min(1, next.musicVolume)),
      sfxVolume: Math.max(0, Math.min(1, next.sfxVolume)),
    };

    if (this.ctx) {
      if (this.musicGain) {
        // Quiet, gentle looping background music headroom
        this.musicGain.gain.setTargetAtTime(
          this.settings.muted ? 0 : this.settings.musicVolume * 0.24,
          this.ctx.currentTime,
          0.08
        );
      }
      if (this.sfxGain) {
        this.sfxGain.gain.setTargetAtTime(
          this.settings.muted ? 0 : this.settings.sfxVolume * 0.55,
          this.ctx.currentTime,
          0.05
        );
      }
    }

    if (!this.settings.muted && this.playingAmbience) {
      this.startBgmIfReady();
    }
  }

  public setMuted(muted: boolean): void {
    this.applySettings({ ...this.settings, muted });
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtx) return;

        this.ctx = new AudioCtx();

        // Dynamics compressor prevents overlapping sound effects from clipping or spiking
        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.value = -16;
        this.compressor.knee.value = 12;
        this.compressor.ratio.value = 6;
        this.compressor.attack.value = 0.005;
        this.compressor.release.value = 0.14;
        this.compressor.connect(this.ctx.destination);

        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = this.settings.muted
          ? 0
          : this.settings.musicVolume * 0.24;
        this.musicGain.connect(this.compressor);

        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = this.settings.muted
          ? 0
          : this.settings.sfxVolume * 0.55;
        this.sfxGain.connect(this.compressor);
      }

      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }

      if (!this.loadingStarted) {
        this.loadingStarted = true;
        void this.preloadAllAssets();
      }

      if (this.playingAmbience) {
        this.startBgmIfReady();
      }
    } catch {
      // Gracefully continue silently if Web Audio is unavailable.
    }
  }

  private async preloadAllAssets(): Promise<void> {
    if (!this.ctx) return;
    const keys = Object.keys(AUDIO_ASSET_URLS) as SoundAssetKey[];
    await Promise.all(
      keys.map(async (key) => {
        try {
          const res = await fetch(AUDIO_ASSET_URLS[key]);
          if (!res.ok) return;
          const arrayBuf = await res.arrayBuffer();
          if (!this.ctx) return;
          const decoded = await this.ctx.decodeAudioData(arrayBuf.slice(0));
          this.buffers[key] = decoded;
          if (key === 'bgm' && this.playingAmbience) {
            this.stopFallbackMusic();
            this.startBgmIfReady();
          }
        } catch {
          // Graceful fallback: missing or undecodable audio file never breaks gameplay.
        }
      })
    );
  }

  public startAmbience(): void {
    this.playingAmbience = true;
    this.startBgmIfReady();
  }

  public stopAmbience(): void {
    this.playingAmbience = false;
    if (this.bgmSource) {
      try {
        this.bgmSource.stop();
      } catch {
        // Ignore already-stopped source
      }
      this.bgmSource.disconnect();
      this.bgmSource = null;
    }
    this.stopFallbackMusic();
  }

  private startBgmIfReady(): void {
    if (!this.ctx || !this.musicGain || !this.playingAmbience) return;

    const bgmBuffer = this.buffers.bgm;
    if (bgmBuffer) {
      if (this.bgmSource) return; // Already looping seamlessly
      try {
        const src = this.ctx.createBufferSource();
        src.buffer = bgmBuffer;
        src.loop = true;
        src.connect(this.musicGain);
        src.onended = () => {
          if (this.bgmSource === src) this.bgmSource = null;
        };
        src.start(0);
        this.bgmSource = src;
        this.stopFallbackMusic();
      } catch {
        this.ensureFallbackMusic();
      }
      return;
    }

    // Fallback calm ambient chimes if BGM file hasn't loaded or is unavailable
    this.ensureFallbackMusic();
  }

  private ensureFallbackMusic(): void {
    if (this.fallbackMusicTimer !== null || !this.ctx || !this.playingAmbience) return;
    this.fallbackMusicTimer = window.setInterval(() => {
      if (
        this.buffers.bgm ||
        this.settings.muted ||
        this.settings.musicVolume <= 0.01 ||
        !this.ctx ||
        this.ctx.state !== 'running' ||
        !this.musicGain
      ) {
        return;
      }
      const idx = DREAM_MELODY_INDICES[this.melodyStep % DREAM_MELODY_INDICES.length];
      const freq = PENTATONIC_SCALE[idx];
      this.playFallbackTone(this.musicGain, freq, 0.14, 2.2, 'sine');
      this.melodyStep += 1;
    }, 1100);
  }

  private stopFallbackMusic(): void {
    if (this.fallbackMusicTimer !== null) {
      window.clearInterval(this.fallbackMusicTimer);
      this.fallbackMusicTimer = null;
    }
  }

  private canTrigger(key: SoundAssetKey): boolean {
    if (this.settings.muted || !this.ctx || !this.sfxGain) return false;
    const now = performance.now();
    const minGap = SFX_COOLDOWNS_MS[key];
    const last = this.lastPlayedAt[key] ?? 0;
    if (now - last < minGap) return false;
    this.lastPlayedAt[key] = now;
    return true;
  }

  private playBufferSfx(
    key: SoundAssetKey,
    volume = 1,
    playbackRate = 1
  ): boolean {
    const buffer = this.buffers[key];
    if (!buffer || !this.ctx || !this.sfxGain) return false;

    try {
      // Enforce polyphony cap so overlapping SFX never overwhelm the mix
      while (this.activeSfxVoices.length >= MAX_CONCURRENT_SFX) {
        const oldest = this.activeSfxVoices.shift();
        if (oldest) {
          try {
            oldest.stop();
            oldest.disconnect();
          } catch {
            // Ignore
          }
        }
      }

      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      src.playbackRate.value = playbackRate;

      const voiceGain = this.ctx.createGain();
      // Gently attenuate slightly as more concurrent sounds overlap
      const polyAtten = 1 / Math.sqrt(1 + this.activeSfxVoices.length * 0.45);
      voiceGain.gain.value = Math.max(0.05, Math.min(1, volume * polyAtten));

      src.connect(voiceGain);
      voiceGain.connect(this.sfxGain);

      this.activeSfxVoices.push(src);
      src.onended = () => {
        const idx = this.activeSfxVoices.indexOf(src);
        if (idx !== -1) this.activeSfxVoices.splice(idx, 1);
        voiceGain.disconnect();
      };
      src.start(0);
      return true;
    } catch {
      return false;
    }
  }

  private playFallbackTone(
    bus: GainNode | null,
    freq: number,
    volume: number,
    duration: number,
    type: OscillatorType = 'sine',
    delay = 0
  ): void {
    if (!this.ctx || !bus || this.settings.muted) return;
    try {
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(now);
      osc.stop(now + duration + 0.04);
    } catch {
      // Ignore oscillator errors safely.
    }
  }

  private playFallbackSweep(
    f0: number,
    f1: number,
    volume: number,
    duration: number,
    type: OscillatorType = 'sine'
  ): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, f1), now + duration);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + duration + 0.04);
    } catch {
      // Ignore oscillator errors safely.
    }
  }

  // ---------- Public Sound API ----------

  public playButtonClick(): void {
    this.unlock();
    if (!this.canTrigger('click')) return;
    if (!this.playBufferSfx('click', 0.65)) {
      this.playFallbackTone(this.sfxGain, 1080, 0.14, 0.07, 'sine');
    }
  }

  public playTestChime(): void {
    this.unlock();
    if (!this.canTrigger('collect')) return;
    if (!this.playBufferSfx('collect', 0.85)) {
      this.playFallbackTone(this.sfxGain, 659.25, 0.22, 0.45, 'sine');
    }
  }

  public playJump(): void {
    this.unlock();
    if (!this.canTrigger('jump')) return;
    if (!this.playBufferSfx('jump', 0.72, 1)) {
      this.playFallbackSweep(290, 620, 0.2, 0.16, 'sine');
    }
  }

  public playDoubleJump(): void {
    this.unlock();
    if (!this.canTrigger('jump')) return;
    if (!this.playBufferSfx('jump', 0.68, 1.24)) {
      this.playFallbackSweep(420, 880, 0.18, 0.2, 'sine');
    }
  }

  public playLand(): void {
    if (!this.ctx || this.settings.muted) return;
    this.playFallbackSweep(140, 68, 0.08, 0.07, 'triangle');
  }

  public playBounce(): void {
    this.unlock();
    if (!this.canTrigger('jump')) return;
    if (!this.playBufferSfx('jump', 0.82, 0.86)) {
      this.playFallbackSweep(240, 680, 0.22, 0.24, 'sine');
    }
  }

  public playCollect(streak = 0): void {
    this.unlock();
    if (!this.canTrigger('collect')) return;
    const rate = 1 + Math.min(streak, 5) * 0.06;
    if (!this.playBufferSfx('collect', 0.78, rate)) {
      this.playFallbackTone(this.sfxGain, 659.25 * rate, 0.2, 0.35, 'sine');
    }
  }

  public playBonus(): void {
    this.unlock();
    if (!this.canTrigger('collect')) return;
    if (!this.playBufferSfx('collect', 0.85, 1.18)) {
      this.playFallbackTone(this.sfxGain, 880, 0.22, 0.4, 'sine');
    }
  }

  public playCheckpoint(): void {
    this.unlock();
    if (!this.canTrigger('portal')) return;
    if (!this.playBufferSfx('collect', 0.75, 0.92)) {
      this.playFallbackTone(this.sfxGain, 523.25, 0.18, 0.45, 'sine');
    }
  }

  public playAchievement(): void {
    this.unlock();
    if (!this.canTrigger('levelComplete')) return;
    if (!this.playBufferSfx('portal', 0.82, 1.08)) {
      this.playFallbackTone(this.sfxGain, 987.77, 0.22, 0.55, 'triangle');
    }
  }

  public playSwitch(): void {
    this.unlock();
    if (!this.canTrigger('click')) return;
    if (!this.playBufferSfx('click', 0.85, 0.78)) {
      this.playFallbackTone(this.sfxGain, 523.25, 0.2, 0.2, 'triangle');
    }
  }

  public playPortalUnlock(): void {
    this.unlock();
    if (!this.canTrigger('portal')) return;
    if (!this.playBufferSfx('portal', 0.85, 1)) {
      this.playFallbackTone(this.sfxGain, 523.25, 0.2, 0.9, 'sine');
      this.playFallbackTone(this.sfxGain, 783.99, 0.2, 0.9, 'triangle', 0.12);
    }
  }

  public playPortalEnter(): void {
    this.unlock();
    if (!this.canTrigger('levelComplete')) return;
    if (!this.playBufferSfx('levelComplete', 0.85, 1)) {
      this.playFallbackTone(this.sfxGain, 523.25, 0.2, 0.6, 'sine');
      this.playFallbackTone(this.sfxGain, 659.25, 0.2, 0.7, 'sine', 0.1);
      this.playFallbackTone(this.sfxGain, 1046.5, 0.22, 1.0, 'triangle', 0.2);
    }
  }

  public playHurt(): void {
    this.unlock();
    if (!this.canTrigger('collision')) return;
    if (!this.playBufferSfx('collision', 0.85, 1)) {
      this.playFallbackSweep(260, 95, 0.24, 0.26, 'triangle');
    }
  }

  public playGameOver(): void {
    this.unlock();
    if (!this.canTrigger('gameOver')) return;
    if (!this.playBufferSfx('gameOver', 0.82, 1)) {
      this.playFallbackTone(this.sfxGain, 392, 0.2, 0.5, 'triangle');
      this.playFallbackTone(this.sfxGain, 261.63, 0.24, 0.9, 'sine', 0.25);
    }
  }

  public playVictory(): void {
    this.unlock();
    if (!this.canTrigger('levelComplete')) return;
    if (!this.playBufferSfx('levelComplete', 0.92, 1.04)) {
      this.playFallbackTone(this.sfxGain, 523.25, 0.22, 0.8, 'sine');
      this.playFallbackTone(this.sfxGain, 783.99, 0.22, 0.9, 'sine', 0.15);
      this.playFallbackTone(this.sfxGain, 1046.5, 0.25, 1.4, 'triangle', 0.3);
    }
  }

  public dispose(): void {
    this.stopAmbience();
    for (const v of this.activeSfxVoices) {
      try {
        v.stop();
        v.disconnect();
      } catch {
        // Ignore
      }
    }
    this.activeSfxVoices = [];
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
      this.compressor = null;
      this.musicGain = null;
      this.sfxGain = null;
    }
  }
}
