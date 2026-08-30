import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { db } from '../../lib/supabase';
import { showToast } from '../common/ToastContainer';

interface NavbarProps {
  activeTab: string;
  onOpenMobileSidebar?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onOpenMobileSidebar
}) => {
  const { currentUser, role } = useAuth();
  const [showNotifications, setShowNotifications] = useState(false);

  const getTitle = () => {
    switch (activeTab) {
      case 'overview': return 'Genel Bakış & Yönetim';
      case 'students': return 'Öğrenci Yönetimi';
      case 'coaching': return 'Koçluk & Ödev Planı';
      case 'etut': return 'Birebir Etüt & Randevu Yönetimi';
      case 'attendance': return 'Günlük Yoklama';
      case 'exams': return 'Deneme Sınavları & Netler';
      case 'finance': return 'Muhasebe & Veli CRM';
      case 'settings': return 'Sistem Ayarları';
      default: return 'Pusula Kitabevi';
    }
  };

  const handleTestSms = () => {
    db.logSms(
      '0532 999 1122',
      'Veli Bilgilendirme',
      'Sayın Velimiz, Pusula Kitabevi öğrencimizin haftalık çalışma hedefleri başarıyla güncellenmiştir.',
      'general'
    );
    showToast('SMS Gönderildi', 'Veli bilgilendirme SMS sistemi başarıyla tetiklendi.', 'info');
  };

  const recentSms = db.smsLogs.slice(0, 4);

  return (
    <header className="bg-white border-b border-slate-200/80 px-3.5 sm:px-6 py-3 sm:py-4 flex items-center justify-between sticky top-0 z-30 shadow-xs no-print">
      
      {/* Left: Mobile Hamburger & Title */}
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
        {onOpenMobileSidebar && (
          <button
            onClick={onOpenMobileSidebar}
            aria-label="Menüyü Aç"
            className="md:hidden p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 transition shrink-0"
          >
            <span className="material-symbols-outlined text-xl block">menu</span>
          </button>
        )}

        <div className="min-w-0">
          <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-slate-400 font-medium truncate">
            <span>Pusula Panel</span>
            <span>/</span>
            <span className="text-[#0058be] font-semibold capitalize">{activeTab}</span>
          </div>
          <h2 className="text-base sm:text-lg lg:text-xl font-black text-[#091426] tracking-tight truncate leading-tight">
            {getTitle()}
          </h2>
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Test SMS Quick Button (Hidden on very small screens) */}
        <button
          onClick={handleTestSms}
          title="Veliye Test SMS Gönder"
          className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#0058be] text-xs font-bold transition border border-blue-200/60"
        >
          <span className="material-symbols-outlined text-base">sms</span>
          SMS Test Et
        </button>

        {/* Notifications Popover */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 transition relative"
          >
            <span className="material-symbols-outlined text-lg sm:text-xl">notifications</span>
            {recentSms.length > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-rose-500 text-white rounded-full text-[9px] font-bold flex items-center justify-center">
                {recentSms.length}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-[calc(100vw-2rem)] max-w-xs sm:w-80 bg-white rounded-2xl shadow-xl border border-slate-200 p-4 z-50 animate-in fade-in zoom-in-95">
              <div className="flex justify-between items-center pb-2.5 border-b border-slate-100">
                <span className="text-xs font-bold text-slate-800">Son Sistem Bildirimleri</span>
                <span className="text-[11px] text-blue-600 font-semibold cursor-pointer p-1" onClick={() => setShowNotifications(false)}>
                  Kapat
                </span>
              </div>
              <div className="mt-3 space-y-2.5 max-h-72 overflow-y-auto">
                {recentSms.map(sms => (
                  <div key={sms.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-left">
                    <div className="flex justify-between items-center text-[10px]">
                      <span className="font-bold text-slate-700 truncate mr-2">{sms.recipient_name}</span>
                      <span className="text-slate-400 shrink-0">{sms.sent_at.slice(11, 16) || 'Bugün'}</span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1 leading-snug">
                      {sms.message}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Role Badge / User Info (Desktop only) */}
        <div className="hidden sm:flex items-center gap-2 pl-2 sm:pl-3 border-l border-slate-200">
          <div className="text-right">
            <p className="text-xs font-bold text-[#091426] leading-none truncate max-w-[120px]">
              {currentUser?.full_name}
            </p>
            <span className="text-[10px] font-semibold text-emerald-600">
              ● {currentUser?.role === 'admin' ? 'Yönetici' : 'Koç'}
            </span>
          </div>
        </div>
      </div>

    </header>
  );
};
