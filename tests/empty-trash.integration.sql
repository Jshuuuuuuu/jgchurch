-- Use only on an EMPTY disposable local database.
\set ON_ERROR_STOP on
\ir main-qr.integration.sql
\ir ../supabase/migrations/009_empty_trash_optional_contacts.sql
set role authenticated;
set request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000104"}';
do $$ begin
  begin perform public.empty_trash('wrong','DELETE ALL'); raise exception 'unauthorized';
  exception when insufficient_privilege then null; end;
end $$;
set request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000101"}';
do $$ declare m uuid; e uuid; q uuid; rev text; n integer;
begin
  m := public.save_member(null,'{"first_name":"Test","last_name":"Member","status":"new"}','{}');
  if not exists(select from public.members where id=m and contact_number is null and email is null)
    then raise exception 'contact required'; end if;
  insert into public.members(first_name,last_name,archived,archived_at)
    select 'Test','Archived',true,now() from generate_series(1,55);
  select id,event_id into q,e from public.qr_tokens where token=repeat('z',32);
  perform public.set_record_trash('event',e,false);
  rev := public.trash_preview()->>'revision';
  perform public.set_record_trash('qr',q,false);
  begin perform public.empty_trash(rev,'DELETE ALL'); raise exception 'stale preview';
  exception when invalid_parameter_value then null; end;
  rev := public.trash_preview()->>'revision';
  begin perform public.empty_trash(rev,'DELETE'); raise exception 'bad confirmation';
  exception when invalid_parameter_value then null; end;
  n := public.empty_trash(rev,'DELETE ALL');
  if n<>57 or exists(select from public.list_trash()) or not exists(select from public.members where id=m)
    or not exists(select from public.main_qr_settings()) then raise exception 'scope incorrect %',n; end if;
end $$;
reset role;
select 'PASS: optional contacts, all pages, permissions, confirmation and stale preview';
