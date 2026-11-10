import { EQuran } from 'equran';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { database } from './lib/database.mjs';
const client = await database({ ipv6: process.argv.includes('--ipv6') });
const mode = process.argv[2] ?? 'seed';
if (mode === 'check') {
  try {
    await client.connect();
    const r = await client.query('select current_database() as database');
    console.log('Database connection verified:', r.rows[0].database);
  } catch (e) {
    console.error('Database connection failed:', e.code ?? e.name);
    process.exitCode = 1;
  } finally {
    await client.end();
  }
} else if (mode === 'audit') {
  try {
    await client.connect();
    const counts = await client.query(
      'select (select count(*)::int from public.quran_surahs) as surahs,(select count(*)::int from public.quran_verses) as verses,(select count(*)::int from public.quran_surahs s where s.verse_count<>(select count(*) from public.quran_verses v where v.surah_number=s.number)) as incomplete_surahs',
    );
    const access = await client.query(
      "select c.relname as table_name,c.relrowsecurity as rls,has_table_privilege('anon',c.oid,'SELECT') as anon_select,has_table_privilege('anon',c.oid,'INSERT') as anon_insert,has_table_privilege('authenticated',c.oid,'INSERT') as user_insert from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relname in ('quran_surahs','quran_verses','user_data','study_groups','group_members','group_messages') order by c.relname",
    );
    if (
      counts.rows[0].surahs !== 114 ||
      counts.rows[0].verses !== 6236 ||
      counts.rows[0].incomplete_surahs !== 0 ||
      access.rows.some((r) => !r.rls || r.anon_insert)
    )
      throw new Error('Database audit failed');
    await writeFile(
      'supabase/database-audit.json',
      JSON.stringify(
        { checkedAt: new Date().toISOString(), counts: counts.rows[0], access: access.rows },
        null,
        2,
      ),
    );
    console.log(JSON.stringify({ counts: counts.rows[0], access: access.rows }, null, 2));
  } catch (e) {
    console.error('Database audit failed:', e.code ?? e.name);
    process.exitCode = 1;
  } finally {
    await client.end();
  }
} else if (mode === 'migrate-app') {
  try {
    await client.connect();
    await client.query('begin');
    await client.query(await readFile('supabase/migrations/002_app.sql', 'utf8'));
    await client.query('commit');
    console.log('Personal-data and group schema applied with RLS.');
  } catch (e) {
    await client.query('rollback').catch(() => {});
    console.error('App migration failed:', e.code ?? e.name);
    process.exitCode = 1;
  } finally {
    await client.end();
  }
} else {
  const quran = new EQuran({ timeout: 25000 });
  await mkdir('public/data', { recursive: true });
  const list = await quran.getAllSurat();
  if (list.length !== 114) throw new Error('Expected 114 surahs');
  await writeFile('public/data/surahs.json', JSON.stringify(list));
  const corpus = [];
  for (const surah of list) {
    let detail;
    try {
      detail = JSON.parse(await readFile(`public/data/surah-${surah.nomor}.json`, 'utf8'));
    } catch {}
    if (!detail || detail.nomor !== surah.nomor || detail.ayat?.length !== surah.jumlahAyat) {
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          detail = await quran.getSurat(surah.nomor);
          break;
        } catch (error) {
          if (attempt === 2) throw error;
          await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
        }
      }
      await writeFile(`public/data/surah-${surah.nomor}.json`, JSON.stringify(detail));
      await new Promise((r) => setTimeout(r, 120));
    }
    if (
      detail.ayat.length !== surah.jumlahAyat ||
      detail.ayat.some(
        (v, i) => v.nomorAyat !== i + 1 || !v.teksArab?.trim() || !v.teksIndonesia?.trim(),
      )
    )
      throw new Error(`Incomplete Quran data at surah ${surah.nomor}`);
    corpus.push(detail);
    if (corpus.length % 10 === 0) console.log(`Validated ${corpus.length}/114 surahs`);
  }
  const count = corpus.reduce((n, s) => n + s.ayat.length, 0);
  if (count !== 6236) throw new Error(`Expected 6236 verses; found ${count}`);
  const digest = createHash('sha256').update(JSON.stringify(corpus)).digest('hex');
  const report = {
    provider: 'EQuran.id official SDK',
    source: 'Kemenag RI melalui EQuran.id',
    url: 'https://equran.id/apidev/v2',
    fetchedAt: new Date().toISOString(),
    surahCount: corpus.length,
    verseCount: count,
    sha256: digest,
  };
  await writeFile('public/data/source.json', JSON.stringify(report, null, 2));
  console.log(`Complete corpus: 114 surahs / ${count} verses. SHA256 ${digest.slice(0, 16)}`);
  if (mode === 'download') process.exit(0);
  try {
    await client.connect();
    await client.query('begin');
    await client.query(await readFile('supabase/migrations/001_quran.sql', 'utf8'));
    for (const s of corpus) {
      await client.query(
        'insert into public.quran_surahs(number,name,arabic_name,meaning,revelation_place,verse_count,description,audio,fetched_at) values($1,$2,$3,$4,$5,$6,$7,$8,now()) on conflict(number) do update set name=excluded.name,arabic_name=excluded.arabic_name,meaning=excluded.meaning,revelation_place=excluded.revelation_place,verse_count=excluded.verse_count,description=excluded.description,audio=excluded.audio,fetched_at=excluded.fetched_at',
        [
          s.nomor,
          s.namaLatin,
          s.nama,
          s.arti,
          s.tempatTurun,
          s.jumlahAyat,
          s.deskripsi,
          JSON.stringify(s.audioFull),
        ],
      );
      await client.query(
        'insert into public.quran_verses(surah_number,number,arabic,transliteration,translation,audio) select $1,v."nomorAyat",v."teksArab",v."teksLatin",v."teksIndonesia",v.audio from jsonb_to_recordset($2::jsonb) as v("nomorAyat" smallint,"teksArab" text,"teksLatin" text,"teksIndonesia" text,audio jsonb) on conflict(surah_number,number) do update set arabic=excluded.arabic,transliteration=excluded.transliteration,translation=excluded.translation,audio=excluded.audio',
        [s.nomor, JSON.stringify(s.ayat)],
      );
    }
    const result = await client.query(
      'select (select count(*)::int from public.quran_surahs) as surahs, (select count(*)::int from public.quran_verses) as verses',
    );
    if (result.rows[0].surahs !== 114 || result.rows[0].verses !== 6236)
      throw new Error('Database count verification failed');
    await client.query('commit');
    await writeFile(
      'supabase/quran-import-report.json',
      JSON.stringify(
        { ...report, importedAt: new Date().toISOString(), databaseCounts: result.rows[0] },
        null,
        2,
      ),
    );
    console.log('Committed and verified:', JSON.stringify(result.rows[0]));
  } catch (e) {
    await client.query('rollback').catch(() => {});
    console.error('Database import failed; transaction rolled back:', e.code ?? e.name);
    process.exitCode = 1;
  } finally {
    await client.end();
  }
}
