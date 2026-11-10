import pg from 'pg';
import { readFile } from 'node:fs/promises';
import { resolve6 } from 'node:dns/promises';
export async function database({ ipv6 = false } = {}) {
  process.loadEnvFile('.env.local');
  const servername = process.env.SUPABASE_DB_HOST;
  const host = ipv6 ? (await resolve6(servername))[0] : servername;
  let ca;
  try {
    ca = await readFile(process.env.SUPABASE_DB_CA ?? 'supabase/certs/prod-ca-2021.crt', 'utf8');
  } catch {}
  return new pg.Client({
    host,
    port: Number(process.env.SUPABASE_DB_PORT ?? 5432),
    user: process.env.SUPABASE_DB_USER ?? 'postgres',
    password: process.env.SUPABASE_DB_PASSWORD,
    database: 'postgres',
    ssl: { rejectUnauthorized: true, servername, ...(ca ? { ca } : {}) },
    connectionTimeoutMillis: 12000,
  });
}
