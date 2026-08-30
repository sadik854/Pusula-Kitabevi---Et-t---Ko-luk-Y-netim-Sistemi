import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { db } from '../../lib/supabase';
import { EtutSlot, EtutAppointment, Student } from '../../types';
import { showToast } from '../common/ToastContainer';

export const EtutAppointmentsView: React.FC = () => {
  const { currentUser } = useAuth();
  const [, setRefresh] = useState(0);

  // Subscribe to DB updates
  useEffect(() => {
    const unsub = db.subscribe(() => setRefresh(r => r + 1));
    return unsub;
  }, []);

  const [activeTab, setActiveTab] = useState<'calendar' | 'slots'>('calendar');
  const [selectedCoachFilter, setSelectedCoachFilter] = useState<string>('all');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modals
  const [isAddSlotModalOpen, setIsAddSlotModalOpen] = useState(false);
  const [isBookManualModalOpen, setIsBookManualModalOpen] = useState(false);
  const [completingAppointment, setCompletingAppointment] = useState<EtutAppointment | null>(null);
  const [completionNotes, setCompletionNotes] = useState('');

  // Add Slot Form State
  const [slotCoachId, setSlotCoachId] = useState(currentUser?.id || db.profiles.find(p => p.role === 'admin' || p.role === 'coach')?.id || 'admin');
  const [slotDay, setSlotDay] = useState<'Pazartesi' | 'Salı' | 'Çarşamba' | 'Perşembe' | 'Cuma' | 'Cumartesi' | 'Pazar'>('Salı');
  const [slotStartTime, setSlotStartTime] = useState('16:30');
  const [slotEndTime, setSlotEndTime] = useState('17:15');
  const [slotSubject, setSlotSubject] = useState('TYT & AYT Matematik Birebir');
  const [slotRoom, setSlotRoom] = useState('Etüt Odası A - Birebir Masası 1');

  // Manual Booking Form State
  const [manualSlotId, setManualSlotId] = useState('');
  const [manualStudentId, setManualStudentId] = useState(db.students[0]?.id || '');
  const [manualDate, setManualDate] = useState(new Date().toISOString().split('T')[0]);
  const [manualTopic, setManualTopic] = useState('');

  const slots = db.etutSlots;
  const appointments = db.etutAppointments;
  const students = db.students;

  // Filtered Appointments
  const filteredAppointments = appointments.filter(apt => {
    const matchesCoach = selectedCoachFilter === 'all' || apt.coach_id === selectedCoachFilter;
    const matchesStatus = selectedStatusFilter === 'all' || apt.status === selectedStatusFilter;
    const matchesSearch = apt.student_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          apt.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (apt.topic_or_notes && apt.topic_or_notes.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCoach && matchesStatus && matchesSearch;
  });

  // Filtered Slots
  const filteredSlots = slots.filter(s => {
    return selectedCoachFilter === 'all' || s.coach_id === selectedCoachFilter;
  });

  // KPI Calculations
  const totalSlots = slots.length;
  const activeSlotsCount = slots.filter(s => s.is_active).length;
  const scheduledCount = appointments.filter(a => a.status === 'scheduled').length;
  const completedCount = appointments.filter(a => a.status === 'completed').length;

  const handleCreateSlot = (e: React.FormEvent) => {
    e.preventDefault();
    const coach = db.profiles.find(p => p.id === slotCoachId);
    const coachName = coach?.full_name || currentUser?.full_name || 'Yönetici';

    db.addEtutSlot({
      coach_id: slotCoachId,
      coach_name: coachName,
      day_of_week: slotDay,
      start_time: slotStartTime,
      end_time: slotEndTime,
      subject: slotSubject,
      quota: 1,
      is_active: true,
      room_or_desk: slotRoom,
    });

    setIsAddSlotModalOpen(false);
    showToast('Boş Saat Eklendi', `${coachName} için ${slotDay} ${slotStartTime}-${slotEndTime} saati sisteme tanımlandı.`, 'success');
  };

  const handleManualBooking = (e: React.FormEvent) => {
    e.preventDefault();
    const slot = slots.find(s => s.id === manualSlotId);
    const student = students.find(s => s.id === manualStudentId);

    if (!slot || !student) {
      showToast('Hata', 'Lütfen geçerli bir saat dilimi ve öğrenci seçin.', 'error');
      return;
    }

    const result = db.bookEtutAppointment({
      slot_id: slot.id,
      coach_id: slot.coach_id,
      coach_name: slot.coach_name,
      student_id: student.id,
      student_name: student.full_name,
      student_number: student.student_number,
      grade_level: student.grade_level,
      date: manualDate,
      day_of_week: slot.day_of_week,
      start_time: slot.start_time,
      end_time: slot.end_time,
      subject: slot.subject,
      topic_or_notes: manualTopic || 'Rehberlik / Soru Çözümü'
    });

    if (result.success) {
      setIsBookManualModalOpen(false);
      setManualTopic('');
      showToast('Randevu Oluşturuldu', `${student.full_name} için ${manualDate} saat ${slot.start_time} randevusu kaydedildi.`, 'success');
    } else {
      showToast('Çakışma / Hata', result.message, 'error');
    }
  };

  const handleCancelAppointment = (aptId: string | number) => {
    const reason = prompt('Lütfen iptal gerekçesini giriniz:');
    if (reason !== null) {
      db.cancelEtutAppointment(aptId, reason);
      showToast('Randevu İptal Edildi', 'Etüt randevusu iptal edildi ve veliye SMS gönderildi.', 'info');
    }
  };

  const handleCompleteAppointment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!completingAppointment) return;
    db.completeEtutAppointment(completingAppointment.id, completionNotes);
    setCompletingAppointment(null);
    setCompletionNotes('');
    showToast('Etüt Tamamlandı', 'Etüt değerlendirme notları başarıyla kaydedildi.', 'success');
  };

  const daysList: Array<'Pazartesi' | 'Salı' | 'Çarşamba' | 'Perşembe' | 'Cuma' | 'Cumartesi' | 'Pazar'> = [
    'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'
  ];

  return (
    <div className="space-y-6 pb-20">
      
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-[#091426] via-[#0f2347] to-[#0058be] text-white rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-bold text-blue-200">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              PUSULA KİTABEVİ • ETÜT & RANDEVU MERKEZİ
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              Birebir Etüt & Ders Randevu Modülü
            </h1>
            <p className="text-xs sm:text-sm text-blue-100/80 leading-relaxed">
              Yetkili öğretmenler ve yöneticiler haftalık boş etüt saatlerini sisteme tanımlar. Öğrenciler portaldan çakışmasız randevularını seçip koçluğa katılır.
            </p>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap gap-2.5 shrink-0">
            <button
              onClick={() => setIsAddSlotModalOpen(true)}
              className="px-4 py-2.5 rounded-2xl bg-white text-[#091426] hover:bg-blue-50 font-bold text-xs transition shadow-lg flex items-center gap-2 cursor-pointer"
            >
              <span className="material-symbols-outlined text-lg text-[#0058be]">add_alarm</span>
              Boş Saat Tanımla
            </button>
            <button
              onClick={() => setIsBookManualModalOpen(true)}
              className="px-4 py-2.5 rounded-2xl bg-[#0058be] hover:bg-blue-600 border border-blue-400/40 text-white font-bold text-xs transition shadow-lg flex items-center gap-2 cursor-pointer"
            >
              <span className="material-symbols-outlined text-lg">event_available</span>
              Manuel Randevu Yaz
            </button>
          </div>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">Tanımlı Boş Saatler</span>
            <span className="p-2 rounded-xl bg-blue-50 text-[#0058be] material-symbols-outlined text-xl">schedule</span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900">{totalSlots}</span>
            <span className="text-xs font-semibold text-emerald-600">({activeSlotsCount} Aktif)</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Haftalık tanımlı etüt seansları</p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">Planlanan Randevular</span>
            <span className="p-2 rounded-xl bg-amber-50 text-amber-600 material-symbols-outlined text-xl">event</span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900">{scheduledCount}</span>
            <span className="text-xs font-semibold text-amber-600">Öğrenci Rezerve Etti</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Yaklaşan birebir seanslar</p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">Tamamlanan Etütler</span>
            <span className="p-2 rounded-xl bg-emerald-50 text-emerald-600 material-symbols-outlined text-xl">check_circle</span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900">{completedCount}</span>
            <span className="text-xs font-semibold text-emerald-600">Görüşme Yapıldı</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Notları sisteme girildi</p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">Aktif Yönetici & Koçlar</span>
            <span className="p-2 rounded-xl bg-purple-50 text-purple-600 material-symbols-outlined text-xl">diversity_3</span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900">{db.profiles.filter(p => p.role === 'admin' || p.role === 'coach').length}</span>
            <span className="text-xs font-semibold text-purple-600">Yetkili Personel</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Etüt & koçluk kadrosu</p>
        </div>
      </div>

      {/* Main Container with Tabs */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        
        {/* Navigation & Filter Bar */}
        <div className="p-4 sm:p-5 border-b border-slate-100 space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            
            {/* View Switcher Tabs */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-2xl">
              <button
                onClick={() => setActiveTab('calendar')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                  activeTab === 'calendar'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <span className="material-symbols-outlined text-base">calendar_month</span>
                Randevu Listesi & Talepler ({appointments.length})
              </button>

              <button
                onClick={() => setActiveTab('slots')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                  activeTab === 'slots'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <span className="material-symbols-outlined text-base">more_time</span>
                Haftalık Boş Saat Tanımları ({slots.length})
              </button>
            </div>

            {/* Coach Filter Chips */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1">
                Öğretmen / Koç:
              </span>
              <button
                onClick={() => setSelectedCoachFilter('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  selectedCoachFilter === 'all'
                    ? 'bg-[#0058be] text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Tümü
              </button>
              {db.profiles.filter(p => p.role === 'admin' || p.role === 'coach').map(chip => (
                <button
                  key={chip.id}
                  onClick={() => setSelectedCoachFilter(chip.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    selectedCoachFilter === chip.id
                      ? 'bg-[#0058be] text-white shadow-2xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {chip.full_name} ({chip.role === 'admin' ? 'Yönetici' : 'Koç'})
                </button>
              ))}
            </div>

          </div>

          {/* Search and Secondary Filter */}
          {activeTab === 'calendar' && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-100">
              <div className="relative w-full sm:w-80">
                <span className="material-symbols-outlined absolute left-3 top-2.5 text-slate-400 text-sm">search</span>
                <input
                  type="text"
                  placeholder="Öğrenci veya konu ara..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#0058be]"
                />
              </div>

              <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto no-scrollbar">
                {[
                  { id: 'all', label: 'Tüm Durumlar' },
                  { id: 'scheduled', label: 'Planlandı' },
                  { id: 'completed', label: 'Tamamlandı' },
                  { id: 'cancelled', label: 'İptal' },
                ].map(chip => (
                  <button
                    key={chip.id}
                    onClick={() => setSelectedStatusFilter(chip.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold shrink-0 transition ${
                      selectedStatusFilter === chip.id
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Tab 1: Booked Appointments List */}
        {activeTab === 'calendar' && (
          <div className="p-4 sm:p-6">
            {filteredAppointments.length === 0 ? (
              <div className="text-center py-12 text-slate-400">
                <span className="material-symbols-outlined text-5xl mb-2 text-slate-300">event_busy</span>
                <p className="text-sm font-semibold">Bu filtrelere uygun randevu bulunamadı.</p>
                <p className="text-xs text-slate-400 mt-1">Öğrenciler portaldan randevu aldığında veya siz manuel oluşturduğunuzda burada listelenecektir.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredAppointments.map(apt => {
                  const isScheduled = apt.status === 'scheduled';
                  const isCompleted = apt.status === 'completed';
                  const isCancelled = apt.status === 'cancelled';

                  const isSelin = apt.coach_id === 'prof-coach-01';

                  return (
                    <div
                      key={apt.id}
                      className={`rounded-2xl border p-4.5 space-y-3.5 transition-all flex flex-col justify-between ${
                        isScheduled
                          ? 'bg-white border-blue-200 shadow-sm hover:border-blue-400'
                          : isCompleted
                          ? 'bg-emerald-50/40 border-emerald-200'
                          : 'bg-slate-50 border-slate-200 opacity-70'
                      }`}
                    >
                      <div>
                        {/* Header: Date and Status Badge */}
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-black text-slate-900">
                                {apt.date}
                              </span>
                              <span className="text-[11px] font-bold text-slate-500">
                                ({apt.day_of_week})
                              </span>
                            </div>
                            <div className="text-xs font-extrabold text-[#0058be] mt-0.5 flex items-center gap-1">
                              <span className="material-symbols-outlined text-sm">schedule</span>
                              {apt.start_time} - {apt.end_time}
                            </div>
                          </div>

                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              isScheduled
                                ? 'bg-blue-100 text-blue-800 border border-blue-200'
                                : isCompleted
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                : 'bg-slate-200 text-slate-600'
                            }`}
                          >
                            {isScheduled ? 'Planlandı' : isCompleted ? 'Tamamlandı' : 'İptal'}
                          </span>
                        </div>

                        {/* Coach & Student Details */}
                        <div className="mt-3.5 pt-3 border-t border-slate-100 space-y-2 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="text-slate-400 font-semibold">Öğretmen:</span>
                            <span className={`font-bold px-2 py-0.5 rounded-md ${
                              isSelin ? 'bg-blue-50 text-blue-700' : 'bg-indigo-50 text-indigo-700'
                            }`}>
                              {apt.coach_name}
                            </span>
                          </div>

                          <div className="flex items-center justify-between">
                            <span className="text-slate-400 font-semibold">Öğrenci:</span>
                            <span className="font-bold text-slate-900 flex items-center gap-1">
                              <span className="material-symbols-outlined text-sm text-slate-400">person</span>
                              {apt.student_name}
                            </span>
                          </div>

                          <div className="flex items-center justify-between">
                            <span className="text-slate-400 font-semibold">Ders / Alan:</span>
                            <span className="font-semibold text-slate-700">{apt.subject}</span>
                          </div>
                        </div>

                        {/* Topic / Notes box */}
                        {apt.topic_or_notes && (
                          <div className="mt-3 p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5">
                              Öğrencinin Çalışmak İstediği Konu:
                            </span>
                            <p className="text-slate-700 font-medium leading-snug">
                              {apt.topic_or_notes}
                            </p>
                          </div>
                        )}

                        {/* Completion Feedback if completed */}
                        {isCompleted && apt.completed_notes && (
                          <div className="mt-3 p-2.5 rounded-xl bg-emerald-100/60 border border-emerald-200 text-xs text-emerald-900">
                            <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider block mb-0.5">
                              Öğretmen Görüşme Notu:
                            </span>
                            <p className="font-medium">{apt.completed_notes}</p>
                          </div>
                        )}
                      </div>

                      {/* Action buttons */}
                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                        {isScheduled ? (
                          <>
                            <button
                              onClick={() => {
                                setCompletingAppointment(apt);
                                setCompletionNotes('');
                              }}
                              className="flex-1 py-1.5 px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition flex items-center justify-center gap-1 shadow-2xs"
                            >
                              <span className="material-symbols-outlined text-sm">check</span>
                              Tamamlandı
                            </button>

                            <button
                              onClick={() => handleSendReminderSms(apt)}
                              title="Veliye / Öğrenciye SMS Hatırlat"
                              className="p-1.5 rounded-xl bg-blue-50 text-[#0058be] hover:bg-blue-100 text-xs font-bold transition"
                            >
                              <span className="material-symbols-outlined text-base">sms</span>
                            </button>

                            <button
                              onClick={() => {
                                if (confirm(`${apt.student_name} randevusunu iptal etmek istediğinize emin misiniz?`)) {
                                  db.cancelEtutAppointment(apt.id, 'Öğretmen paneli üzerinden iptal edildi.');
                                  showToast('Randevu İptal Edildi', 'Randevu iptal edildi ve veliye SMS iletildi.', 'info');
                                }
                              }}
                              className="py-1.5 px-2.5 rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-bold transition"
                            >
                              İptal
                            </button>
                          </>
                        ) : (
                          <div className="w-full text-right text-[11px] text-slate-400 font-medium">
                            {isCompleted ? '✓ Bu etüt başarıyla tamamlandı' : '✕ İptal edildi'}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Weekly Slot Definitions (Teacher Availabilities) */}
        {activeTab === 'slots' && (
          <div className="p-4 sm:p-6 space-y-6">
            
            {/* Info bar */}
            <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-blue-900">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-[#0058be] text-xl shrink-0">info</span>
                <span>
                  <strong>Haftalık Şablon Mantığı:</strong> Tanımladığınız bu boş saatler her hafta otomatik olarak öğrencilerin randevu ekranına gelir. Bir öğrenci randevu aldığında o saat diğer öğrencilere otomatik olarak kapanır.
                </span>
              </div>
              <button
                onClick={() => setIsAddSlotModalOpen(true)}
                className="px-3.5 py-1.5 rounded-xl bg-[#0058be] hover:bg-blue-700 text-white font-bold text-xs shrink-0 transition"
              >
                + Yeni Saat Ekle
              </button>
            </div>

            {/* Days Grouped View */}
            <div className="space-y-4">
              {daysList.map(day => {
                const daySlots = filteredSlots.filter(s => s.day_of_week === day);

                return (
                  <div key={day} className="rounded-2xl border border-slate-200/80 overflow-hidden">
                    <div className="bg-slate-50/80 px-4 py-2.5 border-b border-slate-200/60 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-xs text-slate-800 uppercase tracking-wider">{day}</span>
                        <span className="text-[10px] font-bold text-slate-400 bg-white px-2 py-0.5 rounded-md border border-slate-200">
                          {daySlots.length} Boş Saat
                        </span>
                      </div>
                    </div>

                    <div className="p-3">
                      {daySlots.length === 0 ? (
                        <p className="text-xs text-slate-400 italic py-2 px-2">Bu gün için tanımlanmış boş etüt saati yok.</p>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                          {daySlots.map(slot => {
                            const isSelin = slot.coach_id === 'prof-coach-01';

                            return (
                              <div
                                key={slot.id}
                                className={`rounded-xl border p-3 flex flex-col justify-between gap-3 ${
                                  slot.is_active ? 'bg-white border-slate-200 hover:border-blue-300' : 'bg-slate-50 border-slate-200 opacity-60'
                                }`}
                              >
                                <div className="space-y-1.5">
                                  <div className="flex items-center justify-between">
                                    <span className="text-xs font-black text-slate-900 flex items-center gap-1">
                                      <span className="material-symbols-outlined text-sm text-[#0058be]">schedule</span>
                                      {slot.start_time} - {slot.end_time}
                                    </span>
                                    
                                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                                      isSelin ? 'bg-blue-50 text-blue-700' : 'bg-indigo-50 text-indigo-700'
                                    }`}>
                                      {slot.coach_name}
                                    </span>
                                  </div>

                                  <p className="text-xs font-bold text-slate-700">{slot.subject}</p>
                                  {slot.room_or_desk && (
                                    <p className="text-[10px] text-slate-400 flex items-center gap-1">
                                      <span className="material-symbols-outlined text-xs">room</span>
                                      {slot.room_or_desk}
                                    </p>
                                  )}
                                </div>

                                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                                  <label className="flex items-center gap-1.5 cursor-pointer text-[11px] font-semibold text-slate-600">
                                    <input
                                      type="checkbox"
                                      checked={slot.is_active}
                                      onChange={() => db.toggleEtutSlot(slot.id)}
                                      className="rounded text-[#0058be] focus:ring-[#0058be] w-3.5 h-3.5"
                                    />
                                    {slot.is_active ? 'Yayında' : 'Pasif'}
                                  </label>

                                  <button
                                    onClick={() => {
                                      if (confirm(`Bu etüt saatini silmek istediğinize emin misiniz?`)) {
                                        db.deleteEtutSlot(slot.id);
                                        showToast('Silindi', 'Etüt saati kaldırıldı.', 'info');
                                      }
                                    }}
                                    className="text-slate-400 hover:text-rose-600 p-1"
                                    title="Saati Sil"
                                  >
                                    <span className="material-symbols-outlined text-sm">delete</span>
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

          </div>
        )}

      </div>

      {/* Modal 1: Add New Available Slot */}
      {isAddSlotModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#091426]/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6 border border-slate-100 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#0058be] flex items-center justify-center">
                  <span className="material-symbols-outlined text-lg">add_alarm</span>
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Boş Etüt Saati Tanımla</h3>
                  <p className="text-xs text-slate-400">Öğretmenin müsait olduğu saat aralığını haftalık programa ekleyin.</p>
                </div>
              </div>
              <button
                onClick={() => setIsAddSlotModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateSlot} className="space-y-4 mt-4 text-xs">
              
              <div>
                <label className="block font-bold text-slate-700 mb-1">Öğretmen (Koç / Yönetici)</label>
                <select
                  value={slotCoachId}
                  onChange={e => setSlotCoachId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#0058be] font-semibold"
                >
                  {db.profiles.filter(p => p.role === 'admin' || p.role === 'coach').map(c => (
                    <option key={c.id} value={c.id}>{c.full_name} ({c.role === 'admin' ? 'Yönetici' : 'Koç'})</option>
                  ))}
                  {db.profiles.filter(p => p.role === 'admin' || p.role === 'coach').length === 0 && (
                    <option value="admin">Yönetici</option>
                  )}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Gün</label>
                  <select
                    value={slotDay}
                    onChange={e => setSlotDay(e.target.value as any)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#0058be] font-semibold"
                  >
                    {daysList.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Başlangıç Saati</label>
                  <input
                    type="time"
                    value={slotStartTime}
                    onChange={e => setSlotStartTime(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#0058be] font-semibold"
                    required
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Bitiş Saati</label>
                  <input
                    type="time"
                    value={slotEndTime}
                    onChange={e => setSlotEndTime(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#0058be] font-semibold"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Ders / Etüt Branşı</label>
                <input
                  type="text"
                  value={slotSubject}
                  onChange={e => setSlotSubject(e.target.value)}
                  placeholder="Örn: TYT/AYT Matematik Birebir, Fizik Soru Çözümü..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#0058be]"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Masa / Oda Bilgisi</label>
                <input
                  type="text"
                  value={slotRoom}
                  onChange={e => setSlotRoom(e.target.value)}
                  placeholder="Örn: Etüt Odası A - Birebir Masası 1"
                  className="w-full p-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#0058be]"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddSlotModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold hover:bg-slate-200 transition"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#0058be] text-white font-bold hover:bg-blue-700 transition"
                >
                  Boş Saati Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Manual Booking by Teacher / Admin */}
      {isBookManualModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#091426]/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6 border border-slate-100 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <span className="material-symbols-outlined text-lg">event_available</span>
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Manuel Öğrenci Randevusu Yaz</h3>
                  <p className="text-xs text-slate-400">Öğrenci adına doğrudan birebir etüt oluşturun.</p>
                </div>
              </div>
              <button
                onClick={() => setIsBookManualModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleManualBooking} className="space-y-4 mt-4 text-xs">
              
              <div>
                <label className="block font-bold text-slate-700 mb-1">Öğrenci Seçin</label>
                <select
                  value={manualStudentId}
                  onChange={e => setManualStudentId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#0058be] font-semibold"
                  required
                >
                  {students.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.full_name} ({s.student_number}) — {s.grade_level.toUpperCase()} {s.field}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Müsait Etüt Saati Seçin</label>
                <select
                  value={manualSlotId}
                  onChange={e => setManualSlotId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#0058be] font-semibold"
                  required
                >
                  <option value="">-- Saat Dilimi Seçiniz --</option>
                  {slots.filter(s => s.is_active).map(s => (
                    <option key={s.id} value={s.id}>
                      [{s.coach_name.split(' ')[0]}] {s.day_of_week} ({s.start_time} - {s.end_time}) — {s.subject}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Randevu Tarihi</label>
                <input
                  type="date"
                  value={manualDate}
                  onChange={e => setManualDate(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#0058be] font-semibold"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Çalışılacak Konu / Notlar (Opsiyonel)</label>
                <textarea
                  value={manualTopic}
                  onChange={e => setManualTopic(e.target.value)}
                  placeholder="Örn: 3D TYT Matematik kitabından Parabol testi ve yapamadığı sorular"
                  rows={2}
                  className="w-full p-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#0058be]"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsBookManualModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold hover:bg-slate-200 transition"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#0058be] text-white font-bold hover:bg-blue-700 transition"
                >
                  Randevuyu Onayla & Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 3: Complete Appointment & Feedback Notes */}
      {completingAppointment && (
        <div className="fixed inset-0 z-50 bg-[#091426]/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6 border border-slate-100 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">Etüt Görüşmesini Tamamla</h3>
                <p className="text-xs text-slate-400">
                  {completingAppointment.student_name} ({completingAppointment.subject})
                </p>
              </div>
              <button
                onClick={() => setCompletingAppointment(null)}
                className="text-slate-400 hover:text-slate-700 p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCompleteAppointmentSubmit} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Öğretmen Değerlendirmesi & Görüşme Notu
                </label>
                <textarea
                  value={completionNotes}
                  onChange={e => setCompletionNotes(e.target.value)}
                  placeholder="Örn: Ahmet ile parabol grafikleri ve tepe noktası konuları çalışıldı. Kitaptaki 4 testten yapamadığı 12 soru çözüldü, eksikliği giderildi."
                  rows={4}
                  className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#0058be]"
                  required
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCompletingAppointment(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold hover:bg-slate-200 transition"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 text-white font-bold hover:bg-emerald-700 transition"
                >
                  Tamamlandı Olarak İşle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
