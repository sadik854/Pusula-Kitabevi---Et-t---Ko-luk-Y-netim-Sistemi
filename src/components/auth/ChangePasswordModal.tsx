import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { showToast } from '../common/ToastContainer';

export const ChangePasswordModal: React.FC = () => {
  const { currentUser, completePasswordChange } = useAuth();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');

  if (!currentUser?.must_change_password) return null;

  // Strength score
  const getStrength = (pass: string) => {
    let score = 0;
    if (pass.length >= 6) score++;
    if (pass.length >= 8) score++;
    if (/[A-Z]/.test(pass)) score++;
    if (/[0-9]/.test(pass)) score++;
    if (/[^A-Za-z0-9]/.test(pass)) score++;
    return score; // max 5
  };

  const strength = getStrength(newPassword);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (newPassword.length < 6) {
      setError('Şifreniz en az 6 karakter olmalıdır.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Şifreler birbiriyle eşleşmiyor.');
      return;
    }

    completePasswordChange(newPassword);
    showToast('Şifre Güncellendi', 'Güvenliğiniz için yeni şifreniz başarıyla kaydedildi.', 'success');
  };

  return (
    <div className="fixed inset-0 z-[9990] bg-[#091426]/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-7 border border-slate-100">
        <div className="text-center mb-6">
          <div className="w-14 h-14 bg-amber-100 text-amber-700 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-inner">
            <span className="material-symbols-outlined text-3xl">lock_reset</span>
          </div>
          <h2 className="text-xl font-bold text-[#091426]">Zorunlu Şifre Değişimi</h2>
          <p className="text-xs text-slate-500 mt-1">
            Sayın <span className="font-semibold text-slate-700">{currentUser.full_name}</span>, ilk girişinizde hesabınızın güvenliği için lütfen yeni bir şifre belirleyiniz.
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
            <span className="material-symbols-outlined text-sm">warning</span>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Yeni Şifre
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-sm"
              required
            />
            {/* Strength meter */}
            {newPassword && (
              <div className="mt-2">
                <div className="flex gap-1 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div className={`h-full transition-all ${strength >= 1 ? (strength < 3 ? 'bg-amber-400 w-1/3' : strength < 4 ? 'bg-blue-400 w-2/3' : 'bg-emerald-500 w-full') : 'w-0'}`} />
                </div>
                <div className="flex justify-between items-center text-[10px] text-slate-400 mt-1">
                  <span>Güçlük Düzeyi:</span>
                  <span className="font-medium">
                    {strength < 2 ? 'Zayıf' : strength < 4 ? 'Orta' : 'Çok Güçlü'}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Yeni Şifre Tekrar
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-sm"
              required
            />
          </div>

          <button
            type="submit"
            className="w-full py-3 bg-[#0058be] hover:bg-[#00479e] text-white rounded-xl font-semibold text-sm transition-colors shadow-md hover:shadow-lg flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined text-base">verified</span>
            Şifremi Güncelle ve Devam Et
          </button>
        </form>
      </div>
    </div>
  );
};
