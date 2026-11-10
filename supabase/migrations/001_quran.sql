-- Public, read-only Quran corpus. Apply with the seed script using the DB owner.
create table if not exists public.quran_surahs (
  number smallint primary key check (number between 1 and 114),
  name text not null, arabic_name text not null, meaning text not null,
  revelation_place text not null, verse_count smallint not null check (verse_count > 0),
  description text not null, audio jsonb not null,
  source text not null default 'Kemenag RI melalui EQuran.id',
  fetched_at timestamptz not null default now()
);
create table if not exists public.quran_verses (
  surah_number smallint not null references public.quran_surahs(number),
  number smallint not null check (number between 1 and 286),
  arabic text not null check (length(arabic) > 0),
  transliteration text not null, translation text not null check (length(translation) > 0),
  audio jsonb not null,
  primary key (surah_number, number)
);
alter table public.quran_surahs enable row level security;
alter table public.quran_verses enable row level security;
revoke all on public.quran_surahs, public.quran_verses from anon, authenticated;
grant select on public.quran_surahs, public.quran_verses to anon, authenticated;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='quran_surahs' and policyname='Public Quran read') then
    create policy "Public Quran read" on public.quran_surahs for select to anon, authenticated using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='quran_verses' and policyname='Public Quran read') then
    create policy "Public Quran read" on public.quran_verses for select to anon, authenticated using (true);
  end if;
end $$;
