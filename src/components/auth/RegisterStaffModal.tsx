import React, { useState } from 'react';
import { db } from '../../lib/supabase';
import { showToast } from '../common/ToastContainer';

interface RegisterStaffModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const RegisterStaffModal: React.FC<RegisterStaffModalProps> = ({ isOpen, onClose }) => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<'coach' | 'admin'>('coach');
  const [error, setError] = useState('');
  const [, setRefresh] = useState(0);

  if (!isOpen) return null;

  const staffProfiles = db.profiles.filter(p => p.role === 'admin' || p.role === 'coach');
  const currentStaffCount = staffProfiles.length;
  const isLimitReached = currentStaffCount >= 2;

  const handleDeleteStaff = (staffId: string, staffName: string) => {
    if (staffProfiles.length <= 1) {
      showToast('İşlem Engellendi', 'Sistemde en az 1 yönetici personeli bulunmalıdır.', 'error');
      return;
    }
    if (window.confirm(`${staffName} isimli personeli sistemden silmek istediğinize emin misiniz?`)) {
      db.deleteStaffProfile(staffId);
      showToast('Personel Silindi', `${staffName} sistemden kaldırıldı. Kontenjan açıldı.`, 'info');
      setError('');
      setRefresh(r => r + 1);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (isLimitReached) {
      setError('Sistemde en fazla 2 personel kaydına izin verilmektedir. Lütfen önce yukarıdaki listeden bir personeli siliniz.');
      return;
    }

    if (!fullName.trim() || !email.trim()) {
      setError('Lütfen Ad Soyad ve Kurumsal E-posta adresini eksiksiz giriniz.');
      return;
    }

    try {
      db.addStaffProfile({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim() || '0555 000 0000',
        role
      });
      showToast('Personel Başarıyla Eklendi 🎉', `${fullName} sisteme personel olarak tanımlandı.`, 'success');
      setFullName('');
      setEmail('');
      setPhone('');
      setRefresh(r => r + 1);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Personel kaydı oluşturulurken bir hata oluştu.');
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-[#091426]/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-100 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="bg-gradient-to-b from-[#0b1b36] to-[#091426] p-6 text-white text-center relative border-b border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition cursor-pointer"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>

          <div className="w-12 h-12 rounded-2xl bg-blue-500/20 border border-blue-400/30 text-blue-300 flex items-center justify-center mx-auto mb-3 shadow-inner">
            <span className="material-symbols-outlined text-2xl">badge</span>
          </div>

          <h2 className="text-lg font-black text-white">Personel Hesabı Yönetimi</h2>
          <div className="flex items-center justify-center gap-2 mt-1.5">
            <span className={`inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-bold ${
              isLimitReached ? 'bg-amber-500/20 text-amber-300 border border-amber-400/30' : 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
            }`}>
              <span className={`w-2 h-2 rounded-full ${isLimitReached ? 'bg-amber-400' : 'bg-emerald-400 animate-pulse'}`}></span>
              Kayıtlı Kontenjan: {currentStaffCount} / 2 Personel
            </span>
          </div>
        </div>

        {/* Modal Content Body */}
        <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          
          {/* Section 1: Existing Staff Profiles List */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                Sistemdeki Mevcut Personeller
              </label>
              <span className="text-[11px] text-slate-400 font-medium">Maks. 2 Kişi</span>
            </div>

            <div className="space-y-2">
              {staffProfiles.map(staff => (
                <div
                  key={staff.id}
                  className="p-3.5 rounded-2xl border border-slate-200/80 bg-slate-50/60 flex items-center justify-between gap-3 hover:border-slate-300 transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold text-xs shrink-0 ${
                      staff.role === 'admin' ? 'bg-purple-600' : 'bg-[#0058be]'
                    }`}>
                      <span className="material-symbols-outlined text-base">
                        {staff.role === 'admin' ? 'admin_panel_settings' : 'school'}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs font-bold text-slate-800 truncate">{staff.full_name}</h4>
                      <p className="text-[11px] text-slate-500 truncate">{staff.email || staff.phone || 'E-posta belirtilmedi'}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider ${
                      staff.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'
                    }`}>
                      {staff.role === 'admin' ? 'Yönetici' : 'Koç'}
                    </span>
                    
                    <button
                      type="button"
                      onClick={() => handleDeleteStaff(staff.id, staff.full_name)}
                      title="Personel Hesabını Sil"
                      className="p-1.5 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 transition flex items-center justify-center cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-base">delete</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <hr className="border-slate-100" />

          {/* Section 2: Inline Add New Staff Form */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                Yeni Personel Ekle
              </h3>
              {isLimitReached && (
                <span className="text-[11px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-200">
                  ⚠️ Kontenjan Dolu (2/2) — Yukarıdan Personel Siliniz
                </span>
              )}
            </div>

            {error && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
                <span className="material-symbols-outlined text-base shrink-0">error</span>
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Ad Soyad *</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={e => setFullName(e.target.value)}
                    placeholder="Örn: Ahmet Yılmaz"
                    disabled={isLimitReached}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-xs bg-slate-50/50 disabled:opacity-50 disabled:bg-slate-100"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Personel Rolü *</label>
                  <select
                    value={role}
                    onChange={e => setRole(e.target.value as 'coach' | 'admin')}
                    disabled={isLimitReached}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-xs bg-white font-bold disabled:opacity-50 disabled:bg-slate-100"
                  >
                    <option value="coach">Rehber Öğretmen / Koç</option>
                    <option value="admin">Yönetici (Admin)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">E-posta Adresi *</label>
                  <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="ahmet@pusulakitabevi.com"
                    disabled={isLimitReached}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-xs bg-slate-50/50 disabled:opacity-50 disabled:bg-slate-100"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Telefon Numarası</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    placeholder="0555 111 2233"
                    disabled={isLimitReached}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-xs bg-slate-50/50 disabled:opacity-50 disabled:bg-slate-100"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isLimitReached}
                  className={`w-full py-2.5 rounded-xl font-bold text-xs transition shadow flex items-center justify-center gap-2 ${
                    isLimitReached
                      ? 'bg-slate-200 text-slate-400 cursor-not-allowed border border-slate-300'
                      : 'bg-[#0058be] hover:bg-[#00479e] text-white cursor-pointer'
                  }`}
                >
                  <span className="material-symbols-outlined text-base">person_add</span>
                  {isLimitReached ? 'Kontenjan Dolu (Önce Yukarıdan Siliniz)' : 'Yeni Personel Hesabını Kaydet'}
                </button>
              </div>
            </form>
          </div>

        </div>
      </div>
    </div>
  );
};
