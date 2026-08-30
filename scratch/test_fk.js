import { createClient } from '@supabase/supabase-js';

const url = 'https://xwpwklkogmhreagcnvji.supabase.co';
const key = 'sb_secret_wL9yHpH1z6HB5P3jTXR0gw_dze6NvwG';

const client = createClient(url, key);

async function testFK() {
  const studentId = '22222222-2222-2222-2222-222222222222';
  const fakeCoachId = '00000000-0000-0000-0000-000000000001';

  console.log('1. Trying to insert profile for student...');
  const { error: pErr } = await client.from('profiles').insert({
    id: studentId,
    full_name: 'Test Student',
    role: 'student',
    phone: '0544 111 2233',
    must_change_password: true
  });
  console.log('Profile insert result:', pErr ? pErr.message : 'SUCCESS');

  console.log('2. Trying to insert student with fake coach_id...');
  const { error: sErr } = await client.from('students').insert({
    id: studentId,
    grade: 'yks',
    field: 'sayisal',
    parent_name: 'Veli',
    parent_phone: '0555 000 0000',
    coach_id: fakeCoachId // DOES NOT EXIST IN PROFILES
  });
  console.log('Student insert result:', sErr ? sErr.message : 'SUCCESS');

  // Clean up
  await client.from('students').delete().eq('id', studentId);
  await client.from('profiles').delete().eq('id', studentId);
}

testFK();
