create or replace function public.append_roast_toast_contribution(
  p_slug text,
  p_contribution jsonb
)
returns boolean
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  updated_count integer;
begin
  if jsonb_typeof(p_contribution) <> 'object' then
    raise exception 'Contribution must be a JSON object';
  end if;

  update public.experiences
  set input_data = jsonb_set(
    input_data,
    '{contributions}',
    case
      when jsonb_typeof(input_data -> 'contributions') = 'array'
        then (input_data -> 'contributions') || p_contribution
      else jsonb_build_array(p_contribution)
    end,
    true
  )
  where slug = p_slug
    and type = 'roast-toast'
    and coalesce(input_data ->> 'acceptingContributions', 'true') <> 'false'
    and case
      when jsonb_typeof(input_data -> 'contributions') = 'array'
        then jsonb_array_length(input_data -> 'contributions')
      else 0
    end < 100;

  get diagnostics updated_count = row_count;
  return updated_count = 1;
end;
$$;

revoke all on function public.append_roast_toast_contribution(text, jsonb) from public, anon, authenticated;
grant execute on function public.append_roast_toast_contribution(text, jsonb) to service_role;

create or replace function public.set_roast_toast_accepting(
  p_slug text,
  p_accepting boolean
)
returns boolean
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  updated_count integer;
begin
  update public.experiences
  set input_data = jsonb_set(input_data, '{acceptingContributions}', to_jsonb(p_accepting), true)
  where slug = p_slug and type = 'roast-toast';

  get diagnostics updated_count = row_count;
  return updated_count = 1;
end;
$$;

revoke all on function public.set_roast_toast_accepting(text, boolean) from public, anon, authenticated;
grant execute on function public.set_roast_toast_accepting(text, boolean) to service_role;
