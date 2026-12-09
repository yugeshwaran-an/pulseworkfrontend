create extension if not exists pgcrypto;

create table if not exists public.app_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(trim(email))),
  name text not null check (length(trim(name)) > 0),
  password_hash text not null,
  status boolean not null default true,
  role text not null default 'user' check (role in ('admin', 'user')),
  created_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  priority text not null default 'low'
    check (priority in ('low', 'medium', 'high')),
  status text not null default 'pending'
    check (status in ('pending', 'in-progress', 'completed')),
  assigned_to uuid,
  assigned_by uuid,
  created_at timestamptz not null default now(),
  constraint tasks_assigned_to_fkey
    foreign key (assigned_to) references public.app_users(id) on delete set null,
  constraint tasks_assigned_by_fkey
    foreign key (assigned_by) references public.app_users(id) on delete set null
);

create index if not exists tasks_assigned_to_idx on public.tasks(assigned_to);
create index if not exists tasks_created_at_idx on public.tasks(created_at desc);

alter table public.app_users enable row level security;
alter table public.tasks enable row level security;

grant all on public.app_users to service_role;
grant all on public.tasks to service_role;
