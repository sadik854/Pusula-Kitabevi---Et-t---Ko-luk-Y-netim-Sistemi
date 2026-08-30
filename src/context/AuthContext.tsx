import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { Profile, Student } from '../types';
import { db } from '../lib/supabase';
import { supabaseService } from '../lib/supabaseService';
import { sanitizeInput, verifyPassword } from '../lib/security';

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 60 * 1000; // 60 seconds lockout
const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes inactivity logout

interface AuthContextType {
  currentUser: Profile | null;
  currentStudent: Student | null;
  role: 'admin' | 'coach' | 'student' | 'guest';
  isMustChangePassword: boolean;
  login: (email: string, pass: string) => Promise<{ success: boolean; message?: string }>;
  logout: () => void;
  switchDemoUser: (profileId: string) => void;
  completePasswordChange: (newPass: string) => void;
  currentView: string;
  setCurrentView: (view: string) => void;
  isLockedOut: boolean;
  lockoutSecondsRemaining: number;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Clear persistent localStorage session keys so reopening the browser/tab always requires login
  try {
    localStorage.removeItem('akademik_active_user_id');
    localStorage.removeItem('akademik_current_view');
  } catch {}

  const [currentUser, setCurrentUser] = useState<Profile | null>(() => {
    try {
      const savedId = sessionStorage.getItem('akademik_active_user_id');
      if (savedId) {
        const found = db.profiles.find(p => p.id === savedId);
        if (found) return found;
      }
    } catch {}
    return null;
  });

  const [currentView, setCurrentView] = useState<string>(() => {
    try {
      const savedId = sessionStorage.getItem('akademik_active_user_id');
      const savedView = sessionStorage.getItem('akademik_current_view');
      if (savedId && savedView && savedView !== 'login') {
        return savedView;
      }
    } catch {}
    return 'login';
  });

  // Rate Limiting & Brute Force State
  const [failedAttempts, setFailedAttempts] = useState<number>(0);
  const [lockoutUntil, setLockoutUntil] = useState<number>(0);
  const [lockoutSecondsRemaining, setLockoutSecondsRemaining] = useState<number>(0);

  // Inactivity tracking
  const lastActivityRef = useRef<number>(Date.now());

  // Lockout Countdown Timer
  useEffect(() => {
    if (lockoutUntil <= Date.now()) {
      setLockoutSecondsRemaining(0);
      return;
    }

    const interval = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((lockoutUntil - Date.now()) / 1000));
      setLockoutSecondsRemaining(remaining);
      if (remaining <= 0) {
        setLockoutUntil(0);
        setFailedAttempts(0);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [lockoutUntil]);

  // Inactivity Auto-Logout Timer (30 minutes)
  useEffect(() => {
    if (!currentUser) return;

    const handleUserActivity = () => {
      lastActivityRef.current = Date.now();
    };

    window.addEventListener('mousemove', handleUserActivity);
    window.addEventListener('keydown', handleUserActivity);
    window.addEventListener('click', handleUserActivity);
    window.addEventListener('scroll', handleUserActivity);

    const checkInterval = setInterval(() => {
      if (Date.now() - lastActivityRef.current > INACTIVITY_TIMEOUT_MS) {
        logout();
      }
    }, 60000); // Check every minute

    return () => {
      window.removeEventListener('mousemove', handleUserActivity);
      window.removeEventListener('keydown', handleUserActivity);
      window.removeEventListener('click', handleUserActivity);
      window.removeEventListener('scroll', handleUserActivity);
      clearInterval(checkInterval);
    };
  }, [currentUser]);

  // Track db changes
  useEffect(() => {
    const unsubscribe = db.subscribe(() => {
      if (currentUser) {
        const updated = db.profiles.find(p => p.id === currentUser.id);
        if (updated) setCurrentUser(updated);
      }
    });
    return () => unsubscribe();
  }, [currentUser]);

  useEffect(() => {
    try {
      if (currentUser) {
        sessionStorage.setItem('akademik_active_user_id', currentUser.id);
      } else {
        sessionStorage.removeItem('akademik_active_user_id');
      }
    } catch {}
  }, [currentUser]);

  useEffect(() => {
    try {
      sessionStorage.setItem('akademik_current_view', currentView);
    } catch {}
  }, [currentView]);

  const currentStudent = currentUser && currentUser.role === 'student'
    ? db.students.find(s => s.profile_id === currentUser.id || s.id === currentUser.id) || null
    : null;

  const isMustChangePassword = !!currentUser?.must_change_password;
  const isLockedOut = lockoutUntil > Date.now();

  const login = async (emailOrInput: string, pass: string): Promise<{ success: boolean; message?: string }> => {
    // 1. Check Brute Force Lockout
    if (lockoutUntil > Date.now()) {
      const secs = Math.ceil((lockoutUntil - Date.now()) / 1000);
      return { 
        success: false, 
        message: `Çok fazla hatalı giriş denemesi yapıldı. Lütfen ${secs} saniye bekleyiniz.` 
      };
    }

    const query = sanitizeInput(emailOrInput).toLowerCase();
    const cleanPass = (pass || '').trim();
    const cleanQuery = query.replace(/[\s\-\(\)\.]/g, '');

    if (!query || !cleanPass) {
      return { success: false, message: 'Lütfen kullanıcı adı / e-posta ve şifrenizi giriniz.' };
    }

    // 2. Search in local db.profiles
    let found = db.profiles.find(p => {
      const emailMatch = p.email && p.email.trim().toLowerCase() === query;
      const nameMatch = p.full_name && p.full_name.trim().toLowerCase() === query;
      const phoneClean = (p.phone || '').replace(/[\s\-\(\)\.]/g, '');
      const phoneMatch = cleanQuery.length >= 7 && (phoneClean.includes(cleanQuery) || cleanQuery.includes(phoneClean));
      return (emailMatch || nameMatch || phoneMatch);
    });

    // 3. If not found locally, fetch directly from Supabase
    if (!found) {
      try {
        const allProfiles = await supabaseService.profiles.getAll();
        if (allProfiles && allProfiles.length > 0) {
          allProfiles.forEach(p => {
            const idx = db.profiles.findIndex(item => item.id === p.id);
            if (idx >= 0) db.profiles[idx] = { ...db.profiles[idx], ...p };
            else db.profiles.push(p);
          });
          localStorage.setItem('akademik_db_profiles', JSON.stringify(db.profiles));

          found = db.profiles.find(p => {
            const emailMatch = p.email && p.email.trim().toLowerCase() === query;
            const nameMatch = p.full_name && p.full_name.trim().toLowerCase() === query;
            const phoneClean = (p.phone || '').replace(/[\s\-\(\)\.]/g, '');
            const phoneMatch = cleanQuery.length >= 7 && (phoneClean.includes(cleanQuery) || cleanQuery.includes(phoneClean));
            return (emailMatch || nameMatch || phoneMatch);
          });
        }
      } catch (err) {
        // Safe logging without leaking details
      }
    }

    if (found) {
      // 4. Cryptographic Password Verification
      const isMatch = await verifyPassword(cleanPass, found.password_text);
      if (!isMatch) {
        const newAttempts = failedAttempts + 1;
        setFailedAttempts(newAttempts);
        if (newAttempts >= MAX_FAILED_ATTEMPTS) {
          const lockTime = Date.now() + LOCKOUT_DURATION_MS;
          setLockoutUntil(lockTime);
          setLockoutSecondsRemaining(60);
          return { 
            success: false, 
            message: '5 kez hatalı şifre girildi. Güvenlik nedeniyle hesap 60 saniye süreyle kilitlendi.' 
          };
        }
        return { 
          success: false, 
          message: `Şifre hatalı. Kalan deneme hakkınız: ${MAX_FAILED_ATTEMPTS - newAttempts}` 
        };
      }

      // Successful login - reset brute-force counters
      setFailedAttempts(0);
      setLockoutUntil(0);
      lastActivityRef.current = Date.now();

      setCurrentUser(found);
      try {
        sessionStorage.setItem('akademik_active_user_id', found.id);
      } catch {}

      if (found.role === 'student') {
        setCurrentView('student-portal');
      } else {
        setCurrentView('dashboard');
      }
      return { success: true };
    }

    // User not found
    const newAttempts = failedAttempts + 1;
    setFailedAttempts(newAttempts);
    if (newAttempts >= MAX_FAILED_ATTEMPTS) {
      const lockTime = Date.now() + LOCKOUT_DURATION_MS;
      setLockoutUntil(lockTime);
      setLockoutSecondsRemaining(60);
      return { 
        success: false, 
        message: '5 kez hatalı giriş denemesi yapıldı. Sistem 60 saniye kilitlendi.' 
      };
    }

    return { 
      success: false, 
      message: `Kullanıcı bulunamadı veya şifre hatalı. Kalan deneme hakkı: ${MAX_FAILED_ATTEMPTS - newAttempts}` 
    };
  };

  const logout = useCallback(() => {
    setCurrentUser(null);
    try {
      sessionStorage.removeItem('akademik_active_user_id');
      sessionStorage.removeItem('akademik_current_view');
      localStorage.removeItem('akademik_active_user_id');
      localStorage.removeItem('akademik_current_view');
    } catch {}
    setCurrentView('login');
  }, []);

  const switchDemoUser = (profileId: string) => {
    const found = db.profiles.find(p => p.id === profileId);
    if (found) {
      setCurrentUser(found);
      if (found.role === 'student') {
        setCurrentView('student-portal');
      } else {
        setCurrentView('dashboard');
      }
    }
  };

  const completePasswordChange = (newPass: string) => {
    if (currentUser) {
      db.changePassword(currentUser.id, sanitizeInput(newPass));
      const updated = db.profiles.find(p => p.id === currentUser.id);
      if (updated) setCurrentUser(updated);
    }
  };

  const role = currentUser ? currentUser.role : 'guest';

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        currentStudent,
        role,
        isMustChangePassword,
        login,
        logout,
        switchDemoUser,
        completePasswordChange,
        currentView,
        setCurrentView,
        isLockedOut,
        lockoutSecondsRemaining,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

