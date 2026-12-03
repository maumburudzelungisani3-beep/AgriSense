import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/client';
import { clearOfflineCache } from '../utils/indexedDB';

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: 'farm_owner' | 'farm_manager' | 'field_worker' | 'extension_officer' | 'compliance_auditor';
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (token: string, user: User) => void;
  logout: () => void;
  canViewFinances: boolean;
  canManageOperations: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('agrisense_token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      const storedToken = localStorage.getItem('agrisense_token');
      if (storedToken) {
        try {
          const res = await api.get('/auth/me');
          if (res.data?.success) {
            setUser(res.data.user);
          }
        } catch (err: any) {
          console.warn('Session check error:', err);
          if (err.response?.status === 401) {
            // Token is explicitly invalid/expired on the server
            localStorage.removeItem('agrisense_token');
            localStorage.removeItem('agrisense_cached_user');
            setToken(null);
            setUser(null);
          } else {
            // Offline or network connectivity error: fallback to local cache
            const savedUser = localStorage.getItem('agrisense_cached_user');
            if (savedUser) {
              setUser(JSON.parse(savedUser));
            }
          }
        }
      }
      setLoading(false);
    };

    fetchUser();
  }, []);

  const login = (newToken: string, newUser: User) => {
    localStorage.setItem('agrisense_token', newToken);
    localStorage.setItem('agrisense_cached_user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
  };

  const logout = () => {
    localStorage.removeItem('agrisense_token');
    localStorage.removeItem('agrisense_cached_user');
    localStorage.removeItem('agrisense_selected_farm_id');
    clearOfflineCache();
    setToken(null);
    setUser(null);
  };

  const canViewFinances = Boolean(user && ['farm_owner', 'farm_manager', 'compliance_auditor'].includes(user.role));
  const canManageOperations = Boolean(user && ['farm_owner', 'farm_manager'].includes(user.role));

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, canViewFinances, canManageOperations }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
