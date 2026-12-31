-- Rollback for 20261230_on_call_sos_parity. Restores the previous function bodies exactly.
begin;
set local check_function_bodies=off; -- one restored function was already broken; restore it as it was
drop trigger if exists oc_a_service_launch_guard on public.oc_bookings;
drop trigger if exists oc_completion_proof_guard on public.oc_bookings;
drop function if exists private.oc_service_launch_guard(),private.oc_completion_proof_guard(),public.oc_open_services(),public.oc_booking_live(uuid),public.oc_provider_submit_proof(uuid,text),public.oc_ops_live_board(),public.oc_join(text),public.oc_ops_applications(),public.oc_ops_launch_list(),public.oc_ops_set_service_open(text,boolean),public.oc_quote_service(text,double precision,double precision);
drop function if exists public.oc_request_service(text,text,text,text,double precision,double precision,numeric,text,timestamp,text,text);
drop function if exists private.oc_market_timezone(text),private.oc_quote(text,double precision,double precision);
drop index if exists public.oc_bookings_customer_request_key;
alter table public.oc_bookings drop column if exists request_key;
-- Keeps a copy of which services were opened, in case the change is applied again.
alter table if exists public.oc_service_launch rename to oc_service_launch_retired;
drop function if exists public.oc_ops_set_type_open(text,boolean),public.oc_ops_set_service_price(text,numeric,text);
-- The starting list. New services nobody has used are removed; any that were used are switched off and kept.
alter policy oc_catalog_public_read on public.oc_service_catalog using (is_active);
drop table if exists public.oc_provider_type_services cascade; drop table if exists public.oc_provider_types;
delete from public.oc_service_catalog c where c.id=any(array['leak_repair','clogged_drain','toilet_repair','water_heater','outlet_repair','lighting_install','breaker_repair','ac_service','heating_service','hvac_diagnostic','home_lockout','lock_replacement','rekeying','wall_mounting','refrigerator_repair','washer_repair','dryer_repair','oven_repair','garage_door_repair','garage_opener','garage_door_install','carpet_cleaning','rug_cleaning','upholstery_cleaning','window_interior','window_exterior','driveway_washing','siding_washing','patio_washing','insect_treatment','rodent_control','pest_prevention','furniture_removal','debris_removal','property_cleanout','closet_organization','garage_organization','storage_organization','planting','tree_trimming','tree_removal','stump_grinding','gutter_repair','gutter_maintenance','pool_cleaning','pool_equipment','interior_painting','exterior_painting','woodwork','cabinetry','shelving','hardwood_flooring','laminate_flooring','tile_flooring','carpet_flooring','roof_inspection','roof_repair','roof_maintenance','drywall_patching','drywall_install','drywall_repair','camera_install','furniture_moving'])
  and not exists(select 1 from public.oc_bookings where service_id=c.id) and not exists(select 1 from public.oc_provider_services where service_id=c.id) and not exists(select 1 from public.oc_application_service_matches where service_id=c.id);
update public.oc_service_catalog set is_active=false where id=any(array['leak_repair','clogged_drain','toilet_repair','water_heater','outlet_repair','lighting_install','breaker_repair','ac_service','heating_service','hvac_diagnostic','home_lockout','lock_replacement','rekeying','wall_mounting','refrigerator_repair','washer_repair','dryer_repair','oven_repair','garage_door_repair','garage_opener','garage_door_install','carpet_cleaning','rug_cleaning','upholstery_cleaning','window_interior','window_exterior','driveway_washing','siding_washing','patio_washing','insect_treatment','rodent_control','pest_prevention','furniture_removal','debris_removal','property_cleanout','closet_organization','garage_organization','storage_organization','planting','tree_trimming','tree_removal','stump_grinding','gutter_repair','gutter_maintenance','pool_cleaning','pool_equipment','interior_painting','exterior_painting','woodwork','cabinetry','shelving','hardwood_flooring','laminate_flooring','tile_flooring','carpet_flooring','roof_inspection','roof_repair','roof_maintenance','drywall_patching','drywall_install','drywall_repair','camera_install','furniture_moving']);
grant execute on function public.oc_request_market_service(text,text,text,text,double precision,double precision,timestamptz,text,text) to authenticated;
CREATE OR REPLACE FUNCTION private.oc_provider_core_dispatch_ready(p_provider_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'private'
AS $function$
  select coalesce((select u.role='provider' and u.status='active' and u.auth_id is not null and p.approval_status='active'
    and p.stripe_onboarding_complete and p.stripe_payouts_enabled and a.status='approved'
    and not exists(select 1 from public.oc_provider_verification_checks v where v.application_id=a.id and v.required and v.check_type in ('identity','background','skills','service_area') and v.status<>'passed')
    and not exists(select 1 from public.oc_provider_verification_checks v where v.application_id=a.id and v.required and v.check_type='vehicle' and v.status not in ('passed','waived'))
  from public.oc_provider_profiles p join public.oc_users u on u.id=p.user_id join public.oc_provider_applications a on a.id=p.provider_application_id where p.id=p_provider_id),false)
$function$
;
CREATE OR REPLACE FUNCTION public.oc_public_service_coverage_v2()
 RETURNS TABLE(service_id text, service_name text, verified_supply_count bigint, live_supply_count bigint, has_verified_supply boolean, has_live_supply boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'auth'
AS $function$
with eligible as (
  select distinct
    ps.service_id,
    p.id as provider_id,
    (
      coalesce(p.is_available,false)
      and exists (
        select 1
        from public.oc_provider_locations l
        where l.provider_id=p.id
          and coalesce(l.is_on_duty,false)
          and l.updated_at >= now() - interval '15 minutes'
      )
    ) as live_now
  from public.oc_provider_services ps
  join public.oc_provider_profiles p
    on p.id=ps.provider_id
   and coalesce(ps.is_active,false)
   and p.approval_status='approved'
   and coalesce(p.identity_verified,false)
   and p.background_check_status in ('passed','cleared','approved')
   and coalesce(p.service_area_verified,false)
   and p.stripe_account_api_version='v2'
   and p.stripe_transfer_status='active'
  join public.oc_users u
    on u.id=p.user_id
   and u.status='active'
   and u.auth_id is not null
  join auth.users au
    on au.id=u.auth_id
   and coalesce((au.raw_app_meta_data->>'test_account')::boolean,false)=false
   and coalesce((au.raw_app_meta_data->>'enterprise_test_account')::boolean,false)=false
  join public.oc_service_catalog c
    on c.id=ps.service_id
   and c.is_active
   and (not coalesce(c.requires_license,false) or coalesce(p.license_verified,false))
   and (not coalesce(c.requires_insurance,false) or coalesce(p.insurance_verified,false))
)
select
  c.id,
  c.name,
  count(distinct e.provider_id)::bigint as verified_supply_count,
  count(distinct e.provider_id) filter(where e.live_now)::bigint as live_supply_count,
  (count(distinct e.provider_id)>0) as has_verified_supply,
  (count(distinct e.provider_id) filter(where e.live_now)>0) as has_live_supply
from public.oc_service_catalog c
left join eligible e on e.service_id=c.id
where c.is_active
group by c.id,c.name;
$function$
;
CREATE OR REPLACE FUNCTION public.oc_provider_opportunities()
 RETURNS TABLE(booking_id uuid, service_name text, category_name text, request_type text, market_city text, market_state text, scheduled_at timestamp with time zone, customer_total numeric, estimated_provider_payout numeric, created_at timestamp with time zone, distance_miles numeric, eta_minutes integer, match_score numeric)
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'private'
AS $function$
  select a.booking_id,a.service_name,a.category_name,a.request_type,a.market_city,a.market_state,a.scheduled_at,
         a.customer_total,a.estimated_provider_payout,a.created_at,a.distance_miles,a.eta_minutes,a.match_score
  from public.oc_provider_active_offers() a;
$function$
;
CREATE OR REPLACE FUNCTION private.oc_dispatch_one_booking(p_booking_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'private'
AS $function$
declare b public.oc_bookings%rowtype; c record; v_radius integer; v_offer_id integer; v_score numeric; v_next_radius integer; v_fee_pct numeric; v_payout_cents integer; v_base_cents integer;
begin
  select * into b from public.oc_bookings where id=p_booking_id for update;
  if not found or b.provider_id is not null or b.status not in ('pending','matching') then return jsonb_build_object('result','not_dispatchable'); end if;
  if b.request_type<>'on_demand' and b.scheduled_at is not null and b.scheduled_at>now()+interval '45 minutes' then return jsonb_build_object('result','scheduled_not_ready'); end if;
  if exists(select 1 from public.oc_booking_offers o where o.booking_id=b.id and o.status='pending' and o.expires_at>now()) then return jsonb_build_object('result','active_offer_exists'); end if;
  v_radius:=greatest(5,least(coalesce(b.match_radius_miles,5),50));

  select p.id provider_id,u.id user_id,u.full_name,u.first_name,
    round((public.st_distancesphere(public.st_makepoint(l.lng::double precision,l.lat::double precision),public.st_makepoint(b.lng::double precision,b.lat::double precision))/1609.344)::numeric,1) distance_miles,
    private.marketplace_road_eta_minutes((public.st_distancesphere(public.st_makepoint(l.lng::double precision,l.lat::double precision),public.st_makepoint(b.lng::double precision,b.lat::double precision))/1609.344)::numeric,now()) eta_minutes,
    p.rating,p.total_jobs,l.updated_at,
    private.oc_match_score(
      (public.st_distancesphere(public.st_makepoint(l.lng::double precision,l.lat::double precision),public.st_makepoint(b.lng::double precision,b.lat::double precision))/1609.344)::numeric,
      v_radius,p.rating,p.total_jobs
    ) match_score
    into c
  from public.oc_provider_profiles p
  join public.oc_users u on u.id=p.user_id
  join lateral(select lat,lng,updated_at from public.oc_provider_locations where provider_id=p.id and is_on_duty and updated_at>=now()-interval '5 minutes' order by updated_at desc limit 1) l on true
  where p.is_available and private.oc_provider_service_dispatch_ready(p.id,b.service_id)
    and not exists(select 1 from public.oc_booking_offers old where old.booking_id=b.id and old.provider_id=p.id)
    and b.lat is not null and b.lng is not null
    and (public.st_distancesphere(public.st_makepoint(l.lng::double precision,l.lat::double precision),public.st_makepoint(b.lng::double precision,b.lat::double precision))/1609.344)<=least(v_radius,greatest(p.service_area_radius,1))
  order by match_score desc,
           l.updated_at desc,
           public.st_distancesphere(public.st_makepoint(l.lng::double precision,l.lat::double precision),public.st_makepoint(b.lng::double precision,b.lat::double precision)) asc
  limit 1;

  if c.provider_id is null then
    v_next_radius:=private.oc_next_dispatch_radius(v_radius);
    if v_next_radius>v_radius then
      update public.oc_bookings set status='matching',match_radius_miles=v_next_radius,updated_at=now() where id=b.id;
      insert into public.oc_booking_events(booking_id,event_type,actor_role,description,metadata) values(b.id,'dispatch_radius_expanded','system','No eligible provider accepted in current radius',jsonb_build_object('from_radius',v_radius,'to_radius',v_next_radius));
      return jsonb_build_object('result','radius_expanded','radius',v_next_radius);
    end if;
    return jsonb_build_object('result','no_provider_at_max_radius','radius',50);
  end if;

  v_score:=c.match_score;
  v_fee_pct:=private.oc_platform_fee_percent(b.category_id,b.service_id,b.market_city,b.market_state);
  v_base_cents:=coalesce(b.total_price_cents,b.estimated_price_cents,0);
  v_payout_cents:=round(v_base_cents*(1-v_fee_pct/100.0))::integer;
  insert into public.oc_booking_offers(booking_id,provider_id,status,offered_at,expires_at,distance_miles,estimated_arrival_min)
  values(b.id,c.provider_id,'pending',now(),now()+interval '45 seconds',c.distance_miles,c.eta_minutes)
  on conflict(booking_id,provider_id) do nothing returning id into v_offer_id;
  if v_offer_id is null then return jsonb_build_object('result','provider_already_tried'); end if;
  update public.oc_bookings set status='matching',match_attempts=coalesce(match_attempts,0)+1,providers_notified=coalesce(providers_notified,0)+1,match_radius_miles=v_radius,updated_at=now() where id=b.id;
  insert into public.oc_dispatch_log(booking_id,provider_id,response,distance_miles,eta_minutes) values(b.id,c.provider_id,'offered',c.distance_miles,c.eta_minutes);
  insert into public.oc_notifications(user_id,booking_id,type,title,body,action_url,metadata)
  values(c.user_id,b.id,'provider_offer','New ON CALL opportunity',b.service_name||' · quality match '||coalesce(v_score::text,'?')||'% · about '||coalesce(c.distance_miles::text,'?')||' mi away'||case when v_base_cents>0 then ' · est. payout $'||to_char(v_payout_cents/100.0,'FM999999990.00') else ' · quote on site' end,'/provider',jsonb_build_object('offer_id',v_offer_id,'expires_at',now()+interval '45 seconds','distance_miles',c.distance_miles,'eta_minutes',c.eta_minutes,'match_score',v_score,'estimated_provider_payout_cents',case when v_base_cents>0 then v_payout_cents else null end,'platform_fee_percent',v_fee_pct,'ranking_model','provider-quality-first-v2'));
  return jsonb_build_object('result','offer_created','offer_id',v_offer_id,'provider_id',c.provider_id,'radius',v_radius,'expires_seconds',45,'match_score',v_score,'ranking_model','provider-quality-first-v2');
end;
$function$
;
alter table if exists public.oc_service_launch_log rename to oc_service_launch_log_retired;
commit;
