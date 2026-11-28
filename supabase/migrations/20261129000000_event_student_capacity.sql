begin;

alter table public.events
  add column max_students integer not null default 20 check (max_students > 0);

-- Preserve every existing enrollment, including events already above the default.
update public.events as event
set max_students = enrollment.student_count
from (
  select school.event_id, count(*) as student_count
  from public.students as student
  join public.schools as school on school.id = student.school_id
  group by school.event_id
  having count(*) > 20
) as enrollment
where event.id = enrollment.event_id;

create function kidscon_private.event_student_count(p_event_id uuid)
returns bigint
language sql stable
set search_path = ''
as $$
  select count(*)
  from public.students as student
  join public.schools as school on school.id = student.school_id
  where school.event_id = p_event_id
$$;

create function kidscon_private.check_event_capacity_edit()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if new.max_students < old.max_students
    and new.max_students < kidscon_private.event_student_count(old.id) then
    raise exception 'Capacity is below current enrollment' using errcode = 'KC002';
  end if;
  return new;
end;
$$;

create trigger check_event_capacity_edit
before update of max_students on public.events
for each row execute function kidscon_private.check_event_capacity_edit();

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
  student_capacity integer;
  remaining_places bigint;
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

  select max_students into student_capacity from public.events
  where id = p_event_id and is_open and date >= (now() at time zone 'Africa/Lagos')::date
  -- Serialize sign-ups and capacity edits for this event.
  for no key update;
  if not found then
    raise exception 'Registration is closed for this event' using errcode = '22023';
  end if;

  remaining_places := student_capacity - kidscon_private.event_student_count(p_event_id);
  if jsonb_array_length(p_students) > remaining_places then
    raise exception 'Event student capacity exceeded'
      using errcode = 'KC001', detail = greatest(0, remaining_places)::text;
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

commit;
