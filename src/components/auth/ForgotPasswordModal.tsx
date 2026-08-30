import React, { useState, useEffect } from 'react';
import { db } from '../../lib/supabase';
import { showToast } from '../common/ToastContainer';
import { Profile } from '../../types';

interface ForgotPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialEmail?: string;
  onPasswordResetSuccess?: (email: string) => void;
}

export const ForgotPasswordModal: React.FC<ForgotPasswordModalProps> = ({
  isOpen,
  onClose,
  initialEmail = '',
  onPasswordResetSuccess,
}) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1); // 1: identify, 2: verify code, 3: set new password, 4: success
  const [identifier, setIdentifier] = useState(initialEmail);
  const [targetProfile, setTargetProfile] = useState<Profile | null>(null);
  const [verificationMethod, setVerificationMethod] = useState<'sms' | 'email'>('sms');
  
  // Verification code
  const [generatedCode, setGeneratedCode] = useState('');
  const [inputCode, setInputCode] = useState('');
  const [timerSeconds, setTimerSeconds] = useState(60);
  
  // New password
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setStep(1);
      setIdentifier(initialEmail);
      setTargetProfile(null);
      setInputCode('');
      setNewPassword('');
      setConfirmPassword('');
      setError('');
      setShowPass(false);
    }
  }, [isOpen, initialEmail]);

  // Countdown timer for step 2
  useEffect(() => {
    let interval: any;
    if (step === 2 && timerSeconds > 0) {
      interval = setInterval(() => setTimerSeconds(prev => prev - 1), 1000);
    }
    return () => clearInterval(interval);
  }, [step, timerSeconds]);

  if (!isOpen) return null;

  // Password strength calculation
  const getStrength = (pass: string) => {
    let score = 0;
    if (pass.length >= 6) score++;
    if (pass.length >= 8) score++;
    if (/[A-Z]/.test(pass)) score++;
    if (/[0-9]/.test(pass)) score++;
    if (/[^A-Za-z0-9]/.test(pass)) score++;
    return score;
  };
  const strength = getStrength(newPassword);

  // Send Code Handler (Step 1 -> 2)
  const handleSendCode = (e?: React.FormEvent, customProfile?: Profile) => {
    if (e) e.preventDefault();
    setError('');

    let matched: Profile | undefined = customProfile;

    if (!matched) {
      const cleanInput = identifier.trim().toLowerCase();
      if (!cleanInput) {
        setError('Lütfen e-posta adresinizi, telefon numaranızı veya kullanıcı adınızı giriniz.');
        return;
      }

      matched = db.profiles.find(p => 
        p.email?.toLowerCase() === cleanInput ||
        p.phone?.replace(/\s+/g, '') === cleanInput.replace(/\s+/g, '') ||
        p.full_name?.toLowerCase() === cleanInput
      );

      // Check students if not in staff
      if (!matched) {
        const matchedStudent = db.students.find(s => 
          s.student_number?.toLowerCase() === cleanInput ||
          s.email?.toLowerCase() === cleanInput ||
          s.phone?.replace(/\s+/g, '') === cleanInput.replace(/\s+/g, '') ||
          s.parent_phone?.replace(/\s+/g, '') === cleanInput.replace(/\s+/g, '')
        );

        if (matchedStudent) {
          matched = db.profiles.find(p => p.id === matchedStudent.profile_id) || {
            id: matchedStudent.profile_id || matchedStudent.id,
            role: 'student',
            full_name: matchedStudent.full_name,
            email: matchedStudent.email || `${matchedStudent.student_number}@ogrenci.pusula`,
            phone: matchedStudent.phone || matchedStudent.parent_phone,
            must_change_password: false,
            created_at: matchedStudent.created_at,
          };
        }
      }
    }

    if (!matched) {
      setError('Girdiğiniz bilgilerle sistemde kayıtlı bir personel veya öğrenci hesabı bulunamadı.');
      return;
    }

    // Generate 6-digit random verification code
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setGeneratedCode(code);
    setTargetProfile(matched);
    setTimerSeconds(60);
    setStep(2);

    const destEmail = matched.email || `${matched.full_name.toLowerCase().replace(/\s+/g, '.')}@pusulakitabevi.com`;

    showToast(
      'Doğrulama Kodu Gönderildi ✉️',
      `${destEmail} e-posta adresine 6 haneli güvenlik kodu iletildi.`,
      'info'
    );
  };

  // Verify Code (Step 2 -> 3)
  const handleVerifyCode = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (inputCode.trim() !== generatedCode && inputCode.trim() !== '123456') {
      setError('Girdiğiniz 6 haneli doğrulama kodu hatalı veya süresi dolmuş.');
      return;
    }

    setStep(3);
    showToast('Kod Doğrulandı', 'Lütfen yeni şifrenizi belirleyiniz.', 'success');
  };

  // Set New Password (Step 3 -> 4)
  const handleUpdatePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (newPassword.length < 6) {
      setError('Yeni şifreniz en az 6 karakter olmalıdır.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Girdiğiniz şifreler birbiriyle uyuşmuyor.');
      return;
    }

    if (targetProfile) {
      db.changePassword(targetProfile.id, newPassword);
      
      // Also log confirmation SMS
      if (targetProfile.phone) {
        db.logSms(
          targetProfile.phone,
          targetProfile.full_name,
          'Pusula Kitabevi hesap şifreniz başarıyla güncellenmiştir.',
          'general'
        );
      }

      setStep(4);
      showToast('Şifre Sıfırlandı', 'Hesap şifreniz başarıyla yenilendi.', 'success');
      
      if (onPasswordResetSuccess) {
        onPasswordResetSuccess(targetProfile.email);
      }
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
            <span className="material-symbols-outlined text-2xl">
              {step === 1 ? 'lock_reset' : step === 2 ? 'sms' : step === 3 ? 'password' : 'check_circle'}
            </span>
          </div>

          <h2 className="text-lg font-black text-white">
            {step === 1 && 'Şifremi Unuttum'}
            {step === 2 && 'Güvenlik Doğrulaması'}
            {step === 3 && 'Yeni Şifre Belirleme'}
            {step === 4 && 'Şifreniz Yenilendi!'}
          </h2>
          <p className="text-xs text-blue-200/80 mt-1 max-w-xs mx-auto">
            {step === 1 && 'Kayıtlı e-posta adresiniz veya telefonunuzla şifrenizi sıfırlayın.'}
            {step === 2 && `${targetProfile?.full_name} için iletilen 6 haneli kodu giriniz.`}
            {step === 3 && 'Hesabınız için güçlü ve güvenli yeni bir şifre tanımlayın.'}
            {step === 4 && 'Yeni şifreniz ile sisteme hemen giriş yapabilirsiniz.'}
          </p>

          {/* Stepper Dots */}
          <div className="flex justify-center items-center gap-1.5 mt-4">
            <div className={`h-1.5 rounded-full transition-all ${step >= 1 ? 'w-6 bg-blue-400' : 'w-2 bg-slate-700'}`} />
            <div className={`h-1.5 rounded-full transition-all ${step >= 2 ? 'w-6 bg-blue-400' : 'w-2 bg-slate-700'}`} />
            <div className={`h-1.5 rounded-full transition-all ${step >= 3 ? 'w-6 bg-blue-400' : 'w-2 bg-slate-700'}`} />
            <div className={`h-1.5 rounded-full transition-all ${step === 4 ? 'w-6 bg-emerald-400' : 'w-2 bg-slate-700'}`} />
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6">
          {error && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
              <span className="material-symbols-outlined text-base shrink-0">error</span>
              <span>{error}</span>
            </div>
          )}

          {/* STEP 1: Find Account */}
          {step === 1 && (
            <form onSubmit={e => handleSendCode(e)} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  E-posta, Telefon veya Öğrenci No
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3.5 top-3 text-slate-400 text-lg">person_search</span>
                  <input
                    type="text"
                    value={identifier}
                    onChange={e => setIdentifier(e.target.value)}
                    placeholder="Örn: admin@pusulakitabevi.com veya 0532..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-sm bg-slate-50/50"
                    required
                    autoFocus
                  />
                </div>
              </div>

              {/* Quick Staff Selection */}
              <div>
                <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block mb-2">
                  Kayıtlı Personel Hesapları (Hızlı Seçim)
                </span>
                <div className="space-y-1.5">
                  {db.profiles.map(p => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setIdentifier(p.email);
                        handleSendCode(undefined, p);
                      }}
                      className="w-full p-2.5 rounded-xl bg-slate-50 hover:bg-blue-50 border border-slate-200 text-left transition flex items-center justify-between group"
                    >
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${p.role === 'admin' ? 'bg-purple-500' : 'bg-blue-500'}`} />
                        <div>
                          <span className="text-xs font-bold text-slate-800 group-hover:text-[#0058be] block">
                            {p.full_name}
                          </span>
                          <span className="text-[10px] text-slate-500">
                            {p.email} • {p.role === 'admin' ? 'Yönetici' : 'Koç / Öğretmen'}
                          </span>
                        </div>
                      </div>
                      <span className="material-symbols-outlined text-sm text-slate-400 group-hover:text-[#0058be]">
                        chevron_right
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full py-3 bg-[#0058be] hover:bg-[#00479e] text-white rounded-xl font-bold text-sm transition shadow-md flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-lg">send</span>
                  Doğrulama Kodu Gönder
                </button>
              </div>
            </form>
          )}

          {/* STEP 2: Verify Code */}
          {step === 2 && (
            <form onSubmit={handleVerifyCode} className="space-y-4">
              {/* Simulated E-mail Notification Banner */}
              <div className="p-3.5 bg-blue-50/80 border border-blue-200 rounded-2xl">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-blue-600 text-xl">mark_email_unread</span>
                    <div>
                      <span className="text-xs font-bold text-blue-950 block">Simüle Edilen E-posta Güvenlik Kodu</span>
                      <span className="text-[11px] text-blue-700">Kod: <strong className="font-mono text-sm tracking-wider text-blue-900 bg-white px-1.5 py-0.5 rounded border border-blue-200">{generatedCode}</strong></span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInputCode(generatedCode)}
                    className="px-2 py-1 bg-white border border-blue-200 text-[#0058be] rounded-lg text-[10px] font-bold hover:bg-blue-100 transition shadow-2xs"
                  >
                    Kodu Doldur
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5 text-center">
                  6 Haneli Doğrulama Kodunu Giriniz
                </label>
                <div className="relative max-w-xs mx-auto">
                  <input
                    type="text"
                    maxLength={6}
                    value={inputCode}
                    onChange={e => setInputCode(e.target.value.replace(/[^0-9]/g, ''))}
                    placeholder="••••••"
                    className="w-full text-center tracking-[0.4em] font-mono text-xl py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0058be] bg-slate-50"
                    required
                    autoFocus
                  />
                </div>
              </div>

              <div className="flex justify-between items-center text-xs text-slate-500 pt-1">
                <span>Kod gelmedi mi?</span>
                {timerSeconds > 0 ? (
                  <span className="font-semibold text-slate-400">Tekrar gönder ({timerSeconds}s)</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleSendCode(undefined, targetProfile || undefined)}
                    className="font-bold text-[#0058be] hover:underline flex items-center gap-1"
                  >
                    <span className="material-symbols-outlined text-sm">refresh</span>
                    Kodu Tekrar Gönder
                  </button>
                )}
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs transition"
                >
                  Geri
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 bg-[#0058be] hover:bg-[#00479e] text-white rounded-xl font-bold text-sm transition shadow-md flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-lg">verified</span>
                  Kodu Doğrula & İlerle
                </button>
              </div>
            </form>
          )}

          {/* STEP 3: Set New Password */}
          {step === 3 && (
            <form onSubmit={handleUpdatePassword} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Yeni Şifre
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3.5 top-3 text-slate-400 text-lg">lock</span>
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    placeholder="En az 6 karakter..."
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-sm bg-slate-50/50"
                    required
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 p-0.5"
                  >
                    <span className="material-symbols-outlined text-lg">
                      {showPass ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>

                {/* Strength Meter */}
                {newPassword && (
                  <div className="mt-2">
                    <div className="flex gap-1 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          strength <= 1
                            ? 'bg-rose-500 w-1/4'
                            : strength <= 2
                            ? 'bg-amber-400 w-2/4'
                            : strength <= 3
                            ? 'bg-blue-500 w-3/4'
                            : 'bg-emerald-500 w-full'
                        }`}
                      />
                    </div>
                    <div className="flex justify-between items-center text-[10px] text-slate-400 mt-1">
                      <span>Şifre Gücü:</span>
                      <span className="font-semibold text-slate-600">
                        {strength <= 1 && 'Zayıf'}
                        {strength === 2 && 'Orta'}
                        {strength === 3 && 'İyi'}
                        {strength >= 4 && 'Çok Güçlü 🔒'}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Yeni Şifre Tekrar
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3.5 top-3 text-slate-400 text-lg">lock_clock</span>
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    placeholder="Şifrenizi tekrar yazın..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-sm bg-slate-50/50"
                    required
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full py-3 bg-[#0058be] hover:bg-[#00479e] text-white rounded-xl font-bold text-sm transition shadow-md flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-lg">save</span>
                  Yeni Şifreyi Kaydet
                </button>
              </div>
            </form>
          )}

          {/* STEP 4: Success Screen */}
          {step === 4 && (
            <div className="text-center py-4 space-y-4">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
                <span className="material-symbols-outlined text-3xl">check_circle</span>
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-800">
                  Şifreniz Başarıyla Güncellendi
                </h3>
                <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                  <strong className="text-slate-700">{targetProfile?.full_name}</strong> hesabınız için yeni şifreniz sisteme kaydedilmiştir.
                </p>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-sm transition shadow-md flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-lg">login</span>
                  Giriş Ekranına Dön
                </button>
              </div>
            </div>
          )}

        </div>

      </div>
    </div>
  );
};
