import React, { createContext, useContext, useState, useEffect } from 'react';
import { Profile, Student } from '../types';
import { db } from '../lib/supabase';
import { supabaseService } from '../lib/supabaseService';

interface AuthContextType {
  currentUser: Profile | null;
  currentStudent: Student | null;
  role: 'admin' | 'coach' | 'student' | 'guest';
  isMustChangePassword: boolean;
  login: (email: string, pass: string) => Promise<boolean>;
  logout: () => void;
  switchDemoUser: (profileId: string) => void;
  completePasswordChange: (newPass: string) => void;
  currentView: string;
  setCurrentView: (view: string) => void;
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

  const login = async (emailOrInput: string, pass: string): Promise<boolean> => {
    const query = (emailOrInput || '').trim().toLowerCase();
    const cleanPass = (pass || '').trim();
    const cleanQuery = query.replace(/[\s\-\(\)\.]/g, '');

    if (!query) return false;

    // 1. Search in local db.profiles
    let found = db.profiles.find(p => {
      const emailMatch = p.email && p.email.trim().toLowerCase() === query;
      const nameMatch = p.full_name && p.full_name.trim().toLowerCase() === query;
      const phoneClean = (p.phone || '').replace(/[\s\-\(\)\.]/g, '');
      const phoneMatch = cleanQuery.length >= 7 && (phoneClean.includes(cleanQuery) || cleanQuery.includes(phoneClean));
      return (emailMatch || nameMatch || phoneMatch);
    });

    // 2. If not found locally, fetch directly from Supabase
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
        console.warn('Supabase login sync error:', err);
      }
    }

    if (found) {
      // If password_text is set, verify password
      const expectedPass = (found.password_text || '').trim();
      if (expectedPass && cleanPass && expectedPass !== cleanPass) {
        return false;
      }

      setCurrentUser(found);
      try {
        sessionStorage.setItem('akademik_active_user_id', found.id);
      } catch {}

      if (found.role === 'student') {
        setCurrentView('student-portal');
      } else {
        setCurrentView('dashboard');
      }
      return true;
    }
    return false;
  };

  const logout = () => {
    setCurrentUser(null);
    try {
      sessionStorage.removeItem('akademik_active_user_id');
      sessionStorage.removeItem('akademik_current_view');
      localStorage.removeItem('akademik_active_user_id');
      localStorage.removeItem('akademik_current_view');
    } catch {}
    setCurrentView('login');
  };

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
      db.changePassword(currentUser.id, newPass);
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
