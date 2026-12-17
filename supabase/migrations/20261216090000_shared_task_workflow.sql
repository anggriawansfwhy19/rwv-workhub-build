create table if not exists public.admin_email_allowlist (
  email text primary key check (email = lower(email))
);

revoke all on public.admin_email_allowlist from anon, authenticated;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null,
  email text not null unique,
  role text not null default 'user' check (role in ('admin', 'user')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  deadline date not null,
  priority text not null default 'Normal',
  status text not null default 'Berjalan'
    check (status in ('Berjalan', 'Menunggu Review', 'Revisi', 'Disetujui', 'Ditolak')),
  creator_id uuid not null references public.profiles (id),
  assignee_id uuid not null references public.profiles (id),
  assignee_name text not null,
  created_at timestamptz not null default now(),
  submission_note text not null default '',
  submissions jsonb not null default '[]'::jsonb,
  comments jsonb not null default '[]'::jsonb,
  history jsonb not null default '[]'::jsonb
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  actor_id uuid not null references public.profiles (id),
  actor_name text not null,
  task_id uuid not null references public.tasks (id) on delete cascade,
  message text not null,
  type text not null check (type in ('assigned', 'submitted', 'comment', 'revision', 'approved', 'rejected', 'status')),
  created_at timestamptz not null default now(),
  read boolean not null default false
);

alter table public.notifications
  add column if not exists actor_name text not null default 'Workspace';

create index if not exists tasks_status_created_at_idx on public.tasks (status, created_at desc);
create index if not exists tasks_assignee_created_at_idx on public.tasks (assignee_id, created_at desc);
create index if not exists notifications_recipient_created_at_idx on public.notifications (recipient_id, created_at desc);

create or replace function public.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and active
  );
$$;

create or replace function public.is_workspace_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and active and role = 'admin'
  );
$$;

create or replace function public.can_access_task(p_task_id text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.tasks
    where id::text = p_task_id
      and (
        creator_id = (select auth.uid())
        or assignee_id = (select auth.uid())
        or public.is_workspace_admin()
      )
  );
$$;

create or replace function public.create_profile_for_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_name text;
  granted_role text;
begin
  requested_name := nullif(trim(new.raw_user_meta_data ->> 'name'), '');
  select case when exists (
    select 1 from public.admin_email_allowlist
    where email = lower(new.email)
  ) then 'admin' else 'user' end into granted_role;

  insert into public.profiles (id, name, email, role)
  values (
    new.id,
    coalesce(requested_name, split_part(new.email, '@', 1)),
    lower(new.email),
    granted_role
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute function public.create_profile_for_new_auth_user();

alter table public.profiles enable row level security;
alter table public.tasks enable row level security;
alter table public.notifications enable row level security;

drop policy if exists "Authenticated users can read workspace profiles" on public.profiles;
create policy "Authenticated users can read workspace profiles"
  on public.profiles for select to authenticated
  using (
    public.is_active_user()
    and (id = (select auth.uid()) or public.is_workspace_admin())
  );

drop policy if exists "Workspace participants and admins can read tasks" on public.tasks;
create policy "Workspace participants and admins can read tasks"
  on public.tasks for select to authenticated
  using (
    public.is_active_user()
    and (
      creator_id = (select auth.uid())
      or assignee_id = (select auth.uid())
      or public.is_workspace_admin()
    )
  );

drop policy if exists "Users can read their notifications" on public.notifications;
create policy "Users can read their notifications"
  on public.notifications for select to authenticated
  using (public.is_active_user() and recipient_id = (select auth.uid()));

create or replace function public.get_my_profile()
returns public.profiles
language sql
stable
security definer
set search_path = ''
as $$
  select p.* from public.profiles p where p.id = (select auth.uid());
$$;

create or replace function public.create_task(
  p_title text,
  p_description text,
  p_deadline date,
  p_priority text,
  p_assignee_id uuid
)
returns public.tasks
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
  actor_name text;
  created_task public.tasks;
begin
  if not public.is_active_user() then
    raise exception 'Akun tidak aktif atau sesi tidak valid.';
  end if;
  if nullif(trim(p_title), '') is null then
    raise exception 'Judul tugas wajib diisi.';
  end if;
  if not exists (select 1 from public.profiles where id = p_assignee_id and active) then
    raise exception 'User tujuan tidak ditemukan atau tidak aktif.';
  end if;
  if not public.is_workspace_admin() and p_assignee_id <> actor_id then
    raise exception 'User hanya dapat membuat tugas untuk dirinya sendiri.';
  end if;
  select name into actor_name from public.profiles where id = actor_id;

  insert into public.tasks (title, description, deadline, priority, creator_id, assignee_id, assignee_name, history)
  select trim(p_title), coalesce(p_description, ''), p_deadline, coalesce(nullif(p_priority, ''), 'Normal'),
         actor_id, p_assignee_id, profile.name,
         jsonb_build_array(jsonb_build_object('status', 'Berjalan', 'at', now(), 'note', 'Tugas dibuat'))
  from public.profiles profile
  where profile.id = p_assignee_id
  returning * into created_task;

  if p_assignee_id <> actor_id then
    insert into public.notifications (recipient_id, actor_id, actor_name, task_id, message, type)
    values (p_assignee_id, actor_id, actor_name, created_task.id,
            'Anda mendapat tugas baru: ' || created_task.title, 'assigned');
  end if;
  return created_task;
end;
$$;

create or replace function public.submit_task(p_task_id uuid, p_note text, p_files jsonb)
returns public.tasks
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
  actor_name text;
  current_task public.tasks;
  updated_task public.tasks;
  submission_time timestamptz := now();
  submission_files jsonb := coalesce(p_files, '[]'::jsonb);
begin
  if not public.is_active_user() then
    raise exception 'Akun tidak aktif atau sesi tidak valid.';
  end if;
  if jsonb_typeof(submission_files) <> 'array' then
    raise exception 'Lampiran tidak valid.';
  end if;
  if nullif(trim(coalesce(p_note, '')), '') is null and jsonb_array_length(submission_files) = 0 then
    raise exception 'Tambahkan catatan atau file sebelum mengirim.';
  end if;
  if jsonb_array_length(submission_files) > 20 then
    raise exception 'Maksimal 20 file per pengumpulan.';
  end if;

  select * into current_task from public.tasks where id = p_task_id for update;
  if not found or current_task.assignee_id <> actor_id then
    raise exception 'Tugas tidak ditemukan atau bukan milik Anda.';
  end if;
  if current_task.status not in ('Berjalan', 'Revisi') then
    raise exception 'Tugas hanya dapat dikirim saat berstatus Berjalan atau Revisi.';
  end if;
  if exists (
    select 1 from jsonb_array_elements(submission_files) file
    where coalesce(file ->> 'storagePath', '') not like current_task.id::text || '/' || actor_id::text || '/%'
  ) then
    raise exception 'Lokasi lampiran tidak valid.';
  end if;
  select name into actor_name from public.profiles where id = actor_id;

  update public.tasks
  set status = 'Menunggu Review',
      submission_note = coalesce(p_note, ''),
      submissions = submissions || jsonb_build_array(jsonb_build_object(
        'id', gen_random_uuid()::text,
        'note', coalesce(p_note, ''),
        'files', submission_files,
        'submittedAt', submission_time,
        'submittedById', actor_id::text,
        'submittedByName', actor_name
      )),
      history = history || jsonb_build_array(jsonb_build_object(
        'status', 'Menunggu Review',
        'at', submission_time,
        'note', coalesce(nullif(trim(p_note), ''), jsonb_array_length(submission_files)::text || ' file dikumpulkan')
      ))
  where id = p_task_id
  returning * into updated_task;

  insert into public.notifications (recipient_id, actor_id, actor_name, task_id, message, type)
  select distinct recipient_id, actor_id, actor_name, p_task_id,
         actor_name || ' mengumpulkan tugas "' || updated_task.title || '" untuk ditinjau.',
         'submitted'
  from (
    select current_task.creator_id as recipient_id
    union all
    select id from public.profiles where active and role = 'admin'
  ) recipients
  where recipient_id <> actor_id;
  return updated_task;
end;
$$;

create or replace function public.review_task(p_task_id uuid, p_status text, p_note text)
returns public.tasks
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
  current_task public.tasks;
  updated_task public.tasks;
  actor_name text;
  notification_type text;
  notification_message text;
begin
  if not public.is_workspace_admin() then
    raise exception 'Hanya admin aktif yang dapat meninjau tugas.';
  end if;
  if p_status not in ('Revisi', 'Disetujui', 'Ditolak') then
    raise exception 'Keputusan review tidak valid.';
  end if;
  if p_status in ('Revisi', 'Ditolak') and nullif(trim(coalesce(p_note, '')), '') is null then
    raise exception 'Catatan wajib diisi untuk revisi atau penolakan.';
  end if;

  select * into current_task from public.tasks where id = p_task_id for update;
  if not found or (
    current_task.status <> 'Menunggu Review'
    and not (current_task.status = 'Ditolak' and p_status = 'Revisi')
  ) then
    raise exception 'Tugas tidak ditemukan atau tidak sedang menunggu review.';
  end if;
  select name into actor_name from public.profiles where id = actor_id;

  update public.tasks
  set status = p_status,
      history = history || jsonb_build_array(jsonb_build_object('status', p_status, 'at', now(), 'note', coalesce(p_note, '')))
  where id = p_task_id
  returning * into updated_task;

  notification_type := case p_status when 'Revisi' then 'revision' when 'Disetujui' then 'approved' when 'Ditolak' then 'rejected' end;
  notification_message := case p_status
    when 'Revisi' then 'Tugas "' || updated_task.title || '" perlu direvisi. Catatan admin: ' || p_note
    when 'Disetujui' then 'Tugas "' || updated_task.title || '" telah disetujui.'
    else 'Tugas "' || updated_task.title || '" ditolak. Catatan admin: ' || p_note
  end;
  insert into public.notifications (recipient_id, actor_id, actor_name, task_id, message, type)
  select distinct recipient_id, actor_id, actor_name, p_task_id, notification_message, notification_type
  from (select current_task.assignee_id as recipient_id union all select current_task.creator_id) recipients
  where recipient_id <> actor_id;
  return updated_task;
end;
$$;

create or replace function public.add_task_comment(p_task_id uuid, p_text text)
returns public.tasks
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
  actor_name text;
  current_task public.tasks;
  updated_task public.tasks;
begin
  if not public.is_active_user() or nullif(trim(p_text), '') is null then
    raise exception 'Sesi tidak valid atau komentar kosong.';
  end if;
  select * into current_task from public.tasks where id = p_task_id for update;
  if not found or (
    not public.is_workspace_admin()
    and current_task.creator_id <> actor_id
    and current_task.assignee_id <> actor_id
  ) then
    raise exception 'Anda tidak memiliki akses ke tugas ini.';
  end if;
  select name into actor_name from public.profiles where id = actor_id;

  update public.tasks
  set comments = comments || jsonb_build_array(jsonb_build_object(
    'id', gen_random_uuid()::text,
    'author', actor_name,
    'authorId', actor_id::text,
    'text', trim(p_text),
    'at', now()
  ))
  where id = p_task_id
  returning * into updated_task;

  insert into public.notifications (recipient_id, actor_id, actor_name, task_id, message, type)
  select distinct recipient_id, actor_id, actor_name, p_task_id,
         actor_name || ' memberi komentar pada tugas "' || updated_task.title || '".',
         'comment'
  from (
    select current_task.assignee_id as recipient_id
    union all
    select current_task.creator_id
    union all
    select id from public.profiles where active and role = 'admin' and actor_id <> id
  ) recipients
  where recipient_id <> actor_id;
  return updated_task;
end;
$$;

create or replace function public.set_user_active(p_user_id uuid, p_active boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_workspace_admin() then
    raise exception 'Hanya admin aktif yang dapat mengubah status akun.';
  end if;
  if p_user_id = (select auth.uid()) then
    raise exception 'Admin tidak dapat menonaktifkan akunnya sendiri.';
  end if;
  update public.profiles set active = p_active where id = p_user_id;
  if not found then
    raise exception 'Pengguna tidak ditemukan.';
  end if;
end;
$$;

create or replace function public.mark_notifications_read()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.notifications
  set read = true
  where recipient_id = (select auth.uid())
    and not read
    and public.is_active_user();
$$;

create or replace function public.mark_notification_read(p_notification_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.notifications
  set read = true
  where id = p_notification_id
    and recipient_id = (select auth.uid())
    and public.is_active_user();
$$;

revoke all on function public.get_my_profile() from public, anon;
revoke all on function public.is_active_user() from public, anon;
revoke all on function public.is_workspace_admin() from public, anon;
revoke all on function public.can_access_task(text) from public, anon;
revoke all on function public.create_task(text, text, date, text, uuid) from public, anon;
revoke all on function public.submit_task(uuid, text, jsonb) from public, anon;
revoke all on function public.review_task(uuid, text, text) from public, anon;
revoke all on function public.add_task_comment(uuid, text) from public, anon;
revoke all on function public.set_user_active(uuid, boolean) from public, anon;
revoke all on function public.mark_notifications_read() from public, anon;
revoke all on function public.mark_notification_read(uuid) from public, anon;
grant execute on function public.is_active_user() to authenticated;
grant execute on function public.is_workspace_admin() to authenticated;
grant execute on function public.can_access_task(text) to authenticated;
grant execute on function public.get_my_profile() to authenticated;
grant execute on function public.create_task(text, text, date, text, uuid) to authenticated;
grant execute on function public.submit_task(uuid, text, jsonb) to authenticated;
grant execute on function public.review_task(uuid, text, text) to authenticated;
grant execute on function public.add_task_comment(uuid, text) to authenticated;
grant execute on function public.set_user_active(uuid, boolean) to authenticated;
grant execute on function public.mark_notifications_read() to authenticated;
grant execute on function public.mark_notification_read(uuid) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit)
values ('task-submissions', 'task-submissions', false, 52428800)
on conflict (id) do nothing;

drop policy if exists "Task participants can upload submissions" on storage.objects;
create policy "Task participants can upload submissions"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'task-submissions'
    and exists (
      select 1 from public.tasks task
      where task.id::text = split_part(name, '/', 1)
        and task.assignee_id = (select auth.uid())
        and task.status in ('Berjalan', 'Revisi')
        and split_part(name, '/', 2) = (select auth.uid())::text
    )
    and public.is_active_user()
  );

drop policy if exists "Task assignees can clean incomplete uploads" on storage.objects;
create policy "Task assignees can clean incomplete uploads"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'task-submissions'
    and exists (
      select 1 from public.tasks task
      where task.id::text = split_part(name, '/', 1)
        and task.assignee_id = (select auth.uid())
        and task.status in ('Berjalan', 'Revisi')
        and split_part(name, '/', 2) = (select auth.uid())::text
    )
    and public.is_active_user()
  );

drop policy if exists "Task participants can read submissions" on storage.objects;
create policy "Task participants can read submissions"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'task-submissions'
    and public.can_access_task(split_part(name, '/', 1))
    and public.is_active_user()
  );

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'tasks'
  ) then
    alter publication supabase_realtime add table public.tasks;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
end;
$$;
