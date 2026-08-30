export type UserRole = 'admin' | 'coach' | 'student';
export type GradeLevel = 'lgs' | '9' | '10' | '11' | '12' | 'yks' | 'kpss';
export type AcademicField = 'sayisal' | 'esit_agirlik' | 'sozel' | 'dil' | 'lgs' | 'kpss';
export type StudentStatus = 'active' | 'inactive' | 'graduated';

// Database Schema Enums
export type AttendanceStatus = 'geldi' | 'gelmedi' | 'izinli' | 'present' | 'absent' | 'excused';
export type AssignmentStatus = 'bekliyor' | 'yapildi' | 'eksik' | 'yapilmadi' | 'pending' | 'completed' | 'incomplete' | 'missed';
export type CallResult = 'promise' | 'unreachable' | 'wrong_number' | 'paid' | 'other';
export type DayOfWeek = 'pazartesi' | 'sali' | 'carsamba' | 'persembe' | 'cuma' | 'cumartesi' | 'pazar' | 'Pazartesi' | 'Salı' | 'Çarşamba' | 'Perşembe' | 'Cuma' | 'Cumartesi' | 'Pazar';
export type AppointmentStatus = 'scheduled' | 'completed' | 'cancelled' | 'no_show';

export type InstallmentStatus = 'pending' | 'paid' | 'overdue';
export type PaymentMethod = 'cash' | 'credit_card' | 'bank_transfer';
export type ExamType = 'tyt' | 'ayt' | 'lgs' | 'kpss' | '9' | '10' | '11' | 'yks';
export type OpticExamTemplate = 'yks_full' | 'yks_tyt' | 'yks_ayt_say' | 'yks_ayt_ea' | 'yks_ayt_soz' | 'lgs' | 'kpss';

// 1. PROFILES
export interface Profile {
  id: string; // UUID PK references auth.users
  full_name: string;
  role: UserRole;
  phone: string;
  must_change_password: boolean;
  password_text?: string;
  email?: string;
  avatar_url?: string;
  created_at: string;
}

// 2. STUDENTS
export interface Student {
  id: string; // UUID PK references profiles
  grade: GradeLevel;
  field: AcademicField | string;
  parent_name: string;
  parent_phone: string;
  parent_relation?: string;
  coach_id: string; // UUID references profiles
  created_at: string;

  // Joined / UI Helpers
  profile_id?: string;
  full_name: string;
  phone?: string;
  email?: string;
  student_number: string;
  grade_level: GradeLevel;
  school_name: string;
  target_major_or_school: string;
  assigned_coach_id: string;
  assigned_coach_name?: string;
  status?: StudentStatus;
  avatar_url?: string;
}

// 3. CURRICULUM TOPICS
export interface CurriculumTopic {
  id: string | number; // BIGSERIAL PK
  grade?: GradeLevel;
  subject: string;
  topic_name: string;
  grade_level?: GradeLevel;
  order_num?: number;
}

export interface BookTopic {
  id: string | number;
  topic_name: string;
  unit_name?: string;
  page_start: number;
  page_end: number;
  test_count?: number;
  question_count?: number;
}

// 4. BOOKS
export interface Book {
  id: string | number; // BIGSERIAL PK
  title: string;
  publisher: string;
  subject?: string;
  grade_level?: GradeLevel;
  total_pages?: number;
  topics?: BookTopic[];
}

// 5. STUDENT BOOKS
export interface StudentBook {
  id: string | number; // BIGSERIAL PK
  student_id: string; // UUID references students
  book_id: string | number; // BIGINT references books
  created_at?: string;
  book_title?: string;
  publisher?: string;
  subject?: string;
  current_page?: number;
  total_pages?: number;
  status?: 'in_progress' | 'completed' | 'paused';
  topics?: BookTopic[];
}

// 6. ASSIGNMENTS
export interface Assignment {
  id: string | number; // BIGSERIAL PK
  student_id: string; // UUID references students
  topic_id?: string | number; // BIGINT references curriculum_topics
  book_id?: string | number; // BIGINT references books
  detail?: string;
  video_url?: string;
  due_day?: string;
  due_date: string; // DATE
  status: AssignmentStatus; // 'bekliyor' | 'yapildi' | 'eksik' | 'yapilmadi'
  created_at?: string;

  // Joined / UI Helpers
  coach_id?: string;
  subject?: string;
  topic_name?: string;
  book_title?: string;
  page_start?: number;
  page_end?: number;
  question_count?: number;
  day_of_week?: string;
  student_notes?: string;
  coach_notes?: string;
}

// 7. ATTENDANCE
export interface AttendanceRecord {
  id: string | number; // BIGSERIAL PK
  student_id: string; // UUID references students
  date: string; // DATE
  session_name?: string;
  status: AttendanceStatus; // 'geldi' | 'gelmedi' | 'izinli'
  created_at?: string;

  // Joined / UI Helpers
  student_name?: string;
  grade_level?: GradeLevel;
  note?: string;
  taken_by?: string;
}

// 8. EXAMS
export interface Exam {
  id: string | number; // BIGSERIAL PK
  title: string;
  exam_type: any;
  exam_date?: string; // DATE
  created_at?: string;
  date?: string; // alias
  total_participants?: number;
  average_net?: number;
}

export interface DetailedSubjectScores {
  tr_t?: number;
  tr_f?: number;
  mat_t?: number;
  mat_f?: number;
  fen_t?: number;
  fen_f?: number;
  sos_t?: number;
  sos_f?: number;
  ayt_mat_t?: number;
  ayt_mat_f?: number;
  fiz_t?: number;
  fiz_f?: number;
  kim_t?: number;
  kim_f?: number;
  biy_t?: number;
  biy_f?: number;
  edb_t?: number;
  edb_f?: number;
  tar1_t?: number;
  tar1_f?: number;
  cog1_t?: number;
  cog1_f?: number;
  tar2_t?: number;
  tar2_f?: number;
  cog2_t?: number;
  cog2_f?: number;
  fel_t?: number;
  fel_f?: number;
  din_t?: number;
  din_f?: number;
  ink_t?: number;
  ink_f?: number;
  ing_t?: number;
  ing_f?: number;
  tar_kpss_t?: number;
  tar_kpss_f?: number;
  cog_kpss_t?: number;
  cog_kpss_f?: number;
  vat_t?: number;
  vat_f?: number;
  guncel_t?: number;
  guncel_f?: number;
}

// 9. EXAM RESULTS
export interface ExamResult {
  id: string | number; // BIGSERIAL PK
  exam_id: string | number; // BIGINT references exams
  student_id: string; // UUID references students
  tr_true?: number;
  tr_false?: number;
  tr_net?: number;
  mat_true?: number;
  mat_false?: number;
  mat_net?: number;
  fen_true?: number;
  fen_false?: number;
  fen_net?: number;
  sos_true?: number;
  sos_false?: number;
  sos_net?: number;
  total_net?: number;
  score?: number;
  rank?: number;
  created_at?: string;

  // Joined / UI Helpers
  student_name?: string;
  student_number?: string;
  student_field?: AcademicField | string;
  scores: DetailedSubjectScores;
  net_score: number;
  total_score?: number;
  tyt_net?: number;
  ayt_say_net?: number;
  ayt_ea_net?: number;
  ayt_soz_net?: number;
  lgs_net?: number;
  kpss_gy_net?: number;
  kpss_gk_net?: number;
  kpss_total_net?: number;
  tyt_score?: number;
  ayt_say_score?: number;
  ayt_ea_score?: number;
  ayt_soz_score?: number;
  lgs_score?: number;
  kpss_score?: number;
  rank_in_class?: number;
  rank_general?: number;
  rank_tyt?: number;
  rank_ayt_say?: number;
  rank_ayt_ea?: number;
  rank_ayt_soz?: number;
  rank_lgs?: number;
  rank_kpss?: number;
}

// 10. FINANCIAL CONTRACTS
export interface FinancialContract {
  id: string | number; // BIGSERIAL PK
  student_id: string; // UUID references students
  total_amount: number;
  installment_count: number;
  start_date: string; // DATE
  created_at: string;

  // Joined / UI Helpers
  student_name?: string;
  discount_amount?: number;
  final_amount?: number;
  down_payment?: number;
  contract_date?: string;
  notes?: string;
}

// 11. INSTALLMENTS
export interface Installment {
  id: string | number; // BIGSERIAL PK
  contract_id: string | number; // BIGINT references financial_contracts
  student_id: string; // UUID references students
  installment_number: number;
  amount: number;
  due_date: string; // DATE
  is_paid: boolean;
  paid_at?: string; // TIMESTAMPTZ

  // Joined / UI Helpers
  student_name?: string;
  parent_name?: string;
  parent_phone?: string;
  paid_date?: string;
  status?: InstallmentStatus;
  payment_method?: PaymentMethod;
  notes?: string;
}

// 12. PARENT CALLS
export interface ParentCall {
  id: string | number; // BIGSERIAL PK
  student_id: string; // UUID references students
  call_date: string; // DATE
  call_time?: string; // TIME
  result: CallResult; // 'promise' | 'unreachable' | 'wrong_number' | 'paid' | 'other'
  promised_date?: string; // DATE
  notes: string;
  created_at: string;

  // Joined / UI Helpers
  student_name?: string;
  caller_id?: string;
  caller_name?: string;
  promised_payment_date?: string;
}

// 13. TEACHER ETUT SLOTS
export interface TeacherEtutSlot {
  id: string | number; // BIGSERIAL PK
  teacher_id: string; // UUID references profiles
  day_of_week: DayOfWeek; // 'pazartesi' ... 'pazar'
  start_time: string; // TIME (e.g. '16:30')
  end_time: string; // TIME (e.g. '17:15')
  subject: string;
  room_location?: string;
  is_active: boolean;
  created_at: string;

  // Joined / UI Helpers
  coach_id?: string;
  coach_name?: string;
  room_or_desk?: string;
  quota?: number;
}
export type EtutSlot = TeacherEtutSlot;

// 14. ETUT APPOINTMENTS
export interface EtutAppointment {
  id: string | number; // BIGSERIAL PK
  slot_id: string | number; // BIGINT references teacher_etut_slots
  teacher_id: string; // UUID references profiles
  student_id: string; // UUID references students
  appointment_date: string; // DATE
  start_time: string; // TIME
  end_time: string; // TIME
  student_notes?: string;
  teacher_feedback?: string;
  status: AppointmentStatus; // 'scheduled' | 'completed' | 'cancelled' | 'no_show'
  created_at: string;

  // Joined / UI Helpers
  coach_id?: string;
  coach_name?: string;
  student_name: string;
  student_number?: string;
  grade_level?: GradeLevel;
  date?: string; // alias for appointment_date
  day_of_week?: string;
  subject?: string;
  topic_or_notes?: string;
  completed_notes?: string;
}

// SMS LOGS & TOASTS
export interface SmsLog {
  id: string;
  recipient_phone: string;
  recipient_name: string;
  message: string;
  sent_at: string;
  type: 'attendance' | 'finance' | 'assignment' | 'general';
  status: 'delivered' | 'failed';
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'sms';
  title: string;
  message: string;
  duration?: number;
}

// 15. CANTEEN / SNACKS TRANSACTIONS (Kantin & Abur Cubur Gelir/Gider)
export interface CanteenTransaction {
  id: string;
  type: 'income' | 'expense';
  amount: number;
  category: string;
  title: string;
  payment_method: PaymentMethod;
  date: string;
  created_at: string;
}

// 16. SHORT TERM ETUT REGISTRATIONS (Günübirlik & Haftalık Misafir Etüt)
export interface ShortTermEtutRegistration {
  id: string;
  guest_name: string;
  phone: string;
  package_type: 'daily' | '3_days' | 'weekly' | '15_days' | 'monthly_guest';
  package_label: string;
  start_date: string;
  end_date: string;
  duration_days: number;
  fee_paid: number;
  payment_method: PaymentMethod;
  notes?: string;
  status: 'active' | 'completed' | 'cancelled';
  created_at: string;
}

