import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { useAuth } from '../../context/AuthContext';
import { db } from '../../lib/supabase';
import { Assignment, AssignmentStatus, EtutSlot, EtutAppointment } from '../../types';
import { showToast } from '../common/ToastContainer';

export const StudentPortal: React.FC = () => {
  const { currentUser, currentStudent, logout, setCurrentView, switchDemoUser } = useAuth();
  const [, setRefresh] = useState(0);

  useEffect(() => {
    const unsub = db.subscribe(() => setRefresh(r => r + 1));
    return unsub;
  }, []);

  const [activeVideoUrl, setActiveVideoUrl] = useState<string | null>(null);
  const [showExamModal, setShowExamModal] = useState(false);

  // Etüt Booking State
  const [selectedEtutCoachFilter, setSelectedEtutCoachFilter] = useState<string>('all');
  const [selectedEtutDayFilter, setSelectedEtutDayFilter] = useState<string>('all');
  const [bookingSlot, setBookingSlot] = useState<EtutSlot | null>(null);
  const [bookingDate, setBookingDate] = useState<string>('');
  const [bookingTopicNotes, setBookingTopicNotes] = useState<string>('');

  // If no current student profile, fallback to first student
  const student = currentStudent || db.students[0] || null;
  
  // Student assignments
  const assignments = student ? db.assignments.filter(a => a.student_id === student.id) : [];
  const completedCount = assignments.filter(a => a.status === 'completed').length;
  const totalCount = assignments.length || 1;
  const progressPercent = assignments.length > 0 ? Math.round((completedCount / assignments.length) * 100) : 0;

  // Latest exam result for this student
  const latestExam = db.exams[0];
  const examResult = (student && latestExam) ? db.examResults.find(r => r.student_id === student.id && r.exam_id === latestExam?.id) : null;

  // Student books
  const books = student ? db.studentBooks.filter(sb => sb.student_id === student.id) : [];

  // Student's Etüt Appointments
  const myAppointments = student ? db.etutAppointments.filter(a => a.student_id === student.id) : [];
  const myUpcomingAppointments = myAppointments.filter(a => a.status === 'scheduled');
  const myPastAppointments = myAppointments.filter(a => a.status === 'completed');

  // Available Etüt Slots
  const allSlots = db.etutSlots.filter(s => s.is_active);
  const filteredSlots = allSlots.filter(s => {
    const matchCoach = selectedEtutCoachFilter === 'all' || s.coach_id === selectedEtutCoachFilter;
    const matchDay = selectedEtutDayFilter === 'all' || s.day_of_week === selectedEtutDayFilter;
    return matchCoach && matchDay;
  });

  const daysOfWeek = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];

  // Helper to get next date for a given weekday name
  const getNextDateForDay = (dayName: string): string => {
    const dayMap: { [key: string]: number } = {
      'Pazar': 0, 'Pazartesi': 1, 'Salı': 2, 'Çarşamba': 3,
      'Perşembe': 4, 'Cuma': 5, 'Cumartesi': 6
    };
    const targetDay = dayMap[dayName] ?? 1;
    const today = new Date();
    const currentDay = today.getDay();
    let diff = targetDay - currentDay;
    if (diff <= 0) diff += 7; // Next occurrence
    const targetDate = new Date(today);
    targetDate.setDate(today.getDate() + diff);
    return targetDate.toISOString().split('T')[0];
  };

  const handleOpenBookingModal = (slot: EtutSlot) => {
    setBookingSlot(slot);
    setBookingDate(getNextDateForDay(slot.day_of_week));
    setBookingTopicNotes('');
  };

  const handleConfirmBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingSlot) return;

    const result = db.bookEtutAppointment({
      slot_id: bookingSlot.id,
      coach_id: bookingSlot.coach_id,
      coach_name: bookingSlot.coach_name,
      student_id: student.id,
      student_name: student.full_name,
      student_number: student.student_number,
      grade_level: student.grade_level,
      date: bookingDate,
      day_of_week: bookingSlot.day_of_week,
      start_time: bookingSlot.start_time,
      end_time: bookingSlot.end_time,
      subject: bookingSlot.subject,
      topic_or_notes: bookingTopicNotes || 'Birebir soru çözümü ve koçluk talebi.',
    });

    if (result.success) {
      confetti({
        particleCount: 70,
        spread: 70,
        origin: { y: 0.6 }
      });
      showToast('Randevu Başarıyla Alındı! 🎉', `${bookingSlot.coach_name} ile ${bookingDate} (${bookingSlot.day_of_week}) saat ${bookingSlot.start_time} etüt randevun onaylandı.`, 'success');
      setBookingSlot(null);
    } else {
      showToast('Randevu Alınamadı', result.message, 'error');
    }
  };

  const handleCancelAppointment = (appointmentId: string | number) => {
    if (confirm('Bu etüt randevunuzu iptal etmek istediğinize emin misiniz?')) {
      db.cancelEtutAppointment(appointmentId, 'Öğrenci tarafından iptal edildi.');
      showToast('Randevu İptal Edildi', 'Etüt randevunuz başarıyla iptal edildi.', 'info');
    }
  };

  const handleToggleTask = (asg: Assignment) => {
    const nextStatus: AssignmentStatus = asg.status === 'completed' ? 'pending' : 'completed';
    db.updateAssignmentStatus(asg.id, nextStatus);

    if (nextStatus === 'completed') {
      confetti({
        particleCount: 60,
        spread: 60,
        origin: { y: 0.7 }
      });
      showToast('Harika İş!', `"${asg.topic_name}" ödevini tamamladın! 🎉`, 'success');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const getYouTubeEmbedUrl = (url: string) => {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? `https://www.youtube.com/embed/${match[2]}` : null;
  };

  if (!student) {
    return (
      <div className="min-h-screen bg-[#f8f9ff] text-[#091426] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-3xl bg-blue-50 text-[#0058be] flex items-center justify-center mb-4 shadow-sm">
          <span className="material-symbols-outlined text-3xl">school</span>
        </div>
        <h2 className="text-xl font-extrabold text-[#091426] mb-2">Henüz Kayıtlı Öğrenci Bulunamadı</h2>
        <p className="text-sm text-slate-500 max-w-md mb-6 leading-relaxed">
          Sistemde henüz öğrenci kaydı oluşturulmamış veya giriş yaptığınız hesap bir öğrenci profili ile eşleşmemiştir. Lütfen yönetici panelinden öğrenci kaydı ekleyiniz.
        </p>
        <div className="flex gap-3">
          <button
            onClick={() => {
              switchDemoUser('prof-admin-01');
              setCurrentView('dashboard');
            }}
            className="px-5 py-2.5 rounded-xl bg-[#0058be] text-white text-xs font-bold hover:bg-blue-700 transition shadow-sm flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-sm">admin_panel_settings</span>
            Yönetici Paneline Git
          </button>
          <button
            onClick={logout}
            className="px-5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50 transition"
          >
            Çıkış Yap
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8f9ff] text-[#091426] flex flex-col selection:bg-[#0058be] selection:text-white">
      
      {/* Printable Area for Student */}
      <div className="hidden print:block printable-area p-6 bg-white">
        <div className="text-center border-b-2 border-slate-900 pb-4 mb-4">
          <h1 className="text-lg font-black text-slate-900 uppercase">AKADEMİK MERKEZ — ÖĞRENCİ ÇALIŞMA PROGRAMI</h1>
          <div className="flex justify-between text-xs font-bold text-slate-700 mt-2">
            <span>ÖĞRENCİ: {student.full_name} ({student.grade_level.toUpperCase()} - {student.field})</span>
            <span>DANIŞMAN KOÇ: {student.assigned_coach_name}</span>
            <span>HEDEF: {student.target_major_or_school}</span>
          </div>
        </div>

        <div className="space-y-3">
          {daysOfWeek.map(day => {
            const dayAsgs = assignments.filter(a => a.day_of_week === day);
            return (
              <div key={day} className="border border-slate-300 rounded p-2.5">
                <div className="font-bold text-xs bg-slate-100 p-1">{day}</div>
                {dayAsgs.length === 0 ? (
                  <p className="text-[10px] text-slate-400 italic py-1">Tekrar ve dinlenme günü</p>
                ) : (
                  dayAsgs.map(a => (
                    <div key={a.id} className="text-xs py-1 border-b border-slate-100 flex justify-between">
                      <span><strong>[{a.subject}]</strong> {a.topic_name} — {a.book_title || 'Soru Bankası'} (Sf {a.page_start}-{a.page_end})</span>
                      <span className="font-bold">{a.question_count} Soru</span>
                    </div>
                  ))
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Student Portal Topbar */}
      <header className="bg-[#091426] text-white border-b border-slate-800 sticky top-0 z-30 shadow-md no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-18 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#0058be] flex items-center justify-center text-white shadow-md">
              <span className="material-symbols-outlined text-2xl">school</span>
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight leading-tight">AKADEMİK MERKEZ</h1>
              <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-widest block">Öğrenci Portalı</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                switchDemoUser('prof-admin-01');
                setCurrentView('dashboard');
              }}
              className="hidden sm:flex items-center gap-1 text-xs font-bold text-blue-300 hover:text-white bg-white/10 px-3 py-1.5 rounded-xl transition"
            >
              <span className="material-symbols-outlined text-sm">admin_panel_settings</span>
              Admin Paneline Geç
            </button>

            <div className="flex items-center gap-2.5 pl-3 border-l border-slate-700">
              <img
                src={currentUser?.avatar_url || student.avatar_url}
                alt={student.full_name}
                className="w-8 h-8 rounded-full object-cover border border-blue-400"
              />
              <div className="hidden md:block text-left">
                <p className="text-xs font-bold text-white leading-none">{student.full_name}</p>
                <span className="text-[10px] text-slate-400">{student.student_number}</span>
              </div>
              <button
                onClick={logout}
                title="Çıkış Yap"
                className="text-slate-400 hover:text-rose-400 p-1"
              >
                <span className="material-symbols-outlined text-lg">logout</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8 flex-1 w-full no-print">
        
        {/* Welcome & Progress Hero */}
        <div className="rounded-3xl bg-gradient-to-r from-[#091426] to-[#0058be] text-white p-7 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-bold text-emerald-300">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              {student.grade_level.toUpperCase()} {student.field.toUpperCase()} GRUBU
            </div>
            <h2 className="text-2xl sm:text-3xl font-black">
              Merhaba, {student.full_name}! 👋
            </h2>
            <p className="text-xs sm:text-sm text-blue-100/80 max-w-xl leading-relaxed">
              Hedefin: <span className="font-bold text-white">{student.target_major_or_school}</span>. Danışman Koçun <span className="font-bold text-white">{student.assigned_coach_name}</span> bu haftalık çalışma planını hazırladı.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 text-center w-full md:w-56 shrink-0 space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-widest text-blue-200">Haftalık Tamamlanma</span>
            <div className="text-3xl font-black text-white">%{progressPercent}</div>
            <div className="w-full bg-black/20 h-2 rounded-full overflow-hidden">
              <div className="bg-emerald-400 h-full transition-all" style={{ width: `${progressPercent}%` }} />
            </div>
            <span className="text-[10px] text-blue-100 block">{completedCount} / {totalCount} Görev Bitti</span>
          </div>
        </div>

        {/* Analytics & Video Cards Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Latest Exam Card (5 cols) */}
          <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-extrabold text-[#091426]">Son Deneme Sınavı & Sıralaman</h3>
                <p className="text-xs text-slate-400">{latestExam?.title}</p>
              </div>
              <button
                onClick={() => setShowExamModal(true)}
                className="text-xs font-bold text-[#0058be] hover:underline flex items-center gap-1"
              >
                <span className="material-symbols-outlined text-sm">visibility</span>
                Karneyi Gör
              </button>
            </div>

            {examResult ? (
              <div className="space-y-4">
                {/* Ranking and Score Cards */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="p-3.5 rounded-2xl bg-blue-50/80 border border-blue-100">
                    <span className="text-[11px] font-bold text-slate-600 block">TYT Neti & Sıra</span>
                    <div className="text-2xl font-black text-[#0058be] mt-0.5">{examResult.tyt_net || examResult.net_score} <span className="text-xs font-bold">NET</span></div>
                    <span className="text-[10px] font-black text-blue-700 mt-1 inline-block bg-blue-100/80 px-2 py-0.5 rounded-md">
                      TYT Sıra: #{examResult.rank_tyt || examResult.rank_in_class}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-emerald-50/80 border border-emerald-100">
                    <span className="text-[11px] font-bold text-slate-600 block">
                      {student.field === 'sayisal' ? 'AYT Sayısal Neti' : student.field === 'esit_agirlik' ? 'AYT EA Neti' : 'AYT Neti'}
                    </span>
                    <div className="text-2xl font-black text-emerald-700 mt-0.5">
                      {student.field === 'esit_agirlik' ? (examResult.ayt_ea_net || 0) : (examResult.ayt_say_net || 0)} <span className="text-xs font-bold">NET</span>
                    </div>
                    <span className="text-[10px] font-black text-emerald-800 mt-1 inline-block bg-emerald-100/80 px-2 py-0.5 rounded-md">
                      {student.field === 'esit_agirlik' ? `EA Sıra: #${examResult.rank_ayt_ea || 1}` : `SAY Sıra: #${examResult.rank_ayt_say || 1}`}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-[10px] text-slate-400 font-bold block">TYT Türkçe</span>
                    <span className="font-bold text-slate-800">{examResult.scores.tr_t} Doğru / {examResult.scores.tr_f} Yanlış</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-[10px] text-slate-400 font-bold block">TYT Temel Mat</span>
                    <span className="font-bold text-slate-800">{examResult.scores.mat_t} Doğru / {examResult.scores.mat_f} Yanlış</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-[10px] text-slate-400 font-bold block">TYT Fen Bilimleri</span>
                    <span className="font-bold text-slate-800">{examResult.scores.fen_t} Doğru / {examResult.scores.fen_f} Yanlış</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-[10px] text-slate-400 font-bold block">TYT Sosyal</span>
                    <span className="font-bold text-slate-800">{examResult.scores.sos_t} Doğru / {examResult.scores.sos_f} Yanlış</span>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-400 py-6 text-center">Henüz girilmiş bir sınav sonucu bulunmamaktadır.</p>
            )}
          </div>

          {/* Recommended Video Lessons (7 cols) */}
          <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-extrabold text-[#091426]">Koçunun Önerdiği Video Dersler</h3>
                <p className="text-xs text-slate-400">Bu haftaki konu eksiklerini pekiştirecek özel anlatımlar</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { title: 'Türev ve Teğet Denklemleri', subject: 'Matematik', duration: '28 Dk', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', thumb: 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=300&q=80' },
                { title: 'Elektriksel Potansiyel & Alan', subject: 'Fizik', duration: '35 Dk', url: 'https://www.youtube.com/watch?v=fJ9rUzIMcZQ', thumb: 'https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=300&q=80' },
              ].map((vid, idx) => (
                <div
                  key={idx}
                  onClick={() => setActiveVideoUrl(vid.url)}
                  className="rounded-2xl border border-slate-200 overflow-hidden cursor-pointer hover:shadow-md transition group bg-slate-50"
                >
                  <div className="relative h-28 overflow-hidden">
                    <img src={vid.thumb} alt={vid.title} className="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
                    <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                      <div className="w-10 h-10 rounded-full bg-rose-600 text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition">
                        <span className="material-symbols-outlined text-xl">play_arrow</span>
                      </div>
                    </div>
                    <span className="absolute bottom-2 right-2 bg-black/70 text-white text-[10px] font-bold px-2 py-0.5 rounded">
                      {vid.duration}
                    </span>
                  </div>
                  <div className="p-3">
                    <span className="text-[10px] font-bold text-[#0058be] uppercase">{vid.subject}</span>
                    <h4 className="text-xs font-bold text-[#091426] line-clamp-1">{vid.title}</h4>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* 🎯 Birebir Etüt & Koçluk Randevusu Al Modülü */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-slate-100">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 text-[10px] font-bold text-[#0058be]">
                <span className="material-symbols-outlined text-xs">event_available</span>
                PUSULA KİTABEVİ BİREBİR ETÜT
              </div>
              <h3 className="text-base sm:text-lg font-extrabold text-[#091426]">
                Birebir Etüt & Koçluk Randevusu Al
              </h3>
              <p className="text-xs text-slate-400">
                Selin Hoca ve Barış Hoca'nın boş saatlerinden randevu alarak takıldığın soruları çözdürebilir veya koçluk görüşmesi yapabilirsin.
              </p>
            </div>

            {/* Teacher Selection Filter */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {[
                { id: 'all', label: 'Tüm Öğretmenler' },
                { id: 'prof-coach-01', label: 'Selin Hoca (Matematik)' },
                { id: 'prof-coach-02', label: 'Barış Hoca (Fizik/Fen)' },
              ].map(chip => (
                <button
                  key={chip.id}
                  onClick={() => setSelectedEtutCoachFilter(chip.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                    selectedEtutCoachFilter === chip.id
                      ? 'bg-[#0058be] text-white shadow-2xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>

          {/* Active / Upcoming Booked Appointments for this student */}
          {myUpcomingAppointments.length > 0 && (
            <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-50/90 to-indigo-50/90 border border-blue-200 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-blue-900 flex items-center gap-1.5 uppercase tracking-wider">
                  <span className="material-symbols-outlined text-base text-[#0058be]">alarm_on</span>
                  Aktif Etüt Randevuların ({myUpcomingAppointments.length})
                </span>
                <span className="text-[10px] font-bold text-blue-700 bg-white/80 px-2 py-0.5 rounded-md border border-blue-200">
                  Lütfen saatinde etüt merkezinde olunuz
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {myUpcomingAppointments.map(apt => (
                  <div
                    key={apt.id}
                    className="bg-white rounded-xl p-3.5 border border-blue-100 shadow-2xs flex flex-col justify-between gap-2.5"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-slate-900">
                          {apt.date} • {apt.day_of_week}
                        </span>
                        <span className="text-xs font-black text-[#0058be] bg-blue-50 px-2 py-0.5 rounded-md">
                          {apt.start_time} - {apt.end_time}
                        </span>
                      </div>

                      <div className="mt-2 space-y-1 text-xs">
                        <div className="font-bold text-slate-800 flex items-center gap-1">
                          <span className="material-symbols-outlined text-sm text-[#0058be]">person</span>
                          {apt.coach_name} — <span className="text-blue-700 font-semibold">{apt.subject}</span>
                        </div>
                        {apt.topic_or_notes && (
                          <p className="text-[11px] text-slate-500 bg-slate-50 p-2 rounded-lg mt-1 border border-slate-100">
                            <strong>Konun:</strong> {apt.topic_or_notes}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-[10px] text-emerald-600 font-bold flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                        Randevu Onaylandı
                      </span>
                      <button
                        onClick={() => handleCancelAppointment(apt.id)}
                        className="text-[11px] font-bold text-rose-600 hover:text-rose-800 hover:underline"
                      >
                        Randevuyu İptal Et
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Day of Week Filter */}
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-1">
            <button
              onClick={() => setSelectedEtutDayFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 transition ${
                selectedEtutDayFilter === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Tüm Günler
            </button>
            {daysOfWeek.map(day => (
              <button
                key={day}
                onClick={() => setSelectedEtutDayFilter(day)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 transition ${
                  selectedEtutDayFilter === day
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {day}
              </button>
            ))}
          </div>

          {/* Available Slots Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredSlots.length === 0 ? (
              <div className="col-span-full text-center py-8 text-slate-400">
                <span className="material-symbols-outlined text-4xl mb-1 text-slate-300">event_busy</span>
                <p className="text-xs font-bold">Seçilen kriterlere uygun boş etüt saati bulunamadı.</p>
              </div>
            ) : (
              filteredSlots.map(slot => {
                const nextDate = getNextDateForDay(slot.day_of_week);
                const isBooked = db.etutAppointments.some(
                  a => a.slot_id === slot.id && a.date === nextDate && a.status === 'scheduled'
                );
                const isSelin = slot.coach_id === 'prof-coach-01';

                return (
                  <div
                    key={slot.id}
                    className={`rounded-2xl border p-4 transition-all flex flex-col justify-between gap-3 ${
                      isBooked
                        ? 'bg-slate-50 border-slate-200 opacity-60'
                        : 'bg-[#f8f9ff] border-slate-200/80 hover:border-blue-300 hover:shadow-xs'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                          isSelin ? 'bg-blue-100 text-blue-800' : 'bg-indigo-100 text-indigo-800'
                        }`}>
                          {slot.coach_name}
                        </span>

                        <span className="text-xs font-black text-slate-800">
                          {slot.day_of_week}
                        </span>
                      </div>

                      <div className="mt-2.5">
                        <div className="text-sm font-black text-[#0058be] flex items-center gap-1">
                          <span className="material-symbols-outlined text-base">schedule</span>
                          {slot.start_time} - {slot.end_time}
                        </div>
                        <h4 className="text-xs font-bold text-slate-800 mt-1">{slot.subject}</h4>
                        {slot.room_or_desk && (
                          <p className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-1">
                            <span className="material-symbols-outlined text-xs">room</span>
                            {slot.room_or_desk}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between gap-2">
                      <span className="text-[10px] font-medium text-slate-500">
                        Gelecek Seans: <strong>{nextDate}</strong>
                      </span>

                      {isBooked ? (
                        <span className="px-2.5 py-1 rounded-lg bg-slate-200 text-slate-600 text-[10px] font-bold uppercase">
                          Dolu (Alındı)
                        </span>
                      ) : (
                        <button
                          onClick={() => handleOpenBookingModal(slot)}
                          className="px-3 py-1.5 rounded-xl bg-[#0058be] hover:bg-blue-700 text-white font-bold text-xs transition flex items-center gap-1 shadow-2xs"
                        >
                          <span className="material-symbols-outlined text-sm">bookmark_add</span>
                          Randevu Al
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Past Completed Feedback Notes */}
          {myPastAppointments.length > 0 && (
            <div className="mt-4 pt-4 border-t border-slate-100 space-y-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                Geçmiş Etüt Değerlendirmeleri & Öğretmen Notları ({myPastAppointments.length})
              </span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {myPastAppointments.map(past => (
                  <div key={past.id} className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-200/80 text-xs space-y-1">
                    <div className="flex justify-between font-bold text-slate-800">
                      <span>{past.coach_name} — {past.subject}</span>
                      <span className="text-slate-400 font-mono">{past.date}</span>
                    </div>
                    {past.completed_notes && (
                      <p className="text-emerald-900 font-medium text-[11px] bg-white/70 p-2 rounded-lg border border-emerald-100">
                        💬 "{past.completed_notes}"
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

        {/* Weekly Study Plan & Interactive Checklist */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-base font-extrabold text-[#091426]">Haftalık Ödev ve Çalışma Programım</h3>
              <p className="text-xs text-slate-400">Çözdüğün ödevlerin yanındaki kutucuğu işaretleyerek koçuna bildir.</p>
            </div>
            
            <button
              onClick={handlePrint}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-base">print</span>
              Programımı PDF İndir
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {daysOfWeek.map(day => {
              const dayAsgs = assignments.filter(a => a.day_of_week === day);

              return (
                <div key={day} className="rounded-2xl bg-[#f8f9ff] border border-slate-200/80 p-4 space-y-3 flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-center pb-2 border-b border-slate-200/60">
                      <span className="text-xs font-black text-[#091426] uppercase">{day}</span>
                      <span className="text-[10px] font-bold text-slate-400">{dayAsgs.length} Görev</span>
                    </div>

                    <div className="space-y-2 mt-2">
                      {dayAsgs.length === 0 ? (
                        <p className="text-[11px] text-slate-400 italic py-2">Serbest tekrar ve konu analizi</p>
                      ) : (
                        dayAsgs.map(a => {
                          const isDone = a.status === 'completed';
                          return (
                            <div
                              key={a.id}
                              onClick={() => handleToggleTask(a)}
                              className={`p-2.5 rounded-xl border transition cursor-pointer flex items-start gap-2.5 ${
                                isDone ? 'bg-emerald-50/80 border-emerald-300 text-emerald-950' : 'bg-white border-slate-200 hover:border-blue-300 text-slate-800'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={isDone}
                                onChange={() => {}} // Handled by parent div
                                className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                              />
                              <div className="overflow-hidden">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[10px] font-extrabold text-[#0058be] uppercase">[{a.subject}]</span>
                                  <span className={`text-xs font-bold block truncate ${isDone ? 'line-through opacity-70' : ''}`}>
                                    {a.topic_name}
                                  </span>
                                </div>
                                <span className="text-[10px] text-slate-500 block mt-0.5">
                                  {a.book_title || 'Soru Bankası'} • Sf {a.page_start}-{a.page_end} ({a.question_count} Soru)
                                </span>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

        </div>

      </main>

      {/* Video Modal */}
      {activeVideoUrl && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-900 rounded-2xl overflow-hidden max-w-2xl w-full border border-slate-700 shadow-2xl">
            <div className="p-3 bg-slate-800 flex justify-between items-center text-white text-xs">
              <span className="font-bold flex items-center gap-1.5">
                <span className="material-symbols-outlined text-rose-500">smart_display</span>
                Ders Videosu
              </span>
              <button onClick={() => setActiveVideoUrl(null)} className="text-slate-400 hover:text-white">✕</button>
            </div>
            <div className="aspect-video w-full">
              {getYouTubeEmbedUrl(activeVideoUrl) ? (
                <iframe
                  src={getYouTubeEmbedUrl(activeVideoUrl)!}
                  title="Video Player"
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs">
                  Video yüklenemedi.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Exam Result Detailed Modal */}
      {showExamModal && examResult && (
        <div className="fixed inset-0 z-50 bg-[#091426]/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6 border border-slate-100 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="text-base font-bold text-[#091426]">{latestExam?.title}</h3>
                <p className="text-xs text-slate-400">Detaylı Sınav Karnesi & Net Sıralama Dökümü</p>
              </div>
              <button onClick={() => setShowExamModal(false)} className="text-slate-400 hover:text-slate-700">✕</button>
            </div>

            <div className="space-y-4">
              {/* Rankings Grid */}
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-3 rounded-2xl bg-blue-50 border border-blue-100">
                  <span className="text-[10px] font-bold text-blue-700 uppercase">TYT Sıran</span>
                  <div className="text-lg font-black text-[#0058be]">#{examResult.rank_tyt || examResult.rank_in_class}</div>
                </div>

                <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-100">
                  <span className="text-[10px] font-bold text-emerald-700 uppercase">AYT SAY Sıran</span>
                  <div className="text-lg font-black text-emerald-700">#{examResult.rank_ayt_say || '-'}</div>
                </div>

                <div className="p-3 rounded-2xl bg-purple-50 border border-purple-100">
                  <span className="text-[10px] font-bold text-purple-700 uppercase">AYT EA Sıran</span>
                  <div className="text-lg font-black text-purple-700">#{examResult.rank_ayt_ea || '-'}</div>
                </div>
              </div>

              {/* Total Banner */}
              <div className="p-4 bg-gradient-to-r from-[#091426] to-[#0058be] text-white rounded-2xl flex justify-between items-center">
                <div>
                  <span className="text-[10px] text-blue-200 uppercase font-bold">Toplam TYT Net</span>
                  <div className="text-2xl font-black">{examResult.tyt_net || examResult.net_score} NET</div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-blue-200 uppercase font-bold">ÖSYM Tahmini Puan</span>
                  <div className="text-2xl font-black">{examResult.total_score}</div>
                </div>
              </div>

              {/* Subjects */}
              <div className="space-y-2 text-xs">
                <div className="flex justify-between p-2.5 bg-slate-50 rounded-xl">
                  <span className="font-bold text-slate-700">Türkçe (40 Soru)</span>
                  <span className="font-mono">{examResult.scores.tr_t}D / {examResult.scores.tr_f}Y = {(examResult.scores.tr_t - examResult.scores.tr_f/4).toFixed(2)} Net</span>
                </div>
                <div className="flex justify-between p-2.5 bg-slate-50 rounded-xl">
                  <span className="font-bold text-slate-700">Temel Matematik (40 Soru)</span>
                  <span className="font-mono">{examResult.scores.mat_t}D / {examResult.scores.mat_f}Y = {(examResult.scores.mat_t - examResult.scores.mat_f/4).toFixed(2)} Net</span>
                </div>
                <div className="flex justify-between p-2.5 bg-slate-50 rounded-xl">
                  <span className="font-bold text-slate-700">Fen Bilimleri (20 Soru)</span>
                  <span className="font-mono">{examResult.scores.fen_t}D / {examResult.scores.fen_f}Y = {(examResult.scores.fen_t - examResult.scores.fen_f/4).toFixed(2)} Net</span>
                </div>
                <div className="flex justify-between p-2.5 bg-slate-50 rounded-xl">
                  <span className="font-bold text-slate-700">Sosyal Bilgiler (20 Soru)</span>
                  <span className="font-mono">{examResult.scores.sos_t}D / {examResult.scores.sos_f}Y = {(examResult.scores.sos_t - examResult.scores.sos_f/4).toFixed(2)} Net</span>
                </div>
                
                {examResult.scores.ayt_mat_t !== undefined && (
                  <div className="flex justify-between p-2.5 bg-emerald-50 text-emerald-800 rounded-xl">
                    <span className="font-bold">AYT Matematik</span>
                    <span className="font-mono font-bold">{examResult.scores.ayt_mat_t}D / {examResult.scores.ayt_mat_f || 0}Y</span>
                  </div>
                )}

                {examResult.scores.fiz_t !== undefined && (
                  <div className="flex justify-between p-2.5 bg-emerald-50 text-emerald-800 rounded-xl">
                    <span className="font-bold">AYT Fen (Fiz-Kim-Biy)</span>
                    <span className="font-mono font-bold">F:{examResult.scores.fiz_t}D K:{examResult.scores.kim_t || 0}D B:{examResult.scores.biy_t || 0}D</span>
                  </div>
                )}

                {examResult.scores.edb_t !== undefined && (
                  <div className="flex justify-between p-2.5 bg-purple-50 text-purple-800 rounded-xl">
                    <span className="font-bold">AYT Edebiyat - Sosyal-1</span>
                    <span className="font-mono font-bold">Edb:{examResult.scores.edb_t}D Tar:{examResult.scores.tar1_t || 0}D Cog:{examResult.scores.cog1_t || 0}D</span>
                  </div>
                )}
              </div>
            </div>
            
            <div className="mt-4 pt-3 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-sm">print</span>
                Karneyi Yazdır
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Student Booking Modal */}
      {bookingSlot && (
        <div className="fixed inset-0 z-50 bg-[#091426]/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 border border-slate-100 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#0058be] flex items-center justify-center">
                  <span className="material-symbols-outlined text-lg">event_available</span>
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Etüt Randevusu Onayla</h3>
                  <p className="text-xs text-slate-400">Pusula Kitabevi Birebir Çalışma</p>
                </div>
              </div>
              <button
                onClick={() => setBookingSlot(null)}
                className="text-slate-400 hover:text-slate-700 p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleConfirmBooking} className="space-y-4 mt-4 text-xs">
              
              {/* Selected Slot Information */}
              <div className="p-3.5 rounded-2xl bg-blue-50/70 border border-blue-100 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-semibold">Öğretmen:</span>
                  <span className="font-black text-blue-900">{bookingSlot.coach_name}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-semibold">Ders / Alan:</span>
                  <span className="font-bold text-[#0058be]">{bookingSlot.subject}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-semibold">Saat & Gün:</span>
                  <span className="font-extrabold text-slate-800">
                    {bookingSlot.day_of_week} ({bookingSlot.start_time} - {bookingSlot.end_time})
                  </span>
                </div>
                {bookingSlot.room_or_desk && (
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 font-semibold">Yer:</span>
                    <span className="font-medium text-slate-600">{bookingSlot.room_or_desk}</span>
                  </div>
                )}
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Randevu Tarihi (Değiştirebilirsiniz)
                </label>
                <input
                  type="date"
                  value={bookingDate}
                  onChange={e => setBookingDate(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#0058be] font-bold"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Çalışmak İstediğin Konu / Soruların (Opsiyonel)
                </label>
                <textarea
                  value={bookingTopicNotes}
                  onChange={e => setBookingTopicNotes(e.target.value)}
                  placeholder="Örn: 3D Matematik kitabındaki Türev testinden takıldığım 10 soruyu çözmek istiyorum."
                  rows={3}
                  className="w-full p-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#0058be]"
                />
                <span className="text-[10px] text-slate-400 mt-0.5 block">
                  Öğretmeniniz görüşme öncesinde konuya hazırlanacaktır.
                </span>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setBookingSlot(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold hover:bg-slate-200 transition"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#0058be] text-white font-bold hover:bg-blue-700 transition flex items-center gap-1.5 shadow-md shadow-blue-900/20"
                >
                  <span className="material-symbols-outlined text-base">check_circle</span>
                  Randevumu Onayla
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
