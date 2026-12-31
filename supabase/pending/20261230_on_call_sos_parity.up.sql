-- ON CALL: S.O.S. parity (additive, oc_* only). See README.md. Rollback: *.down.sql
begin;

-- 0. The founder's starting list (30 December 2026): 25 provider types and their services. Same list as src/starting-services.json.
--    Services that already existed keep their price. New ones have no price yet (base_price 0): the provider confirms it, the customer
--    approves it before paying, and an owner or admin can set a price in the dashboard. Everything else stays in the catalog, not offered.
create table if not exists public.oc_provider_types(id text primary key,group_name text not null,name text not null unique,icon text,offers text not null,sort_order integer not null);
create table if not exists public.oc_provider_type_services(type_id text not null references public.oc_provider_types(id),service_id text primary key references public.oc_service_catalog(id),sort_order integer not null);
alter table public.oc_provider_types enable row level security; alter table public.oc_provider_type_services enable row level security;
revoke all on public.oc_provider_types,public.oc_provider_type_services from anon,authenticated; grant all on public.oc_provider_types,public.oc_provider_type_services to service_role;
insert into public.oc_provider_types(id,group_name,name,icon,offers,sort_order) values
('plumber','Emergency & Repairs','Plumber','🚿','Leaks, clogged drains, toilets, water heaters',10),
('electrician','Emergency & Repairs','Electrician','⚡','Outlets, lighting, breakers, electrical repairs',20),
('hvac','Emergency & Repairs','HVAC Technician','🌡️','Air conditioning, heating, diagnostics',30),
('locksmith','Emergency & Repairs','Locksmith','🔑','Home lockouts, lock replacement, rekeying',40),
('handyman','Emergency & Repairs','Handyman','🔧','General repairs, mounting, furniture assembly',50),
('appliance','Emergency & Repairs','Appliance Repair Technician','🧰','Refrigerators, washers, dryers, ovens',60),
('garage_door','Emergency & Repairs','Garage Door Technician','🚪','Garage doors, openers, repairs',70),
('house_cleaner','Cleaning & Home Care','House Cleaner','🧹','Standard, deep, move-in and move-out cleaning',80),
('carpet_cleaner','Cleaning & Home Care','Carpet Cleaner','🧽','Carpet, rugs, upholstery',90),
('window_cleaner','Cleaning & Home Care','Window Cleaner','🪟','Interior and exterior windows',100),
('pressure_washing','Cleaning & Home Care','Pressure Washing Specialist','💦','Driveways, siding, patios',110),
('pest_control','Cleaning & Home Care','Pest Control Specialist','🐜','Insects, rodents, preventative treatment',120),
('junk_removal','Cleaning & Home Care','Junk Removal Specialist','🛻','Furniture, debris, property cleanouts',130),
('organizer','Cleaning & Home Care','Professional Organizer','🗂️','Closets, garages, storage spaces',140),
('landscaper','Outdoor & Property Maintenance','Landscaper','🌿','Lawn care, mowing, edging, planting',150),
('tree_service','Outdoor & Property Maintenance','Tree Service Professional','🌳','Trimming, removal, stump grinding',160),
('gutter','Outdoor & Property Maintenance','Gutter Specialist','🏠','Gutter cleaning, repair, maintenance',170),
('pool','Outdoor & Property Maintenance','Pool Technician','🏊','Pool cleaning and equipment maintenance',180),
('painter','Installation & Improvement','Painter','🎨','Interior and exterior painting',190),
('carpenter','Installation & Improvement','Carpenter','🪚','Woodwork, cabinetry, shelving',200),
('flooring','Installation & Improvement','Flooring Specialist','🪵','Hardwood, laminate, tile, carpet',210),
('roofing','Installation & Improvement','Roofing Specialist','🏚️','Roof inspections, repairs, maintenance',220),
('drywall','Installation & Improvement','Drywall Specialist','🧱','Patching, drywall installation, repairs',230),
('home_tech','Installation & Improvement','Home Technology Installer','📶','Wi-Fi, smart home devices, cameras, TV mounting',240),
('mover','Installation & Improvement','Moving Professional','🚚','Loading, unloading, furniture moving, packing',250)
on conflict(id) do update set group_name=excluded.group_name,name=excluded.name,icon=excluded.icon,offers=excluded.offers,sort_order=excluded.sort_order;
insert into public.oc_service_catalog(id,category_id,name,description,base_price,pricing_unit,on_demand_available,scheduled_available,recurring_available,requires_license,requires_insurance,sort_order) values
('leak_repair','repairs','Leak Repair','Find and fix a leaking pipe, faucet or fitting.',0,'starting',true,true,false,true,true,501),
('clogged_drain','repairs','Clogged Drain','Clear a slow or blocked sink, tub or main drain.',0,'starting',true,true,false,true,true,502),
('toilet_repair','repairs','Toilet Repair','Fix a running, leaking or blocked toilet.',0,'starting',true,true,false,true,true,503),
('water_heater','repairs','Water Heater Service','Repair, maintain or replace a water heater.',0,'starting',true,true,false,true,true,504),
('outlet_repair','repairs','Outlet & Switch Repair','Repair, replace or add outlets and switches.',0,'starting',true,true,false,true,true,505),
('lighting_install','repairs','Lighting Installation','Install or replace indoor and outdoor lights.',0,'starting',false,true,false,true,true,506),
('breaker_repair','repairs','Breaker Repair','Fix breakers that trip, buzz or will not reset.',0,'starting',true,true,false,true,true,507),
('ac_service','repairs','Air Conditioning Service','Repair or tune up your air conditioning.',0,'starting',true,true,false,true,true,508),
('heating_service','repairs','Heating Service','Repair or tune up your heating.',0,'starting',true,true,false,true,true,509),
('hvac_diagnostic','repairs','HVAC Diagnostic','Find out what is wrong before you repair it.',0,'starting',true,true,false,true,true,510),
('home_lockout','repairs','Home Lockout','Get back into your home.',0,'starting',true,true,false,true,true,511),
('lock_replacement','repairs','Lock Replacement','Replace door locks and deadbolts.',0,'starting',true,true,false,true,true,512),
('rekeying','repairs','Rekeying','Make old keys stop working and get new ones.',0,'starting',true,true,false,true,true,513),
('wall_mounting','repairs','Wall Mounting','Hang shelves, mirrors, art and curtain rods.',0,'starting',true,true,false,false,true,514),
('refrigerator_repair','repairs','Refrigerator Repair','Fix a refrigerator that is warm, leaking or loud.',0,'starting',true,true,false,false,true,515),
('washer_repair','repairs','Washer Repair','Fix a washer that will not spin, fill or drain.',0,'starting',true,true,false,false,true,516),
('dryer_repair','repairs','Dryer Repair','Fix a dryer that will not heat or turn.',0,'starting',true,true,false,false,true,517),
('oven_repair','repairs','Oven Repair','Fix an oven, range or cooktop.',0,'starting',true,true,false,false,true,518),
('garage_door_repair','repairs','Garage Door Repair','Fix a door that is stuck, loud or off track.',0,'starting',true,true,false,false,true,519),
('garage_opener','repairs','Garage Door Opener Service','Repair or install a garage door opener.',0,'starting',false,true,false,false,true,520),
('garage_door_install','repairs','Garage Door Installation','Replace or install a garage door.',0,'starting',false,true,false,false,true,521),
('carpet_cleaning','home_care','Carpet Cleaning','Deep clean wall to wall carpet.',0,'starting',false,true,false,false,false,522),
('rug_cleaning','home_care','Rug Cleaning','Clean area rugs.',0,'starting',false,true,false,false,false,523),
('upholstery_cleaning','home_care','Upholstery Cleaning','Clean sofas, chairs and mattresses.',0,'starting',false,true,false,false,false,524),
('window_interior','home_care','Interior Window Cleaning','Clean the inside of your windows.',0,'starting',false,true,false,false,false,525),
('window_exterior','home_care','Exterior Window Cleaning','Clean the outside of your windows.',0,'starting',false,true,false,false,true,526),
('driveway_washing','outdoor','Driveway Washing','Pressure wash a driveway or walkway.',0,'starting',false,true,false,false,false,527),
('siding_washing','outdoor','Siding Washing','Wash the outside walls of your home.',0,'starting',false,true,false,false,false,528),
('patio_washing','outdoor','Patio Washing','Pressure wash a patio, porch or deck.',0,'starting',false,true,false,false,false,529),
('insect_treatment','home_care','Insect Treatment','Treat ants, roaches, bed bugs and other insects.',0,'starting',true,true,false,true,true,530),
('rodent_control','home_care','Rodent Control','Remove mice and rats and close their entry points.',0,'starting',true,true,false,true,true,531),
('pest_prevention','home_care','Preventative Pest Treatment','Keep pests from coming back.',0,'starting',false,true,false,true,true,532),
('furniture_removal','outdoor','Furniture Removal','Haul away old furniture.',0,'starting',true,true,false,false,false,533),
('debris_removal','outdoor','Debris Removal','Haul away yard or construction debris.',0,'starting',true,true,false,false,false,534),
('property_cleanout','outdoor','Property Cleanout','Empty a home, garage, storage unit or estate.',0,'starting',false,true,false,false,false,535),
('closet_organization','home_care','Closet Organization','Sort and set up a closet.',0,'starting',false,true,false,false,false,536),
('garage_organization','home_care','Garage Organization','Sort and set up a garage.',0,'starting',false,true,false,false,false,537),
('storage_organization','home_care','Storage Space Organization','Sort a basement, attic, pantry or storage unit.',0,'starting',false,true,false,false,false,538),
('planting','outdoor','Planting','Plant flowers, shrubs, trees or sod.',0,'starting',false,true,false,false,false,539),
('tree_trimming','outdoor','Tree Trimming','Trim branches and shape trees.',0,'starting',false,true,false,false,true,540),
('tree_removal','outdoor','Tree Removal','Take down a tree safely.',0,'starting',false,true,false,false,true,541),
('stump_grinding','outdoor','Stump Grinding','Grind a stump below ground level.',0,'starting',false,true,false,false,true,542),
('gutter_repair','outdoor','Gutter Repair','Fix leaking, loose or sagging gutters.',0,'starting',false,true,false,false,true,543),
('gutter_maintenance','outdoor','Gutter Maintenance','Regular checks so water keeps moving.',0,'starting',false,true,false,false,true,544),
('pool_cleaning','outdoor','Pool Cleaning','Skim, vacuum and balance the water.',0,'starting',false,true,false,false,false,545),
('pool_equipment','outdoor','Pool Equipment Maintenance','Service pumps, filters and heaters.',0,'starting',false,true,false,false,true,546),
('interior_painting','repairs','Interior Painting','Paint walls, ceilings, trim or doors.',0,'starting',false,true,false,false,true,547),
('exterior_painting','repairs','Exterior Painting','Paint the outside of your home.',0,'starting',false,true,false,false,true,548),
('woodwork','repairs','Woodwork','Trim, molding, doors and custom wood pieces.',0,'starting',false,true,false,false,true,549),
('cabinetry','repairs','Cabinetry','Build, install or repair cabinets.',0,'starting',false,true,false,false,true,550),
('shelving','repairs','Shelving','Build and install shelves.',0,'starting',false,true,false,false,true,551),
('hardwood_flooring','repairs','Hardwood Flooring','Install, repair or refinish hardwood.',0,'starting',false,true,false,false,true,552),
('laminate_flooring','repairs','Laminate Flooring','Install or repair laminate or vinyl plank.',0,'starting',false,true,false,false,true,553),
('tile_flooring','repairs','Tile Flooring','Install or repair tile.',0,'starting',false,true,false,false,true,554),
('carpet_flooring','repairs','Carpet Installation','Install or replace carpet.',0,'starting',false,true,false,false,true,555),
('roof_inspection','repairs','Roof Inspection','Check the roof and report what it needs.',0,'starting',false,true,false,true,true,556),
('roof_repair','repairs','Roof Repair','Fix leaks and damaged shingles.',0,'starting',false,true,false,true,true,557),
('roof_maintenance','repairs','Roof Maintenance','Keep a healthy roof from failing early.',0,'starting',false,true,false,true,true,558),
('drywall_patching','repairs','Drywall Patching','Patch holes and dents.',0,'starting',false,true,false,false,true,559),
('drywall_install','repairs','Drywall Installation','Hang and finish new drywall.',0,'starting',false,true,false,false,true,560),
('drywall_repair','repairs','Drywall Repair','Fix cracks, water damage and failed seams.',0,'starting',false,true,false,false,true,561),
('camera_install','tech','Security Camera Installation','Install cameras and video doorbells.',0,'starting',false,true,false,false,true,562),
('furniture_moving','moving','Furniture Moving','Move heavy pieces inside or between homes.',0,'starting',true,true,false,false,true,563)
on conflict(id) do nothing;
insert into public.oc_provider_type_services(type_id,service_id,sort_order) values
('plumber','plumbing',1),('plumber','leak_repair',2),('plumber','clogged_drain',3),('plumber','toilet_repair',4),('plumber','water_heater',5),
('electrician','electrician',1),('electrician','outlet_repair',2),('electrician','lighting_install',3),('electrician','breaker_repair',4),
('hvac','hvac',1),('hvac','ac_service',2),('hvac','heating_service',3),('hvac','hvac_diagnostic',4),
('locksmith','home_lockout',1),('locksmith','lock_replacement',2),('locksmith','rekeying',3),
('handyman','handyman',1),('handyman','wall_mounting',2),('handyman','furniture_assembly',3),
('appliance','appliance',1),('appliance','refrigerator_repair',2),('appliance','washer_repair',3),('appliance','dryer_repair',4),('appliance','oven_repair',5),
('garage_door','garage_door_repair',1),('garage_door','garage_opener',2),('garage_door','garage_door_install',3),
('house_cleaner','standard_clean',1),('house_cleaner','deep_clean',2),('house_cleaner','move_clean',3),
('carpet_cleaner','carpet_cleaning',1),('carpet_cleaner','rug_cleaning',2),('carpet_cleaner','upholstery_cleaning',3),
('window_cleaner','window_interior',1),('window_cleaner','window_exterior',2),
('pressure_washing','pressure_wash',1),('pressure_washing','driveway_washing',2),('pressure_washing','siding_washing',3),('pressure_washing','patio_washing',4),
('pest_control','insect_treatment',1),('pest_control','rodent_control',2),('pest_control','pest_prevention',3),
('junk_removal','junk_removal',1),('junk_removal','furniture_removal',2),('junk_removal','debris_removal',3),('junk_removal','property_cleanout',4),
('organizer','home_organization',1),('organizer','closet_organization',2),('organizer','garage_organization',3),('organizer','storage_organization',4),
('landscaper','lawn_cut',1),('landscaper','landscaping',2),('landscaper','planting',3),
('tree_service','tree_trimming',1),('tree_service','tree_removal',2),('tree_service','stump_grinding',3),
('gutter','gutter_clean',1),('gutter','gutter_repair',2),('gutter','gutter_maintenance',3),
('pool','pool_cleaning',1),('pool','pool_equipment',2),
('painter','interior_painting',1),('painter','exterior_painting',2),
('carpenter','woodwork',1),('carpenter','cabinetry',2),('carpenter','shelving',3),
('flooring','hardwood_flooring',1),('flooring','laminate_flooring',2),('flooring','tile_flooring',3),('flooring','carpet_flooring',4),
('roofing','roof_inspection',1),('roofing','roof_repair',2),('roofing','roof_maintenance',3),
('drywall','drywall_patching',1),('drywall','drywall_install',2),('drywall','drywall_repair',3),
('home_tech','wifi_setup',1),('home_tech','smart_home',2),('home_tech','camera_install',3),('home_tech','tv_mount',4),
('mover','moving_labor',1),('mover','furniture_moving',2),('mover','packing',3)
on conflict(service_id) do update set type_id=excluded.type_id,sort_order=excluded.sort_order;
-- A service without a price is not shown by the older live site, which would print $0.
alter policy oc_catalog_public_read on public.oc_service_catalog using (is_active and base_price>0);

-- 1. Launch registry. Empty on purpose: nothing is bookable until the founder opens it.
create table if not exists public.oc_service_launch(
  service_id text primary key references public.oc_provider_type_services(service_id), -- only services on the starting list can be opened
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
  return jsonb_build_object('unit',s.pricing_unit,'units',round(v_units,2),'base_price',s.base_price,'busy_rate',v_rate,'subtotal',v_sub/100.0,'tax',v_tax/100.0,'total',(v_sub+v_tax)/100.0,'estimate',s.pricing_unit='starting','needs_price',s.base_price=0);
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
      'services_open',(select count(*) from public.oc_service_launch where is_open),'services_total',(select count(*) from public.oc_provider_type_services t join public.oc_service_catalog c on c.id=t.service_id and c.is_active)),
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
create table if not exists public.oc_service_launch_log(id bigint generated always as identity primary key,service_id text not null,is_open boolean not null,note text,changed_by text not null,changed_at timestamptz not null default now());
alter table public.oc_service_launch_log enable row level security; revoke all on public.oc_service_launch_log from anon,authenticated; grant all on public.oc_service_launch_log to service_role;
create or replace function public.oc_ops_launch_list() returns jsonb language plpgsql stable security definer set search_path to 'pg_catalog','public','private' as $function$
begin
  if not private.is_marketplace_operator(auth.uid()) then raise exception 'Operator access required' using errcode='42501'; end if;
  return (select jsonb_agg(jsonb_build_object('id',s.id,'name',s.name,'type_id',t.id,'type',t.name,'group',t.group_name,'price',s.base_price,'unit',s.pricing_unit,'minutes',s.duration_minutes,'open',coalesce(l.is_open,false),'opened_by',l.opened_by,'ready',(select count(*) from public.oc_provider_services ps where ps.service_id=s.id and ps.is_active and private.oc_provider_service_dispatch_ready(ps.provider_id,s.id))) order by t.sort_order,m.sort_order)
    from public.oc_provider_type_services m join public.oc_provider_types t on t.id=m.type_id join public.oc_service_catalog s on s.id=m.service_id left join public.oc_service_launch l on l.service_id=s.id where s.is_active);
end $function$;
create or replace function public.oc_ops_set_service_open(p_service_id text,p_open boolean) returns boolean language plpgsql security definer set search_path to 'pg_catalog','public','private' as $function$
declare v_email text;
begin
  select email into v_email from private.marketplace_operators where auth_id=auth.uid() and is_active and access_level in('owner','admin');
  if v_email is null then raise exception 'Owner or admin access required' using errcode='42501'; end if;
  if p_open is null or not exists(select 1 from public.oc_provider_type_services m join public.oc_service_catalog c on c.id=m.service_id and c.is_active where m.service_id=p_service_id) then raise exception 'This service is not on the starting list.'; end if;
  insert into public.oc_service_launch(service_id,is_open,opened_by) values(p_service_id,p_open,v_email) on conflict(service_id) do update set is_open=excluded.is_open,opened_by=excluded.opened_by;
  insert into public.oc_service_launch_log(service_id,is_open,changed_by) values(p_service_id,p_open,v_email);
  return p_open;
end $function$;
-- Open or close every service for one provider type at once.
create or replace function public.oc_ops_set_type_open(p_type_id text,p_open boolean) returns integer language plpgsql security definer set search_path to 'pg_catalog','public','private' as $function$
declare r record; n integer:=0;
begin
  for r in select m.service_id from public.oc_provider_type_services m join public.oc_service_catalog c on c.id=m.service_id and c.is_active left join public.oc_service_launch l on l.service_id=m.service_id where m.type_id=p_type_id and coalesce(l.is_open,false) is distinct from p_open loop
    perform public.oc_ops_set_service_open(r.service_id,p_open); n:=n+1; end loop;
  return n;
end $function$;
-- Set a price, or 0 to go back to "the provider confirms the price".
create or replace function public.oc_ops_set_service_price(p_service_id text,p_price numeric,p_unit text) returns boolean language plpgsql security definer set search_path to 'pg_catalog','public','private' as $function$
declare v_email text;
begin
  select email into v_email from private.marketplace_operators where auth_id=auth.uid() and is_active and access_level in('owner','admin');
  if v_email is null then raise exception 'Owner or admin access required' using errcode='42501'; end if;
  if not exists(select 1 from public.oc_provider_type_services where service_id=p_service_id) then raise exception 'This service is not on the starting list.'; end if;
  if p_unit is null or p_unit not in('flat','hourly','starting') then raise exception 'Choose flat, hourly or starting price.'; end if;
  if p_price is null or (p_price<>0 and p_price not between 5 and 50000) then raise exception 'Enter a price between $5 and $50,000.'; end if;
  update public.oc_service_catalog set base_price=round(p_price,2),pricing_unit=case when p_price=0 then 'starting' else p_unit end,duration_minutes=case when p_unit='hourly' then coalesce(duration_minutes,60) else duration_minutes end,updated_at=now() where id=p_service_id;
  insert into public.oc_service_launch_log(service_id,is_open,note,changed_by) values(p_service_id,exists(select 1 from public.oc_service_launch where service_id=p_service_id and is_open),'price '||round(p_price,2)||' '||p_unit,v_email);
  return true;
end $function$;
revoke all on function public.oc_ops_set_type_open(text,boolean),public.oc_ops_set_service_price(text,numeric,text) from public,anon,authenticated;
grant execute on function public.oc_ops_set_type_open(text,boolean),public.oc_ops_set_service_price(text,numeric,text) to authenticated,service_role;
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
