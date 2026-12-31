-- ON CALL: S.O.S. parity (additive, oc_* only). See README.md. Rollback: *.down.sql
begin;

-- 1. Launch registry. Empty on purpose: nothing is bookable until the founder opens it.
create table if not exists public.oc_service_launch(
  service_id text primary key references public.oc_service_catalog(id),
  is_open boolean not null default false,
  opened_by text, opened_at timestamptz, note text,
  updated_at timestamptz not null default now()
);
alter table public.oc_service_launch enable row level security;
revoke all on public.oc_service_launch from anon,authenticated;
grant all on public.oc_service_launch to service_role;

create or replace function public.oc_open_services() returns setof text
language sql stable security definer set search_path to 'pg_catalog','public' as $$
  select l.service_id from public.oc_service_launch l join public.oc_service_catalog c on c.id=l.service_id and c.is_active where l.is_open $$;
revoke all on function public.oc_open_services() from public;
grant execute on function public.oc_open_services() to anon,authenticated,service_role;

-- Runs on every insert, whichever function or role made it.
create or replace function private.oc_service_launch_guard() returns trigger
language plpgsql security definer set search_path to 'pg_catalog','public' as $$
begin
  if new.service_id is null or not exists(select 1 from public.oc_service_launch l where l.service_id=new.service_id and l.is_open) then
    raise exception 'Booking is closed for this service. No booking was created.' using errcode='P0001';
  end if;
  return new;
end $$;
revoke all on function private.oc_service_launch_guard() from public;
drop trigger if exists oc_a_service_launch_guard on public.oc_bookings;
create trigger oc_a_service_launch_guard before insert on public.oc_bookings for each row execute function private.oc_service_launch_guard();

-- 2. Booking request: by service ID, with price check, territory check, local time and no duplicates.
alter table public.oc_bookings add column if not exists request_key text;
create unique index if not exists oc_bookings_customer_request_key on public.oc_bookings(customer_id,request_key) where request_key is not null;

create or replace function private.oc_market_timezone(p_state text) returns text language sql immutable set search_path to 'pg_catalog' as $$
  select case upper(trim(p_state)) when 'TX' then 'America/Chicago' when 'NV' then 'America/Los_Angeles' when 'CA' then 'America/Los_Angeles' when 'AZ' then 'America/Phoenix' else 'America/New_York' end $$;

-- The full price a customer will be asked to approve: hours, busy-time rate and tax included.
create or replace function private.oc_quote(p_service_id text,p_lat double precision,p_lng double precision) returns jsonb
language plpgsql stable security definer set search_path to 'pg_catalog','public','private' as $function$
declare s public.oc_service_catalog%rowtype; v_units numeric:=1; v_rate numeric; v_sub integer; v_tax integer;
begin
  select * into s from public.oc_service_catalog where id=p_service_id and is_active; if not found then raise exception 'Selected service is unavailable'; end if;
  if s.pricing_unit='hourly' then v_units:=coalesce(s.duration_minutes,60)::numeric/60.0; elsif s.pricing_unit='daily' then v_units:=ceil(coalesce(s.duration_minutes,1440)::numeric/1440.0); end if;
  v_rate:=coalesce(private.oc_surge_for_point(p_lat,p_lng),1.00);
  v_sub:=round(round(round(s.base_price*100)*v_units)*v_rate)::integer;
  v_tax:=round(v_sub*coalesce((private.oc_zone_for_point(p_lat,p_lng)).tax_rate_percent,0)/100.0)::integer;
  return jsonb_build_object('unit',s.pricing_unit,'units',round(v_units,2),'base_price',s.base_price,'busy_rate',v_rate,'subtotal',v_sub/100.0,'tax',v_tax/100.0,'total',(v_sub+v_tax)/100.0,'estimate',s.pricing_unit='starting');
end $function$;
create or replace function public.oc_quote_service(p_service_id text,p_lat double precision,p_lng double precision) returns jsonb
language sql stable security definer set search_path to 'pg_catalog','public','private' as $$ select private.oc_quote(p_service_id,p_lat,p_lng) $$;
revoke all on function private.oc_quote(text,double precision,double precision),public.oc_quote_service(text,double precision,double precision) from public,anon,authenticated;
grant execute on function public.oc_quote_service(text,double precision,double precision) to authenticated,service_role;
grant execute on function private.oc_quote(text,double precision,double precision) to service_role;

create or replace function public.oc_request_service(
  p_service_id text,p_address text,p_city text,p_state text,p_lat double precision,p_lng double precision,
  p_expected_price numeric,p_request_key text,p_scheduled_local timestamp default null,p_recurring_rule text default null,p_notes text default null
) returns public.oc_bookings
language plpgsql security definer set search_path to 'pg_catalog','public','private' as $$
declare v_customer uuid; v_service public.oc_service_catalog%rowtype; v_booking public.oc_bookings%rowtype; v_at timestamptz;
begin
  select id into v_customer from public.oc_users where auth_id=auth.uid() and role='customer' and status='active';
  if v_customer is null then raise exception 'Active ON CALL customer account required' using errcode='42501'; end if;
  if coalesce(length(p_request_key),0) not between 16 and 100 then raise exception 'A request key is required'; end if;
  perform pg_advisory_xact_lock(hashtextextended('oc_request:'||v_customer::text,0));
  select * into v_booking from public.oc_bookings where customer_id=v_customer and request_key=p_request_key;
  if found then return v_booking; end if;

  select * into v_service from public.oc_service_catalog where id=p_service_id and is_active;
  if not found or not exists(select 1 from public.oc_service_launch where service_id=p_service_id and is_open) then
    raise exception 'Booking is closed for this service. No booking was created.' using errcode='P0001'; end if;
  if coalesce(trim(p_address),'') !~ '[0-9]+.*[A-Za-z]' then raise exception 'Enter the street number and street name.'; end if;
  if p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180 then
    raise exception 'Set the service location on the map so the closest provider can be found.'; end if;
  if not exists(select 1 from public.oc_service_zones z where z.is_active and lower(z.city)=lower(trim(p_city)) and upper(z.state_code)=upper(trim(p_state))
       and public.st_distancesphere(public.st_makepoint(z.center_lng::double precision,z.center_lat::double precision),public.st_makepoint(p_lng,p_lat))/1609.344<=25) then
    raise exception 'ON CALL does not serve this location yet. No booking was created.' using errcode='P0001'; end if;
  if p_scheduled_local is not null then
    v_at:=p_scheduled_local at time zone private.oc_market_timezone(p_state);
    if v_at<now()+interval '15 minutes' then raise exception 'Choose a time at least 15 minutes from now.'; end if;
    if v_at>now()+interval '180 days' then raise exception 'Choose a time within the next 6 months.'; end if;
  elsif exists(select 1 from public.oc_bookings where customer_id=v_customer and service_id=p_service_id and request_type='on_demand' and status in ('pending','matching','assigned','en_route','on_site','working')) then
    raise exception 'You already have this service in progress. Open it from Bookings.' using errcode='P0001';
  end if;

  -- p_expected_price is the subtotal the customer was shown. Any difference stops the request.
  if p_expected_price is distinct from (private.oc_quote(p_service_id,p_lat,p_lng)->>'subtotal')::numeric then
    raise exception 'The price for this service changed. Review the new price and try again.' using errcode='P0001'; end if;
  v_booking:=public.oc_request_market_service(p_service_id,p_address,p_city,p_state,p_lat,p_lng,v_at,p_recurring_rule,p_notes);
  if v_booking.estimated_price_cents is distinct from round(p_expected_price*100)::integer then
    raise exception 'The price for this service changed. Review the new price and try again.' using errcode='P0001'; end if;
  update public.oc_bookings set request_key=p_request_key where id=v_booking.id;
  if v_at is null then perform private.oc_dispatch_one_booking(v_booking.id); end if;
  select * into v_booking from public.oc_bookings where id=v_booking.id;
  return v_booking;
end $$;
revoke all on function public.oc_request_service(text,text,text,text,double precision,double precision,numeric,text,timestamp,text,text) from public,anon;
grant execute on function public.oc_request_service(text,text,text,text,double precision,double precision,numeric,text,timestamp,text,text) to authenticated,service_role;
revoke execute on function public.oc_request_market_service(text,text,text,text,double precision,double precision,timestamptz,text,text) from authenticated;

-- 3. Expired paperwork takes a provider out of dispatch.
create or replace function private.oc_provider_core_dispatch_ready(p_provider_id uuid) returns boolean
language sql stable security definer set search_path to 'pg_catalog','public','private' as $function$
  select coalesce((select u.role='provider' and u.status='active' and u.auth_id is not null and p.approval_status='active'
    and p.stripe_onboarding_complete and p.stripe_payouts_enabled and a.status='approved'
    and not exists(select 1 from public.oc_provider_verification_checks v where v.application_id=a.id and v.required and v.check_type in ('identity','background','skills','service_area') and v.status<>'passed')
    and not exists(select 1 from public.oc_provider_verification_checks v where v.application_id=a.id and v.required and v.check_type='vehicle' and v.status not in ('passed','waived'))
    and not exists(select 1 from public.oc_provider_verification_checks v where v.application_id=a.id and v.required and v.expires_at is not null and v.expires_at<=now())
  from public.oc_provider_profiles p join public.oc_users u on u.id=p.user_id join public.oc_provider_applications a on a.id=p.provider_application_id where p.id=p_provider_id),false)
$function$;

-- 4. Coverage looked for approval_status='approved', but activation writes 'active', so it was always zero.
--    It now asks the same question dispatch asks.
create or replace function public.oc_public_service_coverage_v2()
returns table(service_id text,service_name text,verified_supply_count bigint,live_supply_count bigint,has_verified_supply boolean,has_live_supply boolean)
language sql stable security definer set search_path to 'pg_catalog','public','private','auth' as $function$
with eligible as (
  select ps.service_id,p.id provider_id,
    (p.is_available and exists(select 1 from public.oc_provider_locations l where l.provider_id=p.id and l.is_on_duty and l.updated_at>=now()-interval '5 minutes')) live_now
  from public.oc_provider_services ps join public.oc_provider_profiles p on p.id=ps.provider_id join public.oc_users u on u.id=p.user_id join auth.users au on au.id=u.auth_id
  where ps.is_active and private.oc_provider_service_dispatch_ready(p.id,ps.service_id)
    and coalesce((au.raw_app_meta_data->>'test_account')::boolean,false)=false
    and coalesce((au.raw_app_meta_data->>'enterprise_test_account')::boolean,false)=false
)
select c.id,c.name,count(distinct e.provider_id)::bigint,count(distinct e.provider_id) filter(where e.live_now)::bigint,
  count(distinct e.provider_id)>0,count(distinct e.provider_id) filter(where e.live_now)>0
from public.oc_service_catalog c left join eligible e on e.service_id=c.id where c.is_active group by c.id,c.name;
$function$;

-- 5. This feed asked for columns that no longer exist and failed on every call.
create or replace function public.oc_provider_opportunities()
returns table(booking_id uuid,service_name text,category_name text,request_type text,market_city text,market_state text,scheduled_at timestamptz,customer_total numeric,estimated_provider_payout numeric,created_at timestamptz,distance_miles numeric,eta_minutes integer,match_score numeric)
language sql security definer set search_path to 'pg_catalog','public','private' as $function$
  select a.booking_id,a.service_name,a.category_name,a.request_type,a.market_city,a.market_state,a.scheduled_at,
         a.customer_total_cents/100.0,a.estimated_provider_payout_cents/100.0,a.created_at,a.distance_miles,a.eta_minutes,a.match_score
  from public.oc_provider_active_offers() a;
$function$;

-- 6. Dispatch: closest provider first, 2 minutes to answer, then the next closest. One alert per offer.
create or replace function private.oc_dispatch_one_booking(p_booking_id uuid) returns jsonb
language plpgsql security definer set search_path to 'pg_catalog','public','private' as $function$
declare b public.oc_bookings%rowtype; c record; v_radius integer; v_next integer; v_offer integer; v_window constant interval:=interval '120 seconds';
begin
  select * into b from public.oc_bookings where id=p_booking_id for update;
  if not found or b.provider_id is not null or b.status not in ('pending','matching') then return jsonb_build_object('result','not_dispatchable'); end if;
  if b.request_type<>'on_demand' and b.scheduled_at is not null and b.scheduled_at>now()+interval '45 minutes' then return jsonb_build_object('result','scheduled_not_ready'); end if;
  if b.lat is null or b.lng is null then return jsonb_build_object('result','missing_location'); end if;
  if exists(select 1 from public.oc_booking_offers o where o.booking_id=b.id and o.status='pending' and o.expires_at>now()) then return jsonb_build_object('result','active_offer_exists'); end if;
  v_radius:=greatest(5,least(coalesce(b.match_radius_miles,5),50));
  loop
    select x.* into c from (
      select p.id provider_id,p.rating,p.total_jobs,p.service_area_radius,l.updated_at,
        public.st_distancesphere(public.st_makepoint(l.lng::double precision,l.lat::double precision),public.st_makepoint(b.lng::double precision,b.lat::double precision))/1609.344 miles
      from public.oc_provider_profiles p
      join lateral(select lat,lng,updated_at from public.oc_provider_locations where provider_id=p.id and is_on_duty and updated_at>=now()-interval '5 minutes' order by updated_at desc limit 1) l on true
      where p.is_available and p.user_id is distinct from b.customer_id and private.oc_provider_service_dispatch_ready(p.id,b.service_id)
        and not exists(select 1 from public.oc_booking_offers old where old.booking_id=b.id and old.provider_id=p.id)
        and not exists(select 1 from public.oc_booking_offers busy where busy.provider_id=p.id and busy.status='pending' and busy.expires_at>now())
        and not exists(select 1 from public.oc_bookings j where j.provider_id=p.id and (j.status in ('en_route','on_site','working') or (j.status='assigned' and j.request_type='on_demand')))
    ) x where x.miles<=least(v_radius,greatest(x.service_area_radius,1))
    order by x.miles,private.oc_match_score(x.miles::numeric,v_radius,x.rating,x.total_jobs) desc limit 1;
    exit when c.provider_id is not null;
    v_next:=private.oc_next_dispatch_radius(v_radius);
    exit when v_next<=v_radius;
    insert into public.oc_booking_events(booking_id,event_type,actor_role,description,metadata) values(b.id,'dispatch_radius_expanded','system','Search widened',jsonb_build_object('from_radius',v_radius,'to_radius',v_next));
    v_radius:=v_next;
  end loop;
  update public.oc_bookings set status='matching',match_radius_miles=v_radius,updated_at=now() where id=b.id;
  if c.provider_id is null then return jsonb_build_object('result','no_provider_at_max_radius','radius',v_radius); end if;

  insert into public.oc_booking_offers(booking_id,provider_id,status,offered_at,expires_at,distance_miles,estimated_arrival_min)
  values(b.id,c.provider_id,'pending',now(),now()+v_window,round(c.miles::numeric,1),private.marketplace_road_eta_minutes(c.miles::numeric,now()))
  on conflict(booking_id,provider_id) do nothing returning id into v_offer;
  if v_offer is null then return jsonb_build_object('result','provider_already_tried'); end if;
  update public.oc_bookings set match_attempts=coalesce(match_attempts,0)+1,providers_notified=coalesce(providers_notified,0)+1 where id=b.id;
  insert into public.oc_dispatch_log(booking_id,provider_id,response,distance_miles,eta_minutes) values(b.id,c.provider_id,'offered',round(c.miles::numeric,1),private.marketplace_road_eta_minutes(c.miles::numeric,now()));
  return jsonb_build_object('result','offer_created','offer_id',v_offer,'provider_id',c.provider_id,'radius',v_radius,'expires_seconds',120,'ranking_model','nearest-first-v3');
end $function$;

-- 7. What the customer may see about their own booking. ETA only from fresh GPS.
create or replace function public.oc_booking_live(p_booking_id uuid) returns jsonb
language plpgsql stable security definer set search_path to 'pg_catalog','public','private' as $$
declare b public.oc_bookings%rowtype; v jsonb;
begin
  select k.* into b from public.oc_bookings k join public.oc_users u on u.id=k.customer_id where k.id=p_booking_id and u.auth_id=auth.uid();
  if not found then raise exception 'Booking not found' using errcode='42501'; end if;
  if b.provider_id is null or b.status not in ('assigned','en_route','on_site','working') then
    return jsonb_build_object('status',b.status,'searching',b.provider_id is null and b.status in ('pending','matching'),'radius_miles',b.match_radius_miles,'providers_asked',b.providers_notified);
  end if;
  select jsonb_build_object('status',b.status,'searching',false,
    'provider',jsonb_build_object('name',coalesce(nullif(u.first_name,''),'Your provider')||coalesce(' '||nullif(left(u.last_name,1),'')||'.',''),'rating',p.rating,'jobs',p.total_jobs),
    'position',case when l.updated_at>=now()-interval '5 minutes' then jsonb_build_object('lat',l.lat,'lng',l.lng,'updated_at',l.updated_at) end,
    'eta_minutes',case when b.status in ('assigned','en_route') and l.updated_at>=now()-interval '5 minutes' and b.lat is not null then
      private.marketplace_road_eta_minutes((public.st_distancesphere(public.st_makepoint(l.lng::double precision,l.lat::double precision),public.st_makepoint(b.lng::double precision,b.lat::double precision))/1609.344)::numeric,now()) end) into v
  from public.oc_provider_profiles p join public.oc_users u on u.id=p.user_id
  left join lateral(select lat,lng,updated_at from public.oc_provider_locations where provider_id=p.id order by updated_at desc nulls last limit 1) l on true where p.id=b.provider_id;
  return v;
end $$;
revoke all on function public.oc_booking_live(uuid) from public,anon; grant execute on function public.oc_booking_live(uuid) to authenticated,service_role;

-- 8. Completion proof: a job can only be completed after the provider records what was done.
create or replace function public.oc_provider_submit_proof(p_booking_id uuid,p_notes text) returns boolean
language plpgsql security definer set search_path to 'pg_catalog','public','private' as $$
begin
  if length(trim(coalesce(p_notes,'')))<5 then raise exception 'Describe what you completed.'; end if;
  if not exists(select 1 from public.oc_bookings where id=p_booking_id and provider_id=private.oc_current_provider_id() and status='working') then raise exception 'Active job required' using errcode='42501'; end if;
  insert into public.oc_booking_events(booking_id,event_type,actor_id,actor_role,description,metadata)
  values(p_booking_id,'completion_proof',private.oc_current_user_id(),'provider',left(trim(p_notes),2000),jsonb_build_object('provider_id',private.oc_current_provider_id()));
  return true;
end $$;
revoke all on function public.oc_provider_submit_proof(uuid,text) from public,anon; grant execute on function public.oc_provider_submit_proof(uuid,text) to authenticated,service_role;
create or replace function private.oc_completion_proof_guard() returns trigger language plpgsql security definer set search_path to 'pg_catalog','public' as $$
begin
  if new.status='completed' and old.status='working' and not exists(select 1 from public.oc_booking_events where booking_id=new.id and event_type='completion_proof') then
    raise exception 'Record what you completed before finishing the job.' using errcode='P0001'; end if;
  return new;
end $$;
revoke all on function private.oc_completion_proof_guard() from public;
drop trigger if exists oc_completion_proof_guard on public.oc_bookings;
create trigger oc_completion_proof_guard before update of status on public.oc_bookings for each row execute function private.oc_completion_proof_guard();

-- 9. Operator live board, same idea as the S.O.S. board.
create or replace function public.oc_ops_live_board() returns jsonb
language plpgsql stable security definer set search_path to 'pg_catalog','public','private' as $$
declare v jsonb; v_day timestamptz:=date_trunc('day',now() at time zone 'America/New_York') at time zone 'America/New_York';
begin
  if not private.is_marketplace_operator(auth.uid()) then raise exception 'Operator access required' using errcode='42501'; end if;
  select jsonb_build_object('generated_at',now(),
    'counts',jsonb_build_object(
      'customers',(select count(*) from public.oc_users where role='customer' and status='active'),
      'providers',(select count(*) from public.oc_provider_profiles),
      'providers_ready',(select count(*) from public.oc_provider_profiles p where private.oc_provider_core_dispatch_ready(p.id)),
      'providers_online',(select count(*) from public.oc_provider_profiles p where p.is_available and exists(select 1 from public.oc_provider_locations l where l.provider_id=p.id and l.is_on_duty and l.updated_at>=now()-interval '5 minutes')),
      'applications_waiting',(select count(*) from public.oc_provider_applications where status in ('submitted','reviewing')),
      'bookings_open',(select count(*) from public.oc_bookings where status in ('pending','matching','assigned','en_route','on_site','working')),
      'bookings_searching',(select count(*) from public.oc_bookings where provider_id is null and status in ('pending','matching')),
      'completed_today',(select count(*) from public.oc_bookings where status='completed' and completed_at>=v_day),
      'services_open',(select count(*) from public.oc_service_launch where is_open),'services_total',(select count(*) from public.oc_service_catalog where is_active)),
    'bookings',(select coalesce(jsonb_agg(to_jsonb(x) order by x.open desc,x.created_at desc),'[]') from (
      select b.id,b.service_name,b.status,b.service_city city,b.lat,b.lng,b.created_at,b.scheduled_at,b.match_radius_miles,b.providers_notified,
        b.status in ('pending','matching','assigned','en_route','on_site','working') open,
        c.first_name||coalesce(' '||nullif(left(c.last_name,1),'')||'.','') customer,pu.first_name||coalesce(' '||nullif(left(pu.last_name,1),'')||'.','') provider,
        (select jsonb_build_object('asked',count(*),'waiting',count(*) filter(where o.status='pending'),'declined',count(*) filter(where o.status='declined'),'expired',count(*) filter(where o.status='expired')) from public.oc_booking_offers o where o.booking_id=b.id) offers
      from public.oc_bookings b left join public.oc_users c on c.id=b.customer_id left join public.oc_provider_profiles p on p.id=b.provider_id left join public.oc_users pu on pu.id=p.user_id order by b.created_at desc limit 100) x),
    'providers',(select coalesce(jsonb_agg(to_jsonb(y) order by y.online desc,y.name),'[]') from (
      select p.id,u.first_name||coalesce(' '||nullif(left(u.last_name,1),'')||'.','') name,p.rating,p.total_jobs,private.oc_provider_core_dispatch_ready(p.id) ready,
        p.is_available and coalesce(l.is_on_duty and l.updated_at>=now()-interval '5 minutes',false) online,l.lat,l.lng,l.updated_at,
        (select count(*) from public.oc_provider_services s where s.provider_id=p.id and s.is_active) services
      from public.oc_provider_profiles p join public.oc_users u on u.id=p.user_id
      left join lateral(select * from public.oc_provider_locations where provider_id=p.id order by updated_at desc nulls last limit 1) l on true) y)) into v;
  return v;
end $$;
revoke all on function public.oc_ops_live_board() from public,anon; grant execute on function public.oc_ops_live_board() to authenticated,service_role;


-- People who already have a login on this shared project (from S.O.S., for example) can still join ON CALL.
create or replace function public.oc_join(p_full_name text default null) returns uuid language plpgsql security definer set search_path to 'pg_catalog','public' as $function$
declare v uuid; a auth.users%rowtype; v_name text;
begin
  select id into v from public.oc_users where auth_id=auth.uid(); if v is not null then return v; end if;
  select * into a from auth.users where id=auth.uid(); if not found or a.email is null then raise exception 'Sign in first' using errcode='42501'; end if;
  v_name:=left(trim(coalesce(nullif(trim(p_full_name),''),a.raw_user_meta_data->>'full_name','')),120);
  insert into public.oc_users(auth_id,email,full_name,first_name,last_name,role,status) values(a.id,a.email,nullif(v_name,''),nullif(split_part(v_name,' ',1),''),nullif(trim(substr(v_name,length(split_part(v_name,' ',1))+1)),''),'customer','active') returning id into v;
  return v;
end $function$;

-- Admin dashboard: see every service and open or close it. Owner and admin operators only; every change is recorded.
create table if not exists public.oc_service_launch_log(id bigint generated always as identity primary key,service_id text not null,is_open boolean not null,changed_by text not null,changed_at timestamptz not null default now());
alter table public.oc_service_launch_log enable row level security; revoke all on public.oc_service_launch_log from anon,authenticated; grant all on public.oc_service_launch_log to service_role;
create or replace function public.oc_ops_launch_list() returns jsonb language plpgsql stable security definer set search_path to 'pg_catalog','public','private' as $function$
begin
  if not private.is_marketplace_operator(auth.uid()) then raise exception 'Operator access required' using errcode='42501'; end if;
  return (select jsonb_agg(jsonb_build_object('id',s.id,'name',s.name,'category',c.name,'price',s.base_price,'unit',s.pricing_unit,'open',coalesce(l.is_open,false),'opened_by',l.opened_by,'ready',(select count(*) from public.oc_provider_services ps where ps.service_id=s.id and ps.is_active and private.oc_provider_service_dispatch_ready(ps.provider_id,s.id))) order by c.sort_order,s.sort_order)
    from public.oc_service_catalog s join public.oc_service_categories c on c.id=s.category_id left join public.oc_service_launch l on l.service_id=s.id where s.is_active);
end $function$;
create or replace function public.oc_ops_set_service_open(p_service_id text,p_open boolean) returns boolean language plpgsql security definer set search_path to 'pg_catalog','public','private' as $function$
declare v_email text;
begin
  select email into v_email from private.marketplace_operators where auth_id=auth.uid() and is_active and access_level in('owner','admin');
  if v_email is null then raise exception 'Owner or admin access required' using errcode='42501'; end if;
  if p_open is null or not exists(select 1 from public.oc_service_catalog where id=p_service_id and is_active) then raise exception 'Service not found'; end if;
  insert into public.oc_service_launch(service_id,is_open,opened_by) values(p_service_id,p_open,v_email) on conflict(service_id) do update set is_open=excluded.is_open,opened_by=excluded.opened_by;
  insert into public.oc_service_launch_log(service_id,is_open,changed_by) values(p_service_id,p_open,v_email);
  return p_open;
end $function$;
-- The old admin list left out the four consent answers, so Approve could never be pressed.
create or replace function public.oc_ops_applications() returns setof public.oc_provider_applications language plpgsql stable security definer set search_path to 'pg_catalog','public','private' as $function$
declare r public.oc_provider_applications%rowtype;
begin
  if not private.is_marketplace_operator(auth.uid()) then raise exception 'Operator access required' using errcode='42501'; end if;
  for r in select * from public.oc_provider_applications order by created_at desc limit 500 loop r:=jsonb_populate_record(r,'{"status_token_hash":null,"source_ip_hash":null}'::jsonb); return next r; end loop;
end $function$;
revoke all on function public.oc_ops_applications() from public,anon,authenticated; grant execute on function public.oc_ops_applications() to authenticated,service_role;
revoke all on function public.oc_join(text),public.oc_ops_launch_list(),public.oc_ops_set_service_open(text,boolean) from public,anon,authenticated;
grant execute on function public.oc_join(text),public.oc_ops_launch_list(),public.oc_ops_set_service_open(text,boolean) to authenticated,service_role;
commit;
