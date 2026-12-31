import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import ServiceMap, { type MapPin } from './ServiceMap'

type Board = {
  generated_at: string
  counts: Record<string, number>
  bookings: Array<{ id: string; service_name: string; status: string; city: string | null; lat: number | null; lng: number | null; created_at: string; scheduled_at: string | null; open: boolean; customer: string | null; provider: string | null; offers: { asked: number; waiting: number; declined: number; expired: number } }>
  providers: Array<{ id: string; name: string; rating: number | null; ready: boolean; online: boolean; lat: number | null; lng: number | null; services: number }>
}
const COUNTS: Array<[string, string]> = [['bookings_open', 'Open bookings'], ['bookings_searching', 'Looking for a provider'], ['providers_online', 'Providers online'], ['providers_ready', 'Providers cleared to work'], ['applications_waiting', 'Applications waiting'], ['completed_today', 'Completed today'], ['customers', 'Customers'], ['services_open', 'Services open']]
const words = (value: string) => value.replaceAll('_', ' ').replace(/^./, c => c.toUpperCase())

// Live marketplace board for operators. The server decides who may read it.
export default function OpsLiveBoard() {
  const [board, setBoard] = useState<Board | null>(null)
  const [stale, setStale] = useState(false)
  const load = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return setBoard(null)
    const { data, error } = await supabase.rpc('oc_ops_live_board')
    if (error) return setStale(true)
    setBoard(data as Board); setStale(false)
  }, [])
  useEffect(() => {
    void load(); const timer = window.setInterval(load, 10000)
    const { data } = supabase.auth.onAuthStateChange(() => { setTimeout(load, 0) })
    return () => { window.clearInterval(timer); data.subscription.unsubscribe() }
  }, [load])
  if (!board) return null
  const pins: MapPin[] = [
    ...board.bookings.filter(b => b.open && b.lat != null && b.lng != null).map(b => ({ lat: Number(b.lat), lng: Number(b.lng), kind: b.provider ? 'active' as const : 'waiting' as const, label: `${b.service_name} · ${words(b.status)}` })),
    ...board.providers.filter(p => p.online && p.lat != null && p.lng != null).map(p => ({ lat: Number(p.lat), lng: Number(p.lng), kind: 'you' as const, label: `${p.name} · online` })),
  ]
  return <section className="ocn-ops" aria-label="Live marketplace">
    <header><h2>Live marketplace</h2><span role="status" className={stale ? 'ocn-stale' : ''}>{stale ? 'Not updating. Last good view' : 'Updated'} {new Date(board.generated_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' })}</span></header>
    <div className="ocn-counts">{COUNTS.map(([key, label]) => <div key={key} data-count={key}><b>{board.counts[key] ?? 0}{key === 'services_open' ? ` of ${board.counts.services_total}` : ''}</b><span>{label}</span></div>)}</div>
    <div className="ocn-ops-grid">
      <div><ServiceMap center={[33.8, -84.385]} zoom={10} pins={pins} fit label="Open bookings and online providers"/><p className="ocn-key"><i className="wait"/>Waiting <i className="on"/>With a provider <i className="pro"/>Provider online</p></div>
      <div><h3>Bookings</h3>{board.bookings.length === 0 ? <p className="ocn-empty">No bookings yet.</p> : <div className="ocn-table"><table><thead><tr><th>Service</th><th>Customer</th><th>Provider</th><th>Status</th><th>Asked</th></tr></thead><tbody>{board.bookings.map(b => <tr key={b.id}><td>{b.service_name}</td><td>{b.customer || 'Unknown'}</td><td>{b.provider || (b.open ? 'Not assigned' : 'None')}</td><td>{words(b.status)}</td><td>{b.offers.asked}{b.offers.waiting ? ' (waiting on 1)' : ''}</td></tr>)}</tbody></table></div>}
        <h3>Providers</h3>{board.providers.length === 0 ? <p className="ocn-empty">No approved providers yet.</p> : <div className="ocn-table"><table><thead><tr><th>Name</th><th>Status</th><th>Cleared to work</th><th>Services</th></tr></thead><tbody>{board.providers.map(p => <tr key={p.id}><td>{p.name}</td><td>{p.online ? 'Online' : 'Offline'}</td><td>{p.ready ? 'Yes' : 'No'}</td><td>{p.services}</td></tr>)}</tbody></table></div>}</div>
    </div>
  </section>
}
