import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Heart,
  Pause,
  RotateCcw,
  Smartphone,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { RuntimeSnapshot } from '../game/types';

interface GameHUDProps {
  snapshot: RuntimeSnapshot;
  onPause: () => void;
  onRestart: () => void;
  onToggleMute: () => void;
  onToggleTouch: () => void;
  onTouchMove: (dir: 'left' | 'right', active: boolean) => void;
  onTouchJumpStart: () => void;
  onTouchJumpEnd: () => void;
}

export function GameHUD({
  snapshot,
  onPause,
  onRestart,
  onToggleMute,
  onToggleTouch,
  onTouchMove,
  onTouchJumpStart,
  onTouchJumpEnd,
}: GameHUDProps) {
  const {
    hearts,
    maxHearts,
    levelNumber,
    levelTitle,
    collectedRequired,
    totalRequired,
    collectibleMultiplier,
    progressUnitLabel,
    stationReady,
    stationLabel,
    bonusCollected,
    totalBonus,
    portalUnlocked,
    score,
    highScore,
    introObjective,
    introKey,
    levelPillar,
    toastText,
    toastKey,
    audioMuted,
    showTouchControls,
  } = snapshot;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between">
      {/* Unobtrusive Top HUD Bar */}
      <header className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Left: Health / Lives + Level & Crystal Objective */}
        <div className="dream-glass pointer-events-auto flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs sm:gap-4 sm:px-3.5 sm:text-sm">
          <div className="flex items-center gap-1.5" aria-label={`Health ${hearts} of ${maxHearts} lives`}>
            <div className="flex items-center gap-0.5">
              {Array.from({ length: maxHearts }).map((_, i) => (
                <Heart
                  key={i}
                  className={`h-4 w-4 transition-transform duration-150 ${
                    i < hearts
                      ? 'fill-[#f9a8d4] text-[#f9a8d4]'
                      : 'fill-transparent text-[#c4b5fd]/35'
                  }`}
                />
              ))}
            </div>
            <div className="hidden h-1.5 w-10 overflow-hidden rounded-full bg-white/15 sm:block">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#f9a8d4] to-[#fde68a] transition-transform duration-200 origin-left"
                style={{ transform: `scaleX(${Math.max(0, hearts / maxHearts)})` }}
              />
            </div>
            <span className="font-semibold tabular-nums text-[#f5f2ff]">
              {hearts}/{maxHearts}
            </span>
          </div>

          <span className="hidden text-[#c4b5fd]/40 lg:inline" aria-hidden="true">
            ·
          </span>

          <div className="hidden items-center gap-2 lg:flex">
            <span className="font-semibold text-[#ede9fe] whitespace-nowrap">
              {levelNumber}/7 {levelTitle}
            </span>
          </div>

          <span className="text-[#c4b5fd]/40" aria-hidden="true">
            ·
          </span>

          <div className="flex items-center gap-1 whitespace-nowrap">
            <Sparkles
              className={`h-3.5 w-3.5 ${
                portalUnlocked ? 'text-[#fde68a]' : 'text-[#c4b5fd]'
              }`}
            />
            <span
              className={`font-semibold tabular-nums ${
                portalUnlocked || stationReady ? 'text-[#fde68a]' : 'text-[#f5f2ff]'
              }`}
            >
              {collectibleMultiplier > 1 && progressUnitLabel
                ? `${collectedRequired * collectibleMultiplier}/${totalRequired * collectibleMultiplier} ${progressUnitLabel}`
                : `${collectedRequired}/${totalRequired}`}
            </span>
            {totalBonus > 0 && (
              <span className="hidden text-xs text-[#fde68a]/85 tabular-nums xl:inline">
                ({bonusCollected}/{totalBonus} bonus)
              </span>
            )}
          </div>
        </div>

        {/* Right: Always-Visible Score Counter + Compact Actions */}
        <div className="flex items-center gap-2">
          <div className="dream-glass flex items-center gap-2 rounded-xl px-3 py-2 text-xs sm:gap-3 sm:px-3.5 sm:text-sm">
            <span className="tabular-nums text-[#f5f2ff] whitespace-nowrap">
              <span className="hidden text-[#c4b5fd]/75 sm:inline">Score </span>
              <strong className="font-semibold">{score.toLocaleString()}</strong>
            </span>
            <span className="hidden text-[#c4b5fd]/40 md:inline" aria-hidden="true">
              ·
            </span>
            <span className="hidden tabular-nums text-[#fde68a]/95 whitespace-nowrap md:inline">
              <span className="text-[#c4b5fd]/75">Best </span>
              <strong className="font-semibold">{highScore.toLocaleString()}</strong>
            </span>
          </div>

          <div className="dream-glass pointer-events-auto flex items-center gap-1 rounded-xl p-1">
            <button
              type="button"
              onClick={onToggleTouch}
              title={showTouchControls ? 'Hide touch controls' : 'Show touch controls'}
              aria-label={showTouchControls ? 'Hide touch controls' : 'Show touch controls'}
              className={`flex h-9 w-9 items-center justify-center rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-[#c4b5fd] ${
                showTouchControls
                  ? 'bg-[#c4b5fd]/25 text-[#fde68a]'
                  : 'text-[#e9d5ff] hover:bg-white/10'
              }`}
            >
              <Smartphone className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              title={audioMuted ? 'Unmute audio' : 'Mute audio'}
              aria-label={audioMuted ? 'Unmute audio' : 'Mute audio'}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[#e9d5ff] transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[#c4b5fd]"
            >
              {audioMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onRestart}
              title="Restart level (R)"
              aria-label="Restart level"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[#e9d5ff] transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[#c4b5fd]"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onPause}
              title="Pause (Esc)"
              aria-label="Pause game"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[#e9d5ff] transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[#c4b5fd]"
            >
              <Pause className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Level Intro Banner (Confirmed Phase 1) */}
      <div
        key={`intro-${introKey}`}
        className="animate-intro-banner pointer-events-none fixed left-1/2 top-20 z-30 w-[min(92vw,520px)] text-center"
      >
        <div className="dream-glass rounded-2xl px-5 py-3.5 shadow-2xl">
          <p className="text-xs font-medium tracking-wide text-[#f9a8d4]">
            Level {levelNumber} · {levelPillar}
          </p>
          <h2 className="font-display mt-0.5 text-xl font-bold tracking-wide text-[#f5f2ff] sm:text-2xl">
            {levelTitle}
          </h2>
          <p className="mt-1 text-xs text-[#e9d5ff]/90 sm:text-sm">{introObjective}</p>
        </div>
      </div>

      {/* Transient Event Toast */}
      {toastText && (
        <div
          key={`toast-${toastKey}`}
          className="animate-toast pointer-events-none fixed bottom-24 left-1/2 z-30 sm:bottom-10"
        >
          <div className="dream-glass-soft rounded-xl px-4 py-2 text-xs font-semibold text-[#fde68a] sm:text-sm whitespace-nowrap">
            {toastText}
          </div>
        </div>
      )}

      {/* Subtle bottom control hint (desktop when touch hidden) */}
      {!showTouchControls && (
        <div className="hidden items-center justify-between px-6 pb-3 text-xs text-[#e9d5ff]/60 md:flex">
          <span>Move: A/D or Arrows · Jump / Double-Jump: Space or W · Pause: Esc</span>
          <span>
            {portalUnlocked
              ? 'Portal open — enter to continue'
              : stationReady && stationLabel
              ? `Go to ${stationLabel}`
              : collectibleMultiplier > 1 && progressUnitLabel
              ? `${(totalRequired - collectedRequired) * collectibleMultiplier} ${progressUnitLabel} remaining`
              : `Find ${totalRequired - collectedRequired} more`}
          </span>
        </div>
      )}

      {/* Mobile / Touch On-Screen Controls (always visible on mobile viewports, toggleable on desktop) */}
      <div
        className={`pointer-events-none items-end justify-between px-5 pb-6 sm:px-8 sm:pb-8 ${
          showTouchControls ? 'flex' : 'flex md:hidden'
        }`}
      >
        <div className="pointer-events-auto flex items-center gap-3">
          <button
            type="button"
            aria-label="Move left"
            onPointerDown={(e) => {
              e.preventDefault();
              onTouchMove('left', true);
            }}
            onPointerUp={() => onTouchMove('left', false)}
            onPointerLeave={() => onTouchMove('left', false)}
            onPointerCancel={() => onTouchMove('left', false)}
            className="dream-glass flex h-16 w-16 touch-none items-center justify-center rounded-2xl text-[#f5f2ff] active:scale-95 active:bg-[#c4b5fd]/30"
          >
            <ArrowLeft className="h-7 w-7" />
          </button>
          <button
            type="button"
            aria-label="Move right"
            onPointerDown={(e) => {
              e.preventDefault();
              onTouchMove('right', true);
            }}
            onPointerUp={() => onTouchMove('right', false)}
            onPointerLeave={() => onTouchMove('right', false)}
            onPointerCancel={() => onTouchMove('right', false)}
            className="dream-glass flex h-16 w-16 touch-none items-center justify-center rounded-2xl text-[#f5f2ff] active:scale-95 active:bg-[#c4b5fd]/30"
          >
            <ArrowRight className="h-7 w-7" />
          </button>
        </div>

        <button
          type="button"
          aria-label="Jump"
          onPointerDown={(e) => {
            e.preventDefault();
            onTouchJumpStart();
          }}
          onPointerUp={onTouchJumpEnd}
          onPointerLeave={onTouchJumpEnd}
          onPointerCancel={onTouchJumpEnd}
          className="pointer-events-auto flex h-16 w-16 touch-none items-center justify-center rounded-2xl border border-[#fde68a]/45 bg-gradient-to-br from-[#c4b5fd]/80 to-[#f9a8d4]/80 text-[#1b1138] shadow-xl backdrop-blur-md active:scale-95 sm:h-18 sm:w-18"
        >
          <ArrowUp className="h-8 w-8 stroke-[2.5]" />
        </button>
      </div>
    </div>
  );
}
