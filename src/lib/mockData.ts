import { 
  Profile, Student, CurriculumTopic, Book, StudentBook, 
  Assignment, AttendanceRecord, Exam, ExamResult, 
  FinancialContract, Installment, ParentCall, SmsLog,
  EtutSlot, EtutAppointment
} from '../types';
import { getTopicsForBook } from './bookTopicsCatalog';

export const INITIAL_PROFILES: Profile[] = [
  {
    id: 'prof-admin-01',
    role: 'admin',
    full_name: 'Sadık Şimeklioğlu (Sadık Hoca)',
    email: 'simeklioglusadik841@gmail.com',
    phone: '0544 987 6543',
    must_change_password: false,
    avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
    created_at: '2024-01-10T08:00:00Z',
  },
  {
    id: 'prof-admin-02',
    role: 'admin',
    full_name: 'Fırat Hoca',
    email: 'firat@pusulakitabevi.com',
    phone: '0532 555 1001',
    must_change_password: false,
    avatar_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
    created_at: '2024-01-12T09:00:00Z',
  },
  {
    id: 'prof-admin-03',
    role: 'admin',
    full_name: 'Esma Hoca',
    email: 'esma@pusulakitabevi.com',
    phone: '0533 444 2002',
    must_change_password: false,
    avatar_url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80',
    created_at: '2024-01-15T09:30:00Z',
  }
];

export const INITIAL_STUDENTS: Student[] = [];

export const INITIAL_CURRICULUM_TOPICS: CurriculumTopic[] = [
  // YKS / 11 Matematik
  { id: 'top-mat-01', grade_level: 'yks', subject: 'Matematik', topic_name: 'Fonksiyonlar ve Uygulamaları', order_num: 1 },
  { id: 'top-mat-02', grade_level: 'yks', subject: 'Matematik', topic_name: 'Polinomlar & İkinci Dereceden Denklemler', order_num: 2 },
  { id: 'top-mat-03', grade_level: 'yks', subject: 'Matematik', topic_name: 'Trigonometri I - II', order_num: 3 },
  { id: 'top-mat-04', grade_level: 'yks', subject: 'Matematik', topic_name: 'Limit ve Süreklilik', order_num: 4 },
  { id: 'top-mat-05', grade_level: 'yks', subject: 'Matematik', topic_name: 'Türev ve Geometrik Yorumu', order_num: 5 },
  { id: 'top-mat-06', grade_level: 'yks', subject: 'Matematik', topic_name: 'İntegral ve Alan Hesabı', order_num: 6 },
  
  // YKS Fizik
  { id: 'top-fiz-01', grade_level: 'yks', subject: 'Fizik', topic_name: 'Vektörler ve Bağıl Hareket', order_num: 1 },
  { id: 'top-fiz-02', grade_level: 'yks', subject: 'Fizik', topic_name: 'Newton Hareket Yasaları', order_num: 2 },
  { id: 'top-fiz-03', grade_level: 'yks', subject: 'Fizik', topic_name: 'Elektrostatik ve Elektriksel Potansiyel', order_num: 3 },
  { id: 'top-fiz-04', grade_level: 'yks', subject: 'Fizik', topic_name: 'Manyetizma ve Elektromanyetik İndüksiyon', order_num: 4 },
  
  // YKS Biyoloji
  { id: 'top-bio-01', grade_level: 'yks', subject: 'Biyoloji', topic_name: 'Hücresel Solunum & Fotosentez', order_num: 1 },
  { id: 'top-bio-02', grade_level: 'yks', subject: 'Biyoloji', topic_name: 'Kalıtım ve Genetik Mühendisliği', order_num: 2 },
  { id: 'top-bio-03', grade_level: 'yks', subject: 'Biyoloji', topic_name: 'İnsan Fizyolojisi (Sinir & Dolaşım)', order_num: 3 },
  
  // YKS Kimya
  { id: 'top-kim-01', grade_level: 'yks', subject: 'Kimya', topic_name: 'Modern Atom Teorisi & Periyodik Sistem', order_num: 1 },
  { id: 'top-kim-02', grade_level: 'yks', subject: 'Kimya', topic_name: 'Kimyasal Tepkimelerde Enerji ve Hız', order_num: 2 },
  { id: 'top-kim-03', grade_level: 'yks', subject: 'Kimya', topic_name: 'Sulu Çözelti Dengeleri (Asit-Baz pH)', order_num: 3 },

  // Türkçe / Edebiyat
  { id: 'top-tur-01', grade_level: 'yks', subject: 'Türkçe', topic_name: 'Paragrafta Anlam ve Yapı Taktikleri', order_num: 1 },
  { id: 'top-tur-02', grade_level: 'yks', subject: 'Türkçe', topic_name: 'Cümlenin Ögeleri & Yazım Kuralları', order_num: 2 },

  // LGS
  { id: 'top-lgs-01', grade_level: 'lgs', subject: 'Matematik', topic_name: 'Çarpanlar ve Katlar / EBOB-EKOK', order_num: 1 },
  { id: 'top-lgs-02', grade_level: 'lgs', subject: 'Matematik', topic_name: 'Üslü İfadeler ve Kareköklü İfadeler', order_num: 2 },
  { id: 'top-lgs-03', grade_level: 'lgs', subject: 'Fen Bilimleri', topic_name: 'Mevsimler ve İklim / DNA ve Genetik Kod', order_num: 1 }
];

export const INITIAL_BOOKS: Book[] = [
  { 
    id: 'book-01', 
    title: '3D TYT Matematik Soru Bankası', 
    publisher: '3D Yayınları', 
    subject: 'Matematik', 
    grade_level: 'yks', 
    total_pages: 384,
    topics: getTopicsForBook('3D TYT Matematik Soru Bankası', '3D Yayınları', 'Matematik', 'yks', 384)
  },
  { 
    id: 'book-02', 
    title: 'Apotemi Türev Fasikülü', 
    publisher: 'Apotemi', 
    subject: 'Matematik', 
    grade_level: 'yks', 
    total_pages: 160,
    topics: getTopicsForBook('Apotemi Türev Fasikülü', 'Apotemi', 'Matematik', 'yks', 160)
  },
  { 
    id: 'book-03', 
    title: 'Apotemi İntegral Fasikülü', 
    publisher: 'Apotemi', 
    subject: 'Matematik', 
    grade_level: 'yks', 
    total_pages: 176,
    topics: getTopicsForBook('Apotemi İntegral Fasikülü', 'Apotemi', 'Matematik', 'yks', 176)
  },
  { 
    id: 'book-04', 
    title: 'Bilgi Sarmal AYT Fizik Soru Bankası', 
    publisher: 'Bilgi Sarmal', 
    subject: 'Fizik', 
    grade_level: 'yks', 
    total_pages: 320,
    topics: getTopicsForBook('Bilgi Sarmal AYT Fizik Soru Bankası', 'Bilgi Sarmal', 'Fizik', 'yks', 320)
  },
  { 
    id: 'book-05', 
    title: 'Karakök AYT Kimya Soru Bankası', 
    publisher: 'Karakök', 
    subject: 'Kimya', 
    grade_level: 'yks', 
    total_pages: 288,
    topics: getTopicsForBook('Karakök AYT Kimya Soru Bankası', 'Karakök', 'Kimya', 'yks', 288)
  },
  { 
    id: 'book-06', 
    title: 'Palme AYT Biyoloji Soru Bankası', 
    publisher: 'Palme', 
    subject: 'Biyoloji', 
    grade_level: 'yks', 
    total_pages: 304,
    topics: getTopicsForBook('Palme AYT Biyoloji Soru Bankası', 'Palme', 'Biyoloji', 'yks', 304)
  },
  { 
    id: 'book-07', 
    title: 'Limit Paragraf Soru Bankası', 
    publisher: 'Limit', 
    subject: 'Türkçe', 
    grade_level: 'yks', 
    total_pages: 260,
    topics: getTopicsForBook('Limit Paragraf Soru Bankası', 'Limit', 'Türkçe', 'yks', 260)
  },
  { 
    id: 'book-08', 
    title: 'Nitelik LGS Süper 8 Matematik', 
    publisher: 'Nitelik', 
    subject: 'Matematik', 
    grade_level: 'lgs', 
    total_pages: 240,
    topics: getTopicsForBook('Nitelik LGS Süper 8 Matematik', 'Nitelik', 'Matematik', 'lgs', 240)
  }
];

export const INITIAL_STUDENT_BOOKS: StudentBook[] = [];

export const INITIAL_ASSIGNMENTS: Assignment[] = [];

export const INITIAL_ATTENDANCE: AttendanceRecord[] = [];

export const INITIAL_EXAMS: Exam[] = [];

export const INITIAL_EXAM_RESULTS: ExamResult[] = [];

export const INITIAL_FINANCIAL_CONTRACTS: FinancialContract[] = [];

export const INITIAL_INSTALLMENTS: Installment[] = [];

export const INITIAL_PARENT_CALLS: ParentCall[] = [];

export const INITIAL_SMS_LOGS: SmsLog[] = [];

export const INITIAL_ETUT_SLOTS: EtutSlot[] = [
  {
    id: 'slot-selin-01',
    teacher_id: 'prof-coach-01',
    coach_id: 'prof-coach-01',
    coach_name: 'Selin Aydın',
    day_of_week: 'Salı',
    start_time: '16:30',
    end_time: '17:15',
    subject: 'TYT & AYT Matematik Birebir',
    quota: 1,
    is_active: true,
    room_or_desk: 'Etüt Odası 1A',
    room_location: 'Etüt Odası 1A',
    created_at: '2025-01-10T10:00:00Z',
  },
  {
    id: 'slot-selin-02',
    teacher_id: 'prof-coach-01',
    coach_id: 'prof-coach-01',
    coach_name: 'Selin Aydın',
    day_of_week: 'Çarşamba',
    start_time: '17:30',
    end_time: '18:15',
    subject: 'TYT Geometri & Problem Çözümü',
    quota: 1,
    is_active: true,
    room_or_desk: 'Etüt Odası 1A',
    room_location: 'Etüt Odası 1A',
    created_at: '2025-01-10T10:00:00Z',
  },
  {
    id: 'slot-selin-03',
    teacher_id: 'prof-coach-01',
    coach_id: 'prof-coach-01',
    coach_name: 'Selin Aydın',
    day_of_week: 'Perşembe',
    start_time: '15:00',
    end_time: '15:45',
    subject: 'Birebir Koçluk & Haftalık Planlama',
    quota: 1,
    is_active: true,
    room_or_desk: 'Koçluk Görüşme Odası 1',
    room_location: 'Koçluk Görüşme Odası 1',
    created_at: '2025-01-10T10:00:00Z',
  },
  {
    id: 'slot-baris-01',
    teacher_id: 'prof-coach-02',
    coach_id: 'prof-coach-02',
    coach_name: 'Barış Deniz',
    day_of_week: 'Salı',
    start_time: '14:30',
    end_time: '15:15',
    subject: 'AYT Fizik Mekanik & Elektrik',
    quota: 1,
    is_active: true,
    room_or_desk: 'Etüt Odası 2B',
    room_location: 'Etüt Odası 2B',
    created_at: '2025-01-10T10:00:00Z',
  },
  {
    id: 'slot-baris-02',
    teacher_id: 'prof-coach-02',
    coach_id: 'prof-coach-02',
    coach_name: 'Barış Deniz',
    day_of_week: 'Çarşamba',
    start_time: '15:30',
    end_time: '16:15',
    subject: 'Elektrik & Manyetizma Soru Çözümü',
    quota: 1,
    is_active: true,
    room_or_desk: 'Etüt Odası 2B',
    room_location: 'Etüt Odası 2B',
    created_at: '2025-01-10T10:00:00Z',
  },
  {
    id: 'slot-baris-03',
    teacher_id: 'prof-coach-02',
    coach_id: 'prof-coach-02',
    coach_name: 'Barış Deniz',
    day_of_week: 'Perşembe',
    start_time: '16:30',
    end_time: '17:15',
    subject: 'Birebir Koçluk & Deneme Analizi',
    quota: 1,
    is_active: true,
    room_or_desk: 'Koçluk Görüşme Odası 2',
    room_location: 'Koçluk Görüşme Odası 2',
    created_at: '2025-01-10T10:00:00Z',
  }
];

export const INITIAL_ETUT_APPOINTMENTS: EtutAppointment[] = [];
