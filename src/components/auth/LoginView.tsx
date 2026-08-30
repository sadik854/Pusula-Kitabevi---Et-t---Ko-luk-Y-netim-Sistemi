import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { db } from '../../lib/supabase';
import { sanitizeInput, verifyPassword } from '../../lib/security';
import { ForgotPasswordModal } from './ForgotPasswordModal';
import { RegisterStaffModal } from './RegisterStaffModal';

export const LoginView: React.FC = () => {
  const { login, switchDemoUser, setCurrentView, isLockedOut, lockoutSecondsRemaining } = useAuth();
  const [activeTab, setActiveTab] = useState<'staff' | 'student'>('staff');
  const [, setRefresh] = useState(0);

  useEffect(() => {
    const unsub = db.subscribe(() => setRefresh(r => r + 1));
    return unsub;
  }, []);
  
  // Staff login fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  // Student login fields
  const [studentIdentity, setStudentIdentity] = useState('');
  const [studentPassword, setStudentPassword] = useState('');
  const [showStudentPassword, setShowStudentPassword] = useState(false);
  const [studentError, setStudentError] = useState('');

  // Modals
  const [isForgotPasswordOpen, setIsForgotPasswordOpen] = useState(false);
  const [isRegisterStaffOpen, setIsRegisterStaffOpen] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleStaffSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLockedOut) return;
    setError('');
    setIsSubmitting(true);
    try {
      const res = await login(email, password);
      if (!res.success) {
        setError(res.message || 'E-posta adresi veya şifre hatalı. Lütfen bilgilerinizi kontrol ediniz.');
      }
    } catch (err: any) {
      setError(err?.message || 'Giriş yapılırken bir hata oluştu.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStudentError('');
    const rawQuery = sanitizeInput(studentIdentity).trim();
    const query = rawQuery.toLowerCase();
    const cleanQuery = rawQuery.replace(/[\s\-\(\)]/g, '');

    // Find student by student_number, student phone, parent phone, profile phone, or full name
    const foundStudent = db.students.find(s => {
      const sPhoneClean = (s.phone || '').replace(/[\s\-\(\)]/g, '');
      const parentPhoneClean = (s.parent_phone || '').replace(/[\s\-\(\)]/g, '');
      const profile = db.profiles.find(p => p.id === (s.profile_id || s.id));
      const profilePhoneClean = (profile?.phone || '').replace(/[\s\-\(\)]/g, '');

      const matchesNumber = s.student_number && s.student_number.toLowerCase() === query;
      const matchesName = s.full_name && s.full_name.toLowerCase().includes(query);
      const matchesPhone = cleanQuery.length >= 7 && (
        (sPhoneClean && (sPhoneClean.includes(cleanQuery) || cleanQuery.includes(sPhoneClean))) ||
        (parentPhoneClean && (parentPhoneClean.includes(cleanQuery) || cleanQuery.includes(parentPhoneClean))) ||
        (profilePhoneClean && (profilePhoneClean.includes(cleanQuery) || cleanQuery.includes(profilePhoneClean)))
      );

      return matchesNumber || matchesPhone || matchesName;
    });

    if (foundStudent) {
      const profId = foundStudent.profile_id || foundStudent.id;
      const profile = db.profiles.find(p => p.id === profId);

      // If student has created a password (must_change_password is false and password_text is set)
      if (profile && !profile.must_change_password && profile.password_text) {
        if (!studentPassword.trim()) {
          setStudentError('Lütfen oluşturduğunuz şifrenizi giriniz.');
          return;
        }
        const isMatch = await verifyPassword(studentPassword.trim(), profile.password_text);
        if (!isMatch) {
          setStudentError('Girdiğiniz öğrenci şifresi hatalı. Lütfen kontrol ediniz veya "Şifremi Yenile" butonunu kullanınız.');
          return;
        }
      }

      switchDemoUser(profId);
      setCurrentView('student-portal');
    } else {
      setStudentError('Girdiğiniz cep telefonu numarası veya öğrenci ismiyle eşleşen bir kayıt bulunamadı.');
    }
  };

  const handleQuickStaffLogin = (profileId: string) => {
    switchDemoUser(profileId);
  };

  return (
    <div className="min-h-screen bg-[#091426] flex flex-col justify-center items-center p-4 sm:p-6 lg:p-8 relative overflow-hidden selection:bg-[#0058be] selection:text-white">
      {/* Subtle Background Glows */}
      <div className="absolute top-1/4 -left-20 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* Main Login Card */}
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-100/20 relative z-10">
        
        {/* Brand Header */}
        <div className="bg-gradient-to-b from-[#0b1b36] to-[#091426] p-7 text-white text-center border-b border-slate-800 relative">
          <div className="w-14 h-14 bg-gradient-to-tr from-[#0058be] to-blue-400 rounded-2xl flex items-center justify-center mx-auto mb-3.5 shadow-lg shadow-blue-500/25">
            <span className="material-symbols-outlined text-2xl text-white">menu_book</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
            Pusula Kitabevi
          </h1>
          <p className="text-xs text-blue-200/80 mt-1 font-medium">
            Etüt & Birebir Koçluk Yönetim Sistemi
          </p>
        </div>

        {/* Tab Selector */}
        <div className="flex border-b border-slate-100 bg-slate-50/80 p-1.5 gap-1.5">
          <button
            type="button"
            onClick={() => {
              setActiveTab('staff');
              setError('');
            }}
            className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
              activeTab === 'staff'
                ? 'bg-white text-[#0058be] shadow-xs border border-slate-200/70'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <span className="material-symbols-outlined text-base">badge</span>
            Personel & Yönetici
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('student');
              setStudentError('');
            }}
            className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
              activeTab === 'student'
                ? 'bg-white text-[#0058be] shadow-xs border border-slate-200/70'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <span className="material-symbols-outlined text-base">school</span>
            Öğrenci Portalı
          </button>
        </div>

        <div className="p-6 sm:p-7">
          {/* STAFF LOGIN FORM */}
          {activeTab === 'staff' && (
            <div>
              {db.profiles.filter(p => p.role === 'admin' || p.role === 'coach').length === 0 && (
                <div className="mb-4 p-3.5 bg-blue-50/90 border border-blue-200 text-blue-900 text-xs rounded-2xl flex items-start gap-2.5 shadow-xs">
                  <span className="material-symbols-outlined text-blue-600 text-lg shrink-0 mt-0.5">admin_panel_settings</span>
                  <div>
                    <strong className="block text-blue-950 font-bold mb-0.5">İlk Yönetici Kaydı Gerekli</strong>
                    <span>Sistemdeki tüm kullanıcılar temizlenmiştir. Lütfen aşağıdaki <strong>"Yönetici Kaydı Oluştur"</strong> butonuna tıklayarak ilk Yönetici hesabınızı tanımlayınız.</span>
                  </div>
                </div>
              )}

              {isLockedOut && (
                <div className="mb-4 p-4 bg-amber-500/10 border border-amber-500/30 text-amber-900 rounded-2xl flex items-start gap-3 shadow-xs animate-pulse">
                  <span className="material-symbols-outlined text-amber-600 text-xl shrink-0 mt-0.5">lock_clock</span>
                  <div>
                    <strong className="block font-bold text-amber-950 text-xs mb-0.5">Güvenlik Kilidi Devrede</strong>
                    <p className="text-xs text-amber-800">
                      Çok fazla ardışık hatalı giriş denemesi yapıldı. Güvenliğiniz için sistem geçici olarak kilitlenmiştir.
                    </p>
                    <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-600/20 text-amber-900 rounded-lg text-xs font-bold">
                      <span className="material-symbols-outlined text-sm">timer</span>
                      <span>Kalan Süre: {lockoutSecondsRemaining} saniye</span>
                    </div>
                  </div>
                </div>
              )}

              {error && !isLockedOut && (
                <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
                  <span className="material-symbols-outlined text-sm">error</span>
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleStaffSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Kurumsal E-posta Adresi
                  </label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3.5 top-3 text-slate-400 text-lg">mail</span>
                    <input
                      type="text"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="E-posta adresi veya Kurumsal Cep Tel"
                      disabled={isLockedOut || isSubmitting}
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] focus:border-transparent text-sm bg-slate-50/50 disabled:opacity-50"
                      required
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="block text-xs font-bold text-slate-700">
                      Şifre
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsForgotPasswordOpen(true)}
                      className="text-[11px] font-semibold text-[#0058be] hover:underline flex items-center gap-0.5"
                    >
                      <span className="material-symbols-outlined text-xs">lock_reset</span>
                      Şifremi Unuttum?
                    </button>
                  </div>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3.5 top-3 text-slate-400 text-lg">lock</span>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      placeholder="••••••••"
                      disabled={isLockedOut || isSubmitting}
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] focus:border-transparent text-sm bg-slate-50/50 disabled:opacity-50"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 p-0.5"
                    >
                      <span className="material-symbols-outlined text-lg">
                        {showPassword ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting || isLockedOut}
                  className="w-full py-3 bg-[#0058be] hover:bg-[#00479e] disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-xl font-bold text-sm transition shadow-md hover:shadow-lg flex items-center justify-center gap-2 mt-2 cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Doğrulanıyor...</span>
                    </>
                  ) : isLockedOut ? (
                    <>
                      <span className="material-symbols-outlined text-lg">lock_clock</span>
                      <span>Kilitli ({lockoutSecondsRemaining}s)</span>
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-lg">login</span>
                      <span>Yönetim Paneline Giriş Yap</span>
                    </>
                  )}
                </button>
              </form>

              {/* Staff Registration Trigger */}
              <div className="mt-5 pt-4 border-t border-slate-100 text-center">
                <button
                  type="button"
                  onClick={() => setIsRegisterStaffOpen(true)}
                  className="w-full py-2.5 px-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl text-xs font-bold transition shadow-sm hover:shadow-md flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-base">person_add</span>
                  Yönetici Kaydı Oluştur (Anlık Kaydol)
                </button>
              </div>
            </div>
          )}

          {/* STUDENT LOGIN FORM */}
          {activeTab === 'student' && (
            <div>
              {studentError && (
                <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
                  <span className="material-symbols-outlined text-sm">error</span>
                  <span>{studentError}</span>
                </div>
              )}

              <form onSubmit={handleStudentSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Öğrenci Telefon Numarası veya Öğrenci No *
                  </label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3.5 top-3 text-slate-400 text-lg">phone_iphone</span>
                    <input
                      type="text"
                      value={studentIdentity}
                      onChange={e => setStudentIdentity(e.target.value)}
                      placeholder="Örn: 0544 987 6543 veya 2024-041"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] focus:border-transparent text-sm bg-slate-50/50 font-medium"
                      required
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="block text-xs font-bold text-slate-700">
                      Öğrenci Şifresi
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsForgotPasswordOpen(true)}
                      className="text-[11px] font-semibold text-[#0058be] hover:underline"
                    >
                      Şifremi Unuttum / Yenile
                    </button>
                  </div>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3.5 top-3 text-slate-400 text-lg">lock</span>
                    <input
                      type={showStudentPassword ? 'text' : 'password'}
                      value={studentPassword}
                      onChange={e => setStudentPassword(e.target.value)}
                      placeholder="Belirlediğiniz Şifreniz (İlk girişte boş bırakılabilir)"
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] focus:border-transparent text-sm bg-slate-50/50"
                    />
                    <button
                      type="button"
                      onClick={() => setShowStudentPassword(!showStudentPassword)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 p-0.5"
                    >
                      <span className="material-symbols-outlined text-lg">
                        {showStudentPassword ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    İlk girişinizde sistem size otomatik yeni şifre oluşturma ekranı getirecektir.
                  </p>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 bg-[#0058be] hover:bg-[#00479e] text-white rounded-xl font-bold text-sm transition shadow-md hover:shadow-lg flex items-center justify-center gap-2 mt-2 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-lg">school</span>
                  Öğrenci Portalına Giriş Yap
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="bg-slate-50 px-6 py-3.5 border-t border-slate-100 text-center text-[11px] text-slate-500">
          Pusula Kitabevi — Güvenli Bulut Altyapısı & Realtime Senkronizasyon
        </div>

      </div>

      {/* Forgot Password Modal */}
      <ForgotPasswordModal
        isOpen={isForgotPasswordOpen}
        onClose={() => setIsForgotPasswordOpen(false)}
        initialEmail={email || studentIdentity}
        onPasswordResetSuccess={(updatedEmail) => {
          setEmail(updatedEmail);
          setIsForgotPasswordOpen(false);
        }}
      />

      {/* Register Staff Modal (Max 2 Personnel) */}
      <RegisterStaffModal
        isOpen={isRegisterStaffOpen}
        onClose={() => setIsRegisterStaffOpen(false)}
      />
    </div>
  );
};
