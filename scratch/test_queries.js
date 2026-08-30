import { createClient } from '@supabase/supabase-js';

const url = 'https://xwpwklkogmhreagcnvji.supabase.co';
const key = 'sb_secret_wL9yHpH1z6HB5P3jTXR0gw_dze6NvwG';

const client = createClient(url, key);

async function testAll() {
  console.log('1. Testing profiles...');
  const { data: pData, error: pErr } = await client.from('profiles').select('*');
  console.log('Profiles error:', pErr ? pErr : 'NONE', 'count:', pData?.length);

  console.log('2. Testing students with profiles!students_id_fkey...');
  const { data: sData, error: sErr } = await client.from('students').select(`
    id, grade, field, parent_name, parent_phone, parent_relation, coach_id, created_at, phone, email, student_number,
    profiles:profiles!students_id_fkey (full_name, phone, must_change_password, email)
  `);
  console.log('Students error:', sErr ? sErr : 'NONE', 'count:', sData?.length);

  console.log('3. Testing etut_appointments simple query...');
  const { data: eData, error: eErr } = await client.from('etut_appointments').select(`
    id, slot_id, teacher_id, student_id, appointment_date, start_time, end_time, student_notes, teacher_feedback, status, created_at
  `);
  console.log('Etut error:', eErr ? eErr : 'NONE', 'count:', eData?.length);
}

testAll();
