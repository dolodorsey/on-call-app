import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
const read=path=>fs.readFileSync(new URL(`../${path}`,import.meta.url),'utf8')
const up=read('supabase/pending/20261230_on_call_sos_parity.up.sql'),down=read('supabase/pending/20261230_on_call_sos_parity.down.sql')
const app=read('src/OnCallMarketplace.tsx'),client=read('src/marketplace-client.ts'),provider=read('src/ProviderCommand.tsx'),offer=read('src/ProviderMatchHost.tsx'),main=read('src/main.tsx')

test('launch list ships empty and the test-only files stay out of migrations',()=>{
 assert.equal([...up.matchAll(/insert into (public\.)?oc_service_launch\(/gi)].length,1,'only the admin switch may write the launch list')
 assert.match(up,/oc_ops_set_service_open[\s\S]*?access_level in\('owner','admin'\)/)
 assert.match(up,/before insert on public\.oc_bookings[\s\S]*?oc_service_launch_guard/i)
 assert.ok(!fs.readdirSync(new URL('../supabase/migrations',import.meta.url)).some(f=>f.includes('sos_parity')))
 assert.match(down,/oc_service_launch_retired/)
})
test('the live screens book only through the gated request, never the old one',()=>{
 assert.match(client,/oc_request_service/);assert.doesNotMatch(client,/oc_request_market_service/)
 assert.match(client,/if \(error \|\| !Array\.isArray\(data\)\) return new Set\(\)/)
 assert.match(app,/disabled=\{!open \|\| busy \|\| !quote\}/)
})
test('money is read in cents everywhere it is shown',()=>{
 assert.match(client,/total_price_cents/);assert.match(provider,/final_price_cents/);assert.match(provider,/provider_amount_cents/)
 assert.match(offer,/estimated_provider_payout_cents/);assert.doesNotMatch(provider,/[,']total_price,|estimated_price,created/)
})
test('starting-price jobs have a final price step before payment',()=>{
 assert.match(provider,/oc_confirm_booking_price/);assert.match(app,/pricing_status === 'estimate'/)
})
test('arrival time appears only from the server live view',()=>{
 assert.match(app,/live\?\.eta_minutes != null/);assert.match(up,/interval '5 minutes'/)
})
test('every catalog service has its own questions',async()=>{
 const q=read('src/service-questions.ts');const ids=[...q.slice(q.indexOf('BY_SERVICE')).matchAll(/([a-z_]+):\[/g)].map(m=>m[1])
 assert.equal(new Set(ids).size,72)
})
test('fixed menus are pinned to the screen, and dead media is gone from mounted code',()=>{
 assert.doesNotMatch(read('index.html'),/#root\{[^}]*transform:/);assert.doesNotMatch(main,/OnCallVisualUpgradeHost|OnCallEnhancementHost/)
 assert.ok(fs.statSync(new URL('../public/motion/on-call.mp4',import.meta.url)).size>100000)
})
