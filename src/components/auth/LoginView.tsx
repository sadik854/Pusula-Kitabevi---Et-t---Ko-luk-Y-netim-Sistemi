import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { db } from '../../lib/supabase';
import { ForgotPasswordModal } from './ForgotPasswordModal';

export const LoginView: React.FC = () => {
  const { login, switchDemoUser, setCurrentView } = useAuth();
  const [activeTab, setActiveTab] = useState<'staff' | 'student'>('staff');
  
  // Staff login fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  // Student login fields
  const [studentIdentity, setStudentIdentity] = useState('');
  const [studentError, setStudentError] = useState('');

  // Forgot password modal
  const [isForgotPasswordOpen, setIsForgotPasswordOpen] = useState(false);

  const handleStaffSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const success = login(email, password);
    if (!success) {
      setError('E-posta adresi veya şifre hatalı. Lütfen bilgilerinizi kontrol ediniz.');
    }
  };

  const handleStudentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setStudentError('');
    const rawQuery = studentIdentity.trim();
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
      // Find or assign profile
      const profId = foundStudent.profile_id || foundStudent.id;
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
              {error && (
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
                      type="email"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="ad.soyad@pusulakitabevi.com"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] focus:border-transparent text-sm bg-slate-50/50"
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
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] focus:border-transparent text-sm bg-slate-50/50"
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
                  className="w-full py-3 bg-[#0058be] hover:bg-[#00479e] text-white rounded-xl font-bold text-sm transition shadow-md hover:shadow-lg flex items-center justify-center gap-2 mt-2"
                >
                  <span className="material-symbols-outlined text-lg">login</span>
                  Yönetim Paneline Giriş Yap
                </button>
              </form>

              {/* Fast Direct Profile Switcher for Staff */}
              <div className="mt-6 pt-5 border-t border-slate-100">
                <div className="flex items-center gap-1.5 mb-3">
                  <span className="material-symbols-outlined text-blue-600 text-sm">verified_user</span>
                  <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">
                    Hızlı Personel Girişi
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => handleQuickStaffLogin('prof-admin-01')}
                    className="p-2.5 rounded-xl bg-purple-50/60 hover:bg-purple-100 border border-purple-200 text-left transition flex flex-col group shadow-2xs"
                  >
                    <span className="text-[11px] font-bold text-slate-800 group-hover:text-purple-700 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-purple-500"></span> Yönetici
                    </span>
                    <span className="text-[9px] text-slate-500 truncate mt-0.5">Dr. Kerem Aksoy</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickStaffLogin('prof-coach-01')}
                    className="p-2.5 rounded-xl bg-blue-50/60 hover:bg-blue-100 border border-blue-200 text-left transition flex flex-col group shadow-2xs"
                  >
                    <span className="text-[11px] font-bold text-slate-800 group-hover:text-blue-700 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span> Koçluk
                    </span>
                    <span className="text-[9px] text-slate-500 truncate mt-0.5">Selin Aydın</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickStaffLogin('prof-coach-02')}
                    className="p-2.5 rounded-xl bg-indigo-50/60 hover:bg-indigo-100 border border-indigo-200 text-left transition flex flex-col group shadow-2xs"
                  >
                    <span className="text-[11px] font-bold text-slate-800 group-hover:text-indigo-700 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span> Koçluk
                    </span>
                    <span className="text-[9px] text-slate-500 truncate mt-0.5">Barış Deniz</span>
                  </button>
                </div>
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
                    Öğrenci Telefon Numarası
                  </label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3.5 top-3 text-slate-400 text-lg">phone_iphone</span>
                    <input
                      type="text"
                      value={studentIdentity}
                      onChange={e => setStudentIdentity(e.target.value)}
                      placeholder="Örn: 0544 987 6543 veya öğrenci adı"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] focus:border-transparent text-sm bg-slate-50/50"
                      required
                    />
                  </div>
                  <div className="flex justify-between items-center mt-1.5">
                    <p className="text-[11px] text-slate-500">
                      Kayıtlı cep telefonunuzla şifresiz/hızlı portala bağlanın.
                    </p>
                    <button
                      type="button"
                      onClick={() => setIsForgotPasswordOpen(true)}
                      className="text-[11px] font-semibold text-[#0058be] hover:underline shrink-0"
                    >
                      Şifremi Sıfırla
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 bg-[#0058be] hover:bg-[#00479e] text-white rounded-xl font-bold text-sm transition shadow-md hover:shadow-lg flex items-center justify-center gap-2 mt-2"
                >
                  <span className="material-symbols-outlined text-lg">school</span>
                  Öğrenci Portalına Giriş Yap
                </button>
              </form>

              {db.students.length > 0 && (
                <div className="mt-6 pt-5 border-t border-slate-100">
                  <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest block mb-2">
                    Kayıtlı Öğrenciler
                  </span>
                  <div className="space-y-1.5 max-h-36 overflow-y-auto">
                    {db.students.slice(0, 3).map(st => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => {
                          switchDemoUser(st.profile_id || st.id);
                          setCurrentView('student-portal');
                        }}
                        className="w-full p-2 rounded-xl bg-slate-50 hover:bg-blue-50 border border-slate-200 text-left text-xs font-semibold text-slate-700 flex items-center justify-between transition"
                      >
                        <span className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                          {st.full_name} ({st.grade_level?.toUpperCase()})
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">No: {st.student_number}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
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
    </div>
  );
};
