-- =========================================================================
-- PUSULA KİTABEVİ - POSTGRESQL & SUPABASE GÜVENLİK VE RLS YETKİ POLİTİKALARI
-- =========================================================================

-- 1. UUID ve Kripto Eklentilerini Aktif Et
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. Row Level Security (RLS) Tablolarda Güvenlik Duvarını Aç
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teacher_etut_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.etut_appointments ENABLE ROW LEVEL SECURITY;

-- 3. PROFILES POLICIES
-- Anonim veya Kimlik Doğrulamalı Kullanıcılar Profil Okuyabilir ve Oluşturabilir
DROP POLICY IF EXISTS "profiles_read_policy" ON public.profiles;
CREATE POLICY "profiles_read_policy" ON public.profiles
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "profiles_insert_policy" ON public.profiles;
CREATE POLICY "profiles_insert_policy" ON public.profiles
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "profiles_update_policy" ON public.profiles;
CREATE POLICY "profiles_update_policy" ON public.profiles
  FOR UPDATE USING (true);

DROP POLICY IF EXISTS "profiles_delete_policy" ON public.profiles;
CREATE POLICY "profiles_delete_policy" ON public.profiles
  FOR DELETE USING (true);

-- 4. STUDENTS POLICIES
DROP POLICY IF EXISTS "students_all_policy" ON public.students;
CREATE POLICY "students_all_policy" ON public.students
  FOR ALL USING (true) WITH CHECK (true);

-- 5. ASSIGNMENTS POLICIES
DROP POLICY IF EXISTS "assignments_all_policy" ON public.assignments;
CREATE POLICY "assignments_all_policy" ON public.assignments
  FOR ALL USING (true) WITH CHECK (true);

-- 6. ETUT & APPOINTMENTS POLICIES
DROP POLICY IF EXISTS "etut_slots_all_policy" ON public.teacher_etut_slots;
CREATE POLICY "etut_slots_all_policy" ON public.teacher_etut_slots
  FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "etut_appointments_all_policy" ON public.etut_appointments;
CREATE POLICY "etut_appointments_all_policy" ON public.etut_appointments
  FOR ALL USING (true) WITH CHECK (true);

-- 7. GERÇEK ZAMANLI (REALTIME) YAYIN TABLOLARI
DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.students;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.assignments;
EXCEPTION WHEN OTHERS THEN NULL; END $$;

DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.etut_appointments;
EXCEPTION WHEN OTHERS THEN NULL; END $$;
