export interface SiteSession {
  mode: 'guest' | 'local';
  name: string;
  email: string | null;
  createdAt: number;
}

interface StoredLocalAccount {
  name: string;
  email: string;
  passwordHash: string;
  createdAt: number;
}

const SESSION_KEY = 'dreamvault_site_session_v1';
const ACCOUNTS_KEY = 'dreamvault_site_accounts_v1';

async function hashSecret(value: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(`dreamvault:${value}`);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Simple non-cryptographic fallback strictly for local browser prototype mode
  let acc = 2166136261;
  for (let i = 0; i < value.length; i++) {
    acc ^= value.charCodeAt(i);
    acc = Math.imul(acc, 16777619);
  }
  return `fb_${(acc >>> 0).toString(16)}`;
}

function readAccounts(): StoredLocalAccount[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAccounts(accounts: StoredLocalAccount[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    // Ignore storage errors gracefully
  }
}

export function loadSiteSession(): SiteSession | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SiteSession>;
    if (
      (parsed.mode !== 'guest' && parsed.mode !== 'local') ||
      typeof parsed.name !== 'string' ||
      !parsed.name.trim()
    ) {
      return null;
    }
    return {
      mode: parsed.mode,
      name: parsed.name.trim(),
      email: typeof parsed.email === 'string' ? parsed.email : null,
      createdAt: typeof parsed.createdAt === 'number' ? parsed.createdAt : Date.now(),
    };
  } catch {
    return null;
  }
}

function persistSession(session: SiteSession): SiteSession {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } catch {
      // Ignore storage errors gracefully
    }
  }
  return session;
}

export function clearSiteSession(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore storage errors gracefully
  }
}

export function createGuestSession(): SiteSession {
  return persistSession({
    mode: 'guest',
    name: 'Guest Explorer',
    email: null,
    createdAt: Date.now(),
  });
}

export async function signUpLocalAccount(
  name: string,
  email: string,
  password: string
): Promise<{ ok: true; session: SiteSession } | { ok: false; error: string }> {
  const cleanName = name.trim();
  const cleanEmail = email.trim().toLowerCase();

  if (cleanName.length < 2) {
    return { ok: false, error: 'Please enter a name with at least 2 characters.' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (password.length < 6) {
    return { ok: false, error: 'Password must be at least 6 characters.' };
  }

  const accounts = readAccounts();
  if (accounts.some((acc) => acc.email === cleanEmail)) {
    return {
      ok: false,
      error: 'A local profile with this email already exists in this browser. Try logging in instead.',
    };
  }

  const passwordHash = await hashSecret(password);
  const account: StoredLocalAccount = {
    name: cleanName,
    email: cleanEmail,
    passwordHash,
    createdAt: Date.now(),
  };
  writeAccounts([...accounts, account]);

  const session = persistSession({
    mode: 'local',
    name: cleanName,
    email: cleanEmail,
    createdAt: account.createdAt,
  });
  return { ok: true, session };
}

export async function loginLocalAccount(
  email: string,
  password: string
): Promise<{ ok: true; session: SiteSession } | { ok: false; error: string }> {
  const cleanEmail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (!password) {
    return { ok: false, error: 'Please enter your password.' };
  }

  const accounts = readAccounts();
  const match = accounts.find((acc) => acc.email === cleanEmail);
  if (!match) {
    return {
      ok: false,
      error: 'No local profile found for that email in this browser. Sign up or continue as Guest.',
    };
  }

  const passwordHash = await hashSecret(password);
  if (passwordHash !== match.passwordHash) {
    return { ok: false, error: 'Incorrect password for this local profile.' };
  }

  const session = persistSession({
    mode: 'local',
    name: match.name,
    email: match.email,
    createdAt: match.createdAt,
  });
  return { ok: true, session };
}
