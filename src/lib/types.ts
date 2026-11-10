export type Verse = {
  nomorAyat: number;
  teksArab: string;
  teksLatin: string;
  teksIndonesia: string;
  audio: Record<string, string>;
};
export type Surah = {
  nomor: number;
  nama: string;
  namaLatin: string;
  jumlahAyat: number;
  tempatTurun: string;
  arti: string;
  deskripsi: string;
  audioFull: Record<string, string>;
};
export type SurahDetail = Surah & { ayat: Verse[] };
export type Entry = {
  id: string;
  title: string;
  text: string;
  ref: string;
  createdAt: string;
  updatedAt: string;
  kind: 'note' | 'reflection';
  actions: string[];
  surah?: number;
  ayah?: number;
};
export type Bookmark = { surah: number; ayah: number; name: string };
export type Place = { name: string; latitude: number; longitude: number; timezone: string };
export type SalatName = 'Subuh' | 'Zuhur' | 'Asar' | 'Magrib' | 'Isya';
export type PrayerAlertName = SalatName | 'Imsak' | 'Terbit';
export type PrayerTone = 'silent' | 'soft' | 'bell' | 'chime';
export type PrayerSound = { tone: PrayerTone; duration: 5 | 10 | 15 | 20 | 30 | 60 };
export type PrayerReminderSettings = {
  enabled: boolean;
  prayers: PrayerAlertName[];
  minutesBefore: 0 | 5 | 10 | 15;
  sounds?: Partial<Record<PrayerAlertName, PrayerSound>>;
};
export type Group = {
  id: string;
  name: string;
  code: string;
  createdAt: string;
  memberName: string;
};
export type Message = {
  id: string;
  groupId: string;
  name: string;
  text: string;
  createdAt: string;
};
export type AppData = {
  version: 1;
  name: string;
  goal: string;
  minutes: number;
  largeArabic: boolean;
  showTranslation: boolean;
  showLatin: boolean;
  qari: string;
  location: Place;
  entries: Entry[];
  bookmarks: Bookmark[];
  completed: string[];
  groups: Group[];
  messages: Message[];
  lastRead: Bookmark | null;
  draft: string;
  onboardingDone: boolean;
  prayerReminders?: PrayerReminderSettings;
};
