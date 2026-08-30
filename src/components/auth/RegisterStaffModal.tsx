import React, { useState } from 'react';
import { db } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { showToast } from '../common/ToastContainer';
import { sanitizeInput, validateEmail, validatePasswordStrength, cleanErrorMessage } from '../../lib/security';

interface RegisterStaffModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const RegisterStaffModal: React.FC<RegisterStaffModalProps> = ({ isOpen, onClose }) => {
  const { login } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const passwordStrength = validatePasswordStrength(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanName = sanitizeInput(fullName).trim();
    const cleanEmail = sanitizeInput(email).trim().toLowerCase();
    const cleanPhone = sanitizeInput(phone).trim() || '0544 000 0000';
    const cleanPassword = password.trim();

    if (!cleanName || !cleanEmail || !cleanPassword) {
      setError('Lütfen Ad Soyad, E-posta adresi ve Şifre alanlarını eksiksiz giriniz.');
      return;
    }

    if (!validateEmail(cleanEmail)) {
      setError('Lütfen geçerli bir e-posta adresi giriniz (örn: ornek@pusula.com).');
      return;
    }

    if (cleanPassword.length < 4) {
      setError('Şifreniz en az 4 karakter olmalıdır.');
      return;
    }

    try {
      setIsSubmitting(true);
      const created = await db.addStaffProfile({
        fullName: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        role: 'admin',
        password: cleanPassword
      });

      showToast('Yönetici Kaydı Başarılı 🎉', `${cleanName} olarak sisteme kaydınız güvenle yapıldı.`, 'success');
      
      // Auto-login as the new admin
      await login(created.email, cleanPassword);

      setFullName('');
      setEmail('');
      setPhone('');
      setPassword('');
      onClose();
    } catch (err: any) {
      setError(cleanErrorMessage(err, 'Yönetici kaydı oluşturulurken bir hata oluştu.'));
    } finally {
      setIsSubmitting(false);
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

          <h2 className="text-lg font-black text-white">Yönetici Kaydı Oluştur</h2>
          <p className="text-xs text-blue-200/80 mt-1 max-w-xs mx-auto">
            Sisteme Yönetici (Admin) olarak anlık kaydolun
          </p>
        </div>

        {/* Modal Content Body */}
        <div className="p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs rounded-xl flex items-center gap-2">
              <span className="material-symbols-outlined text-emerald-600 text-base shrink-0">verified</span>
              <span>Oluşturduğunuz hesap anlık olarak Supabase veritabanına kaydedilir ve Yönetici yetkisi tanımlanır.</span>
            </div>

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
                placeholder="Örn: Sadık Şimeklioğlu"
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
                placeholder="ornek@pusula.com"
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
                placeholder="0544 987 6543"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-xs bg-slate-50/50"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Giriş Şifreniz *
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Giriş yapmak için şifreniz"
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-xs bg-slate-50/50"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2 text-slate-400 hover:text-slate-600 p-1"
                >
                  <span className="material-symbols-outlined text-base">
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>

              {/* Password Strength Meter */}
              {password.length > 0 && (
                <div className="mt-2 space-y-1">
                  <div className="flex gap-1 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div className={`h-full transition-all ${
                      passwordStrength.score <= 1 ? 'w-1/4 bg-rose-500' :
                      passwordStrength.score === 2 ? 'w-2/4 bg-amber-500' :
                      passwordStrength.score === 3 ? 'w-3/4 bg-blue-500' : 'w-full bg-emerald-500'
                    }`} />
                  </div>
                  <p className={`text-[10px] font-semibold ${
                    passwordStrength.isStrong ? 'text-emerald-700' : 'text-slate-500'
                  }`}>
                    {passwordStrength.message}
                  </p>
                </div>
              )}
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 bg-[#0058be] hover:bg-[#00479e] disabled:opacity-60 text-white rounded-xl font-bold text-xs transition shadow flex items-center justify-center gap-2 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Kaydediliyor ve Giriş Yapılıyor...</span>
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-base">how_to_reg</span>
                    <span>Yönetici Olarak Kaydol & Sisteme Giriş Yap</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

      </div>
    </div>
  );
};
