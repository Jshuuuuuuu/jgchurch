-- Install before deploying the member form. No existing records are changed.
begin;
create function public.save_member(p_id uuid, p_member jsonb, p_ministries uuid[])
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  v_id uuid;
  m public.members%rowtype;
begin
  if not public.has_role(array['super_admin','membership_admin']) then
    raise exception 'Forbidden' using errcode = '42501';
  end if;
  if p_ministries is null or cardinality(p_ministries) > 30 then
    raise exception 'Invalid ministry selection' using errcode = '22023';
  end if;
  select * into m from jsonb_populate_record(null::public.members, p_member);
  if p_id is null then
    insert into public.members(first_name,middle_name,last_name,birthdate,contact_number,
      email,address,status,date_joined,administrative_notes)
    values(m.first_name,m.middle_name,m.last_name,m.birthdate,m.contact_number,
      m.email,m.address,m.status,m.date_joined,m.administrative_notes)
    returning id into v_id;
  else
    update public.members set first_name=m.first_name, middle_name=m.middle_name,
      last_name=m.last_name, birthdate=m.birthdate, contact_number=m.contact_number,
      email=m.email, address=m.address, status=m.status, date_joined=m.date_joined,
      administrative_notes=m.administrative_notes
    where id=p_id and not archived returning id into v_id;
    if not found then raise exception 'Member unavailable' using errcode = '22023'; end if;
    -- Inactive ministries are hidden on the form. Preserve those assignments.
    delete from public.member_ministries mm using public.ministries ministry
      where mm.member_id=v_id and mm.ministry_id=ministry.id and ministry.active
      and not (mm.ministry_id=any(p_ministries));
  end if;
  if exists(select 1 from unnest(p_ministries) as selected(mid)
    where not exists(select 1 from public.ministries where id=selected.mid and active)) then
    raise exception 'Ministry unavailable' using errcode = '22023';
  end if;
  insert into public.member_ministries(member_id,ministry_id)
    select v_id, id from public.ministries where active and id=any(p_ministries)
    on conflict do nothing;
  insert into public.audit_logs(actor_id,action,entity_type,entity_id)
    values(auth.uid(),case when p_id is null then 'created' else 'updated' end,'member',v_id);
  return v_id;
end $$;
revoke all on function public.save_member(uuid,jsonb,uuid[]) from public,anon;
grant execute on function public.save_member(uuid,jsonb,uuid[]) to authenticated;
commit;
