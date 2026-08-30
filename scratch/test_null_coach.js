import { createClient } from '@supabase/supabase-js';

const url = 'https://xwpwklkogmhreagcnvji.supabase.co';
const key = 'sb_secret_wL9yHpH1z6HB5P3jTXR0gw_dze6NvwG';

const client = createClient(url, key);

async function testNullCoach() {
  const studentId = '33333333-3333-3333-3333-333333333333';

  console.log('1. Inserting profile for student...');
  const { error: pErr } = await client.from('profiles').insert({
    id: studentId,
    full_name: 'Ahmet Yılmaz',
    role: 'student',
    phone: '0544 999 8877',
    must_change_password: true
  });
  console.log('Profile insert:', pErr ? pErr.message : 'SUCCESS');

  console.log('2. Inserting student with coach_id = null...');
  const { error: sErr } = await client.from('students').insert({
    id: studentId,
    grade: 'yks',
    field: 'sayisal',
    parent_name: 'Veli Bey',
    parent_phone: '0555 111 2233',
    coach_id: null
  });
  console.log('Student insert:', sErr ? sErr.message : 'SUCCESS');

  const { data: stus } = await client.from('students').select('*, profiles(*)');
  console.log('Fetched students from DB:', stus);

  // Clean up
  await client.from('students').delete().eq('id', studentId);
  await client.from('profiles').delete().eq('id', studentId);
  console.log('Cleaned up test data.');
}

testNullCoach();
