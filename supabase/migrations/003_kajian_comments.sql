create table if not exists public.kajian_comments (
  id uuid primary key default gen_random_uuid(),
  video_id text not null check (video_id ~ '^[A-Za-z0-9_-]{11}$'),
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null check (length(trim(display_name)) between 1 and 60),
  body text not null check (length(trim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists kajian_comments_video on public.kajian_comments(video_id, created_at desc, id desc);
create index if not exists kajian_comments_user on public.kajian_comments(user_id, created_at desc);
alter table public.kajian_comments enable row level security;
revoke all on public.kajian_comments from anon, authenticated;
grant select on public.kajian_comments to anon, authenticated;
grant insert (video_id, user_id, display_name, body), delete on public.kajian_comments to authenticated;
create policy "Read kajian discussion" on public.kajian_comments for select to anon, authenticated using (true);
create policy "Post own kajian comment" on public.kajian_comments for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Delete own kajian comment" on public.kajian_comments for delete to authenticated using ((select auth.uid()) = user_id);
notify pgrst, 'reload schema';
