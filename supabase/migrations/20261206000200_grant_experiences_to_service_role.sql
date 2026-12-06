-- Server-only access is required for the API routes that read and write moments.
-- Keep RLS enabled and do not grant table access to anon or authenticated.
grant usage on schema public to service_role;
grant select, insert, update, delete on table public.experiences to service_role;
