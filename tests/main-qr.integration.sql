-- Empty disposable local PostgreSQL database only.
\set ON_ERROR_STOP on
\ir save-member.integration.sql
\ir ../supabase/migrations/008_main_qr.sql
set role anon;
do $$ begin
  begin perform public.main_qr_settings(); raise exception 'token leaked'; exception when insufficient_privilege then null; end;
  if public.main_qr_access('wrong') is not null then raise exception 'invalid token accepted'; end if;
end $$;
reset role;
set role authenticated;
set request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000102"}';
do $$ begin
  begin perform public.set_main_qr('enabled',true); raise exception 'unauthorized'; exception when insufficient_privilege then null; end;
  begin perform public.main_qr_settings(); raise exception 'token leaked'; exception when insufficient_privilege then null; end;
end $$;
set request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000101"}';
select set_config('test.main',public.main_qr_settings()->>'token',false) is not null;
reset role;
create function pg_temp.check_forms(a boolean,p boolean) returns void language plpgsql as $$
declare t text := current_setting('test.main'); v uuid;
begin
  if current_user <> 'service_role' then
    if public.main_qr_access(t) is distinct from jsonb_build_object('arc',a,'prayer',p) then raise exception 'incorrect state'; end if;
  end if;
  begin
    v := public.submit_arc_reflection(t,'[{"type":"affirmation","ministryAreaId":"00000000-0000-4000-8000-000000000001","content":"Main QR test entry"}]');
    if not a or v is null then raise exception 'unexpected ARC write'; end if;
  exception when invalid_parameter_value then if a then raise; end if; end;
  begin
    v := public.submit_prayer_request(t,null,true,'Main prayer test','Family','leader_only',null,false,false);
    if not p or v is null then raise exception 'unexpected prayer write'; end if;
  exception when invalid_parameter_value then if p then raise; end if; end;
end $$;
set role service_role;
select pg_temp.check_forms(false,false);
reset role;
select public.set_main_qr('enabled',true);
select pg_temp.check_forms(true,true);
select public.set_main_qr('arc',false);
select pg_temp.check_forms(false,true);
select public.set_main_qr('enabled',false);
select pg_temp.check_forms(false,false);
select public.set_main_qr('enabled',true);
select pg_temp.check_forms(false,true);
select public.set_main_qr('prayer',false);
select pg_temp.check_forms(false,false);
select public.set_main_qr('arc',true);
set role service_role;
select pg_temp.check_forms(true,false);
reset role;
select public.set_main_qr('enabled',false);
select public.create_event_with_qr('Independent','sunday_service',null,null,null,null,repeat('z',32));
select public.submit_prayer_request(repeat('z',32),null,true,'Event prayer test','Family','leader_only',null,false,false);
select 'PASS: stable main QR, independent forms, master, permissions and event separation';
