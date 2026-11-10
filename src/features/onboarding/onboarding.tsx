'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Check } from 'lucide-react';
import { useApp } from '@/components/app-provider';
import { Art, ButtonLink, Photo } from '@/components/ui';
import type { FeatureProps } from '@/components/feature-router';
export default function Onboarding({ segments }: FeatureProps) {
  const { data, setData, toast } = useApp();
  const [goal, setGoal] = useState(data.goal),
    [minutes, setMinutes] = useState(data.minutes);
  const router = useRouter();
  if (segments[0] === 'tujuan')
    return (
      <>
        <span className="eyebrow">LANGKAH 1 DARI 2</span>
        <h1>
          Apa yang ingin
          <br />
          kamu tumbuhkan?
        </h1>
        <p className="muted">Pilih tujuan yang paling dekat dengan hatimu.</p>
        <fieldset className="quiz-options">
          <legend className="sr-only">Tujuan belajar</legend>
          {[
            'Tadabbur & memahami makna ayat',
            'Membangun kebiasaan tilawah',
            'Menguatkan hafalan',
            'Belajar bersama sahabat',
          ].map((g, i) => (
            <label className={`choice ${goal === g ? 'selected' : ''}`} key={g}>
              <input type="radio" name="goal" checked={goal === g} onChange={() => setGoal(g)} />
              <Art name={['book', 'clock', 'bookmark', 'community'][i]} />
              <span>{g}</span>
              {goal === g && <Check size={19} />}
            </label>
          ))}
        </fieldset>
        <button
          className="button"
          onClick={() => {
            setData((d) => ({ ...d, goal }));
            router.push('/mulai/rutinitas');
          }}
        >
          Lanjutkan <ArrowRight size={18} />
        </button>
      </>
    );
  if (segments[0] === 'rutinitas')
    return (
      <>
        <span className="eyebrow">LANGKAH 2 DARI 2</span>
        <h1>
          Pelan-pelan,
          <br />
          asal berkelanjutan.
        </h1>
        <p className="muted">Berapa menit yang ingin kamu luangkan untuk belajar?</p>
        <Art name="clock" className="onboarding-clock" />
        <div className="routine-options">
          {[5, 15, 30].map((m) => (
            <button
              key={m}
              className={`pill ${m === minutes ? 'selected' : ''}`}
              onClick={() => setMinutes(m)}
              aria-pressed={m === minutes}
            >
              {m} menit
            </button>
          ))}
        </div>
        <p className="quiet-note">
          Target ini membantu menjaga ritme belajar. Aplikasi tidak mengirim pengingat belajar
          otomatis saat ditutup.
        </p>
        <button
          className="button"
          onClick={() => {
            setData((d) => ({ ...d, minutes, onboardingDone: true }));
            toast('Ritme belajarmu tersimpan.');
            router.push('/');
          }}
        >
          Simpan rutinitasku <ArrowRight size={18} />
        </button>
      </>
    );
  return (
    <>
      <div className="onboarding-art">
        <Photo name="reflection-art" eager />
      </div>
      <p className="eyebrow">SELAMAT DATANG DI SAHABAT QUR’AN</p>
      <h1>
        Satu ayat.
        <br />
        Sejuta jalan kebaikan.
      </h1>
      <p className="muted">Temukan ruang untuk membaca, memahami makna, dan bertumbuh bersama.</p>
      <div className="benefit-strip">
        {[
          ['book', 'Belajar ayat'],
          ['journal', 'Refleksi'],
          ['community', 'Bersama'],
        ].map(([art, label]) => (
          <span key={art}>
            <Art name={art} />
            {label}
          </span>
        ))}
      </div>
      <ButtonLink href="/mulai/tujuan">
        Mulai perjalanan <ArrowRight size={18} />
      </ButtonLink>
      <ButtonLink href="/" secondary>
        Jelajahi dahulu
      </ButtonLink>
    </>
  );
}
