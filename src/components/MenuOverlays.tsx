import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Check,
  Lock,
  Play,
  RotateCcw,
  Sparkles,
  Star,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ACHIEVEMENTS } from '../game/achievements';
import { LEVELS } from '../game/levels';
import { isLevelUnlocked } from '../game/storage';
import { RuntimeSnapshot } from '../game/types';

interface MenuOverlaysProps {
  snapshot: RuntimeSnapshot;
  onStartNew: () => void;
  onContinue: () => void;
  onSelectLevel: (index: number) => void;
  onOpenLevelSelect: () => void;
  onOpenHowToPlay: () => void;
  onOpenSoundSettings: () => void;
  onGoTitle: () => void;
  onResume: () => void;
  onRestart: () => void;
  onNextLevel: () => void;
  onToggleMute: () => void;
  onResetProgress: () => void;
}

export function MenuOverlays({
  snapshot,
  onStartNew,
  onContinue,
  onSelectLevel,
  onOpenLevelSelect,
  onOpenHowToPlay,
  onOpenSoundSettings,
  onGoTitle,
  onResume,
  onRestart,
  onNextLevel,
  onToggleMute,
  onResetProgress,
}: MenuOverlaysProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [levelTab, setLevelTab] = useState<'levels' | 'achievements'>('levels');

  const { gameState, progress, highScore, totalScore, completion, audioMuted } = snapshot;
  const completedCount = progress.completedLevels.length;
  const unlockedCount = progress.unlockedLevels.length;
  const hasSavedProgress =
    completedCount > 0 || progress.lastPlayedIndex > 0 || progress.totalHighScore > 0;
  const totalStarsEarned = Object.values(progress.levels).reduce(
    (sum, l) => sum + (l?.bestStars ?? 0),
    0
  );
  const continueLevelNum = Math.min(progress.lastPlayedIndex + 1, LEVELS.length);

  // ---------- MAIN MENU ----------
  if (gameState === 'TITLE_MENU') {
    return (
      <div className="fixed inset-0 z-30 flex flex-col justify-between p-5 sm:p-10">
        {/* Top quiet stats & quick mute */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs font-medium tracking-wide text-[#e9d5ff]/85 tabular-nums sm:text-sm">
            <span>Total {totalScore.toLocaleString()}</span>
            <span className="text-[#c4b5fd]/45" aria-hidden="true">
              ·
            </span>
            <span className="text-[#fde68a]">Best {highScore.toLocaleString()}</span>
            <span className="hidden text-[#c4b5fd]/45 sm:inline" aria-hidden="true">
              ·
            </span>
            <span className="hidden sm:inline">{completedCount}/7 Cleared</span>
            <span className="hidden text-[#c4b5fd]/45 md:inline" aria-hidden="true">
              ·
            </span>
            <span className="hidden md:inline">
              {progress.achievements.length}/{ACHIEVEMENTS.length} Achievements
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={audioMuted ? 'Turn sound on' : 'Turn sound off'}
            className="dream-glass flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold text-[#ede9fe] transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-[#c4b5fd] whitespace-nowrap cursor-pointer"
          >
            {audioMuted ? (
              <>
                <VolumeX className="h-4 w-4 text-[#fda4af]" />
                <span>Sound Off</span>
              </>
            ) : (
              <>
                <Volume2 className="h-4 w-4 text-[#fde68a]" />
                <span>Sound On</span>
              </>
            )}
          </button>
        </div>

        {/* Center-right focal title & full 5-action Main Menu */}
        <main className="mx-auto flex w-full max-w-xl flex-col items-center text-center sm:mr-0 sm:ml-auto sm:items-end sm:text-right">
          <p className="text-xs font-semibold tracking-[0.2em] text-[#f9a8d4] uppercase">
            Lumi&rsquo;s Journey
          </p>
          <h1 className="font-display text-balance mt-2 text-4xl font-bold tracking-wide text-[#f5f2ff] drop-shadow-[0_6px_26px_rgba(24,18,43,0.85)] sm:text-6xl">
            DreamVault
          </h1>
          <p className="font-display mt-1 text-lg font-semibold tracking-wider text-[#fde68a] drop-shadow-[0_4px_14px_rgba(24,18,43,0.8)] sm:text-2xl">
            Lost in Dreams
          </p>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-[#ede9fe]/90 drop-shadow sm:text-base">
            Guide Lumi through seven connected dream realms to recover lost dreams and restore the DreamVault.
          </p>

          {/* Primary Menu Actions: New Game, Continue, Level Selection, How to Play, Sound Settings */}
          <div className="dream-glass mt-7 w-full max-w-xs rounded-2xl p-3.5 shadow-2xl">
            <div className="flex flex-col gap-2">
              {hasSavedProgress && (
                <button
                  type="button"
                  onClick={onContinue}
                  className="dream-btn-primary flex w-full items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold whitespace-nowrap cursor-pointer"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Continue (Level {continueLevelNum})
                </button>
              )}

              <button
                type="button"
                onClick={onStartNew}
                className={`${
                  hasSavedProgress ? 'dream-btn-secondary' : 'dream-btn-primary'
                } flex w-full items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold whitespace-nowrap cursor-pointer`}
              >
                <Play className="h-4 w-4 fill-current" />
                New Game
              </button>

              {!hasSavedProgress && (
                <button
                  type="button"
                  disabled
                  title="Complete or start a level to enable Continue"
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-5 py-2 text-xs font-semibold text-[#e9d5ff]/45 cursor-not-allowed whitespace-nowrap"
                >
                  Continue (No Save Yet)
                </button>
              )}

              <button
                type="button"
                onClick={onOpenLevelSelect}
                className="dream-btn-secondary flex w-full items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold whitespace-nowrap cursor-pointer"
              >
                Level Selection
              </button>

              <div className="grid grid-cols-2 gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={onOpenHowToPlay}
                  className="dream-btn-secondary flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold whitespace-nowrap cursor-pointer"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  How to Play
                </button>
                <button
                  type="button"
                  onClick={onOpenSoundSettings}
                  className="dream-btn-secondary flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold whitespace-nowrap cursor-pointer"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Sound Settings
                </button>
              </div>
            </div>
          </div>
        </main>

        <footer className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-[#e9d5ff]/70 sm:justify-between">
          <span>Desktop: A/D or Arrow keys · Space to jump &amp; double-jump</span>
          <span>Progress auto-saves in this browser</span>
        </footer>
      </div>
    );
  }

  // ---------- LEVEL SELECTION & ACHIEVEMENTS ----------
  if (gameState === 'LEVEL_SELECT') {
    return (
      <div className="dream-overlay-scrim fixed inset-0 z-30 flex flex-col overflow-y-auto p-5 sm:p-8">
        <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <button
                type="button"
                onClick={() => {
                  setConfirmReset(false);
                  onGoTitle();
                }}
                className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#e9d5ff]/85 transition-colors hover:text-[#fde68a] cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Main Menu
              </button>
              <h2 className="font-display text-2xl font-bold text-[#f5f2ff] sm:text-3xl">
                DreamVault Realms
              </h2>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-[#e9d5ff]/80 tabular-nums sm:text-sm">
                <span>{unlockedCount}/7 Unlocked</span>
                <span className="text-[#c4b5fd]/40">·</span>
                <span>{completedCount}/7 Completed</span>
                <span className="text-[#c4b5fd]/40">·</span>
                <span>{totalStarsEarned}/21 Stars</span>
                <span className="text-[#c4b5fd]/40">·</span>
                <span className="text-[#fde68a]">Best {highScore.toLocaleString()}</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Interactive Tab Switcher: Levels / Achievements */}
              <div className="dream-glass flex items-center gap-1 rounded-xl p-1">
                <button
                  type="button"
                  onClick={() => setLevelTab('levels')}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    levelTab === 'levels'
                      ? 'bg-[#c4b5fd]/25 text-[#f5f2ff]'
                      : 'text-[#e9d5ff]/70 hover:text-[#f5f2ff]'
                  }`}
                >
                  Levels (7)
                </button>
                <button
                  type="button"
                  onClick={() => setLevelTab('achievements')}
                  className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    levelTab === 'achievements'
                      ? 'bg-[#fde68a]/25 text-[#fde68a]'
                      : 'text-[#e9d5ff]/70 hover:text-[#f5f2ff]'
                  }`}
                >
                  <Award className="h-3.5 w-3.5" />
                  Achievements ({progress.achievements.length}/{ACHIEVEMENTS.length})
                </button>
              </div>

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="dream-btn-secondary rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap cursor-pointer"
                >
                  Reset Progress
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onResetProgress();
                      setConfirmReset(false);
                    }}
                    className="rounded-xl border border-[#fda4af]/50 bg-[#be123c]/75 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#be123c] whitespace-nowrap cursor-pointer"
                  >
                    Confirm Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="dream-btn-secondary rounded-xl px-3 py-2 text-xs font-semibold whitespace-nowrap cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>

          {levelTab === 'levels' ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {LEVELS.map((lvl) => {
                const unlocked = isLevelUnlocked(progress, lvl.index);
                const completed = progress.completedLevels.includes(lvl.index) || Boolean(progress.levels[lvl.index]?.completed);
                const stat = progress.levels[lvl.index];
                const stars = stat?.bestStars ?? 0;

                return (
                  <button
                    key={lvl.number}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => onSelectLevel(lvl.index)}
                    className={`flex flex-col justify-between rounded-2xl p-4 text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-[#c4b5fd] ${
                      unlocked
                        ? 'dream-glass hover:-translate-y-0.5 hover:border-[#fde68a]/50 cursor-pointer'
                        : 'dream-glass-soft opacity-55 cursor-not-allowed'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-[#f9a8d4]">
                          Level {lvl.number} · {lvl.pillar}
                        </span>
                        {completed ? (
                          <span className="inline-flex items-center gap-0.5 font-semibold text-[#86efac]">
                            <Check className="h-3.5 w-3.5" />
                            Done
                          </span>
                        ) : !unlocked ? (
                          <Lock className="h-3.5 w-3.5 text-[#c4b5fd]/75" />
                        ) : null}
                      </div>
                      <h3 className="font-display mt-1.5 text-base font-bold text-[#f5f2ff]">
                        {lvl.title}
                      </h3>
                      <p className="mt-1 text-xs text-[#e9d5ff]/75">
                        {unlocked
                          ? lvl.collectibleMultiplier && lvl.progressUnitLabel
                            ? `Collect ${lvl.requiredCount * lvl.collectibleMultiplier} ${lvl.progressUnitLabel}`
                            : `Collect ${lvl.requiredCount} ${lvl.collectibleLabel}`
                          : `Complete Level ${lvl.number - 1} to unlock`}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-2.5 text-xs">
                      <div className="flex items-center gap-0.5" aria-label={`${stars} of 3 stars`}>
                        {[0, 1, 2].map((s) => (
                          <Star
                            key={s}
                            className={`h-3.5 w-3.5 ${
                              s < stars
                                ? 'fill-[#fde68a] text-[#fde68a]'
                                : 'text-[#c4b5fd]/30'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="font-semibold tabular-nums text-[#fde68a]/90">
                        {completed
                          ? `Replay · ${(stat?.bestScore ?? 0).toLocaleString()}`
                          : unlocked
                          ? 'Play'
                          : 'Locked'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {ACHIEVEMENTS.map((ach) => {
                const earned = progress.achievements.includes(ach.id);
                return (
                  <div
                    key={ach.id}
                    className={`rounded-2xl p-4 ${
                      earned ? 'dream-glass border-[#fde68a]/40' : 'dream-glass-soft opacity-60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <Award
                        className={`h-4 w-4 ${
                          earned ? 'text-[#fde68a]' : 'text-[#c4b5fd]/45'
                        }`}
                      />
                      <span
                        className={`font-semibold ${
                          earned ? 'text-[#86efac]' : 'text-[#c4b5fd]/60'
                        }`}
                      >
                        {earned ? 'Unlocked' : 'Locked'}
                      </span>
                    </div>
                    <h3 className="font-display mt-2 text-sm font-bold text-[#f5f2ff]">
                      {ach.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#e9d5ff]/80">
                      {ach.description}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ---------- PAUSE MENU ----------
  if (gameState === 'PAUSED') {
    return (
      <div className="dream-overlay-scrim fixed inset-0 z-30 flex items-center justify-center p-5">
        <div className="dream-glass w-full max-w-sm rounded-2xl p-6 text-center shadow-2xl">
          <p className="text-xs font-medium text-[#f9a8d4]">
            Level {snapshot.levelNumber} · {snapshot.levelPillar}
          </p>
          <h2 className="font-display mt-1 text-2xl font-bold text-[#f5f2ff]">Paused</h2>
          <p className="mt-1.5 text-xs text-[#e9d5ff]/80 tabular-nums">
            Score {snapshot.score.toLocaleString()} · High {highScore.toLocaleString()}
          </p>

          <div className="mt-5 flex flex-col gap-2">
            <button
              type="button"
              onClick={onResume}
              className="dream-btn-primary w-full rounded-xl py-3 text-sm font-bold cursor-pointer"
            >
              Resume
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="dream-btn-secondary w-full rounded-xl py-2.5 text-sm font-semibold cursor-pointer"
            >
              Restart Level
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onToggleMute}
                className="dream-btn-secondary flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold cursor-pointer"
              >
                {audioMuted ? (
                  <>
                    <VolumeX className="h-3.5 w-3.5 text-[#fda4af]" />
                    Sound Off
                  </>
                ) : (
                  <>
                    <Volume2 className="h-3.5 w-3.5 text-[#fde68a]" />
                    Sound On
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={onOpenSoundSettings}
                className="dream-btn-secondary rounded-xl py-2 text-xs font-semibold cursor-pointer"
              >
                Sound Settings
              </button>
            </div>
            <button
              type="button"
              onClick={onOpenHowToPlay}
              className="dream-btn-secondary w-full rounded-xl py-2 text-xs font-semibold cursor-pointer"
            >
              How to Play
            </button>
            <button
              type="button"
              onClick={onOpenLevelSelect}
              className="dream-btn-secondary w-full rounded-xl py-2.5 text-sm font-semibold cursor-pointer"
            >
              Level Selection
            </button>
            <button
              type="button"
              onClick={onGoTitle}
              className="mt-1 py-1.5 text-xs font-semibold text-[#e9d5ff]/75 transition-colors hover:text-[#fde68a] cursor-pointer"
            >
              Main Menu
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ---------- LEVEL COMPLETION SCREEN ----------
  if (gameState === 'LEVEL_COMPLETE' && completion) {
    return (
      <div className="dream-overlay-scrim fixed inset-0 z-30 flex items-center justify-center overflow-y-auto p-5">
        <div className="dream-glass my-auto w-full max-w-lg rounded-2xl p-6 text-center shadow-2xl sm:p-7">
          <div className="mb-2 flex items-center justify-center gap-1.5">
            {[0, 1, 2].map((s) => (
              <Star
                key={s}
                className={`h-6 w-6 ${
                  s < completion.stars
                    ? 'fill-[#fde68a] text-[#fde68a]'
                    : 'text-[#c4b5fd]/30'
                }`}
              />
            ))}
          </div>

          <p className="text-xs font-semibold tracking-wide text-[#f9a8d4]">
            Level {completion.levelNumber} Complete · {completion.pillar}
          </p>
          <h2 className="font-display text-balance mt-1 text-2xl font-bold text-[#f5f2ff] sm:text-3xl">
            {completion.title}
          </h2>

          {/* Startup Thesis */}
          <div className="mt-4 rounded-xl border border-[#fde68a]/25 bg-white/5 px-5 py-3.5">
            <p className="text-xs font-semibold tracking-wide text-[#fde68a]">
              Startup Thesis · {completion.pillar}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-[#f5f2ff]/95">
              &ldquo;{completion.startupMessage}&rdquo;
            </p>
            {completion.extraNote && (
              <p className="mt-1.5 text-xs font-medium text-[#7dd3fc]">
                {completion.extraNote}
              </p>
            )}
          </div>

          {/* Newly Unlocked Achievements */}
          {completion.newlyUnlockedAchievements.length > 0 && (
            <div className="mt-3 rounded-xl border border-[#86efac]/30 bg-[#064e3b]/25 px-4 py-2.5 text-left">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-[#86efac]">
                <Award className="h-3.5 w-3.5" />
                Achievement{completion.newlyUnlockedAchievements.length > 1 ? 's' : ''} Unlocked
              </p>
              <p className="mt-0.5 text-xs text-[#ecfdf5]/90">
                {completion.newlyUnlockedAchievements.map((a) => a.title).join(' · ')}
              </p>
            </div>
          )}

          {/* Score Breakdown */}
          <div className="mt-4 space-y-1.5 text-xs tabular-nums text-[#e9d5ff]/90 sm:text-sm">
            <div className="flex justify-between">
              <span>{completion.collectibleLabel} &amp; Streak</span>
              <span className="font-semibold text-[#f5f2ff]">
                +{completion.playScore.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Portal Clear Bonus</span>
              <span className="font-semibold text-[#f5f2ff]">+{completion.portalBonus}</span>
            </div>
            <div className="flex justify-between">
              <span>Hearts Remaining ({completion.heartsRemaining}/3)</span>
              <span className="font-semibold text-[#f5f2ff]">+{completion.heartBonus}</span>
            </div>
            <div className="flex justify-between">
              <span>Swift Dreamer Bonus ({completion.elapsedSec}s)</span>
              <span className="font-semibold text-[#f5f2ff]">+{completion.speedBonus}</span>
            </div>
            <div className="mt-2 flex items-baseline justify-between border-t border-white/15 pt-2 text-sm sm:text-base">
              <span className="font-semibold text-[#fde68a]">Level Total</span>
              <span className="font-bold text-[#fde68a]">
                {completion.levelTotalScore.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between text-xs text-[#c4b5fd]/85">
              <span>Saved Total: {totalScore.toLocaleString()}</span>
              <span>Highest: {highScore.toLocaleString()}</span>
            </div>
          </div>

          {(completion.isNewHighScore || completion.isNewBestLevel) && (
            <p className="mt-2 text-xs font-semibold text-[#fde68a]">
              {completion.isNewHighScore ? 'New High Score Saved!' : 'New Best Score for this Level!'}
            </p>
          )}

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={onNextLevel}
              className="dream-btn-primary flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold whitespace-nowrap cursor-pointer"
            >
              {completion.hasNextLevel ? 'Next Level' : 'Restore DreamVault'}
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="dream-btn-secondary flex items-center gap-1.5 rounded-xl px-4 py-3 text-sm font-semibold whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              Replay
            </button>
            <button
              type="button"
              onClick={onOpenLevelSelect}
              className="dream-btn-secondary rounded-xl px-4 py-3 text-sm font-semibold whitespace-nowrap cursor-pointer"
            >
              Levels
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ---------- GAME OVER ----------
  if (gameState === 'GAME_OVER') {
    return (
      <div className="dream-overlay-scrim fixed inset-0 z-30 flex items-center justify-center p-5">
        <div className="dream-glass w-full max-w-sm rounded-2xl p-6 text-center shadow-2xl">
          <p className="text-xs font-medium text-[#fda4af]">
            Level {snapshot.levelNumber} · {snapshot.levelTitle}
          </p>
          <h2 className="font-display mt-1 text-2xl font-bold text-[#f5f2ff]">
            Game Over
          </h2>
          <p className="mt-2 text-sm text-[#e9d5ff]/85">
            Lumi&rsquo;s hearts ran out, but all earlier progress, scores, and achievements remain saved.
          </p>
          <p className="mt-3 text-xs tabular-nums text-[#fde68a]/90">
            Score {snapshot.score.toLocaleString()} · High Score {highScore.toLocaleString()}
          </p>

          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onRestart}
              className="dream-btn-primary w-full rounded-xl py-3 text-sm font-bold cursor-pointer"
            >
              Try Again
            </button>
            <button
              type="button"
              onClick={onOpenLevelSelect}
              className="dream-btn-secondary w-full rounded-xl py-2.5 text-sm font-semibold cursor-pointer"
            >
              Level Selection
            </button>
            <button
              type="button"
              onClick={onGoTitle}
              className="py-1.5 text-xs font-semibold text-[#e9d5ff]/75 hover:text-[#fde68a] cursor-pointer"
            >
              Main Menu
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ---------- GRAND VICTORY FINALE ----------
  if (gameState === 'VICTORY') {
    return (
      <div className="dream-overlay-scrim fixed inset-0 z-30 flex items-center justify-center overflow-y-auto p-5">
        <div className="dream-glass my-auto w-full max-w-2xl rounded-2xl p-6 text-center shadow-2xl sm:p-8">
          <div className="mb-2 flex items-center justify-center gap-2 text-[#fde68a]">
            <Trophy className="h-7 w-7" />
            <Sparkles className="h-5 w-5" />
          </div>
          <p className="text-xs font-semibold tracking-[0.18em] text-[#f9a8d4] uppercase">
            All 7 Realms Restored
          </p>
          <h2 className="font-display text-balance mt-1 text-3xl font-bold text-[#f5f2ff] sm:text-4xl">
            The DreamVault Is Alive
          </h2>
          <p className="mt-2 text-sm tabular-nums text-[#fde68a]">
            High Score {highScore.toLocaleString()} · {totalStarsEarned}/21 Stars ·{' '}
            {progress.achievements.length}/{ACHIEVEMENTS.length} Achievements
          </p>

          <div className="mt-6 max-h-60 space-y-2.5 overflow-y-auto rounded-xl border border-white/10 bg-black/20 p-4 text-left">
            {LEVELS.map((lvl) => (
              <div
                key={lvl.number}
                className="border-b border-white/10 pb-2.5 last:border-b-0 last:pb-0"
              >
                <p className="text-xs font-semibold text-[#f9a8d4]">
                  {lvl.number}. {lvl.title} · {lvl.pillar}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-[#ede9fe]/90">
                  {lvl.startupMessage}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onStartNew}
              className="dream-btn-primary flex items-center gap-2 rounded-xl px-7 py-3 text-sm font-bold cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              New Game
            </button>
            <button
              type="button"
              onClick={onOpenLevelSelect}
              className="dream-btn-secondary rounded-xl px-6 py-3 text-sm font-semibold cursor-pointer"
            >
              Level Selection
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
