import React, { useState, useEffect, useMemo } from 'react';
import { db } from '../../lib/supabase';
import { Student, Book, BookTopic, GradeLevel } from '../../types';
import { POPULAR_PREP_BOOKS, getTopicsForBook } from '../../lib/bookTopicsCatalog';
import { showToast } from '../common/ToastContainer';

interface BookCatalogAndAddModalProps {
  student: Student;
  onClose: () => void;
  onBookAdded?: (newBookId: string) => void;
}

export const BookCatalogAndAddModal: React.FC<BookCatalogAndAddModalProps> = ({
  student,
  onClose,
  onBookAdded
}) => {
  const [activeTab, setActiveTab] = useState<'manual' | 'catalog'>('manual');

  // Manual Form State
  const [title, setTitle] = useState('');
  const [publisher, setPublisher] = useState('');
  const [subject, setSubject] = useState<string>('Matematik');
  const [gradeLevel, setGradeLevel] = useState<GradeLevel>(student.grade_level || 'yks');
  const [totalPages, setTotalPages] = useState<number>(320);

  // Auto-generated topics preview
  const [generatedTopics, setGeneratedTopics] = useState<BookTopic[]>([]);
  const [isEditingTopics, setIsEditingTopics] = useState(false);
  const [searchFilter, setSearchFilter] = useState('');

  // Auto generate topics whenever title, subject, gradeLevel, or totalPages changes in manual mode
  useEffect(() => {
    if (title.trim() || subject) {
      const topics = getTopicsForBook(
        title.trim() || `${subject} Soru Bankası`,
        publisher.trim() || 'Özel Yayınevi',
        subject,
        gradeLevel,
        Number(totalPages) || 300
      );
      setGeneratedTopics(topics);
    } else {
      setGeneratedTopics([]);
    }
  }, [title, publisher, subject, gradeLevel, totalPages]);

  // Handle Quick Select from Popular Books
  const handleSelectPopularBook = (popBook: Omit<Book, 'id'>) => {
    setTitle(popBook.title);
    setPublisher(popBook.publisher);
    setSubject(popBook.subject);
    setGradeLevel(popBook.grade_level);
    setTotalPages(popBook.total_pages);
    setActiveTab('manual');
    showToast('Kitap Seçildi', `${popBook.title} bilgileri ve ${popBook.topics?.length || 0} konusu yüklendi.`, 'info');
  };

  // Add custom manual topic to the list
  const handleAddManualTopicRow = () => {
    const lastTopic = generatedTopics[generatedTopics.length - 1];
    const nextStart = lastTopic ? lastTopic.page_end + 1 : 1;
    const newTopic: BookTopic = {
      id: `bt-custom-${Date.now()}`,
      topic_name: 'Yeni Konu / Ünite',
      unit_name: 'Ek Ünite',
      page_start: nextStart,
      page_end: nextStart + 20,
      test_count: 4,
      question_count: 48
    };
    setGeneratedTopics([...generatedTopics, newTopic]);
  };

  const handleUpdateTopic = (index: number, field: keyof BookTopic, val: any) => {
    const updated = [...generatedTopics];
    updated[index] = { ...updated[index], [field]: val };
    setGeneratedTopics(updated);
  };

  const handleDeleteTopic = (index: number) => {
    setGeneratedTopics(generatedTopics.filter((_, i) => i !== index));
  };

  const handleSaveBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      showToast('Hata', 'Lütfen bir kitap başlığı giriniz.', 'error');
      return;
    }

    const res = db.addCustomBookAndAssign(student.id, {
      title: title.trim(),
      publisher: publisher.trim() || 'Kaynak Yayınları',
      subject,
      grade_level: gradeLevel,
      total_pages: Number(totalPages) || 300,
      topics: generatedTopics
    });

    showToast('Kitap & Konular Eklendi', `${title} (${generatedTopics.length} konu/ünite ile) öğrenciye tanımlandı.`, 'success');
    if (onBookAdded && res?.book?.id) {
      onBookAdded(res.book.id);
    }
    onClose();
  };

  // Assign an already existing book in db library
  const handleAssignExistingBook = (bookId: string) => {
    const res = db.assignBookToStudent(student.id, bookId);
    showToast('Kitap Eklendi', 'Kitap ve tüm konu dağılımı öğrencinin envanterine aktarıldı.', 'success');
    if (onBookAdded && res?.book_id) {
      onBookAdded(res.book_id);
    }
    onClose();
  };

  // Filter existing library books
  const filteredLibraryBooks = useMemo(() => {
    const term = searchFilter.toLowerCase();
    return db.books.filter(b => 
      b.title.toLowerCase().includes(term) ||
      b.publisher.toLowerCase().includes(term) ||
      b.subject.toLowerCase().includes(term)
    );
  }, [searchFilter, db.books]);

  return (
    <div className="fixed inset-0 z-50 bg-[#091426]/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl max-w-4xl w-full overflow-hidden border border-slate-100 flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-200">
        
        {/* Modal Header */}
        <div className="bg-[#091426] p-5 text-white flex justify-between items-center shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-600/30 border border-blue-400/40 flex items-center justify-center text-blue-400">
              <span className="material-symbols-outlined text-2xl">auto_stories</span>
            </div>
            <div>
              <h3 className="text-base font-bold flex items-center gap-2">
                Öğrenciye Kitap Tanımla & Otomatik Konu Çıkar
                <span className="px-2 py-0.5 rounded-md bg-blue-500/20 text-blue-300 text-[10px] font-semibold">
                  Akıllı Konu Eşleme
                </span>
              </h3>
              <p className="text-xs text-blue-200/80">
                Öğrenci: <strong className="text-white">{student.full_name}</strong> ({student.grade_level.toUpperCase()} - {student.field})
              </p>
            </div>
          </div>
          <button 
            onClick={onClose} 
            className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center transition"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="bg-slate-50 border-b border-slate-200 px-6 py-2.5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('manual')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                activeTab === 'manual'
                  ? 'bg-white text-[#0058be] shadow-xs border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span className="material-symbols-outlined text-base">edit_note</span>
              Kitabı Elle Gir (Otomatik Konu Oluşturulsun)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('catalog')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                activeTab === 'catalog'
                  ? 'bg-white text-[#0058be] shadow-xs border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span className="material-symbols-outlined text-base">library_books</span>
              Hazır Soru Bankaları ve Yayınlar
            </button>
          </div>

          <div className="text-[11px] text-slate-500 font-medium hidden sm:block">
            Kitap girildiği an üniteler ve sayfalar otomatik eşleşir
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          
          {activeTab === 'manual' ? (
            <form onSubmit={handleSaveBook} className="space-y-5">
              
              {/* Quick Pick Chips */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Popüler Yayınlardan Hızlı Doldur:
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {POPULAR_PREP_BOOKS.map((pb, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelectPopularBook(pb)}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 hover:text-[#0058be] hover:border-blue-200 border border-slate-200 text-[11px] font-semibold text-slate-700 transition flex items-center gap-1"
                    >
                      <span>{pb.title}</span>
                      <span className="text-[9px] text-slate-400">({pb.topics?.length || 0} Konu)</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Book Info Inputs */}
              <div className="p-4 rounded-2xl bg-blue-50/50 border border-blue-100/80 space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                  <div className="md:col-span-6">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Kitap Adı <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Örn: 3D TYT Matematik Soru Bankası / Bilgi Sarmal Kimya..."
                      value={title}
                      onChange={e => setTitle(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs bg-white focus:border-[#0058be] focus:ring-2 focus:ring-blue-100 transition font-medium"
                    />
                  </div>

                  <div className="md:col-span-6">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Yayınevi / Yayın
                    </label>
                    <input
                      type="text"
                      placeholder="Örn: 3D Yayınları, Apotemi, Bilgi Sarmal, Palme..."
                      value={publisher}
                      onChange={e => setPublisher(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs bg-white focus:border-[#0058be] focus:ring-2 focus:ring-blue-100 transition"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Ders / Branş</label>
                    <select
                      value={subject}
                      onChange={e => setSubject(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-semibold text-slate-800"
                    >
                      {['Matematik', 'Geometri', 'Fizik', 'Kimya', 'Biyoloji', 'Türkçe', 'Tarih', 'Coğrafya', 'Fen Bilimleri'].map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Sınıf / Seviye</label>
                    <select
                      value={gradeLevel}
                      onChange={e => setGradeLevel(e.target.value as GradeLevel)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-semibold text-slate-800"
                    >
                      <option value="yks">YKS / Mezun / 12</option>
                      <option value="11">11. Sınıf</option>
                      <option value="10">10. Sınıf</option>
                      <option value="9">9. Sınıf</option>
                      <option value="lgs">LGS (8. Sınıf)</option>
                      <option value="kpss">KPSS</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Toplam Sayfa Sayısı</label>
                    <input
                      type="number"
                      min={10}
                      max={1200}
                      value={totalPages}
                      onChange={e => setTotalPages(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-bold text-slate-800"
                    />
                  </div>
                </div>
              </div>

              {/* Generated Topics Box */}
              <div className="rounded-2xl border border-slate-200 overflow-hidden bg-white">
                <div className="bg-slate-50 p-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                      <span className="material-symbols-outlined text-sm font-bold">format_list_bulleted</span>
                    </span>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        Kitaptaki Konular ve Sayfa Aralıkları
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold">
                          {generatedTopics.length} Konu / Ünite Otomatik Hazırlandı
                        </span>
                      </h4>
                      <span className="text-[10px] text-slate-500">
                        Ödev verirken bu konulardan ve sayfalardan anında seçim yapabileceksiniz.
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsEditingTopics(!isEditingTopics)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition flex items-center gap-1 ${
                        isEditingTopics 
                          ? 'bg-blue-600 text-white border-blue-600' 
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <span className="material-symbols-outlined text-sm">{isEditingTopics ? 'check' : 'tune'}</span>
                      {isEditingTopics ? 'Düzenlemeyi Bitir' : 'Konuları Düzenle'}
                    </button>
                    {isEditingTopics && (
                      <button
                        type="button"
                        onClick={handleAddManualTopicRow}
                        className="px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition flex items-center gap-1"
                      >
                        <span className="material-symbols-outlined text-sm">add</span>
                        Yeni Konu Ekle
                      </button>
                    )}
                  </div>
                </div>

                <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto">
                  {generatedTopics.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-400">
                      Kitap adı ve dersi seçildiğinde ünite konuları burada otomatik olarak listelenecektir.
                    </div>
                  ) : (
                    generatedTopics.map((topic, index) => (
                      <div key={topic.id || index} className="p-2.5 px-4 flex items-center justify-between hover:bg-slate-50/70 transition text-xs">
                        
                        {isEditingTopics ? (
                          <div className="flex-1 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                            <div className="sm:col-span-5">
                              <input
                                type="text"
                                value={topic.topic_name}
                                onChange={e => handleUpdateTopic(index, 'topic_name', e.target.value)}
                                className="w-full px-2 py-1 rounded border border-slate-200 text-xs font-bold text-slate-800"
                                placeholder="Konu Adı"
                              />
                            </div>
                            <div className="sm:col-span-3">
                              <input
                                type="text"
                                value={topic.unit_name || ''}
                                onChange={e => handleUpdateTopic(index, 'unit_name', e.target.value)}
                                className="w-full px-2 py-1 rounded border border-slate-200 text-xs text-slate-600"
                                placeholder="Ünite"
                              />
                            </div>
                            <div className="sm:col-span-3 flex items-center gap-1">
                              <span className="text-[10px] text-slate-400">Sf:</span>
                              <input
                                type="number"
                                value={topic.page_start}
                                onChange={e => handleUpdateTopic(index, 'page_start', Number(e.target.value))}
                                className="w-14 px-1.5 py-1 rounded border border-slate-200 text-xs text-center"
                              />
                              <span>-</span>
                              <input
                                type="number"
                                value={topic.page_end}
                                onChange={e => handleUpdateTopic(index, 'page_end', Number(e.target.value))}
                                className="w-14 px-1.5 py-1 rounded border border-slate-200 text-xs text-center"
                              />
                            </div>
                            <div className="sm:col-span-1 text-right">
                              <button
                                type="button"
                                onClick={() => handleDeleteTopic(index)}
                                className="text-rose-500 hover:text-rose-700 p-1"
                              >
                                <span className="material-symbols-outlined text-sm">delete</span>
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-center gap-2.5">
                              <span className="w-5 h-5 rounded-md bg-slate-100 text-slate-500 font-mono text-[10px] flex items-center justify-center font-bold">
                                {index + 1}
                              </span>
                              <div>
                                <span className="font-bold text-slate-800 block leading-tight">{topic.topic_name}</span>
                                {topic.unit_name && (
                                  <span className="text-[10px] text-slate-400">{topic.unit_name}</span>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-3 shrink-0">
                              <span className="px-2 py-1 rounded-md bg-slate-100 text-slate-700 font-mono text-[11px] font-bold">
                                Sf: {topic.page_start} - {topic.page_end}
                              </span>
                              {topic.question_count && (
                                <span className="px-2 py-1 rounded-md bg-blue-50 text-[#0058be] text-[10px] font-bold">
                                  ~{topic.question_count} Soru
                                </span>
                              )}
                            </div>
                          </>
                        )}

                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200 transition"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={!title.trim()}
                  className="px-6 py-2.5 rounded-xl bg-[#0058be] hover:bg-[#00479e] text-white text-xs font-bold transition shadow-md flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span className="material-symbols-outlined text-base">save</span>
                  Kitabı ve Konuları Öğrenciye Ekle
                </button>
              </div>

            </form>
          ) : (
            
            /* Catalog / Library Tab */
            <div className="space-y-4">
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-lg">
                  search
                </span>
                <input
                  type="text"
                  placeholder="Kütüphanedeki kitaplarda ara (Yayın, kitap adı veya ders)..."
                  value={searchFilter}
                  onChange={e => setSearchFilter(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs bg-white focus:border-[#0058be] focus:ring-2 focus:ring-blue-100 transition"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[50vh] overflow-y-auto pr-1">
                {filteredLibraryBooks.map(book => (
                  <div
                    key={book.id}
                    className="p-4 rounded-2xl bg-slate-50/80 hover:bg-blue-50/50 border border-slate-200/80 hover:border-blue-300 transition flex flex-col justify-between group"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <h4 className="text-xs font-bold text-slate-900 group-hover:text-[#0058be] transition leading-snug">
                          {book.title}
                        </h4>
                        <span className="px-2 py-0.5 rounded-md bg-blue-100 text-[#0058be] text-[10px] font-black uppercase shrink-0">
                          {book.subject}
                        </span>
                      </div>
                      
                      <div className="text-[11px] text-slate-500 mb-3 flex items-center gap-2">
                        <span>{book.publisher}</span>
                        <span>•</span>
                        <span>{book.total_pages} Sayfa</span>
                        <span>•</span>
                        <span className="text-emerald-700 font-bold">
                          {book.topics?.length || 0} Konu İçeriği
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleAssignExistingBook(book.id)}
                      className="w-full py-2 rounded-xl bg-white group-hover:bg-[#0058be] text-slate-700 group-hover:text-white border border-slate-200 group-hover:border-transparent text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-2xs"
                    >
                      <span className="material-symbols-outlined text-base">add_circle</span>
                      Öğrenciye Bu Kitabı ve Konuları Ata
                    </button>
                  </div>
                ))}
              </div>
            </div>

          )}

        </div>

      </div>
    </div>
  );
};
