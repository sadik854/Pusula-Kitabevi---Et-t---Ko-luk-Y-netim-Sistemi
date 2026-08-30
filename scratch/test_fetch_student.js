import { createClient } from '@supabase/supabase-js';

const url = 'https://xwpwklkogmhreagcnvji.supabase.co';
const key = 'sb_secret_wL9yHpH1z6HB5P3jTXR0gw_dze6NvwG';

const client = createClient(url, key);

async function testFetchStudent() {
  const studentId = '33333333-3333-3333-3333-333333333333';

  await client.from('profiles').upsert({
    id: studentId,
    full_name: 'Ahmet Yılmaz',
    role: 'student',
    phone: '0544 999 8877',
    must_change_password: true
  });

  await client.from('students').upsert({
    id: studentId,
    grade: 'yks',
    field: 'sayisal',
    parent_name: 'Veli Bey',
    parent_phone: '0555 111 2233',
    coach_id: null
  });

  console.log('Testing explicit relation: profiles!students_id_fkey');
  const { data, error } = await client.from('students').select(`
    id, grade, field, parent_name, parent_phone, parent_relation, coach_id, created_at, phone, email, student_number,
    profiles:profiles!students_id_fkey (full_name, phone, must_change_password, email)
  `);

  if (error) {
    console.error('Error with profiles!students_id_fkey:', error);
  } else {
    console.log('SUCCESS! Fetched data:', JSON.stringify(data, null, 2));
  }

  await client.from('students').delete().eq('id', studentId);
  await client.from('profiles').delete().eq('id', studentId);
}

testFetchStudent();
