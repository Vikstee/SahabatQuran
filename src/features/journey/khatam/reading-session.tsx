'use client';
import Link from 'next/link';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Check, Mic, MicOff, Pause, Play, Route, RotateCcw, X } from 'lucide-react';
import { useApp } from '@/components/app-provider';
import { useAudioControls } from '@/features/quran/audio-provider';
import type { SurahDetail } from '@/lib/types';
import { activeCycle, beginCycle, beginDraft, coverage, quranSurahs, verseId } from './progress';
import { markRead, resetReading, resumeReading } from './reading-checks';
import ReadingTargetForm from './reading-target-form';
import { scrollReaderElement } from '@/features/quran/scroll-reader';
import { completedSurahs, targetChoice, targetProgress, targetRange } from './reading-target';
import {
  listenToReading,
  speechConstructor,
  voiceRunning,
  type VoiceFeedback,
} from './voice-tracker';

type Tracking = {
  read: Set<number>;
  toggle: (ayah: number) => void;
  open: () => void;
  active: boolean;
  status: string;
  voice: boolean;
  target: { label: string; done: number; total: number } | null;
};
const Context = createContext<Tracking | null>(null);
export default function ReadingSession({
  surah,
  blocked,
  children,
  onAdvance,
}: {
  surah: SurahDetail;
  blocked: boolean;
  children: ReactNode;
  onAdvance?: () => void;
}) {
  const { data, setData, toast, ready } = useApp(),
    audio = useAudioControls();
  const cycle = activeCycle(data),
    draft = data.khatam?.draft;
  const read = useMemo(() => coverage(cycle), [cycle]);
  const target = data.khatam?.readingTarget;
  const targetStats = target ? { label: target.label, ...targetProgress(target, read) } : null;
  const [menu, setMenu] = useState(false),
    [method, setMethod] = useState<'manual' | 'voice'>('manual'),
    [supported, setSupported] = useState(false),
    [supportReason, setSupportReason] = useState('Memeriksa dukungan mikrofon…'),
    [voiceState, setVoiceState] = useState<VoiceFeedback | null>(null),
    [status, setStatus] = useState(''),
    [confirmReset, setConfirmReset] = useState(false),
    [choice, setChoice] = useState(() => targetChoice(null, surah.nomor)),
    [targetError, setTargetError] = useState(''),
    [notice, setNotice] = useState<{ id: number; title: string; detail: string } | null>(null);
  const dialog = useRef<HTMLDialogElement>(null),
    trigger = useRef<HTMLButtonElement>(null),
    stopVoice = useRef<(() => void) | null>(null),
    latest = useRef({ data, blocked, audioPlaying: audio.playing });
  const milestones = useRef<{ cycleId: string; surahs: number[] } | null>(null),
    announcedTargets = useRef(new Set<string>());
  const previousChecks = useRef<{
    cycleId: string | undefined;
    surah: number;
    read: Set<number>;
  } | null>(null);
  const advanceHandler = useRef(onAdvance);
  advanceHandler.current = onAdvance;
  const voiceActive = voiceRunning(voiceState);
  useEffect(() => {
    const previous = previousChecks.current;
    previousChecks.current = { cycleId: cycle?.id, surah: surah.nomor, read };
    if (
      !previous ||
      previous.cycleId !== cycle?.id ||
      previous.surah !== surah.nomor ||
      draft?.method !== 'voice' ||
      draft.paused ||
      !voiceActive
    )
      return;
    const completed = surah.ayat
      .filter((ayah) => {
        const id = verseId(surah.nomor, ayah.nomorAyat);
        return read.has(id) && !previous.read.has(id);
      })
      .at(-1);
    if (!completed) return;
    const next = document.getElementById(`verse-${completed.nomorAyat + 1}`);
    if (next) {
      advanceHandler.current?.();
      const frame = requestAnimationFrame(() => scrollReaderElement(next, true));
      return () => cancelAnimationFrame(frame);
    }
  }, [read, cycle?.id, surah, draft?.method, draft?.paused, voiceActive]);
  useEffect(() => {
    latest.current = { data, blocked, audioPlaying: audio.playing };
  }, [data, blocked, audio.playing]);
  useEffect(() => {
    if (!ready || !cycle) {
      milestones.current = null;
      return;
    }
    const complete = completedSurahs(read),
      previous = milestones.current;
    const newlyComplete =
      previous?.cycleId === cycle.id
        ? complete.filter((number) => !previous.surahs.includes(number))
        : [];
    milestones.current = { cycleId: cycle.id, surahs: complete };
    const targetFinished =
      target &&
      target.cycleId === cycle.id &&
      !target.announcedAt &&
      !announcedTargets.current.has(target.id) &&
      targetProgress(target, read).complete;
    if (!newlyComplete.length && !targetFinished) return;
    const messages = newlyComplete.map(
      (number) => `Surah ${quranSurahs[number - 1].name} selesai dibaca.`,
    );
    if (targetFinished) {
      messages.push(`Target bacaan tercapai: ${target.label}.`);
      announcedTargets.current.add(target.id);
      const at = new Date().toISOString();
      setData((current) =>
        current.khatam?.readingTarget?.id === target.id
          ? {
              ...current,
              khatam: {
                ...current.khatam,
                readingTarget: { ...current.khatam.readingTarget, announcedAt: at },
              },
            }
          : current,
      );
    }
    setNotice({
      id: Date.now(),
      title: targetFinished ? 'Target bacaan tercapai' : 'Surah selesai',
      detail: messages.join(' '),
    });
  }, [ready, cycle, read, target, setData]);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 8000);
    return () => window.clearTimeout(timer);
  }, [notice]);
  useEffect(() => {
    setSupported(!!speechConstructor() && window.isSecureContext);
    setSupportReason(
      !window.isSecureContext
        ? 'Voice memerlukan HTTPS atau localhost. Alamat IP lokal dengan HTTP tidak dapat mengakses mikrofon.'
        : 'Pengenal suara tidak tersedia. Coba Chrome Android atau gunakan manual check.',
    );
  }, []);
  useEffect(() => {
    if (!ready) return;
    setData((current) =>
      current.khatam?.draft?.method === 'voice'
        ? {
            ...current,
            khatam: { ...current.khatam, draft: { ...current.khatam.draft, paused: true } },
          }
        : current,
    );
  }, [ready, setData, surah.nomor]);
  const pause = useCallback(() => {
    stopVoice.current?.();
    stopVoice.current = null;
    setVoiceState((previous) =>
      previous && !['error', 'paused'].includes(previous.phase)
        ? {
            ...previous,
            phase: 'paused',
            message: 'Voice tracker dijeda. Tekan Coba lagi saat siap membaca.',
          }
        : previous,
    );
    setData((current) =>
      current.khatam?.draft
        ? {
            ...current,
            khatam: { ...current.khatam, draft: { ...current.khatam.draft, paused: true } },
          }
        : current,
    );
  }, [setData]);
  useEffect(() => {
    const hide = () => {
      if (document.visibilityState !== 'visible') pause();
    };
    document.addEventListener('visibilitychange', hide);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      stopVoice.current?.();
      stopVoice.current = null;
    };
  }, [pause]);
  useEffect(() => {
    if ((blocked || audio.playing || menu) && stopVoice.current) {
      pause();
      setStatus('Voice dijeda. Tekan mulai lagi saat siap membaca.');
    }
  }, [blocked, audio.playing, menu, pause]);
  useEffect(() => {
    if (!draft || draft.paused || cycle?.completedAt) {
      stopVoice.current?.();
      stopVoice.current = null;
      setVoiceState((previous) =>
        voiceRunning(previous)
          ? {
              ...previous!,
              phase: 'paused',
              message: cycle?.completedAt
                ? 'Perjalanan khatam selesai. Mikrofon sudah dihentikan.'
                : 'Voice tracker dijeda. Tekan Coba lagi saat siap membaca.',
            }
          : previous,
      );
    }
  }, [draft?.paused, draft?.id, cycle?.completedAt]);
  useEffect(() => {
    if (menu) dialog.current?.showModal();
    else dialog.current?.close();
  }, [menu]);
  function close() {
    dialog.current?.close();
    setMenu(false);
    setConfirmReset(false);
    trigger.current?.focus({ preventScroll: true });
  }
  function open() {
    setMethod(draft?.method === 'voice' && supported ? 'voice' : 'manual');
    setChoice(
      targetChoice(
        target,
        surah.nomor,
        data.lastRead?.surah === surah.nomor ? data.lastRead.ayah : 1,
      ),
    );
    setTargetError('');
    setConfirmReset(false);
    setMenu(true);
  }
  function start(selectedMethod = method) {
    const method = selectedMethod;
    let range: ReturnType<typeof targetRange> = null;
    if (menu) {
      try {
        range = targetRange(choice);
      } catch (cause) {
        setTargetError(cause instanceof Error ? cause.message : 'Target bacaan tidak valid.');
        return;
      }
    }
    stopVoice.current?.();
    stopVoice.current = null;
    if (method === 'voice' && !supported) {
      setStatus(supportReason);
      return;
    }
    const draftId = crypto.randomUUID(),
      targetId = crypto.randomUUID();
    setData((current) => {
      let next = current;
      if (!activeCycle(next) || activeCycle(next)?.completedAt)
        next = beginCycle(next, null, crypto.randomUUID());
      if (menu && next.khatam) {
        const saved = next.khatam.readingTarget;
        const same =
          saved &&
          range &&
          saved.kind === range.kind &&
          saved.from === range.from &&
          saved.to === range.to;
        next = {
          ...next,
          khatam: {
            ...next.khatam,
            readingTarget: range
              ? same
                ? saved
                : { ...range, id: targetId, cycleId: next.khatam.activeId, announcedAt: null }
              : null,
          },
        };
      }
      if (next.khatam) next = { ...next, khatam: { ...next.khatam, draft: null } };
      next = beginDraft(next, draftId);
      return {
        ...next,
        khatam: { ...next.khatam!, draft: { ...next.khatam!.draft!, method, paused: false } },
      };
    });
    if (audio.playing) audio.toggle();
    close();
    setVoiceState(null);
    setStatus(
      method === 'manual'
        ? 'Tekan Sudah dibaca pada ayat yang selesai dibaca.'
        : 'Meminta akses mikrofon…',
    );
    if (method === 'voice') {
      try {
        stopVoice.current = listenToReading(surah, {
          isBlocked: () => latest.current.blocked || latest.current.audioPlaying,
          onState: (state) => {
            setVoiceState(state);
            setStatus(state.message);
          },
          onEnd: () => {
            stopVoice.current = null;
            pause();
          },
          onMatch: (parts) =>
            setData((current) => {
              const pending = current.khatam?.draft;
              if (
                !pending ||
                pending.id !== draftId ||
                pending.paused ||
                pending.method !== 'voice'
              )
                return current;
              const collected = structuredClone(pending.parts);
              let next = current;
              for (const part of parts) {
                collected[part.verse] = [...new Set([...(collected[part.verse] ?? []), part.part])];
                if (collected[part.verse].length === part.total)
                  next = markRead(next, part.verse, true, draftId, 'voice');
              }
              return next.khatam?.draft
                ? {
                    ...next,
                    khatam: { ...next.khatam, draft: { ...next.khatam.draft, parts: collected } },
                  }
                : next;
            }),
        });
      } catch (cause) {
        pause();
        const message = cause instanceof Error ? cause.message : 'Mikrofon belum dapat dimulai.';
        setStatus(message);
        setVoiceState({ phase: 'error', message, transcript: '' });
      }
    }
  }
  const toggle = useCallback(
    (ayah: number) => {
      const id = verseId(surah.nomor, ayah);
      if (
        !activeCycle(latest.current.data) ||
        (!latest.current.data.khatam?.draft && !coverage(activeCycle(latest.current.data)).has(id))
      ) {
        open();
        return;
      }
      const sessionId = latest.current.data.khatam?.draft?.id ?? crypto.randomUUID();
      try {
        setData((current) =>
          markRead(current, id, !coverage(activeCycle(current)).has(id), sessionId, 'manual'),
        );
      } catch (cause) {
        toast(cause instanceof Error ? cause.message : 'Bacaan belum tersimpan.');
      }
    },
    [surah.nomor, setData, toast],
  );
  const last = resumeReading(data);
  return (
    <Context.Provider
      value={{
        read,
        toggle,
        open,
        active: draft?.method === 'voice' ? voiceRunning(voiceState) : !!draft && !draft.paused,
        status,
        voice: !!voiceState,
        target: targetStats,
      }}
    >
      {children}
      {notice && (
        <aside
          key={notice.id}
          className="reading-achievement"
          role="status"
          aria-live="polite"
          aria-atomic="true"
        >
          <span className="reading-achievement-check" aria-hidden="true">
            <Check size={25} />
          </span>
          <div>
            <strong>{notice.title}</strong>
            <p>{notice.detail}</p>
            <button className="text-link" onClick={() => setNotice(null)}>
              Lanjutkan membaca
            </button>
          </div>
          <button
            className="icon-button"
            aria-label="Tutup notifikasi pencapaian"
            onClick={() => setNotice(null)}
          >
            <X size={18} />
          </button>
        </aside>
      )}
      <div className={`reader-floating${voiceState && !menu ? ' has-voice-panel' : ''}`}>
        {voiceState && !menu && (
          <section
            className="reading-voice-panel"
            data-phase={voiceState.phase}
            aria-label="Status voice tracker"
          >
            <div className="reading-voice-heading">
              <span className="reading-mic-icon" aria-hidden="true">
                {voiceRunning(voiceState) ? <Mic size={18} /> : <MicOff size={18} />}
              </span>
              <strong role="status">{voiceTitles[voiceState.phase]}</strong>
              <span className="reading-voice-signal" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
              </span>
              <button
                className="icon-button"
                aria-label={
                  voiceRunning(voiceState) ? 'Jeda voice tracker' : 'Coba lagi voice tracker'
                }
                onClick={() => (voiceRunning(voiceState) ? pause() : start('voice'))}
              >
                {voiceRunning(voiceState) ? <Pause size={17} /> : <Play size={17} />}
              </button>
              <button
                className="icon-button"
                aria-label="Tutup voice tracker"
                title="Tutup dan matikan mikrofon"
                onClick={() => {
                  pause();
                  setVoiceState(null);
                  setStatus('Mikrofon ditutup. Centang bacaan tetap tersimpan.');
                  requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }));
                }}
              >
                <X size={18} />
              </button>
            </div>
            <p className="reading-voice-message">{voiceState.message}</p>
            {targetStats && (
              <p className="reading-target-status">
                {targetStats.done} / {targetStats.total} ayat · {targetStats.label}
              </p>
            )}
            {voiceState.transcript && (
              <p
                className="reading-voice-transcript"
                lang="ar"
                dir="rtl"
                aria-label="Ucapan yang dikenali"
              >
                {voiceState.transcript}
              </p>
            )}
            <button className="text-link" onClick={open}>
              Pengaturan bacaan
            </button>
          </section>
        )}
        <button
          hidden={!!voiceState && !menu}
          ref={trigger}
          className="tadabbur-fab"
          onClick={open}
          aria-haspopup="dialog"
        >
          <Route size={19} />
          {draft && !draft.paused ? 'Pengaturan bacaan' : 'Mulai bacaan'}
        </button>
      </div>
      <dialog
        ref={dialog}
        className="app-dialog reading-tracking-dialog"
        aria-labelledby="reading-tracking-title"
        onCancel={(event) => {
          event.preventDefault();
          close();
        }}
      >
        <div className="between">
          <h2 id="reading-tracking-title">Mulai bacaan</h2>
          <button className="icon-button" aria-label="Tutup pengaturan bacaan" onClick={close}>
            <X size={20} />
          </button>
        </div>
        <fieldset>
          <legend>Metode tracking</legend>
          <label>
            <input
              type="radio"
              name="reading-method"
              value="manual"
              checked={method === 'manual'}
              onChange={() => setMethod('manual')}
            />
            <span>
              <strong>Manual check</strong>
              <small>Centang ayat yang selesai dibaca.</small>
            </span>
          </label>
          <label>
            <input
              type="radio"
              name="reading-method"
              value="voice"
              checked={method === 'voice'}
              disabled={!supported}
              onChange={() => setMethod('voice')}
            />
            <span>
              <strong>Voice tracker</strong>
              <small>{supported ? 'Dengarkan bacaanmu, centang otomatis.' : supportReason}</small>
            </span>
          </label>
        </fieldset>
        <ReadingTargetForm
          value={choice}
          error={targetError}
          onChange={(value) => {
            setChoice(value);
            setTargetError('');
          }}
        />
        {targetStats && (
          <p className="reading-target-status">
            Target tersimpan: {targetStats.label} · {targetStats.done} / {targetStats.total} ayat
            {targetStats.complete ? ' · Tercapai' : ''}
          </p>
        )}
        {method === 'voice' && (
          <details className="reading-voice-note">
            <summary>Privasi mikrofon</summary>
            <p>
              Suara diproses layanan pengenal browser melalui internet setelah kamu menekan Mulai.
              Bacaan lengkap langsung dicentang tanpa menunggu jeda. Pelafalan huruf pembuka
              mengikuti acuan Latin. Awal dan akhir bagian ayat tetap perlu dikenali; tajwid tidak
              dinilai.
            </p>
          </details>
        )}
        <button className="button" onClick={() => start()} disabled={!ready}>
          {method === 'voice' ? <Mic size={17} /> : <Play size={17} />}Mulai{' '}
          {method === 'voice' ? 'voice tracker' : 'manual check'}
        </button>
        {draft && !draft.paused && (
          <button
            className="text-link"
            onClick={() => {
              pause();
              setStatus('Pencatatan dijeda.');
            }}
          >
            <Pause size={16} /> Jeda bacaan
          </button>
        )}
        {last && (
          <Link
            prefetch={false}
            className="reading-resume-link"
            href={`/quran/${last.surah}?ayat=${last.ayah}&khatam=1`}
            onClick={close}
          >
            <Play size={15} /> Lanjutkan bacaan · {last.name} {last.ayah}
          </Link>
        )}
        <Link prefetch={false} className="text-link" href="/perjalanan/khatam">
          <Route size={16} /> Lihat peta dan progres khatam
        </Link>
        {cycle &&
          (confirmReset ? (
            <div className="reading-reset-confirm">
              <p>
                Reset centang bacaan perjalanan aktif? Wilayah peta akan terkunci kembali. Riwayat
                khatam sebelumnya tetap tersimpan.
              </p>
              <button
                className="text-link"
                onClick={() => {
                  pause();
                  setData(resetReading);
                  setChoice(targetChoice(null, surah.nomor));
                  setTargetError('');
                  setNotice(null);
                  setConfirmReset(false);
                  setStatus('Bacaan perjalanan aktif direset.');
                }}
              >
                Ya, reset bacaan
              </button>
              <button className="text-link" onClick={() => setConfirmReset(false)}>
                Batal
              </button>
            </div>
          ) : (
            <button className="text-link" onClick={() => setConfirmReset(true)}>
              <RotateCcw size={16} /> Reset bacaan
            </button>
          ))}
        {status && (
          <p role="status" className="reading-tracking-status">
            {status}
          </p>
        )}
      </dialog>
    </Context.Provider>
  );
}
export function ReadingCheck({ ayah, surah }: { ayah: number; surah: number }) {
  const tracking = useContext(Context);
  if (!tracking) return null;
  const checked = tracking.read.has(verseId(surah, ayah));
  return (
    <button
      className={`text-link reading-check ${checked ? 'is-checked' : ''}`}
      aria-pressed={checked}
      aria-label={`${checked ? 'Batalkan tanda' : 'Tandai'} sudah dibaca ayat ${ayah}`}
      onClick={() => tracking.toggle(ayah)}
    >
      <span className="reading-check-box" aria-hidden="true">
        {checked && <Check size={13} />}
      </span>
      {checked ? 'Sudah dibaca' : 'Tandai sudah dibaca'}
    </button>
  );
}
export function ReadingStatus() {
  const tracking = useContext(Context);
  if (!tracking) return null;
  return (
    <>
      {tracking.target && (
        <div className="reading-target-progress" aria-label="Progres target bacaan">
          <div>
            <span>{tracking.target.label}</span>
            <strong>
              {tracking.target.done} / {tracking.target.total} ayat
            </strong>
          </div>
          <progress
            value={tracking.target.done}
            max={tracking.target.total}
            aria-label="Ayat target selesai"
          />
          <button className="text-link" onClick={tracking.open}>
            Ubah target
          </button>
        </div>
      )}
      {!tracking.voice && (tracking.active || tracking.status) && (
        <p className="reading-tracking-status" role="status">
          {tracking.voice ? <Mic size={15} /> : <Check size={15} />}{' '}
          {tracking.status || 'Sesi bacaan aktif.'}
          <button className="text-link" onClick={tracking.open}>
            Pengaturan
          </button>
        </p>
      )}
    </>
  );
}
const voiceTitles: Record<VoiceFeedback['phase'], string> = {
  starting: 'Menunggu izin mikrofon',
  listening: 'Mikrofon aktif',
  hearing: 'Suara terdeteksi',
  processing: 'Memproses ucapan',
  matched: 'Bacaan cocok',
  unmatched: 'Bacaan belum cocok',
  reconnecting: 'Menghubungkan mikrofon',
  paused: 'Mikrofon dijeda',
  error: 'Mikrofon belum tersedia',
};
