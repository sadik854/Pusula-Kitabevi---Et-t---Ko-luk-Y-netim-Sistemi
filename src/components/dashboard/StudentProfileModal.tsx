import React, { useState } from 'react';
import { db } from '../../lib/supabase';
import { Student, GradeLevel, AcademicField } from '../../types';
import { showToast } from '../common/ToastContainer';
import { sanitizeInput, validateEmail, validatePhone } from '../../lib/security';

interface StudentProfileModalProps {
  student: Student;
  onClose: () => void;
  onOpenCoaching?: (studentId: string) => void;
}

export const StudentProfileModal: React.FC<StudentProfileModalProps> = ({
  student,
  onClose,
  onOpenCoaching
}) => {
  const [activeTab, setActiveTab] = useState<'info' | 'parent' | 'finance'>('info');

  // Form State
  const [fullName, setFullName] = useState(student.full_name || '');
  const [phone, setPhone] = useState(student.phone || '');
  const [email, setEmail] = useState(student.email || '');
  const [studentNumber, setStudentNumber] = useState(student.student_number || '');
  const [gradeLevel, setGradeLevel] = useState<GradeLevel>(student.grade_level || 'yks');
  const [field, setField] = useState<AcademicField | string>(student.field || 'sayisal');
  const [schoolName, setSchoolName] = useState(student.school_name || '');
  const [targetMajorOrSchool, setTargetMajorOrSchool] = useState(student.target_major_or_school || '');
  const [assignedCoachId, setAssignedCoachId] = useState(student.assigned_coach_id || student.coach_id || 'admin');

  // Parent State
  const [parentName, setParentName] = useState(student.parent_name || '');
  const [parentPhone, setParentPhone] = useState(student.parent_phone || '');
  const [parentRelation, setParentRelation] = useState(student.parent_relation || 'Veli');

  const [isSaving, setIsSaving] = useState(false);

  // Financial calculation for this student
  const contract = db.financialContracts.find(c => c.student_id === student.id);
  const studentInstallments = db.installments.filter(i => i.student_id === student.id);
  const totalAmount = contract?.final_amount || 0;
  const paidAmount = studentInstallments.filter(i => i.is_paid).reduce((acc, curr) => acc + curr.amount, 0);
  const remainingDebt = Math.max(0, totalAmount - paidAmount);
  const hasOverdue = studentInstallments.some(i => !i.is_paid && new Date(i.due_date) < new Date());

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = sanitizeInput(fullName).trim();
    const cleanPhone = sanitizeInput(phone).trim();
    const cleanEmail = sanitizeInput(email).trim().toLowerCase();
    const cleanParentName = sanitizeInput(parentName).trim();
    const cleanParentPhone = sanitizeInput(parentPhone).trim();

    if (!cleanName) {
      showToast('Eksik Bilgi', 'Öğrenci adı soyadı boş bırakılamaz.', 'error');
      return;
    }

    if (cleanEmail && !validateEmail(cleanEmail)) {
      showToast('Geçersiz E-posta', 'Lütfen geçerli bir e-posta formatı giriniz.', 'error');
      return;
    }

    setIsSaving(true);
    try {
      const coach = db.profiles.find(p => p.id === assignedCoachId);
      const coachName = coach ? coach.full_name : 'Yönetici';

      // 1. Update Student record in DB
      db.updateStudent(student.id, {
        full_name: cleanName,
        phone: cleanPhone,
        email: cleanEmail,
        student_number: sanitizeInput(studentNumber),
        grade: gradeLevel,
        grade_level: gradeLevel,
        field: field,
        school_name: sanitizeInput(schoolName),
        target_major_or_school: sanitizeInput(targetMajorOrSchool),
        coach_id: assignedCoachId,
        assigned_coach_id: assignedCoachId,
        assigned_coach_name: coachName,
        parent_name: cleanParentName,
        parent_phone: cleanParentPhone,
        parent_relation: sanitizeInput(parentRelation)
      });

      // 2. Update Profile record in DB if exists
      const profIdx = db.profiles.findIndex(p => p.id === (student.profile_id || student.id));
      if (profIdx >= 0) {
        db.profiles[profIdx] = {
          ...db.profiles[profIdx],
          full_name: cleanName,
          phone: cleanPhone || db.profiles[profIdx].phone,
          email: cleanEmail || db.profiles[profIdx].email
        };
        localStorage.setItem('akademik_db_profiles', JSON.stringify(db.profiles));
      }

      showToast('Öğrenci Güncellendi 🎉', `${cleanName} isimli öğrencinin bilgileri başarıyla kaydedildi.`, 'success');
      onClose();
    } catch (err: any) {
      showToast('Hata', err?.message || 'Öğrenci güncellenirken bir sorun oluştu.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#091426]/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-100 flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-[#0b1b36] to-[#0058be] p-6 text-white flex justify-between items-start shrink-0">
          <div className="flex items-center gap-4">
            <img
              src={student.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&q=80'}
              alt={student.full_name}
              className="w-14 h-14 rounded-2xl object-cover border-2 border-white/30 shadow-md"
            />
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-black text-white leading-tight">{student.full_name}</h3>
                <span className="px-2 py-0.5 rounded-md bg-white/20 text-white text-[10px] font-bold uppercase tracking-wider">
                  {student.grade_level.toUpperCase()}
                </span>
              </div>
              <p className="text-xs text-blue-100/90 mt-0.5">
                No: <strong className="text-white font-mono">{student.student_number || '2024-001'}</strong> | Danışman: <strong className="text-white">{student.assigned_coach_name}</strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition cursor-pointer"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="bg-slate-50 border-b border-slate-200 px-6 py-2 flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('info')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'info'
                ? 'bg-white text-[#0058be] shadow-xs border border-slate-200/80'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <span className="material-symbols-outlined text-base">person</span>
            Öğrenci & Akademik
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('parent')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'parent'
                ? 'bg-white text-[#0058be] shadow-xs border border-slate-200/80'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <span className="material-symbols-outlined text-base">family_restroom</span>
            Veli Bilgileri
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('finance')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'finance'
                ? 'bg-white text-[#0058be] shadow-xs border border-slate-200/80'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <span className="material-symbols-outlined text-base">account_balance_wallet</span>
            Sözleşme & Finans
          </button>
        </div>

        {/* Modal Body Form */}
        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-4">
          
          {/* TAB 1: STUDENT & ACADEMIC INFO */}
          {activeTab === 'info' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Adı ve Soyadı *
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={e => setFullName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-xs font-medium bg-slate-50/50"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Öğrenci Numarası
                  </label>
                  <input
                    type="text"
                    value={studentNumber}
                    onChange={e => setStudentNumber(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-xs font-mono bg-slate-50/50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Öğrenci Cep Telefonu
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    placeholder="05xx xxx xx xx"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-xs bg-slate-50/50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    E-posta Adresi
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="ogrenci@pusula.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-xs bg-slate-50/50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Sınıf / Sınav Grubu
                  </label>
                  <select
                    value={gradeLevel}
                    onChange={e => setGradeLevel(e.target.value as GradeLevel)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-xs font-bold bg-slate-50/50 cursor-pointer"
                  >
                    <option value="lgs">LGS (8. Sınıf)</option>
                    <option value="9">9. Sınıf</option>
                    <option value="10">10. Sınıf</option>
                    <option value="11">11. Sınıf</option>
                    <option value="12">12. Sınıf (YKS)</option>
                    <option value="yks">Mezun (YKS)</option>
                    <option value="kpss">KPSS Lisans / Önlisans</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Alanı / Branşı
                  </label>
                  <select
                    value={field}
                    onChange={e => setField(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-xs font-bold bg-slate-50/50 cursor-pointer"
                  >
                    <option value="sayisal">Sayısal (MF)</option>
                    <option value="esit_agirlik">Eşit Ağırlık (TM)</option>
                    <option value="sozel">Sözel (TS)</option>
                    <option value="dil">Yabancı Dil (YDT)</option>
                    <option value="lgs">LGS Genel</option>
                    <option value="kpss">KPSS Genel</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Mevcut Okulu
                  </label>
                  <input
                    type="text"
                    value={schoolName}
                    onChange={e => setSchoolName(e.target.value)}
                    placeholder="Örn: Atatürk Fen Lisesi"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-xs bg-slate-50/50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Hedef Bölüm / Üniversite
                  </label>
                  <input
                    type="text"
                    value={targetMajorOrSchool}
                    onChange={e => setTargetMajorOrSchool(e.target.value)}
                    placeholder="Örn: Hacettepe Tıp Fakültesi"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-xs bg-slate-50/50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Atanan Akademik Koç / Danışman
                </label>
                <select
                  value={assignedCoachId}
                  onChange={e => setAssignedCoachId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-xs font-bold bg-blue-50/50 text-[#0058be] cursor-pointer"
                >
                  {db.profiles.filter(p => p.role === 'admin' || p.role === 'coach').map(c => (
                    <option key={c.id} value={c.id}>
                      {c.full_name} ({c.role === 'admin' ? 'Yönetici' : 'Koç'})
                    </option>
                  ))}
                  {db.profiles.filter(p => p.role === 'admin' || p.role === 'coach').length === 0 && (
                    <option value="admin">Yönetici</option>
                  )}
                </select>
              </div>
            </div>
          )}

          {/* TAB 2: PARENT DETAILS */}
          {activeTab === 'parent' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="p-3.5 bg-blue-50/80 border border-blue-200 text-blue-900 rounded-2xl text-xs flex items-center gap-2.5">
                <span className="material-symbols-outlined text-blue-600 text-lg shrink-0">contact_phone</span>
                <span>Veliye SMS bildirimleri ve randevu hatırlatmaları buradaki bilgiler üzerinden iletilir.</span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Veli Adı ve Soyadı *
                </label>
                <input
                  type="text"
                  value={parentName}
                  onChange={e => setParentName(e.target.value)}
                  placeholder="Örn: Ahmet Yılmaz"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-xs font-medium bg-slate-50/50"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Veli Cep Telefonu *
                  </label>
                  <input
                    type="text"
                    value={parentPhone}
                    onChange={e => setParentPhone(e.target.value)}
                    placeholder="0544 123 4567"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-xs font-mono bg-slate-50/50"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Yakınlık Derecesi
                  </label>
                  <select
                    value={parentRelation}
                    onChange={e => setParentRelation(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-xs bg-slate-50/50 cursor-pointer"
                  >
                    <option value="Anne">Anne</option>
                    <option value="Baba">Baba</option>
                    <option value="Abla / Ağabey">Abla / Ağabey</option>
                    <option value="Vasi">Vasi</option>
                    <option value="Kendisi">Kendisi</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: FINANCIAL & CONTRACT SUMMARY */}
          {activeTab === 'finance' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-center">
                  <span className="text-[10px] font-bold uppercase text-slate-500 block mb-0.5">Toplam Tutar</span>
                  <span className="text-base font-black text-slate-900">₺{totalAmount.toLocaleString('tr-TR')}</span>
                </div>
                <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl text-center">
                  <span className="text-[10px] font-bold uppercase text-emerald-600 block mb-0.5">Ödenen</span>
                  <span className="text-base font-black text-emerald-700">₺{paidAmount.toLocaleString('tr-TR')}</span>
                </div>
                <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-center">
                  <span className="text-[10px] font-bold uppercase text-rose-600 block mb-0.5">Kalan Borç</span>
                  <span className="text-base font-black text-rose-700">₺{remainingDebt.toLocaleString('tr-TR')}</span>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-700 mb-2">Taksit Planı ({studentInstallments.length} Taksit)</h4>
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                  {studentInstallments.map((inst, idx) => (
                    <div
                      key={inst.id || idx}
                      className={`p-2.5 rounded-xl border flex items-center justify-between text-xs ${
                        inst.is_paid
                          ? 'bg-emerald-50/60 border-emerald-200 text-emerald-900'
                          : new Date(inst.due_date) < new Date()
                          ? 'bg-rose-50/60 border-rose-200 text-rose-900 font-semibold'
                          : 'bg-white border-slate-200 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-slate-200 flex items-center justify-center text-[10px] font-bold">
                          {inst.installment_number || idx + 1}
                        </span>
                        <span>Vade: {new Date(inst.due_date).toLocaleDateString('tr-TR')}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold font-mono">₺{inst.amount.toLocaleString('tr-TR')}</span>
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          inst.is_paid ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700'
                        }`}>
                          {inst.is_paid ? 'Ödendi' : 'Bekliyor'}
                        </span>
                      </div>
                    </div>
                  ))}
                  {studentInstallments.length === 0 && (
                    <p className="text-xs text-slate-400 py-3 text-center">Bu öğrenciye ait kayıtlı taksit planı bulunamadı.</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Footer Action Buttons */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
            >
              Vazgeç
            </button>

            <button
              type="submit"
              disabled={isSaving}
              className="px-6 py-2.5 bg-[#0058be] hover:bg-[#00479e] disabled:opacity-60 text-white rounded-xl text-xs font-bold transition shadow-sm hover:shadow flex items-center gap-1.5 cursor-pointer"
            >
              {isSaving ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Kaydediliyor...</span>
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-base">save</span>
                  <span>Değişiklikleri Kaydet</span>
                </>
              )}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
