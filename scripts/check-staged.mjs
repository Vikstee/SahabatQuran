import { execFileSync } from 'node:child_process';
process.loadEnvFile('.env.local');
const files = execFileSync('git', ['diff', '--cached', '--name-only', '-z'], { encoding: 'utf8' })
  .split('\0')
  .filter(Boolean);
const blocked = [];
for (const file of files) {
  if (
    /(^|\/)(?:\.env(?:\.(?!example$).*)?|node_modules|\.next|playwright-report|test-results|\.npm-cache)(?:\/|$)/.test(
      file,
    )
  ) {
    blocked.push(file);
    continue;
  }
  const value = execFileSync('git', ['show', `:${file}`], { maxBuffer: 30 * 1024 * 1024 });
  const password = process.env.SUPABASE_DB_PASSWORD;
  if (password && value.includes(Buffer.from(password))) blocked.push(file);
}
if (blocked.length) {
  console.error('Staged files blocked:', blocked);
  process.exit(1);
}
console.log(
  `Checked ${files.length} staged files: no database password, local environment, build, cache, or test report included.`,
);
