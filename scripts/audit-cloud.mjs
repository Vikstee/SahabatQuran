import { database } from './lib/database.mjs';
import { randomUUID } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const client = await database({ ipv6: process.argv.includes('--ipv6') });
const first = randomUUID(),
  second = randomUUID(),
  results = {
    checkedAt: new Date().toISOString(),
    method: 'Two synthetic identities in a transaction; all test rows rolled back',
  };
try {
  await client.connect();
  await client.query('begin');
  await client.query(
    'insert into auth.users(id,email,raw_user_meta_data) values($1,$2,$3),($4,$5,$6)',
    [
      first,
      `audit-${first}@example.invalid`,
      { name: 'Audit One' },
      second,
      `audit-${second}@example.invalid`,
      { name: 'Audit Two' },
    ],
  );
  await client.query('set local role authenticated');
  await client.query("select set_config('request.jwt.claim.sub',$1,true)", [first]);
  const group = await client.query('select public.create_study_group($1) as id', [
    'Audit transaction only',
  ]);
  const gid = group.rows[0].id;
  const invite = await client.query('select invite_code from public.study_groups where id=$1', [
    gid,
  ]);
  await client.query(
    'insert into public.group_messages(group_id,sender_id,text) values($1,$2,$3)',
    [gid, first, 'Test message within rollback transaction'],
  );
  await client.query('insert into public.user_data(user_id,data) values($1,$2)', [
    first,
    { version: 1, audit: true },
  ]);
  await client.query("select set_config('request.jwt.claim.sub',$1,true)", [second]);
  const denied = await client.query(
    'select (select count(*)::int from public.user_data) as personal,(select count(*)::int from public.study_groups) as groups,(select count(*)::int from public.group_messages) as messages',
  );
  assert.deepEqual(denied.rows[0], { personal: 0, groups: 0, messages: 0 });
  results.nonMemberIsolation = 'passed';
  await client.query('savepoint denied_write');
  let rejected = false;
  try {
    await client.query(
      'insert into public.user_data(user_id,data) values($1,$2) on conflict(user_id) do update set data=excluded.data',
      [first, { forged: true }],
    );
  } catch (e) {
    rejected = e.code === '42501';
    await client.query('rollback to savepoint denied_write');
  }
  assert.ok(rejected);
  results.crossUserWrite = 'denied';
  await client.query('select public.join_study_group($1)', [invite.rows[0].invite_code]);
  const joined = await client.query(
    'select (select count(*)::int from public.study_groups) as groups,(select count(*)::int from public.group_messages) as messages,(select count(*)::int from public.group_members) as members',
  );
  assert.deepEqual(joined.rows[0], { groups: 1, messages: 1, members: 2 });
  results.invitationAndMemberRead = 'passed';
  await client.query(
    'insert into public.group_messages(group_id,sender_id,text) values($1,$2,$3)',
    [gid, second, 'Second authenticated member test'],
  );
  results.memberSend = 'passed';
  await client.query('rollback');
  await writeFile('artifacts/cloud-isolation-audit.json', JSON.stringify(results, null, 2));
  console.log(JSON.stringify(results, null, 2));
} catch (e) {
  await client.query('rollback').catch(() => {});
  console.error('Cloud isolation audit failed:', e.code ?? e.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
