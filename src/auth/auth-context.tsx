import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { getStoredToken, logout as logoutService, type AuthUser } from '@/services/auth';

type AuthContextValue = {
  isLoading: boolean;
  token: string | null;
  user: AuthUser | null;
  setSession: (token: string, user: AuthUser) => void;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    getStoredToken()
      .then(setToken)
      .finally(() => setIsLoading(false));
  }, []);

  async function logout() {
    await logoutService();
    setToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        isLoading,
        token,
        user,
        setSession: (nextToken, nextUser) => {
          setToken(nextToken);
          setUser(nextUser);
        },
        logout,
      }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
