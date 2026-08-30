import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { 
  Profile, Student, CurriculumTopic, Book, StudentBook,
  Assignment, AttendanceRecord, Exam, ExamResult,
  FinancialContract, Installment, ParentCall, SmsLog,
  EtutSlot, EtutAppointment, CanteenTransaction, ShortTermEtutRegistration,
  AssignmentStatus, AttendanceStatus, InstallmentStatus, CallResult, PaymentMethod
} from '../types';
import { getTopicsForBook } from './bookTopicsCatalog';
import { 
  INITIAL_PROFILES, INITIAL_STUDENTS, INITIAL_CURRICULUM_TOPICS,
  INITIAL_BOOKS, INITIAL_STUDENT_BOOKS, INITIAL_ASSIGNMENTS,
  INITIAL_ATTENDANCE, INITIAL_EXAMS, INITIAL_EXAM_RESULTS,
  INITIAL_FINANCIAL_CONTRACTS, INITIAL_INSTALLMENTS, INITIAL_PARENT_CALLS,
  INITIAL_SMS_LOGS, INITIAL_ETUT_SLOTS, INITIAL_ETUT_APPOINTMENTS,
  INITIAL_CANTEEN_TRANSACTIONS, INITIAL_SHORT_TERM_REGISTRATIONS
} from './mockData';
import { supabaseService, COACH_UUIDS, normalizeCoachId, getCoachName } from './supabaseService';

export { COACH_UUIDS, normalizeCoachId, getCoachName, supabaseService };

// Local storage keys
const STORAGE_KEYS = {
  SUPABASE_CONFIG: 'akademik_supabase_config',
  PROFILES: 'akademik_db_profiles',
  STUDENTS: 'akademik_db_students',
  CURRICULUM_TOPICS: 'akademik_db_curriculum_topics',
  BOOKS: 'akademik_db_books',
  STUDENT_BOOKS: 'akademik_db_student_books',
  ASSIGNMENTS: 'akademik_db_assignments',
  ATTENDANCE: 'akademik_db_attendance',
  EXAMS: 'akademik_db_exams',
  EXAM_RESULTS: 'akademik_db_exam_results',
  FINANCIAL_CONTRACTS: 'akademik_db_financial_contracts',
  INSTALLMENTS: 'akademik_db_installments',
  PARENT_CALLS: 'akademik_db_parent_calls',
  SMS_LOGS: 'akademik_db_sms_logs',
  ETUT_SLOTS: 'pusula_db_etut_slots',
  ETUT_APPOINTMENTS: 'pusula_db_etut_appointments',
  CANTEEN_TRANSACTIONS: 'pusula_db_canteen_transactions',
  SHORT_TERM_REGISTRATIONS: 'pusula_db_short_term_registrations',
};

const CURRENT_STORAGE_VERSION = 'pusula_db_clean_active_admin_v2';
try {
  const version = localStorage.getItem('akademik_db_storage_version');
  if (version !== CURRENT_STORAGE_VERSION) {
    // Clear legacy mock data caches from localStorage
    Object.values(STORAGE_KEYS).forEach(key => localStorage.removeItem(key));
    localStorage.removeItem('akademik_active_user_id');
    localStorage.setItem('akademik_db_storage_version', CURRENT_STORAGE_VERSION);
  }
} catch {
  // ignore storage errors
}

function cleanSupabaseUrl(rawUrl?: string | null): string {
  if (!rawUrl) return '';
  return rawUrl.trim().replace(/\/rest\/v1\/?$/, '').replace(/\/$/, '');
}

export const DEFAULT_SUPABASE_URL = 'https://xwpwklkogmhreagcnvji.supabase.co';
export const DEFAULT_SUPABASE_KEY = 'sb_secret_wL9yHpH1z6HB5P3jTXR0gw_dze6NvwG';

// Initialize Supabase Client
function getSupabaseConfig() {
  const rawUrl = (import.meta as any).env?.VITE_SUPABASE_URL || localStorage.getItem('akademik_supabase_url') || DEFAULT_SUPABASE_URL;
  const url = cleanSupabaseUrl(rawUrl);
  const anonKey = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || localStorage.getItem('akademik_supabase_key') || DEFAULT_SUPABASE_KEY;
  return { url, anonKey };
}

let supabaseInstance: SupabaseClient | null = null;
const config = getSupabaseConfig();
if (config.url && config.anonKey) {
  try {
    supabaseInstance = createClient(config.url, config.anonKey);
  } catch (err) {
    console.warn('Supabase client initialization fallback to local store:', err);
  }
}

export const supabase = supabaseInstance;

// Helper to load or seed from local storage
function loadStoredData<T extends { id?: string | number }>(key: string, defaultData: T[]): T[] {
  const stored = localStorage.getItem(key);
  if (!stored) {
    localStorage.setItem(key, JSON.stringify(defaultData));
    return defaultData;
  }
  try {
    const parsed = JSON.parse(stored);
    if (Array.isArray(parsed)) {
      const existingIds = new Set(parsed.map((item: any) => String(item?.id)).filter(Boolean));
      let hasNew = false;
      defaultData.forEach(item => {
        if (item?.id && !existingIds.has(String(item.id))) {
          parsed.push(item);
          hasNew = true;
        }
      });
      if (hasNew) {
        localStorage.setItem(key, JSON.stringify(parsed));
      }
      return parsed;
    }
    return defaultData;
  } catch {
    return defaultData;
  }
}

function saveStoredData<T>(key: string, data: T[]) {
  localStorage.setItem(key, JSON.stringify(data));
}

// In-memory data store with localStorage persistence and Supabase Async Sync + Realtime listeners
class AcademicDatabase {
  private listeners: Set<() => void> = new Set();
  private realtimeChannel: any = null;

  profiles: Profile[] = loadStoredData(STORAGE_KEYS.PROFILES, INITIAL_PROFILES);
  students: Student[] = loadStoredData(STORAGE_KEYS.STUDENTS, INITIAL_STUDENTS);
  curriculumTopics: CurriculumTopic[] = loadStoredData(STORAGE_KEYS.CURRICULUM_TOPICS, INITIAL_CURRICULUM_TOPICS);
  books: Book[] = loadStoredData(STORAGE_KEYS.BOOKS, INITIAL_BOOKS);
  studentBooks: StudentBook[] = loadStoredData(STORAGE_KEYS.STUDENT_BOOKS, INITIAL_STUDENT_BOOKS);
  assignments: Assignment[] = loadStoredData(STORAGE_KEYS.ASSIGNMENTS, INITIAL_ASSIGNMENTS);
  attendance: AttendanceRecord[] = loadStoredData(STORAGE_KEYS.ATTENDANCE, INITIAL_ATTENDANCE);
  exams: Exam[] = loadStoredData(STORAGE_KEYS.EXAMS, INITIAL_EXAMS);
  examResults: ExamResult[] = loadStoredData(STORAGE_KEYS.EXAM_RESULTS, INITIAL_EXAM_RESULTS);
  financialContracts: FinancialContract[] = loadStoredData(STORAGE_KEYS.FINANCIAL_CONTRACTS, INITIAL_FINANCIAL_CONTRACTS);
  installments: Installment[] = loadStoredData(STORAGE_KEYS.INSTALLMENTS, INITIAL_INSTALLMENTS);
  parentCalls: ParentCall[] = loadStoredData(STORAGE_KEYS.PARENT_CALLS, INITIAL_PARENT_CALLS);
  smsLogs: SmsLog[] = loadStoredData(STORAGE_KEYS.SMS_LOGS, INITIAL_SMS_LOGS);
  etutSlots: EtutSlot[] = loadStoredData(STORAGE_KEYS.ETUT_SLOTS, INITIAL_ETUT_SLOTS);
  etutAppointments: EtutAppointment[] = loadStoredData(STORAGE_KEYS.ETUT_APPOINTMENTS, INITIAL_ETUT_APPOINTMENTS);
  canteenTransactions: CanteenTransaction[] = loadStoredData(STORAGE_KEYS.CANTEEN_TRANSACTIONS, INITIAL_CANTEEN_TRANSACTIONS);
  shortTermRegistrations: ShortTermEtutRegistration[] = loadStoredData(STORAGE_KEYS.SHORT_TERM_REGISTRATIONS, INITIAL_SHORT_TERM_REGISTRATIONS);

  constructor() {
    // Ensure all books have topics
    let booksUpdated = false;
    this.books = this.books.map(b => {
      if (!b.topics || b.topics.length === 0) {
        booksUpdated = true;
        return {
          ...b,
          topics: getTopicsForBook(b.title, b.publisher, b.subject, b.grade_level, b.total_pages)
        };
      }
      return b;
    });
    if (booksUpdated) {
      saveStoredData(STORAGE_KEYS.BOOKS, this.books);
    }

    // Ensure all studentBooks have topics
    let sbUpdated = false;
    this.studentBooks = this.studentBooks.map(sb => {
      if (!sb.topics || sb.topics.length === 0) {
        sbUpdated = true;
        const matchingBook = this.books.find(b => b.id === sb.book_id);
        const topics = matchingBook?.topics || getTopicsForBook(sb.book_title || 'Kitap', sb.publisher || '', sb.subject || 'Matematik', 'yks', sb.total_pages || 280);
        return {
          ...sb,
          topics: JSON.parse(JSON.stringify(topics))
        };
      }
      return sb;
    });
    if (sbUpdated) {
      saveStoredData(STORAGE_KEYS.STUDENT_BOOKS, this.studentBooks);
    }

    // Setup Supabase Realtime Listener if client exists
    this.initRealtime();

    // Fetch live data from Supabase on startup
    this.fetchInitialDataFromSupabase();

    // Setup periodic background refresh and on window focus
    if (typeof window !== 'undefined') {
      window.addEventListener('focus', () => {
        this.fetchInitialDataFromSupabase();
      });
      setInterval(() => {
        this.fetchInitialDataFromSupabase();
      }, 10000);
    }
  }

  async fetchInitialDataFromSupabase() {
    if (!supabaseInstance) return;
    try {
      // 1. Fetch profiles
      const { data: profData, error: profErr } = await supabaseInstance
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: true });

      if (!profErr && profData && profData.length > 0) {
        profData.forEach(remoteP => {
          const idx = this.profiles.findIndex(p => p.id === remoteP.id || (p.email && remoteP.email && p.email.toLowerCase().trim() === remoteP.email.toLowerCase().trim()));
          if (idx >= 0) {
            this.profiles[idx] = { ...this.profiles[idx], ...remoteP };
          } else {
            this.profiles.push(remoteP);
          }
        });
        saveStoredData(STORAGE_KEYS.PROFILES, this.profiles);
        this.notify();
      }

      // 2. Fetch students
      const { data: stuData, error: stuErr } = await supabaseInstance
        .from('students')
        .select(`
          id, grade, field, parent_name, parent_phone, parent_relation, coach_id, created_at, phone, email, student_number,
          profiles:profiles!students_id_fkey (full_name, phone, must_change_password, email)
        `);

      if (!stuErr && stuData && stuData.length > 0) {
        stuData.forEach((row: any) => {
          const studentObj: Student = {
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
          };
          const idx = this.students.findIndex(s => s.id === studentObj.id);
          if (idx >= 0) {
            this.students[idx] = { ...this.students[idx], ...studentObj };
          } else {
            this.students.push(studentObj);
          }
        });
        saveStoredData(STORAGE_KEYS.STUDENTS, this.students);
        this.notify();
      }
    } catch (e) {
      console.warn('Supabase initial fetch error:', e);
    }
  }

  private initRealtime() {
    if (!supabaseInstance) return;
    try {
      this.realtimeChannel = supabaseInstance
        .channel('pusula-system-db-changes')
        .on('postgres_changes', { event: '*', schema: 'public' }, (payload) => {
          console.log('Realtime DB Event received:', payload.eventType, payload.table);
          this.syncTableFromRealtime(payload.table, payload);
        })
        .subscribe();
    } catch (e) {
      console.warn('Realtime channel subscription error:', e);
    }
  }

  private syncTableFromRealtime(table: string, payload: any) {
    if (table === 'profiles') {
      if (payload.eventType === 'INSERT') {
        const row = payload.new;
        if (!this.profiles.some(p => p.id === row.id)) {
          this.profiles.push(row);
          saveStoredData(STORAGE_KEYS.PROFILES, this.profiles);
          this.notify();
        }
      } else if (payload.eventType === 'UPDATE') {
        this.profiles = this.profiles.map(p => p.id === payload.new.id ? { ...p, ...payload.new } : p);
        saveStoredData(STORAGE_KEYS.PROFILES, this.profiles);
        this.notify();
      } else if (payload.eventType === 'DELETE') {
        this.profiles = this.profiles.filter(p => p.id !== payload.old.id);
        saveStoredData(STORAGE_KEYS.PROFILES, this.profiles);
        this.notify();
      }
    } else if (table === 'students') {
      if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
        this.fetchInitialDataFromSupabase();
      } else if (payload.eventType === 'DELETE') {
        this.students = this.students.filter(s => s.id !== payload.old.id);
        saveStoredData(STORAGE_KEYS.STUDENTS, this.students);
        this.notify();
      }
    } else if (table === 'teacher_etut_slots') {
      if (payload.eventType === 'INSERT') {
        const row = payload.new;
        const slot: EtutSlot = {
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
          quota: 1,
          is_active: row.is_active,
          created_at: row.created_at
        };
        if (!this.etutSlots.some(s => s.id === slot.id)) {
          this.etutSlots.push(slot);
          saveStoredData(STORAGE_KEYS.ETUT_SLOTS, this.etutSlots);
          this.notify();
        }
      } else if (payload.eventType === 'UPDATE') {
        this.etutSlots = this.etutSlots.map(s => s.id === payload.new.id ? { ...s, ...payload.new } : s);
        saveStoredData(STORAGE_KEYS.ETUT_SLOTS, this.etutSlots);
        this.notify();
      } else if (payload.eventType === 'DELETE') {
        this.etutSlots = this.etutSlots.filter(s => s.id !== payload.old.id);
        saveStoredData(STORAGE_KEYS.ETUT_SLOTS, this.etutSlots);
        this.notify();
      }
    } else if (table === 'etut_appointments') {
      if (payload.eventType === 'INSERT') {
        const row = payload.new;
        const apt: EtutAppointment = {
          id: row.id,
          slot_id: row.slot_id,
          teacher_id: row.teacher_id,
          coach_id: row.teacher_id,
          coach_name: getCoachName(row.teacher_id),
          student_id: row.student_id,
          student_name: this.students.find(s => s.id === row.student_id)?.full_name || 'Öğrenci',
          appointment_date: row.appointment_date,
          date: row.appointment_date,
          start_time: row.start_time,
          end_time: row.end_time,
          student_notes: row.student_notes,
          topic_or_notes: row.student_notes,
          teacher_feedback: row.teacher_feedback,
          completed_notes: row.teacher_feedback,
          status: row.status,
          created_at: row.created_at
        };
        if (!this.etutAppointments.some(a => a.id === apt.id)) {
          this.etutAppointments.unshift(apt);
          saveStoredData(STORAGE_KEYS.ETUT_APPOINTMENTS, this.etutAppointments);
          this.notify();
        }
      } else if (payload.eventType === 'UPDATE') {
        this.etutAppointments = this.etutAppointments.map(a => a.id === payload.new.id ? { ...a, ...payload.new, completed_notes: payload.new.teacher_feedback } : a);
        saveStoredData(STORAGE_KEYS.ETUT_APPOINTMENTS, this.etutAppointments);
        this.notify();
      }
    }
  }

  subscribe(listener: () => void) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify() {
    this.listeners.forEach(fn => fn());
  }

  deleteAllUsers() {
    this.profiles = [];
    this.students = [];
    saveStoredData(STORAGE_KEYS.PROFILES, this.profiles);
    saveStoredData(STORAGE_KEYS.STUDENTS, this.students);
    try {
      localStorage.removeItem('akademik_active_user_id');
    } catch {}
    this.notify();
  }

  clearAllData() {
    this.profiles = [];
    this.students = [];
    this.studentBooks = [];
    this.assignments = [];
    this.attendance = [];
    this.exams = [];
    this.examResults = [];
    this.financialContracts = [];
    this.installments = [];
    this.parentCalls = [];
    this.smsLogs = [];
    this.etutSlots = [];
    this.etutAppointments = [];

    saveStoredData(STORAGE_KEYS.PROFILES, this.profiles);
    saveStoredData(STORAGE_KEYS.STUDENTS, this.students);
    saveStoredData(STORAGE_KEYS.STUDENT_BOOKS, this.studentBooks);
    saveStoredData(STORAGE_KEYS.ASSIGNMENTS, this.assignments);
    saveStoredData(STORAGE_KEYS.ATTENDANCE, this.attendance);
    saveStoredData(STORAGE_KEYS.EXAMS, this.exams);
    saveStoredData(STORAGE_KEYS.EXAM_RESULTS, this.examResults);
    saveStoredData(STORAGE_KEYS.FINANCIAL_CONTRACTS, this.financialContracts);
    saveStoredData(STORAGE_KEYS.INSTALLMENTS, this.installments);
    saveStoredData(STORAGE_KEYS.PARENT_CALLS, this.parentCalls);
    saveStoredData(STORAGE_KEYS.SMS_LOGS, this.smsLogs);
    saveStoredData(STORAGE_KEYS.ETUT_SLOTS, this.etutSlots);
    saveStoredData(STORAGE_KEYS.ETUT_APPOINTMENTS, this.etutAppointments);

    this.notify();
  }

  resetToInitial() {
    this.profiles = [...INITIAL_PROFILES];
    this.students = [...INITIAL_STUDENTS];
    this.curriculumTopics = [...INITIAL_CURRICULUM_TOPICS];
    this.books = [...INITIAL_BOOKS];
    this.studentBooks = [...INITIAL_STUDENT_BOOKS];
    this.assignments = [...INITIAL_ASSIGNMENTS];
    this.attendance = [...INITIAL_ATTENDANCE];
    this.exams = [...INITIAL_EXAMS];
    this.examResults = [...INITIAL_EXAM_RESULTS];
    this.financialContracts = [...INITIAL_FINANCIAL_CONTRACTS];
    this.installments = [...INITIAL_INSTALLMENTS];
    this.parentCalls = [...INITIAL_PARENT_CALLS];
    this.smsLogs = [...INITIAL_SMS_LOGS];
    this.etutSlots = [...INITIAL_ETUT_SLOTS];
    this.etutAppointments = [...INITIAL_ETUT_APPOINTMENTS];

    saveStoredData(STORAGE_KEYS.PROFILES, this.profiles);
    saveStoredData(STORAGE_KEYS.STUDENTS, this.students);
    saveStoredData(STORAGE_KEYS.CURRICULUM_TOPICS, this.curriculumTopics);
    saveStoredData(STORAGE_KEYS.BOOKS, this.books);
    saveStoredData(STORAGE_KEYS.STUDENT_BOOKS, this.studentBooks);
    saveStoredData(STORAGE_KEYS.ASSIGNMENTS, this.assignments);
    saveStoredData(STORAGE_KEYS.ATTENDANCE, this.attendance);
    saveStoredData(STORAGE_KEYS.EXAMS, this.exams);
    saveStoredData(STORAGE_KEYS.EXAM_RESULTS, this.examResults);
    saveStoredData(STORAGE_KEYS.FINANCIAL_CONTRACTS, this.financialContracts);
    saveStoredData(STORAGE_KEYS.INSTALLMENTS, this.installments);
    saveStoredData(STORAGE_KEYS.PARENT_CALLS, this.parentCalls);
    saveStoredData(STORAGE_KEYS.SMS_LOGS, this.smsLogs);
    saveStoredData(STORAGE_KEYS.ETUT_SLOTS, this.etutSlots);
    saveStoredData(STORAGE_KEYS.ETUT_APPOINTMENTS, this.etutAppointments);

    this.notify();
  }

  // --- Student Operations ---
  addStudent(data: {
    studentNumber: string;
    fullName: string;
    email: string;
    phone: string;
    gradeLevel: any;
    field: any;
    schoolName: string;
    parentName: string;
    parentPhone: string;
    assignedCoachId: string;
    targetMajorOrSchool: string;
    contractAmount?: number;
    discountAmount?: number;
    downPayment?: number;
    installmentCount?: number;
  }) {
    const studentId = crypto.randomUUID();
    const profileId = studentId;
    const normalizedCoachId = normalizeCoachId(data.assignedCoachId);
    
    // 1. Create Profile
    const newProfile: Profile = {
      id: profileId,
      role: 'student',
      full_name: data.fullName,
      email: data.email,
      phone: data.phone,
      must_change_password: true,
      avatar_url: `https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80`,
      created_at: new Date().toISOString()
    };
    this.profiles.push(newProfile);
    saveStoredData(STORAGE_KEYS.PROFILES, this.profiles);

    // 2. Create Student Record
    const coachName = getCoachName(normalizedCoachId);
    const newStudent: Student = {
      id: studentId,
      profile_id: profileId,
      student_number: data.studentNumber || `2024-0${this.students.length + 40}`,
      full_name: data.fullName,
      grade: data.gradeLevel,
      grade_level: data.gradeLevel,
      field: data.field,
      school_name: data.schoolName,
      phone: data.phone,
      parent_name: data.parentName,
      parent_phone: data.parentPhone,
      coach_id: normalizedCoachId,
      assigned_coach_id: normalizedCoachId,
      assigned_coach_name: coachName,
      target_major_or_school: data.targetMajorOrSchool,
      status: 'active',
      avatar_url: newProfile.avatar_url,
      created_at: new Date().toISOString()
    };
    this.students.push(newStudent);
    saveStoredData(STORAGE_KEYS.STUDENTS, this.students);

    // 3. Create Contract & Installments if provided
    if (data.contractAmount && data.contractAmount > 0) {
      const finalAmount = data.contractAmount - (data.discountAmount || 0);
      const contractId = 'con-' + Date.now();
      const contract: FinancialContract = {
        id: contractId,
        student_id: studentId,
        student_name: data.fullName,
        total_amount: data.contractAmount,
        discount_amount: data.discountAmount || 0,
        final_amount: finalAmount,
        down_payment: data.downPayment || 0,
        installment_count: data.installmentCount || 6,
        start_date: new Date().toISOString().split('T')[0],
        contract_date: new Date().toISOString().split('T')[0],
        created_at: new Date().toISOString()
      };
      this.financialContracts.push(contract);
      saveStoredData(STORAGE_KEYS.FINANCIAL_CONTRACTS, this.financialContracts);

      // Generate Installments
      const remainingToDivide = finalAmount - (data.downPayment || 0);
      const count = data.installmentCount || 6;
      const monthlyAmount = Math.round(remainingToDivide / count);

      for (let i = 1; i <= count; i++) {
        const d = new Date();
        d.setMonth(d.getMonth() + i);
        const inst: Installment = {
          id: `inst-${contractId}-${i}`,
          contract_id: contractId,
          student_id: studentId,
          student_name: data.fullName,
          parent_name: data.parentName,
          parent_phone: data.parentPhone,
          installment_number: i,
          amount: i === count ? (remainingToDivide - (monthlyAmount * (count - 1))) : monthlyAmount,
          due_date: d.toISOString().split('T')[0],
          is_paid: false,
          status: 'pending'
        };
        this.installments.push(inst);
      }
      saveStoredData(STORAGE_KEYS.INSTALLMENTS, this.installments);
    }

    // Fire Supabase async creation
    supabaseService.students.create({
      id: studentId,
      fullName: data.fullName,
      email: data.email,
      phone: data.phone,
      grade: data.gradeLevel,
      field: data.field,
      parentName: data.parentName,
      parentPhone: data.parentPhone,
      coachId: normalizedCoachId
    }).catch(err => console.warn('Supabase async create student:', err));

    this.notify();
    return newStudent;
  }

  updateStudent(studentId: string, updates: Partial<Student>) {
    this.students = this.students.map(s => s.id === studentId ? { ...s, ...updates } : s);
    saveStoredData(STORAGE_KEYS.STUDENTS, this.students);
    this.notify();
  }

  updateStudentCoach(studentId: string, coachId: string) {
    const normalized = normalizeCoachId(coachId);
    const coachName = getCoachName(normalized);
    this.students = this.students.map(s => s.id === studentId ? { 
      ...s, 
      coach_id: normalized, 
      assigned_coach_id: normalized, 
      assigned_coach_name: coachName 
    } : s);
    saveStoredData(STORAGE_KEYS.STUDENTS, this.students);
    
    // Supabase query execution
    supabaseService.students.updateCoach(studentId, normalized).catch(err => console.warn('Supabase async coach update:', err));
    
    this.notify();
  }

  deleteStudent(studentId: string) {
    this.students = this.students.filter(s => s.id !== studentId);
    this.assignments = this.assignments.filter(a => a.student_id !== studentId);
    this.attendance = this.attendance.filter(a => a.student_id !== studentId);
    this.installments = this.installments.filter(i => i.student_id !== studentId);
    this.studentBooks = this.studentBooks.filter(sb => sb.student_id !== studentId);
    this.etutAppointments = this.etutAppointments.filter(ea => ea.student_id !== studentId);
    
    saveStoredData(STORAGE_KEYS.STUDENTS, this.students);
    saveStoredData(STORAGE_KEYS.ASSIGNMENTS, this.assignments);
    saveStoredData(STORAGE_KEYS.ATTENDANCE, this.attendance);
    saveStoredData(STORAGE_KEYS.INSTALLMENTS, this.installments);
    saveStoredData(STORAGE_KEYS.STUDENT_BOOKS, this.studentBooks);
    saveStoredData(STORAGE_KEYS.ETUT_APPOINTMENTS, this.etutAppointments);

    // Supabase query execution
    supabaseService.students.delete(studentId).catch(err => console.warn('Supabase async student delete:', err));

    this.notify();
  }

  // --- Staff / Profiles ---
  async addStaffProfile(data: { fullName: string; email: string; phone?: string; role?: 'coach' | 'admin'; password?: string }) {
    const id = crypto.randomUUID();
    const cleanEmail = data.email.trim().toLowerCase();
    const cleanPass = data.password ? data.password.trim() : '123456';
    const cleanPhone = data.phone ? data.phone.trim() : '0555 000 0000';

    const newProfile: Profile = {
      id,
      full_name: data.fullName.trim(),
      email: cleanEmail,
      phone: cleanPhone,
      role: 'admin',
      must_change_password: false,
      password_text: cleanPass,
      avatar_url: `https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80`,
      created_at: new Date().toISOString()
    };

    // Replace any existing profile with same email in memory
    this.profiles = this.profiles.filter(p => p.email?.toLowerCase().trim() !== cleanEmail);
    this.profiles.push(newProfile);
    saveStoredData(STORAGE_KEYS.PROFILES, this.profiles);

    try {
      await supabaseService.profiles.create(newProfile);
    } catch (err) {
      console.warn('Supabase async profile create:', err);
    }

    this.notify();
    return newProfile;
  }

  deleteStaffProfile(profileId: string) {
    this.profiles = this.profiles.filter(p => p.id !== profileId);
    saveStoredData(STORAGE_KEYS.PROFILES, this.profiles);

    supabaseService.profiles.delete(profileId).catch(err => console.warn('Supabase async profile delete:', err));
    this.notify();
  }

  // --- Assignments ---
  addAssignment(asg: Omit<Assignment, 'id' | 'created_at'>) {
    const newAsg: Assignment = {
      ...asg,
      id: 'asg-' + Date.now(),
      created_at: new Date().toISOString()
    };
    this.assignments.unshift(newAsg);
    saveStoredData(STORAGE_KEYS.ASSIGNMENTS, this.assignments);

    // Supabase query execution
    supabaseService.assignments.add({
      student_id: asg.student_id,
      topic_id: asg.topic_id,
      book_id: asg.book_id,
      detail: asg.detail || asg.topic_name,
      video_url: asg.video_url,
      due_day: asg.day_of_week || asg.due_day,
      due_date: asg.due_date,
      status: asg.status
    }).catch(err => console.warn('Supabase async add assignment:', err));

    this.notify();
    return newAsg;
  }

  updateAssignmentStatus(asgId: string | number, status: AssignmentStatus, studentNotes?: string) {
    this.assignments = this.assignments.map(a => {
      if (a.id === asgId) {
        return {
          ...a,
          status,
          student_notes: studentNotes !== undefined ? studentNotes : a.student_notes
        };
      }
      return a;
    });
    saveStoredData(STORAGE_KEYS.ASSIGNMENTS, this.assignments);

    // Supabase query execution
    supabaseService.assignments.updateStatus(asgId, status).catch(err => console.warn('Supabase async assignment update:', err));

    this.notify();
  }

  deleteAssignment(asgId: string | number) {
    this.assignments = this.assignments.filter(a => a.id !== asgId);
    saveStoredData(STORAGE_KEYS.ASSIGNMENTS, this.assignments);
    supabaseService.assignments.delete(asgId).catch(err => console.warn('Supabase async assignment delete:', err));
    this.notify();
  }

  // --- Books / Student Resources ---
  assignBookToStudent(studentId: string, bookId: string | number, customTopics?: BookTopic[]) {
    const book = this.books.find(b => b.id === bookId);
    if (!book) return;
    
    let topics = customTopics || book.topics;
    if (!topics || topics.length === 0) {
      topics = getTopicsForBook(book.title, book.publisher, book.subject, book.grade_level, book.total_pages);
      book.topics = topics;
      saveStoredData(STORAGE_KEYS.BOOKS, this.books);
    }

    const newSb: StudentBook = {
      id: 'sb-' + Date.now(),
      student_id: studentId,
      book_id: bookId,
      book_title: book.title,
      publisher: book.publisher,
      subject: book.subject,
      current_page: 0,
      total_pages: book.total_pages,
      status: 'in_progress',
      topics: JSON.parse(JSON.stringify(topics))
    };
    this.studentBooks.push(newSb);
    saveStoredData(STORAGE_KEYS.STUDENT_BOOKS, this.studentBooks);
    this.notify();
    return newSb;
  }

  addCustomBookAndAssign(studentId: string, bookData: { 
    title: string; 
    publisher: string; 
    subject: string; 
    grade_level?: GradeLevel; 
    total_pages: number; 
    topics?: BookTopic[];
  }) {
    const gradeLevel = bookData.grade_level || 'yks';
    const totalPages = bookData.total_pages || 280;

    const topics = bookData.topics && bookData.topics.length > 0 
      ? bookData.topics 
      : getTopicsForBook(bookData.title, bookData.publisher, bookData.subject, gradeLevel, totalPages);

    const newBook: Book = {
      id: 'book-' + Date.now(),
      title: bookData.title,
      publisher: bookData.publisher || 'Özel Kaynak',
      subject: bookData.subject || 'Matematik',
      grade_level: gradeLevel,
      total_pages: totalPages,
      topics
    };

    this.books.push(newBook);
    saveStoredData(STORAGE_KEYS.BOOKS, this.books);

    const newSb: StudentBook = {
      id: 'sb-' + Date.now(),
      student_id: studentId,
      book_id: newBook.id,
      book_title: newBook.title,
      publisher: newBook.publisher,
      subject: newBook.subject,
      current_page: 0,
      total_pages: newBook.total_pages,
      status: 'in_progress',
      topics: JSON.parse(JSON.stringify(topics))
    };

    this.studentBooks.push(newSb);
    saveStoredData(STORAGE_KEYS.STUDENT_BOOKS, this.studentBooks);
    this.notify();
    return { book: newBook, studentBook: newSb };
  }

  deleteStudentBook(sbId: string | number) {
    this.studentBooks = this.studentBooks.filter(sb => sb.id !== sbId);
    saveStoredData(STORAGE_KEYS.STUDENT_BOOKS, this.studentBooks);
    this.notify();
  }

  updateStudentBookTopics(sbId: string | number, topics: BookTopic[]) {
    this.studentBooks = this.studentBooks.map(sb => {
      if (sb.id === sbId) {
        return { ...sb, topics };
      }
      return sb;
    });
    saveStoredData(STORAGE_KEYS.STUDENT_BOOKS, this.studentBooks);
    this.notify();
  }

  updateStudentBookProgress(sbId: string | number, currentPage: number) {
    this.studentBooks = this.studentBooks.map(sb => {
      if (sb.id === sbId) {
        const isFinished = currentPage >= (sb.total_pages || 100);
        return {
          ...sb,
          current_page: Math.min(currentPage, sb.total_pages || 100),
          status: isFinished ? 'completed' : 'in_progress'
        };
      }
      return sb;
    });
    saveStoredData(STORAGE_KEYS.STUDENT_BOOKS, this.studentBooks);
    this.notify();
  }

  // --- Attendance ---
  saveBatchAttendance(date: string, records: { studentId: string; status: AttendanceStatus; note?: string }[], takenBy: string) {
    const studentIds = new Set(records.map(r => r.studentId));
    this.attendance = this.attendance.filter(a => !(a.date === date && studentIds.has(String(a.student_id))));

    records.forEach(r => {
      const stu = this.students.find(s => s.id === r.studentId);
      this.attendance.push({
        id: `att-${date}-${r.studentId}`,
        student_id: r.studentId,
        student_name: stu?.full_name,
        grade_level: stu?.grade_level,
        date,
        status: r.status,
        note: r.note,
        taken_by: takenBy
      });

      if (stu && (r.status === 'absent' || r.status === 'present' || r.status === 'gelmedi' || r.status === 'geldi')) {
        const isAbsent = r.status === 'absent' || r.status === 'gelmedi';
        const msg = isAbsent
          ? `Sayın Velimiz, öğrencimiz ${stu.full_name} bugün (${date}) etüt programına henüz katılmamıştır. Bilginize sunarız.`
          : `Sayın Velimiz, öğrencimiz ${stu.full_name} bugün (${date}) etüt merkezimize giriş yapmıştır. İyi çalışmalar dileriz.`;
        
        this.logSms(stu.parent_phone, stu.parent_name, msg, 'attendance');
      }
    });

    saveStoredData(STORAGE_KEYS.ATTENDANCE, this.attendance);

    // Supabase query execution
    supabaseService.attendance.saveBatch(date, records.map(r => ({
      student_id: r.studentId,
      status: r.status,
      session_name: 'Ders / Etüt Seansı'
    }))).catch(err => console.warn('Supabase async save attendance:', err));

    this.notify();
  }

  // --- Exams & Results ---
  addExam(exam: Omit<Exam, 'id' | 'created_at'>) {
    const newExam: Exam = {
      ...exam,
      id: 'exam-' + Date.now(),
      created_at: new Date().toISOString()
    };
    this.exams.unshift(newExam);
    saveStoredData(STORAGE_KEYS.EXAMS, this.exams);

    supabaseService.exams.create({
      title: exam.title,
      exam_type: exam.exam_type,
      exam_date: exam.exam_date || exam.date || new Date().toISOString().split('T')[0]
    }).catch(err => console.warn('Supabase async add exam:', err));

    this.notify();
    return newExam;
  }

  addOrUpdateExamResult(result: Omit<ExamResult, 'id' | 'created_at' | 'tr_true' | 'tr_false' | 'tr_net' | 'mat_true' | 'mat_false' | 'mat_net' | 'fen_true' | 'fen_false' | 'fen_net' | 'sos_true' | 'sos_false' | 'sos_net' | 'total_net' | 'score' | 'net_score' | 'rank_in_class' | 'rank_general'>) {
    const scores = result.scores;
    
    // Net Calculation: Net = Doğru - (Yanlış / 4)
    const tr_t = scores.tr_t || 0;
    const tr_f = scores.tr_f || 0;
    const tr_net = Number(Math.max(0, tr_t - (tr_f / 4)).toFixed(2));

    const mat_t = scores.mat_t || scores.ayt_mat_t || 0;
    const mat_f = scores.mat_f || scores.ayt_mat_f || 0;
    const mat_net = Number(Math.max(0, mat_t - (mat_f / 4)).toFixed(2));

    const fen_t = scores.fen_t || (scores.fiz_t || 0) + (scores.kim_t || 0) + (scores.biy_t || 0);
    const fen_f = scores.fen_f || (scores.fiz_f || 0) + (scores.kim_f || 0) + (scores.biy_f || 0);
    const fen_net = Number(Math.max(0, fen_t - (fen_f / 4)).toFixed(2));

    const sos_t = scores.sos_t || (scores.edb_t || 0) + (scores.tar1_t || 0) + (scores.cog1_t || 0);
    const sos_f = scores.sos_f || (scores.edb_f || 0) + (scores.tar1_f || 0) + (scores.cog1_f || 0);
    const sos_net = Number(Math.max(0, sos_t - (sos_f / 4)).toFixed(2));

    const total_net = Number((tr_net + mat_net + fen_net + sos_net).toFixed(2));
    const score = Number((100 + (total_net * 3.33)).toFixed(1));

    const stu = this.students.find(s => s.id === result.student_id);
    const existingIndex = this.examResults.findIndex(r => r.exam_id === result.exam_id && r.student_id === result.student_id);
    
    const newRecord: ExamResult = {
      id: existingIndex >= 0 ? this.examResults[existingIndex].id : 'res-' + Date.now(),
      exam_id: result.exam_id,
      student_id: result.student_id,
      student_name: stu?.full_name || result.student_name || 'Öğrenci',
      student_number: stu?.student_number || result.student_number || '2024-000',
      student_field: stu?.field || result.student_field || 'sayisal',
      scores: result.scores,
      tr_true: tr_t,
      tr_false: tr_f,
      tr_net,
      mat_true: mat_t,
      mat_false: mat_f,
      mat_net,
      fen_true: fen_t,
      fen_false: fen_f,
      fen_net,
      sos_true: sos_t,
      sos_false: sos_f,
      sos_net,
      total_net,
      score,
      net_score: total_net,
      tyt_net: total_net,
      total_score: score,
      created_at: new Date().toISOString()
    };

    if (existingIndex >= 0) {
      this.examResults[existingIndex] = newRecord;
    } else {
      this.examResults.push(newRecord);
    }

    this.recalculateExamRankings(String(result.exam_id));
    saveStoredData(STORAGE_KEYS.EXAM_RESULTS, this.examResults);

    // Supabase query execution
    supabaseService.exams.saveResult({
      exam_id: result.exam_id,
      student_id: result.student_id,
      tr_true: tr_t, tr_false: tr_f,
      mat_true: mat_t, mat_false: mat_f,
      fen_true: fen_t, fen_false: fen_f,
      sos_true: sos_t, sos_false: sos_f,
      score
    }).catch(err => console.warn('Supabase async save exam result:', err));

    this.notify();
  }

  recalculateExamRankings(examId: string) {
    const examResultsList = this.examResults.filter(r => String(r.exam_id) === String(examId));
    const generalSorted = [...examResultsList].sort((a, b) => (b.total_net || b.net_score) - (a.total_net || a.net_score));
    generalSorted.forEach((r, idx) => {
      r.rank = idx + 1;
      r.rank_general = idx + 1;
      r.rank_in_class = idx + 1;
    });
  }

  importBatchOpticResults(data: {
    examId: string;
    examTemplate?: any;
    records: Array<{
      studentNumber?: string;
      studentName: string;
      field?: any;
      scores: DetailedSubjectScores;
    }>;
    sendNotifications?: boolean;
  }) {
    data.records.forEach(rec => {
      const student = this.students.find(s => 
        (rec.studentNumber && s.student_number === rec.studentNumber) || 
        s.full_name.toLowerCase() === rec.studentName.toLowerCase()
      );
      const studentId = student?.id || ('stu-opt-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6));

      this.addOrUpdateExamResult({
        exam_id: data.examId,
        student_id: studentId,
        student_name: rec.studentName,
        student_number: rec.studentNumber,
        student_field: rec.field,
        scores: rec.scores
      });
    });

    return { importedCount: data.records.length, smsSentCount: data.sendNotifications ? data.records.length : 0 };
  }

  // --- Financial & CRM ---
  createFinancialContract(data: {
    studentId: string;
    studentName: string;
    parentName?: string;
    parentPhone?: string;
    totalAmount: number;
    discountAmount: number;
    downPayment: number;
    installmentCount: number;
    startDate: string;
    notes?: string;
    customInstallments?: { installment_number: number; amount: number; due_date: string; notes?: string }[];
  }) {
    const finalAmount = Math.max(0, data.totalAmount - (data.discountAmount || 0));
    const contractId = 'con-' + Date.now();

    const contract: FinancialContract = {
      id: contractId,
      student_id: data.studentId,
      student_name: data.studentName,
      total_amount: data.totalAmount,
      discount_amount: data.discountAmount || 0,
      final_amount: finalAmount,
      down_payment: data.downPayment || 0,
      installment_count: data.installmentCount || 1,
      start_date: data.startDate || new Date().toISOString().split('T')[0],
      contract_date: data.startDate || new Date().toISOString().split('T')[0],
      notes: data.notes,
      created_at: new Date().toISOString()
    };
    this.financialContracts.unshift(contract);
    saveStoredData(STORAGE_KEYS.FINANCIAL_CONTRACTS, this.financialContracts);

    if (data.customInstallments && data.customInstallments.length > 0) {
      data.customInstallments.forEach(ci => {
        const inst: Installment = {
          id: `inst-${contractId}-${ci.installment_number}`,
          contract_id: contractId,
          student_id: data.studentId,
          student_name: data.studentName,
          parent_name: data.parentName || '',
          parent_phone: data.parentPhone || '',
          installment_number: ci.installment_number,
          amount: ci.amount,
          due_date: ci.due_date,
          is_paid: false,
          status: 'pending',
          notes: ci.notes || data.notes
        };
        this.installments.push(inst);
      });
    } else {
      const remainingToDivide = Math.max(0, finalAmount - (data.downPayment || 0));
      const count = data.installmentCount || 1;
      const monthlyAmount = count > 0 ? Math.round(remainingToDivide / count) : remainingToDivide;
      const baseDate = data.startDate ? new Date(data.startDate) : new Date();

      for (let i = 1; i <= count; i++) {
        const d = new Date(baseDate);
        d.setMonth(d.getMonth() + (i - 1));
        const instDueDate = d.toISOString().split('T')[0];

        const inst: Installment = {
          id: `inst-${contractId}-${i}-${Date.now()}`,
          contract_id: contractId,
          student_id: data.studentId,
          student_name: data.studentName,
          parent_name: data.parentName || '',
          parent_phone: data.parentPhone || '',
          installment_number: i,
          amount: i === count ? (remainingToDivide - (monthlyAmount * (count - 1))) : monthlyAmount,
          due_date: instDueDate,
          is_paid: false,
          status: 'pending',
          notes: data.notes
        };
        this.installments.push(inst);
      }
    }

    saveStoredData(STORAGE_KEYS.INSTALLMENTS, this.installments);
    this.notify();
    return contract;
  }

  recordDirectPayment(data: {
    studentId?: string;
    studentName: string;
    parentName?: string;
    parentPhone?: string;
    amount: number;
    paymentDate: string;
    paymentMethod: 'cash' | 'credit_card' | 'bank_transfer';
    notes?: string;
    installmentId?: string;
    sendSms?: boolean;
  }) {
    if (data.installmentId) {
      this.installments = this.installments.map(i => {
        if (i.id === data.installmentId) {
          return {
            ...i,
            is_paid: true,
            status: 'paid' as InstallmentStatus,
            paid_date: data.paymentDate,
            paid_at: data.paymentDate,
            payment_method: data.paymentMethod,
            notes: data.notes ? (i.notes ? `${i.notes} | ${data.notes}` : data.notes) : i.notes
          };
        }
        return i;
      });
      supabaseService.finance.payInstallment(data.installmentId).catch(err => console.warn('Supabase async pay installment:', err));
    } else {
      const newInst: Installment = {
        id: 'inst-direct-' + Date.now(),
        contract_id: 'con-direct-' + Date.now(),
        student_id: data.studentId || ('stu-ext-' + Date.now()),
        student_name: data.studentName,
        parent_name: data.parentName || '',
        parent_phone: data.parentPhone || '',
        installment_number: 1,
        amount: data.amount,
        due_date: data.paymentDate,
        paid_date: data.paymentDate,
        paid_at: data.paymentDate,
        is_paid: true,
        status: 'paid',
        payment_method: data.paymentMethod,
        notes: data.notes || 'Manuel Ödeme Girişi'
      };
      this.installments.unshift(newInst);
    }

    saveStoredData(STORAGE_KEYS.INSTALLMENTS, this.installments);

    if (data.sendSms && data.parentPhone) {
      const msg = `Sayın ${data.parentName || 'Velimiz'}, ${data.studentName} adına ${data.paymentDate} tarihinde ${data.amount.toLocaleString('tr-TR')} ₺ tutarındaki ödemeniz alınmıştır. Teşekkür ederiz.`;
      this.logSms(data.parentPhone, data.parentName || 'Veli', msg, 'finance');
    }

    this.notify();
  }

  payInstallment(installmentId: string | number, method: 'cash' | 'credit_card' | 'bank_transfer', paidDate?: string) {
    this.installments = this.installments.map(i => {
      if (i.id === installmentId) {
        return {
          ...i,
          is_paid: true,
          status: 'paid' as InstallmentStatus,
          paid_date: paidDate || new Date().toISOString().split('T')[0],
          paid_at: paidDate || new Date().toISOString(),
          payment_method: method
        };
      }
      return i;
    });
    saveStoredData(STORAGE_KEYS.INSTALLMENTS, this.installments);

    supabaseService.finance.payInstallment(installmentId).catch(err => console.warn('Supabase async pay installment:', err));
    this.notify();
  }

  updateInstallment(installmentId: string | number, updates: Partial<Installment>) {
    this.installments = this.installments.map(i => {
      if (i.id === installmentId) {
        return { ...i, ...updates };
      }
      return i;
    });
    saveStoredData(STORAGE_KEYS.INSTALLMENTS, this.installments);
    this.notify();
  }

  deleteInstallment(installmentId: string | number) {
    this.installments = this.installments.filter(i => i.id !== installmentId);
    saveStoredData(STORAGE_KEYS.INSTALLMENTS, this.installments);
    this.notify();
  }

  logParentCall(call: {
    student_id: string;
    student_name?: string;
    caller_id?: string;
    caller_name?: string;
    call_date?: string;
    result: CallResult;
    promised_payment_date?: string;
    notes: string;
  }) {
    const todayDate = new Date().toISOString().split('T')[0];
    const newCall: ParentCall = {
      ...call,
      id: 'call-' + Date.now(),
      call_date: call.call_date || todayDate,
      call_time: '14:30',
      created_at: new Date().toISOString()
    };
    this.parentCalls.unshift(newCall);
    saveStoredData(STORAGE_KEYS.PARENT_CALLS, this.parentCalls);

    // Supabase query execution
    supabaseService.finance.logParentCall({
      student_id: call.student_id,
      call_date: call.call_date || todayDate,
      call_time: '14:30',
      result: call.result,
      promised_date: call.promised_payment_date,
      notes: call.notes
    }).catch(err => console.warn('Supabase async parent call log:', err));

    const stu = this.students.find(s => s.id === call.student_id);
    if (stu && call.result === 'promise') {
      const msg = `Sayın ${stu.parent_name}, yapmış olduğumuz görüşme doğrultusunda ${call.promised_payment_date} tarihli ödeme sözünüz sisteme işlenmiştir. İlginiz için teşekkür ederiz.`;
      this.logSms(stu.parent_phone, stu.parent_name, msg, 'finance');
    }

    this.notify();
    return newCall;
  }

  // --- SMS Logging Simulation ---
  logSms(recipientPhone: string, recipientName: string, message: string, type: 'attendance' | 'finance' | 'assignment' | 'general') {
    const newLog: SmsLog = {
      id: 'sms-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      recipient_phone: recipientPhone,
      recipient_name: recipientName,
      message,
      sent_at: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' }),
      type,
      status: 'delivered'
    };
    this.smsLogs.unshift(newLog);
    saveStoredData(STORAGE_KEYS.SMS_LOGS, this.smsLogs);
    this.notify();

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('akademik-sms-sent', { detail: newLog }));
    }
  }

  // --- Birebir Etüt & Randevu Modülü Metotları ---
  addEtutSlot(slotData: {
    coach_id?: string;
    teacher_id?: string;
    coach_name?: string;
    day_of_week: any;
    start_time: string;
    end_time: string;
    subject: string;
    quota?: number;
    is_active: boolean;
    room_or_desk?: string;
    room_location?: string;
  }): EtutSlot {
    const teacherId = normalizeCoachId(slotData.teacher_id || slotData.coach_id);
    const coachName = getCoachName(teacherId);

    const newSlot: EtutSlot = {
      id: 'slot-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      teacher_id: teacherId,
      coach_id: teacherId,
      coach_name: coachName,
      day_of_week: slotData.day_of_week,
      start_time: slotData.start_time,
      end_time: slotData.end_time,
      subject: slotData.subject,
      quota: 1,
      is_active: slotData.is_active,
      room_or_desk: slotData.room_or_desk || slotData.room_location || 'Etüt Masası',
      room_location: slotData.room_location || slotData.room_or_desk || 'Etüt Masası',
      created_at: new Date().toISOString(),
    };
    this.etutSlots.push(newSlot);
    saveStoredData(STORAGE_KEYS.ETUT_SLOTS, this.etutSlots);

    // Supabase query execution
    supabaseService.etutSlots.add({
      teacher_id: teacherId,
      day_of_week: String(slotData.day_of_week).toLowerCase(),
      start_time: slotData.start_time,
      end_time: slotData.end_time,
      subject: slotData.subject,
      room_location: newSlot.room_location,
      is_active: slotData.is_active
    }).catch(err => console.warn('Supabase async add etut slot:', err));

    this.notify();
    return newSlot;
  }

  deleteEtutSlot(slotId: string | number) {
    this.etutSlots = this.etutSlots.filter(s => s.id !== slotId);
    saveStoredData(STORAGE_KEYS.ETUT_SLOTS, this.etutSlots);
    supabaseService.etutSlots.delete(slotId).catch(err => console.warn('Supabase async delete slot:', err));
    this.notify();
  }

  toggleEtutSlot(slotId: string | number, isActive?: boolean) {
    let targetActive = true;
    this.etutSlots = this.etutSlots.map(s => {
      if (s.id === slotId) {
        targetActive = isActive !== undefined ? isActive : !s.is_active;
        return { ...s, is_active: targetActive };
      }
      return s;
    });
    saveStoredData(STORAGE_KEYS.ETUT_SLOTS, this.etutSlots);
    supabaseService.etutSlots.toggleActive(slotId, targetActive).catch(err => console.warn('Supabase async toggle slot:', err));
    this.notify();
  }

  bookEtutAppointment(appointmentData: {
    slot_id: string | number;
    coach_id?: string;
    teacher_id?: string;
    coach_name?: string;
    student_id: string;
    student_name: string;
    student_number?: string;
    grade_level?: GradeLevel;
    date: string;
    day_of_week?: string;
    start_time: string;
    end_time: string;
    subject: string;
    topic_or_notes?: string;
  }): { success: boolean; message: string; appointment?: EtutAppointment } {
    const teacherId = normalizeCoachId(appointmentData.teacher_id || appointmentData.coach_id);
    const coachName = getCoachName(teacherId);

    // Conflict Check
    const existingSlotBooking = this.etutAppointments.find(a => 
      a.slot_id === appointmentData.slot_id && 
      (a.date === appointmentData.date || a.appointment_date === appointmentData.date) && 
      a.status === 'scheduled'
    );

    if (existingSlotBooking) {
      return {
        success: false,
        message: `Bu randevu saati (${appointmentData.start_time}) başka bir öğrenci tarafından rezerve edilmiştir.`
      };
    }

    const studentTimeConflict = this.etutAppointments.find(a =>
      a.student_id === appointmentData.student_id &&
      (a.date === appointmentData.date || a.appointment_date === appointmentData.date) &&
      a.start_time === appointmentData.start_time &&
      a.status === 'scheduled'
    );

    if (studentTimeConflict) {
      return {
        success: false,
        message: `Aynı gün ve saatte (${appointmentData.start_time}) zaten başka bir randevunuz bulunmaktadır.`
      };
    }

    // Create Appointment
    const newAppointment: EtutAppointment = {
      id: 'apt-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      slot_id: appointmentData.slot_id,
      teacher_id: teacherId,
      coach_id: teacherId,
      coach_name: coachName,
      student_id: appointmentData.student_id,
      student_name: appointmentData.student_name,
      student_number: appointmentData.student_number,
      grade_level: appointmentData.grade_level,
      appointment_date: appointmentData.date,
      date: appointmentData.date,
      day_of_week: appointmentData.day_of_week || 'Hafta İçi',
      start_time: appointmentData.start_time,
      end_time: appointmentData.end_time,
      subject: appointmentData.subject,
      student_notes: appointmentData.topic_or_notes,
      topic_or_notes: appointmentData.topic_or_notes,
      status: 'scheduled',
      created_at: new Date().toISOString(),
    };

    this.etutAppointments.unshift(newAppointment);
    saveStoredData(STORAGE_KEYS.ETUT_APPOINTMENTS, this.etutAppointments);

    // Supabase query execution
    supabaseService.etutAppointments.book({
      slot_id: appointmentData.slot_id,
      teacher_id: teacherId,
      student_id: appointmentData.student_id,
      appointment_date: appointmentData.date,
      start_time: appointmentData.start_time,
      end_time: appointmentData.end_time,
      student_notes: appointmentData.topic_or_notes
    }).catch(err => console.warn('Supabase async book etut:', err));

    // Send confirmation SMS
    const student = this.students.find(s => s.id === appointmentData.student_id);
    if (student) {
      const smsMsg = `Sayın Velimiz, ${student.full_name} isimli öğrencimizin ${appointmentData.date} saat ${appointmentData.start_time}-${appointmentData.end_time} arasında ${coachName} ile ${appointmentData.subject} randevusu oluşturulmuştur. Pusula Kitabevi`;
      this.logSms(student.parent_phone, student.parent_name, smsMsg, 'general');
    }

    this.notify();
    return {
      success: true,
      message: 'Etüt randevunuz başarıyla oluşturuldu!',
      appointment: newAppointment
    };
  }

  cancelEtutAppointment(appointmentId: string | number, reason?: string) {
    const apt = this.etutAppointments.find(a => a.id === appointmentId);
    if (!apt) return;

    this.etutAppointments = this.etutAppointments.map(a => {
      if (a.id === appointmentId) {
        return {
          ...a,
          status: 'cancelled',
          completed_notes: reason ? `İptal Nedeni: ${reason}` : 'İptal edildi.'
        };
      }
      return a;
    });

    saveStoredData(STORAGE_KEYS.ETUT_APPOINTMENTS, this.etutAppointments);
    supabaseService.etutAppointments.cancel(appointmentId, reason).catch(err => console.warn('Supabase async cancel etut:', err));

    const student = this.students.find(s => s.id === apt.student_id);
    if (student) {
      const smsMsg = `Sayın Velimiz, ${student.full_name} öğrencimizin ${apt.date || apt.appointment_date} saat ${apt.start_time} tarihli ${apt.coach_name} etüt randevusu iptal edilmiştir. Pusula Kitabevi`;
      this.logSms(student.parent_phone, student.parent_name, smsMsg, 'general');
    }

    this.notify();
  }

  completeEtutAppointment(appointmentId: string | number, notes?: string) {
    this.etutAppointments = this.etutAppointments.map(a => {
      if (a.id === appointmentId) {
        return {
          ...a,
          status: 'completed',
          teacher_feedback: notes || 'Etüt tamamlandı.',
          completed_notes: notes || 'Etüt tamamlandı.'
        };
      }
      return a;
    });
    saveStoredData(STORAGE_KEYS.ETUT_APPOINTMENTS, this.etutAppointments);
    supabaseService.etutAppointments.complete(appointmentId, notes).catch(err => console.warn('Supabase async complete etut:', err));
    this.notify();
  }

  // --- Profile Password Change ---
  changePassword(profileId: string, newPass: string) {
    this.profiles = this.profiles.map(p => {
      if (p.id === profileId) {
        return { ...p, password_text: newPass, must_change_password: false };
      }
      return p;
    });
    saveStoredData(STORAGE_KEYS.PROFILES, this.profiles);
    supabaseService.profiles.updatePassword(profileId, newPass, false).catch(err => console.warn('Supabase async pass change:', err));
    this.notify();
  }

  // --- Canteen & Snacks Transactions ---
  addCanteenTransaction(data: {
    type: 'income' | 'expense';
    amount: number;
    category: string;
    title: string;
    paymentMethod: PaymentMethod;
    date?: string;
  }): CanteenTransaction {
    const newTx: CanteenTransaction = {
      id: 'cant-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
      type: data.type,
      amount: Number(data.amount),
      category: data.category,
      title: data.title,
      payment_method: data.paymentMethod,
      date: data.date || new Date().toISOString().split('T')[0],
      created_at: new Date().toISOString()
    };
    this.canteenTransactions.unshift(newTx);
    saveStoredData(STORAGE_KEYS.CANTEEN_TRANSACTIONS, this.canteenTransactions);
    this.notify();
    return newTx;
  }

  deleteCanteenTransaction(id: string) {
    this.canteenTransactions = this.canteenTransactions.filter(t => t.id !== id);
    saveStoredData(STORAGE_KEYS.CANTEEN_TRANSACTIONS, this.canteenTransactions);
    this.notify();
  }

  // --- Short Term Study (Günübirlik / Haftalık) Registrations ---
  addShortTermRegistration(data: {
    guestName: string;
    phone: string;
    packageType: 'daily' | '3_days' | 'weekly' | '15_days' | 'monthly_guest';
    packageLabel: string;
    startDate: string;
    endDate: string;
    durationDays: number;
    feePaid: number;
    paymentMethod: PaymentMethod;
    notes?: string;
  }): ShortTermEtutRegistration {
    const newReg: ShortTermEtutRegistration = {
      id: 'st-etut-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
      guest_name: data.guestName,
      phone: data.phone,
      package_type: data.packageType,
      package_label: data.packageLabel,
      start_date: data.startDate,
      end_date: data.endDate,
      duration_days: data.durationDays,
      fee_paid: Number(data.feePaid),
      payment_method: data.paymentMethod,
      notes: data.notes,
      status: 'active',
      created_at: new Date().toISOString()
    };
    this.shortTermRegistrations.unshift(newReg);
    saveStoredData(STORAGE_KEYS.SHORT_TERM_REGISTRATIONS, this.shortTermRegistrations);
    this.notify();
    return newReg;
  }

  updateShortTermRegistration(id: string, updates: Partial<ShortTermEtutRegistration>) {
    this.shortTermRegistrations = this.shortTermRegistrations.map(r => r.id === id ? { ...r, ...updates } : r);
    saveStoredData(STORAGE_KEYS.SHORT_TERM_REGISTRATIONS, this.shortTermRegistrations);
    this.notify();
  }

  deleteShortTermRegistration(id: string) {
    this.shortTermRegistrations = this.shortTermRegistrations.filter(r => r.id !== id);
    saveStoredData(STORAGE_KEYS.SHORT_TERM_REGISTRATIONS, this.shortTermRegistrations);
    this.notify();
  }
}

export const db = new AcademicDatabase();
