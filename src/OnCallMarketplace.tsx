import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js'
import { loadStripe } from '@stripe/stripe-js'
import { supabase, createBookingPayment } from './supabase'
import {
  cancelMarketplaceBooking, countUnread, createMarketplaceBooking, getMarketplaceCancellationQuote, loadLiveView, loadMarketplaceBooking,
  loadMarketplaceBookings, loadMarketplaceProfile, loadOpenServices, loadPriceQuote, loadServiceAreas, rateMarketplaceBooking,
  type CancellationQuote, type LiveView, type MarketplaceBooking, type MarketplaceCategory, type MarketplaceService, type PriceQuote, type ServiceArea,
} from './marketplace-client'
import { GROUPS, TYPE_ICON, inGroup, loadStartingCatalog } from './starting-services'
import { answersToNotes, missingAnswers, questionsFor } from './service-questions'
import ServiceMap, { type MapPin } from './ServiceMap'

const stripeKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY as string | undefined
const stripePromise = stripeKey ? loadStripe(stripeKey) : null
const ATLANTA: ServiceArea = { city: 'Atlanta', state: 'GA', lat: 33.749, lng: -84.388 }

const STATUS_LABEL: Record<string, string> = {
  pending: 'Request received', matching: 'Finding your provider', assigned: 'Provider confirmed', en_route: 'Provider on the way',
  on_site: 'Provider arrived', working: 'Work in progress', completed: 'Completed', canceled: 'Canceled',
}
const TRACK = [['matching', 'Finding'], ['assigned', 'Confirmed'], ['en_route', 'On the way'], ['on_site', 'Arrived'], ['working', 'Working'], ['completed', 'Done']] as const
const POPULAR = ['standard_clean', 'clogged_drain', 'home_lockout', 'handyman', 'lawn_cut', 'ac_service', 'tv_mount', 'moving_labor']
const UNIT: Record<string, string> = { hourly: 'per hour', flat: 'flat price', starting: 'starting price', daily: 'per day' }
const dollars = (value: unknown) => `$${Number(value || 0).toLocaleString('en-US', { minimumFractionDigits: Number(value || 0) % 1 ? 2 : 0, maximumFractionDigits: 2 })}`
const priceNote = 'Your provider confirms the price. You approve it before you pay.'
const isLive = (booking: MarketplaceBooking) => !['completed', 'canceled'].includes(booking.status)
const openProfileTool = (tool: 'addresses' | 'payments' | 'recurring') => window.dispatchEvent(new CustomEvent('oncall:open-profile-tool', { detail: { tool } }))
// Receipts, sharing, chat and inbox are separate tools that keep their own hidden launch button.
const openTool = (label: string) => { const tool = [...document.querySelectorAll<HTMLButtonElement>('.ocn-rail button')].find(button => String(button.textContent).trim().toUpperCase().startsWith(label)); tool?.click(); return Boolean(tool) }
const message = (error: unknown, fallback: string) => (error as any)?.message ? String((error as any).message) : fallback

const findMe = () => new Promise<{ lat: number; lng: number }>((resolve, reject) => {
  if (!navigator.geolocation) return reject(new Error('This device does not share location. Tap the map instead.'))
  navigator.geolocation.getCurrentPosition(p => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }), () => reject(new Error('Location is turned off. Tap the map instead.')), { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 })
})

function PaymentAuthorization({ onAuthorized }: { onAuthorized: () => void }) {
  const stripe = useStripe(), elements = useElements()
  const [busy, setBusy] = useState(false), [error, setError] = useState('')
  const submit = async () => {
    if (!stripe || !elements || busy) return
    setBusy(true); setError('')
    const result = await stripe.confirmPayment({ elements, redirect: 'if_required' })
    if (result.error) setError(result.error.message || 'Payment authorization failed')
    else onAuthorized()
    setBusy(false)
  }
  return <><PaymentElement/>{error && <p className="ocn-error" role="alert">{error}</p>}<button type="button" className="ocn-primary" onClick={submit} disabled={!stripe || busy}>{busy ? 'Authorizing…' : 'Authorize payment'}</button><p className="ocn-fine">Your card is held now and charged after the work is done.</p></>
}

function ServiceSheet({ service, category, open, areas, start, onClose, onBooked }: {
  service: MarketplaceService; category: string; open: boolean; areas: ServiceArea[]; start: 'now' | 'schedule'
  onClose: () => void; onBooked: (booking: MarketplaceBooking) => void
}) {
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [mode, setMode] = useState<'now' | 'schedule' | 'recurring'>(start === 'schedule' && service.scheduled_available ? 'schedule' : service.on_demand_available ? 'now' : 'schedule')
  const [area, setArea] = useState<ServiceArea>(areas[0] || ATLANTA)
  const [street, setStreet] = useState('')
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null)
  const [when, setWhen] = useState('')
  const [repeat, setRepeat] = useState('weekly')
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [quote, setQuote] = useState<PriceQuote | null>(null)
  const requestKey = useRef(crypto.randomUUID())
  const body = useRef<HTMLDivElement>(null)
  const missing = missingAnswers(service.id, answers)
  const go = (next: number) => { setError(''); setStep(next); body.current?.scrollTo({ top: 0 }) }

  const next = async () => {
    if (step === 0) return missing.length ? setError(`Answer: ${missing[0].label}`) : go(1)
    if (!/\d+.*[A-Za-z]/.test(street)) return setError('Enter the street number and street name.')
    if (!pin) return setError('Set the location on the map so the closest provider can be found.')
    if (mode !== 'now' && !when) return setError('Choose a date and time.')
    setBusy(true); setQuote(await loadPriceQuote(service.id, pin.lat, pin.lng)); setBusy(false)
    go(2)
  }
  const locate = async () => { setError(''); try { setPin(await findMe()) } catch (e) { setError(message(e, 'Tap the map to set your location.')) } }
  const submit = async () => {
    if (busy || !open || !quote) return
    setBusy(true); setError('')
    try {
      onBooked(await createMarketplaceBooking({
        serviceId: service.id, expectedPrice: Number(quote.subtotal), requestKey: requestKey.current, street, city: area.city, state: area.state,
        latitude: pin?.lat ?? null, longitude: pin?.lng ?? null, scheduledLocal: mode === 'now' ? null : when,
        recurringRule: mode === 'recurring' ? repeat : null, notes: answersToNotes(service.id, answers, notes),
      }))
    } catch (e) { setError(message(e, 'The request could not be sent. No booking was created.')); if (pin) setQuote(await loadPriceQuote(service.id, pin.lat, pin.lng)) }
    finally { setBusy(false) }
  }
  const whenText = mode === 'now' ? 'As soon as possible' : when ? new Date(when).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) + ` (${area.city} time)${mode === 'recurring' ? `, repeats ${repeat === 'biweekly' ? 'every 2 weeks' : repeat}` : ''}` : ''

  return <div className="ocn-back" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
    <section className="ocn-sheet" role="dialog" aria-modal="true" aria-label={service.name} data-service={service.id}>
      <header className="ocn-sheet-head"><i aria-hidden="true">{TYPE_ICON[service.category_id] || '🛎️'}</i><div><small>{category}</small><h2>{service.name}</h2><p>{service.base_price > 0 ? <>{dollars(service.base_price)} <span>{UNIT[service.pricing_unit] || service.pricing_unit}</span></> : <span>Price confirmed before work starts</span>}</p></div><button type="button" className="ocn-x" onClick={onClose} aria-label="Close">×</button></header>
      <ol className="ocn-steps" aria-label="Booking steps">{['Details', 'Where and when', 'Review'].map((label, index) => <li key={label} className={index === step ? 'on' : index < step ? 'done' : ''} aria-current={index === step ? 'step' : undefined}>{label}</li>)}</ol>
      <div className="ocn-sheet-body" ref={body}>
        {!open && <p className="ocn-closed" role="status"><b>Booking is closed for this service.</b> You can look through it. No request will be sent.</p>}
        {step === 0 && <>
          {service.description && <p className="ocn-lead">{service.description}</p>}
          {questionsFor(service.id).map(q => q.options
            ? <fieldset key={q.id} className="ocn-q"><legend>{q.label}</legend><div className="ocn-chips">{q.options.map(option => <button type="button" key={option} aria-pressed={answers[q.id] === option} onClick={() => setAnswers(v => ({ ...v, [q.id]: option }))}>{option}</button>)}</div></fieldset>
            : <label key={q.id} className="ocn-field">{q.label}{!q.required && <em> (optional)</em>}<input value={answers[q.id] || ''} placeholder={q.placeholder} maxLength={300} onChange={e => setAnswers(v => ({ ...v, [q.id]: e.target.value }))}/></label>)}
        </>}
        {step === 1 && <>
          <div className="ocn-chips ocn-modes">{service.on_demand_available && <button type="button" aria-pressed={mode === 'now'} onClick={() => setMode('now')}>Now</button>}{service.scheduled_available && <button type="button" aria-pressed={mode === 'schedule'} onClick={() => setMode('schedule')}>Schedule</button>}{service.recurring_available && <button type="button" aria-pressed={mode === 'recurring'} onClick={() => setMode('recurring')}>Repeat</button>}</div>
          {mode !== 'now' && <label className="ocn-field">Date and time in {area.city}<input type="datetime-local" value={when} onChange={e => setWhen(e.target.value)}/></label>}
          {mode === 'recurring' && <label className="ocn-field">How often<select value={repeat} onChange={e => setRepeat(e.target.value)}><option value="weekly">Every week</option><option value="biweekly">Every 2 weeks</option><option value="monthly">Every month</option></select></label>}
          <label className="ocn-field">Street address<input value={street} onChange={e => setStreet(e.target.value)} placeholder="123 Peachtree St NE, Unit 4" autoComplete="street-address"/></label>
          <label className="ocn-field">City<select value={`${area.city}|${area.state}`} onChange={e => { const found = areas.find(a => `${a.city}|${a.state}` === e.target.value); if (found) { setArea(found); setPin(null) } }}>{(areas.length ? areas : [ATLANTA]).map(a => <option key={`${a.city}|${a.state}`} value={`${a.city}|${a.state}`}>{a.city}, {a.state}</option>)}</select></label>
          <div className="ocn-pick"><div><b>{pin ? 'Location set' : 'Tap the map at your address'}</b><button type="button" onClick={locate}>Use my location</button></div><ServiceMap center={pin ? [pin.lat, pin.lng] : [area.lat, area.lng]} zoom={pin ? 14 : 11} pins={pin ? [{ ...pin, kind: 'you', label: 'Service location' }] : []} onPick={(lat, lng) => { setPin({ lat, lng }); setError('') }} label="Tap to set the service location"/></div>
        </>}
        {step === 2 && <>
          <dl className="ocn-review"><div><dt>Service</dt><dd>{service.name}</dd></div><div><dt>When</dt><dd>{whenText}</dd></div><div><dt>Where</dt><dd>{street}, {area.city}, {area.state}</dd></div>{questionsFor(service.id).filter(q => answers[q.id]).map(q => <div key={q.id}><dt>{q.label.replace(/\?$/, '')}</dt><dd>{answers[q.id]}</dd></div>)}{quote ? <>{quote.unit === 'hourly' && <div><dt>Time</dt><dd>{Number(quote.units)} hours at {dollars(quote.base_price)}</dd></div>}{!quote.needs_price && Number(quote.busy_rate) > 1 && <div><dt>Busy right now</dt><dd>{Math.round((Number(quote.busy_rate) - 1) * 100)}% higher</dd></div>}{quote.needs_price ? null : <div><dt>Tax</dt><dd>{dollars(quote.tax)}</dd></div>}<div className="ocn-total"><dt>{quote.needs_price ? 'Price' : quote.estimate ? 'Starting total' : 'Total'}</dt><dd>{quote.needs_price ? 'Provider confirms' : dollars(quote.total)}</dd></div></> : <div className="ocn-total"><dt>Price</dt><dd>{service.base_price > 0 ? <>{dollars(service.base_price)} <small>{UNIT[service.pricing_unit] || service.pricing_unit}</small></> : 'Provider confirms'}</dd></div>}</dl>
          {quote?.needs_price && <p className="ocn-fine">{priceNote} You can cancel for free until your provider starts driving.</p>}
          {quote?.estimate && !quote.needs_price && <p className="ocn-fine">This is the starting price. Your provider confirms the final price, and you approve it before paying.</p>}
          <label className="ocn-field">Anything else? <em>(optional)</em><textarea value={notes} maxLength={600} onChange={e => setNotes(e.target.value)} placeholder="Gate code, parking, preferences"/></label>
          <p className="ocn-fine">The closest available provider is asked first and has 2 minutes to answer. You authorize payment after a provider accepts, and before they travel.</p>
        </>}
      </div>
      <footer className="ocn-sheet-foot">{error && <p className="ocn-error" role="alert">{error}</p>}<div>{step > 0 && <button type="button" className="ocn-secondary" onClick={() => go(step - 1)}>Back</button>}{step < 2 ? <button type="button" className="ocn-primary" disabled={busy} onClick={next}>{busy ? 'Checking the price…' : 'Continue'}</button> : <button type="button" className="ocn-primary" disabled={!open || busy || !quote} onClick={submit}>{!open || !quote ? 'Booking closed' : busy ? 'Sending your request…' : mode === 'now' ? 'Request now' : 'Book it'}</button>}</div></footer>
    </section>
  </div>
}

function Tracker({ booking, onClose, onChanged, onPay }: { booking: MarketplaceBooking; onClose: () => void; onChanged: (booking: MarketplaceBooking) => void; onPay: (booking: MarketplaceBooking) => void }) {
  const [current, setCurrent] = useState(booking)
  const [live, setLive] = useState<LiveView | null>(null)
  const [paid, setPaid] = useState<string | null>(null)
  const [quote, setQuote] = useState<CancellationQuote | null>(null)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const refresh = useCallback(async () => {
    try {
      const [next, view, payment] = await Promise.all([loadMarketplaceBooking(booking.id), loadLiveView(booking.id), supabase.from('oc_booking_payments').select('status').eq('booking_id', booking.id).maybeSingle()])
      setCurrent(next); setLive(view); setPaid(payment.data?.status || null); onChanged(next); setError('')
    } catch (e) { setError(message(e, 'Live status is not updating right now.')) }
  }, [booking.id, onChanged])
  useEffect(() => {
    void refresh()
    const timer = window.setInterval(refresh, 5000)
    window.addEventListener('oncall:booking-refresh', refresh); window.addEventListener('oncall:provider-location', refresh)
    return () => { window.clearInterval(timer); window.removeEventListener('oncall:booking-refresh', refresh); window.removeEventListener('oncall:provider-location', refresh) }
  }, [refresh])

  const rank = Math.max(0, TRACK.findIndex(([id]) => id === (current.status === 'pending' ? 'matching' : current.status)))
  const needsPayment = current.status === 'assigned' && !['authorized', 'captured', 'transfer_pending', 'transferred'].includes(paid || '')
  const waitingForPrice = needsPayment && current.pricing_status === 'estimate'
  const pins: MapPin[] = []
  if (current.lat != null && current.lng != null) pins.push({ lat: Number(current.lat), lng: Number(current.lng), kind: 'you', label: 'Service location' })
  if (live?.position && ['assigned', 'en_route'].includes(current.status)) pins.push({ lat: Number(live.position.lat), lng: Number(live.position.lng), kind: 'provider', label: live.provider?.name || 'Your provider' })
  const askCancel = async () => { setBusy('quote'); setError(''); try { setQuote(await getMarketplaceCancellationQuote(current.id)) } catch (e) { setError(message(e, 'Cancellation is not available right now.')) } finally { setBusy('') } }
  const cancel = async () => { if (!quote) return; setBusy('cancel'); setError(''); try { const next = await cancelMarketplaceBooking(current.id, quote); setCurrent(next); onChanged(next); setQuote(null) } catch (e) { setError(message(e, 'The booking was not canceled.')) } finally { setBusy('') } }

  return <div className="ocn-tracker" role="dialog" aria-modal="true" aria-label={`${current.service_name} status`}>
    <div className="ocn-tracker-map">{pins.length ? <ServiceMap center={[pins[0].lat, pins[0].lng]} zoom={13} pins={pins} fit label="Service location and provider"/> : <p>No map location was saved with this booking.</p>}</div>
    <section>
      <header><div><small>{current.service_name}</small><h2>{STATUS_LABEL[current.status] || current.status}</h2></div><button type="button" className="ocn-x" onClick={onClose} aria-label="Close">×</button></header>
      {live?.eta_minutes != null && ['assigned', 'en_route'].includes(current.status) && <p className="ocn-eta"><b>{live.eta_minutes} min</b> away, from their live location</p>}
      {live && live.eta_minutes == null && current.status === 'en_route' && <p className="ocn-fine">Arrival time shows when your provider's location is live.</p>}
      {['pending', 'matching'].includes(current.status) && <p className="ocn-searching" role="status"><i/>{current.scheduled_at ? 'Your request is saved. A provider will be confirmed before your time.' : `Asking the closest provider first.${live?.providers_asked ? ` ${live.providers_asked} asked so far.` : ''}`}</p>}
      <ol className="ocn-track">{TRACK.map(([id, label], index) => <li key={id} className={current.status === 'canceled' ? '' : index < rank ? 'done' : index === rank ? 'on' : ''}>{label}</li>)}</ol>
      {live?.provider && <div className="ocn-person"><i aria-hidden="true">{live.provider.name[0]}</i><div><b>{live.provider.name}</b><span>{live.provider.rating ? `★ ${Number(live.provider.rating).toFixed(1)}` : 'New provider'} · {live.provider.jobs || 0} jobs</span></div><button type="button">Message</button><button type="button">Call</button></div>}
      {waitingForPrice && <p className="ocn-searching" role="status"><i/>{live?.provider?.name || 'Your provider'} is confirming the final price. You approve it before you pay.</p>}
      {needsPayment && !waitingForPrice && <div className="ocn-pay"><p><b>Authorize {dollars(current.total_price)}</b> so your provider can start driving. You are charged after the work is done.</p><button type="button" className="ocn-primary" onClick={() => onPay(current)}>Authorize payment</button></div>}
      <dl className="ocn-review"><div><dt>Where</dt><dd>{current.address}</dd></div>{current.scheduled_at && <div><dt>When</dt><dd>{new Date(current.scheduled_at).toLocaleString()}</dd></div>}<div><dt>{current.pricing_status === 'estimate' && current.total_price > 0 ? 'Starting price' : 'Price'}</dt><dd>{current.total_price > 0 ? dollars(current.total_price) : 'Provider confirms'}</dd></div></dl>
      {error && <p className="ocn-error" role="alert">{error}</p>}
      {isLive(current) && current.provider_id && <button type="button" className="ocn-link" onClick={() => { if (!openTool('SHARE')) setError('Sharing opens in a few seconds. Try again.') }}>Share live tracking</button>}
      {quote ? <div className="ocn-pay"><p>{quote.canCancel ? <><b>{Number(quote.feeAmount) > 0 ? `Cancel for a ${dollars(quote.feeAmount)} fee?` : 'Cancel at no charge?'}</b> {quote.reason}</> : quote.reason}</p><div className="ocn-row"><button type="button" className="ocn-secondary" onClick={() => setQuote(null)}>Keep booking</button>{quote.canCancel && <button type="button" className="ocn-danger" disabled={busy === 'cancel'} onClick={cancel}>{busy === 'cancel' ? 'Canceling…' : 'Cancel booking'}</button>}</div></div>
        : ['pending', 'matching', 'assigned', 'en_route'].includes(current.status) && <button type="button" className="ocn-link" disabled={busy === 'quote'} onClick={askCancel}>{busy === 'quote' ? 'Checking the fee…' : 'Cancel this booking'}</button>}
    </section>
  </div>
}

export default function OnCallMarketplace() {
  const [booting, setBooting] = useState(true)
  const [bootError, setBootError] = useState('')
  const [email, setEmail] = useState('')
  const [profile, setProfile] = useState<any>(null)
  const [categories, setCategories] = useState<MarketplaceCategory[]>([])
  const [services, setServices] = useState<MarketplaceService[]>([])
  const [openIds, setOpenIds] = useState<Set<string>>(new Set())
  const [areas, setAreas] = useState<ServiceArea[]>([])
  const [bookings, setBookings] = useState<MarketplaceBooking[]>([])
  const [tracked, setTracked] = useState<MarketplaceBooking | null>(null)
  const [tab, setTab] = useState<'home' | 'services' | 'bookings' | 'profile'>('home')
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const [start, setStart] = useState<'now' | 'schedule'>('now')
  const [selected, setSelected] = useState<MarketplaceService | null>(null)
  const [me, setMe] = useState<{ lat: number; lng: number } | null>(null)
  const [payment, setPayment] = useState<{ clientSecret: string } | null>(null)
  const [toast, setToast] = useState('')
  const [unread, setUnread] = useState(0)

  const refreshBookings = useCallback(async (customerId?: string) => {
    const id = customerId || profile?.id
    if (!id) return
    const [list, count] = await Promise.all([loadMarketplaceBookings(id), countUnread()])
    setBookings(list); setUnread(count)
  }, [profile?.id])

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession()
        if (!session?.user) return
        const [catalog, open, nextAreas, nextProfile] = await Promise.all([loadStartingCatalog(), loadOpenServices(), loadServiceAreas().catch(() => []), loadMarketplaceProfile(session.user.id)])
        if (!active) return
        setCategories(catalog.categories); setServices(catalog.services); setOpenIds(open); setAreas(nextAreas); setEmail(session.user.email || ''); setProfile(nextProfile)
        if (nextProfile.role !== 'provider') { setBookings(await loadMarketplaceBookings(nextProfile.id)); setUnread(await countUnread()) }
      } catch (e) { if (active) setBootError(message(e, 'ON CALL could not load your account.')) }
      finally { if (active) setBooting(false) }
    })()
    return () => { active = false }
  }, [])
  useEffect(() => { const run = () => { void refreshBookings().catch(() => {}) }; const timer = window.setInterval(run, 15000); window.addEventListener('oncall:booking-refresh', run); return () => { window.clearInterval(timer); window.removeEventListener('oncall:booking-refresh', run) } }, [refreshBookings])
  useEffect(() => { if (!toast) return; const timer = setTimeout(() => setToast(''), 3200); return () => clearTimeout(timer) }, [toast])
  useEffect(() => { document.querySelector('.oc2-content')?.scrollTo({ top: 0 }) }, [tab, category])

  const popular = useMemo(() => POPULAR.map(id => services.find(service => service.id === id)).filter(Boolean) as MarketplaceService[], [services])
  const filtered = useMemo(() => { const needle = query.trim().toLowerCase(); return services.filter(service => (category === 'all' || service.category_id === category) && (!needle || `${service.name} ${service.description || ''} ${categories.find(c => c.id === service.category_id)?.name || ''} ${categories.find(c => c.id === service.category_id)?.description || ''}`.toLowerCase().includes(needle))) }, [services, categories, category, query])
  const live = bookings.find(isLive)
  const area = areas[0] || ATLANTA
  const signOut = async () => { await supabase.auth.signOut(); window.location.assign('/') }
  const browse = (mode: 'now' | 'schedule', nextCategory = 'all') => { setStart(mode); setCategory(nextCategory); setQuery(''); setTab('services') }
  const useLocation = async () => { try { setMe(await findMe()) } catch (e) { setToast(message(e, 'Location is unavailable.')) } }
  const startPayment = async (booking: MarketplaceBooking) => { try { setPayment({ clientSecret: (await createBookingPayment(booking.id)).clientSecret }) } catch (e) { setToast(message(e, 'Payment is not available right now. Nothing was charged.')) } }
  const onChanged = useCallback((next: MarketplaceBooking) => setBookings(list => list.map(item => item.id === next.id ? next : item)), [])
  const tile = (service: MarketplaceService) => <button type="button" key={service.id} className="ocn-service" data-service={service.id} onClick={() => setSelected(service)}><i aria-hidden="true">{TYPE_ICON[service.category_id] || '🛎️'}</i><strong>{service.name}</strong>{service.base_price > 0 ? <span>{dollars(service.base_price)}<small>{service.pricing_unit === 'hourly' ? ' / hour' : service.pricing_unit === 'daily' ? ' / day' : service.pricing_unit === 'starting' ? ' and up' : ''}</small></span> : <span className="ocn-ask">Provider confirms price</span>}{!openIds.has(service.id) && <em>Not open yet</em>}</button>

  if (booting) return <div className="oc2-loading"><div className="oc2-loader-mark">OC</div><div className="oc2-loader-line"/><span>Opening ON CALL</span></div>
  if (bootError) return <main className="ocn-lock"><section><h1>ON CALL could not load.</h1><p>{bootError}</p><button type="button" className="ocn-primary" onClick={() => window.location.reload()}>Try again</button><button type="button" className="ocn-link" onClick={signOut}>Sign out</button></section></main>
  if (profile?.role === 'provider') return <main className="ocn-lock" data-portal-lock="provider"><section><i aria-hidden="true">🔒</i><h1>You are signed in as a provider.</h1><p>Provider accounts work in Provider Command. To book a service for yourself, sign out and use a customer account.</p><a className="ocn-primary" href="/provider">Open Provider Command</a><button type="button" className="ocn-secondary" onClick={signOut}>Sign out</button></section></main>

  return <div className="oc2-app ocn-app">
    <header className="oc2-topbar"><button type="button" className="ocn-logo" onClick={() => setTab('home')} aria-label="ON CALL home"><img src="/brand/on-call-logo.jpg" alt="ON CALL"/></button><div className="oc2-desktop-actions"><button type="button" onClick={useLocation}>{me ? 'Location on' : 'Set location'}</button><button type="button" onClick={() => setTab('services')}>Search</button><button type="button" onClick={() => setTab('bookings')}>Bookings</button><button type="button" onClick={() => setTab('profile')}>Account</button></div><button type="button" className="ocn-bell" onClick={() => openTool('INBOX')} aria-label={unread ? `Inbox, ${unread} unread` : 'Inbox'}><span aria-hidden="true">🔔</span>{unread > 0 && <b>{unread > 99 ? '99+' : unread}</b>}</button><button type="button" className="oc2-avatar" onClick={() => setTab('profile')} aria-label="Account">{(profile?.full_name || email || 'U')[0].toUpperCase()}</button></header>
    <main className="oc2-content"><div className="ocn-page">
      {tab === 'home' && <>
        <section className="ocn-hero"><ServiceMap center={me ? [me.lat, me.lng] : [area.lat, area.lng]} zoom={me ? 13 : 11} pins={me ? [{ ...me, kind: 'you', label: 'You' }] : []} label={`Map of ${area.city}`}/><div><h1>What do you need done?</h1><div className="ocn-row"><button type="button" className="ocn-primary" onClick={() => browse('now')}>Get Help Now</button><button type="button" className="ocn-secondary" onClick={() => browse('schedule')}>Schedule for Later</button></div></div></section>
        {live && <button type="button" className="ocn-live" onClick={() => setTracked(live)}><i/><span><strong>{STATUS_LABEL[live.status] || live.status}</strong><small>{live.service_name}</small></span><b>Open</b></button>}
        {openIds.size === 0 && <p className="ocn-closed" role="status"><b>Booking is not open yet.</b> Look through every service.</p>}
        <section><h2 className="ocn-h2">Quick book</h2><div className="ocn-grid">{popular.map(tile)}</div></section>
        {GROUPS.map(group => <section key={group} data-group={group}><h2 className="ocn-h2">{group}</h2><div className="ocn-cats ocn-pros">{categories.filter(inGroup(group)).map(item => <button type="button" key={item.id} data-category={item.id} onClick={() => browse('now', item.id)}><i aria-hidden="true">{TYPE_ICON[item.id]}</i><span>{item.name}<small>{item.description}</small></span></button>)}</div></section>)}
      </>}
      {tab === 'services' && <section><h1 className="ocn-h1">Browse Services</h1><input className="ocn-search" type="search" aria-label="Search services" value={query} onChange={e => setQuery(e.target.value)} placeholder="Leak, lockout, lawn, painting…"/><div className="ocn-filter" role="group" aria-label="Provider type"><button type="button" aria-pressed={category === 'all'} onClick={() => setCategory('all')}>All {services.length}</button>{categories.map(item => <button type="button" key={item.id} aria-pressed={category === item.id} onClick={() => setCategory(item.id)}>{item.name}</button>)}</div>{(category === 'all' ? categories : categories.filter(c => c.id === category)).map(item => { const list = filtered.filter(service => service.category_id === item.id); return list.length ? <div key={item.id}><h2 className="ocn-h2">{item.name}</h2><div className="ocn-grid">{list.map(tile)}</div></div> : null })}{filtered.length === 0 && <p className="ocn-empty">Nothing matches that. Try a shorter word.</p>}</section>}
      {tab === 'bookings' && <section><h1 className="ocn-h1">Bookings</h1>{bookings.length === 0 ? <div className="ocn-empty"><p>No bookings yet.</p><button type="button" className="ocn-primary" onClick={() => browse('now')}>Browse Services</button></div> : [['Active', bookings.filter(isLive)], ['Past', bookings.filter(b => !isLive(b))]].map(([label, list]) => (list as MarketplaceBooking[]).length > 0 && <div key={label as string}><h2 className="ocn-h2">{label as string}</h2><div className="ocn-list">{(list as MarketplaceBooking[]).map(booking => <article key={booking.id}><button type="button" onClick={() => setTracked(booking)}><span><strong>{booking.service_name}</strong><small>{STATUS_LABEL[booking.status] || booking.status} · {new Date(booking.scheduled_at || booking.created_at).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</small></span><b>{booking.total_price > 0 ? dollars(booking.total_price) : 'Price pending'}</b></button>{booking.status === 'completed' && !booking.rating && <div className="ocn-stars"><span>Rate it</span>{[1, 2, 3, 4, 5].map(value => <button type="button" key={value} aria-label={`${value} star${value > 1 ? 's' : ''}`} onClick={async () => { try { await rateMarketplaceBooking(booking.id, value); await refreshBookings(); setToast('Thank you. Rating saved.') } catch (e) { setToast(message(e, 'Rating was not saved.')) } }}>★</button>)}</div>}</article>)}</div></div>)}</section>}
      {tab === 'profile' && <section><h1 className="ocn-h1">{profile?.full_name || 'Account'}</h1><p className="ocn-fine">{email}</p><div className="ocn-list ocn-menu"><button type="button" onClick={() => openProfileTool('addresses')}><span><strong>Saved addresses</strong><small>Home, work and other places</small></span><b>›</b></button><button type="button" onClick={() => openProfileTool('payments')}><span><strong>Payment methods</strong><small>Cards on file</small></span><b>›</b></button><button type="button" onClick={() => openProfileTool('recurring')}><span><strong>Recurring services</strong><small>Pause, resume or cancel</small></span><b>›</b></button><button type="button" onClick={() => { if (!openTool('RECEIPTS')) setToast('Receipts show here after your first completed service.') }}><span><strong>Receipts</strong><small>Past services and payments</small></span><b>›</b></button><button type="button" onClick={() => { if (!openTool('ACCOUNT')) setToast('Account and privacy is loading. Try again.') }}><span><strong>Account and privacy</strong><small>Your data and closing your account</small></span><b>›</b></button><a href="/support"><span><strong>Help and support</strong><small>Get help with a booking</small></span><b>›</b></a><button type="button" onClick={signOut}><span><strong>Sign out</strong><small>Provider work needs a provider account</small></span><b>›</b></button></div><footer className="ocn-legal"><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/support">Support</a></footer></section>}
    </div></main>
    <nav className="oc2-nav" aria-label="Main">{([['home', '⌂', 'Home'], ['services', '◇', 'Services'], ['bookings', '◎', 'Bookings'], ['profile', '○', 'Account']] as const).map(([id, icon, label]) => <button type="button" key={id} className={tab === id ? 'active' : ''} aria-current={tab === id ? 'page' : undefined} onClick={() => { if (id === 'services') setCategory('all'); setTab(id) }}><span aria-hidden="true">{icon}</span><small>{label}</small></button>)}</nav>
    {selected && <ServiceSheet key={selected.id} service={selected} category={categories.find(item => item.id === selected.category_id)?.name || ''} open={openIds.has(selected.id)} areas={areas} start={start} onClose={() => setSelected(null)} onBooked={booking => { setSelected(null); setBookings(list => [booking, ...list.filter(item => item.id !== booking.id)]); setTracked(booking) }}/>}
    {tracked && <Tracker key={tracked.id} booking={tracked} onClose={() => { setTracked(null); void refreshBookings().catch(() => {}) }} onChanged={onChanged} onPay={startPayment}/>}
    {payment && stripePromise && <div className="ocn-back" onMouseDown={e => { if (e.target === e.currentTarget) setPayment(null) }}><section className="ocn-sheet" role="dialog" aria-modal="true" aria-label="Authorize payment"><header className="ocn-sheet-head"><div><h2>Authorize payment</h2></div><button type="button" className="ocn-x" onClick={() => setPayment(null)} aria-label="Close">×</button></header><div className="ocn-sheet-body"><Elements stripe={stripePromise} options={{ clientSecret: payment.clientSecret, appearance: { theme: 'night' } }}><PaymentAuthorization onAuthorized={() => { setPayment(null); void refreshBookings(); setToast('Payment authorized.') }}/></Elements></div></section></div>}
    {toast && <div className="ocn-toast" role="status">{toast}</div>}
  </div>
}
