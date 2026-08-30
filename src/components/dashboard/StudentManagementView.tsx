import React, { useState } from 'react';
import { db } from '../../lib/supabase';
import { Student, GradeLevel, AcademicField } from '../../types';
import { showToast } from '../common/ToastContainer';
import { StudentProfileModal } from './StudentProfileModal';

interface StudentManagementViewProps {
  isModalOpen?: boolean;
  setIsModalOpen?: (open: boolean) => void;
}

export const StudentManagementView: React.FC<StudentManagementViewProps> = ({ 
  isModalOpen: externalIsModalOpen, 
  setIsModalOpen: externalSetIsModalOpen 
}) => {
  const [internalModalOpen, setInternalModalOpen] = useState(false);
  const isModalOpen = externalIsModalOpen !== undefined ? externalIsModalOpen : internalModalOpen;
  const setIsModalOpen = externalSetIsModalOpen || setInternalModalOpen;

  const [selectedGrade, setSelectedGrade] = useState<string>('all');
  const [selectedCoachFilter, setSelectedCoachFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudentDetail, setSelectedStudentDetail] = useState<Student | null>(null);

  // Wizard State
  const defaultCoachId = db.profiles.find(p => p.role === 'coach' || p.role === 'admin')?.id || 'admin';

  const [wizardStep, setWizardStep] = useState<number>(1);
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    studentNumber: '',
    gradeLevel: 'yks' as GradeLevel,
    field: 'sayisal' as AcademicField,
    schoolName: '',
    targetMajorOrSchool: '',
    assignedCoachId: defaultCoachId,
    parentName: '',
    parentPhone: '',
    contractAmount: 45000,
    discountAmount: 0,
    downPayment: 9000,
    installmentCount: 6
  });

  const students = db.students;

  // Filter students
  const filteredStudents = students.filter(s => {
    const matchesGrade = selectedGrade === 'all' || s.grade_level === selectedGrade;
    const matchesCoach = selectedCoachFilter === 'all' || s.assigned_coach_id === selectedCoachFilter;
    const matchesSearch = s.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          s.student_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          s.school_name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesGrade && matchesCoach && matchesSearch;
  });

  const handleCoachChange = (studentId: string, newCoachId: string, e: React.ChangeEvent<HTMLSelectElement>) => {
    e.stopPropagation();
    db.updateStudentCoach(studentId, newCoachId);
    const coach = db.profiles.find(p => p.id === newCoachId);
    showToast('Koç Güncellendi', `Öğrencinin akademik koçu ${coach?.full_name || 'Yönetici'} olarak güncellendi.`, 'success');
  };

  const handleNextStep = () => {
    if (wizardStep === 1) {
      if (!formData.fullName.trim()) {
        showToast('Eksik Bilgi', 'Lütfen öğrenci ad soyadını giriniz.', 'error');
        return;
      }
      if (!formData.phone.trim()) {
        showToast('Eksik Bilgi', 'Lütfen öğrenci telefon numarasını giriniz.', 'error');
        return;
      }
      setWizardStep(2);
    } else if (wizardStep === 2) {
      if (!formData.parentName.trim()) {
        showToast('Eksik Bilgi', 'Lütfen veli ad soyadını giriniz.', 'error');
        return;
      }
      if (!formData.parentPhone.trim()) {
        showToast('Eksik Bilgi', 'Lütfen veli telefon numarasını giriniz.', 'error');
        return;
      }
      setWizardStep(3);
    }
  };

  const handleCreateStudent = (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (!formData.fullName.trim()) {
      showToast('Eksik Bilgi', 'Lütfen öğrenci ad soyadını giriniz.', 'error');
      setWizardStep(1);
      return;
    }
    if (!formData.phone.trim()) {
      showToast('Eksik Bilgi', 'Lütfen öğrenci telefon numarasını giriniz.', 'error');
      setWizardStep(1);
      return;
    }
    if (!formData.parentName.trim()) {
      showToast('Eksik Bilgi', 'Lütfen veli adını giriniz.', 'error');
      setWizardStep(2);
      return;
    }
    if (!formData.parentPhone.trim()) {
      showToast('Eksik Bilgi', 'Lütfen veli telefonunu giriniz.', 'error');
      setWizardStep(2);
      return;
    }

    const finalCoachId = formData.assignedCoachId || defaultCoachId;

    db.addStudent({
      studentNumber: formData.studentNumber || `2024-0${students.length + 41}`,
      fullName: formData.fullName.trim(),
      email: formData.email.trim() || `${formData.fullName.toLowerCase().replace(/\s+/g, '.')}@ogrenci.edu`,
      phone: formData.phone.trim(),
      gradeLevel: formData.gradeLevel,
      field: formData.field,
      schoolName: formData.schoolName.trim() || 'Anadolu Lisesi',
      parentName: formData.parentName.trim(),
      parentPhone: formData.parentPhone.trim(),
      assignedCoachId: finalCoachId,
      targetMajorOrSchool: formData.targetMajorOrSchool.trim() || 'Üniversite Hedefi',
      contractAmount: Number(formData.contractAmount) || 0,
      discountAmount: Number(formData.discountAmount) || 0,
      downPayment: Number(formData.downPayment) || 0,
      installmentCount: Number(formData.installmentCount) || 1
    });

    showToast('Öğrenci Kaydedildi', `${formData.fullName} ve taksit planı sisteme başarıyla eklendi.`, 'success');
    setIsModalOpen(false);
    setWizardStep(1);
    setFormData({
      fullName: '',
      email: '',
      phone: '',
      studentNumber: '',
      gradeLevel: 'yks',
      field: 'sayisal',
      schoolName: '',
      targetMajorOrSchool: '',
      assignedCoachId: defaultCoachId,
      parentName: '',
      parentPhone: '',
      contractAmount: 45000,
      discountAmount: 0,
      downPayment: 9000,
      installmentCount: 6
    });
  };

  const handleDelete = (studentId: string, studentName: string) => {
    if (window.confirm(`${studentName} adlı öğrenciyi ve tüm ilişkili kayıtlarını silmek istediğinize emin misiniz?`)) {
      db.deleteStudent(studentId);
      showToast('Öğrenci Silindi', `${studentName} sistemden kaldırıldı.`, 'info');
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header Controls & Filter Bar */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
        
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="relative w-full sm:w-80">
            <span className="material-symbols-outlined absolute left-3.5 top-2.5 text-slate-400 text-lg">search</span>
            <input
              type="text"
              placeholder="Öğrenci adı, no veya okul ara..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0058be] text-xs"
            />
          </div>

          <button
            onClick={() => setIsModalOpen(true)}
            className="w-full sm:w-auto px-4 py-2.5 bg-[#0058be] hover:bg-[#00479e] text-white rounded-xl font-bold text-xs transition shadow flex items-center justify-center gap-1.5"
          >
            <span className="material-symbols-outlined text-base">person_add</span>
            Yeni Öğrenci Kaydet
          </button>
        </div>

        {/* Filter Rows: Coach & Grade Chips */}
        <div className="space-y-2.5 pt-2 border-t border-slate-100">
          
          {/* Coach Filter Chips */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider shrink-0 flex items-center gap-1">
              <span className="material-symbols-outlined text-sm">psychology</span>
              Koç Filtresi:
            </span>
            <button
              onClick={() => setSelectedCoachFilter('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition shrink-0 flex items-center gap-1.5 ${
                selectedCoachFilter === 'all'
                  ? 'bg-[#0058be] text-white shadow-xs'
                  : 'bg-blue-50/70 text-blue-900 hover:bg-blue-100'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${selectedCoachFilter === 'all' ? 'bg-white' : 'bg-blue-500'}`}></span>
              Tüm Yöneticiler & Koçlar
            </button>
            {db.profiles.filter(p => p.role === 'admin' || p.role === 'coach').map(chip => (
              <button
                key={chip.id}
                onClick={() => setSelectedCoachFilter(chip.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition shrink-0 flex items-center gap-1.5 ${
                  selectedCoachFilter === chip.id
                    ? 'bg-[#0058be] text-white shadow-xs'
                    : 'bg-blue-50/70 text-blue-900 hover:bg-blue-100'
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${selectedCoachFilter === chip.id ? 'bg-white' : 'bg-blue-500'}`}></span>
                {chip.full_name} ({chip.role === 'admin' ? 'Yönetici' : 'Koç'})
              </button>
            ))}
          </div>

          {/* Grade Chips (Horizontally scrollable on mobile) */}
          <div className="flex overflow-x-auto no-scrollbar items-center gap-1.5 max-w-full">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider shrink-0 mr-1">
              Sınıf:
            </span>
            {[
              { id: 'all', label: 'Tümü' },
              { id: 'lgs', label: 'LGS (8. Sınıf)' },
              { id: '9', label: '9. Sınıf' },
              { id: '10', label: '10. Sınıf' },
              { id: '11', label: '11. Sınıf' },
              { id: '12', label: '12. Sınıf' },
              { id: 'yks', label: 'YKS / Mezun' },
              { id: 'kpss', label: 'KPSS' },
            ].map(chip => (
              <button
                key={chip.id}
                onClick={() => setSelectedGrade(chip.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition shrink-0 ${
                  selectedGrade === chip.id
                    ? 'bg-[#091426] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>

        {/* Shared Visibility Information Callout */}
        <div className="bg-emerald-50/80 border border-emerald-200/70 rounded-2xl p-3 flex items-center gap-2.5 text-xs text-emerald-900">
          <span className="material-symbols-outlined text-emerald-600 text-lg shrink-0">verified_user</span>
          <span>
            <strong>Pusula Kitabevi Ortak Öğrenci Havuzu:</strong> Yetkili yöneticiler ve koçlar tüm öğrencilerin ders gelişimini, kaynaklarını ve netlerini inceleyebilir ve koç atamalarını güncelleyebilir.
          </span>
        </div>

      </div>

      {/* Student List Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex justify-between items-center">
          <h3 className="text-sm font-extrabold text-[#091426]">
            Kayıtlı Öğrenci Listesi ({filteredStudents.length})
          </h3>
          <span className="text-xs text-slate-400">Canlı Veri Senkronizasyonu Aktif</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#f8f9ff] text-slate-500 font-bold uppercase tracking-wider text-[10px] border-b border-slate-100">
              <tr>
                <th className="py-3 px-5">Öğrenci</th>
                <th className="py-3 px-4">Sınıf & Alan</th>
                <th className="py-3 px-4">Okul & Hedef</th>
                <th className="py-3 px-4">Veli İletişim</th>
                <th className="py-3 px-4">Atanan Koç (Öğretmen)</th>
                <th className="py-3 px-4">Taksit Durumu</th>
                <th className="py-3 px-4 text-right">İşlemler</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStudents.map(student => {
                const stuInstallments = db.installments.filter(i => i.student_id === student.id);
                const hasOverdue = stuInstallments.some(i => i.status === 'overdue');
                const allPaid = stuInstallments.length > 0 && stuInstallments.every(i => i.status === 'paid');

                return (
                  <tr 
                    key={student.id} 
                    onClick={() => setSelectedStudentDetail(student)}
                    className="hover:bg-blue-50/50 transition cursor-pointer"
                  >
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        <img
                          src={student.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80'}
                          alt={student.full_name}
                          className="w-9 h-9 rounded-full object-cover border border-slate-200"
                        />
                        <div>
                          <span className="font-bold text-[#091426] block leading-tight">{student.full_name}</span>
                          <span className="text-[10px] text-blue-600 font-mono flex items-center gap-0.5">
                            <span className="material-symbols-outlined text-[11px]">smartphone</span>
                            {student.phone || student.parent_phone}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-[#0058be] font-bold text-[11px] uppercase">
                        {student.grade_level.toUpperCase()} - {student.field}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="text-slate-700 font-medium block truncate max-w-xs">{student.school_name}</span>
                      <span className="text-[10px] text-slate-400 block truncate max-w-xs">🎯 {student.target_major_or_school}</span>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-slate-700 block">{student.parent_name}</span>
                      <span className="text-[10px] text-blue-600 font-mono flex items-center gap-0.5">
                        <span className="material-symbols-outlined text-xs">phone</span>
                        {student.parent_phone}
                      </span>
                    </td>

                    <td className="py-3.5 px-4" onClick={e => e.stopPropagation()}>
                      <div className="relative inline-block">
                        <select
                          value={student.assigned_coach_id}
                          onChange={e => handleCoachChange(student.id, e.target.value, e)}
                          title="Öğrencinin Koçunu Değiştir"
                          className="bg-white border border-slate-200 hover:border-blue-400 text-xs font-bold rounded-xl px-2.5 py-1.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0058be] cursor-pointer shadow-2xs"
                        >
                          {db.profiles.filter(p => p.role === 'admin' || p.role === 'coach').map(c => (
                            <option key={c.id} value={c.id}>{c.full_name} ({c.role === 'admin' ? 'Yönetici' : 'Koç'})</option>
                          ))}
                          {db.profiles.filter(p => p.role === 'admin' || p.role === 'coach').length === 0 && (
                            <option value="admin">Yönetici</option>
                          )}
                        </select>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      {hasOverdue ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 font-bold text-[10px] border border-rose-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-600"></span> Gecikmede
                        </span>
                      ) : allPaid ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-bold text-[10px] border border-emerald-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span> Ödendi
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-bold text-[10px]">
                          Düzenli
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-right" onClick={e => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setSelectedStudentDetail(student)}
                          title="Öğrenci Profilini ve Bilgilerini Düzenle"
                          className="px-2.5 py-1.5 rounded-xl bg-blue-50 hover:bg-[#0058be] hover:text-white border border-blue-200 text-[#0058be] text-xs font-bold transition flex items-center gap-1 shadow-2xs cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-sm">edit_note</span>
                          <span className="hidden sm:inline">Profili Düzenle</span>
                        </button>
                        <button
                          onClick={() => handleDelete(student.id, student.full_name)}
                          title="Öğrenci Kaydını Kalıcı Olarak Sil"
                          className="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-600 hover:text-white border border-rose-200 text-rose-700 text-xs font-bold transition flex items-center gap-1 shadow-xs cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-sm">person_remove</span>
                          <span className="hidden lg:inline">Öğrenciyi Sil</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3-Step Registration Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#091426]/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-100 flex flex-col max-h-[90vh]">
            
            {/* Modal Header */}
            <div className="bg-[#091426] p-6 text-white flex justify-between items-center">
              <div>
                <h3 className="text-lg font-bold">Yeni Öğrenci & Sözleşme Kaydı</h3>
                <p className="text-xs text-blue-200/80">3 Adımda eksiksiz profil ve taksit oluşturma</p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-full"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            {/* Stepper Progress */}
            <div className="px-6 pt-4 pb-2 border-b border-slate-100 flex justify-between items-center">
              {[
                { step: 1, label: '1. Öğrenci Bilgileri' },
                { step: 2, label: '2. Veli & İletişim' },
                { step: 3, label: '3. Muhasebe & Taksit' },
              ].map(s => (
                <div key={s.step} className="flex items-center gap-2">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                    wizardStep === s.step ? 'bg-[#0058be] text-white' : wizardStep > s.step ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-500'
                  }`}>
                    {wizardStep > s.step ? '✓' : s.step}
                  </div>
                  <span className={`text-xs font-bold hidden sm:inline ${wizardStep === s.step ? 'text-[#091426]' : 'text-slate-400'}`}>
                    {s.label}
                  </span>
                </div>
              ))}
            </div>

            {/* Step Body */}
            <form onSubmit={handleCreateStudent} className="p-6 overflow-y-auto space-y-4 flex-1">
              
              {/* STEP 1 */}
              {wizardStep === 1 && (
                <div className="space-y-4 animate-in fade-in">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Öğrenci Adı Soyadı *</label>
                      <input
                        type="text"
                        required
                        placeholder="Örn: Caner Korkmaz"
                        value={formData.fullName}
                        onChange={e => setFormData({ ...formData, fullName: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#0058be] text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Öğrenci Telefon No * (Giriş için kullanılacaktır)
                      </label>
                      <div className="relative">
                        <span className="material-symbols-outlined absolute left-3 top-2.5 text-slate-400 text-base">phone_iphone</span>
                        <input
                          type="tel"
                          required
                          placeholder="0544 987 6543"
                          value={formData.phone}
                          onChange={e => setFormData({ ...formData, phone: e.target.value })}
                          className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#0058be] text-xs font-medium"
                        />
                      </div>
                      <p className="text-[10px] text-blue-600 mt-1">Öğrenci sisteme doğrudan bu telefonla giriş yapabilir.</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Sınıf Düzeyi</label>
                      <select
                        value={formData.gradeLevel}
                        onChange={e => setFormData({ ...formData, gradeLevel: e.target.value as any })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#0058be] text-xs bg-white font-medium"
                      >
                        <option value="lgs">LGS (8. Sınıf)</option>
                        <option value="9">9. Sınıf</option>
                        <option value="10">10. Sınıf</option>
                        <option value="11">11. Sınıf</option>
                        <option value="12">12. Sınıf</option>
                        <option value="yks">YKS / Mezun</option>
                        <option value="kpss">KPSS</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Akademik Alan</label>
                      <select
                        value={formData.field}
                        onChange={e => setFormData({ ...formData, field: e.target.value as any })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#0058be] text-xs bg-white"
                      >
                        <option value="sayisal">Sayısal (MF)</option>
                        <option value="esit_agirlik">Eşit Ağırlık (TM)</option>
                        <option value="sozel">Sözel (TS)</option>
                        <option value="dil">Yabancı Dil</option>
                        <option value="lgs">LGS</option>
                        <option value="kpss">KPSS</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Mevcut Okulu</label>
                      <input
                        type="text"
                        placeholder="Örn: Kadıköy Anadolu Lisesi"
                        value={formData.schoolName}
                        onChange={e => setFormData({ ...formData, schoolName: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#0058be] text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Hedef Üniversite / Lise / Bölüm</label>
                      <input
                        type="text"
                        placeholder="Örn: ODTÜ Elektrik Elektronik"
                        value={formData.targetMajorOrSchool}
                        onChange={e => setFormData({ ...formData, targetMajorOrSchool: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#0058be] text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Atanan Yönetici</label>
                    <select
                      value={formData.assignedCoachId}
                      onChange={e => setFormData({ ...formData, assignedCoachId: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#0058be] text-xs bg-white font-medium"
                    >
                      {db.profiles.filter(p => p.role === 'coach' || p.role === 'admin').map(c => (
                        <option key={c.id} value={c.id}>{c.full_name} (Yönetici)</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {/* STEP 2 */}
              {wizardStep === 2 && (
                <div className="space-y-4 animate-in fade-in">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Veli Adı Soyadı (ve Yakınlığı) *</label>
                    <input
                      type="text"
                      required
                      placeholder="Örn: Zerrin Korkmaz (Anne)"
                      value={formData.parentName}
                      onChange={e => setFormData({ ...formData, parentName: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#0058be] text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Veli İletişim Telefonu (Bilgilendirmeler İçin) *</label>
                    <input
                      type="tel"
                      required
                      placeholder="0532 123 4567"
                      value={formData.parentPhone}
                      onChange={e => setFormData({ ...formData, parentPhone: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#0058be] text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Öğrenci / Veli E-posta Adresi (Bildirimler İçin)</label>
                    <input
                      type="email"
                      placeholder="ogrenci@pusula.com"
                      value={formData.email}
                      onChange={e => setFormData({ ...formData, email: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#0058be] text-xs"
                    />
                  </div>
                </div>
              )}

              {/* STEP 3 */}
              {wizardStep === 3 && (
                <div className="space-y-4 animate-in fade-in">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Sözleşme Tutarı (₺)</label>
                      <input
                        type="number"
                        value={formData.contractAmount}
                        onChange={e => setFormData({ ...formData, contractAmount: Number(e.target.value) })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#0058be] text-xs font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">İndirim Tutarı (₺)</label>
                      <input
                        type="number"
                        value={formData.discountAmount}
                        onChange={e => setFormData({ ...formData, discountAmount: Number(e.target.value) })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#0058be] text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Peşinat (₺)</label>
                      <input
                        type="number"
                        value={formData.downPayment}
                        onChange={e => setFormData({ ...formData, downPayment: Number(e.target.value) })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#0058be] text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Taksit Sayısı (Ay)</label>
                      <select
                        value={formData.installmentCount}
                        onChange={e => setFormData({ ...formData, installmentCount: Number(e.target.value) })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#0058be] text-xs bg-white"
                      >
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12].map(n => (
                          <option key={n} value={n}>{n} Taksit</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Summary Box */}
                  <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200/60 text-xs space-y-1.5">
                    <div className="flex justify-between font-semibold text-slate-700">
                      <span>Net Sözleşme Bedeli:</span>
                      <span className="font-bold text-[#091426]">
                        {(formData.contractAmount - formData.discountAmount).toLocaleString('tr-TR')} ₺
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Aylık Taksit Tutarı:</span>
                      <span className="font-bold text-[#0058be]">
                        {Math.round((formData.contractAmount - formData.discountAmount - formData.downPayment) / formData.installmentCount).toLocaleString('tr-TR')} ₺ / ay
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Step Navigation Buttons */}
              <div className="pt-4 border-t border-slate-100 flex justify-between items-center">
                {wizardStep > 1 ? (
                  <button
                    type="button"
                    onClick={() => setWizardStep(wizardStep - 1)}
                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition"
                  >
                    Geri
                  </button>
                ) : <div />}

                {wizardStep < 3 ? (
                  <button
                    type="button"
                    onClick={handleNextStep}
                    className="px-5 py-2.5 rounded-xl bg-[#0058be] hover:bg-[#00479e] text-white text-xs font-bold transition flex items-center gap-1 cursor-pointer shadow"
                  >
                    İleri
                    <span className="material-symbols-outlined text-sm">arrow_forward</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleCreateStudent()}
                    className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow flex items-center gap-1.5 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-base">check_circle</span>
                    Kaydı Tamamla & Taksitleri Oluştur
                  </button>
                )}
              </div>

            </form>

          </div>
        </div>
      )}

      {/* Student Profile & Edit Modal */}
      {selectedStudentDetail && (
        <StudentProfileModal
          student={selectedStudentDetail}
          onClose={() => setSelectedStudentDetail(null)}
        />
      )}

    </div>
  );
};
