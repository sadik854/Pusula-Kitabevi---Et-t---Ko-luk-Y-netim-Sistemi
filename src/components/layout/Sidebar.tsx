import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { db } from '../../lib/supabase';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isOpenMobile?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  isOpenMobile = false,
  onCloseMobile
}) => {
  const { currentUser, logout, switchDemoUser, setCurrentView } = useAuth();

  const navItems = [
    { id: 'overview', label: 'Genel Bakış', icon: 'dashboard' },
    { id: 'students', label: 'Öğrenci Yönetimi', icon: 'group' },
    { id: 'coaching', label: 'Koçluk & Ödevlendirme', icon: 'psychology' },
    { id: 'etut', label: 'Birebir Etüt & Randevu', icon: 'event_available' },
    { id: 'attendance', label: 'Günlük Yoklama', icon: 'fact_check' },
    { id: 'exams', label: 'Deneme Sınavları', icon: 'quiz' },
    { id: 'finance', label: 'Muhasebe & Veli CRM', icon: 'account_balance_wallet' },
    { id: 'settings', label: 'Sistem Ayarları', icon: 'settings' },
  ];

  const sidebarContent = (
    <div className="w-72 md:w-64 bg-[#091426] text-white flex flex-col justify-between h-full border-r border-slate-800 select-none overflow-y-auto">
      {/* Brand Header */}
      <div>
        <div className="p-5 sm:p-6 flex items-center justify-between border-b border-slate-800/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#0058be] to-blue-400 flex items-center justify-center text-white shadow-md shadow-blue-500/20">
              <span className="material-symbols-outlined text-2xl">school</span>
            </div>
            <div className="overflow-hidden">
              <h1 className="text-sm font-bold tracking-tight text-white leading-tight truncate">
                PUSULA KİTABEVİ
              </h1>
              <span className="text-[10px] font-medium tracking-wider text-blue-300/80 uppercase">
                Etüt & Koçluk Merkezi
              </span>
            </div>
          </div>

          {/* Close button on mobile drawer */}
          {onCloseMobile && (
            <button
              onClick={onCloseMobile}
              className="md:hidden p-1.5 rounded-xl bg-slate-800/80 text-slate-400 hover:text-white"
            >
              <span className="material-symbols-outlined text-lg">close</span>
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="p-3 space-y-1.5 mt-2">
          {navItems.map(item => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  if (onCloseMobile) onCloseMobile();
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-[#0058be] text-white shadow-md shadow-blue-900/30 font-bold'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                }`}
              >
                <span className={`material-symbols-outlined text-xl ${isActive ? 'text-white' : 'text-slate-400'}`}>
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer / User Profile & Role Switcher */}
      <div className="p-4 border-t border-slate-800 bg-[#060e1b]">
        {/* Quick User Switcher */}
        <div className="mb-3">
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">
              Kullanıcı / Rol Değiştir
            </label>
          </div>
          <div className="grid grid-cols-2 gap-1 mb-1">
            <button
              title="Öğretmen & Koç (Selin Aydın)"
              onClick={() => {
                switchDemoUser('prof-coach-01');
                if (onCloseMobile) onCloseMobile();
              }}
              className={`py-1.5 px-2 rounded-lg text-[10px] font-bold transition border truncate flex items-center gap-1 ${
                currentUser?.id === 'prof-coach-01'
                  ? 'bg-blue-950 text-blue-200 border-blue-500/80 shadow-xs'
                  : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-blue-400"></span>
              <span className="truncate">Selin Aydın (Koç)</span>
            </button>

            <button
              title="Öğretmen & Koç (Barış Deniz)"
              onClick={() => {
                switchDemoUser('prof-coach-02');
                if (onCloseMobile) onCloseMobile();
              }}
              className={`py-1.5 px-2 rounded-lg text-[10px] font-bold transition border truncate flex items-center gap-1 ${
                currentUser?.id === 'prof-coach-02'
                  ? 'bg-indigo-950 text-indigo-200 border-indigo-500/80 shadow-xs'
                  : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-400"></span>
              <span className="truncate">Barış Deniz (Koç)</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1">
            <button
              title="Yönetici / Admin (Dr. Kerem Aksoy)"
              onClick={() => {
                switchDemoUser('prof-admin-01');
                if (onCloseMobile) onCloseMobile();
              }}
              className={`py-1.5 px-2 rounded-lg text-[10px] font-bold transition border truncate flex items-center gap-1 ${
                currentUser?.id === 'prof-admin-01'
                  ? 'bg-purple-950 text-purple-200 border-purple-500/80 shadow-xs'
                  : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-purple-400"></span>
              <span className="truncate">Yönetici (Admin)</span>
            </button>

            <button
              title="Öğrenci Portalı"
              onClick={() => {
                if (db.students.length > 0) {
                  switchDemoUser(db.students[0].profile_id || 'prof-stu-01');
                }
                setCurrentView('student-portal');
                if (onCloseMobile) onCloseMobile();
              }}
              className="py-1.5 px-2 rounded-lg text-[10px] font-bold transition border truncate flex items-center gap-1 bg-emerald-950/60 text-emerald-300 border-emerald-500/40 hover:bg-emerald-900"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
              <span className="truncate">Öğrenci Portalı</span>
            </button>
          </div>
        </div>

        {/* Current User Card */}
        <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900/90 border border-slate-800">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <img
              src={currentUser?.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80'}
              alt={currentUser?.full_name}
              className="w-8 h-8 rounded-full object-cover border border-blue-400/30 shrink-0"
            />
            <div className="overflow-hidden">
              <p className="text-xs font-bold text-white truncate">
                {currentUser?.full_name || 'Giriş Yapılmadı'}
              </p>
              <span className="text-[10px] text-blue-300/80 capitalize block truncate">
                {currentUser?.role === 'admin' ? 'Yönetici' : currentUser?.role === 'coach' ? 'Akademik Koç' : 'Öğrenci'}
              </span>
            </div>
          </div>
          <button
            onClick={logout}
            title="Çıkış Yap"
            className="text-slate-400 hover:text-rose-400 p-1.5 rounded-lg hover:bg-slate-800 transition"
          >
            <span className="material-symbols-outlined text-lg">logout</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col shrink-0 min-h-screen no-print">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Backdrop & Drawer */}
      {isOpenMobile && (
        <div className="fixed inset-0 z-50 md:hidden flex no-print">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
            onClick={onCloseMobile}
          />
          <div className="relative z-50 flex h-full max-w-[85vw] shadow-2xl">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};
