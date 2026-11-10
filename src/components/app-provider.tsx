'use client';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { freshData, validData } from '@/lib/data';
import type { AppData, Bookmark, Entry } from '@/lib/types';

type Store = {
  data: AppData;
  setData: Dispatch<SetStateAction<AppData>>;
  ready: boolean;
  user: User | null;
  passwordRecovery: boolean;
  setPasswordRecovery: Dispatch<SetStateAction<boolean>>;
  storageAvailable: boolean;
  toast: (message: string) => void;
  saveEntry: (entry: Entry) => void;
  toggleBookmark: (bookmark: Bookmark) => void;
  sync: (direction: 'upload' | 'download') => Promise<void>;
};
const Context = createContext<Store | null>(null);
export function AppProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(freshData);
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [passwordRecovery, setPasswordRecovery] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [storageAvailable, setStorageAvailable] = useState(true);
  const [message, setMessage] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toast = useCallback((text: string) => {
    setMessage(text);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(''), 5000);
  }, []);
  const storageKey = `sq:data:v1:${user?.id ?? 'guest'}`;
  const loadedKey = useRef('');
  useEffect(() => {
    if (!supabase) {
      setAuthReady(true);
      return;
    }
    const { data: subscription } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      if (event === 'PASSWORD_RECOVERY') setPasswordRecovery(true);
      if (event === 'SIGNED_OUT') setPasswordRecovery(false);
      setAuthReady(true);
    });
    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (error) toast('Sesi akun tidak dapat dibaca. Kamu tetap bisa memakai mode lokal.');
        setUser(data.session?.user ?? null);
        setAuthReady(true);
      })
      .catch(() => setAuthReady(true));
    return () => subscription.subscription.unsubscribe();
  }, [toast]);
  useEffect(() => {
    if (!authReady) return;
    setReady(false);
    let next = freshData();
    let canPersist = true;
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        let value: unknown;
        try {
          value = JSON.parse(raw);
        } catch {
          /* Preserve malformed data in the recovery copy. */
        }
        if (validData(value)) next = value;
        else {
          localStorage.setItem(`${storageKey}:invalid-${Date.now()}`, raw);
          toast('Data perangkat tidak valid. Salinan pemulihan disimpan terpisah.');
        }
      }
      setStorageAvailable(true);
    } catch {
      canPersist = false;
      setStorageAvailable(false);
      toast('Penyimpanan perangkat tidak tersedia. Unduh catatan sebelum menutup aplikasi.');
    }
    if (user?.user_metadata?.name && next.name === 'Sahabat')
      next.name = String(user.user_metadata.name).slice(0, 60);
    setData(next);
    loadedKey.current = canPersist ? storageKey : '';
    setReady(true);
  }, [authReady, storageKey, toast, user?.user_metadata?.name]);
  useEffect(() => {
    if (!ready || loadedKey.current !== storageKey) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(data));
    } catch {
      setStorageAvailable(false);
    }
  }, [data, ready, storageKey]);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  function saveEntry(entry: Entry) {
    setData((d) => ({
      ...d,
      draft: '',
      entries: [entry, ...d.entries.filter((e) => e.id !== entry.id)],
    }));
    toast('Catatan tersimpan di perangkat ini.');
  }
  function toggleBookmark(bookmark: Bookmark) {
    setData((d) => ({
      ...d,
      bookmarks: d.bookmarks.some((b) => b.surah === bookmark.surah && b.ayah === bookmark.ayah)
        ? d.bookmarks.filter((b) => b.surah !== bookmark.surah || b.ayah !== bookmark.ayah)
        : [...d.bookmarks, bookmark],
    }));
  }
  async function sync(direction: 'upload' | 'download') {
    if (!supabase || !user) throw new Error('Masuk ke akun untuk menggunakan sinkronisasi.');
    if (direction === 'upload') {
      const { error } = await supabase
        .from('user_data')
        .upsert({ user_id: user.id, data, updated_at: new Date().toISOString() });
      if (error)
        throw new Error(
          error.code === 'PGRST205'
            ? 'Tabel cloud belum tersedia. Jalankan migrasi Supabase yang disediakan di proyek.'
            : 'Gagal menyimpan ke cloud. Data perangkat tetap aman.',
        );
      toast('Catatan dan preferensi berhasil disimpan ke cloud.');
    } else {
      const { data: row, error } = await supabase
        .from('user_data')
        .select('data')
        .eq('user_id', user.id)
        .maybeSingle();
      if (error) throw new Error('Cloud belum dapat dibaca. Periksa koneksi dan migrasi Supabase.');
      if (!row) throw new Error('Belum ada cadangan cloud untuk akun ini.');
      if (!validData(row.data))
        throw new Error('Cadangan cloud tidak valid. Data perangkat tidak diubah.');
      // Keep a recovery copy before explicitly replacing device data.
      try {
        localStorage.setItem(`${storageKey}:before-download`, JSON.stringify(data));
      } catch {
        throw new Error('Cadangan perangkat gagal dibuat. Unduh catatan terlebih dahulu.');
      }
      setData(row.data);
      toast('Cadangan cloud dimuat ke perangkat ini.');
    }
  }
  return (
    <Context.Provider
      value={{
        data,
        setData,
        ready,
        user,
        passwordRecovery,
        setPasswordRecovery,
        storageAvailable,
        toast,
        saveEntry,
        toggleBookmark,
        sync,
      }}
    >
      {children}
      <div className={`app-toast ${message ? 'visible' : ''}`} role="status" aria-live="polite">
        {message}
      </div>
    </Context.Provider>
  );
}
export function useApp() {
  const value = useContext(Context);
  if (!value) throw new Error('AppProvider is required');
  return value;
}
