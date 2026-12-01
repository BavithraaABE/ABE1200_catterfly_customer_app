// LOCATION: src/contexts/AuthContext.tsx   (REPLACE the existing file)
//
// Session-based auth:
//  * OTP is only needed on first login / a new device (no saved session) or after the session expires.
//  * After a successful login a session is saved on the device and restored on every app launch.
//  * Sensitive actions (change mobile number, payment details, password...) can call
//    `needsReauth()` / `sendReauthOtp()` / `verifyReauthOtp()` — see components/ReauthSheet.tsx.
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

type LoginMethod = 'otp' | 'google';

interface Session {
  token: string; // opaque session token — in production this is issued by your backend
  deviceId: string; // identifies this device (new device => no session => OTP)
  name: string;
  phone: string;
  email: string | null;
  isEmailVerified: boolean;
  method: LoginMethod;
  createdAt: number; // absolute lifetime anchor
  lastActiveAt: number; // sliding (idle) lifetime anchor
  lastVerifiedAt: number; // last time the user proved identity (OTP / Google) — used for re-auth
}

interface AuthState {
  isAuthenticated: boolean;
  /** false until the saved session has been read from the device — wait for this before routing */
  isReady: boolean;
  /** true when a saved session was found expired (idle/absolute) — user must log in again */
  sessionExpired: boolean;
  name: string | null;
  phone: string | null;
  email: string | null;
  isEmailVerified: boolean;
  loginMethod: LoginMethod | null;

  // Phone OTP flow
  sendOtp: (phone: string, name: string) => Promise<void>;
  resendOtp: () => Promise<void>;
  verifyOtp: (code: string) => Promise<boolean>;

  // Email verification flow
  sendEmailVerification: (email: string) => Promise<void>;
  resendEmailVerification: () => Promise<void>;
  verifyEmail: (code: string) => Promise<boolean>;

  // Google
  loginWithGoogle: (name: string) => Promise<void>;

  // Re-authentication for sensitive actions (no logout, no new session)
  /** true if the user has not verified themselves within `maxAgeMs` (default 5 min) */
  needsReauth: (maxAgeMs?: number) => boolean;
  sendReauthOtp: () => Promise<void>;
  verifyReauthOtp: (code: string) => Promise<boolean>;
  reauthWithGoogle: () => Promise<void>;

  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

// how long a mock code stays valid (ms)
const OTP_TTL = 5 * 60 * 1000;

// ---- session policy (tune freely) ----
const SESSION_IDLE_TTL = 30 * 24 * 60 * 60 * 1000; // logged out after 30 days of not opening the app
const SESSION_MAX_TTL = 90 * 24 * 60 * 60 * 1000; // hard cap: OTP again after 90 days
const REAUTH_WINDOW = 5 * 60 * 1000; // sensitive actions need a verification newer than this

const SESSION_KEY = 'catterfly:session';
const DEVICE_KEY = 'catterfly:deviceId';

// NOTE: AsyncStorage is not encrypted. For production, swap these three helpers for
// `expo-secure-store` (Keychain / Keystore) — nothing else in this file needs to change.
const store = {
  get: (k: string) => AsyncStorage.getItem(k).catch(() => null),
  set: (k: string, v: string) => AsyncStorage.setItem(k, v).catch(() => {}),
  del: (k: string) => AsyncStorage.removeItem(k).catch(() => {}),
};

function generateCode() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}
function randomId(len = 32) {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let out = '';
  for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}
function isSessionValid(s: Session, now = Date.now()) {
  return now - s.lastActiveAt < SESSION_IDLE_TTL && now - s.createdAt < SESSION_MAX_TTL;
}

async function getDeviceId(): Promise<string> {
  const existing = await store.get(DEVICE_KEY);
  if (existing) return existing;
  const id = randomId();
  await store.set(DEVICE_KEY, id);
  return id;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);

  // email being verified (profile flow) — not part of login
  const [isEmailVerifiedLocal, setIsEmailVerifiedLocal] = useState(false);

  // pending (not-yet-verified) state — kept separate from committed state
  const [pendingPhone, setPendingPhone] = useState<string | null>(null);
  const [pendingName, setPendingName] = useState<string | null>(null);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);

  const [otpCode, setOtpCode] = useState<string | null>(null);
  const [otpExpiresAt, setOtpExpiresAt] = useState<number | null>(null);

  const [emailCode, setEmailCode] = useState<string | null>(null);
  const [emailCodeExpiresAt, setEmailCodeExpiresAt] = useState<number | null>(null);

  const sessionRef = useRef<Session | null>(null);
  sessionRef.current = session;

  const persist = useCallback(async (s: Session | null) => {
    setSession(s);
    sessionRef.current = s;
    if (s) await store.set(SESSION_KEY, JSON.stringify(s));
    else await store.del(SESSION_KEY);
  }, []);

  const expireSession = useCallback(async () => {
    await persist(null);
    setIsEmailVerifiedLocal(false);
    setSessionExpired(true);
  }, [persist]);

  // ---- restore the saved session once on launch ----
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const raw = await store.get(SESSION_KEY);
        if (raw) {
          const saved = JSON.parse(raw) as Session;
          if (isSessionValid(saved)) {
            // sliding expiry: opening the app keeps the customer logged in
            const refreshed = { ...saved, lastActiveAt: Date.now() };
            if (!cancelled) {
              setSession(refreshed);
              sessionRef.current = refreshed;
              setIsEmailVerifiedLocal(saved.isEmailVerified);
            }
            await store.set(SESSION_KEY, JSON.stringify(refreshed));
          } else {
            await store.del(SESSION_KEY);
            if (!cancelled) setSessionExpired(true);
          }
        }
      } catch {
        // corrupted session => treat as logged out
        await store.del(SESSION_KEY);
      } finally {
        if (!cancelled) setIsReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // ---- re-check expiry + refresh idle timer whenever the app returns to the foreground ----
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      const s = sessionRef.current;
      if (state !== 'active' || !s) return;
      if (!isSessionValid(s)) {
        void expireSession();
      } else {
        void persist({ ...s, lastActiveAt: Date.now() });
      }
    });
    return () => sub.remove();
  }, [expireSession, persist]);

  // --- replace this with a real SMS provider call ---
  const simulateSendSms = async (targetPhone: string, code: string) => {
    await new Promise((res) => setTimeout(res, 700));
    console.log(`[mock SMS] OTP for ${targetPhone}: ${code}`);
  };

  // --- replace this with a real email provider call ---
  const simulateSendEmail = async (targetEmail: string, code: string) => {
    await new Promise((res) => setTimeout(res, 700));
    console.log(`[mock EMAIL] Verification code for ${targetEmail}: ${code}`);
  };

  const sendOtp = async (phoneNumber: string, userName: string) => {
    const code = generateCode();
    setOtpCode(code);
    setOtpExpiresAt(Date.now() + OTP_TTL);
    setPendingPhone(phoneNumber);
    setPendingName(userName);
    await simulateSendSms(phoneNumber, code);
  };

  const resendOtp = async () => {
    if (!pendingPhone) throw new Error('No pending phone number to resend OTP to');
    const code = generateCode();
    setOtpCode(code);
    setOtpExpiresAt(Date.now() + OTP_TTL);
    await simulateSendSms(pendingPhone, code);
  };

  const verifyOtp = async (enteredCode: string): Promise<boolean> => {
    if (!otpCode || !otpExpiresAt || !pendingPhone) return false;
    if (Date.now() > otpExpiresAt) return false; // expired
    if (enteredCode.trim() !== otpCode) return false;

    // First login / new device: OTP verified => create a persistent session so OTP isn't asked again.
    const now = Date.now();
    await persist({
      token: randomId(48),
      deviceId: await getDeviceId(),
      name: pendingName ?? '',
      phone: pendingPhone,
      email: null,
      isEmailVerified: false,
      method: 'otp',
      createdAt: now,
      lastActiveAt: now,
      lastVerifiedAt: now,
    });
    setSessionExpired(false);
    setIsEmailVerifiedLocal(false);

    // clear used code
    setOtpCode(null);
    setOtpExpiresAt(null);
    setPendingPhone(null);
    setPendingName(null);
    return true;
  };

  const sendEmailVerification = async (targetEmail: string) => {
    const code = generateCode();
    setEmailCode(code);
    setEmailCodeExpiresAt(Date.now() + OTP_TTL);
    setPendingEmail(targetEmail);
    setIsEmailVerifiedLocal(false);
    await simulateSendEmail(targetEmail, code);
  };

  const resendEmailVerification = async () => {
    if (!pendingEmail) throw new Error('No pending email to resend verification to');
    const code = generateCode();
    setEmailCode(code);
    setEmailCodeExpiresAt(Date.now() + OTP_TTL);
    await simulateSendEmail(pendingEmail, code);
  };

  const verifyEmail = async (enteredCode: string): Promise<boolean> => {
    if (!emailCode || !emailCodeExpiresAt) return false;
    if (Date.now() > emailCodeExpiresAt) return false;
    if (enteredCode.trim() !== emailCode) return false;

    const s = sessionRef.current;
    if (s) await persist({ ...s, email: pendingEmail, isEmailVerified: true });
    setIsEmailVerifiedLocal(true);

    setEmailCode(null);
    setEmailCodeExpiresAt(null);
    setPendingEmail(null);
    return true;
  };

  const loginWithGoogle = async (userName: string) => {
    await new Promise((res) => setTimeout(res, 500));
    const now = Date.now();
    await persist({
      token: randomId(48),
      deviceId: await getDeviceId(),
      name: userName,
      phone: 'Google Account',
      email: null,
      isEmailVerified: false,
      method: 'google',
      createdAt: now,
      lastActiveAt: now,
      lastVerifiedAt: now,
    });
    setSessionExpired(false);
  };

  // ---------------- re-authentication (sensitive actions) ----------------
  const needsReauth = (maxAgeMs: number = REAUTH_WINDOW) => {
    const s = sessionRef.current;
    if (!s) return true;
    return Date.now() - s.lastVerifiedAt > maxAgeMs;
  };

  const markVerified = async () => {
    const s = sessionRef.current;
    if (s) await persist({ ...s, lastVerifiedAt: Date.now(), lastActiveAt: Date.now() });
  };

  const sendReauthOtp = async () => {
    const s = sessionRef.current;
    if (!s) throw new Error('Not logged in');
    const code = generateCode();
    setOtpCode(code);
    setOtpExpiresAt(Date.now() + OTP_TTL);
    setPendingPhone(s.phone);
    setPendingName(s.name);
    await simulateSendSms(s.phone, code);
  };

  const verifyReauthOtp = async (enteredCode: string): Promise<boolean> => {
    if (!sessionRef.current || !otpCode || !otpExpiresAt) return false;
    if (Date.now() > otpExpiresAt) return false;
    if (enteredCode.trim() !== otpCode) return false;
    await markVerified();
    setOtpCode(null);
    setOtpExpiresAt(null);
    setPendingPhone(null);
    setPendingName(null);
    return true;
  };

  const reauthWithGoogle = async () => {
    await new Promise((res) => setTimeout(res, 500)); // replace with a real Google re-auth
    await markVerified();
  };

  const logout = async (): Promise<void> => {
    // Explicit logout ends the session. Await deletion so navigation only happens
    // after the persisted session has been removed from this device.
    await persist(null);
    setIsEmailVerifiedLocal(false);
    setSessionExpired(false);

    // Clear any in-progress authentication/verification state as well.
    setOtpCode(null);
    setOtpExpiresAt(null);
    setEmailCode(null);
    setEmailCodeExpiresAt(null);
    setPendingPhone(null);
    setPendingName(null);
    setPendingEmail(null);
  };

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated: !!session,
        isReady,
        sessionExpired,
        name: session?.name ?? null,
        phone: session?.phone ?? null,
        email: session?.email ?? null,
        isEmailVerified: session ? isEmailVerifiedLocal : false,
        loginMethod: session?.method ?? null,
        sendOtp,
        resendOtp,
        verifyOtp,
        sendEmailVerification,
        resendEmailVerification,
        verifyEmail,
        loginWithGoogle,
        needsReauth,
        sendReauthOtp,
        verifyReauthOtp,
        reauthWithGoogle,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}