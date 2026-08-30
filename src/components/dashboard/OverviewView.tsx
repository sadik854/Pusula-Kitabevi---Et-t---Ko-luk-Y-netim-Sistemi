import React, { useState } from 'react';
import { db } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { Student } from '../../types';
import { StudentDetailAnalysisModal } from './StudentDetailAnalysisModal';

interface OverviewViewProps {
  setActiveTab: (tab: string) => void;
  onOpenNewStudentModal?: () => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({ setActiveTab }) => {
  const { currentUser } = useAuth();
  const [selectedStudentForModal, setSelectedStudentForModal] = useState<Student | null>(null);

  const totalStudents = db.students.length;
  const activeStudents = db.students.filter(s => s.status === 'active').length;
  
  // Today attendance
  const today = '2025-02-28';
  const todayAtt = db.attendance.filter(a => a.date === today);
  const presentCount = todayAtt.filter(a => a.status === 'present').length;
  const absentCount = todayAtt.filter(a => a.status === 'absent').length;
  const excusedCount = todayAtt.filter(a => a.status === 'excused').length;

  // Overdue installments
  const overdueInstallments = db.installments.filter(i => i.status === 'overdue');
  const overdueTotal = overdueInstallments.reduce((acc, i) => acc + i.amount, 0);

  // Latest exam
  const latestExam = db.exams[0];
  const examResults = db.examResults.filter(r => r.exam_id === latestExam?.id).sort((a, b) => b.net_score - a.net_score);

  return (
    <div className="space-y-6">
      
      {/* Welcome Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-[#091426] to-[#0058be] text-white p-7 shadow-lg shadow-blue-900/10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden">
        <div className="space-y-2 z-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-xs font-semibold text-blue-200">
            <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
            Sistem Aktif & Senkronize
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Hoş Geldiniz, {currentUser?.full_name} 👋
          </h1>
          <p className="text-xs sm:text-sm text-blue-100/80 max-w-xl">
            Bugün planlanan 6 birebir koçluk seansı ve 1 genel deneme sınavı analizi bulunmaktadır.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 z-10">
          <button
            onClick={() => setActiveTab('students')}
            className="px-3.5 py-2 bg-white text-[#091426] hover:bg-slate-100 rounded-xl font-bold text-xs transition shadow flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-base text-[#0058be]">group</span>
            Öğrenci Yönetimi
          </button>
          <button
            onClick={() => setActiveTab('etut')}
            className="px-3.5 py-2 bg-indigo-500/30 hover:bg-indigo-500/40 text-white rounded-xl font-bold text-xs transition border border-white/20 flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-base">event_available</span>
            Etüt & Randevular
          </button>
          <button
            onClick={() => setActiveTab('attendance')}
            className="px-3.5 py-2 bg-blue-500/30 hover:bg-blue-500/40 text-white rounded-xl font-bold text-xs transition border border-white/20 flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-base">fact_check</span>
            Yoklama Al
          </button>
        </div>
      </div>

      {/* KPI Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Metric 1 */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Toplam Öğrenci</span>
            <div className="text-2xl font-black text-[#091426] mt-1">{totalStudents}</div>
            <span className="text-[10px] font-semibold text-emerald-600 flex items-center gap-1 mt-0.5">
              <span className="material-symbols-outlined text-xs">arrow_upward</span>
              {activeStudents} Aktif Koçluk Alan
            </span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#0058be] flex items-center justify-center">
            <span className="material-symbols-outlined text-2xl">school</span>
          </div>
        </div>

        {/* Metric 2 */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Bugünkü Yoklama</span>
            <div className="text-2xl font-black text-[#091426] mt-1">
              {presentCount} / {presentCount + absentCount + excusedCount}
            </div>
            <span className="text-[10px] font-semibold text-blue-600 flex items-center gap-1 mt-0.5">
              {absentCount > 0 ? `⚠️ ${absentCount} Devamsız (SMS Gönderildi)` : 'Tüm öğrenciler merkezde'}
            </span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <span className="material-symbols-outlined text-2xl">how_to_reg</span>
          </div>
        </div>

        {/* Metric 3 */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Geciken Taksitler</span>
            <div className="text-2xl font-black text-rose-600 mt-1">
              {overdueTotal.toLocaleString('tr-TR')} ₺
            </div>
            <span className="text-[10px] font-semibold text-rose-500 flex items-center gap-1 mt-0.5">
              {overdueInstallments.length} Veli aranmayı bekliyor
            </span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <span className="material-symbols-outlined text-2xl">warning</span>
          </div>
        </div>

        {/* Metric 4 */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Haftalık Ödev Hedefi</span>
            <div className="text-2xl font-black text-[#091426] mt-1">320 / 450</div>
            <span className="text-[10px] font-semibold text-purple-600 flex items-center gap-1 mt-0.5">
              %71 Tamamlanma Oranı
            </span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center">
            <span className="material-symbols-outlined text-2xl">task_alt</span>
          </div>
        </div>

      </div>

      {/* Main Grid: Weekly Schedule + Exam Leaders */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left 7 Cols: Haftalık Koçluk Seansları */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex justify-between items-center pb-2 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-extrabold text-[#091426]">Haftalık Koçluk & Görüşme Ajandası</h3>
              <p className="text-xs text-slate-400">Bugün ve bu haftaya ait 1:1 öğrenci seansları</p>
            </div>
            <button
              onClick={() => setActiveTab('coaching')}
              className="text-xs text-[#0058be] font-bold hover:underline flex items-center gap-1"
            >
              Koçluk Modülüne Git
              <span className="material-symbols-outlined text-sm">arrow_forward</span>
            </button>
          </div>

          <div className="space-y-2.5">
            {db.students.map((stu, i) => (
              <div
                key={stu.id}
                onClick={() => setSelectedStudentForModal(stu)}
                className="p-3.5 rounded-2xl bg-[#f8f9ff] border border-slate-100 flex items-center justify-between hover:border-blue-300 hover:bg-blue-50/40 transition cursor-pointer group"
                title="Gelişim ve Net Analizini İncele"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={stu.avatar_url}
                    alt={stu.full_name}
                    className="w-10 h-10 rounded-full object-cover border border-slate-200 group-hover:border-blue-400 transition"
                  />
                  <div>
                    <h4 className="text-xs font-bold text-[#091426] flex items-center gap-2 group-hover:text-[#0058be] transition">
                      {stu.full_name}
                      <span className="px-2 py-0.5 rounded-md bg-blue-100 text-[#0058be] text-[10px] font-extrabold uppercase">
                        {stu.grade_level.toUpperCase()} - {stu.field}
                      </span>
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Koç: <span className="font-semibold text-slate-700">{stu.assigned_coach_name}</span> | Hedef: {stu.target_major_or_school}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-xs font-bold text-[#0058be] block">
                    {i === 0 ? 'Bugün 14:00' : i === 1 ? 'Yarın 10:30' : 'Çarşamba 16:00'}
                  </span>
                  <span className="text-[10px] text-slate-400">Etüt Odası 3B</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right 5 Cols: Son Deneme Sınavı Liderleri */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex justify-between items-center pb-2 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-extrabold text-[#091426]">Son Deneme Lider Tablosu</h3>
              <p className="text-xs text-slate-400">{latestExam?.title}</p>
            </div>
            <button
              onClick={() => setActiveTab('exams')}
              className="text-xs text-[#0058be] font-bold hover:underline"
            >
              Tüm Liste
            </button>
          </div>

          <div className="space-y-3">
            {examResults.slice(0, 4).map((res, index) => {
              const stu = db.students.find(s => s.id === res.student_id);
              return (
                <div 
                  key={res.id} 
                  onClick={() => {
                    if (stu) setSelectedStudentForModal(stu);
                  }}
                  className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-100 hover:border-blue-300 hover:bg-blue-50/40 transition cursor-pointer group"
                  title="Öğrencinin Net Yükselişini İncele"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-7 h-7 rounded-xl flex items-center justify-center font-black text-xs ${
                      index === 0 ? 'bg-amber-100 text-amber-800' :
                      index === 1 ? 'bg-slate-200 text-slate-700' :
                      index === 2 ? 'bg-amber-800/10 text-amber-900' : 'bg-slate-100 text-slate-500'
                    }`}>
                      {index + 1}
                    </div>
                    <div>
                      <h5 className="text-xs font-bold text-slate-800 group-hover:text-[#0058be] transition">{res.student_name}</h5>
                      <span className="text-[10px] text-slate-400">No: {res.student_number}</span>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-xs font-black text-[#0058be]">{res.net_score} NET</div>
                    <span className="text-[10px] text-slate-500">{res.total_score} Puan</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-2">
            <button
              onClick={() => setActiveTab('finance')}
              className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#091426] text-xs font-bold transition flex items-center justify-center gap-1.5"
            >
              <span className="material-symbols-outlined text-base">phone_in_talk</span>
              Geciken Veli Görüşmelerini Başlat ({overdueInstallments.length})
            </button>
          </div>
        </div>

      </div>

      {/* Student Detail & Net Analysis Modal */}
      {selectedStudentForModal && (
        <StudentDetailAnalysisModal
          student={selectedStudentForModal}
          onClose={() => setSelectedStudentForModal(null)}
        />
      )}

    </div>
  );
};
