import type { AppData } from './types';
import { defaultPlace } from './prayer';
import { validHomeFeatures } from './features';
import { validKhatam } from '@/features/journey/khatam/progress';
export const freshData = (): AppData => ({
  version: 1,
  name: 'Sahabat',
  goal: 'Tadabbur & memahami makna ayat',
  minutes: 15,
  largeArabic: false,
  showTranslation: true,
  showLatin: false,
  qari: '05',
  location: defaultPlace,
  entries: [],
  bookmarks: [],
  completed: [],
  groups: [],
  messages: [],
  lastRead: null,
  draft: '',
  onboardingDone: false,
});
export function validData(value: unknown): value is AppData {
  if (!value || typeof value !== 'object') return false;
  const d = value as AppData;
  return (
    d.version === 1 &&
    (d.homeFeatures === undefined || validHomeFeatures(d.homeFeatures)) &&
    (d.khatam === undefined || validKhatam(d.khatam)) &&
    (d.showTajwid === undefined || typeof d.showTajwid === 'boolean') &&
    (d.readingHistory === undefined ||
      (Array.isArray(d.readingHistory) &&
        d.readingHistory.length <= 114 &&
        new Set(d.readingHistory.map((row) => row?.surah)).size === d.readingHistory.length &&
        d.readingHistory.every(
          (row) =>
            validVerse(row) &&
            validDate(row.updatedAt) &&
            Array.isArray(row.ayahs) &&
            row.ayahs.length <= 286 &&
            row.ayahs.includes(row.ayah) &&
            new Set(row.ayahs).size === row.ayahs.length &&
            row.ayahs.every((ayah) => Number.isInteger(ayah) && ayah >= 1 && ayah <= 286),
        ))) &&
    (d.memorized === undefined ||
      (Array.isArray(d.memorized) &&
        d.memorized.length <= 6236 &&
        new Set(d.memorized.map((row) => `${row?.surah}:${row?.ayah}`)).size ===
          d.memorized.length &&
        d.memorized.every((row) => validVerse(row) && validDate(row.updatedAt)))) &&
    (d.practiceHistory === undefined ||
      (Array.isArray(d.practiceHistory) &&
        d.practiceHistory.length <= 100 &&
        d.practiceHistory.every(
          (row) =>
            !!row &&
            typeof row.id === 'string' &&
            Number.isInteger(row.surah) &&
            row.surah >= 1 &&
            row.surah <= 114 &&
            typeof row.name === 'string' &&
            ['sambung', 'tebak'].includes(row.mode) &&
            Number.isInteger(row.total) &&
            row.total >= 1 &&
            row.total <= 10 &&
            Number.isInteger(row.score) &&
            row.score >= 0 &&
            row.score <= row.total &&
            validDate(row.completedAt),
        ))) &&
    typeof d.name === 'string' &&
    d.name.length <= 60 &&
    typeof d.goal === 'string' &&
    typeof d.draft === 'string' &&
    ['01', '02', '03', '04', '05', '06'].includes(d.qari) &&
    Number.isFinite(d.minutes) &&
    d.minutes >= 5 &&
    d.minutes <= 60 &&
    ['largeArabic', 'showTranslation', 'showLatin', 'onboardingDone'].every(
      (key) => typeof d[key as keyof AppData] === 'boolean',
    ) &&
    !!d.location &&
    Number.isFinite(d.location.latitude) &&
    Math.abs(d.location.latitude) <= 90 &&
    Number.isFinite(d.location.longitude) &&
    Math.abs(d.location.longitude) <= 180 &&
    typeof d.location.name === 'string' &&
    typeof d.location.timezone === 'string' &&
    validTimezone(d.location.timezone) &&
    Array.isArray(d.entries) &&
    d.entries.every(
      (e) =>
        !!e &&
        typeof e.id === 'string' &&
        typeof e.title === 'string' &&
        typeof e.text === 'string' &&
        e.text.length <= 2000 &&
        typeof e.ref === 'string' &&
        ['note', 'reflection'].includes(e.kind) &&
        !isNaN(Date.parse(e.createdAt)) &&
        !isNaN(Date.parse(e.updatedAt)) &&
        Array.isArray(e.actions) &&
        e.actions.every((a) => typeof a === 'string'),
    ) &&
    Array.isArray(d.bookmarks) &&
    d.bookmarks.every(
      (b) =>
        !!b &&
        Number.isInteger(b.surah) &&
        b.surah >= 1 &&
        b.surah <= 114 &&
        Number.isInteger(b.ayah) &&
        b.ayah >= 1 &&
        b.ayah <= 286 &&
        typeof b.name === 'string',
    ) &&
    Array.isArray(d.completed) &&
    d.completed.every((x) => typeof x === 'string') &&
    (d.prayerReminders === undefined ||
      (!!d.prayerReminders &&
        typeof d.prayerReminders.enabled === 'boolean' &&
        [0, 5, 10, 15].includes(d.prayerReminders.minutesBefore) &&
        Array.isArray(d.prayerReminders.prayers) &&
        d.prayerReminders.prayers.length <= 7 &&
        new Set(d.prayerReminders.prayers).size === d.prayerReminders.prayers.length &&
        d.prayerReminders.prayers.every((name) =>
          ['Imsak', 'Subuh', 'Terbit', 'Zuhur', 'Asar', 'Magrib', 'Isya'].includes(name),
        ) &&
        (d.prayerReminders.sounds === undefined ||
          (!!d.prayerReminders.sounds &&
            typeof d.prayerReminders.sounds === 'object' &&
            !Array.isArray(d.prayerReminders.sounds) &&
            Object.entries(d.prayerReminders.sounds).length <= 7 &&
            Object.entries(d.prayerReminders.sounds).every(
              ([name, sound]) =>
                ['Imsak', 'Subuh', 'Terbit', 'Zuhur', 'Asar', 'Magrib', 'Isya'].includes(name) &&
                !!sound &&
                typeof sound === 'object' &&
                ['silent', 'soft', 'bell', 'chime', 'adhan'].includes(sound.tone) &&
                [0, 5, 10, 15, 20, 30, 60].includes(sound.duration) &&
                (sound.duration !== 0 || sound.tone === 'adhan'),
            ))))) &&
    Array.isArray(d.groups) &&
    d.groups.every(
      (g) =>
        !!g &&
        typeof g.id === 'string' &&
        typeof g.name === 'string' &&
        typeof g.code === 'string' &&
        typeof g.memberName === 'string' &&
        !isNaN(Date.parse(g.createdAt)),
    ) &&
    Array.isArray(d.messages) &&
    d.messages.every(
      (m) =>
        !!m &&
        typeof m.id === 'string' &&
        typeof m.groupId === 'string' &&
        typeof m.name === 'string' &&
        typeof m.text === 'string' &&
        m.text.length <= 1000 &&
        !isNaN(Date.parse(m.createdAt)),
    ) &&
    (d.lastRead === null ||
      (!!d.lastRead &&
        Number.isInteger(d.lastRead.surah) &&
        d.lastRead.surah >= 1 &&
        d.lastRead.surah <= 114 &&
        Number.isInteger(d.lastRead.ayah) &&
        d.lastRead.ayah >= 1 &&
        d.lastRead.ayah <= 286 &&
        typeof d.lastRead.name === 'string'))
  );
}
function validDate(value: unknown) {
  return typeof value === 'string' && !isNaN(Date.parse(value));
}
function validVerse(row: unknown): row is { surah: number; ayah: number; name: string } {
  if (!row || typeof row !== 'object') return false;
  const verse = row as { surah: number; ayah: number; name: string };
  return (
    Number.isInteger(verse.surah) &&
    verse.surah >= 1 &&
    verse.surah <= 114 &&
    Number.isInteger(verse.ayah) &&
    verse.ayah >= 1 &&
    verse.ayah <= 286 &&
    typeof verse.name === 'string'
  );
}
function validTimezone(zone: string) {
  try {
    new Intl.DateTimeFormat('id', { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}
