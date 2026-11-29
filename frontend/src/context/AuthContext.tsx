import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole } from '../types';
import { api } from '../services/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (data: { email: string; password: string; full_name: string; role: string; company_name?: string }) => Promise<User>;
  logout: () => void;
  switchDemoRole: (role: UserRole) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('offershield_token'));
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    async function loadSession() {
      if (token) {
        try {
          const u = await api.getMe();
          setUser(u);
        } catch (e) {
          console.warn('[Auth] Session invalid or expired');
          localStorage.removeItem('offershield_token');
          setToken(null);
          setUser(null);
        }
      }
      setIsLoading(false);
    }
    loadSession();
  }, [token]);

  const login = async (email: string, password: string): Promise<User> => {
    const res = await api.login(email, password);
    localStorage.setItem('offershield_token', res.access_token);
    setToken(res.access_token);
    setUser(res.user);
    return res.user;
  };

  const register = async (data: { email: string; password: string; full_name: string; role: string; company_name?: string }): Promise<User> => {
    const res = await api.register(data);
    localStorage.setItem('offershield_token', res.access_token);
    setToken(res.access_token);
    setUser(res.user);
    return res.user;
  };

  const logout = () => {
    localStorage.removeItem('offershield_token');
    setToken(null);
    setUser(null);
  };

  const switchDemoRole = async (role: UserRole) => {
    setIsLoading(true);
    try {
      if (role === 'candidate') {
        await login('candidate@offershield.io', 'Password123!');
      } else if (role === 'hr') {
        await login('hr@techcorp.com', 'Password123!');
      } else if (role === 'admin') {
        await login('admin@offershield.io', 'Password123!');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, register, logout, switchDemoRole }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
