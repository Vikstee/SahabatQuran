import { readFile, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
process.loadEnvFile('.env.local');
const base = process.env.APP_BASE_URL ?? 'http://127.0.0.1:3000',
  results = { checkedAt: new Date().toISOString() };
async function json(url, options) {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(25000) });
  const data = await response.json();
  if (!response.ok) throw new Error(`${response.status}: ${data.error ?? 'Service unavailable'}`);
  return data;
}
const q = await json(`${base}/api/quran/114`);
assert.equal(q.data.ayat.length, 6);
assert.match(q.source, /Supabase/);
results.quran = { source: q.source, surah: 114, verses: q.data.ayat.length };
const provinces = JSON.parse(await readFile('public/data/provinces.json', 'utf8'));
const province = provinces.find((p) => p.includes('Jakarta'));
const districts = await json(`${base}/api/prayer?province=${encodeURIComponent(province)}`);
const district = districts.data.find((d) => d.includes('Pusat')) ?? districts.data[0];
try {
  const schedule = await json(
    `${base}/api/prayer?province=${encodeURIComponent(province)}&district=${encodeURIComponent(district)}&month=11&year=2026`,
  );
  assert.equal(schedule.data.jadwal.length, 30);
  results.prayer = { province, district, source: schedule.source, days: 30 };
} catch (e) {
  results.prayer = { error: e.message };
}
const search = await json(`${base}/api/search`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ query: 'ayat tentang sabar menghadapi cobaan' }),
});
assert.ok(search.results.length > 0);
results.assistant = {
  mode: search.mode,
  references: search.results.map((r) => `${r.surah}:${r.ayah}`),
};
const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
  headers = { apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY };
for (const table of ['user_data', 'study_groups', 'group_messages']) {
  const response = await fetch(`${url}/rest/v1/${table}?select=*&limit=1`, { headers });
  assert.ok([401, 403].includes(response.status));
  results[`${table}_anonymous_access`] = 'denied';
}
const surah = JSON.parse(await readFile('public/data/surah-1.json', 'utf8'));
const audio = await fetch(surah.audioFull['05'], {
  headers: { Range: 'bytes=0-1023' },
  signal: AbortSignal.timeout(20000),
});
assert.ok(audio.ok);
results.audio = {
  reachable: true,
  status: audio.status,
  contentType: audio.headers.get('content-type'),
};
await audio.body?.cancel();
await writeFile('artifacts/services-audit.json', JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));
