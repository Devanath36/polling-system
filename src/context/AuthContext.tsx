import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { authApi, setApiToken, setUnauthorizedHandler } from '../services/api';
import type { User } from '../types/polling';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  sessionExpired: boolean;
  clearSessionNotice: () => void;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [sessionExpired, setSessionExpired] = useState(false);
  const authVersionRef = useRef(0);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      authVersionRef.current += 1;
      setUser(null);
      setSessionExpired(true);
    });
    return () => {
      setUnauthorizedHandler(null);
    };
  }, []);

  useEffect(() => {
    let active = true;
    const versionAtStart = authVersionRef.current;

    authApi
      .me()
      .then((data) => {
        if (!active || authVersionRef.current !== versionAtStart) return;
        if (data.token) {
          setApiToken(data.token);
        }
        setUser(data.user);
        setSessionExpired(false);
      })
      .catch(() => {
        if (!active || authVersionRef.current !== versionAtStart) return;
        setApiToken(null);
        setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const clearSessionNotice = useCallback(() => {
    setSessionExpired(false);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const data = await authApi.login(email, password);
    authVersionRef.current += 1;
    setApiToken(data.token);
    setUser(data.user);
    setSessionExpired(false);
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    const data = await authApi.register(name, email, password);
    authVersionRef.current += 1;
    setApiToken(data.token);
    setUser(data.user);
    setSessionExpired(false);
  }, []);

  const logout = useCallback(async () => {
    authVersionRef.current += 1;
    try {
      await authApi.logout();
    } finally {
      setApiToken(null);
      setUser(null);
      setSessionExpired(false);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, loading, sessionExpired, clearSessionNotice, login, register, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
