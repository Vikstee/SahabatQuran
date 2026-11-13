import type { SurahDetail } from '@/lib/types';
import { partCount, verseId } from './progress';
import { textParts, visibleFraction } from './tracking';
import { voiceMatches } from './voice-matching';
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
  const parts: { verse: number; part: number; text: string; total: number }[] = [];
  for (const ayah of surah.ayat) {
    const paragraph = document.querySelector(`#verse-${ayah.nomorAyat}:not([hidden]) > .arabic`);
    if (!paragraph) continue;
    const rect = paragraph.getBoundingClientRect();
    if (rect.bottom < bounds.top || rect.top > bounds.bottom) continue;
    const verse = verseId(surah.nomor, ayah.nomorAyat),
      total = partCount(verse);
    textParts(paragraph, total).forEach((range, part) => {
      if (visibleFraction([...range.getClientRects()], bounds) > 0)
        parts.push({ verse, part, total, text: range.toString() });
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
  recognition.maxAlternatives = 3;
  let stopped = false,
    started = false,
    retries = 0,
    transcript = '';
  let retryTimer: ReturnType<typeof setTimeout> | undefined;
  let startTimer: ReturnType<typeof setTimeout> | undefined;
  const stable = new Map<string, number>();
  const seen = new Set<string>();
  const phrases = new Map<string, string>();
  const scroller = document.querySelector('.phone .scroll');
  const keepVisible = (visible = visibleVoiceParts(surah)) => {
    const ids = new Set(visible.map((part) => `${part.verse}:${part.part}`));
    for (const id of phrases.keys())
      if (!ids.has(id)) {
        phrases.delete(id);
        stable.delete(id);
      }
  };
  const onScroll = () => keepVisible();
  scroller?.addEventListener('scroll', onScroll, { passive: true });
  const report = (phase: VoiceFeedback['phase'], message: string) => {
    if (!stopped) callbacks.onState({ phase, message, transcript });
  };
  const cleanup = () => {
    stopped = true;
    clearTimeout(startTimer);
    clearTimeout(retryTimer);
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
    stable.clear();
    seen.clear();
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
    stable.clear();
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
    const visible = visibleVoiceParts(surah);
    keepVisible(visible);
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i];
      transcript = result[0]?.transcript.trim().slice(-600) ?? '';
      if (!transcript) continue;
      retries = 0;
      report('hearing', 'Ucapan dikenali. Mencocokkan dengan ayat di layar…');
      const key = `${i}:${result[0]?.transcript}`;
      if (result.isFinal && seen.has(key)) continue;
      if (result.isFinal) seen.add(key);
      const matching = visible.filter((part) => {
        const id = `${part.verse}:${part.part}`;
        const heard = phrases.get(id) ?? '';
        const matched = Array.from({ length: result.length }, (_, j) => result[j].transcript).some(
          (text) => voiceMatches(`${heard} ${text}`, part.text),
        );
        // Keep split utterances only for parts that remain visible.
        if (result.isFinal)
          phrases.set(id, `${heard} ${transcript}`.trim().split(/\s+/).slice(-40).join(' '));
        const count = matched ? (stable.get(id) ?? 0) + 1 : 0;
        stable.set(id, count);
        return matched && (result.isFinal || count >= 2);
      });
      if (matching.length) {
        callbacks.onMatch(matching);
        report('matched', 'Ucapan cocok dengan ayat di layar. Tanda bacaan diperbarui.');
      } else if (result.isFinal)
        report(
          'unmatched',
          visible.length
            ? 'Belum cocok dengan ayat yang terlihat. Ulangi dengan santai atau tandai manual.'
            : 'Tampilkan teks Arab ayat di layar agar bacaan dapat dicocokkan.',
        );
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
