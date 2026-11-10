// Reuse the complete-corpus downloader and its validation.
process.argv[2] = 'download';
await import('./seed-quran.mjs');
