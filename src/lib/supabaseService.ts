import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { 
  Profile, Student, CurriculumTopic, Book, StudentBook,
  Assignment, AttendanceRecord, Exam, ExamResult,
  FinancialContract, Installment, ParentCall,
  TeacherEtutSlot, EtutAppointment,
  AttendanceStatus, AssignmentStatus, AppointmentStatus, CallResult
} from '../types';
import { sanitizeInput } from './security';

export const COACH_UUIDS = {
  ADMIN: '00000000-0000-0000-0000-000000000001',
};

export const DEFAULT_SUPABASE_URL = 'https://xwpwklkogmhreagcnvji.supabase.co';
export const DEFAULT_SUPABASE_KEY = 'sb_secret_wL9yHpH1z6HB5P3jTXR0gw_dze6NvwG';

export function isValidUuid(id?: string): boolean {
  if (!id) return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
}

export function normalizeCoachId(id?: string): string | null {
  if (!id || id === 'admin' || !isValidUuid(id)) return null;
  return id;
}

export function getCoachName(coachId?: string): string {
  if (!coachId) return 'Yönetici';
  try {
    const raw = localStorage.getItem('akademik_db_profiles');
    if (raw) {
      const profiles: Profile[] = JSON.parse(raw);
      const found = profiles.find(p => p.id === coachId);
      if (found) return found.full_name;
    }
  } catch {
    // fallback
  }
  return 'Yönetici';
}

function cleanSupabaseUrl(rawUrl?: string | null): string {
  if (!rawUrl) return '';
  return rawUrl.trim().replace(/\/rest\/v1\/?$/, '').replace(/\/$/, '');
}

function getClient(): SupabaseClient | null {
  const rawUrl = (import.meta as any).env?.VITE_SUPABASE_URL || localStorage.getItem('akademik_supabase_url') || DEFAULT_SUPABASE_URL;
  const url = cleanSupabaseUrl(rawUrl);
  const key = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || localStorage.getItem('akademik_supabase_key') || DEFAULT_SUPABASE_KEY;
  if (url && key && url.startsWith('http')) {
    try {
      return createClient(url, key);
    } catch {
      return null;
    }
  }
  return null;
}

export const supabaseClient = getClient();

export const supabaseService = {
  // PROFILES
  profiles: {
    async getAll(): Promise<Profile[]> {
      const client = getClient();
      if (!client) return [];
      const { data, error } = await client.from('profiles').select('*').order('created_at', { ascending: true });
      if (error) {
        console.warn('Supabase profiles query error:', error.message);
        return [];
      }
      return data || [];
    },
    async updatePassword(profileId: string, newPassword?: string, mustChange: boolean = false) {
      const client = getClient();
      if (!client) return;
      const updateData: any = { must_change_password: mustChange };
      if (newPassword) updateData.password_text = newPassword;
      await client.from('profiles').update(updateData).eq('id', profileId);
    },
    async sendPasswordResetEmail(email: string) {
      const client = getClient();
      if (!client) return { success: false, message: 'Supabase bağlantısı kurulamadı.' };
      const { error } = await client.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}`,
      });
      if (error) return { success: false, message: error.message };
      return { success: true, message: 'Şifre sıfırlama bağlantısı e-posta adresinize gönderildi.' };
    },
    async create(profile: Profile) {
      const client = getClient();
      if (!client) return;
      const { error } = await client.from('profiles').upsert({
        id: profile.id,
        full_name: profile.full_name,
        role: profile.role || 'admin',
        phone: profile.phone,
        email: profile.email?.toLowerCase().trim(),
        must_change_password: profile.must_change_password ?? false,
        password_text: profile.password_text
      }, { onConflict: 'id' });
      if (error) {
        console.error('Supabase profile upsert error:', error.message);
      }
    },
    async delete(profileId: string) {
      const client = getClient();
      if (!client) return;
      await client.from('profiles').delete().eq('id', profileId);
    }
  },

  // STUDENTS
  students: {
    async getAll(): Promise<Student[]> {
      const client = getClient();
      if (!client) return [];
      const { data, error } = await client
        .from('students')
        .select(`
          id, grade, field, parent_name, parent_phone, parent_relation, coach_id, created_at, phone, email, student_number,
          profiles:profiles!students_id_fkey (full_name, phone, must_change_password, email)
        `)
        .order('created_at', { ascending: false });

      if (error) {
        console.warn('Supabase students query error:', error.message);
        return [];
      }

      return (data || []).map((row: any) => ({
        id: row.id,
        grade: row.grade,
        grade_level: row.grade,
        field: row.field,
        parent_name: row.parent_name,
        parent_phone: row.parent_phone,
        parent_relation: row.parent_relation,
        coach_id: row.coach_id,
        assigned_coach_id: row.coach_id,
        assigned_coach_name: getCoachName(row.coach_id),
        full_name: row.profiles?.full_name || 'Öğrenci',
        phone: row.phone || row.profiles?.phone,
        email: row.email || row.profiles?.email,
        student_number: row.student_number || `2024-${row.id.slice(0, 4)}`,
        school_name: 'Anadolu / Fen Lisesi',
        target_major_or_school: 'Üniversite Hedefi',
        created_at: row.created_at
      }));
    },
    async updateCoach(studentId: string, coachId: string) {
      const client = getClient();
      if (!client) return;
      const normalizedCoach = normalizeCoachId(coachId);
      const { error } = await client.from('students').update({ coach_id: normalizedCoach }).eq('id', studentId);
      if (error) console.error('Supabase update coach error:', error);
    },
    async create(student: {
      id?: string;
      fullName: string;
      email?: string;
      phone?: string;
      grade: string;
      field: string;
      parentName: string;
      parentPhone: string;
      coachId?: string;
    }) {
      const client = getClient();
      if (!client) return;
      const id = student.id || crypto.randomUUID();
      const validCoachId = normalizeCoachId(student.coachId);

      // 1. Upsert Profile
      await client.from('profiles').upsert({
        id,
        full_name: sanitizeInput(student.fullName),
        role: 'student',
        phone: sanitizeInput(student.phone) || '0500 000 0000',
        email: student.email ? sanitizeInput(student.email).toLowerCase() : undefined,
        must_change_password: true,
      }, { onConflict: 'id' });

      // 2. Upsert Student
      const { error } = await client.from('students').upsert({
        id,
        grade: sanitizeInput(student.grade),
        field: sanitizeInput(student.field),
        parent_name: sanitizeInput(student.parentName),
        parent_phone: sanitizeInput(student.parentPhone),
        coach_id: validCoachId,
        phone: student.phone ? sanitizeInput(student.phone) : undefined,
        email: student.email ? sanitizeInput(student.email).toLowerCase() : undefined
      }, { onConflict: 'id' });
      if (error) console.warn('Supabase create student notice');
      return id;
    },
    async delete(studentId: string) {
      const client = getClient();
      if (!client) return;
      await client.from('students').delete().eq('id', studentId);
      await client.from('profiles').delete().eq('id', studentId);
    }
  },

  // TEACHER ETUT SLOTS
  etutSlots: {
    async getAll(): Promise<TeacherEtutSlot[]> {
      const client = getClient();
      if (!client) return [];
      const { data, error } = await client.from('teacher_etut_slots').select('*').order('id', { ascending: true });
      if (error) {
        console.warn('Supabase teacher_etut_slots error:', error.message);
        return [];
      }
      return (data || []).map((row: any) => ({
        id: row.id,
        teacher_id: row.teacher_id,
        coach_id: row.teacher_id,
        coach_name: getCoachName(row.teacher_id),
        day_of_week: row.day_of_week,
        start_time: row.start_time,
        end_time: row.end_time,
        subject: row.subject,
        room_location: row.room_location,
        room_or_desk: row.room_location,
        is_active: row.is_active,
        quota: 1,
        created_at: row.created_at
      }));
    },
    async add(slot: {
      teacher_id: string;
      day_of_week: string;
      start_time: string;
      end_time: string;
      subject: string;
      room_location?: string;
      is_active?: boolean;
    }) {
      const client = getClient();
      if (!client) return;
      const normalizedTeacher = normalizeCoachId(slot.teacher_id);
      const { data, error } = await client.from('teacher_etut_slots').insert({
        teacher_id: normalizedTeacher,
        day_of_week: slot.day_of_week.toLowerCase(),
        start_time: slot.start_time,
        end_time: slot.end_time,
        subject: slot.subject,
        room_location: slot.room_location || 'Etüt Masası',
        is_active: slot.is_active !== undefined ? slot.is_active : true
      }).select();
      if (error) console.error('Supabase add etut slot error:', error);
      return data?.[0];
    },
    async toggleActive(slotId: string | number, isActive: boolean) {
      const client = getClient();
      if (!client) return;
      const { error } = await client.from('teacher_etut_slots').update({ is_active: isActive }).eq('id', slotId);
      if (error) console.error('Supabase toggle slot error:', error);
    },
    async delete(slotId: string | number) {
      const client = getClient();
      if (!client) return;
      const { error } = await client.from('teacher_etut_slots').delete().eq('id', slotId);
      if (error) console.error('Supabase delete slot error:', error);
    }
  },

  // ETUT APPOINTMENTS
  etutAppointments: {
    async getAll(): Promise<EtutAppointment[]> {
      const client = getClient();
      if (!client) return [];
      const { data, error } = await client.from('etut_appointments').select(`
        id, slot_id, teacher_id, student_id, appointment_date, start_time, end_time, student_notes, teacher_feedback, status, created_at
      `).order('appointment_date', { ascending: false });

      if (error) {
        console.warn('Supabase etut_appointments error:', error.message);
        return [];
      }

      return (data || []).map((row: any) => ({
        id: row.id,
        slot_id: row.slot_id,
        teacher_id: row.teacher_id,
        coach_id: row.teacher_id,
        coach_name: getCoachName(row.teacher_id),
        student_id: row.student_id,
        student_name: 'Öğrenci',
        appointment_date: row.appointment_date,
        date: row.appointment_date,
        start_time: row.start_time,
        end_time: row.end_time,
        student_notes: row.student_notes,
        topic_or_notes: row.student_notes,
        teacher_feedback: row.teacher_feedback,
        completed_notes: row.teacher_feedback,
        status: row.status as AppointmentStatus,
        created_at: row.created_at
      }));
    },
    async book(apt: {
      slot_id: string | number;
      teacher_id: string;
      student_id: string;
      appointment_date: string;
      start_time: string;
      end_time: string;
      student_notes?: string;
    }) {
      const client = getClient();
      if (!client) return { success: true };

      const normalizedTeacher = normalizeCoachId(apt.teacher_id);

      // Check conflict
      const { data: conflicts } = await client
        .from('etut_appointments')
        .select('id')
        .eq('teacher_id', normalizedTeacher)
        .eq('appointment_date', apt.appointment_date)
        .eq('start_time', apt.start_time)
        .neq('status', 'cancelled');

      if (conflicts && conflicts.length > 0) {
        return { success: false, message: 'Bu saat dilimi dolu.' };
      }

      const { data, error } = await client.from('etut_appointments').insert({
        slot_id: apt.slot_id,
        teacher_id: normalizedTeacher,
        student_id: apt.student_id,
        appointment_date: apt.appointment_date,
        start_time: apt.start_time,
        end_time: apt.end_time,
        student_notes: apt.student_notes,
        status: 'scheduled'
      }).select();

      if (error) {
        return { success: false, message: error.message };
      }
      return { success: true, data: data?.[0] };
    },
    async complete(appointmentId: string | number, feedbackNotes?: string) {
      const client = getClient();
      if (!client) return;
      const { error } = await client.from('etut_appointments').update({
        status: 'completed',
        teacher_feedback: feedbackNotes || 'Birebir etüt tamamlandı.'
      }).eq('id', appointmentId);
      if (error) console.error('Supabase complete etut error:', error);
    },
    async cancel(appointmentId: string | number, reason?: string) {
      const client = getClient();
      if (!client) return;
      const { error } = await client.from('etut_appointments').update({
        status: 'cancelled',
        teacher_feedback: reason ? `İptal: ${reason}` : 'İptal edildi'
      }).eq('id', appointmentId);
      if (error) console.error('Supabase cancel etut error:', error);
    }
  },

  // ASSIGNMENTS
  assignments: {
    async getAll(): Promise<Assignment[]> {
      const client = getClient();
      if (!client) return [];
      const { data, error } = await client.from('assignments').select(`
        id, student_id, topic_id, book_id, detail, video_url, due_day, due_date, status, created_at
      `).order('due_date', { ascending: true });

      if (error) {
        console.warn('Supabase assignments error:', error.message);
        return [];
      }
      return data || [];
    },
    async add(asg: {
      student_id: string;
      topic_id?: string | number;
      book_id?: string | number;
      detail?: string;
      video_url?: string;
      due_day?: string;
      due_date: string;
      status?: AssignmentStatus;
    }) {
      const client = getClient();
      if (!client) return;
      const { data, error } = await client.from('assignments').insert({
        student_id: asg.student_id,
        topic_id: asg.topic_id || null,
        book_id: asg.book_id || null,
        detail: asg.detail || '',
        video_url: asg.video_url || null,
        due_day: asg.due_day || 'Pazartesi',
        due_date: asg.due_date,
        status: (asg.status as any) || 'bekliyor'
      }).select();
      if (error) console.error('Supabase add assignment error:', error);
      return data?.[0];
    },
    async updateStatus(assignmentId: string | number, status: AssignmentStatus) {
      const client = getClient();
      if (!client) return;
      // Map to db enum
      let dbStatus: 'bekliyor' | 'yapildi' | 'eksik' | 'yapilmadi' = 'bekliyor';
      if (status === 'completed' || status === 'yapildi') dbStatus = 'yapildi';
      else if (status === 'incomplete' || status === 'eksik') dbStatus = 'eksik';
      else if (status === 'missed' || status === 'yapilmadi') dbStatus = 'yapilmadi';

      const { error } = await client.from('assignments').update({ status: dbStatus }).eq('id', assignmentId);
      if (error) console.error('Supabase update assignment error:', error);
    },
    async delete(assignmentId: string | number) {
      const client = getClient();
      if (!client) return;
      await client.from('assignments').delete().eq('id', assignmentId);
    }
  },

  // ATTENDANCE
  attendance: {
    async saveBatch(date: string, records: { student_id: string; status: AttendanceStatus; session_name?: string }[]) {
      const client = getClient();
      if (!client) return;
      const payload = records.map(r => {
        let dbStatus: 'geldi' | 'gelmedi' | 'izinli' = 'geldi';
        if (r.status === 'absent' || r.status === 'gelmedi') dbStatus = 'gelmedi';
        else if (r.status === 'excused' || r.status === 'izinli') dbStatus = 'izinli';

        return {
          student_id: r.student_id,
          date,
          session_name: r.session_name || 'Genel Ders & Etüt Seansı',
          status: dbStatus
        };
      });

      const { error } = await client.from('attendance').upsert(payload, { onConflict: 'student_id,date' });
      if (error) console.error('Supabase save attendance error:', error);
    }
  },

  // EXAMS & EXAM RESULTS
  exams: {
    async getAll(): Promise<Exam[]> {
      const client = getClient();
      if (!client) return [];
      const { data, error } = await client.from('exams').select('*').order('exam_date', { ascending: false });
      if (error) {
        console.warn('Supabase exams error:', error.message);
        return [];
      }
      return (data || []).map((row: any) => ({
        id: row.id,
        title: row.title,
        exam_type: row.exam_type,
        exam_date: row.exam_date,
        date: row.exam_date,
        created_at: row.created_at
      }));
    },
    async create(exam: { title: string; exam_type: string; exam_date: string }) {
      const client = getClient();
      if (!client) return;
      const { data, error } = await client.from('exams').insert({
        title: exam.title,
        exam_type: exam.exam_type,
        exam_date: exam.exam_date
      }).select();
      if (error) console.error('Supabase create exam error:', error);
      return data?.[0];
    },
    async saveResult(result: {
      exam_id: string | number;
      student_id: string;
      tr_true: number; tr_false: number;
      mat_true: number; mat_false: number;
      fen_true: number; fen_false: number;
      sos_true: number; sos_false: number;
      score: number;
      rank?: number;
    }) {
      const client = getClient();
      if (!client) return;

      // Net calculation: Net = Doğru - (Yanlış / 4)
      const tr_net = Number(Math.max(0, result.tr_true - (result.tr_false / 4)).toFixed(2));
      const mat_net = Number(Math.max(0, result.mat_true - (result.mat_false / 4)).toFixed(2));
      const fen_net = Number(Math.max(0, result.fen_true - (result.fen_false / 4)).toFixed(2));
      const sos_net = Number(Math.max(0, result.sos_true - (result.sos_false / 4)).toFixed(2));
      const total_net = Number((tr_net + mat_net + fen_net + sos_net).toFixed(2));

      const { error } = await client.from('exam_results').upsert({
        exam_id: result.exam_id,
        student_id: result.student_id,
        tr_true: result.tr_true,
        tr_false: result.tr_false,
        tr_net,
        mat_true: result.mat_true,
        mat_false: result.mat_false,
        mat_net,
        fen_true: result.fen_true,
        fen_false: result.fen_false,
        fen_net,
        sos_true: result.sos_true,
        sos_false: result.sos_false,
        sos_net,
        total_net,
        score: result.score,
        rank: result.rank || 1
      }, { onConflict: 'exam_id,student_id' });

      if (error) console.error('Supabase save exam result error:', error);
    }
  },

  // FINANCE & INSTALLMENTS & CALLS
  finance: {
    async getContracts(): Promise<FinancialContract[]> {
      const client = getClient();
      if (!client) return [];
      const { data, error } = await client.from('financial_contracts').select('*').order('created_at', { ascending: false });
      if (error) return [];
      return data || [];
    },
    async getInstallments(): Promise<Installment[]> {
      const client = getClient();
      if (!client) return [];
      const { data, error } = await client.from('installments').select('*').order('due_date', { ascending: true });
      if (error) return [];
      return data || [];
    },
    async getOverdueInstallments(): Promise<Installment[]> {
      const client = getClient();
      if (!client) return [];
      const today = new Date().toISOString().split('T')[0];
      const { data, error } = await client
        .from('installments')
        .select('*')
        .eq('is_paid', false)
        .lt('due_date', today)
        .order('due_date', { ascending: true });

      if (error) return [];
      return data || [];
    },
    async payInstallment(installmentId: string | number) {
      const client = getClient();
      if (!client) return;
      const { error } = await client.from('installments').update({
        is_paid: true,
        paid_at: new Date().toISOString()
      }).eq('id', installmentId);
      if (error) console.error('Supabase pay installment error:', error);
    },
    async logParentCall(call: {
      student_id: string;
      call_date: string;
      call_time?: string;
      result: CallResult;
      promised_date?: string;
      notes: string;
    }) {
      const client = getClient();
      if (!client) return;
      const { error } = await client.from('parent_calls').insert({
        student_id: call.student_id,
        call_date: call.call_date,
        call_time: call.call_time || '14:00',
        result: call.result,
        promised_date: call.promised_date || null,
        notes: call.notes
      });
      if (error) console.error('Supabase log parent call error:', error);
    }
  }
};
