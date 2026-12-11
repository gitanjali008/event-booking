import { createContext, ReactNode, useCallback, useContext, useMemo, useState } from 'react';
import { tokenStore } from '../api/client';
import { AuthResponse } from '../api/endpoints';
import { User } from '../api/types';

const USER_KEY = 'tickettrail.user';

interface AuthState {
  user: User | null;
  isAdmin: boolean;
  signIn: (auth: AuthResponse) => void;
  signOut: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

function loadUser(): User | null {
  const saved = localStorage.getItem(USER_KEY);
  return saved && tokenStore.get() ? (JSON.parse(saved) as User) : null;
}

/** Keeps the logged-in user (and their token) in memory and in localStorage, so a page refresh keeps you logged in. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(loadUser);

  const signIn = useCallback(({ token, user: signedIn }: AuthResponse) => {
    tokenStore.set(token);
    localStorage.setItem(USER_KEY, JSON.stringify(signedIn));
    setUser(signedIn);
  }, []);

  const signOut = useCallback(() => {
    tokenStore.clear();
    localStorage.removeItem(USER_KEY);
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, isAdmin: user?.role === 'ADMIN', signIn, signOut }), [user, signIn, signOut]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}
