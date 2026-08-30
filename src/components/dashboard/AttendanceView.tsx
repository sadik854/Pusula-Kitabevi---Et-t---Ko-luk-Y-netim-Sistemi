import React, { useState } from 'react';
import { db } from '../../lib/supabase';
import { AttendanceStatus } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { showToast } from '../common/ToastContainer';

export const AttendanceView: React.FC = () => {
  const { currentUser } = useAuth();
  const students = db.students;

  const [selectedDate, setSelectedDate] = useState<string>('2025-02-28');
  const [selectedGrade, setSelectedGrade] = useState<string>('all');

  // Initialize attendance map for students
  const [attendanceState, setAttendanceState] = useState<Record<string, { status: AttendanceStatus; note: string }>>(() => {
    const map: Record<string, { status: AttendanceStatus; note: string }> = {};
    students.forEach(s => {
      const existing = db.attendance.find(a => a.student_id === s.id && a.date === '2025-02-28');
      map[s.id] = {
        status: existing?.status || 'present',
        note: existing?.note || ''
      };
    });
    return map;
  });

  const filteredStudents = students.filter(s => {
    return selectedGrade === 'all' || s.grade_level === selectedGrade;
  });

  const handleStatusChange = (studentId: string, status: AttendanceStatus) => {
    setAttendanceState(prev => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        status
      }
    }));
  };

  const handleNoteChange = (studentId: string, note: string) => {
    setAttendanceState(prev => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        note
      }
    }));
  };

  const markAllPresent = () => {
    setAttendanceState(prev => {
      const updated = { ...prev };
      filteredStudents.forEach(s => {
        updated[s.id] = {
          ...updated[s.id],
          status: 'present'
        };
      });
      return updated;
    });
    showToast('Toplu İşlem', 'Filtrelenen tüm öğrenciler "GELDİ" olarak işaretlendi.', 'info');
  };

  const handleSaveAttendance = () => {
    const records = Object.entries(attendanceState).map(([studentId, data]: [string, { status: AttendanceStatus; note: string }]) => ({
      studentId,
      status: data.status,
      note: data.note
    }));

    db.saveBatchAttendance(selectedDate, records, currentUser?.id || 'prof-admin-01');
    showToast('Yoklama Kaydedildi', `${selectedDate} tarihli yoklama veritabanına işlendi ve veli SMS bildirimleri gönderildi.`, 'success');
  };

  // Compute live counters
  const totalCount = filteredStudents.length;
  let presentCount = 0;
  let absentCount = 0;
  let excusedCount = 0;

  filteredStudents.forEach(s => {
    const st = attendanceState[s.id]?.status || 'present';
    if (st === 'present') presentCount++;
    else if (st === 'absent') absentCount++;
    else if (st === 'excused') excusedCount++;
  });

  return (
    <div className="space-y-6 pb-20">
      
      {/* Filters & Date Bar */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">
              Yoklama Tarihi
            </label>
            <input
              type="date"
              value={selectedDate}
              onChange={e => setSelectedDate(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-[#091426] bg-[#f8f9ff]"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">
              Grup / Sınıf Filtresi
            </label>
            <select
              value={selectedGrade}
              onChange={e => setSelectedGrade(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-[#091426] bg-[#f8f9ff]"
            >
              <option value="all">Tüm Gruplar ({students.length})</option>
              <option value="yks">YKS Sınıfları</option>
              <option value="11">11. Sınıflar</option>
              <option value="10">10. Sınıflar</option>
              <option value="9">9. Sınıflar</option>
              <option value="lgs">LGS Grupları</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <button
            onClick={markAllPresent}
            className="flex-1 md:flex-none px-4 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold transition border border-emerald-200/60 flex items-center justify-center gap-1.5"
          >
            <span className="material-symbols-outlined text-base">done_all</span>
            Tümünü Geldi İşaretle
          </button>
        </div>

      </div>

      {/* Student Attendance List */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex justify-between items-center">
          <div>
            <h3 className="text-sm font-extrabold text-[#091426]">
              Öğrenci Giriş & Yoklama Çizelgesi
            </h3>
            <p className="text-xs text-slate-400">Durum değişikliği sonrası "Yoklamayı Kaydet" butonuna basınız.</p>
          </div>
          <span className="text-xs font-bold text-[#0058be] px-3 py-1 bg-blue-50 rounded-full">
            {selectedDate}
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {filteredStudents.map(student => {
            const currentStatus = attendanceState[student.id]?.status || 'present';
            const currentNote = attendanceState[student.id]?.note || '';

            return (
              <div key={student.id} className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/60 transition">
                
                {/* Student Info */}
                <div className="flex items-center gap-3">
                  <img
                    src={student.avatar_url}
                    alt={student.full_name}
                    className="w-10 h-10 rounded-full object-cover border border-slate-200"
                  />
                  <div>
                    <h4 className="text-xs font-bold text-[#091426] flex items-center gap-2">
                      {student.full_name}
                      <span className="px-2 py-0.5 rounded-md bg-blue-50 text-[#0058be] text-[10px] font-extrabold uppercase">
                        {student.grade_level.toUpperCase()} - {student.field}
                      </span>
                    </h4>
                    <span className="text-[10px] text-slate-400 block">
                      Veli: {student.parent_name} ({student.parent_phone})
                    </span>
                  </div>
                </div>

                {/* Status Controls & Optional Note */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                  <input
                    type="text"
                    placeholder="Ek not (örn: 15 dk gecikti)..."
                    value={currentNote}
                    onChange={e => handleNoteChange(student.id, e.target.value)}
                    className="w-full sm:w-48 px-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:ring-1 focus:ring-[#0058be]"
                  />

                  {/* 3-State Segmented Control */}
                  <div className="flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200/80">
                    <button
                      onClick={() => handleStatusChange(student.id, 'present')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
                        currentStatus === 'present'
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'text-slate-600 hover:text-emerald-700'
                      }`}
                    >
                      <span className="material-symbols-outlined text-xs">check_circle</span>
                      Geldi
                    </button>

                    <button
                      onClick={() => handleStatusChange(student.id, 'absent')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
                        currentStatus === 'absent'
                          ? 'bg-rose-600 text-white shadow-xs'
                          : 'text-slate-600 hover:text-rose-700'
                      }`}
                    >
                      <span className="material-symbols-outlined text-xs">cancel</span>
                      Gelmedi
                    </button>

                    <button
                      onClick={() => handleStatusChange(student.id, 'excused')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
                        currentStatus === 'excused'
                          ? 'bg-amber-500 text-white shadow-xs'
                          : 'text-slate-600 hover:text-amber-700'
                      }`}
                    >
                      <span className="material-symbols-outlined text-xs">schedule</span>
                      İzinli
                    </button>
                  </div>

                </div>

              </div>
            );
          })}
        </div>
      </div>

      {/* Sticky Action Footer */}
      <div className="fixed bottom-0 left-0 right-0 sm:left-64 bg-white/95 backdrop-blur-md border-t border-slate-200/80 p-4 px-6 z-20 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl no-print">
        <div className="flex items-center gap-5 text-xs font-bold">
          <div className="flex items-center gap-1.5 text-slate-700">
            <span className="text-slate-400">Toplam:</span>
            <span>{totalCount} Öğrenci</span>
          </div>
          <div className="flex items-center gap-1.5 text-emerald-700">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>{presentCount} Geldi</span>
          </div>
          <div className="flex items-center gap-1.5 text-rose-700">
            <span className="w-2 h-2 rounded-full bg-rose-500"></span>
            <span>{absentCount} Gelmedi</span>
          </div>
          <div className="flex items-center gap-1.5 text-amber-700">
            <span className="w-2 h-2 rounded-full bg-amber-500"></span>
            <span>{excusedCount} İzinli</span>
          </div>
        </div>

        <button
          onClick={handleSaveAttendance}
          className="w-full sm:w-auto px-6 py-2.5 bg-[#0058be] hover:bg-[#00479e] text-white rounded-xl font-bold text-xs transition shadow-md hover:shadow-lg flex items-center justify-center gap-2"
        >
          <span className="material-symbols-outlined text-lg">save</span>
          Yoklamayı Kaydet & SMS Bildirimi Gönder
        </button>
      </div>

    </div>
  );
};
