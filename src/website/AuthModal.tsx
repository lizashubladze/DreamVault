import { FormEvent, useState } from 'react';
import { ArrowRight, Info, UserRound, X } from 'lucide-react';
import {
  createGuestSession,
  loginLocalAccount,
  signUpLocalAccount,
  SiteSession,
} from './session';

export type AuthModalMode = 'login' | 'signup';

interface AuthModalProps {
  initialMode: AuthModalMode;
  currentSession: SiteSession | null;
  onAuthenticated: (session: SiteSession, launchGame?: boolean) => void;
  onLogout: () => void;
  onClose: () => void;
}

export function AuthModal({
  initialMode,
  currentSession,
  onAuthenticated,
  onLogout,
  onClose,
}: AuthModalProps) {
  const [mode, setMode] = useState<AuthModalMode>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const result =
        mode === 'signup'
          ? await signUpLocalAccount(name, email, password)
          : await loginLocalAccount(email, password);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onAuthenticated(result.session, false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGuest = (launchGame: boolean) => {
    const guest = createGuestSession();
    onAuthenticated(guest, launchGame);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#120b26]/80 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dv-auth-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="dv-site-card relative my-auto w-full max-w-md rounded-2xl p-6 shadow-2xl sm:p-7">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close account dialog"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-lg text-[#e9d5ff]/75 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <p className="text-xs font-medium tracking-wide text-[#F2B8E5]">
          DreamVault Access
        </p>
        <h2
          id="dv-auth-title"
          className="font-display mt-1 text-2xl font-bold text-[#f5f2ff]"
        >
          {currentSession
            ? 'Your Session'
            : mode === 'login'
            ? 'Welcome Back'
            : 'Create a Local Profile'}
        </h2>

        {/* Active session panel */}
        {currentSession ? (
          <div className="mt-5 space-y-4">
            <div className="flex items-center gap-3 rounded-xl border border-[#B99AFF]/25 bg-[#1B1238]/70 p-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#7251B5]/45 text-[#9EDFFF]">
                <UserRound className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#f5f2ff]">
                  {currentSession.name}
                </p>
                <p className="truncate text-xs text-[#e9d5ff]/70">
                  {currentSession.mode === 'guest'
                    ? 'Guest mode · No registration required'
                    : currentSession.email}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-[#9EDFFF]/20 bg-[#9EDFFF]/8 p-3 text-xs leading-relaxed text-[#e9d5ff]/85">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#9EDFFF]" />
              <span>
                This prototype stores sessions and game progress locally in your browser. Cloud accounts and cross-device sync are planned for the MVP.
              </span>
            </div>

            <div className="flex flex-col gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => onAuthenticated(currentSession, true)}
                className="dv-site-cta flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold whitespace-nowrap cursor-pointer"
              >
                Start Game
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="dv-site-btn-ghost w-full rounded-xl px-5 py-2.5 text-sm font-semibold cursor-pointer"
              >
                Sign Out of This Browser
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Mode toggle tabs */}
            <div
              className="mt-5 grid grid-cols-2 gap-1 rounded-xl border border-[#B99AFF]/20 bg-[#1B1238]/70 p-1"
              role="tablist"
              aria-label="Account mode"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`rounded-lg py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  mode === 'login'
                    ? 'bg-[#7251B5]/70 text-white'
                    : 'text-[#e9d5ff]/70 hover:text-white'
                }`}
              >
                Login
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signup'}
                onClick={() => {
                  setMode('signup');
                  setError(null);
                }}
                className={`rounded-lg py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  mode === 'signup'
                    ? 'bg-[#7251B5]/70 text-white'
                    : 'text-[#e9d5ff]/70 hover:text-white'
                }`}
              >
                Sign Up
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-3.5" noValidate>
              {mode === 'signup' && (
                <div>
                  <label
                    htmlFor="dv-name"
                    className="mb-1.5 block text-xs font-medium text-[#e9d5ff]/85"
                  >
                    Display Name
                  </label>
                  <input
                    id="dv-name"
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Lumi Explorer"
                    className="dv-site-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="dv-email"
                  className="mb-1.5 block text-xs font-medium text-[#e9d5ff]/85"
                >
                  Email
                </label>
                <input
                  id="dv-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="dv-site-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="dv-password"
                  className="mb-1.5 block text-xs font-medium text-[#e9d5ff]/85"
                >
                  Password
                </label>
                <input
                  id="dv-password"
                  type="password"
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'signup' ? 'At least 6 characters' : 'Enter password'}
                  className="dv-site-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-lg border border-[#fda4af]/35 bg-[#be123c]/25 px-3 py-2 text-xs text-[#fecdd3]"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="dv-site-cta mt-1 w-full rounded-xl px-5 py-3 text-sm font-bold disabled:opacity-60 cursor-pointer"
              >
                {submitting
                  ? 'Saving…'
                  : mode === 'login'
                  ? 'Login to Prototype'
                  : 'Create Local Profile'}
              </button>
            </form>

            <div className="my-4 flex items-center gap-3 text-xs text-[#e9d5ff]/45">
              <span className="h-px flex-1 bg-[#B99AFF]/20" />
              <span>or</span>
              <span className="h-px flex-1 bg-[#B99AFF]/20" />
            </div>

            <button
              type="button"
              onClick={() => handleGuest(false)}
              className="dv-site-btn-ghost flex w-full items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold cursor-pointer"
            >
              <UserRound className="h-4 w-4 text-[#9EDFFF]" />
              Continue as Guest
            </button>

            <button
              type="button"
              onClick={() => handleGuest(true)}
              className="mt-2 w-full rounded-lg py-2 text-xs font-medium text-[#B99AFF] transition-colors hover:text-[#F2B8E5] cursor-pointer"
            >
              Continue as Guest &amp; Launch Game →
            </button>

            {/* Honest disclosure required by user */}
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#9EDFFF]/20 bg-[#9EDFFF]/8 p-3 text-xs leading-relaxed text-[#e9d5ff]/80">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#9EDFFF]" />
              <span>
                Demo local authentication only: profiles are stored inside this browser and are not connected to a live cloud auth server. Full authentication is planned for the MVP.
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
