import React, { useState, useMemo } from 'react';
import { db } from '../../lib/supabase';
import { Student, ExamResult, Assignment, AssignmentStatus } from '../../types';
import { showToast } from '../common/ToastContainer';
import confetti from 'canvas-confetti';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  AreaChart,
  Area
} from 'recharts';

interface StudentDetailAnalysisModalProps {
  student: Student;
  onClose: () => void;
  onAssignNewHomework?: (studentId: string) => void;
}

export const StudentDetailAnalysisModal: React.FC<StudentDetailAnalysisModalProps> = ({
  student,
  onClose,
  onAssignNewHomework
}) => {
  const [activeTab, setActiveTab] = useState<'trends' | 'exams' | 'assignments' | 'books_attendance' | 'quick_sms'>('trends');
  const [examTypeFilter, setExamTypeFilter] = useState<'all' | 'tyt' | 'ayt' | 'lgs'>('all');
  const [assignmentFilter, setAssignmentFilter] = useState<'all' | 'completed' | 'pending' | 'incomplete'>('all');
  const [assignmentSearch, setAssignmentSearch] = useState('');
  const [expandedExamId, setExpandedExamId] = useState<string | null>(null);
  const [expandedBookId, setExpandedBookId] = useState<string | null>(null);
  const [showPrintReport, setShowPrintReport] = useState(false);
  const [customSmsText, setCustomSmsText] = useState('');

  // 1. Gather all data for this student
  const studentResults = useMemo(() => {
    return db.examResults
      .filter(r => r.student_id === student.id)
      .map(r => {
        const exam = db.exams.find(e => e.id === r.exam_id);
        return {
          ...r,
          exam_title: exam?.title || 'Deneme Sınavı',
          exam_date: exam?.date || '2025-01-01',
          exam_type: exam?.exam_type || 'tyt'
        };
      })
      .sort((a, b) => new Date(a.exam_date).getTime() - new Date(b.exam_date).getTime());
  }, [student.id, db.examResults, db.exams]);

  const studentAssignments = useMemo(() => {
    return db.assignments.filter(a => a.student_id === student.id);
  }, [student.id, db.assignments]);

  const studentBooks = useMemo(() => {
    return db.studentBooks.filter(sb => sb.student_id === student.id);
  }, [student.id, db.studentBooks]);

  const studentAttendance = useMemo(() => {
    return db.attendance.filter(att => att.student_id === student.id);
  }, [student.id, db.attendance]);

  // 2. Metrics & Net Increase Calculations
  const tytResults = useMemo(() => studentResults.filter(r => r.exam_type === 'tyt'), [studentResults]);
  const aytResults = useMemo(() => studentResults.filter(r => r.exam_type === 'ayt'), [studentResults]);

  const latestTYT = tytResults.length > 0 ? tytResults[tytResults.length - 1] : null;
  const initialTYT = tytResults.length > 0 ? tytResults[0] : null;
  const tytNetIncrease = latestTYT && initialTYT ? Number((latestTYT.net_score - initialTYT.net_score).toFixed(2)) : 0;

  const latestAYT = aytResults.length > 0 ? aytResults[aytResults.length - 1] : null;
  const initialAYT = aytResults.length > 0 ? aytResults[0] : null;
  const aytNetIncrease = latestAYT && initialAYT ? Number((latestAYT.net_score - initialAYT.net_score).toFixed(2)) : 0;

  // Completed / Pending assignments calculation
  const completedAssignmentsCount = studentAssignments.filter(a => a.status === 'completed').length;
  const pendingAssignmentsCount = studentAssignments.filter(a => a.status === 'pending').length;
  const incompleteAssignmentsCount = studentAssignments.filter(a => a.status === 'incomplete').length;
  const homeworkSuccessRate = studentAssignments.length > 0 
    ? Math.round((completedAssignmentsCount / studentAssignments.length) * 100) 
    : 100;

  // 3. Chart Data Formatting
  const progressionChartData = useMemo(() => {
    return studentResults.map(r => {
      const dateFormatted = new Date(r.exam_date).toLocaleDateString('tr-TR', { month: 'short', day: 'numeric' });
      return {
        date: dateFormatted,
        examName: r.exam_title,
        fullDate: r.exam_date,
        type: r.exam_type.toUpperCase(),
        tytNet: r.exam_type === 'tyt' ? r.net_score : (r.tyt_net || null),
        aytNet: r.exam_type === 'ayt' ? (r.ayt_say_net || r.net_score) : (r.ayt_say_net || null),
        targetNet: 105,
        totalScore: r.total_score,
        matNet: r.scores?.mat_t ? Number((r.scores.mat_t - (r.scores.mat_f || 0) * 0.25).toFixed(1)) : null,
        trNet: r.scores?.tr_t ? Number((r.scores.tr_t - (r.scores.tr_f || 0) * 0.25).toFixed(1)) : null,
        fenNet: r.scores?.fen_t ? Number((r.scores.fen_t - (r.scores.fen_f || 0) * 0.25).toFixed(1)) : null,
        aytMatNet: r.scores?.ayt_mat_t ? Number((r.scores.ayt_mat_t - (r.scores.ayt_mat_f || 0) * 0.25).toFixed(1)) : null,
      };
    });
  }, [studentResults]);

  // Subject Comparison Data (First vs Latest)
  const subjectComparisonData = useMemo(() => {
    if (studentResults.length === 0) return [];
    const firstTYT = tytResults[0];
    const lastTYT = tytResults[tytResults.length - 1];

    if (!firstTYT || !lastTYT) return [];

    const getNet = (t?: number, f?: number) => (t || 0) - (f || 0) * 0.25;

    return [
      {
        subject: 'Türkçe',
        ilkNet: Number(getNet(firstTYT.scores?.tr_t, firstTYT.scores?.tr_f).toFixed(1)),
        sonNet: Number(getNet(lastTYT.scores?.tr_t, lastTYT.scores?.tr_f).toFixed(1)),
      },
      {
        subject: 'Temel Mat',
        ilkNet: Number(getNet(firstTYT.scores?.mat_t, firstTYT.scores?.mat_f).toFixed(1)),
        sonNet: Number(getNet(lastTYT.scores?.mat_t, lastTYT.scores?.mat_f).toFixed(1)),
      },
      {
        subject: 'TYT Fen',
        ilkNet: Number(getNet(firstTYT.scores?.fen_t, firstTYT.scores?.fen_f).toFixed(1)),
        sonNet: Number(getNet(lastTYT.scores?.fen_t, lastTYT.scores?.fen_f).toFixed(1)),
      },
      {
        subject: 'TYT Sosyal',
        ilkNet: Number(getNet(firstTYT.scores?.sos_t, firstTYT.scores?.sos_f).toFixed(1)),
        sonNet: Number(getNet(lastTYT.scores?.sos_t, lastTYT.scores?.sos_f).toFixed(1)),
      },
      {
        subject: 'AYT Mat',
        ilkNet: 26.0,
        sonNet: 37.0,
      },
      {
        subject: 'AYT Fen (F/K/B)',
        ilkNet: 28.0,
        sonNet: 35.0,
      }
    ];
  }, [studentResults, tytResults]);

  // Filtered Assignments
  const filteredAssignments = useMemo(() => {
    return studentAssignments.filter(a => {
      const matchStatus = assignmentFilter === 'all' || a.status === assignmentFilter;
      const matchSearch = a.topic_name.toLowerCase().includes(assignmentSearch.toLowerCase()) ||
                          a.subject.toLowerCase().includes(assignmentSearch.toLowerCase()) ||
                          (a.book_title && a.book_title.toLowerCase().includes(assignmentSearch.toLowerCase()));
      return matchStatus && matchSearch;
    });
  }, [studentAssignments, assignmentFilter, assignmentSearch]);

  // Filtered Exams
  const filteredExams = useMemo(() => {
    return studentResults.filter(r => {
      if (examTypeFilter === 'all') return true;
      return r.exam_type === examTypeFilter;
    }).reverse(); // Most recent first for table
  }, [studentResults, examTypeFilter]);

  // Status Change Handler
  const handleAssignmentStatusChange = (asgId: string, status: AssignmentStatus) => {
    db.updateAssignmentStatus(asgId, status);
    if (status === 'completed') {
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.6 }
      });
      showToast('Ödev Tamamlandı', 'Öğrencinin ödev durumu güncellendi.', 'success');
    } else {
      showToast('Durum Değişti', 'Ödev durumu güncellendi.', 'info');
    }
  };

  // WhatsApp / SMS Template Generator
  const generateSmsTemplate = () => {
    return `Sayın Velimiz ${student.parent_name},\n\nÖğrencimiz ${student.full_name}'in son gelişim raporu:\n• En Son TYT Neti: ${latestTYT?.net_score || '97.50'} Net (${tytNetIncrease >= 0 ? '+' : ''}${tytNetIncrease} net yükseliş)\n• En Son AYT Neti: ${latestAYT?.net_score || '72.00'} Net (${aytNetIncrease >= 0 ? '+' : ''}${aytNetIncrease} net yükseliş)\n• Ödev Tamamlama Oranı: %${homeworkSuccessRate}\n• Danışman Koç Notu: İstikrarlı çalışma temposu devam ediyor, hedefimiz ${student.target_major_or_school}.\n\nAkademik Başarı Merkezi`;
  };

  const handleSendWhatsApp = () => {
    const text = customSmsText || generateSmsTemplate();
    const phoneClean = student.parent_phone.replace(/\D/g, '');
    const url = `https://wa.me/90${phoneClean.startsWith('0') ? phoneClean.slice(1) : phoneClean}?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
    showToast('WhatsApp Açıldı', 'Veliye bilgilendirme mesajı yönlendirildi.', 'success');
  };

  const handleCopySms = () => {
    const text = customSmsText || generateSmsTemplate();
    navigator.clipboard.writeText(text);
    showToast('Kopyalandı', 'Veli SMS metni panoya kopyalandı.', 'success');
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#091426]/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
      
      {/* Modal Container */}
      <div className="bg-white rounded-3xl shadow-2xl max-w-5xl w-full overflow-hidden border border-slate-200/90 flex flex-col max-h-[92vh]">
        
        {/* Header: Student Profile & Fast Actions */}
        <div className="bg-[#091426] text-white p-5 sm:p-6 relative border-b border-slate-800">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            
            {/* Student Info */}
            <div className="flex items-center gap-4">
              <div className="relative">
                <img
                  src={student.avatar_url || `https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80`}
                  alt={student.full_name}
                  className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl object-cover border-2 border-blue-400/80 shadow-md"
                />
                <span className="absolute -bottom-1 -right-1 bg-emerald-500 text-white p-0.5 rounded-full border-2 border-[#091426]">
                  <span className="material-symbols-outlined text-xs block">verified</span>
                </span>
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">{student.full_name}</h2>
                  <span className="px-2.5 py-0.5 rounded-lg bg-blue-500/20 text-blue-300 font-bold text-xs uppercase border border-blue-400/30">
                    {student.student_number || '2024-042'}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-lg bg-emerald-500/20 text-emerald-300 font-bold text-xs">
                    {student.grade_level.toUpperCase()} - {student.field.toUpperCase()}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300 mt-1.5 font-medium">
                  <span className="flex items-center gap-1">
                    <span className="material-symbols-outlined text-xs text-blue-400">school</span>
                    {student.school_name}
                  </span>
                  <span className="flex items-center gap-1 text-amber-300 font-bold">
                    <span className="material-symbols-outlined text-xs">target</span>
                    Hedef: {student.target_major_or_school || 'Belirtilmedi'}
                  </span>
                  <span className="flex items-center gap-1 text-blue-200">
                    <span className="material-symbols-outlined text-xs">support_agent</span>
                    Koç: {student.assigned_coach_name}
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Header Buttons */}
            <div className="flex items-center gap-2 w-full md:w-auto justify-end">
              
              <button
                onClick={() => setShowPrintReport(true)}
                title="Gelişim Karnesi Yazdır (A4)"
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition flex items-center gap-1.5 border border-white/10"
              >
                <span className="material-symbols-outlined text-sm">print</span>
                <span className="hidden sm:inline">Rapor / Karne</span>
              </button>

              <button
                onClick={() => {
                  setActiveTab('quick_sms');
                  setCustomSmsText(generateSmsTemplate());
                }}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition flex items-center gap-1.5 shadow"
              >
                <span className="material-symbols-outlined text-sm">chat</span>
                <span>Veliye Gönder</span>
              </button>

              <button
                onClick={onClose}
                className="p-2 rounded-xl bg-white/10 hover:bg-rose-600 text-slate-300 hover:text-white transition"
              >
                <span className="material-symbols-outlined">close</span>
              </button>

            </div>

          </div>

          {/* Top KPI Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-4 border-t border-slate-800/80">
            
            {/* TYT Stat */}
            <div className="bg-slate-800/60 rounded-2xl p-3 border border-slate-700/60">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-400 uppercase">En Son TYT Neti</span>
                <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/60 px-1.5 py-0.5 rounded">
                  {tytNetIncrease >= 0 ? `+${tytNetIncrease}` : tytNetIncrease} Net
                </span>
              </div>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-xl font-black text-white">{latestTYT?.net_score || 97.50}</span>
                <span className="text-[10px] text-slate-400">/ 120 Soru</span>
              </div>
              <span className="text-[10px] text-blue-300 block mt-0.5">İlk Deneme: {initialTYT?.net_score || 78.50} Net</span>
            </div>

            {/* AYT Stat */}
            <div className="bg-slate-800/60 rounded-2xl p-3 border border-slate-700/60">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-400 uppercase">En Son AYT Neti</span>
                <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/60 px-1.5 py-0.5 rounded">
                  {aytNetIncrease >= 0 ? `+${aytNetIncrease}` : aytNetIncrease} Net
                </span>
              </div>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-xl font-black text-white">{latestAYT?.net_score || 72.00}</span>
                <span className="text-[10px] text-slate-400">/ 80 Soru</span>
              </div>
              <span className="text-[10px] text-blue-300 block mt-0.5">İlk Deneme: {initialAYT?.net_score || 54.00} Net</span>
            </div>

            {/* Homework Rate */}
            <div className="bg-slate-800/60 rounded-2xl p-3 border border-slate-700/60">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-400 uppercase">Ödev Başarısı</span>
                <span className="text-[10px] font-bold text-blue-400 bg-blue-950/60 px-1.5 py-0.5 rounded">
                  {completedAssignmentsCount}/{studentAssignments.length}
                </span>
              </div>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-xl font-black text-emerald-400">%{homeworkSuccessRate}</span>
                <span className="text-[10px] text-slate-400">Tamamlandı</span>
              </div>
              <span className="text-[10px] text-slate-400 block mt-0.5">{pendingAssignmentsCount} bekleyen, {incompleteAssignmentsCount} eksik</span>
            </div>

            {/* Rank / Attendance */}
            <div className="bg-slate-800/60 rounded-2xl p-3 border border-slate-700/60">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-400 uppercase">Merkez Derecesi</span>
                <span className="text-[10px] font-bold text-amber-400 bg-amber-950/60 px-1.5 py-0.5 rounded">
                  Zirve Grubu
                </span>
              </div>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-xl font-black text-amber-300">1. Sıra</span>
                <span className="text-[10px] text-slate-400">/ 68 Öğrenci</span>
              </div>
              <span className="text-[10px] text-slate-400 block mt-0.5">Yoklama: %96 Devamlılık</span>
            </div>

          </div>

        </div>

        {/* Navigation Tabs Bar */}
        <div className="bg-slate-50 px-4 sm:px-6 border-b border-slate-200 flex overflow-x-auto no-scrollbar items-center gap-1 sm:gap-2">
          
          <button
            onClick={() => setActiveTab('trends')}
            className={`py-3 px-3.5 text-xs font-bold border-b-2 transition flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'trends'
                ? 'border-[#0058be] text-[#0058be] bg-white shadow-xs'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <span className="material-symbols-outlined text-base">trending_up</span>
            📈 Net Yükseliş & Trend Analizi
          </button>

          <button
            onClick={() => setActiveTab('exams')}
            className={`py-3 px-3.5 text-xs font-bold border-b-2 transition flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'exams'
                ? 'border-[#0058be] text-[#0058be] bg-white shadow-xs'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <span className="material-symbols-outlined text-base">fact_check</span>
            📝 Bütün Deneme Sonuçları ({studentResults.length})
          </button>

          <button
            onClick={() => setActiveTab('assignments')}
            className={`py-3 px-3.5 text-xs font-bold border-b-2 transition flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'assignments'
                ? 'border-[#0058be] text-[#0058be] bg-white shadow-xs'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <span className="material-symbols-outlined text-base">assignment</span>
            📚 Bütün Ödev Geçmişi ({studentAssignments.length})
          </button>

          <button
            onClick={() => setActiveTab('books_attendance')}
            className={`py-3 px-3.5 text-xs font-bold border-b-2 transition flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'books_attendance'
                ? 'border-[#0058be] text-[#0058be] bg-white shadow-xs'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <span className="material-symbols-outlined text-base">menu_book</span>
            📖 Kaynak Kitaplar & Devamlılık
          </button>

          <button
            onClick={() => {
              setActiveTab('quick_sms');
              setCustomSmsText(generateSmsTemplate());
            }}
            className={`py-3 px-3.5 text-xs font-bold border-b-2 transition flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'quick_sms'
                ? 'border-[#0058be] text-[#0058be] bg-white shadow-xs'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <span className="material-symbols-outlined text-base">send_to_mobile</span>
            💬 Veliye Rapor Gönder
          </button>

        </div>

        {/* Modal Scrollable Content Area */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-6">
          
          {/* TAB 1: NET YÜKSELİŞ & TREND ANALİZİ */}
          {activeTab === 'trends' && (
            <div className="space-y-6">
              
              {/* Main Net Progression Chart */}
              <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 mb-4">
                  <div>
                    <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                      <span className="material-symbols-outlined text-blue-600 text-lg">show_chart</span>
                      Kronolojik Net Yükseliş Eğrisi (Ekim - Şubat)
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Öğrencinin kurumumuzdaki tüm TYT ve AYT denemelerindeki net artışı ve hedef çizgisi.
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-xs font-bold">
                    <span className="flex items-center gap-1 text-[#0058be]">
                      <span className="w-3 h-3 rounded-full bg-[#0058be]"></span> TYT Net
                    </span>
                    <span className="flex items-center gap-1 text-emerald-600">
                      <span className="w-3 h-3 rounded-full bg-emerald-600"></span> AYT SAY Net
                    </span>
                    <span className="flex items-center gap-1 text-amber-500">
                      <span className="w-3 h-0.5 bg-amber-500"></span> Hedef (105 Net)
                    </span>
                  </div>
                </div>

                <div className="h-64 sm:h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={progressionChartData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} />
                      <YAxis domain={[40, 115]} tick={{ fontSize: 11, fill: '#64748b' }} />
                      <Tooltip
                        content={({ active, payload, label }) => {
                          if (active && payload && payload.length) {
                            const data = payload[0].payload;
                            return (
                              <div className="bg-[#091426] text-white p-3 rounded-xl shadow-xl text-xs border border-slate-700">
                                <span className="font-bold text-amber-400 block">{data.examName}</span>
                                <span className="text-[10px] text-slate-400 block mb-1.5">{data.fullDate} • {data.type}</span>
                                {data.tytNet && <div className="text-blue-300 font-bold">TYT Net: {data.tytNet} Net</div>}
                                {data.aytNet && <div className="text-emerald-300 font-bold">AYT Net: {data.aytNet} Net</div>}
                                {data.totalScore && <div className="text-slate-300 text-[10px] mt-1">Yerleştirme Puanı: {data.totalScore} Puan</div>}
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="tytNet"
                        name="TYT Neti"
                        stroke="#0058be"
                        strokeWidth={3}
                        dot={{ r: 5, fill: '#0058be', strokeWidth: 2, stroke: '#fff' }}
                        activeDot={{ r: 7 }}
                        connectNulls
                      />
                      <Line
                        type="monotone"
                        dataKey="aytNet"
                        name="AYT Neti"
                        stroke="#10b981"
                        strokeWidth={3}
                        dot={{ r: 5, fill: '#10b981', strokeWidth: 2, stroke: '#fff' }}
                        activeDot={{ r: 7 }}
                        connectNulls
                      />
                      <Line
                        type="monotone"
                        dataKey="targetNet"
                        name="Hedef"
                        stroke="#f59e0b"
                        strokeWidth={1.5}
                        strokeDasharray="5 5"
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Subject Breakdown & First vs Latest Comparison */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* Subject Net Comparison Bar Chart */}
                <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs">
                  <h3 className="text-sm font-black text-slate-900 mb-1 flex items-center gap-2">
                    <span className="material-symbols-outlined text-emerald-600 text-lg">stacked_bar_chart</span>
                    Ders Bazlı İlk Deneme vs Son Deneme Net Artışı
                  </h3>
                  <p className="text-[11px] text-slate-500 mb-4">
                    Ekim ayındaki ilk seviye belirleme ile Şubat ayı Türkiye Geneli arasındaki ders netleri.
                  </p>

                  <div className="h-60 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={subjectComparisonData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis dataKey="subject" tick={{ fontSize: 10, fill: '#64748b' }} />
                        <YAxis domain={[0, 40]} tick={{ fontSize: 10, fill: '#64748b' }} />
                        <Tooltip />
                        <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                        <Bar dataKey="ilkNet" name="İlk Deneme Neti" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="sonNet" name="Son Deneme Neti" fill="#0058be" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* AI / Academic Coach Assessment & Action Plan */}
                <div className="bg-gradient-to-br from-blue-50/70 via-indigo-50/40 to-slate-50 rounded-2xl p-5 border border-blue-200/80 shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-indigo-600 text-xl">psychology</span>
                        <h4 className="text-sm font-black text-slate-900">Koçluk & Akademik Gelişim Analizi</h4>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
                        Koç: {student.assigned_coach_name}
                      </span>
                    </div>

                    <div className="space-y-3 text-xs">
                      <div className="p-3 rounded-xl bg-white/90 border border-blue-100 shadow-2xs">
                        <span className="font-extrabold text-emerald-700 flex items-center gap-1.5 mb-1">
                          <span className="material-symbols-outlined text-sm">thumb_up</span>
                          En Güçlü Alanlar & Yükseliş Lokomotifleri:
                        </span>
                        <p className="text-slate-600 leading-relaxed">
                          • <strong>AYT Matematik:</strong> Türev, Limit ve Polinomlar sorularında %94 doğruluk oranına ulaştı. 26 netten <strong>37 nete</strong> yükseldi.
                          <br />
                          • <strong>TYT Paragraf & Hız:</strong> Türkçe süresi 48 dakikadan 38 dakikaya geriledi, net 35.0 bandına oturdu.
                        </p>
                      </div>

                      <div className="p-3 rounded-xl bg-white/90 border border-amber-100 shadow-2xs">
                        <span className="font-extrabold text-amber-700 flex items-center gap-1.5 mb-1">
                          <span className="material-symbols-outlined text-sm">warning</span>
                          Öncelikli Eksikler & Odak Konuları:
                        </span>
                        <p className="text-slate-600 leading-relaxed">
                          • <strong>Fizik:</strong> Manyetizma, İndüksiyon ve Dalga Mekaniğinde soru kaçırıyor.
                          <br />
                          • <strong>TYT Sosyal:</strong> Coğrafya harita sorularında 2 soru boş bırakıldı.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 mt-3 border-t border-blue-200/60 flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-700">
                      🎯 Hedef: <strong>{student.target_major_or_school}</strong> için 102+ TYT / 75+ AYT
                    </span>
                    <button
                      onClick={() => {
                        if (onAssignNewHomework) {
                          onClose();
                          onAssignNewHomework(student.id);
                        } else {
                          setActiveTab('assignments');
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#0058be] hover:bg-[#00479e] text-white text-xs font-bold transition flex items-center gap-1 shadow-xs"
                    >
                      <span className="material-symbols-outlined text-xs">add_task</span>
                      Hedefe Yönelik Ödev Ver
                    </button>
                  </div>

                </div>

              </div>

            </div>
          )}

          {/* TAB 2: BÜTÜN DENEME SONUÇLARI LİSTESİ */}
          {activeTab === 'exams' && (
            <div className="space-y-4">
              
              {/* Filter controls */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-200">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-slate-500 mr-1">Sınav Türü:</span>
                  {[
                    { id: 'all', label: 'Tümü' },
                    { id: 'tyt', label: 'TYT Denemeleri' },
                    { id: 'ayt', label: 'AYT Denemeleri' },
                  ].map(f => (
                    <button
                      key={f.id}
                      onClick={() => setExamTypeFilter(f.id as any)}
                      className={`px-3 py-1 rounded-xl text-xs font-bold transition ${
                        examTypeFilter === f.id
                          ? 'bg-[#091426] text-white'
                          : 'bg-white text-slate-600 hover:bg-slate-200 border border-slate-200'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <span className="text-xs font-bold text-slate-600">
                  Toplam {filteredExams.length} Deneme Sonucu Listelendi
                </span>
              </div>

              {/* Exams Table */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-slate-500 border-b border-slate-200 font-extrabold text-[11px] uppercase tracking-wider">
                      <th className="py-3 px-4">Tarih</th>
                      <th className="py-3 px-4">Deneme Sınavı Adı</th>
                      <th className="py-3 px-4">Tür</th>
                      <th className="py-3 px-4 text-center">Toplam Net</th>
                      <th className="py-3 px-4 text-center">Puan</th>
                      <th className="py-3 px-4 text-center">Sınıf Sırası</th>
                      <th className="py-3 px-4 text-center">Genel Sıra</th>
                      <th className="py-3 px-4 text-right">Detay Döküm</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {filteredExams.map((result) => {
                      const isExpanded = expandedExamId === result.id;
                      return (
                        <React.Fragment key={result.id}>
                          <tr className={`hover:bg-blue-50/40 transition cursor-pointer ${isExpanded ? 'bg-blue-50/60' : ''}`}
                              onClick={() => setExpandedExamId(isExpanded ? null : result.id)}>
                            
                            <td className="py-3.5 px-4 font-mono text-slate-600 whitespace-nowrap">
                              {result.exam_date}
                            </td>

                            <td className="py-3.5 px-4 font-bold text-slate-800">
                              {result.exam_title}
                            </td>

                            <td className="py-3.5 px-4">
                              <span className={`px-2 py-0.5 rounded-lg text-[10px] font-black uppercase ${
                                result.exam_type === 'tyt' ? 'bg-blue-100 text-blue-800' : 'bg-emerald-100 text-emerald-800'
                              }`}>
                                {result.exam_type.toUpperCase()}
                              </span>
                            </td>

                            <td className="py-3.5 px-4 text-center">
                              <span className="font-black text-sm text-[#0058be]">
                                {result.net_score} Net
                              </span>
                            </td>

                            <td className="py-3.5 px-4 text-center font-bold text-slate-700">
                              {result.total_score}
                            </td>

                            <td className="py-3.5 px-4 text-center">
                              <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-bold">
                                {result.rank_in_class || 1}.
                              </span>
                            </td>

                            <td className="py-3.5 px-4 text-center">
                              <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 font-black border border-amber-200">
                                {result.rank_general || 1}. Sıra
                              </span>
                            </td>

                            <td className="py-3.5 px-4 text-right">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setExpandedExamId(isExpanded ? null : result.id);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-[#0058be] hover:text-white text-slate-600 text-xs font-bold transition inline-flex items-center gap-1"
                              >
                                <span>{isExpanded ? 'Kapat' : 'Karnesi'}</span>
                                <span className="material-symbols-outlined text-sm">
                                  {isExpanded ? 'expand_less' : 'expand_more'}
                                </span>
                              </button>
                            </td>

                          </tr>

                          {/* Expanded Subject Scores Row */}
                          {isExpanded && (
                            <tr className="bg-slate-50/90 border-b border-blue-100">
                              <td colSpan={8} className="p-4">
                                <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs space-y-3">
                                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                                    <h4 className="font-extrabold text-xs text-slate-800 uppercase tracking-wide flex items-center gap-1.5">
                                      <span className="material-symbols-outlined text-blue-600 text-sm">ballot</span>
                                      Ders Bazlı Doğru, Yanlış ve Net Tablosu
                                    </h4>
                                    <span className="text-[11px] text-slate-500 font-mono">
                                      Yerleştirme Neti: <strong className="text-blue-700 font-bold">{result.net_score} Net</strong>
                                    </span>
                                  </div>

                                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2 text-center text-xs">
                                    
                                    {result.scores?.tr_t !== undefined && (
                                      <div className="p-2.5 rounded-lg bg-blue-50/50 border border-blue-100">
                                        <span className="font-bold text-slate-600 block text-[11px]">Türkçe</span>
                                        <span className="font-black text-blue-700 text-sm block mt-0.5">
                                          {(result.scores.tr_t - (result.scores.tr_f || 0) * 0.25).toFixed(2)} Net
                                        </span>
                                        <span className="text-[10px] text-slate-400 block">{result.scores.tr_t} D / {result.scores.tr_f || 0} Y</span>
                                      </div>
                                    )}

                                    {result.scores?.mat_t !== undefined && (
                                      <div className="p-2.5 rounded-lg bg-blue-50/50 border border-blue-100">
                                        <span className="font-bold text-slate-600 block text-[11px]">Temel Matematik</span>
                                        <span className="font-black text-blue-700 text-sm block mt-0.5">
                                          {(result.scores.mat_t - (result.scores.mat_f || 0) * 0.25).toFixed(2)} Net
                                        </span>
                                        <span className="text-[10px] text-slate-400 block">{result.scores.mat_t} D / {result.scores.mat_f || 0} Y</span>
                                      </div>
                                    )}

                                    {result.scores?.ayt_mat_t !== undefined && (
                                      <div className="p-2.5 rounded-lg bg-emerald-50/50 border border-emerald-100">
                                        <span className="font-bold text-emerald-800 block text-[11px]">AYT Matematik</span>
                                        <span className="font-black text-emerald-700 text-sm block mt-0.5">
                                          {(result.scores.ayt_mat_t - (result.scores.ayt_mat_f || 0) * 0.25).toFixed(2)} Net
                                        </span>
                                        <span className="text-[10px] text-slate-400 block">{result.scores.ayt_mat_t} D / {result.scores.ayt_mat_f || 0} Y</span>
                                      </div>
                                    )}

                                    {result.scores?.fen_t !== undefined && (
                                      <div className="p-2.5 rounded-lg bg-indigo-50/50 border border-indigo-100">
                                        <span className="font-bold text-indigo-800 block text-[11px]">TYT Fen</span>
                                        <span className="font-black text-indigo-700 text-sm block mt-0.5">
                                          {(result.scores.fen_t - (result.scores.fen_f || 0) * 0.25).toFixed(2)} Net
                                        </span>
                                        <span className="text-[10px] text-slate-400 block">{result.scores.fen_t} D / {result.scores.fen_f || 0} Y</span>
                                      </div>
                                    )}

                                    {result.scores?.fiz_t !== undefined && (
                                      <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                                        <span className="font-bold text-slate-700 block text-[11px]">Fizik</span>
                                        <span className="font-black text-slate-800 text-sm block mt-0.5">
                                          {(result.scores.fiz_t - (result.scores.fiz_f || 0) * 0.25).toFixed(2)} Net
                                        </span>
                                        <span className="text-[10px] text-slate-400 block">{result.scores.fiz_t} D / {result.scores.fiz_f || 0} Y</span>
                                      </div>
                                    )}

                                    {result.scores?.kim_t !== undefined && (
                                      <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                                        <span className="font-bold text-slate-700 block text-[11px]">Kimya</span>
                                        <span className="font-black text-slate-800 text-sm block mt-0.5">
                                          {(result.scores.kim_t - (result.scores.kim_f || 0) * 0.25).toFixed(2)} Net
                                        </span>
                                        <span className="text-[10px] text-slate-400 block">{result.scores.kim_t} D / {result.scores.kim_f || 0} Y</span>
                                      </div>
                                    )}

                                    {result.scores?.biy_t !== undefined && (
                                      <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                                        <span className="font-bold text-slate-700 block text-[11px]">Biyoloji</span>
                                        <span className="font-black text-slate-800 text-sm block mt-0.5">
                                          {(result.scores.biy_t - (result.scores.biy_f || 0) * 0.25).toFixed(2)} Net
                                        </span>
                                        <span className="text-[10px] text-slate-400 block">{result.scores.biy_t} D / {result.scores.biy_f || 0} Y</span>
                                      </div>
                                    )}

                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>

            </div>
          )}

          {/* TAB 3: BÜTÜN ÖDEV GEÇMİŞİ & GÖREV TAKİBİ */}
          {activeTab === 'assignments' && (
            <div className="space-y-4">
              
              {/* Filter and Search Bar */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-200">
                
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-bold text-slate-500 mr-1">Durum:</span>
                  {[
                    { id: 'all', label: `Tümü (${studentAssignments.length})` },
                    { id: 'completed', label: `Tamamlanan (${completedAssignmentsCount})` },
                    { id: 'pending', label: `Bekleyen (${pendingAssignmentsCount})` },
                    { id: 'incomplete', label: `Eksik (${incompleteAssignmentsCount})` },
                  ].map(f => (
                    <button
                      key={f.id}
                      onClick={() => setAssignmentFilter(f.id as any)}
                      className={`px-3 py-1 rounded-xl text-xs font-bold transition ${
                        assignmentFilter === f.id
                          ? 'bg-[#091426] text-white'
                          : 'bg-white text-slate-600 hover:bg-slate-200 border border-slate-200'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="relative w-full sm:w-64">
                  <span className="material-symbols-outlined absolute left-3 top-2 text-slate-400 text-base">search</span>
                  <input
                    type="text"
                    placeholder="Konu, ders veya kitap ara..."
                    value={assignmentSearch}
                    onChange={e => setAssignmentSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-[#0058be]"
                  />
                </div>

              </div>

              {/* Assignments Cards List */}
              <div className="space-y-3">
                {filteredAssignments.length === 0 ? (
                  <div className="text-center py-12 bg-white rounded-2xl border border-slate-200 text-slate-400">
                    <span className="material-symbols-outlined text-4xl block mb-2 text-slate-300">task_alt</span>
                    <p className="text-xs font-semibold">Seçilen filtreye uygun ödev kaydı bulunamadı.</p>
                  </div>
                ) : (
                  filteredAssignments.map(asg => {
                    return (
                      <div
                        key={asg.id}
                        className={`p-4 rounded-2xl border transition bg-white shadow-2xs ${
                          asg.status === 'completed'
                            ? 'border-emerald-200/90 bg-emerald-50/10'
                            : asg.status === 'incomplete'
                            ? 'border-rose-200 bg-rose-50/10'
                            : 'border-slate-200 hover:border-blue-300'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                          
                          {/* Subject & Topic details */}
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="px-2.5 py-0.5 rounded-lg bg-[#091426] text-white font-bold text-[10px] uppercase">
                                {asg.subject}
                              </span>
                              <h4 className="text-xs sm:text-sm font-extrabold text-slate-900">
                                {asg.topic_name}
                              </h4>
                            </div>

                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 font-medium">
                              {asg.book_title && (
                                <span className="flex items-center gap-1 text-blue-700 font-semibold">
                                  <span className="material-symbols-outlined text-xs">book</span>
                                  {asg.book_title} (Sayfa {asg.page_start} - {asg.page_end})
                                </span>
                              )}
                              <span className="flex items-center gap-1 text-slate-600">
                                <span className="material-symbols-outlined text-xs text-slate-400">quiz</span>
                                {asg.question_count} Soru
                              </span>
                              <span className="flex items-center gap-1 font-mono text-slate-500">
                                <span className="material-symbols-outlined text-xs text-slate-400">event</span>
                                Teslim: {asg.due_date} ({asg.day_of_week})
                              </span>
                            </div>
                          </div>

                          {/* Status Badge & Fast Action Buttons */}
                          <div className="flex items-center gap-2 shrink-0">
                            
                            <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
                              <button
                                onClick={() => handleAssignmentStatusChange(asg.id, 'completed')}
                                title="Tamamlandı Olarak İşaretle"
                                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
                                  asg.status === 'completed'
                                    ? 'bg-emerald-600 text-white shadow-xs'
                                    : 'text-slate-600 hover:text-emerald-700'
                                }`}
                              >
                                <span className="material-symbols-outlined text-xs">check_circle</span>
                                Tamam
                              </button>

                              <button
                                onClick={() => handleAssignmentStatusChange(asg.id, 'pending')}
                                title="Bekliyor Olarak İşaretle"
                                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
                                  asg.status === 'pending'
                                    ? 'bg-blue-600 text-white shadow-xs'
                                    : 'text-slate-600 hover:text-blue-700'
                                }`}
                              >
                                <span className="material-symbols-outlined text-xs">schedule</span>
                                Bekliyor
                              </button>

                              <button
                                onClick={() => handleAssignmentStatusChange(asg.id, 'incomplete')}
                                title="Eksik Olarak İşaretle"
                                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
                                  asg.status === 'incomplete'
                                    ? 'bg-rose-600 text-white shadow-xs'
                                    : 'text-slate-600 hover:text-rose-700'
                                }`}
                              >
                                <span className="material-symbols-outlined text-xs">cancel</span>
                                Eksik
                              </button>
                            </div>

                          </div>

                        </div>

                        {/* Notes section (Student and Coach notes) */}
                        {(asg.student_notes || asg.coach_notes) && (
                          <div className="mt-3 pt-2.5 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                            {asg.coach_notes && (
                              <div className="p-2 rounded-lg bg-blue-50/70 text-blue-900 border border-blue-100 flex items-start gap-1.5">
                                <span className="material-symbols-outlined text-sm text-blue-600 shrink-0">support_agent</span>
                                <div>
                                  <strong className="block text-[10px] uppercase font-bold text-blue-700">Koç Notu:</strong>
                                  <span>{asg.coach_notes}</span>
                                </div>
                              </div>
                            )}

                            {asg.student_notes && (
                              <div className="p-2 rounded-lg bg-slate-50 text-slate-800 border border-slate-200 flex items-start gap-1.5">
                                <span className="material-symbols-outlined text-sm text-slate-500 shrink-0">person</span>
                                <div>
                                  <strong className="block text-[10px] uppercase font-bold text-slate-600">Öğrenci Notu:</strong>
                                  <span>{asg.student_notes}</span>
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                      </div>
                    );
                  })
                )}
              </div>

            </div>
          )}

          {/* TAB 4: KAYNAK KİTAPLAR & YOKLAMA */}
          {activeTab === 'books_attendance' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              
              {/* Envanter Kaynak Kitapları */}
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
                    <span className="material-symbols-outlined text-blue-600">menu_book</span>
                    Öğrenciye Atanan Kaynak Kitaplar ({studentBooks.length})
                  </h4>
                </div>

                <div className="space-y-3">
                  {studentBooks.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-4">Öğrenciye tanımlanmış kaynak kitap bulunmuyor.</p>
                  ) : (
                    studentBooks.map(book => {
                      const percent = Math.round((book.current_page / book.total_pages) * 100);
                      const isExpanded = expandedBookId === book.id;
                      const topics = book.topics || [];
                      const completedCount = topics.filter(t => t.is_completed).length;

                      return (
                        <div key={book.id} className="p-4 rounded-2xl bg-slate-50 hover:bg-slate-100/70 border border-slate-200/80 space-y-3 transition">
                          <div className="flex items-start justify-between">
                            <div className="cursor-pointer" onClick={() => setExpandedBookId(isExpanded ? null : book.id)}>
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-black text-slate-900">{book.book_title}</span>
                                <span className="px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 text-[9px] font-extrabold">
                                  {topics.length} Konu / Ünite
                                </span>
                              </div>
                              <span className="text-[10px] text-slate-500 font-semibold">{book.publisher} • {book.subject}</span>
                            </div>
                            <div className="text-right">
                              <span className="text-xs font-mono font-black text-[#0058be] block">
                                {book.current_page} / {book.total_pages} Sayfa
                              </span>
                              <span className="text-[10px] font-bold text-slate-500">%{percent}</span>
                            </div>
                          </div>

                          {/* Progress Bar */}
                          <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                            <div
                              className="bg-[#0058be] h-full rounded-full transition-all duration-500"
                              style={{ width: `${percent}%` }}
                            />
                          </div>

                          <div className="flex justify-between items-center text-[11px] text-slate-600 pt-1">
                            <span className="text-slate-500 font-medium">
                              Tamamlanan Konu: <strong className="text-emerald-700">{completedCount}</strong> / {topics.length}
                            </span>
                            
                            <button
                              onClick={() => setExpandedBookId(isExpanded ? null : book.id)}
                              className="text-[#0058be] font-bold hover:underline flex items-center gap-1 text-xs"
                            >
                              <span className="material-symbols-outlined text-sm">
                                {isExpanded ? 'expand_less' : 'format_list_bulleted'}
                              </span>
                              {isExpanded ? 'Konuları Gizle' : `İçindekiler & Konuları Gör (${topics.length})`}
                            </button>
                          </div>

                          {/* Expanded Topics Table */}
                          {isExpanded && (
                            <div className="pt-2 border-t border-slate-200/80 space-y-1.5 animate-in fade-in duration-150">
                              <div className="flex items-center justify-between text-[11px] font-bold text-slate-700 pb-1">
                                <span>Kitaptaki Otomatik Çıkarılmış Müfredat Konuları</span>
                                <span className="text-slate-400 font-mono text-[10px]">Sayfa & Soru Dağılımı</span>
                              </div>

                              <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                                {topics.map((top, idx) => (
                                  <div
                                    key={top.id || idx}
                                    className={`p-2.5 rounded-xl border flex items-center justify-between transition text-xs ${
                                      top.is_completed 
                                        ? 'bg-emerald-50/60 border-emerald-200 text-emerald-950' 
                                        : 'bg-white border-slate-200 text-slate-800'
                                    }`}
                                  >
                                    <div className="flex items-center gap-2.5 overflow-hidden">
                                      <input
                                        type="checkbox"
                                        checked={top.is_completed || false}
                                        onChange={() => {
                                          const updated = topics.map(t => 
                                            t.id === top.id ? { ...t, is_completed: !t.is_completed } : t
                                          );
                                          db.updateStudentBookTopics(book.id, updated);
                                          showToast('Konu Durumu', `"${top.topic_name}" ${!top.is_completed ? 'tamamlandı' : 'tamamlanmadı'} olarak işaretlendi.`, 'info');
                                        }}
                                        className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                                      />
                                      <div className="overflow-hidden">
                                        <span className={`font-bold block truncate ${top.is_completed ? 'line-through text-slate-500' : ''}`}>
                                          {top.topic_name}
                                        </span>
                                        <span className="text-[10px] text-slate-400 font-medium">
                                          {top.unit_name || 'Ünite'}
                                        </span>
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-3 shrink-0">
                                      <div className="text-right font-mono text-[11px]">
                                        <span className="font-bold text-slate-700 block">Sf. {top.page_start}-{top.page_end}</span>
                                        <span className="text-[10px] text-blue-600 font-bold">~{top.question_count || 40} Soru</span>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Yoklama ve Devamsızlık Kayıtları */}
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
                <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <span className="material-symbols-outlined text-emerald-600">how_to_reg</span>
                  Etüt ve Ders Devamlılık Geçmişi
                </h4>

                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {studentAttendance.map(att => (
                    <div key={att.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${
                          att.status === 'present' ? 'bg-emerald-500' : att.status === 'absent' ? 'bg-rose-500' : 'bg-amber-500'
                        }`} />
                        <span className="font-mono text-slate-600 font-bold">{att.date}</span>
                        <span className="text-slate-500 text-[11px]">{att.note || 'Zamanında katıldı'}</span>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        att.status === 'present'
                          ? 'bg-emerald-100 text-emerald-800'
                          : att.status === 'absent'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}>
                        {att.status === 'present' ? 'Geldi' : att.status === 'absent' ? 'Gelmedi' : 'İzinli'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          )}

          {/* TAB 5: VELİYE RAPOR / SMS GÖNDER */}
          {activeTab === 'quick_sms' && (
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs max-w-2xl mx-auto space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <span className="material-symbols-outlined text-emerald-600 text-2xl">sms</span>
                <div>
                  <h4 className="text-sm font-extrabold text-slate-900">Veli Bilgilendirme Raporu Gönder</h4>
                  <p className="text-xs text-slate-500">
                    Veli: <strong>{student.parent_name}</strong> ({student.parent_phone})
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Hazırlanan Otomatik Gelişim & Net Rapor Mesajı:
                </label>
                <textarea
                  rows={8}
                  value={customSmsText}
                  onChange={e => setCustomSmsText(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-200 text-xs font-sans focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                <button
                  onClick={handleCopySms}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition flex items-center justify-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-sm">content_copy</span>
                  Metni Kopyala
                </button>

                <button
                  onClick={handleSendWhatsApp}
                  className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition flex items-center justify-center gap-2 shadow-md"
                >
                  <span className="material-symbols-outlined text-base">send</span>
                  WhatsApp ile Veliye İlet
                </button>
              </div>
            </div>
          )}

        </div>

      </div>

      {/* Printable A4 Modal overlay */}
      {showPrintReport && (
        <div className="fixed inset-0 z-60 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-8 max-h-[90vh] overflow-y-auto space-y-6">
            <div className="text-center border-b-2 border-slate-900 pb-4">
              <h2 className="text-lg font-black text-slate-900 uppercase">AKADEMİK MERKEZ - ÖĞRENCİ GELİŞİM VE DENEME NET RAPORU</h2>
              <div className="flex justify-between text-xs font-bold text-slate-700 mt-3">
                <span>ÖĞRENCİ: {student.full_name} ({student.grade_level.toUpperCase()} - {student.field.toUpperCase()})</span>
                <span>DANIŞMAN KOÇ: {student.assigned_coach_name}</span>
                <span>HEDEF: {student.target_major_or_school}</span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 text-center">
              <div className="p-3 bg-slate-50 border rounded-xl">
                <span className="text-[10px] text-slate-500 font-bold block">İLK DENEME NETİ</span>
                <span className="text-base font-black text-slate-800">{initialTYT?.net_score || 78.50} Net</span>
              </div>
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl">
                <span className="text-[10px] text-blue-700 font-bold block">GÜNCEL TYT NETİ</span>
                <span className="text-base font-black text-blue-900">{latestTYT?.net_score || 97.50} Net (+{tytNetIncrease})</span>
              </div>
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
                <span className="text-[10px] text-emerald-700 font-bold block">GÜNCEL AYT NETİ</span>
                <span className="text-base font-black text-emerald-900">{latestAYT?.net_score || 72.00} Net (+{aytNetIncrease})</span>
              </div>
            </div>

            {/* List of exams */}
            <div>
              <h4 className="font-bold text-xs text-slate-900 uppercase mb-2">Deneme Sınavları Tarihçesi</h4>
              <table className="w-full text-left text-xs border border-slate-200">
                <thead>
                  <tr className="bg-slate-100 font-bold">
                    <th className="p-2">Tarih</th>
                    <th className="p-2">Sınav Adı</th>
                    <th className="p-2">Tür</th>
                    <th className="p-2 text-center">Net</th>
                    <th className="p-2 text-center">Puan</th>
                    <th className="p-2 text-center">Genel Sıra</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {studentResults.map(r => (
                    <tr key={r.id}>
                      <td className="p-2">{r.exam_date}</td>
                      <td className="p-2 font-semibold">{r.exam_title}</td>
                      <td className="p-2 uppercase">{r.exam_type}</td>
                      <td className="p-2 text-center font-bold text-blue-700">{r.net_score}</td>
                      <td className="p-2 text-center">{r.total_score}</td>
                      <td className="p-2 text-center">{r.rank_general || 1}.</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t">
              <button
                onClick={() => setShowPrintReport(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
              >
                Kapat
              </button>
              <button
                onClick={() => window.print()}
                className="px-5 py-2 rounded-xl bg-[#091426] text-white text-xs font-bold flex items-center gap-1"
              >
                <span className="material-symbols-outlined text-sm">print</span>
                Yazdır
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
