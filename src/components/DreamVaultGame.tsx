import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, UserRound } from 'lucide-react';
import { GameHUD } from './GameHUD';
import { HowToPlayModal, SoundSettingsModal } from './InterfaceModals';
import { LevelChallengeModals } from './LevelChallengeModals';
import { MenuOverlays } from './MenuOverlays';
import { DreamVaultEngine } from '../game/engine';
import { LEVELS } from '../game/levels';
import { createDefaultSave } from '../game/storage';
import { GrantAllocation, RuntimeSnapshot, SoundSettings } from '../game/types';
import { SiteSession } from '../website/session';

interface DreamVaultGameProps {
  session: SiteSession | null;
  onBackToWebsite: () => void;
}

function createInitialSnapshot(): RuntimeSnapshot {
  const progress = createDefaultSave();
  const first = LEVELS[0];
  return {
    gameState: 'TITLE_MENU',
    activeChallenge: null,
    stationReady: false,
    stationCompleted: false,
    stationLabel: first.station?.label ?? null,
    levelIndex: 0,
    levelNumber: first.number,
    levelTitle: first.title,
    levelPillar: first.pillar,
    collectibleLabel: first.collectibleLabel,
    collectibleMultiplier: first.collectibleMultiplier ?? 1,
    progressUnitLabel: first.progressUnitLabel ?? null,
    introObjective: first.introObjective,
    introKey: 0,
    toastText: null,
    toastKey: 0,
    score: 0,
    levelScore: 0,
    totalScore: progress.totalScore,
    highScore: progress.totalHighScore,
    hearts: 3,
    maxHearts: 3,
    collectedRequired: 0,
    totalRequired: first.requiredCount,
    bonusCollected: 0,
    totalBonus: first.collectibles.filter((c) => c.bonus).length,
    portalUnlocked: false,
    elapsedSec: 0,
    audioMuted: progress.sound.muted,
    sound: progress.sound,
    showTouchControls: progress.showTouchControls,
    progress,
    completion: null,
  };
}

export function DreamVaultGame({ session, onBackToWebsite }: DreamVaultGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<DreamVaultEngine | null>(null);
  const [snapshot, setSnapshot] = useState<RuntimeSnapshot>(() => createInitialSnapshot());
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [showSoundSettings, setShowSoundSettings] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new DreamVaultEngine(canvas, (snap) => {
      setSnapshot(snap);
    });
    engineRef.current = engine;

    const onGlobalClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-website-shell]')) return;
      const btn = target?.closest('button');
      if (!btn || btn.disabled) return;
      // Skip touch control pads (they trigger jump/move audio directly)
      const label = btn.getAttribute('aria-label');
      if (label === 'Move left' || label === 'Move right' || label === 'Jump') return;
      engine.playButtonClick();
    };
    window.addEventListener('click', onGlobalClick, true);

    return () => {
      window.removeEventListener('click', onGlobalClick, true);
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleStartNew = useCallback(() => engineRef.current?.startNewGame(), []);
  const handleContinue = useCallback(() => engineRef.current?.continueGame(), []);
  const handleSelectLevel = useCallback(
    (index: number) => engineRef.current?.startLevel(index, false),
    []
  );
  const handleOpenLevelSelect = useCallback(
    () => engineRef.current?.openLevelSelect(),
    []
  );
  const handleGoTitle = useCallback(() => engineRef.current?.goToTitle(), []);
  const handlePause = useCallback(() => engineRef.current?.togglePause(), []);
  const handleRestart = useCallback(() => engineRef.current?.restartLevel(), []);
  const handleNextLevel = useCallback(() => engineRef.current?.nextLevel(), []);
  const handleToggleMute = useCallback(() => engineRef.current?.toggleMute(), []);
  const handleChangeSound = useCallback(
    (next: SoundSettings) => engineRef.current?.updateSoundSettings(next),
    []
  );
  const handleTestChime = useCallback(() => engineRef.current?.playTestChime(), []);
  const handleToggleTouch = useCallback(
    () => engineRef.current?.toggleTouchControls(),
    []
  );
  const handleResetProgress = useCallback(
    () => engineRef.current?.clearSavedProgress(),
    []
  );
  const handleTouchMove = useCallback(
    (dir: 'left' | 'right', active: boolean) =>
      engineRef.current?.setTouchMove(dir, active),
    []
  );
  const handleTouchJumpStart = useCallback(
    () => engineRef.current?.triggerTouchJump(),
    []
  );
  const handleTouchJumpEnd = useCallback(
    () => engineRef.current?.releaseTouchJump(),
    []
  );
  const handleCloseChallenge = useCallback(
    () => engineRef.current?.closeChallengeModal(),
    []
  );
  const handleCompleteScanner = useCallback(
    () => engineRef.current?.completeScannerChallenge(),
    []
  );
  const handleCompleteRevenue = useCallback(
    (count: number) => engineRef.current?.completeRevenueChallenge(count),
    []
  );
  const handleCompleteGrant = useCallback(
    (allocation: GrantAllocation) =>
      engineRef.current?.completeGrantChallenge(allocation),
    []
  );

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[#18122b] select-none">
      {/* External Website Return Bar — kept strictly outside the game canvas */}
      <div
        data-website-shell="true"
        className="relative z-50 flex h-12 shrink-0 items-center justify-between gap-4 border-b border-[#B99AFF]/20 bg-[#1B1238]/95 px-3 sm:px-5"
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            e.currentTarget.blur();
            onBackToWebsite();
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#B99AFF]/30 bg-white/6 px-3 py-1.5 text-xs font-semibold text-[#f5f2ff] transition-colors hover:border-[#F2B8E5]/55 hover:bg-[#7251B5]/40 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-[#9EDFFF]" />
          BACK TO WEBSITE
        </button>

        <div className="flex min-w-0 items-center gap-2.5 text-xs text-[#e9d5ff]/85">
          <span className="hidden truncate font-display font-semibold tracking-wide text-[#f5f2ff] sm:inline">
            DreamVault: Lost in Dreams
          </span>
          <span className="hidden text-[#B99AFF]/40 sm:inline" aria-hidden="true">
            ·
          </span>
          <span className="inline-flex items-center gap-1 truncate tabular-nums">
            <UserRound className="h-3.5 w-3.5 shrink-0 text-[#F2B8E5]" />
            <span className="truncate max-w-[130px] sm:max-w-[180px]">
              {session ? session.name : 'Guest Explorer'}
            </span>
          </span>
        </div>
      </div>

      {/* Contained Game Viewport: CSS transform scopes fixed HUD & MenuOverlays inside this box below the external bar */}
      <div className="relative flex-1 min-h-0 overflow-hidden bg-[#18122b] [transform:translateZ(0)]">
        <canvas
          ref={canvasRef}
          className="block h-full w-full"
          aria-label="DreamVault: Lost in Dreams game canvas"
        />

        {snapshot.gameState === 'PLAYING' && !snapshot.activeChallenge && (
          <GameHUD
            snapshot={snapshot}
            onPause={handlePause}
            onRestart={handleRestart}
            onToggleMute={handleToggleMute}
            onToggleTouch={handleToggleTouch}
            onTouchMove={handleTouchMove}
            onTouchJumpStart={handleTouchJumpStart}
            onTouchJumpEnd={handleTouchJumpEnd}
          />
        )}

        {snapshot.activeChallenge && (
          <LevelChallengeModals
            activeChallenge={snapshot.activeChallenge}
            onClose={handleCloseChallenge}
            onCompleteScanner={handleCompleteScanner}
            onCompleteRevenue={handleCompleteRevenue}
            onCompleteGrant={handleCompleteGrant}
          />
        )}

        {snapshot.gameState !== 'PLAYING' && (
          <MenuOverlays
            snapshot={snapshot}
            onStartNew={handleStartNew}
            onContinue={handleContinue}
            onSelectLevel={handleSelectLevel}
            onOpenLevelSelect={handleOpenLevelSelect}
            onOpenHowToPlay={() => setShowHowToPlay(true)}
            onOpenSoundSettings={() => setShowSoundSettings(true)}
            onGoTitle={handleGoTitle}
            onResume={handlePause}
            onRestart={handleRestart}
            onNextLevel={handleNextLevel}
            onToggleMute={handleToggleMute}
            onResetProgress={handleResetProgress}
          />
        )}

        {showHowToPlay && (
          <HowToPlayModal onClose={() => setShowHowToPlay(false)} />
        )}

        {showSoundSettings && (
          <SoundSettingsModal
            sound={snapshot.sound}
            onChangeSound={handleChangeSound}
            onTestChime={handleTestChime}
            onClose={() => setShowSoundSettings(false)}
          />
        )}
      </div>
    </div>
  );
}
