import React, { useState } from 'react';
import { StudentBook, BookTopic, Student } from '../../types';
import { db } from '../../lib/supabase';
import { showToast } from '../common/ToastContainer';

interface StudentBookDetailModalProps {
  studentBook: StudentBook;
  student: Student;
  onClose: () => void;
  onAssignTopic?: (topic: BookTopic, sb: StudentBook) => void;
}

export const StudentBookDetailModal: React.FC<StudentBookDetailModalProps> = ({
  studentBook,
  student,
  onClose,
  onAssignTopic
}) => {
  const [currentPage, setCurrentPage] = useState<number>(studentBook.current_page);
  const [isUpdatingPage, setIsUpdatingPage] = useState(false);
  const topics = studentBook.topics || [];

  // Calculate percentage
  const progressPercent = Math.round((currentPage / (studentBook.total_pages || 1)) * 100);

  // Check student assignments to see which topics have active/completed assignments
  const studentAssignments = db.assignments.filter(
    a => a.student_id === student.id && a.book_id === studentBook.book_id
  );

  const handleSaveCurrentPage = () => {
    db.updateStudentBookProgress(studentBook.id, currentPage);
    setIsUpdatingPage(false);
    showToast('İlerleme Kaydedildi', `${studentBook.book_title} sayfa ${currentPage}/${studentBook.total_pages} olarak güncellendi.`, 'success');
  };

  const isTopicCovered = (topic: BookTopic) => {
    return currentPage >= topic.page_end;
  };

  const isTopicPartiallyCovered = (topic: BookTopic) => {
    return currentPage >= topic.page_start && currentPage < topic.page_end;
  };

  const hasAssignment = (topic: BookTopic) => {
    return studentAssignments.some(a => 
      a.topic_id === topic.id || 
      (a.page_start && a.page_end && a.page_start <= topic.page_start && a.page_end >= topic.page_end) ||
      (a.topic_name && a.topic_name.toLowerCase().includes(topic.topic_name.toLowerCase()))
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#091426]/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl max-w-3xl w-full overflow-hidden border border-slate-100 flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="bg-[#091426] p-5 text-white flex justify-between items-center shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-600/30 border border-blue-400/40 flex items-center justify-center text-blue-400">
              <span className="material-symbols-outlined text-2xl">menu_book</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-md bg-blue-500/30 text-blue-200 text-[10px] font-bold uppercase">
                  {studentBook.subject}
                </span>
                <span className="text-xs text-blue-300">
                  {studentBook.publisher}
                </span>
              </div>
              <h3 className="text-base font-bold text-white mt-0.5">
                {studentBook.book_title}
              </h3>
            </div>
          </div>
          
          <button 
            onClick={onClose} 
            className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center transition"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        {/* Progress & Stats Bar */}
        <div className="bg-slate-50 border-b border-slate-200 p-4 shrink-0 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-slate-700">
                {student.full_name} için Kitap İlerleme Durumu
              </div>
              <div className="text-[11px] text-slate-500">
                Toplam {studentBook.total_pages} Sayfa • {topics.length} Konu / Ünite
              </div>
            </div>

            <div className="flex items-center gap-3">
              {isUpdatingPage ? (
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-slate-600 font-medium">Şu anki sayfa:</span>
                  <input
                    type="number"
                    min={0}
                    max={studentBook.total_pages}
                    value={currentPage}
                    onChange={e => setCurrentPage(Number(e.target.value))}
                    className="w-16 px-2 py-1 rounded-lg border border-blue-400 text-xs text-center font-bold text-[#0058be]"
                  />
                  <button
                    onClick={handleSaveCurrentPage}
                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition"
                  >
                    Kaydet
                  </button>
                  <button
                    onClick={() => {
                      setCurrentPage(studentBook.current_page);
                      setIsUpdatingPage(false);
                    }}
                    className="px-2 py-1 rounded-lg bg-slate-200 text-slate-700 text-xs font-semibold"
                  >
                    İptal
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <div className="text-right">
                    <span className="text-sm font-black text-slate-900 font-mono">
                      {currentPage} / {studentBook.total_pages}
                    </span>
                    <span className="text-[10px] text-slate-500 ml-1">Sayfa (%{progressPercent})</span>
                  </div>
                  <button
                    onClick={() => setIsUpdatingPage(true)}
                    className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 hover:border-blue-500 text-xs font-bold text-slate-700 hover:text-blue-600 transition shadow-2xs"
                  >
                    Sayfa Güncelle
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Progress bar */}
          <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
            <div 
              className={`h-full transition-all duration-300 ${
                progressPercent >= 100 ? 'bg-emerald-500' : 'bg-[#0058be]'
              }`}
              style={{ width: `${Math.min(progressPercent, 100)}%` }}
            />
          </div>
        </div>

        {/* Topics List / Table of Contents */}
        <div className="p-4 overflow-y-auto flex-1 space-y-2">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Kitap İçindekiler & Konu Ünite Listesi
            </h4>
            <span className="text-[11px] text-blue-600 font-bold bg-blue-50 px-2 py-0.5 rounded-md">
              Doğrudan ödev vermek istediğiniz konunun yanındaki butona tıklayın
            </span>
          </div>

          {topics.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              <span className="material-symbols-outlined text-3xl text-slate-400 mb-1">menu_book</span>
              <p className="text-xs font-bold text-slate-700">Bu kitaba henüz konu listesi atanmamış.</p>
              <p className="text-[11px] text-slate-400">Kitabı silip tekrar ekleyerek otomatik konuları yükleyebilirsiniz.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 border border-slate-100 rounded-2xl overflow-hidden bg-white shadow-2xs">
              {topics.map((t, idx) => {
                const covered = isTopicCovered(t);
                const partial = isTopicPartiallyCovered(t);
                const assigned = hasAssignment(t);

                return (
                  <div
                    key={t.id || idx}
                    className={`p-3 px-4 flex items-center justify-between transition ${
                      covered 
                        ? 'bg-emerald-50/40 hover:bg-emerald-50/70' 
                        : partial 
                          ? 'bg-amber-50/40 hover:bg-amber-50/70' 
                          : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-7 h-7 rounded-xl flex items-center justify-center font-bold text-xs ${
                        covered
                          ? 'bg-emerald-500 text-white shadow-xs'
                          : partial
                            ? 'bg-amber-500 text-white'
                            : 'bg-slate-100 text-slate-600'
                      }`}>
                        {covered ? (
                          <span className="material-symbols-outlined text-sm font-bold">done</span>
                        ) : (
                          idx + 1
                        )}
                      </div>

                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs text-slate-900">{t.topic_name}</span>
                          {covered && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[9px] font-extrabold">
                              Tamamlandı
                            </span>
                          )}
                          {partial && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-extrabold">
                              Çözülüyor
                            </span>
                          )}
                          {assigned && !covered && (
                            <span className="px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 text-[9px] font-extrabold">
                              Ödev Verildi
                            </span>
                          )}
                        </div>

                        <div className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-2">
                          {t.unit_name && <span>{t.unit_name}</span>}
                          <span>•</span>
                          <span className="font-mono font-medium text-slate-600">
                            Sayfa: {t.page_start} - {t.page_end} ({t.page_end - t.page_start + 1} sayfa)
                          </span>
                          {t.test_count && (
                            <>
                              <span>•</span>
                              <span>{t.test_count} Test</span>
                            </>
                          )}
                          {t.question_count && (
                            <>
                              <span>•</span>
                              <span className="text-[#0058be] font-semibold">~{t.question_count} Soru</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {onAssignTopic && (
                      <button
                        onClick={() => {
                          onAssignTopic(t, studentBook);
                          onClose();
                        }}
                        className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-[#0058be] text-[#0058be] hover:text-white border border-blue-200 hover:border-transparent text-xs font-bold transition flex items-center gap-1 shrink-0"
                      >
                        <span className="material-symbols-outlined text-sm">assignment_add</span>
                        Ödev Ver
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold transition"
          >
            Kapat
          </button>
        </div>

      </div>
    </div>
  );
};
