import { mkdir, writeFile } from 'node:fs/promises';
await mkdir('public/data', { recursive: true });
for (const [name, url] of [
  ['doas', 'https://equran.id/api/doa'],
  ['provinces', 'https://equran.id/api/v2/shalat/provinsi'],
]) {
  const response = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error(`Fetch failed: ${name}`);
  const json = await response.json();
  if (!Array.isArray(json.data) || !json.data.length) throw new Error(`Invalid ${name}`);
  await writeFile(`public/data/${name}.json`, JSON.stringify(json.data));
  console.log(
    `${name}: ${json.data.length} items`,
    name === 'doas' ? Object.keys(json.data[0]) : '',
  );
}
