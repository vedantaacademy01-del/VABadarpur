import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase.ts';
import type { AuthUser, BootstrapData } from '../types.ts';

interface AppContextValue {
  data: BootstrapData | null;
  loading: boolean;
  error: string | null;
  refreshData: () => Promise<void>;
  firebaseUser: User | null;
  appUser: AuthUser | null;
  authReady: boolean;
  adminToken: string | null;
  setAdminToken: (token: string | null) => void;
  signInWithGoogle: () => Promise<AuthUser | null>;
  logout: () => Promise<void>;
  getAuthHeaders: () => Promise<Record<string, string>>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<BootstrapData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [appUser, setAppUser] = useState<AuthUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  // Held strictly in React memory for security (never localStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);

  const refreshData = useCallback(async () => {
    try {
      const res = await fetch('/api/bootstrap');
      if (!res.ok) throw new Error('Unable to load institute information');
      const json: BootstrapData = await res.json();
      setData(json);
      setError(null);
      if (json.settings?.seoTitle) {
        document.title = json.settings.seoTitle;
      }
    } catch (err: any) {
      setError(err.message || 'Connection error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const syncUserFromToken = useCallback(async (token: string) => {
    try {
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const json = await res.json();
        setAppUser(json.user);
        return json.user as AuthUser;
      }
    } catch {
      // ignore
    }
    return null;
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        const token = await user.getIdToken();
        await syncUserFromToken(token);
      } else if (!adminToken) {
        setAppUser(null);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, [adminToken, syncUserFromToken]);

  const signInWithGoogle = useCallback(async () => {
    const cred = await signInWithPopup(auth, googleAuthProvider);
    const token = await cred.user.getIdToken();
    return await syncUserFromToken(token);
  }, [syncUserFromToken]);

  const logout = useCallback(async () => {
    setAdminToken(null);
    setAppUser(null);
    if (firebaseUser) {
      await signOut(auth);
    }
  }, [firebaseUser]);

  const getAuthHeaders = useCallback(async (): Promise<Record<string, string>> => {
    if (adminToken) {
      return { Authorization: `Bearer ${adminToken}` };
    }
    if (firebaseUser) {
      const token = await firebaseUser.getIdToken();
      return { Authorization: `Bearer ${token}` };
    }
    return {};
  }, [adminToken, firebaseUser]);

  return (
    <AppContext.Provider
      value={{
        data,
        loading,
        error,
        refreshData,
        firebaseUser,
        appUser,
        authReady,
        adminToken,
        setAdminToken,
        signInWithGoogle,
        logout,
        getAuthHeaders,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
