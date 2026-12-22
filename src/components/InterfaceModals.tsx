import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bell,
  Music,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { SoundSettings } from '../game/types';

interface HowToPlayModalProps {
  onClose: () => void;
}

export function HowToPlayModal({ onClose }: HowToPlayModalProps) {
  return (
    <div className="dream-overlay-scrim fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4">
      <div className="dream-glass relative my-auto w-full max-w-lg rounded-2xl p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close how to play"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-lg text-[#e9d5ff]/75 hover:bg-white/10 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <p className="text-xs font-semibold tracking-wide text-[#f9a8d4]">
          Guide
        </p>
        <h2 className="font-display mt-1 text-2xl font-bold text-[#f5f2ff]">
          How to Play
        </h2>

        <div className="mt-5 space-y-4 text-sm text-[#ede9fe]/90">
          <div className="rounded-xl border border-white/10 bg-white/5 p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[#fde68a]">
              Desktop Controls
            </h3>
            <div className="mt-2.5 grid grid-cols-1 gap-2 text-xs sm:grid-cols-2 sm:text-sm">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-6 items-center rounded bg-white/10 px-2 font-semibold text-[#f5f2ff]">
                  A / ←
                </span>
                <span>Move Left</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-flex h-6 items-center rounded bg-white/10 px-2 font-semibold text-[#f5f2ff]">
                  D / →
                </span>
                <span>Move Right</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-flex h-6 items-center rounded bg-white/10 px-2 font-semibold text-[#f5f2ff]">
                  Space / W
                </span>
                <span>Jump &amp; Double-Jump</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-flex h-6 items-center rounded bg-white/10 px-2 font-semibold text-[#f5f2ff]">
                  Esc / R
                </span>
                <span>Pause / Restart</span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/5 p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[#7dd3fc]">
              Mobile Controls
            </h3>
            <div className="mt-2 flex items-center gap-3 text-xs sm:text-sm">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10">
                <ArrowLeft className="h-4 w-4" />
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10">
                <ArrowRight className="h-4 w-4" />
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#c4b5fd]/30 text-[#fde68a]">
                <ArrowUp className="h-4 w-4" />
              </span>
              <span className="text-[#e9d5ff]/85">
                On-screen left, right, and jump pads appear on mobile screens or via the toolbar toggle.
              </span>
            </div>
          </div>

          <ul className="space-y-2 text-xs leading-relaxed text-[#e9d5ff]/85 sm:text-sm">
            <li>
              <strong className="text-[#f5f2ff]">Collect &amp; Unlock:</strong> Gather each realm&rsquo;s required dream objects (crystals, clues, fragments, tokens, user symbols, coins, or core relics) to awaken the exit portal.
            </li>
            <li>
              <strong className="text-[#f5f2ff]">Interactive Stations:</strong> Levels 3, 6, and 7 feature interactive startup stations (AI Scanner, Revenue Model, and 30,000 GEL Grant Allocation).
            </li>
            <li>
              <strong className="text-[#f5f2ff]">Stay Safe:</strong> Dodge patrolling shadows and timed scan beams. Lumi has 3 hearts and mid-level checkpoints.
            </li>
            <li>
              <strong className="text-[#f5f2ff]">Saved Progress:</strong> Scores, unlocked levels, completed realms, achievements, and sound preferences are saved automatically in your browser.
            </li>
          </ul>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="dream-btn-primary mt-6 w-full rounded-xl py-2.5 text-sm font-bold cursor-pointer"
        >
          Got It
        </button>
      </div>
    </div>
  );
}

interface SoundSettingsModalProps {
  sound: SoundSettings;
  onChangeSound: (next: SoundSettings) => void;
  onTestChime: () => void;
  onClose: () => void;
}

export function SoundSettingsModal({
  sound,
  onChangeSound,
  onTestChime,
  onClose,
}: SoundSettingsModalProps) {
  return (
    <div className="dream-overlay-scrim fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="dream-glass relative w-full max-w-md rounded-2xl p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sound settings"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-lg text-[#e9d5ff]/75 hover:bg-white/10 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <p className="text-xs font-semibold tracking-wide text-[#fde68a]">
          Audio Preferences
        </p>
        <h2 className="font-display mt-1 text-2xl font-bold text-[#f5f2ff]">
          Sound Settings
        </h2>

        <div className="mt-5 space-y-4">
          {/* Master Mute Toggle */}
          <div className="flex items-center justify-between rounded-xl border border-white/12 bg-white/5 px-4 py-3">
            <div className="flex items-center gap-3">
              {sound.muted ? (
                <VolumeX className="h-5 w-5 text-[#fda4af]" />
              ) : (
                <Volume2 className="h-5 w-5 text-[#fde68a]" />
              )}
              <div>
                <p className="text-sm font-semibold text-[#f5f2ff]">Master Sound</p>
                <p className="text-xs text-[#e9d5ff]/70">
                  {sound.muted ? 'All game audio is muted' : 'Music and effects active'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onChangeSound({ ...sound, muted: !sound.muted })}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                sound.muted
                  ? 'bg-[#f43f5e]/25 text-[#fda4af] border border-[#fda4af]/40'
                  : 'bg-[#fde68a]/20 text-[#fde68a] border border-[#fde68a]/40'
              }`}
            >
              {sound.muted ? 'Muted' : 'On'}
            </button>
          </div>

          {/* Ambient Music Slider */}
          <div className="rounded-xl border border-white/12 bg-white/5 p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 font-semibold text-[#f5f2ff]">
                <Music className="h-4 w-4 text-[#c4b5fd]" />
                Chime Music
              </span>
              <span className="text-xs font-semibold tabular-nums text-[#fde68a]">
                {Math.round(sound.musicVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(sound.musicVolume * 100)}
              aria-label="Music volume"
              disabled={sound.muted}
              onChange={(e) =>
                onChangeSound({
                  ...sound,
                  musicVolume: Number(e.target.value) / 100,
                })
              }
              className="mt-3 h-2 w-full cursor-pointer accent-[#c4b5fd] disabled:opacity-40"
            />
          </div>

          {/* SFX Slider */}
          <div className="rounded-xl border border-white/12 bg-white/5 p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 font-semibold text-[#f5f2ff]">
                <Bell className="h-4 w-4 text-[#f9a8d4]" />
                Sound Effects
              </span>
              <span className="text-xs font-semibold tabular-nums text-[#fde68a]">
                {Math.round(sound.sfxVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(sound.sfxVolume * 100)}
              aria-label="Sound effects volume"
              disabled={sound.muted}
              onChange={(e) =>
                onChangeSound({
                  ...sound,
                  sfxVolume: Number(e.target.value) / 100,
                })
              }
              className="mt-3 h-2 w-full cursor-pointer accent-[#f9a8d4] disabled:opacity-40"
            />
          </div>
        </div>

        <div className="mt-6 flex items-center gap-3">
          <button
            type="button"
            disabled={sound.muted}
            onClick={onTestChime}
            className="dream-btn-secondary flex-1 rounded-xl py-2.5 text-sm font-semibold disabled:opacity-40 cursor-pointer"
          >
            Test Chime
          </button>
          <button
            type="button"
            onClick={onClose}
            className="dream-btn-primary flex-1 rounded-xl py-2.5 text-sm font-bold cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
