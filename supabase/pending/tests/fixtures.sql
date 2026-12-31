-- fixture people (local only): customer, two providers near/far, operator
create or replace function pg_temp.mk(p_email text,p_name text) returns uuid language sql as $$ insert into auth.users(email,encrypted_password,raw_user_meta_data) values(p_email,'pass1234',jsonb_build_object('full_name',p_name,'app','on_call')) returning id $$;
select pg_temp.mk('customer@qa.test','Casey Customer') \gset c_
select pg_temp.mk('customer2@qa.test','Riley Second') \gset c2_
select pg_temp.mk('near@qa.test','Nia Near') \gset n_
select pg_temp.mk('far@qa.test','Frank Far') \gset f_
select pg_temp.mk('ops@qa.test','Ops Lead') \gset o_
insert into private.marketplace_operators(auth_id,email,is_active,access_level) select id,email,true,'owner' from auth.users where email='ops@qa.test';
do $$ declare r record; v_app uuid; v_uid uuid; v_pid uuid; begin
 for r in select * from (values('near@qa.test','Nia','Near',33.7850,-84.3840,5.0,2),('far@qa.test','Frank','Far',33.8400,-84.3790,5.0,60)) x(email,f,l,lat,lng,rating,jobs) loop
  insert into public.oc_provider_applications(first_name,last_name,email,phone,city,state_code,services_requested,years_experience,background_check_consent,status) values(r.f,r.l,r.email,'4045550100','Atlanta','GA',array['deep_clean','handyman','standard_clean','lawn_cut','home_lockout'],5,true,'approved') returning id into v_app;
  update public.oc_provider_verification_checks set status='passed' where application_id=v_app;
  update public.oc_users u set role='provider',phone='4045550100' from auth.users a where a.id=u.auth_id and a.email=r.email returning u.id into v_uid;
  insert into public.oc_provider_profiles(user_id,approval_status,background_check_status,identity_verified,license_verified,insurance_verified,service_area_verified,rating,total_jobs,stripe_account_id,stripe_onboarding_complete,stripe_payouts_enabled,stripe_account_api_version,stripe_transfer_status,provider_application_id,is_available)
  values(v_uid,'active','passed',true,true,true,true,r.rating,r.jobs,'acct_test_'||r.f,true,true,'v2','active',v_app,true) returning id into v_pid;
  insert into public.oc_provider_services(provider_id,service_id) select v_pid,unnest(array['deep_clean','handyman','standard_clean','lawn_cut','home_lockout']);
  insert into public.oc_provider_locations(provider_id,lat,lng,is_on_duty,updated_at) values(v_pid,r.lat,r.lng,true,now());
 end loop; end $$;
