import React, { useEffect, useMemo, useState } from 'react'
import { supabase } from './supabase'
import OnCallMarketplace, { CATEGORY_ICON } from './OnCallMarketplace'

type Category={id:string;name:string;description?:string;icon_key?:string}
type Service={id:string;category_id:string;name:string;description?:string;base_price:number;pricing_unit:string;duration_minutes?:number;on_demand_available:boolean}

const money=(value:number)=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(Number(value||0))

export default function OnCallEntry(){
  const [session,setSession]=useState<any>(null)
  const [categories,setCategories]=useState<Category[]>([])
  const [services,setServices]=useState<Service[]>([])
  const [query,setQuery]=useState('')
  const [category,setCategory]=useState('all')
  const [routeCategory,setRouteCategory]=useState(()=>decodeURIComponent(location.pathname.match(/^\/services\/([^/]+)/)?.[1]||''))
  const [showPassword,setShowPassword]=useState(false)
  const [selectedService,setSelectedService]=useState('')
  const [mode,setMode]=useState<'signin'|'signup'>('signin')
  const [name,setName]=useState('')
  const [email,setEmail]=useState('')
  const [password,setPassword]=useState('')
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [notice,setNotice]=useState('')

  useEffect(()=>{
    let active=true
    supabase.auth.getSession().then(({data})=>{if(active)setSession(data.session)})
    Promise.all([
      supabase.from('oc_service_categories').select('id,name,description,icon_key').eq('is_active',true).order('sort_order'),
      supabase.from('oc_service_catalog').select('id,category_id,name,description,base_price,pricing_unit,duration_minutes,on_demand_available').eq('is_active',true).order('sort_order'),
    ]).then(([cats,items])=>{if(!active)return;if(!cats.error)setCategories((cats.data||[]) as Category[]);if(!items.error)setServices((items.data||[]) as Service[])})
    const {data}=supabase.auth.onAuthStateChange((_event,next)=>{if(active)setSession(next)})
    return()=>{active=false;data.subscription.unsubscribe()}
  },[])

  useEffect(()=>{const sync=()=>{const next=decodeURIComponent(location.pathname.match(/^\/services\/([^/]+)/)?.[1]||'');setRouteCategory(next);setCategory(next||'all');setQuery('');window.scrollTo({top:0})};window.addEventListener('popstate',sync);return()=>window.removeEventListener('popstate',sync)},[])

  const filtered=useMemo(()=>{
    const needle=query.trim().toLowerCase()
    const selectedCategory=routeCategory||category
    return services.filter(service=>(selectedCategory==='all'||service.category_id===selectedCategory)&&(!needle||`${service.name} ${service.description||''}`.toLowerCase().includes(needle)))
  },[services,query,category,routeCategory])
  const activeCategory=categories.find(item=>item.id===routeCategory)
  const openCategory=(id:string)=>{history.pushState({onCallInternal:true},'',`/services/${encodeURIComponent(id)}`);setRouteCategory(id);setCategory(id);setQuery('');window.scrollTo({top:0,behavior:'smooth'})}
  const goHome=()=>{history.pushState({onCallInternal:true},'','/');setRouteCategory('');setCategory('all');setQuery('');window.scrollTo({top:0,behavior:'smooth'})}
  const goBack=()=>history.state?.onCallInternal?history.back():goHome()
  const openAuth=(service='')=>{setSelectedService(service);setError('');setNotice('');document.getElementById('sign-in')?.scrollIntoView({behavior:'smooth',block:'start'});document.querySelector<HTMLInputElement>('#sign-in input')?.focus({preventScroll:true})}

  const submit=async(event:React.FormEvent)=>{
    event.preventDefault();if(busy)return
    setBusy(true);setError('');setNotice('')
    try{
      const cleanEmail=email.trim().toLowerCase()
      if(mode==='signup'){
        if(name.trim().length<2)throw new Error('Enter your full name.')
        const {data,error:signupError}=await supabase.auth.signUp({email:cleanEmail,password,options:{data:{full_name:name.trim(),app:'on_call'},emailRedirectTo:'https://oncallallday.com/auth/confirm'}})
        if(signupError)throw signupError
        if(data.user&&data.user.identities?.length===0)throw new Error('This email already has a login. Sign in with it, or reset the password.')
        if(data.session){setSession(data.session);return}
        setNotice('Account created. Check your email to confirm your address, then sign in.')
        setMode('signin');setPassword('');return
      }
      const {data,error:signinError}=await supabase.auth.signInWithPassword({email:cleanEmail,password})
      if(signinError)throw signinError
      setSession(data.session)
    }catch(authError){const message=authError instanceof Error?authError.message:'Authentication failed';setError(/email not confirmed/i.test(message)?'Confirm your email first, then sign in.':message)}
    finally{setBusy(false)}
  }

  if(session)return <OnCallMarketplace/>

  return <div className={`oc-entry ocn-entry ${routeCategory?'oc-category-page':'oc-home-page'}`}>
    <section className="ocn-gate">
      <div className="ocn-gate-art"><video src="/motion/on-call.mp4" poster="/motion/on-call.jpg" autoPlay muted loop playsInline aria-label="ON CALL"/></div>
      <div className="ocn-gate-copy"><h1>One button.<br/><em>72 services.</em></h1><p>Pick what you need, see the price, and follow your provider live.</p></div>
      <form id="sign-in" className="ocp-auth-card ocn-signin" onSubmit={submit}>
        {selectedService&&<p className="ocn-closed" role="status">Sign in to see <b>{selectedService}</b>.</p>}
        <div className="ocn-seg"><button type="button" aria-pressed={mode==='signin'} onClick={()=>{setMode('signin');setError('');setNotice('')}}>Sign in</button><button type="button" aria-pressed={mode==='signup'} onClick={()=>{setMode('signup');setError('');setNotice('')}}>Create account</button></div>
        {mode==='signup'&&<label className="ocn-field">Full name<input required minLength={2} value={name} onChange={e=>setName(e.target.value)} autoComplete="name"/></label>}
        <label className="ocn-field">Email<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" placeholder="you@email.com"/></label>
        <label className="ocn-field">Password<span className="ocn-pass"><input required minLength={8} type={showPassword?'text':'password'} value={password} onChange={e=>setPassword(e.target.value)} autoComplete={mode==='signin'?'current-password':'new-password'} placeholder="8+ characters"/><button type="button" onClick={()=>setShowPassword(v=>!v)}>{showPassword?'Hide':'Show'}</button></span></label>
        {notice&&<p className="ocn-notice" role="status">{notice}</p>}{error&&<p className="ocn-error" role="alert">{error}</p>}
        <button className="ocn-primary" disabled={busy}>{busy?'Connecting…':mode==='signin'?'Enter ON CALL':'Create my account'}</button>
        <div className="ocn-row"><button type="button" className="ocn-link" onClick={()=>document.querySelector<HTMLButtonElement>('.ocn-rail .ocar-launch')?.click()}>Forgot password?</button><a className="ocn-link" href="/provider">Provider sign in</a></div>
      </form>
    </section>
    <main className="ocn-page ocn-public">
      {!routeCategory&&<section id="services"><h2 className="ocn-h2">What do you need?</h2><div className="oce-category-grid ocn-cats">{categories.map(item=><button type="button" key={item.id} data-category={item.id} onClick={()=>openCategory(item.id)}><i aria-hidden="true">{CATEGORY_ICON[item.id]||'🛎️'}</i>{item.name}</button>)}</div></section>}
      {routeCategory&&<section id="services"><button type="button" className="ocn-link ocn-up" onClick={goBack}>‹ All categories</button><h2 className="ocn-h1">{activeCategory?.name||'Services'}</h2><input className="ocn-search" type="search" aria-label="Search this category" value={query} onChange={e=>setQuery(e.target.value)} placeholder={`Search ${activeCategory?.name||'services'}`}/>{filtered.length?<div className="ocn-grid">{filtered.map(service=><button type="button" key={service.id} className="ocn-service" data-service={service.id} onClick={()=>openAuth(service.name)}><i aria-hidden="true">{CATEGORY_ICON[service.category_id]||'🛎️'}</i><strong>{service.name}</strong><span>{money(service.base_price)}<small>{service.pricing_unit==='hourly'?' / hour':service.pricing_unit==='daily'?' / day':service.pricing_unit==='starting'?' and up':''}</small></span></button>)}</div>:<p className="ocn-empty">Nothing matches that. Try a shorter word.</p>}</section>}
      <section className="ocn-earn"><div><h2>Have a skill? Get paid for it.</h2><p>Apply, get verified, and choose the work you want.</p></div><a className="ocn-secondary" href="/apply">Apply as a provider</a></section>
      <footer className="ocn-legal"><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/support">Support</a></footer>
    </main>
  </div>
}
