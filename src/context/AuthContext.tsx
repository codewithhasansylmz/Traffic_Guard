import React, { createContext, useContext, useState, useEffect } from 'react';
import * as SecureStore from 'expo-secure-store';

interface User { username: string; }

interface AuthContextValue {
  isAuthenticated: boolean;
  user: User | null;
  login: (username: string, password: string) => Promise<boolean>;
  register: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
  forgotPassword: (identifier: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};

// Demo credentials — replace with real auth in production
const DEMO_USER = { username: 'demo', password: 'demo123' };
const STORE_USERS_KEY = 'TG_USERS_V1';
const STORE_CURRENT_KEY = 'TG_CURRENT_USER_V1';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    // load persisted current user
    (async () => {
      try {
        const raw = await SecureStore.getItemAsync(STORE_CURRENT_KEY);
        if (raw) {
          const u = JSON.parse(raw) as User;
          setUser(u);
        }
      } catch {
        // ignore
      }
    })();
  }, []);

  const login = async (username: string, password: string) => {
    // check persisted users first
    try {
      const raw = await SecureStore.getItemAsync(STORE_USERS_KEY);
      if (raw) {
        const users = JSON.parse(raw) as { username: string; password: string }[];
        const found = users.find(u => u.username === username && u.password === password);
        if (found) {
          const u = { username };
          setUser(u);
          await SecureStore.setItemAsync(STORE_CURRENT_KEY, JSON.stringify(u));
          return true;
        }
      }
    } catch {
      // ignore and fallback to demo
    }

    // fallback to demo user
    if (username === DEMO_USER.username && password === DEMO_USER.password) {
      const u = { username };
      setUser(u);
      try { await SecureStore.setItemAsync(STORE_CURRENT_KEY, JSON.stringify(u)); } catch {}
      return true;
    }

    return false;
  };

  const register = async (username: string, password: string) => {
    if (!username || !password) return false;
    try {
      const raw = await SecureStore.getItemAsync(STORE_USERS_KEY);
      const users = raw ? (JSON.parse(raw) as { username: string; password: string }[]) : [];
      if (users.find(u => u.username === username)) return false; // already exists
      const next = [...users, { username, password }];
      await SecureStore.setItemAsync(STORE_USERS_KEY, JSON.stringify(next));
      // auto-login after registration
      const u = { username };
      setUser(u);
      await SecureStore.setItemAsync(STORE_CURRENT_KEY, JSON.stringify(u));
      return true;
    } catch {
      return false;
    }
  };

  const logout = async () => {
    setUser(null);
    try { await SecureStore.deleteItemAsync(STORE_CURRENT_KEY); } catch {}
  };

  const forgotPassword = async (identifier: string) => {
    // Demo: pretend we sent a reset link. Replace with real implementation.
    return new Promise<void>((res) => setTimeout(res, 700));
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated: !!user, user, login, register, logout, forgotPassword }}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
