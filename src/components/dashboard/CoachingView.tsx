import React, { useState, useMemo, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { db } from '../../lib/supabase';
import { Student, StudentBook, BookTopic, Assignment, AssignmentStatus, GradeLevel } from '../../types';
import { showToast } from '../common/ToastContainer';
import { StudentDetailAnalysisModal } from './StudentDetailAnalysisModal';
import { BookCatalogAndAddModal } from './BookCatalogAndAddModal';
import { StudentBookDetailModal } from './StudentBookDetailModal';
import { getSubjectsForGrade, getTopicsForGradeAndSubject, getGradeLabel } from '../../lib/curriculumCatalog';

export const CoachingView: React.FC = () => {
  const students = db.students;
  const [selectedStudentId, setSelectedStudentId] = useState<string>(students[0]?.id || '');
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [isBookModalOpen, setIsBookModalOpen] = useState(false);
  const [isAnalysisModalOpen, setIsAnalysisModalOpen] = useState(false);
  const [selectedStudentBookForDetail, setSelectedStudentBookForDetail] = useState<StudentBook | null>(null);
  const [activeVideoUrl, setActiveVideoUrl] = useState<string | null>(null);

  const selectedStudent = students.find(s => s.id === selectedStudentId) || students[0];

  // Dynamic subjects based on student grade
  const availableSubjects = useMemo(() => {
    return getSubjectsForGrade(selectedStudent?.grade_level);
  }, [selectedStudent?.grade_level]);

  // New Assignment Form State
  const [selectedSubject, setSelectedSubject] = useState<string>('Türk Dili ve Edebiyatı');
  const [selectedTopicId, setSelectedTopicId] = useState<string>('');
  const [selectedTopicName, setSelectedTopicName] = useState<string>('');
  const [selectedBookId, setSelectedBookId] = useState<string>('');
  const [pageStart, setPageStart] = useState<number>(1);
  const [pageEnd, setPageEnd] = useState<number>(20);
  const [questionCount, setQuestionCount] = useState<number>(40);
  const [videoUrl, setVideoUrl] = useState<string>('');
  const [dayOfWeek, setDayOfWeek] = useState<any>('Pazartesi');
  const [dueDate, setDueDate] = useState<string>('2025-03-03');
  const [coachNotes, setCoachNotes] = useState<string>('');

  // Keep selectedSubject in sync with available subjects for student
  useEffect(() => {
    if (availableSubjects.length > 0 && !availableSubjects.includes(selectedSubject)) {
      setSelectedSubject(availableSubjects[0]);
    }
  }, [availableSubjects, selectedSubject]);

  // Dynamic topics from curriculum catalog based on student's grade & selected subject
  const currentCurriculumTopics = useMemo(() => {
    return getTopicsForGradeAndSubject(selectedStudent?.grade_level, selectedSubject);
  }, [selectedStudent?.grade_level, selectedSubject]);

  // Student books
  const studentBooks = db.studentBooks.filter(sb => sb.student_id === selectedStudent?.id);

  // Topics for selected book in assignment modal
  const activeSelectedStudentBook = studentBooks.find(b => b.book_id === selectedBookId);
  const activeBookTopics = activeSelectedStudentBook?.topics || [];

  // Student weekly assignments
  const studentAssignments = db.assignments.filter(a => a.student_id === selectedStudent?.id);

  const daysOfWeek = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];

  const handleStatusChange = (asgId: string | number, newStatus: AssignmentStatus) => {
    db.updateAssignmentStatus(asgId, newStatus);
    if (newStatus === 'completed' || newStatus === 'yapildi') {
      confetti({
        particleCount: 70,
        spread: 60,
        origin: { y: 0.7 }
      });
      showToast('Tebrikler!', 'Ödev başarıyla tamamlandı olarak işaretlendi.', 'success');
    } else {
      showToast('Durum Güncellendi', `Ödev durumu "${newStatus}" olarak kaydedildi.`, 'info');
    }
  };

  const handleAddAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;

    const topic = db.curriculumTopics.find(t => t.id === selectedTopicId);
    const book = db.books.find(b => b.id === selectedBookId);

    const finalTopicName = selectedTopicName.trim() || topic?.topic_name || selectedSubject + ' Çalışması';

    db.addAssignment({
      student_id: selectedStudent.id,
      coach_id: selectedStudent.assigned_coach_id,
      subject: selectedSubject,
      topic_id: selectedTopicId || undefined,
      topic_name: finalTopicName,
      book_id: selectedBookId || undefined,
      book_title: book?.title || activeSelectedStudentBook?.book_title,
      video_url: videoUrl || undefined,
      page_start: pageStart,
      page_end: pageEnd,
      question_count: questionCount,
      due_date: dueDate,
      day_of_week: dayOfWeek,
      status: 'pending',
      coach_notes: coachNotes
    });

    showToast('Ödev Eklendi', `${selectedStudent.full_name} için ${dayOfWeek} gününe "${finalTopicName}" ödevi atandı.`, 'success');
    setIsAssignModalOpen(false);
    setSelectedTopicName('');
    setCoachNotes('');
    setVideoUrl('');
  };

  // Quick select a topic from active book in the assignment modal
  const handleSelectBookTopicForAssignment = (topic: BookTopic) => {
    setSelectedTopicName(topic.topic_name);
    setPageStart(topic.page_start);
    setPageEnd(topic.page_end);
    if (topic.question_count) {
      setQuestionCount(topic.question_count);
    } else {
      setQuestionCount((topic.page_end - topic.page_start + 1) * 3);
    }
    showToast('Konu Seçildi', `"${topic.topic_name}" için sf. ${topic.page_start}-${topic.page_end} (${topic.question_count || 40} soru) ayarlandı.`, 'info');
  };

  // Trigger assignment from the Book Detail Modal
  const handleTriggerAssignFromTopic = (topic: BookTopic, sb: StudentBook) => {
    setSelectedSubject(sb.subject);
    setSelectedBookId(sb.book_id);
    setSelectedTopicName(topic.topic_name);
    setPageStart(topic.page_start);
    setPageEnd(topic.page_end);
    setQuestionCount(topic.question_count || (topic.page_end - topic.page_start + 1) * 3);
    setIsAssignModalOpen(true);
  };

  const handleDeleteStudentBook = (sbId: string | number, title?: string) => {
    if (confirm(`"${title || 'Kitap'}" kitabını öğrencinin envanterinden kaldırmak istediğinize emin misiniz?`)) {
      db.deleteStudentBook(sbId);
      showToast('Kitap Kaldırıldı', 'Kitap öğrenci envanterinden silindi.', 'info');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  // Helper to extract YouTube ID
  const getYouTubeEmbedUrl = (url: string) => {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? `https://www.youtube.com/embed/${match[2]}` : null;
  };

  return (
    <div className="space-y-6">
      
      {/* Printable A4 Weekly Schedule (Visible during print & printable view) */}
      <div className="hidden print:block printable-area p-6 bg-white">
        <div className="text-center border-b-2 border-slate-900 pb-4 mb-4">
          <h1 className="text-xl font-black text-slate-900 uppercase">AKADEMİK MERKEZ - HAFTALIK KOÇLUK VE ÇALIŞMA PROGRAMI</h1>
          <div className="flex justify-between text-xs font-bold text-slate-700 mt-2">
            <span>ÖĞRENCİ: {selectedStudent?.full_name} ({selectedStudent?.grade_level.toUpperCase()} - {selectedStudent?.field})</span>
            <span>KOÇ: {selectedStudent?.assigned_coach_name}</span>
            <span>HEDEF: {selectedStudent?.target_major_or_school}</span>
          </div>
        </div>

        <div className="space-y-4">
          {daysOfWeek.map(day => {
            const dayAsgs = studentAssignments.filter(a => a.day_of_week === day);
            return (
              <div key={day} className="border border-slate-300 rounded-lg p-3">
                <h3 className="font-bold text-xs uppercase bg-slate-100 p-1 rounded text-slate-800">{day}</h3>
                {dayAsgs.length === 0 ? (
                  <p className="text-[10px] text-slate-400 italic py-1">Serbest tekrar ve konu pekiştirme</p>
                ) : (
                  <div className="mt-1.5 space-y-1">
                    {dayAsgs.map(a => (
                      <div key={a.id} className="text-xs flex justify-between items-center py-1 border-b border-slate-100 last:border-0">
                        <div>
                          <strong className="text-slate-900">[{a.subject}]</strong> {a.topic_name} — {a.book_title || 'Soru Bankası'} (Sf: {a.page_start}-{a.page_end})
                          {a.coach_notes && <span className="block text-[10px] text-slate-500">Not: {a.coach_notes}</span>}
                        </div>
                        <div className="font-bold text-slate-700 text-[11px] shrink-0 ml-4">
                          {a.question_count} Soru [  ]
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-8 pt-4 border-t border-slate-400 flex justify-between text-xs text-slate-600">
          <div>Öğrenci İmzası: ___________________</div>
          <div>Danışman Koç İmzası: ___________________</div>
        </div>
      </div>

      {/* Screen Interactive Master-Detail View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 no-print">
        
        {/* Left Column (4 cols): Student Selector & Resource Inventory */}
        <div className="lg:col-span-4 space-y-5">
          
          {/* Student Selector Card */}
          <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
              Öğrenci Seçimi
            </h3>

            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {students.map(stu => {
                const isSelected = stu.id === selectedStudent?.id;
                return (
                  <button
                    key={stu.id}
                    onClick={() => setSelectedStudentId(stu.id)}
                    className={`w-full p-3 rounded-2xl text-left transition flex items-center justify-between border ${
                      isSelected
                        ? 'bg-blue-50/80 border-[#0058be] text-[#0058be] shadow-xs'
                        : 'bg-slate-50/70 border-slate-100 hover:bg-slate-100/70 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 overflow-hidden">
                      <img
                        src={stu.avatar_url}
                        alt={stu.full_name}
                        className="w-8 h-8 rounded-full object-cover shrink-0"
                      />
                      <div className="overflow-hidden">
                        <span className="font-bold text-xs block truncate text-[#091426]">{stu.full_name}</span>
                        <span className="text-[10px] text-slate-400 font-medium">{getGradeLabel(stu.grade_level)} • {stu.field}</span>
                      </div>
                    </div>
                    {isSelected && (
                      <span className="material-symbols-outlined text-base text-[#0058be]">check_circle</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Student Resource Books & Progress */}
          <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Kaynak Envanteri</h3>
                <p className="text-xs font-extrabold text-[#091426]">{selectedStudent?.full_name}</p>
              </div>
              <button
                onClick={() => setIsBookModalOpen(true)}
                className="px-2.5 py-1.5 rounded-xl bg-blue-50 hover:bg-[#0058be] hover:text-white text-[#0058be] text-xs font-bold transition flex items-center gap-1 shadow-2xs"
              >
                <span className="material-symbols-outlined text-sm">add_circle</span>
                + Kitap Ekle / Tanımla
              </button>
            </div>

            <div className="space-y-2.5">
              {studentBooks.length === 0 ? (
                <div className="p-5 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                  <span className="material-symbols-outlined text-2xl text-slate-400 mb-1">auto_stories</span>
                  <p className="text-xs text-slate-500 font-semibold">Henüz atanmış kaynak kitap bulunmuyor.</p>
                  <button
                    onClick={() => setIsBookModalOpen(true)}
                    className="mt-2 text-xs font-bold text-[#0058be] hover:underline"
                  >
                    + Hemen Kitap Ekle & Konuları Otomatik Çıkar
                  </button>
                </div>
              ) : (
                studentBooks.map(sb => {
                  const percent = Math.round((sb.current_page / sb.total_pages) * 100);
                  const topicCount = sb.topics?.length || 0;
                  return (
                    <div 
                      key={sb.id} 
                      className="p-3.5 rounded-2xl bg-[#f8f9ff] hover:bg-blue-50/40 border border-slate-200/80 transition space-y-2.5 group"
                    >
                      <div className="flex justify-between items-start">
                        <div className="cursor-pointer" onClick={() => setSelectedStudentBookForDetail(sb)}>
                          <h4 className="text-xs font-bold text-slate-900 group-hover:text-[#0058be] transition">
                            {sb.book_title}
                          </h4>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[10px] text-slate-500 font-medium">{sb.publisher} • {sb.subject}</span>
                            <span className="px-1.5 py-0.2 rounded bg-blue-100 text-blue-800 text-[9px] font-extrabold">
                              {topicCount} Konu
                            </span>
                          </div>
                        </div>
                        <span className="text-[11px] font-black text-[#0058be] font-mono">%{percent}</span>
                      </div>
                      
                      <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                        <div className="bg-[#0058be] h-full transition-all" style={{ width: `${percent}%` }} />
                      </div>

                      <div className="flex justify-between items-center text-[10px] text-slate-500 pt-0.5">
                        <span className="font-mono">Sf: {sb.current_page} / {sb.total_pages}</span>
                        
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setSelectedStudentBookForDetail(sb)}
                            className="text-[#0058be] font-bold hover:underline flex items-center gap-0.5"
                          >
                            <span className="material-symbols-outlined text-xs">format_list_bulleted</span>
                            İçindekiler ({topicCount})
                          </button>
                          <span>•</span>
                          <button
                            onClick={() => {
                              const newP = prompt(`Yeni sayfa numarasını giriniz (Mevcut: ${sb.current_page}):`, String(sb.current_page));
                              if (newP && !isNaN(Number(newP))) {
                                db.updateStudentBookProgress(sb.id, Number(newP));
                                showToast('İlerleme Kaydedildi', `${sb.book_title} sayfa sayısı güncellendi.`, 'success');
                              }
                            }}
                            className="text-slate-600 hover:text-slate-900 font-semibold"
                          >
                            Güncelle
                          </button>
                          <span>•</span>
                          <button
                            onClick={() => handleDeleteStudentBook(sb.id, sb.book_title)}
                            className="text-rose-500 hover:text-rose-700"
                            title="Kitabı Kaldır"
                          >
                            <span className="material-symbols-outlined text-xs">delete</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

        </div>

        {/* Right Column (8 cols): Weekly Planner Timetable Grid & Actions */}
        <div className="lg:col-span-8 space-y-5">
          
          {/* Header Action Bar */}
          <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#0058be]">Haftalık Çalışma Çizelgesi</span>
              <h2 className="text-lg font-black text-[#091426]">{selectedStudent?.full_name}</h2>
              <p className="text-xs text-slate-500">Koç: {selectedStudent?.assigned_coach_name} | Hedef: {selectedStudent?.target_major_or_school}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setIsAnalysisModalOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-bold transition flex items-center gap-1.5 shadow-2xs"
              >
                <span className="material-symbols-outlined text-base text-indigo-600">insights</span>
                Net & Gelişim Analizi
              </button>

              <button
                onClick={handlePrint}
                className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-base">print</span>
                Programı Yazdır / PDF
              </button>

              <button
                onClick={() => setIsAssignModalOpen(true)}
                className="px-4 py-2 rounded-xl bg-[#0058be] hover:bg-[#00479e] text-white text-xs font-bold transition shadow flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-base">add_task</span>
                Yeni Ödev Tanımla
              </button>
            </div>
          </div>

          {/* Days Timetable Grid */}
          <div className="space-y-4">
            {daysOfWeek.map(day => {
              const dayAssignments = studentAssignments.filter(a => a.day_of_week === day);

              return (
                <div key={day} className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                  
                  {/* Day Header */}
                  <div className="bg-[#f8f9ff] px-4 py-2.5 border-b border-slate-100 flex justify-between items-center">
                    <span className="text-xs font-black text-[#091426] uppercase tracking-wider flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-[#0058be]"></span>
                      {day}
                    </span>
                    <span className="text-[10px] font-bold text-slate-400">
                      {dayAssignments.length} Görev / Soru Hedefi: {dayAssignments.reduce((sum, a) => sum + (a.question_count || 0), 0)}
                    </span>
                  </div>

                  {/* Day Items */}
                  <div className="p-3 divide-y divide-slate-100">
                    {dayAssignments.length === 0 ? (
                      <p className="text-xs text-slate-400 italic py-2 px-1">Planlanmış ödev yok. Serbest tekrar saati.</p>
                    ) : (
                      dayAssignments.map(asg => (
                        <div key={asg.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 first:pt-0 last:pb-0">
                          
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 rounded-md bg-blue-100 text-[#0058be] text-[10px] font-extrabold">
                                {asg.subject}
                              </span>
                              <h4 className="text-xs font-bold text-[#091426]">{asg.topic_name}</h4>
                              
                              {asg.video_url && (
                                <button
                                  onClick={() => setActiveVideoUrl(asg.video_url || null)}
                                  className="text-rose-600 hover:text-rose-700 flex items-center gap-0.5 text-[10px] font-bold bg-rose-50 px-2 py-0.5 rounded-full"
                                >
                                  <span className="material-symbols-outlined text-xs">play_circle</span>
                                  Ders Videosu
                                </button>
                              )}
                            </div>

                            <p className="text-[11px] text-slate-600">
                              📚 {asg.book_title || 'Soru Bankası'} • Sayfa {asg.page_start} - {asg.page_end} ({asg.question_count} Soru)
                            </p>

                            {asg.coach_notes && (
                              <p className="text-[10px] text-slate-400 italic">
                                💡 Koç Notu: {asg.coach_notes}
                              </p>
                            )}
                          </div>

                          {/* 3-State Status Action Buttons */}
                          <div className="flex items-center gap-1 self-end sm:self-center shrink-0">
                            <button
                              onClick={() => handleStatusChange(asg.id, 'completed')}
                              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition flex items-center gap-1 ${
                                asg.status === 'completed'
                                  ? 'bg-emerald-600 text-white shadow-xs'
                                  : 'bg-slate-100 hover:bg-emerald-100 text-slate-600 hover:text-emerald-800'
                              }`}
                            >
                              <span className="material-symbols-outlined text-xs">check</span>
                              Yapıldı
                            </button>

                            <button
                              onClick={() => handleStatusChange(asg.id, 'incomplete')}
                              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition flex items-center gap-1 ${
                                asg.status === 'incomplete'
                                  ? 'bg-amber-500 text-white shadow-xs'
                                  : 'bg-slate-100 hover:bg-amber-100 text-slate-600 hover:text-amber-800'
                              }`}
                            >
                              <span className="material-symbols-outlined text-xs">hourglass_top</span>
                              Eksik
                            </button>

                            <button
                              onClick={() => handleStatusChange(asg.id, 'missed')}
                              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition flex items-center gap-1 ${
                                asg.status === 'missed'
                                  ? 'bg-rose-600 text-white shadow-xs'
                                  : 'bg-slate-100 hover:bg-rose-100 text-slate-600 hover:text-rose-800'
                              }`}
                            >
                              <span className="material-symbols-outlined text-xs">close</span>
                              Yok
                            </button>
                            
                            <button
                              onClick={() => {
                                db.deleteAssignment(asg.id);
                                showToast('Ödev Kaldırıldı', 'Ödev programdan silindi.', 'info');
                              }}
                              className="p-1 text-slate-300 hover:text-rose-600 ml-1"
                              title="Sil"
                            >
                              <span className="material-symbols-outlined text-sm">delete</span>
                            </button>
                          </div>

                        </div>
                      ))
                    )}
                  </div>

                </div>
              );
            })}
          </div>

        </div>

      </div>

      {/* Video Player Modal */}
      {activeVideoUrl && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-900 rounded-2xl overflow-hidden max-w-2xl w-full border border-slate-700 shadow-2xl">
            <div className="p-3 bg-slate-800 flex justify-between items-center text-white text-xs">
              <span className="font-bold flex items-center gap-1.5">
                <span className="material-symbols-outlined text-rose-500">smart_display</span>
                Ödev Video Anlatımı
              </span>
              <button onClick={() => setActiveVideoUrl(null)} className="text-slate-400 hover:text-white">
                ✕
              </button>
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
                  Geçerli bir YouTube linki bulunamadı.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Assign New Task Modal */}
      {isAssignModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#091426]/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-100 flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-150">
            <div className="bg-[#091426] p-5 text-white flex justify-between items-center shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-600/30 border border-blue-400/40 flex items-center justify-center text-blue-400">
                  <span className="material-symbols-outlined text-2xl">assignment_add</span>
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Yeni Ödev & Görev Ata</h3>
                  <p className="text-xs text-blue-200">
                    Öğrenci: <strong>{selectedStudent?.full_name}</strong> • <span className="text-emerald-300 font-bold">{getGradeLabel(selectedStudent?.grade_level)}</span>
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setIsAssignModalOpen(false)} 
                className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center transition cursor-pointer"
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>

            <form onSubmit={handleAddAssignment} className="p-6 overflow-y-auto space-y-4 flex-1">
              
              {/* Book Selection First to trigger auto-topics */}
              <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-100 space-y-3">
                <div className="flex justify-between items-center">
                  <label className="block text-xs font-bold text-slate-800">
                    1. Kaynak Kitap Seçimi (Öğrencinin Kitapları)
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAssignModalOpen(false);
                      setIsBookModalOpen(true);
                    }}
                    className="text-[11px] font-bold text-[#0058be] hover:underline flex items-center gap-0.5 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-xs">add</span>
                    Yeni Kitap Ekle
                  </button>
                </div>

                <select
                  value={selectedBookId}
                  onChange={e => {
                    const bId = e.target.value;
                    setSelectedBookId(bId);
                    const matchedSb = studentBooks.find(b => b.book_id === bId);
                    if (matchedSb) {
                      setSelectedSubject(matchedSb.subject);
                      if (matchedSb.topics && matchedSb.topics.length > 0) {
                        const firstTopic = matchedSb.topics[0];
                        handleSelectBookTopicForAssignment(firstTopic);
                      }
                    }
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs bg-white font-bold text-slate-800 focus:border-[#0058be] focus:ring-2 focus:ring-blue-100 transition"
                >
                  <option value="">-- Öğrencinin Kitaplarından Seçiniz (İsteğe Bağlı) --</option>
                  {studentBooks.map(b => (
                    <option key={b.book_id} value={b.book_id}>
                      {b.book_title} ({b.publisher} - {b.subject}) • {b.topics?.length || 0} Konu İçeriği
                    </option>
                  ))}
                </select>

                {/* Clean Auto Book Topics Chapter Picker without page ranges */}
                {selectedBookId && activeBookTopics.length > 0 && (
                  <div className="mt-2 space-y-1.5 pt-2 border-t border-blue-200/60">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-blue-900 flex items-center gap-1">
                        <span className="material-symbols-outlined text-sm text-[#0058be]">auto_stories</span>
                        Kitaptaki Üniteler & Konular (Tıklayıp Seçin):
                      </span>
                      <span className="text-blue-700 font-extrabold">{activeBookTopics.length} Konu</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-36 overflow-y-auto p-1 bg-white rounded-xl border border-blue-100">
                      {activeBookTopics.map((topic, idx) => {
                        const isChosen = selectedTopicName === topic.topic_name;
                        return (
                          <button
                            key={topic.id || idx}
                            type="button"
                            onClick={() => handleSelectBookTopicForAssignment(topic)}
                            className={`p-2 rounded-lg text-left text-xs transition border flex items-center justify-between cursor-pointer ${
                              isChosen
                                ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                                : 'bg-slate-50/70 hover:bg-blue-50 text-slate-700 border-slate-200 hover:border-blue-300'
                            }`}
                          >
                            <div className="truncate pr-1">
                              <span className="font-bold block truncate text-[11px]">{topic.topic_name}</span>
                              <span className={`text-[9px] block ${isChosen ? 'text-blue-100' : 'text-slate-400'}`}>
                                {topic.unit_name || 'Ünite'}
                              </span>
                            </div>
                            <div className="shrink-0">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${isChosen ? 'bg-blue-500 text-white' : 'bg-blue-50 text-[#0058be]'}`}>
                                Seç
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Dynamic Subject & Topic Details */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-4">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Ders / Branş ({getGradeLabel(selectedStudent?.grade_level)})
                  </label>
                  <select
                    value={selectedSubject}
                    onChange={e => {
                      setSelectedSubject(e.target.value);
                      setSelectedTopicName('');
                    }}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-white font-bold text-slate-800 focus:border-[#0058be] focus:ring-2 focus:ring-blue-100 transition"
                  >
                    {availableSubjects.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-8 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold text-slate-700">
                      Ödev Konusu / Görev Başlığı <span className="text-rose-500">*</span>
                    </label>
                    <span className="text-[10px] font-bold text-blue-600">
                      {selectedSubject} Müfredatı ({currentCurriculumTopics.length} Konu)
                    </span>
                  </div>

                  {/* Topic Select Dropdown */}
                  <select
                    value={currentCurriculumTopics.includes(selectedTopicName) ? selectedTopicName : ''}
                    onChange={e => {
                      if (e.target.value) {
                        setSelectedTopicName(e.target.value);
                      }
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-blue-200 bg-blue-50/50 text-xs font-bold text-slate-800 focus:border-[#0058be] focus:ring-2 focus:ring-blue-100 transition"
                  >
                    <option value="">-- {selectedSubject} Müfredat Konularından Hızlıca Seçin --</option>
                    {currentCurriculumTopics.map((top, idx) => (
                      <option key={idx} value={top}>{idx + 1}. {top}</option>
                    ))}
                  </select>

                  {/* Or custom topic title input */}
                  <input
                    type="text"
                    required
                    placeholder="Veya özel bir konu başlığı yazınız..."
                    value={selectedTopicName}
                    onChange={e => setSelectedTopicName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 focus:border-[#0058be] focus:ring-2 focus:ring-blue-100 transition"
                  />

                  {/* Interactive Topic Badges */}
                  {currentCurriculumTopics.length > 0 && (
                    <div className="pt-1">
                      <span className="text-[10px] text-slate-400 font-semibold block mb-1">
                        Hızlı Konu Seçimi (Tıklayıp Doldurun):
                      </span>
                      <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto p-1 bg-slate-50 rounded-xl border border-slate-200/80">
                        {currentCurriculumTopics.map((t, idx) => {
                          const isSel = selectedTopicName === t;
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => setSelectedTopicName(t)}
                              className={`px-2 py-1 rounded-lg text-[10px] font-bold transition text-left cursor-pointer ${
                                isSel
                                  ? 'bg-blue-600 text-white shadow-xs'
                                  : 'bg-white text-slate-700 hover:bg-blue-100 hover:text-blue-900 border border-slate-200/80'
                              }`}
                            >
                              {t}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Page Numbers & Question Counts */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Başlangıç Sayfa</label>
                  <input
                    type="number"
                    value={pageStart}
                    onChange={e => setPageStart(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-center font-bold text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Bitiş Sayfa</label>
                  <input
                    type="number"
                    value={pageEnd}
                    onChange={e => setPageEnd(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-center font-bold text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Soru Sayısı Hedefi</label>
                  <input
                    type="number"
                    value={questionCount}
                    onChange={e => setQuestionCount(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-black text-center text-[#0058be]"
                  />
                </div>
              </div>

              {/* Day of Week & Due Date */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Hangi Gün Çözülecek?</label>
                  <select
                    value={dayOfWeek}
                    onChange={e => setDayOfWeek(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-bold text-slate-800"
                  >
                    {daysOfWeek.map(d => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Teslim Tarihi</label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={e => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">YouTube Video Anlatım Linki (Opsiyonel)</label>
                <input
                  type="url"
                  placeholder="https://www.youtube.com/watch?v=..."
                  value={videoUrl}
                  onChange={e => setVideoUrl(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Koç Tavsiyesi & Çalışma Notu</label>
                <textarea
                  rows={2}
                  placeholder="Örn: Süre tutarak çöz, takıldığın soruları etütte sor..."
                  value={coachNotes}
                  onChange={e => setCoachNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAssignModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200 transition"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-[#0058be] hover:bg-[#00479e] text-white text-xs font-bold transition shadow-md flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-base">task_alt</span>
                  Ödevi Programa Ekle
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* Book Catalog & Manual Entry with Auto Topics Modal */}
      {isBookModalOpen && selectedStudent && (
        <BookCatalogAndAddModal
          student={selectedStudent}
          onClose={() => setIsBookModalOpen(false)}
        />
      )}

      {/* Student Book Interactive Table of Contents & Assign Modal */}
      {selectedStudentBookForDetail && selectedStudent && (
        <StudentBookDetailModal
          studentBook={selectedStudentBookForDetail}
          student={selectedStudent}
          onClose={() => setSelectedStudentBookForDetail(null)}
          onAssignTopic={handleTriggerAssignFromTopic}
        />
      )}

      {/* Student Detail & Net Analysis Modal */}
      {isAnalysisModalOpen && selectedStudent && (
        <StudentDetailAnalysisModal
          student={selectedStudent}
          onClose={() => setIsAnalysisModalOpen(false)}
        />
      )}

    </div>
  );
};
