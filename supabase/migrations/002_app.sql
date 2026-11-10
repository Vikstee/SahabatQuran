create table if not exists public.user_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null check (jsonb_typeof(data)='object'),
  updated_at timestamptz not null default now()
);
alter table public.user_data enable row level security;
revoke all on public.user_data from anon;
grant select,insert,update,delete on public.user_data to authenticated;
create policy "Own personal data" on public.user_data for all to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create table if not exists public.study_groups (
  id uuid primary key default gen_random_uuid(), name text not null check (length(name) between 3 and 80),
  invite_code text unique not null default upper(substr(replace(gen_random_uuid()::text,'-',''),1,12)),
  owner_id uuid not null references auth.users(id), created_at timestamptz not null default now()
);
create table if not exists public.group_members (
  group_id uuid not null references public.study_groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null, joined_at timestamptz not null default now(), primary key(group_id,user_id)
);
create table if not exists public.group_messages (
  id uuid primary key default gen_random_uuid(), group_id uuid not null references public.study_groups(id) on delete cascade,
  sender_id uuid not null references auth.users(id), text text not null check (length(trim(text)) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists group_messages_timeline on public.group_messages(group_id,created_at desc);
create index if not exists group_members_user on public.group_members(user_id,group_id);
create or replace function public.is_group_member(gid uuid) returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.group_members where group_id=gid and user_id=(select auth.uid())); $$;
revoke all on function public.is_group_member(uuid) from public;
grant execute on function public.is_group_member(uuid) to authenticated;
alter table public.study_groups enable row level security;
alter table public.group_members enable row level security;
alter table public.group_messages enable row level security;
revoke all on public.study_groups,public.group_members,public.group_messages from anon,authenticated;
grant select on public.study_groups,public.group_members,public.group_messages to authenticated;
grant insert on public.group_messages to authenticated;
create policy "Member reads group" on public.study_groups for select to authenticated using (public.is_group_member(id));
create policy "Member reads members" on public.group_members for select to authenticated using (public.is_group_member(group_id));
create policy "Member reads messages" on public.group_messages for select to authenticated using (public.is_group_member(group_id));
create policy "Member sends own message" on public.group_messages for insert to authenticated with check ((select auth.uid())=sender_id and public.is_group_member(group_id));
create or replace function public.create_study_group(p_name text) returns uuid language plpgsql security definer set search_path=public as $$
declare gid uuid; uid uuid := auth.uid(); begin
  if uid is null then raise exception 'Authentication required'; end if;
  if length(trim(p_name)) not between 3 and 80 then raise exception 'Invalid group name'; end if;
  insert into study_groups(name,owner_id) values(trim(p_name),uid) returning id into gid;
  insert into group_members(group_id,user_id,display_name) values(gid,uid,coalesce(nullif(left((select raw_user_meta_data->>'name' from auth.users where id=uid),60),''),'Sahabat'));
  return gid;
end $$;
create or replace function public.join_study_group(p_code text) returns uuid language plpgsql security definer set search_path=public as $$
declare gid uuid; uid uuid := auth.uid(); begin
  if uid is null then raise exception 'Authentication required'; end if;
  if length(trim(p_code)) <> 12 then raise exception 'Invitation not found'; end if;
  select id into gid from study_groups where invite_code=upper(trim(p_code));
  if gid is null then raise exception 'Invitation not found'; end if;
  insert into group_members(group_id,user_id,display_name) values(gid,uid,coalesce(nullif(left((select raw_user_meta_data->>'name' from auth.users where id=uid),60),''),'Sahabat')) on conflict do nothing;
  return gid;
end $$;
revoke all on function public.create_study_group(text),public.join_study_group(text) from public;
grant execute on function public.create_study_group(text),public.join_study_group(text) to authenticated;
