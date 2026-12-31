import subprocess,threading,uuid,json,sys
DB='oct2'; R=[]
def q(sql,who=None,ok=True):
    pre=f"set role authenticated; select set_config('request.jwt.claim.sub','{IDS[who]}',false) \\g /dev/null\n" if who else ''
    p=subprocess.run(['psql','-d',DB,'-At','-v','ON_ERROR_STOP=1','-q'],input=pre+sql,capture_output=True,text=True)
    if p.returncode: return 'ERR '+p.stderr.split('ERROR:')[-1].split('\n')[0].strip()
    return p.stdout.strip()
def t(name,cond,got=''):
    R.append((name,bool(cond),str(got)[:160])); print(('PASS ' if cond else 'FAIL ')+name+('' if cond else '  -> '+str(got)[:300]))
IDS={}
for l in q("select split_part(email,'@',1),id from auth.users").splitlines(): a,b=l.split('|'); IDS[a]=b
HOME="33.7840,-84.3830"
def quote(svc,ll): return q(f"select oc_quote_service('{svc}',{ll})->>'subtotal';",'customer')
def req(who='customer',svc='deep_clean',price=None,key=None,addr='100 Peachtree St NE',city='Atlanta',st='GA',ll=HOME,extra=''):
    return q(f"select id,status,provider_id is null from oc_request_service('{svc}','{addr}','{city}','{st}',{ll},{price or (quote(svc,ll) if 'null' not in ll else 1)},'{key or uuid.uuid4()}'{extra});",who)
r=req(); t('empty registry blocks the new request path','closed' in r,r)
r=q(f"select oc_request_market_service('deep_clean','100 Peachtree St','Atlanta','GA',{HOME});",'customer'); t('old request function denied to signed-in users','permission denied' in r,r)
r=q("insert into oc_bookings(customer_id,service_id,service_name,status) select id,'deep_clean','x','pending' from oc_users where email='customer@qa.test';"); t('direct insert as database owner still blocked by registry','closed' in r,r)
r=q("insert into oc_service_launch(service_id,is_open) values('handyman',true);",'customer'); t('customer cannot open a service','permission denied' in r,r)
q("insert into oc_service_launch(service_id,is_open,opened_by) values('deep_clean',true,'QA FIXTURE'),('handyman',true,'QA FIXTURE');")
r=req(price=99); t('stale price rejected','price' in r.lower(),r)
r=req(addr='Peachtree'); t('address without a street number rejected','street number' in r,r)
r=req(city='Houston',st='TX',ll='29.76,-95.36'); t('unsupported city rejected','does not serve' in r,r)
r=req(ll='34.9,-85.3'); t('Atlanta typed but pin 90 miles away rejected','does not serve' in r,r)
r=req(ll='null,null'); t('missing location rejected (used to search forever)','location on the map' in r,r)
r=req(svc='standard_clean'); t('service that is not opened stays closed','closed' in r,r)
r=req(extra=",'2020-01-01 10:00'"); t('past time rejected','15 minutes' in r,r)
r=q(f"select oc_request_service('deep_clean','1 Main St','Atlanta','GA',{HOME},145,'{uuid.uuid4()}');",'near'); t('provider account cannot book as customer','customer account' in r,r)
t('coverage now sees verified providers',q("select verified_supply_count,live_supply_count from oc_public_service_coverage_v2() where service_id='deep_clean'")=='2|2')
k=str(uuid.uuid4()); a=req(key=k); b1=a.split('|')[0]; t('booking created and searching',a.endswith('|matching|t'),a)
b=req(key=k); t('same request sent twice gives one booking',b.split('|')[0]==b1 and q('select count(*) from oc_bookings')=='1',b)
o=q(f"select u.first_name,round(extract(epoch from o.expires_at-o.offered_at)),o.distance_miles from oc_booking_offers o join oc_provider_profiles p on p.id=o.provider_id join oc_users u on u.id=p.user_id where booking_id='{b1}'")
t('closest provider asked first, even with fewer jobs; 120 second window',o.startswith('Nia|120|'),o)
t('one alert per offer (was two)',q("select count(*) from oc_notifications where type='provider_offer'")=='1')
r=q("select count(*),max(customer_total),max(estimated_provider_payout) from oc_provider_opportunities();",'near'); t('provider job feed works and shows dollars',r.startswith('1|145') ,r)
t('other provider does not see it',q("select count(*) from oc_provider_opportunities();",'far')=='0')
r=q(f"select id from oc_accept_offer('{b1}');",'far'); t('provider without the offer cannot accept',r.startswith('ERR'),r)
r=q(f"select oc_booking_live('{b1}')",'customer'); t('customer sees searching, no invented ETA','"searching": true' in r and 'eta' not in r,r)
r=q(f"select oc_booking_live('{b1}')",'customer2'); t("another customer cannot see it",r.startswith('ERR'),r)
t('row security hides booking from other customer',q("select count(*) from oc_bookings",'customer2')=='0')
q(f"update oc_booking_offers set expires_at=now()-interval '1 second' where booking_id='{b1}'"); q("select private.oc_dispatch_reliability_tick()")
o=q(f"select string_agg(u.first_name||':'||o.status,',' order by o.id) from oc_booking_offers o join oc_provider_profiles p on p.id=o.provider_id join oc_users u on u.id=p.user_id where booking_id='{b1}'")
t('no answer in 2 minutes moves to the next closest',o=='Nia:expired,Frank:pending',o)
# double accept race on same offer from two sessions
res=[None]*6
def acc(i): res[i]=q(f"select id from oc_accept_offer('{b1}');",'far')
th=[threading.Thread(target=acc,args=(i,)) for i in range(6)]; [x.start() for x in th]; [x.join() for x in th]
t('6 simultaneous accepts give exactly one assignment',sum(x==b1 for x in res)==1 and q(f"select count(*) from oc_booking_events where booking_id='{b1}' and event_type='provider_accepted'")=='1',res)
r=q(f"select oc_booking_live('{b1}')",'customer'); t('customer sees provider, position and ETA from fresh GPS','"Frank F."' in r and '"eta_minutes": ' in r and 'null' not in r.split('eta_minutes')[1][:8],r)
q("update oc_provider_locations set updated_at=now()-interval '6 minutes'"); r=q(f"select oc_booking_live('{b1}')",'customer'); t('stale GPS removes ETA and position','"eta_minutes": null' in r and '"position": null' in r,r); q("update oc_provider_locations set updated_at=now(),is_on_duty=true;update oc_provider_profiles set is_available=true")
r=q(f"select oc_provider_transition('{b1}','en_route')",'far'); t('no travel before payment is authorized','authorization' in r,r)
q(f"insert into oc_booking_payments(booking_id,customer_id,provider_id,amount_authorized,platform_fee,provider_amount,status,authorized_at) select id,customer_id,provider_id,14500,2900,11600,'authorized',now() from oc_bookings where id='{b1}'")
r=q(f"insert into oc_booking_payments(booking_id,customer_id,provider_id,amount_authorized,platform_fee,provider_amount,status) select id,customer_id,provider_id,14500,2900,11600,'authorized' from oc_bookings where id='{b1}'"); t('second payment record for the same booking refused','duplicate' in r,r)
r=[q(f"select status from oc_provider_transition('{b1}','{s}')",'far') for s in('en_route','on_site','working')]; t('route, arrive, start',r==['en_route','on_site','working'],r)
r=q(f"select oc_provider_transition('{b1}','completed')",'far'); t('cannot complete without proof','Record what you completed' in r,r)
r=q(f"select oc_provider_submit_proof('{b1}','hi')",'near'); t('other provider cannot add proof',r.startswith('ERR'),r)
q(f"select oc_provider_submit_proof('{b1}','Kitchen, two baths, floors done')",'far'); r=q(f"select status from oc_provider_transition('{b1}','completed')",'far'); t('completes with proof',r=='completed',r)
r=q(f"select oc_rate_booking('{b1}',5)",'customer'); t('customer rates completed job',not r.startswith('ERR'),r)
r=q(f"select oc_rate_booking('{b1}',5)",'customer2'); t('stranger cannot rate',r.startswith('ERR'),r)
# decline -> next
b2=req(svc='handyman').split('|')[0]; q(f"select oc_provider_decline_opportunity('{b2}','busy')",'near')
t('decline hands to next closest right away',q(f"select u.first_name from oc_booking_offers o join oc_provider_profiles p on p.id=o.provider_id join oc_users u on u.id=p.user_id where booking_id='{b2}' and o.status='pending'")=='Frank')
q(f"select oc_accept_offer('{b2}')",'far'); r=q(f"select oc_provider_release_job('{b2}','car trouble')",'far'); t('provider can release; booking goes back to searching',q(f"select provider_id is null,status from oc_bookings where id='{b2}'").startswith('t|'),r)
r=q(f"select oc_customer_cancel_v2('{b2}','changed mind')",'customer'); t('customer cancels',q(f"select status from oc_bookings where id='{b2}'")=='canceled',r)
# expired paperwork
q("update oc_provider_verification_checks set expires_at=now()-interval '1 day' where check_type='background' and application_id=(select id from oc_provider_applications where email='near@qa.test')")
t('expired document removes provider from coverage',q("select verified_supply_count from oc_public_service_coverage_v2() where service_id='deep_clean'")=='1')
r=q("select oc_provider_set_presence(true,33.78,-84.38)",'near'); t('expired document blocks going online',r.startswith('ERR'),r)
# empty pool
q("update oc_provider_profiles set is_available=false"); r=req(); t('nobody online: honest refusal, no booking','No booking was created' in r,r)
r=q("select oc_quote_service('handyman',33.784,-84.383)",'customer'); t('quote shows hours, tax and total before booking','"units": 1.50' in r and '"total"' in r and '"tax"' in r,r)
# schedule + timezone
q("update oc_provider_profiles set is_available=true"); r=q(f"select to_char(scheduled_at at time zone 'America/New_York','HH24:MI') from oc_request_service('deep_clean','100 Peachtree St','Atlanta','GA',{HOME},(oc_quote_service('deep_clean',{HOME})->>'subtotal')::numeric,'{uuid.uuid4()}',(now()+interval '3 days')::date+time '14:30');",'customer'); t('2:30 PM Atlanta stays 2:30 PM Atlanta',r=='14:30',r)
r=q("select oc_ops_live_board()",'customer'); t('customer denied operator board','Operator access' in r,r)
r=q("select oc_ops_live_board()",'ops'); t('operator board returns live counts','"services_open": 2' in r,r)
r=q("select oc_ops_live_board()->'bookings'",'ops'); t('operator board masks names and hides phones and emails','@' not in r and '404' not in r and 'Casey C.' in r,r)
r=q("select oc_ops_set_service_open('tv_mount',true)",'customer'); t('customer cannot open a service from the admin tools','access required' in r,r)
r=q("select oc_ops_set_service_open('tv_mount',true)",'ops'); t('admin opens a service, and the change is recorded',r=='t' and 'tv_mount' in q("select string_agg(x,',') from oc_open_services() x") and q("select changed_by from oc_service_launch_log")=='ops@qa.test',r)
r=q("select oc_ops_set_service_open('tv_mount',false)",'ops'); t('admin closes it again','tv_mount' not in q("select string_agg(x,',') from oc_open_services() x"),r)
q("insert into auth.users(email,encrypted_password,raw_user_meta_data) values('sosonly@qa.test','pass1234','{\"full_name\":\"Sam Shared\",\"app\":\"sos\"}')"); IDS['sosonly']=q("select id from auth.users where email='sosonly@qa.test'")
b=q("select count(*) from oc_users where email='sosonly@qa.test'"); r=q("select oc_join()",'sosonly'); t('someone with only an S.O.S. login can join ON CALL as a customer',len(r)==36 and q("select role||first_name from oc_users where email='sosonly@qa.test'")=='customerSam',(b,r)); t('joining twice keeps one account',q("select oc_join()",'sosonly')==r)
json.dump(R,open('oc_results.json','w')); print(sum(x[1] for x in R),'/',len(R))
