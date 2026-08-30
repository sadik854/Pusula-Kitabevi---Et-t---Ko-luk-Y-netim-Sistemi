import React, { createContext, useContext, useState, useEffect } from 'react';
import { Profile, Student } from '../types';
import { db } from '../lib/supabase';

interface AuthContextType {
  currentUser: Profile | null;
  currentStudent: Student | null;
  role: 'admin' | 'coach' | 'student' | 'guest';
  isMustChangePassword: boolean;
  login: (email: string, pass: string) => boolean;
  logout: () => void;
  switchDemoUser: (profileId: string) => void;
  completePasswordChange: (newPass: string) => void;
  currentView: string;
  setCurrentView: (view: string) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<Profile | null>(() => {
    const savedId = localStorage.getItem('akademik_active_user_id');
    if (savedId) {
      const found = db.profiles.find(p => p.id === savedId);
      if (found) return found;
    }
    return null;
  });

  const [currentView, setCurrentView] = useState<string>(() => {
    const savedId = localStorage.getItem('akademik_active_user_id');
    const savedView = localStorage.getItem('akademik_current_view');
    if (savedId && savedView && savedView !== 'login') {
      return savedView;
    }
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
    if (currentUser) {
      localStorage.setItem('akademik_active_user_id', currentUser.id);
    } else {
      localStorage.removeItem('akademik_active_user_id');
    }
  }, [currentUser]);

  useEffect(() => {
    localStorage.setItem('akademik_current_view', currentView);
  }, [currentView]);

  const currentStudent = currentUser && currentUser.role === 'student'
    ? db.students.find(s => s.profile_id === currentUser.id || s.id === currentUser.id) || null
    : null;

  const isMustChangePassword = !!currentUser?.must_change_password;

  const login = (emailOrInput: string, pass: string): boolean => {
    const query = emailOrInput.trim().toLowerCase();
    const cleanQuery = query.replace(/[\s\-\(\)]/g, '');

    // Match staff profile by email, phone, or name
    const found = db.profiles.find(p => {
      const emailMatch = p.email && p.email.toLowerCase() === query;
      const nameMatch = p.full_name && p.full_name.toLowerCase().includes(query);
      const phoneMatch = p.phone && p.phone.replace(/[\s\-\(\)]/g, '').includes(cleanQuery);
      return (emailMatch || nameMatch || (cleanQuery.length >= 7 && phoneMatch)) && (p.role === 'admin' || p.role === 'coach');
    });

    if (found) {
      // If password_text is set, verify password
      if (found.password_text && pass.trim() && found.password_text !== pass.trim()) {
        return false;
      }

      setCurrentUser(found);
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
    localStorage.removeItem('akademik_active_user_id');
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
