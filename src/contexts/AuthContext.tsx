import React, { createContext, useContext, useEffect, useState } from 'react';
import { FirebaseAuthService, AuthUser } from '../services/authService';

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  sendOTP: (phoneNumber: string) => Promise<void>;
  verifyOTP: (otp: string) => Promise<void>;
  signOut: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: React.ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check localStorage once on mount for persisted session
    const currentUser = FirebaseAuthService.getCurrentUser();
    setUser(currentUser);
    setLoading(false);

    // Listen for storage changes (e.g. logout in another tab)
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'mock_firebase_user') {
        const updated = FirebaseAuthService.getCurrentUser();
        setUser(updated);
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const sendOTP = async (phoneNumber: string) => {
    try {
      await FirebaseAuthService.sendOTP(phoneNumber);
    } catch (error) {
      throw error;
    }
  };

  const verifyOTP = async (otp: string) => {
    try {
      const authUser = await FirebaseAuthService.verifyOTP(otp);
      setUser(authUser);
    } catch (error) {
      throw error;
    }
  };

  const signOut = async () => {
    try {
      await FirebaseAuthService.signOutUser();
      setUser(null);
    } catch (error) {
      throw error;
    }
  };

  const getIdToken = async () => {
    return await FirebaseAuthService.getIdToken();
  };

  const value: AuthContextType = {
    user,
    loading,
    sendOTP,
    verifyOTP,
    signOut,
    getIdToken,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};