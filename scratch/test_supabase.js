import { createClient } from '@supabase/supabase-js';

const url = 'https://xwpwklkogmhreagcnvji.supabase.co';
const key = 'sb_secret_wL9yHpH1z6HB5P3jTXR0gw_dze6NvwG';

const client = createClient(url, key);

async function test() {
  console.log('Testing insert into profiles...');
  const testId = '11111111-1111-1111-1111-111111111111';
  const { data: profData, error: profErr } = await client.from('profiles').upsert({
    id: testId,
    full_name: 'Test Admin',
    email: 'test@example.com',
    role: 'admin',
    phone: '0555 111 2233',
    must_change_password: false,
    password_text: '123456'
  });

  if (profErr) {
    console.error('Insert profile error:', profErr);
  } else {
    console.log('Insert profile success!');
  }

  const { data, error } = await client.from('profiles').select('*');
  console.log('Profiles currently in DB:', data?.length, data);

  // Clean up test
  if (data && data.length > 0) {
    await client.from('profiles').delete().eq('id', testId);
    console.log('Cleaned up test profile.');
  }
}

test();
