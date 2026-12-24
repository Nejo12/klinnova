-- #284: one trusted grant per account. Legacy operator coverage is computed,
-- never backfilled as a superadmin grant. Deactivate a row to deny access
-- without restoring the legacy fallback.
create table public.admin_roles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role text not null check (role in ('superadmin', 'verifier', 'support', 'analyst')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.admin_roles enable row level security;
revoke all on table public.admin_roles from public, anon, authenticated, service_role;

create schema klinnova_admin;
revoke all on schema klinnova_admin from public, anon, authenticated, service_role;

create function klinnova_admin.permissions_for(p_uid uuid)
returns text[]
language sql
stable
security definer
set search_path to pg_catalog
as $$
  select coalesce((
    select case
      case
        when explicit_grant.user_id is not null then
          case when explicit_grant.active then explicit_grant.role end
        when legacy.active then 'superadmin'
      end
      when 'superadmin' then array['review_verification', 'read_moderation', 'write_moderation', 'read_metrics']
      when 'verifier' then array['review_verification']
      when 'support' then array['read_moderation']
      when 'analyst' then array['read_metrics']
    end
    from auth.users as account
    left join public.admin_roles as explicit_grant on explicit_grant.user_id = account.id
    left join public.verification_operators as legacy on legacy.user_id = account.id
    where account.id = p_uid
      and account.deleted_at is null
      and (account.banned_until is null or account.banned_until <= now())
      and not public._is_stint_account_deleted(account.id)
  ), array[]::text[]);
$$;

create function klinnova_admin.has_permission(p_uid uuid, p_permission text)
returns boolean
language sql
stable
set search_path to pg_catalog
as $$
  select p_permission = any(klinnova_admin.permissions_for(p_uid));
$$;

revoke all on function klinnova_admin.permissions_for(uuid)
  from public, anon, authenticated, service_role;
revoke all on function klinnova_admin.has_permission(uuid, text)
  from public, anon, authenticated, service_role;

-- Self-scoped server gate for the current authenticated session. There is
-- no role-management API or arbitrary-user permission lookup.
create function public.get_current_admin_permissions()
returns text[]
language sql
stable
security definer
set search_path to pg_catalog
as $$
  select klinnova_admin.permissions_for(auth.uid());
$$;

revoke all on function public.get_current_admin_permissions()
  from public, anon, authenticated, service_role;
grant execute on function public.get_current_admin_permissions() to authenticated;

-- Keep the existing verification queue, review, approval and rejection
-- entry points. Their shared predicate now checks verification permission.
create or replace function public._is_active_verification_operator(p_uid uuid)
returns boolean
language sql
stable
security definer
set search_path to pg_catalog
as $$
  select klinnova_admin.has_permission(p_uid, 'review_verification');
$$;

revoke all on function public._is_active_verification_operator(uuid)
  from public, anon, authenticated, service_role;

-- The canonical functions below change only their authorization predicate.
-- Revocation remains on the existing moderation surface with its write gate.

create or replace function public.revoke_employer_verification(
  p_employer_profile_id uuid,
  p_reason text
)
returns jsonb
language plpgsql
security definer
set search_path to pg_catalog, public
as $$
declare
  uid uuid := auth.uid();
  profile public.employer_profiles%rowtype;
  reason text := nullif(btrim(p_reason), '');
  vacancy record;
  ts timestamptz := clock_timestamp();
  paused_count integer := 0;
begin
  if uid is null then return jsonb_build_object('status', 'unauthenticated'); end if;
  if not klinnova_admin.has_permission(uid, 'write_moderation') then
    return jsonb_build_object('status', 'forbidden');
  end if;
  if reason is null or char_length(reason) > 500 then
    return jsonb_build_object('status', 'validation_error');
  end if;
  select * into profile from public.employer_profiles
  where id = p_employer_profile_id for update;
  if not found then return jsonb_build_object('status', 'unavailable'); end if;
  if profile.verification_state <> 'verified' then
    return jsonb_build_object('status', 'invalid_state');
  end if;

  perform 1
  from public.vacancies v
  where v.employer_profile_id = profile.id
    and v.source = 'employer'
    and v.publication_state = 'published'
  order by v.id
  for update;

  perform set_config('stint.allow_verification_write', '1', true);
  update public.employer_profiles
  set verification_state = 'revoked',
      verification_reviewed_at = ts,
      verification_reviewed_by = uid,
      verification_review_reason = reason,
      updated_at = ts
  where id = profile.id;

  for vacancy in
    update public.vacancies
    set publication_state = 'paused', paused_at = ts, updated_at = ts
    where employer_profile_id = profile.id
      and source = 'employer'
      and publication_state = 'published'
    returning id
  loop
    paused_count := paused_count + 1;
    perform public._append_vacancy_lifecycle_event(
      vacancy.id, 'paused', uid, ts, jsonb_build_object('reason', 'verification_revoked')
    );
  end loop;

  perform public._append_admin_audit_event(
    'verification_revoked', 'employer', profile.id, uid, ts, reason
  );

  return jsonb_build_object(
    'status', 'ok',
    'employer_profile_id', profile.id,
    'paused_vacancy_count', paused_count
  );
end;
$$;

create or replace function public.suspend_employer(
  p_employer_profile_id uuid,
  p_reason text
)
returns jsonb
language plpgsql
security definer
set search_path to pg_catalog, public
as $$
declare
  uid uuid := auth.uid();
  profile public.employer_profiles%rowtype;
  reason text := nullif(btrim(p_reason), '');
  ts timestamptz := clock_timestamp();
begin
  if uid is null then return jsonb_build_object('status', 'unauthenticated'); end if;
  if not klinnova_admin.has_permission(uid, 'write_moderation') then
    return jsonb_build_object('status', 'forbidden');
  end if;
  if reason is null or char_length(reason) > 500 then
    return jsonb_build_object('status', 'validation_error');
  end if;

  select * into profile from public.employer_profiles
  where id = p_employer_profile_id for update;
  if not found then return jsonb_build_object('status', 'unavailable'); end if;

  if public._is_employer_suspended(profile.id) then
    return jsonb_build_object('status', 'already_in_state', 'employer_profile_id', profile.id);
  end if;

  insert into public.employer_suspension (
    employer_profile_id, suspended_at, suspended_by, suspended_reason, updated_at
  ) values (
    profile.id, ts, uid, reason, ts
  );

  perform public._append_admin_audit_event(
    'employer_suspended', 'employer', profile.id, uid, ts, reason
  );

  return jsonb_build_object('status', 'ok', 'employer_profile_id', profile.id);
end;
$$;

create or replace function public.unsuspend_employer(p_employer_profile_id uuid)
returns jsonb
language plpgsql
security definer
set search_path to pg_catalog, public
as $$
declare
  uid uuid := auth.uid();
  profile public.employer_profiles%rowtype;
  ts timestamptz := clock_timestamp();
  removed_id uuid;
begin
  if uid is null then return jsonb_build_object('status', 'unauthenticated'); end if;
  if not klinnova_admin.has_permission(uid, 'write_moderation') then
    return jsonb_build_object('status', 'forbidden');
  end if;

  select * into profile from public.employer_profiles
  where id = p_employer_profile_id for update;
  if not found then return jsonb_build_object('status', 'unavailable'); end if;

  delete from public.employer_suspension
  where employer_profile_id = profile.id
  returning employer_profile_id into removed_id;

  if removed_id is null then
    return jsonb_build_object('status', 'already_in_state', 'employer_profile_id', profile.id);
  end if;

  perform public._append_admin_audit_event(
    'employer_unsuspended', 'employer', profile.id, uid, ts, null
  );

  return jsonb_build_object('status', 'ok', 'employer_profile_id', profile.id);
end;
$$;

create or replace function public.moderate_vacancy(
  p_vacancy_id uuid,
  p_reason text
)
returns jsonb
language plpgsql
security definer
set search_path to pg_catalog, public
as $$
declare
  uid uuid := auth.uid();
  vacancy public.vacancies%rowtype;
  reason text := nullif(btrim(p_reason), '');
  ts timestamptz := clock_timestamp();
begin
  if uid is null then return jsonb_build_object('status', 'unauthenticated'); end if;
  if not klinnova_admin.has_permission(uid, 'write_moderation') then
    return jsonb_build_object('status', 'forbidden');
  end if;
  if reason is null or char_length(reason) > 500 then
    return jsonb_build_object('status', 'validation_error');
  end if;

  select * into vacancy from public.vacancies where id = p_vacancy_id for update;
  if not found then return jsonb_build_object('status', 'unavailable'); end if;

  if public._is_vacancy_moderated(vacancy.id) then
    return jsonb_build_object('status', 'already_in_state', 'vacancy_id', vacancy.id);
  end if;

  insert into public.vacancy_moderation (
    vacancy_id, moderated_at, moderated_by, moderated_reason, updated_at
  ) values (
    vacancy.id, ts, uid, reason, ts
  );

  perform public._append_admin_audit_event(
    'vacancy_moderated', 'vacancy', vacancy.id, uid, ts, reason
  );

  return jsonb_build_object('status', 'ok', 'vacancy_id', vacancy.id);
end;
$$;

create or replace function public.restore_vacancy(p_vacancy_id uuid)
returns jsonb
language plpgsql
security definer
set search_path to pg_catalog, public
as $$
declare
  uid uuid := auth.uid();
  vacancy public.vacancies%rowtype;
  ts timestamptz := clock_timestamp();
  removed_id uuid;
begin
  if uid is null then return jsonb_build_object('status', 'unauthenticated'); end if;
  if not klinnova_admin.has_permission(uid, 'write_moderation') then
    return jsonb_build_object('status', 'forbidden');
  end if;

  select * into vacancy from public.vacancies where id = p_vacancy_id for update;
  if not found then return jsonb_build_object('status', 'unavailable'); end if;

  delete from public.vacancy_moderation
  where vacancy_id = vacancy.id
  returning vacancy_id into removed_id;

  if removed_id is null then
    return jsonb_build_object('status', 'already_in_state', 'vacancy_id', vacancy.id);
  end if;

  perform public._append_admin_audit_event(
    'vacancy_restored', 'vacancy', vacancy.id, uid, ts, null
  );

  return jsonb_build_object('status', 'ok', 'vacancy_id', vacancy.id);
end;
$$;

create or replace function public.list_employers_for_operator(
  p_limit integer default 50,
  p_offset integer default 0
)
returns table (
  employer_profile_id uuid,
  employer_type text,
  display_name text,
  company_name text,
  onboarding_completed boolean,
  verification_state text,
  suspended boolean,
  suspended_at timestamptz,
  created_at timestamptz
)
language sql
stable
security definer
set search_path to pg_catalog, public
as $$
  select
    ep.id,
    ep.employer_type,
    ep.display_name,
    c.name,
    (ep.onboarding_completed_at is not null),
    ep.verification_state,
    (es.employer_profile_id is not null),
    es.suspended_at,
    ep.created_at
  from public.employer_profiles ep
  left join public.companies c
    on c.owner_employer_id = ep.id
    and c.source = 'employer'
  left join public.employer_suspension es
    on es.employer_profile_id = ep.id
  where klinnova_admin.has_permission(auth.uid(), 'read_moderation')
  order by ep.created_at desc, ep.id asc
  limit least(greatest(coalesce(p_limit, 50), 1), 100)
  offset greatest(coalesce(p_offset, 0), 0);
$$;

create or replace function public.get_employer_moderation_status(
  p_employer_profile_id uuid
)
returns jsonb
language plpgsql
stable
security definer
set search_path to pg_catalog, public
as $$
declare
  uid uuid := auth.uid();
  profile public.employer_profiles%rowtype;
  suspension public.employer_suspension%rowtype;
  company_name text;
  events_json jsonb;
begin
  if uid is null or not klinnova_admin.has_permission(uid, 'read_moderation') then
    return jsonb_build_object('status', 'forbidden');
  end if;

  select * into profile from public.employer_profiles where id = p_employer_profile_id;
  if not found then
    return jsonb_build_object('status', 'unavailable');
  end if;

  select c.name into company_name
  from public.companies c
  where c.owner_employer_id = profile.id and c.source = 'employer';

  select * into suspension
  from public.employer_suspension
  where employer_profile_id = profile.id;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'event_type', e.event_type,
        'occurred_at', e.occurred_at,
        'reason', e.reason
      )
      order by e.occurred_at desc, e.id desc
    ),
    '[]'::jsonb
  )
  into events_json
  from (
    select id, event_type, occurred_at, reason
    from public.admin_audit_events
    where target_kind = 'employer' and target_id = profile.id
    order by occurred_at desc, id desc
    limit 50
  ) e;

  return jsonb_build_object(
    'status', 'ready',
    'employer_profile_id', profile.id,
    'employer_type', profile.employer_type,
    'display_name', profile.display_name,
    'company_name', company_name,
    'onboarding_completed', (profile.onboarding_completed_at is not null),
    'verification_state', profile.verification_state,
    'suspended', (suspension.employer_profile_id is not null),
    'suspended_at', suspension.suspended_at,
    'suspended_reason', suspension.suspended_reason,
    'audit_events', events_json
  );
end;
$$;

create or replace function public.list_employer_vacancies_for_operator(
  p_employer_profile_id uuid,
  p_limit integer default 50,
  p_offset integer default 0
)
returns table (
  vacancy_id uuid,
  title text,
  publication_state text,
  moderated boolean,
  moderated_at timestamptz,
  published_at timestamptz
)
language sql
stable
security definer
set search_path to pg_catalog, public
as $$
  select
    v.id,
    v.title,
    v.publication_state,
    (vm.vacancy_id is not null),
    vm.moderated_at,
    v.published_at
  from public.vacancies v
  left join public.vacancy_moderation vm on vm.vacancy_id = v.id
  where v.source = 'employer'
    and v.employer_profile_id = p_employer_profile_id
    and klinnova_admin.has_permission(auth.uid(), 'read_moderation')
  order by v.created_at desc, v.id asc
  limit least(greatest(coalesce(p_limit, 50), 1), 100)
  offset greatest(coalesce(p_offset, 0), 0);
$$;

create or replace function public.get_vacancy_moderation_status(
  p_vacancy_id uuid
)
returns jsonb
language plpgsql
stable
security definer
set search_path to pg_catalog, public
as $$
declare
  uid uuid := auth.uid();
  vacancy public.vacancies%rowtype;
  moderation public.vacancy_moderation%rowtype;
  events_json jsonb;
begin
  if uid is null or not klinnova_admin.has_permission(uid, 'read_moderation') then
    return jsonb_build_object('status', 'forbidden');
  end if;

  select * into vacancy from public.vacancies where id = p_vacancy_id;
  if not found then
    return jsonb_build_object('status', 'unavailable');
  end if;

  select * into moderation
  from public.vacancy_moderation
  where vacancy_id = vacancy.id;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'event_type', e.event_type,
        'occurred_at', e.occurred_at,
        'reason', e.reason
      )
      order by e.occurred_at desc, e.id desc
    ),
    '[]'::jsonb
  )
  into events_json
  from (
    select id, event_type, occurred_at, reason
    from public.admin_audit_events
    where target_kind = 'vacancy' and target_id = vacancy.id
    order by occurred_at desc, id desc
    limit 50
  ) e;

  return jsonb_build_object(
    'status', 'ready',
    'vacancy_id', vacancy.id,
    'title', vacancy.title,
    'employer_profile_id', vacancy.employer_profile_id,
    'publication_state', vacancy.publication_state,
    'moderated', (moderation.vacancy_id is not null),
    'moderated_at', moderation.moderated_at,
    'moderated_reason', moderation.moderated_reason,
    'audit_events', events_json
  );
end;
$$;

create or replace function public.get_m5_founder_metrics()
returns jsonb
language plpgsql
stable
security definer
set search_path to pg_catalog, public
as $$
declare
  uid uuid := auth.uid();
  result jsonb;
begin
  if uid is null or not klinnova_admin.has_permission(uid, 'read_metrics') then
    raise exception 'm5_metrics_forbidden'
      using errcode = 'insufficient_privilege';
  end if;

  with
  constants as (
    select
      '2026-08-08T23:35:02Z'::timestamptz as m5_started_at,
      transaction_timestamp() as measured_at
  ),
  qualified_vacancies as (
    select qualifications.vacancy_id, qualifications.employer_profile_id
    from public.m5_vacancy_qualifications qualifications, constants
    where qualifications.qualified_at >= constants.m5_started_at
  ),
  counted_candidates as (
    select profiles.id
    from public.candidate_profiles profiles, constants
    where profiles.onboarding_completed_at is not null
      and (
        profiles.onboarding_completed_at >= constants.m5_started_at
        or exists (
          select 1
          from public.m5_candidate_cohort_enrollments enrollments
          where enrollments.candidate_user_id = profiles.id
        )
      )
  ),
  m5_applications as (
    select applications.id, applications.candidate_id, applications.status
    from public.applications applications
    join public.vacancies vacancies on vacancies.id = applications.vacancy_id
    cross join constants
    where applications.submitted_at >= constants.m5_started_at
      and vacancies.source = 'employer'
  ),
  active_interviews as (
    select outcomes.id, outcomes.application_id
    from public.application_outcome_events outcomes
    join m5_applications applications on applications.id = outcomes.application_id
    cross join constants
    where outcomes.outcome_type = 'interview_completed'
      and outcomes.voided_at is null
      and outcomes.occurred_at >= constants.m5_started_at
  ),
  active_hires as (
    select outcomes.application_id
    from public.application_outcome_events outcomes
    join m5_applications applications on applications.id = outcomes.application_id
    cross join constants
    where outcomes.outcome_type = 'hired'
      and outcomes.voided_at is null
      and outcomes.occurred_at >= constants.m5_started_at
  ),
  counts as (
    select
      (select count(distinct employer_profile_id) from qualified_vacancies) as participating_employers,
      (select count(*) from qualified_vacancies) as verified_vacancies,
      (select count(*) from counted_candidates) as completed_candidates,
      (select count(*) from m5_applications) as submitted_applications,
      (select count(distinct application_id) from active_interviews) as completed_interview_conversions,
      (select count(distinct application_id) from active_hires) as confirmed_hires,
      (
        select count(distinct qualifications.employer_profile_id)
        from qualified_vacancies qualifications
        join public.employer_profiles employers
          on employers.id = qualifications.employer_profile_id
        where employers.account_deleted_at is null
          and employers.onboarding_completed_at is not null
          and employers.verification_state = 'verified'
          and not public._is_employer_suspended(employers.id)
      ) as current_active_safe_employers,
      (
        select count(*)
        from public.vacancies vacancies, constants
        where vacancies.source = 'employer'
          and public.is_vacancy_effectively_public(
            vacancies.id,
            constants.measured_at
          )
      ) as current_effective_public_vacancies,
      (
        select count(*)
        from public.candidate_profiles profiles, constants
        where profiles.created_at >= constants.m5_started_at
      ) as raw_candidate_registrations,
      (
        select count(*)
        from m5_applications
        where status = 'reviewing'
      ) as applications_reviewing,
      (
        select count(*)
        from m5_applications
        where status = 'shortlisted'
      ) as applications_shortlisted,
      (select count(*) from active_interviews) as completed_interview_rounds,
      (
        select count(distinct applications.candidate_id)
        from m5_applications applications
        join counted_candidates candidates
          on candidates.id = applications.candidate_id
      ) as completed_candidates_with_application
  )
  select jsonb_build_object(
    'm5_started_at', constants.m5_started_at,
    'measured_at', constants.measured_at,
    'core', jsonb_build_object(
      'participating_employers', counts.participating_employers,
      'verified_vacancies', counts.verified_vacancies,
      'completed_candidates', counts.completed_candidates,
      'submitted_applications', counts.submitted_applications,
      'completed_interview_conversions', counts.completed_interview_conversions,
      'confirmed_hires', counts.confirmed_hires
    ),
    'current_supply', jsonb_build_object(
      'active_safe_participating_employers', counts.current_active_safe_employers,
      'effective_public_vacancies', counts.current_effective_public_vacancies
    ),
    'diagnostic', jsonb_build_object(
      'raw_candidate_registrations', counts.raw_candidate_registrations,
      'applications_reviewing', counts.applications_reviewing,
      'applications_shortlisted', counts.applications_shortlisted,
      'completed_interview_rounds', counts.completed_interview_rounds
    ),
    'conversions', jsonb_build_object(
      'candidate_to_application_percent',
        case when counts.completed_candidates = 0 then null
        else round(
          counts.completed_candidates_with_application::numeric
          * 100 / counts.completed_candidates,
          1
        ) end,
      'application_to_interview_percent',
        case when counts.submitted_applications = 0 then null
        else round(
          counts.completed_interview_conversions::numeric
          * 100 / counts.submitted_applications,
          1
        ) end,
      'interview_to_hire_percent',
        case when counts.completed_interview_conversions = 0 then null
        else round(
          counts.confirmed_hires::numeric
          * 100 / counts.completed_interview_conversions,
          1
        ) end
    )
  )
  into result
  from constants, counts;

  return result;
end;
$$;
