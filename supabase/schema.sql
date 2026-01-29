-- Profiles table for user approval + roles
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text not null,
  role text not null default 'user',
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

-- Projects table
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  feature_name text not null default 'Untitled Project',
  project_start date not null default current_date,
  preset text not null default 'Medium',
  show_detailed boolean not null default false,
  overrides jsonb not null default '{}',
  hidden_milestones jsonb not null default '[]',
  locked_dev_start date,
  sprints jsonb not null default '[]',
  user_id uuid references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.projects enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Profiles policies
create policy "profiles read own"
on public.profiles
for select
using (id = auth.uid());

create policy "profiles admin all"
on public.profiles
for all
using (public.is_admin())
with check (public.is_admin());

-- Projects policies
create policy "projects owner approved"
on public.projects
for all
using (
  user_id = auth.uid()
  and exists (
    select 1 from public.profiles
    where id = auth.uid() and approved = true
  )
)
with check (
  user_id = auth.uid()
  and exists (
    select 1 from public.profiles
    where id = auth.uid() and approved = true
  )
);

create policy "projects admin all"
on public.projects
for all
using (public.is_admin())
with check (public.is_admin());

-- Automatically create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
as $$
begin
  insert into public.profiles (id, email, role, approved)
  values (new.id, new.email, 'user', false)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Set your admin role manually (run once after your account exists)
-- update public.profiles set role = 'admin', approved = true where email = 'your@email.com';
