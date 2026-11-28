begin;

alter table public.schools add column verified_at timestamptz;
alter table public.students add column registration_ticket_id uuid;
alter table public.teachers add column registration_ticket_id uuid;
create index students_registration_ticket on public.students (registration_ticket_id);
create index teachers_registration_ticket on public.teachers (registration_ticket_id);
alter table kidscon_private.registration_requests add column school_id uuid;
update kidscon_private.registration_requests set school_id = id;
alter table kidscon_private.registration_requests alter column school_id set not null;

-- Preserve historical ticket IDs as event registrations are consolidated.
create table kidscon_private.school_ticket_aliases (
  ticket_id uuid primary key,
  school_id uuid not null references public.schools(id) on delete cascade
);

lock table public.schools, public.students, public.teachers in share row exclusive mode;

insert into kidscon_private.school_ticket_aliases (ticket_id, school_id)
select id, canonical_id
from (
  select id, first_value(id) over (
    partition by event_id, lower(btrim(regexp_replace(name, '\s+', ' ', 'g')))
    order by created_at, id
  ) as canonical_id
  from public.schools where event_id is not null
) as matched
where id <> canonical_id;

update public.schools as school set category = 'Both'
where exists (
  select 1 from kidscon_private.school_ticket_aliases as alias
  join public.schools as duplicate on duplicate.id = alias.ticket_id
  where alias.school_id = school.id and duplicate.category is distinct from school.category
);

update public.students as student set school_id = alias.school_id
from kidscon_private.school_ticket_aliases as alias where student.school_id = alias.ticket_id;
update public.teachers as teacher set school_id = alias.school_id
from kidscon_private.school_ticket_aliases as alias where teacher.school_id = alias.ticket_id;
update kidscon_private.registration_requests as registration set school_id = alias.school_id
from kidscon_private.school_ticket_aliases as alias where registration.school_id = alias.ticket_id;
delete from public.schools where id in (select ticket_id from kidscon_private.school_ticket_aliases);

create unique index schools_event_normalized_name
on public.schools (event_id, (lower(btrim(regexp_replace(name, '\s+', ' ', 'g')))))
where event_id is not null;
create index schools_verified_event on public.schools (event_id, verified_at desc, id)
where verified_at is not null;

create or replace function public.is_kidscon_admin()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'role' = 'admin', false)
    and exists (
      select 1 from auth.sessions as session
      join auth.users as account on account.id = session.user_id
      where session.id = (auth.jwt() ->> 'session_id')::uuid
        and session.user_id = auth.uid()
        and account.raw_app_meta_data ->> 'role' = 'admin'
        and session.created_at > now() - interval '8 hours'
        and (session.not_after is null or session.not_after > now())
    )
$$;

create function public.set_school_verification(p_school_id uuid, p_verified boolean)
returns timestamptz
language plpgsql security invoker
set search_path = ''
as $$
declare
  verification_time timestamptz;
begin
  update public.schools
  set verified_at = case when p_verified then coalesce(verified_at, now()) else null end
  where id = p_school_id
  returning verified_at into verification_time;
  if not found then
    raise exception 'School unavailable' using errcode = 'P0002';
  end if;
  return verification_time;
end;
$$;
revoke all on function public.set_school_verification(uuid, boolean) from public, anon;
grant execute on function public.set_school_verification(uuid, boolean) to authenticated;

create function public.resolve_school_ticket(p_ticket_id uuid)
returns uuid
language sql stable security definer
set search_path = ''
as $$
  select coalesce(
    (select id from public.schools where id = p_ticket_id),
    (select school_id from kidscon_private.school_ticket_aliases where ticket_id = p_ticket_id)
  )
  where public.is_kidscon_admin()
$$;
revoke all on function public.resolve_school_ticket(uuid) from public, anon;
grant execute on function public.resolve_school_ticket(uuid) to authenticated;

create or replace function public.submit_school_registration(
  p_request_id uuid,
  p_event_id uuid,
  p_school jsonb,
  p_students jsonb,
  p_teachers jsonb
)
returns uuid
language plpgsql security definer
set search_path = ''
as $$
declare
  request_hash bytea;
  previous_hash bytea;
  resolved_school_id uuid;
  school_name text;
begin
  if p_request_id is null or p_event_id is null
      or jsonb_typeof(p_school) is distinct from 'object'
      or jsonb_typeof(p_students) is distinct from 'array'
      or jsonb_typeof(p_teachers) is distinct from 'array' then
    raise exception 'Invalid registration payload' using errcode = '22023';
  end if;

  if jsonb_array_length(p_students) not between 1 and 20
      or octet_length(jsonb_build_array(p_school, p_students, p_teachers)::text) > 100000
      or length(btrim(coalesce(p_school ->> 'name', ''))) < 2
      or coalesce(p_school ->> 'category', '') not in ('Primary', 'Secondary', 'Both')
      or length(btrim(coalesce(p_school ->> 'address', ''))) < 5
      or length(btrim(coalesce(p_school ->> 'contactPerson', ''))) < 2
      or length(btrim(coalesce(p_school ->> 'phone', ''))) < 10
      or exists (
        select from jsonb_array_elements(p_students) as student
        where coalesce(btrim(student ->> 'name'), '') = ''
           or coalesce(student ->> 'gender', '') not in ('Male', 'Female')
           or coalesce(btrim(student ->> 'class'), '') = ''
      )
      or exists (
        select from jsonb_array_elements(p_teachers) as teacher
        where coalesce(btrim(teacher ->> 'name'), '') = ''
      ) then
    raise exception 'Invalid school or attendee details' using errcode = '22023';
  end if;

  request_hash := sha256(convert_to(jsonb_build_array(p_event_id, p_school, p_students, p_teachers)::text, 'UTF8'));
  insert into kidscon_private.registration_requests (id, payload_hash, school_id)
  values (p_request_id, request_hash, p_request_id)
  on conflict (id) do nothing;

  if not found then
    select payload_hash, registration.school_id into previous_hash, resolved_school_id
    from kidscon_private.registration_requests as registration where id = p_request_id;

    if previous_hash is distinct from request_hash then
      raise exception 'This registration was already submitted with different details' using errcode = '23505';
    end if;

    return resolved_school_id;
  end if;

  perform 1 from public.events
  where id = p_event_id and is_open and date >= (now() at time zone 'Africa/Lagos')::date
  for share;
  if not found then
    raise exception 'Registration is closed for this event' using errcode = '22023';
  end if;

  school_name := btrim(regexp_replace(p_school ->> 'name', '\s+', ' ', 'g'));
  insert into public.schools as existing (id, event_id, name, category, address, contact_person, phone)
  values (gen_random_uuid(), p_event_id, school_name, p_school ->> 'category',
          btrim(p_school ->> 'address'), btrim(p_school ->> 'contactPerson'), btrim(p_school ->> 'phone'))
  on conflict (event_id, (lower(btrim(regexp_replace(name, '\s+', ' ', 'g')))))
    where event_id is not null
  do update set category = case
    when existing.category = excluded.category then existing.category
    else 'Both'
  end
  returning id into resolved_school_id;

  update kidscon_private.registration_requests as registration
  set school_id = resolved_school_id where registration.id = p_request_id;

  insert into public.students (school_id, registration_ticket_id, name, gender, class)
  select resolved_school_id, p_request_id, btrim(student ->> 'name'), student ->> 'gender', btrim(student ->> 'class')
  from jsonb_array_elements(p_students) as student;

  insert into public.teachers (school_id, registration_ticket_id, name)
  select resolved_school_id, p_request_id, btrim(teacher ->> 'name')
  from jsonb_array_elements(p_teachers) as teacher;

  return resolved_school_id;
end;
$$;

create function public.get_registration_confirmation(p_school_id uuid, p_ticket_id uuid)
returns jsonb
language sql stable security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'schoolName', school.name,
    'eventName', event.name,
    'verifiedAt', school.verified_at,
    'students', (
      select coalesce(jsonb_agg(jsonb_build_object('name', student.name, 'gender', student.gender, 'class', student.class)
        order by student.created_at, student.id), '[]'::jsonb)
      from public.students as student
      where student.school_id = school.id and student.registration_ticket_id = p_ticket_id
    ),
    'teachers', (
      select coalesce(jsonb_agg(jsonb_build_object('name', teacher.name) order by teacher.created_at, teacher.id), '[]'::jsonb)
      from public.teachers as teacher
      where teacher.school_id = school.id and teacher.registration_ticket_id = p_ticket_id
    )
  )
  from kidscon_private.registration_requests as registration
  join public.schools as school on school.id = registration.school_id
  left join public.events as event on event.id = school.event_id
  where school.id = p_school_id and registration.id = p_ticket_id
    and exists (
      select 1 from public.students as student
      where student.school_id = school.id and student.registration_ticket_id = p_ticket_id
    )
$$;
revoke all on function public.get_registration_confirmation(uuid, uuid) from public;
grant execute on function public.get_registration_confirmation(uuid, uuid) to anon, authenticated;

commit;
