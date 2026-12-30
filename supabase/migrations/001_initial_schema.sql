-- 1. Sequence for clean human-readable ticket IDs (INC-1001, INC-1002...)
create sequence if not exists public.incident_key_seq start 1001;

-- 2. User Profiles (extends Supabase Auth)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null,
  role text not null default 'reporter' check (role in ('admin', 'agent', 'reporter')),
  created_at timestamptz not null default now()
);

-- 3. SLA Policies (Admin-configurable targets per severity)
create table public.sla_policies (
  severity text primary key check (severity in ('p1', 'p2', 'p3')),
  label text not null,
  response_target_minutes integer not null check (response_target_minutes > 0),
  resolution_target_minutes integer not null check (resolution_target_minutes > 0),
  updated_at timestamptz not null default now()
);

insert into public.sla_policies (severity, label, response_target_minutes, resolution_target_minutes)
values
  ('p1', 'Critical', 15, 60),
  ('p2', 'High', 60, 240),
  ('p3', 'Normal', 240, 1440)
on conflict (severity) do nothing;

-- 4. Incidents Table
create table public.incidents (
  id uuid primary key default gen_random_uuid(),
  incident_key text unique not null default ('INC-' || nextval('public.incident_key_seq')::text),
  title text not null check (char_length(trim(title)) >= 3),
  description text not null default '',
  service_name text not null default 'core-api',
  severity text not null references public.sla_policies(severity),
  status text not null default 'triage' check (status in ('triage', 'investigating', 'fixing', 'resolved')),
  reporter_id uuid not null references public.profiles(id),
  assignee_id uuid references public.profiles(id),
  sla_due_at timestamptz not null,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. Incident Activity & Audit Comments
create table public.incident_comments (
  id uuid primary key default gen_random_uuid(),
  incident_id uuid not null references public.incidents(id) on delete cascade,
  author_id uuid not null references public.profiles(id),
  body text not null check (char_length(trim(body)) >= 1),
  event_type text not null default 'comment' check (event_type in ('comment', 'status_change', 'assignment')),
  created_at timestamptz not null default now()
);

-- 6. Performance Indexes for filtering & sorting
create index idx_incidents_status on public.incidents(status);
create index idx_incidents_severity on public.incidents(severity);
create index idx_incidents_sla_due_at on public.incidents(sla_due_at);
create index idx_comments_incident_id on public.incident_comments(incident_id, created_at);

-- 7. Auto-update updated_at timestamp
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trg_incidents_updated_at
before update on public.incidents
for each row execute function public.set_updated_at();

-- 8. Auto-create profile when a new user signs up
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'role', 'reporter')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- 9. Helper function for RLS (prevents recursive policy lookups)
create or replace function public.get_my_role()
returns text language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid();
$$;

-- 10. Enable Row-Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.sla_policies enable row level security;
alter table public.incidents enable row level security;
alter table public.incident_comments enable row level security;

-- Profiles policies
create policy "Authenticated users can view profiles"
  on public.profiles for select to authenticated using (true);

create policy "Users can update own profile name"
  on public.profiles for update to authenticated using (auth.uid() = id);

-- SLA policies
create policy "Authenticated users can view SLA policies"
  on public.sla_policies for select to authenticated using (true);

create policy "Only admins can update SLA policies"
  on public.sla_policies for update to authenticated
  using (public.get_my_role() = 'admin');

-- Incidents policies
create policy "Authenticated users can view incidents"
  on public.incidents for select to authenticated using (true);

create policy "Authenticated users can report incidents"
  on public.incidents for insert to authenticated
  with check (auth.uid() = reporter_id);

create policy "Agents and admins can update incidents"
  on public.incidents for update to authenticated
  using (public.get_my_role() in ('admin', 'agent'));

create policy "Only admins can delete incidents"
  on public.incidents for delete to authenticated
  using (public.get_my_role() = 'admin');

-- Comments policies
create policy "Authenticated users can view comments"
  on public.incident_comments for select to authenticated using (true);

create policy "Authenticated users can add comments"
  on public.incident_comments for insert to authenticated
  with check (auth.uid() = author_id);

-- 11. Enable Realtime WebSocket Broadcasts
alter publication supabase_realtime add table public.incidents;
alter publication supabase_realtime add table public.incident_comments;