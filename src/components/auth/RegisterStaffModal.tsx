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

  if (!isOpen) return null;

  const currentStaffCount = db.profiles.filter(p => p.role === 'admin' || p.role === 'coach').length;
  const isLimitReached = currentStaffCount >= 2;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (isLimitReached) {
      setError('Sistemde en fazla 2 personel kaydına izin verilmektedir.');
      return;
    }

    if (!fullName.trim() || !email.trim()) {
      setError('Lütfen Ad Soyad ve E-posta adresini eksiksiz giriniz.');
      return;
    }

    try {
      db.addStaffProfile({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim() || '0555 000 0000',
        role
      });
      showToast('Personel Kaydedildi', `${fullName} sisteme personel olarak eklendi.`, 'success');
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
            className="absolute right-4 top-4 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>

          <div className="w-12 h-12 rounded-2xl bg-blue-500/20 border border-blue-400/30 text-blue-300 flex items-center justify-center mx-auto mb-3 shadow-inner">
            <span className="material-symbols-outlined text-2xl">badge</span>
          </div>

          <h2 className="text-lg font-black text-white">Yeni Personel Kaydı</h2>
          <p className="text-xs text-blue-200/80 mt-1 max-w-xs mx-auto">
            Sistemde maksimum 2 personel hesabına izin verilir. (Kayıtlı: {currentStaffCount}/2)
          </p>
        </div>

        {/* Modal Body */}
        <div className="p-6">
          {isLimitReached ? (
            <div className="space-y-4 text-center">
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-amber-900 text-xs text-left flex items-start gap-2.5">
                <span className="material-symbols-outlined text-amber-600 text-lg shrink-0">warning</span>
                <div>
                  <strong className="block font-bold text-amber-950 mb-1">Maksimum Personel Sınırına Ulaşıldı!</strong>
                  Sistemde şu an <strong>{currentStaffCount} kayıtlı personel</strong> bulunmaktadır. Yeni bir personel eklemek için önce Yönetim Paneli (Ayarlar -&gt; Veri Bakımı &amp; Personel Yönetimi) kısmından mevcut personellerden birini silmeniz gerekmektedir.
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-full py-3 bg-slate-800 hover:bg-slate-900 text-white rounded-xl font-bold text-xs transition"
              >
                Anladım, Kapat
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
                  <span className="material-symbols-outlined text-base shrink-0">error</span>
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Ad Soyad *
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  placeholder="Örn: Dr. Ahmet Yılmaz"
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
                  placeholder="ahmet@pusulakitabevi.com"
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
                  placeholder="0555 111 2233"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-xs bg-slate-50/50"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Personel Rolü
                </label>
                <select
                  value={role}
                  onChange={e => setRole(e.target.value as 'coach' | 'admin')}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-xs bg-slate-50/50 font-bold"
                >
                  <option value="coach">Rehber Öğretmen / Koç</option>
                  <option value="admin">Yönetici (Admin)</option>
                </select>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full py-3 bg-[#0058be] hover:bg-[#00479e] text-white rounded-xl font-bold text-xs transition shadow flex items-center justify-center gap-2"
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
