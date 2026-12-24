begin;

create extension if not exists pgtap with schema extensions;
select no_plan();

select ok(
  (select relrowsecurity from pg_class where oid = 'public.admin_roles'::regclass),
  'admin grants have RLS enabled'
);
select is((select count(*) from public.admin_roles), 0::bigint, 'migration seeds no roles');
select ok(
  not has_table_privilege('service_role', 'public.admin_roles', 'select, insert, update, delete, truncate'),
  'only trusted database administration provisions explicit grants'
);

insert into auth.users (id, email)
select ('a2840000-0000-4000-8000-' || lpad(i::text, 12, '0'))::uuid,
       format('scoped-admin-%s@example.test', i)
from generate_series(1, 13) as i;

insert into public.admin_roles (user_id, role, active) values
('a2840000-0000-4000-8000-000000000001', 'superadmin', true),
('a2840000-0000-4000-8000-000000000002', 'verifier', true),
('a2840000-0000-4000-8000-000000000003', 'support', true),
('a2840000-0000-4000-8000-000000000004', 'analyst', true),
('a2840000-0000-4000-8000-000000000006', 'superadmin', false),
('a2840000-0000-4000-8000-000000000009', 'superadmin', true),
('a2840000-0000-4000-8000-000000000010', 'superadmin', true),
('a2840000-0000-4000-8000-000000000011', 'superadmin', true);

insert into public.verification_operators (user_id, active) values
('a2840000-0000-4000-8000-000000000003', true),
('a2840000-0000-4000-8000-000000000005', true),
('a2840000-0000-4000-8000-000000000006', true),
('a2840000-0000-4000-8000-000000000007', false),
('a2840000-0000-4000-8000-000000000009', true),
('a2840000-0000-4000-8000-000000000010', true);

update auth.users set deleted_at = now()
where id = 'a2840000-0000-4000-8000-000000000009';
update auth.users set banned_until = now() + interval '1 day'
where id = 'a2840000-0000-4000-8000-000000000011';

insert into public.employer_profiles (id, employer_type, display_name)
values ('a2840000-0000-4000-8000-000000000010', 'private', 'Deleted operator fixture');
select public._anonymize_employer_domain('a2840000-0000-4000-8000-000000000010', now());

insert into public.employer_profiles (
  id, employer_type, display_name, berlin_locality, lawful_hiring_declared,
  lawful_hiring_declared_at, onboarding_completed_at, verification_state,
  verification_requested_at, verification_attested_at, verification_attestation_version
) values (
  'a2840000-0000-4000-8000-000000000012', 'private', 'Pending employer fixture',
  'Mitte', true, now(), now(), 'pending', now(), now(), 'v1'
);

insert into public.vacancies (
  id, employer_profile_id, title, slug, summary, description, city, public_locality,
  job_category, employment_types, shift_requirements, german_requirement,
  workplace_type, work_frequency, salary_amount_cents, salary_currency, salary_period,
  salary_is_gross, cv_required, interview_english_ok, publication_state, source
) values (
  'a2840000-0000-4000-8000-000000000013', 'a2840000-0000-4000-8000-000000000012',
  'Private draft fixture', 'scoped-admin-test-draft', 'Summary', 'Description',
  'Berlin', 'Mitte', 'cleaning', array['part_time'], array['daytime'], 'none',
  'private_home', 'recurring', 1800, 'EUR', 'hourly', true, true, true, 'draft', 'employer'
);

select throws_ok(
  $$ insert into public.admin_roles (user_id, role)
     values ('a2840000-0000-4000-8000-000000000008', 'owner') $$,
  '23514', null, 'only the four approved explicit role names are accepted'
);

-- Each call runs with the caller's database role. Valid read targets prove the
-- allowed projections. Missing write targets distinguish the authorization
-- decision from the domain validation without changing the fixtures.
create function pg_temp.check_admin_scope(
  actor_number integer, label text, expected_permissions text[]
) returns setof text
language plpgsql
as $$
declare
  employer uuid := 'a2840000-0000-4000-8000-000000000012';
  vacancy uuid := 'a2840000-0000-4000-8000-000000000013';
  missing_id uuid := 'a2840000-0000-4000-8000-000000000099';
  can_verify boolean := 'review_verification' = any(expected_permissions);
  can_read boolean := 'read_moderation' = any(expected_permissions);
  verification_status text := case when can_verify then 'unavailable' else 'forbidden' end;
  moderation_status text := case when 'write_moderation' = any(expected_permissions) then 'unavailable' else 'forbidden' end;
  read_status text := case when can_read then 'ready' else 'forbidden' end;
begin
  perform set_config('request.jwt.claim.sub',
    'a2840000-0000-4000-8000-' || lpad(actor_number::text, 12, '0'), true);

  return next is(public.get_current_admin_permissions(), expected_permissions, label || ': exact permissions');
  return next is(public.is_current_user_verification_operator(), can_verify, label || ': compatibility check');
  return next is(exists(select 1 from public.list_pending_employer_verifications() where employer_profile_id = employer), can_verify, label || ': verification queue');
  return next is(exists(select 1 from public.get_employer_verification_review(employer)), can_verify, label || ': verification detail');
  return next is(public.approve_employer_verification(missing_id)->>'status', verification_status, label || ': approve');
  return next is(public.reject_employer_verification(missing_id, 'Test reason')->>'status', verification_status, label || ': reject');
  return next is(public.revoke_employer_verification(missing_id, 'Test reason')->>'status', moderation_status, label || ': revoke');
  return next is(exists(select 1 from public.list_employers_for_operator() where employer_profile_id = employer), can_read, label || ': employers list');
  return next is(public.get_employer_moderation_status(employer)->>'status', read_status, label || ': employer detail and audit');
  return next is(exists(select 1 from public.list_employer_vacancies_for_operator(employer) where vacancy_id = vacancy), can_read, label || ': employer vacancy list');
  return next is(public.get_vacancy_moderation_status(vacancy)->>'status', read_status, label || ': vacancy detail and audit');
  return next is(public.suspend_employer(missing_id, 'Test reason')->>'status', moderation_status, label || ': suspend');
  return next is(public.unsuspend_employer(missing_id)->>'status', moderation_status, label || ': unsuspend');
  return next is(public.moderate_vacancy(missing_id, 'Test reason')->>'status', moderation_status, label || ': moderate vacancy');
  return next is(public.restore_vacancy(missing_id)->>'status', moderation_status, label || ': restore vacancy');
  if 'read_metrics' = any(expected_permissions) then
    return next ok(public.get_m5_founder_metrics() ? 'core', label || ': aggregate metrics');
  else
    return next throws_ok('select public.get_m5_founder_metrics()', '42501', 'm5_metrics_forbidden', label || ': aggregate metrics denied');
  end if;
end;
$$;

set local role anon;
select throws_ok('select public.get_current_admin_permissions()', '42501', null, 'anonymous callers cannot execute the permissions RPC');
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub', 'a2840000-0000-4000-8000-000000000001', true);
select throws_ok('select * from public.admin_roles', '42501', null, 'even a superadmin cannot directly read grants through the application role');
select throws_ok(
  $$ insert into public.admin_roles (user_id, role) values (auth.uid(), 'superadmin') $$,
  '42501', null, 'application users cannot grant roles'
);
select throws_ok('update public.admin_roles set role = ''superadmin''', '42501', null, 'application users cannot elevate grants');
select throws_ok('delete from public.admin_roles', '42501', null, 'application users cannot remove an explicit deny to restore legacy access');
select throws_ok(
  'select klinnova_admin.permissions_for(auth.uid())',
  '42501', null, 'the arbitrary-user helper is private'
);

select * from pg_temp.check_admin_scope(1, 'superadmin', array['review_verification', 'read_moderation', 'write_moderation', 'read_metrics']);
select * from pg_temp.check_admin_scope(2, 'verifier', array['review_verification']);
select * from pg_temp.check_admin_scope(3, 'support replaces active legacy access', array['read_moderation']);
select * from pg_temp.check_admin_scope(4, 'analyst', array['read_metrics']);
select * from pg_temp.check_admin_scope(5, 'active legacy operator', array['review_verification', 'read_moderation', 'write_moderation', 'read_metrics']);
select * from pg_temp.check_admin_scope(6, 'inactive explicit grant overrides active legacy access', array[]::text[]);
select * from pg_temp.check_admin_scope(7, 'inactive legacy operator', array[]::text[]);
select * from pg_temp.check_admin_scope(8, 'ordinary account', array[]::text[]);
select * from pg_temp.check_admin_scope(9, 'soft-deleted Auth account', array[]::text[]);
select * from pg_temp.check_admin_scope(10, 'tombstoned app account', array[]::text[]);
select * from pg_temp.check_admin_scope(11, 'banned Auth account', array[]::text[]);

select set_config('request.jwt.claim.sub', 'a2840000-0000-4000-8000-000000000002', true);
select is(public.approve_employer_verification('a2840000-0000-4000-8000-000000000012')->>'status', 'ok', 'verifier approves through the canonical mutation');
select is(public.revoke_employer_verification('a2840000-0000-4000-8000-000000000012', 'Test reason')->>'status', 'forbidden', 'verifier cannot revoke an already approved employer');

select set_config('request.jwt.claim.sub', 'a2840000-0000-4000-8000-000000000003', true);
select is(
  public.get_employer_moderation_status('a2840000-0000-4000-8000-000000000012')->'audit_events'->0->>'event_type',
  'verification_approved',
  'support reads the existing audit projection for a verifier action'
);
select set_config('request.jwt.claim.sub', 'a2840000-0000-4000-8000-000000000001', true);
select is(public.revoke_employer_verification('a2840000-0000-4000-8000-000000000012', 'Test reason')->>'status', 'ok', 'superadmin can revoke through the existing canonical mutation');

reset role;
select * from finish();

rollback;
