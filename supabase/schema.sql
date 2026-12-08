-- GradeOrbit Supabase Schema (Open-Source Ready)
-- Paste and run in your Supabase project's SQL Editor.

create table if not exists public.user_workspaces (
  user_id uuid primary key references auth.users (id) on delete cascade,
  workspace_data jsonb not null,
  format_version integer not null default 1,
  updated_at timestamptz not null default now()
);

-- Strict Row Level Security: students can ONLY read/write their own data
alter table public.user_workspaces enable row level security;

create policy "Students can view their own workspace"
  on public.user_workspaces
  for select
  using (auth.uid() = user_id);

create policy "Students can insert their own workspace"
  on public.user_workspaces
  for insert
  with check (auth.uid() = user_id);

create policy "Students can update their own workspace"
  on public.user_workspaces
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Students can delete their own workspace"
  on public.user_workspaces
  for delete
  using (auth.uid() = user_id);

-- Auto-update updated_at timestamp
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_user_workspaces_updated_at on public.user_workspaces;
create trigger trg_user_workspaces_updated_at
  before update on public.user_workspaces
  for each row
  execute function public.set_updated_at();
