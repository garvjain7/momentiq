create extension if not exists pgcrypto;

create table if not exists public.experiences (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('year-wrapped', 'future-me', 'birthday-times', 'memory-escape', 'roast-toast')),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{2,29}$'),
  access_token_hash text,
  input_data jsonb not null default '{}'::jsonb,
  generated_data jsonb not null default '{}'::jsonb,
  file_paths text[] not null default '{}',
  created_at timestamptz not null default now(),
  expires_at timestamptz
);

create index if not exists experiences_type_idx on public.experiences (type);
create index if not exists experiences_expires_at_idx on public.experiences (expires_at) where expires_at is not null;
alter table public.experiences enable row level security;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('momentiq-files', 'momentiq-files', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- No anon/authenticated policies: only trusted server code using the secret key
-- may read or write. The secret key bypasses RLS and must never reach the browser.
