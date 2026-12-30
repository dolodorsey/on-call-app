import {supabaseUrl,supabaseAnonKey} from '../catalog-config.js'
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store')
 let database='unavailable'
 try{
 const r=await fetch(supabaseUrl+'/rest/v1/oc_service_catalog?select=id,oc_service_categories(name)&is_active=eq.true&limit=1',{headers:{apikey:supabaseAnonKey},signal:AbortSignal.timeout(4500)})
 if(r.ok&&(await r.json()).length)database='reachable'
 }catch{}
 const healthy=database==='reachable'
 res.status(healthy?200:503).json({status:healthy?'ok':'degraded',app:'On Call',commit:process.env.VERCEL_GIT_COMMIT_SHA,environment:process.env.VERCEL_ENV,checks:{database},booking:'closed',launch_ready:false})
}