import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { clearToken, getToken, setToken } from './api';
import { sendOtp as apiSendOtp, verifyOtp as apiVerifyOtp } from './endpoints';
import type { AccountRole } from './types';

interface JwtPayload {
  sub: string;
  role: AccountRole;
  iat: number;
  exp: number;
}

/**
 * Reads the JWT payload for UI purposes only.
 *
 * There is deliberately NO signature verification here — that's the backend's
 * job and it already does it on every request via JwtAuthGuard. This only
 * decides which screen to render; it is not a security boundary.
 */
function decodeToken(token: string): JwtPayload | null {
  try {
    const [, payload] = token.split('.');
    if (!payload) return null;
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    const parsed = JSON.parse(json) as JwtPayload;
    if (!parsed.sub || !parsed.role) return null;
    if (parsed.exp && parsed.exp * 1000 < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

interface AuthState {
  accountId: string | null;
  role: AccountRole | null;
  isAuthenticated: boolean;
  /** True only for care_seeker — this app refuses other roles (see below). */
  isCareSeeker: boolean;
  sendOtp: (phone: string) => Promise<void>;
  verifyOtp: (phone: string, code: string) => Promise<AccountRole>;
  logout: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [payload, setPayload] = useState<JwtPayload | null>(() => {
    const t = getToken();
    if (!t) return null;
    const decoded = decodeToken(t);
    if (!decoded) clearToken(); // expired or malformed — don't keep it around
    return decoded;
  });

  // Keep tabs in sync: logging out in one tab shouldn't leave another tab
  // showing a signed-in shell that 401s on its next request.
  useEffect(() => {
    const onStorage = () => {
      const t = getToken();
      setPayload(t ? decodeToken(t) : null);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const sendOtp = useCallback(async (phone: string) => {
    await apiSendOtp(phone);
  }, []);

  const verifyOtp = useCallback(async (phone: string, code: string) => {
    const { access_token } = await apiVerifyOtp(phone, code);
    const decoded = decodeToken(access_token);
    if (!decoded) throw new Error('Received an invalid token from the server');
    setToken(access_token);
    setPayload(decoded);
    return decoded.role;
  }, []);

  const logout = useCallback(() => {
    clearToken();
    setPayload(null);
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      accountId: payload?.sub ?? null,
      role: payload?.role ?? null,
      isAuthenticated: !!payload,
      isCareSeeker: payload?.role === 'care_seeker',
      sendOtp,
      verifyOtp,
      logout,
    }),
    [payload, sendOtp, verifyOtp, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
