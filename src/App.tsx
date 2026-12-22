import { useCallback, useEffect, useState } from 'react';
import { DreamVaultGame } from './components/DreamVaultGame';
import { HowToPlayModal } from './components/InterfaceModals';
import { DreamVaultPresentation } from './presentation/DreamVaultPresentation';
import { AuthModal, AuthModalMode } from './website/AuthModal';
import { DreamVaultWebsite } from './website/DreamVaultWebsite';
import {
  clearSiteSession,
  loadSiteSession,
  SiteSession,
} from './website/session';

type AppView = 'presentation' | 'website' | 'game';

function resolveInitialView(): AppView {
  if (typeof window === 'undefined') return 'presentation';
  if (window.location.pathname === '/game') return 'game';
  if (window.location.pathname === '/website') return 'website';
  return 'presentation';
}

export default function App() {
  const [view, setView] = useState<AppView>(() => resolveInitialView());
  const [session, setSession] = useState<SiteSession | null>(() => loadSiteSession());
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode | null>(null);
  const [showWebsiteHowToPlay, setShowWebsiteHowToPlay] = useState(false);

  const navigate = useCallback((next: AppView) => {
    setView(next);
    if (typeof window !== 'undefined') {
      const targetPath =
        next === 'game' ? '/game' : next === 'website' ? '/website' : '/';
      if (window.location.pathname !== targetPath) {
        window.history.pushState({ view: next }, '', targetPath);
      }
      if (next !== 'game') {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setView(resolveInitialView());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleOpenWebsite = useCallback(() => {
    setAuthModalMode(null);
    setShowWebsiteHowToPlay(false);
    navigate('website');
  }, [navigate]);

  const handleStartGame = useCallback(() => {
    setAuthModalMode(null);
    setShowWebsiteHowToPlay(false);
    navigate('game');
  }, [navigate]);

  const handleBackToWebsite = useCallback(() => {
    navigate('website');
  }, [navigate]);

  const handleAuthenticated = useCallback(
    (nextSession: SiteSession, launchGame?: boolean) => {
      setSession(nextSession);
      setAuthModalMode(null);
      if (launchGame) {
        navigate('game');
      }
    },
    [navigate]
  );

  const handleLogout = useCallback(() => {
    clearSiteSession();
    setSession(null);
    setAuthModalMode(null);
  }, []);

  // 1. Default route (/): Interactive 4-slide startup presentation
  if (view === 'presentation') {
    return <DreamVaultPresentation onOpenInternalWebsite={handleOpenWebsite} />;
  }

  // 2. Existing 7-level game (/game): Mounted only when launched from the website or visited directly
  if (view === 'game') {
    return (
      <DreamVaultGame
        session={session}
        onBackToWebsite={handleBackToWebsite}
      />
    );
  }

  // 3. Existing startup website (/website): Opened via "Go To Website"
  return (
    <>
      <DreamVaultWebsite
        session={session}
        onStartGame={handleStartGame}
        onOpenHowToPlay={() => setShowWebsiteHowToPlay(true)}
        onOpenAuth={(mode) => setAuthModalMode(mode)}
      />

      {authModalMode !== null && (
        <AuthModal
          initialMode={authModalMode}
          currentSession={session}
          onAuthenticated={handleAuthenticated}
          onLogout={handleLogout}
          onClose={() => setAuthModalMode(null)}
        />
      )}

      {showWebsiteHowToPlay && (
        <HowToPlayModal onClose={() => setShowWebsiteHowToPlay(false)} />
      )}
    </>
  );
}
