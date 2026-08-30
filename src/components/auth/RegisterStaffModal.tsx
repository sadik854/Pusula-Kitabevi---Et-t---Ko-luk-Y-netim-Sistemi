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
  const [role, setRole] = useState<'coach' | 'admin'>('admin');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const staffProfiles = db.profiles.filter(p => p.role === 'admin' || p.role === 'coach');
  const currentStaffCount = staffProfiles.length;
  const isLimitReached = currentStaffCount >= 2;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (isLimitReached) {
      setError('Kurum personel kontenjanı doludur (Maksimum 2 Yönetici Personel).');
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
      showToast('Personel Hesabı Oluşturuldu 🎉', `${fullName} sisteme yönetici olarak tanımlandı.`, 'success');
      setFullName('');
      setEmail('');
      setPhone('');
      onClose();
    } catch (err: any) {
      setError(err.message || 'Personel kaydı oluşturulurken bir hata oluştu.');
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-[#091426]/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-100 animate-in fade-in zoom-in-95 duration-200">
        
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
            <span className="material-symbols-outlined text-2xl">admin_panel_settings</span>
          </div>

          <h2 className="text-lg font-black text-white">Kurumsal Personel Kaydı</h2>
          <p className="text-xs text-blue-200/80 mt-1 max-w-xs mx-auto">
            Kurum yöneticileri (Fırat Hoca & Esma Hoca) kayıt paneli
          </p>
        </div>

        {/* Modal Content Body */}
        <div className="p-6">
          {isLimitReached ? (
            <div className="space-y-4 text-center">
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-2xl text-blue-900 text-xs text-left flex items-start gap-3 shadow-sm">
                <span className="material-symbols-outlined text-blue-600 text-xl shrink-0 mt-0.5">verified_user</span>
                <div>
                  <strong className="block font-bold text-blue-950 text-sm mb-1">Kurum Personel Kaydı Tamamlanmıştır</strong>
                  Sistemde <strong>2 Kurum Yöneticisi (Fırat Hoca &amp; Esma Hoca)</strong> aktif durumdadır. Dışarıdan başka hiçbir personel kaydına izin verilmemektedir. Giriş yapmak için e-posta ve şifrenizi kullanınız.
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-full py-3 bg-[#091426] hover:bg-slate-900 text-white rounded-xl font-bold text-xs transition shadow cursor-pointer"
              >
                Giriş Ekranına Dön
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs rounded-xl flex items-center gap-2">
                <span className="material-symbols-outlined text-emerald-600 text-base shrink-0">info</span>
                <span>Sistemde {currentStaffCount}/2 kurumsal personel tanımlıdır. Kalan kontenjan için bilgileri giriniz.</span>
              </div>

              {error && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
                  <span className="material-symbols-outlined text-base shrink-0">error</span>
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Personel Adı Soyadı *
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  placeholder="Örn: Fırat Hoca / Esma Hoca"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-xs bg-slate-50/50"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Kurumsal E-posta Adresi *
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="firat@pusulakitabevi.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-xs bg-slate-50/50"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Telefon Numarası
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  placeholder="0532 555 1001"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-xs bg-slate-50/50"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Yetki Rolü
                </label>
                <select
                  value={role}
                  onChange={e => setRole(e.target.value as 'coach' | 'admin')}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-xs bg-white font-bold"
                >
                  <option value="admin">Yönetici / Kurum Ortağı (Admin)</option>
                  <option value="coach">Rehber Öğretmen / Koç</option>
                </select>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full py-3 bg-[#0058be] hover:bg-[#00479e] text-white rounded-xl font-bold text-xs transition shadow flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-base">person_add</span>
                  Personel Kaydını Oluştur ({currentStaffCount}/2)
                </button>
              </div>
            </form>
          )}
        </div>

      </div>
    </div>
  );
};
