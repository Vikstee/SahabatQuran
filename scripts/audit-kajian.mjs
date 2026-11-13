import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { database } from './lib/database.mjs';

const db = await database({ ipv6: process.argv.includes('--ipv6') });
try {
  await db.connect();
  if (process.argv.includes('--migrate')) {
    await db.query('begin');
    await db.query(await readFile('supabase/migrations/003_kajian_comments.sql', 'utf8'));
    await db.query('commit');
  }
  const access = (
    await db.query(
      "select relrowsecurity as rls, has_table_privilege('anon','public.kajian_comments','INSERT') as anonymous_insert from pg_class where oid='public.kajian_comments'::regclass",
    )
  ).rows[0];
  assert.equal(access.rls, true);
  assert.equal(access.anonymous_insert, false);
  await db.query('begin');
  const owner = randomUUID(),
    other = randomUUID();
  await db.query('insert into auth.users(id) values($1),($2)', [owner, other]);
  async function asUser(id, role = 'authenticated') {
    await db.query('reset role');
    await db.query("select set_config('request.jwt.claims',$1,true)", [
      JSON.stringify({ sub: id, role }),
    ]);
    await db.query(`set local role ${role === 'anon' ? 'anon' : 'authenticated'}`);
  }
  async function rejected(query, args, code) {
    await db.query('savepoint expected_rejection');
    try {
      await db.query(query, args);
      assert.fail('Unexpectedly permitted');
    } catch (error) {
      assert.equal(error.code, code);
    } finally {
      await db.query('rollback to savepoint expected_rejection');
    }
  }
  await asUser(owner);
  const comment = (
    await db.query(
      "insert into public.kajian_comments(video_id,user_id,display_name,body) values('SPnDXQg1ZUQ',$1,'QA','Transactional comment audit') returning id",
      [owner],
    )
  ).rows[0];
  await rejected(
    "insert into public.kajian_comments(video_id,user_id,display_name,body) values('SPnDXQg1ZUQ',$1,'QA','Spoofed owner')",
    [other],
    '42501',
  );
  await rejected(
    "insert into public.kajian_comments(video_id,user_id,display_name,body) values('SPnDXQg1ZUQ',$1,'QA','   ')",
    [owner],
    '23514',
  );
  await asUser(other);
  assert.equal(
    (await db.query('delete from public.kajian_comments where id=$1', [comment.id])).rowCount,
    0,
  );
  await asUser(owner, 'anon');
  assert.equal(
    (await db.query('select id from public.kajian_comments where id=$1', [comment.id])).rowCount,
    1,
  );
  await rejected(
    "insert into public.kajian_comments(video_id,user_id,display_name,body) values('SPnDXQg1ZUQ',$1,'QA','Anonymous')",
    [owner],
    '42501',
  );
  await asUser(owner);
  assert.equal(
    (await db.query('delete from public.kajian_comments where id=$1', [comment.id])).rowCount,
    1,
  );
  await db.query('rollback');
  console.log(
    'PASS: public reads, signed-in posting, owner deletion, blank-text rejection and ownership isolation. All fixtures rolled back.',
  );
} catch (error) {
  await db.query('rollback').catch(() => {});
  console.error('Kajian database audit failed:', error.code ?? error.message);
  process.exitCode = 1;
} finally {
  await db.end();
}
