-- Empty disposable local PostgreSQL database only.
\set ON_ERROR_STOP on
\ir permanent-delete.integration.sql
\ir ../supabase/migrations/007_save_member.sql
set role authenticated;
set request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000104"}';
do $$ declare
  payload jsonb := '{"first_name":"Test","last_name":"Example","contact_number":"12345678","status":"regular"}';
  mid uuid; ministry uuid;
begin
  select id into ministry from public.ministries where active limit 1;
  mid := public.save_member(null,payload,array[ministry]);
  if not exists(select from public.members where id=mid and member_number is not null)
    or not exists(select from public.member_ministries where member_id=mid and ministry_id=ministry)
    then raise exception 'creation failed'; end if;
  begin
    perform public.save_member(mid,payload || '{"first_name":"Rejected"}'::jsonb,array[gen_random_uuid()]);
    raise exception 'invalid ministry accepted';
  exception when invalid_parameter_value then null; end;
  if not exists(select from public.members where id=mid and first_name='Test')
    or not exists(select from public.member_ministries where member_id=mid)
    then raise exception 'partial update'; end if;
  perform public.save_member(mid,payload || '{"first_name":"Edited"}'::jsonb,'{}');
  if exists(select from public.member_ministries where member_id=mid)
    or not exists(select from public.members where id=mid and first_name='Edited')
    then raise exception 'edit failed'; end if;
end $$;
set request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000101"}';
do $$ begin
  if (select count(*) from public.audit_logs where entity_type='member'
    and action in ('created','updated') and actor_id='00000000-0000-4000-8000-000000000104') <> 2
    then raise exception 'unexpected audit count'; end if;
end $$;
set request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000102"}';
do $$ begin
  begin perform public.save_member(null,'{}','{}'); raise exception 'unauthorized write';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
select 'PASS: member creation, edits, rollback, permissions and audit';
