'use client';
import { useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { useApp } from '@/components/app-provider';
import { ButtonLink, ErrorMessage, Loading } from '@/components/ui';
import { calendarDate, clockTime, prayerScheduleForDate, provinceTimezone } from '@/lib/prayer';
import { useNow } from './use-now';
type Day = {
  tanggal: number;
  tanggal_lengkap?: string;
  hari?: string;
  imsak: string;
  subuh: string;
  terbit: string;
  dhuha: string;
  dzuhur: string;
  ashar: string;
  maghrib: string;
  isya: string;
};
export default function Monthly() {
  const { data } = useApp();
  const now = useNow();
  const initial = calendarDate(now, data.location.timezone);
  const [provinces, setProvinces] = useState<string[]>([]),
    [province, setProvince] = useState(''),
    [districts, setDistricts] = useState<string[]>([]),
    [district, setDistrict] = useState('');
  const [month, setMonth] = useState(initial.month),
    [year, setYear] = useState(initial.year),
    [official, setOfficial] = useState(false),
    [days, setDays] = useState<Day[] | null>(null),
    [error, setError] = useState(''),
    [loading, setLoading] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const timezone = official ? provinceTimezone(province) : data.location.timezone;
  const today = calendarDate(now, timezone);
  useEffect(() => {
    fetch('/data/provinces.json')
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d)) {
          setProvinces(d);
          setProvince(d.includes('DKI Jakarta') ? 'DKI Jakarta' : d[0]);
        }
      })
      .catch(() => setError('Daftar provinsi belum dapat dimuat.'));
  }, []);
  useEffect(() => {
    if (!province) return;
    const c = new AbortController();
    setDistrict('');
    setDistricts([]);
    fetch(`/api/prayer?province=${encodeURIComponent(province)}`, { signal: c.signal })
      .then((r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then((r) => {
        if (!c.signal.aborted) {
          setDistricts(r.data);
          setDistrict(r.data[0] ?? '');
        }
      })
      .catch(() => {
        if (!c.signal.aborted)
          setError('Daftar kabupaten/kota belum dapat dimuat. Coba provinsi lain.');
      });
    return () => c.abort();
  }, [province]);
  useEffect(() => {
    if (!official || !district) {
      setLoading(false);
      return;
    }
    const c = new AbortController();
    setLoading(true);
    setError('');
    setDays(null);
    fetch(
      `/api/prayer?province=${encodeURIComponent(province)}&district=${encodeURIComponent(district)}&month=${month}&year=${year}`,
      { signal: c.signal },
    )
      .then(async (r) => {
        const json = await r.json();
        if (!r.ok) throw new Error(json.error);
        return json;
      })
      .then((r) => {
        if (!c.signal.aborted) {
          setDays(r.data.jadwal);
          setLoading(false);
        }
      })
      .catch((e) => {
        if (!c.signal.aborted) {
          setError((e as Error).message);
          setLoading(false);
        }
      });
    return () => c.abort();
  }, [province, district, month, year, official, attempt]);
  const localDays: Day[] = useMemo(
    () =>
      Number.isInteger(year) && year >= 1900 && year <= 9999
        ? Array.from({ length: new Date(year, month, 0).getDate() }, (_, i) => {
            const times = prayerScheduleForDate(data.location, year, month, i + 1);
            return {
              tanggal: i + 1,
              imsak: clockTime(new Date(+times[0].time - 10 * 60000), data.location.timezone),
              subuh: clockTime(times[0].time, data.location.timezone),
              terbit: clockTime(times[1].time, data.location.timezone),
              dhuha: '—',
              dzuhur: clockTime(times[2].time, data.location.timezone),
              ashar: clockTime(times[3].time, data.location.timezone),
              maghrib: clockTime(times[4].time, data.location.timezone),
              isya: clockTime(times[5].time, data.location.timezone),
            };
          })
        : [],
    [data.location, year, month],
  );
  const shown = official ? (days ?? []) : localDays;
  const columns = [
    ['tanggal', 'Tanggal'],
    ['imsak', 'Imsak'],
    ['subuh', 'Subuh'],
    ['terbit', 'Terbit'],
    ['dhuha', 'Dhuha'],
    ['dzuhur', 'Zuhur'],
    ['ashar', 'Asar'],
    ['maghrib', 'Magrib'],
    ['isya', 'Isya'],
  ];
  function download() {
    const rows = [
      columns.map((c) => c[1]).join(','),
      ...shown.map((row) => columns.map(([key]) => row[key as keyof Day] ?? '').join(',')),
    ];
    const blob = new Blob(['\uFEFF' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `salat-${year}-${month}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <>
      <span className="eyebrow">DARI HARI KE HARI</span>
      <h1>Rencanakan ibadahmu.</h1>
      <div className="filter-row">
        <button
          className={`pill ${!official ? 'selected' : ''}`}
          onClick={() => {
            setOfficial(false);
            setError('');
          }}
          aria-pressed={!official}
        >
          Hitung lokal
        </button>
        <button
          className={`pill ${official ? 'selected' : ''}`}
          onClick={() => {
            setOfficial(true);
            setError('');
          }}
          aria-pressed={official}
        >
          Jadwal wilayah
        </button>
      </div>
      {official ? (
        <div className="month-controls">
          <label className="web-field">
            Provinsi
            <select
              value={province}
              onChange={(e) => {
                setProvince(e.target.value);
                setDays(null);
                setError('');
              }}
            >
              {provinces.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
          <label className="web-field">
            Kabupaten/kota
            <select
              value={district}
              onChange={(e) => {
                setDistrict(e.target.value);
                setDays(null);
              }}
              disabled={!districts.length}
            >
              {!districts.length && <option>Memuat wilayah…</option>}
              {districts.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </label>
        </div>
      ) : (
        <p className="muted">
          Lokasi perhitungan: {data.location.name} · {data.location.timezone}
        </p>
      )}
      <div className="month-controls">
        <label className="web-field">
          Bulan
          <select
            aria-label="Bulan"
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
          >
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i} value={i + 1}>
                {new Intl.DateTimeFormat('id-ID', { month: 'long', timeZone: 'UTC' }).format(
                  new Date(Date.UTC(2026, i, 1)),
                )}
              </option>
            ))}
          </select>
        </label>
        <label className="web-field">
          Tahun
          <input
            aria-label="Tahun"
            type="number"
            min={1900}
            max={9999}
            value={year}
            onChange={(e) => {
              const value = Number(e.target.value);
              if (Number.isInteger(value) && value >= 1900 && value <= 9999) setYear(value);
            }}
          />
        </label>
      </div>
      <p className="source-badge">
        {official
          ? `Sumber: Bimas Islam Kemenag RI melalui EQuran.id · ${district || province} · ${timezone}`
          : 'Sumber: perhitungan astronomis Adhan di perangkat'}
      </p>
      {loading && <Loading />}
      {error && (
        <>
          <ErrorMessage>{error}</ErrorMessage>
          {official && (
            <div className="prayer-actions">
              <button className="button secondary" onClick={() => setAttempt((a) => a + 1)}>
                Coba lagi
              </button>
              <button
                className="button secondary"
                onClick={() => {
                  setOfficial(false);
                  setError('');
                }}
              >
                Gunakan perhitungan lokal
              </button>
            </div>
          )}
        </>
      )}
      {shown.length > 0 && (
        <>
          <div
            className="monthly-table-wrap"
            tabIndex={0}
            role="region"
            aria-label="Jadwal salat bulanan, gulir untuk melihat semua waktu"
          >
            <table className="monthly-table">
              <caption className="sr-only">
                Jadwal {month}/{year} · {official ? district : data.location.name}
              </caption>
              <thead>
                <tr>
                  {columns.map(([key, label]) => (
                    <th scope="col" key={key}>
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {shown.map((row) => (
                  <tr
                    key={row.tanggal}
                    className={
                      row.tanggal === today.day && month === today.month && year === today.year
                        ? 'today'
                        : ''
                    }
                  >
                    {columns.map(([key]) => (
                      <td key={key}>{row[key as keyof Day]}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button className="button secondary" onClick={download} disabled={loading}>
            <Download size={17} />
            Unduh jadwal CSV
          </button>
        </>
      )}
      <p className="quiet-note">
        {official
          ? 'Data diminta sesuai wilayah, bulan, dan tahun yang dipilih. Jika sumber belum menyediakan periode tersebut, gunakan perhitungan lokal. Zona waktu mengikuti wilayah sumber.'
          : 'Jadwal dihitung ulang untuk setiap tanggal, tanpa tabel tahunan tetap. Imsak adalah estimasi 10 menit sebelum Subuh; Dhuha tidak ditaksir pada mode lokal. Cocokkan dengan jadwal resmi setempat.'}
      </p>
      <ButtonLink href="/salat" secondary>
        Kembali ke waktu salat hari ini
      </ButtonLink>
    </>
  );
}
