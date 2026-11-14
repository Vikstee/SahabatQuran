import type { SurahDetail } from '@/lib/types';
import { partCount, verseId } from './progress';
import { textParts, visibleFraction } from './tracking';
import { matchVoiceReading } from './voice-matching';
type Result = { isFinal: boolean; length: number; [index: number]: { transcript: string } };
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult:
    | ((event: {
        resultIndex: number;
        results: { length: number; [index: number]: Result };
      }) => void)
    | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  onspeechstart: (() => void) | null;
  onspeechend: (() => void) | null;
  onaudiostart: (() => void) | null;
  onaudioend: (() => void) | null;
  onsoundstart: (() => void) | null;
  onsoundend: (() => void) | null;
  onnomatch: (() => void) | null;
  onstart: (() => void) | null;
  start: () => void;
  abort: () => void;
};
export type VoiceFeedback = {
  phase:
    | 'starting'
    | 'listening'
    | 'hearing'
    | 'processing'
    | 'matched'
    | 'unmatched'
    | 'reconnecting'
    | 'paused'
    | 'error';
  message: string;
  transcript: string;
};
export const voiceRunning = (state: VoiceFeedback | null) =>
  !!state && !['paused', 'error'].includes(state.phase);
type SpeechWindow = Window & {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
};
export const speechConstructor = () =>
  typeof window === 'undefined'
    ? undefined
    : ((window as SpeechWindow).SpeechRecognition ??
      (window as SpeechWindow).webkitSpeechRecognition);
export function visibleVoiceParts(surah: SurahDetail) {
  const root = document.querySelector('.phone .scroll');
  if (!root) return [];
  const box = root.getBoundingClientRect(),
    header = document.querySelector('.app-header')?.getBoundingClientRect();
  const bounds = {
    top: Math.max(box.top, header?.bottom ?? box.top) + 12,
    bottom: box.bottom - 110,
    left: box.left,
    right: box.right,
  };
  const player = document.querySelector('.global-player')?.getBoundingClientRect();
  if (player && player.top > bounds.top) bounds.bottom = Math.min(bounds.bottom, player.top - 8);
  const indicator = document.querySelector('.reading-voice-panel')?.getBoundingClientRect();
  if (indicator && indicator.top > bounds.top)
    bounds.bottom = Math.min(bounds.bottom, indicator.top - 8);
  const parts: { verse: number; part: number; text: string; latin: string; total: number }[] = [];
  for (const ayah of surah.ayat) {
    const paragraph = document.querySelector(`#verse-${ayah.nomorAyat}:not([hidden]) > .arabic`);
    if (!paragraph) continue;
    const rect = paragraph.getBoundingClientRect();
    if (rect.bottom < bounds.top || rect.top > bounds.bottom) continue;
    const verse = verseId(surah.nomor, ayah.nomorAyat),
      total = partCount(verse);
    textParts(paragraph, total).forEach((range, part) => {
      if (visibleFraction([...range.getClientRects()], bounds) > 0)
        parts.push({
          verse,
          part,
          total,
          text: range.toString(),
          latin: part === 0 ? ayah.teksLatin : '',
        });
    });
  }
  return parts;
}
export function listenToReading(
  surah: SurahDetail,
  callbacks: {
    onMatch: (parts: { verse: number; part: number; total: number }[]) => void;
    onState: (state: VoiceFeedback) => void;
    onEnd: () => void;
    isBlocked: () => boolean;
  },
) {
  const Constructor = speechConstructor();
  if (!Constructor)
    throw new Error('Voice tracker belum didukung browser ini. Pilih manual check.');
  if (!window.isSecureContext)
    throw new Error(
      'Mikrofon memerlukan HTTPS atau localhost. Alamat IP lokal dengan HTTP tidak mendukung voice.',
    );
  const recognition = new Constructor();
  recognition.lang = 'ar-SA';
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;
  let stopped = false,
    started = false,
    retries = 0,
    transcript = '';
  let retryTimer: ReturnType<typeof setTimeout> | undefined;
  let startTimer: ReturnType<typeof setTimeout> | undefined;
  let scrollFrame = 0;
  let pending = '',
    base = '',
    recentAt = 0,
    firstResult = 0,
    allFinal = true;
  let used: { text: string; latin: string }[] = [];
  const replayed = new Set<string>();
  const scroller = document.querySelector('.phone .scroll');
  const onScroll = () => {
    cancelAnimationFrame(scrollFrame);
    scrollFrame = requestAnimationFrame(() => {
      if (performance.now() - recentAt < 6000 && pending) matchVisible(true);
    });
  };
  scroller?.addEventListener('scroll', onScroll, { passive: true });
  const report = (phase: VoiceFeedback['phase'], message: string) => {
    if (!stopped) callbacks.onState({ phase, message, transcript });
  };
  const matchVisible = (replay = false) => {
    if (
      stopped ||
      document.hidden ||
      callbacks.isBlocked() ||
      document.querySelector('dialog[open]')
    )
      return;
    const visible = visibleVoiceParts(surah);
    const matching = visible.filter((part) => {
      const id = `${part.verse}:${part.part}`;
      if (replay && replayed.has(id)) return false;
      const remaining = matchVoiceReading(pending, part.text, part.latin, !allFinal);
      if (remaining === null) return false;
      pending = remaining;
      if (!allFinal) used.push({ text: part.text, latin: part.latin });
      return true;
    });
    if (matching.length) {
      if (allFinal) base = pending;
      for (const part of matching) {
        const id = `${part.verse}:${part.part}`;
        replayed.add(id);
      }
      callbacks.onMatch(matching);
      report('matched', 'Ucapan cocok dengan ayat di layar. Tanda bacaan diperbarui.');
    } else if (!replay)
      report(
        'unmatched',
        visible.length
          ? 'Bacaan belum lengkap atau belum sesuai. Lanjutkan sampai akhir; ulangi bagian yang terlewat.'
          : 'Tampilkan teks Arab ayat di layar agar bacaan dapat dicocokkan.',
      );
  };
  const cleanup = () => {
    stopped = true;
    clearTimeout(startTimer);
    clearTimeout(retryTimer);
    cancelAnimationFrame(scrollFrame);
    scroller?.removeEventListener('scroll', onScroll);
    recognition.onresult = recognition.onend = recognition.onerror = null;
    recognition.onstart = recognition.onspeechstart = recognition.onspeechend = null;
    recognition.onaudiostart = recognition.onaudioend = null;
    recognition.onsoundstart = recognition.onsoundend = recognition.onnomatch = null;
    recognition.abort();
  };
  const fail = (message: string) => {
    report('error', message);
    cleanup();
    callbacks.onEnd();
  };
  const begin = () => {
    if (stopped) return;
    started = false;
    base = performance.now() - recentAt < 6000 ? pending : '';
    firstResult = 0;
    used = [];
    allFinal = true;
    clearTimeout(startTimer);
    startTimer = setTimeout(
      () =>
        fail(
          'Mikrofon belum merespons. Periksa izin mikrofon di pengaturan situs, lalu coba lagi.',
        ),
      20000,
    );
    try {
      recognition.start();
    } catch (cause) {
      fail(cause instanceof Error ? cause.message : 'Mikrofon belum dapat dimulai. Coba lagi.');
    }
  };
  recognition.onstart = () => {
    started = true;
    clearTimeout(startTimer);
    report('listening', 'Mikrofon aktif. Bacalah ayat Arab yang terlihat di layar.');
  };
  recognition.onaudiostart = () => report('listening', 'Mikrofon menerima audio. Mulai bacaanmu.');
  recognition.onsoundstart = () => report('hearing', 'Suara masuk. Mendengarkan bacaanmu…');
  recognition.onsoundend = recognition.onspeechend = () =>
    report('processing', 'Memproses ucapan. Tunggu hasil pengenalan…');
  recognition.onaudioend = () => report('processing', 'Menunggu hasil dari pengenal suara…');
  recognition.onnomatch = () =>
    report(
      'unmatched',
      'Suara terdengar, tetapi belum dikenali. Ulangi perlahan atau tandai manual.',
    );
  recognition.onspeechstart = () => {
    report('hearing', 'Ucapan terdeteksi. Mendengarkan bacaanmu…');
  };
  recognition.onresult = (event) => {
    if (
      stopped ||
      document.visibilityState !== 'visible' ||
      callbacks.isBlocked() ||
      document.querySelector('dialog[open]')
    )
      return;
    if (event.results.length < firstResult) return;
    const now = performance.now();
    if (allFinal && now - recentAt >= 6000) base = '';
    const results = Array.from(
      { length: event.results.length - firstResult },
      (_, i) => event.results[firstResult + i],
    );
    transcript = results
      .map((result) => result[0]?.transcript ?? '')
      .join(' ')
      .slice(-600);
    if (!results.length && allFinal) return;
    retries = 0;
    recentAt = now;
    let finalCount = 0;
    while (results[finalCount]?.isFinal) finalCount++;
    if (finalCount) {
      base = `${base} ${results
        .slice(0, finalCount)
        .map((result) => result[0]?.transcript ?? '')
        .join(' ')}`
        .trim()
        .slice(-6000);
      firstResult += finalCount;
      while (used.length) {
        const remaining = matchVoiceReading(base, used[0].text, used[0].latin);
        if (remaining === null) break;
        base = remaining;
        used.shift();
      }
    }
    const interim = results
      .slice(finalCount)
      .map((result) => result[0]?.transcript ?? '')
      .join(' ')
      .slice(0, 6000);
    allFinal = finalCount === results.length;
    pending = `${base} ${interim}`.trim();
    // Interim hypotheses are replaced, not appended; strip readings already credited from them.
    for (const part of used) {
      const remaining = matchVoiceReading(pending, part.text, part.latin);
      pending = remaining ?? '';
    }
    report('hearing', 'Ucapan dikenali. Mencocokkan dengan ayat di layar…');
    matchVisible();
    if (allFinal) {
      base = pending;
      used = [];
    }
  };
  recognition.onerror = (event) => {
    if (stopped) return;
    // Silence is recoverable; denied permission or a missing service is not.
    if (event.error === 'no-speech') {
      report('listening', 'Belum terdengar ucapan. Dekatkan mikrofon dan mulai membaca.');
      return;
    }
    const errors: Record<string, string> = {
      'not-allowed':
        'Izin mikrofon ditolak. Buka pengaturan situs di sebelah alamat → Mikrofon → Izinkan, lalu tekan Coba lagi.',
      'service-not-allowed': 'Layanan pengenal suara tidak tersedia. Gunakan manual check.',
      'audio-capture': 'Mikrofon tidak tersedia. Periksa perangkat masukan.',
      network: 'Pengenal suara membutuhkan koneksi. Periksa jaringan atau gunakan manual check.',
      'language-not-supported': 'Pengenal suara Arab belum tersedia pada browser ini.',
    };
    fail(errors[event.error] ?? 'Pengenalan terhenti. Tekan mulai lagi atau gunakan manual check.');
  };
  recognition.onend = () => {
    if (stopped) return;
    clearTimeout(startTimer);
    if (
      !started ||
      document.hidden ||
      callbacks.isBlocked() ||
      document.querySelector('dialog[open]') ||
      ++retries > 3
    ) {
      report('paused', 'Mikrofon berhenti. Tekan Coba lagi untuk melanjutkan.');
      cleanup();
      callbacks.onEnd();
      return;
    }
    // Mobile engines may end after an utterance despite continuous=true.
    report('reconnecting', 'Menyambungkan kembali mikrofon…');
    retryTimer = setTimeout(begin, 350);
  };
  report('starting', 'Izinkan mikrofon pada permintaan browser…');
  begin();
  return cleanup;
}
