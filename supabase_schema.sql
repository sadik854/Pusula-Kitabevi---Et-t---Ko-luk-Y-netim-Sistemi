-- ==========================================================
-- PUSULA KİTABEVİ - ETÜT & KOÇLUK YÖNETİM SİSTEMİ
-- SUPABASE POSTGRESQL VERİTABANI ŞEMASI & GÜNCELLEME KODLARI
-- ==========================================================

-- 1. EXTENSIONS (UUID Desteği)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. ENUM TİPLERİ
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
    CREATE TYPE user_role AS ENUM ('admin', 'coach', 'student');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'attendance_status') THEN
    CREATE TYPE attendance_status AS ENUM ('geldi', 'gelmedi', 'izinli');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'assignment_status') THEN
    CREATE TYPE assignment_status AS ENUM ('bekliyor', 'yapildi', 'eksik', 'yapilmadi');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'appointment_status') THEN
    CREATE TYPE appointment_status AS ENUM ('scheduled', 'completed', 'cancelled', 'no_show');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'call_result') THEN
    CREATE TYPE call_result AS ENUM ('promise', 'unreachable', 'wrong_number', 'paid', 'other');
  END IF;
END $$;

-- 3. PROFILES (Kullanıcı & Yönetici Hesapları)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  full_name TEXT NOT NULL,
  email TEXT UNIQUE,
  phone TEXT,
  role user_role DEFAULT 'admin',
  must_change_password BOOLEAN DEFAULT false,
  password_text TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 4. STUDENTS (Öğrenci Kayıtları)
CREATE TABLE IF NOT EXISTS public.students (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4() REFERENCES public.profiles(id) ON DELETE CASCADE,
  grade TEXT NOT NULL DEFAULT 'yks',
  field TEXT NOT NULL DEFAULT 'sayisal',
  parent_name TEXT NOT NULL,
  parent_phone TEXT NOT NULL,
  parent_relation TEXT,
  coach_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 5. TEACHER ETUT SLOTS (Haftalık Boş Saat Tanımları)
CREATE TABLE IF NOT EXISTS public.teacher_etut_slots (
  id BIGSERIAL PRIMARY KEY,
  teacher_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  day_of_week TEXT NOT NULL, -- 'pazartesi', 'sali', 'carsamba', vb.
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  subject TEXT NOT NULL,
  room_location TEXT DEFAULT 'Etüt Masası',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 6. ETUT APPOINTMENTS (Öğrenci Birebir Randevuları)
CREATE TABLE IF NOT EXISTS public.etut_appointments (
  id BIGSERIAL PRIMARY KEY,
  slot_id BIGINT REFERENCES public.teacher_etut_slots(id) ON DELETE SET NULL,
  teacher_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  student_id UUID REFERENCES public.students(id) ON DELETE CASCADE,
  appointment_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  student_notes TEXT,
  teacher_feedback TEXT,
  status appointment_status DEFAULT 'scheduled',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 7. ASSIGNMENTS (Ödev & Takip Sistemi)
CREATE TABLE IF NOT EXISTS public.assignments (
  id BIGSERIAL PRIMARY KEY,
  student_id UUID REFERENCES public.students(id) ON DELETE CASCADE,
  topic_id BIGINT,
  book_id BIGINT,
  detail TEXT,
  video_url TEXT,
  due_day TEXT DEFAULT 'Pazartesi',
  due_date DATE NOT NULL,
  status assignment_status DEFAULT 'bekliyor',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 8. ATTENDANCE (Günlük Yoklama)
CREATE TABLE IF NOT EXISTS public.attendance (
  id BIGSERIAL PRIMARY KEY,
  student_id UUID REFERENCES public.students(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  session_name TEXT DEFAULT 'Ders / Etüt Seansı',
  status attendance_status DEFAULT 'geldi',
  created_at TIMESTAMPTZ DEFAULT now(),
  CONSTRAINT uq_student_date UNIQUE (student_id, date)
);

-- 9. EXAMS (Deneme Sınavları)
CREATE TABLE IF NOT EXISTS public.exams (
  id BIGSERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  exam_type TEXT NOT NULL,
  exam_date DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 10. EXAM RESULTS (Sınav Net & Puan Sonuçları)
CREATE TABLE IF NOT EXISTS public.exam_results (
  id BIGSERIAL PRIMARY KEY,
  exam_id BIGINT REFERENCES public.exams(id) ON DELETE CASCADE,
  student_id UUID REFERENCES public.students(id) ON DELETE CASCADE,
  tr_true NUMERIC DEFAULT 0,
  tr_false NUMERIC DEFAULT 0,
  tr_net NUMERIC DEFAULT 0,
  mat_true NUMERIC DEFAULT 0,
  mat_false NUMERIC DEFAULT 0,
  mat_net NUMERIC DEFAULT 0,
  fen_true NUMERIC DEFAULT 0,
  fen_false NUMERIC DEFAULT 0,
  fen_net NUMERIC DEFAULT 0,
  sos_true NUMERIC DEFAULT 0,
  sos_false NUMERIC DEFAULT 0,
  sos_net NUMERIC DEFAULT 0,
  total_net NUMERIC DEFAULT 0,
  score NUMERIC DEFAULT 0,
  rank INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT now(),
  CONSTRAINT uq_exam_student UNIQUE (exam_id, student_id)
);

-- 11. FINANCIAL CONTRACTS (Kayıt Sözleşmeleri)
CREATE TABLE IF NOT EXISTS public.financial_contracts (
  id BIGSERIAL PRIMARY KEY,
  student_id UUID REFERENCES public.students(id) ON DELETE CASCADE,
  total_amount NUMERIC NOT NULL,
  discount_amount NUMERIC DEFAULT 0,
  final_amount NUMERIC NOT NULL,
  down_payment NUMERIC DEFAULT 0,
  installment_count INTEGER DEFAULT 6,
  start_date DATE NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 12. INSTALLMENTS (Taksit & Ödeme Takibi)
CREATE TABLE IF NOT EXISTS public.installments (
  id BIGSERIAL PRIMARY KEY,
  contract_id BIGINT REFERENCES public.financial_contracts(id) ON DELETE CASCADE,
  student_id UUID REFERENCES public.students(id) ON DELETE CASCADE,
  installment_number INTEGER NOT NULL,
  amount NUMERIC NOT NULL,
  due_date DATE NOT NULL,
  is_paid BOOLEAN DEFAULT false,
  paid_at TIMESTAMPTZ,
  notes TEXT
);

-- 13. PARENT CALLS (Veli Arama & Ödeme Sözü CRM)
CREATE TABLE IF NOT EXISTS public.parent_calls (
  id BIGSERIAL PRIMARY KEY,
  student_id UUID REFERENCES public.students(id) ON DELETE CASCADE,
  call_date DATE NOT NULL,
  call_time TIME DEFAULT '14:00',
  result call_result DEFAULT 'other',
  promised_date DATE,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ==========================================================
-- ROW LEVEL SECURITY (RLS) & İZİNLER
-- ==========================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teacher_etut_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.etut_appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.financial_contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.installments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parent_calls ENABLE ROW LEVEL SECURITY;

-- Anon/Public Tam Okuma & Yazma İzni (Anon Key ile çalışan panel için)
DO $$ BEGIN
  CREATE POLICY "Public Read/Write Profiles" ON public.profiles FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Public Read/Write Students" ON public.students FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Public Read/Write Slots" ON public.teacher_etut_slots FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Public Read/Write Appointments" ON public.etut_appointments FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Public Read/Write Assignments" ON public.assignments FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Public Read/Write Attendance" ON public.attendance FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Public Read/Write Exams" ON public.exams FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Public Read/Write Exam Results" ON public.exam_results FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Public Read/Write Financial Contracts" ON public.financial_contracts FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Public Read/Write Installments" ON public.installments FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "Public Read/Write Parent Calls" ON public.parent_calls FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ==========================================================
-- REALTIME DESTEĞİ (Canlı Etüt & Randevu Bildirimleri)
-- ==========================================================
DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.teacher_etut_slots;
EXCEPTION WHEN duplicate_object THEN NULL; WHEN undefined_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.etut_appointments;
EXCEPTION WHEN duplicate_object THEN NULL; WHEN undefined_object THEN NULL; END $$;

-- ==========================================================
-- SİSTEMDEKİ ESKİ/DEMO VERİLERİ SIFIRLAMA KOMUTU
-- (Gerek duyulduğunda tüm eski mock verileri tek seferde temizler)
-- ==========================================================
-- DELETE FROM public.etut_appointments;
-- DELETE FROM public.teacher_etut_slots;
-- DELETE FROM public.attendance;
-- DELETE FROM public.assignments;
-- DELETE FROM public.exam_results;
-- DELETE FROM public.parent_calls;
-- DELETE FROM public.installments;
-- DELETE FROM public.financial_contracts;
-- DELETE FROM public.students;
-- DELETE FROM public.profiles;
