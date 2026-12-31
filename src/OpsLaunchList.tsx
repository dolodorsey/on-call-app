import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from './supabase'

type Row = { id: string; name: string; category: string; price: number; unit: string; open: boolean; opened_by: string | null; ready: number }

// Which services customers can book. Closed until an owner or admin opens one; the server records every change.
export default function OpsLaunchList() {
  const [rows, setRows] = useState<Row[] | null>(null)
  const [category, setCategory] = useState('')
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const load = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return setRows(null)
    const { data, error } = await supabase.rpc('oc_ops_launch_list')
    if (!error) setRows((data || []) as Row[])
  }, [])
  useEffect(() => { void load(); const { data } = supabase.auth.onAuthStateChange(() => { setTimeout(load, 0) }); return () => data.subscription.unsubscribe() }, [load])
  const categories = useMemo(() => [...new Set((rows || []).map(row => row.category))], [rows])
  if (!rows?.length) return null
  const current = category || categories[0]
  const toggle = async (row: Row) => {
    setBusy(row.id); setError('')
    const { error } = await supabase.rpc('oc_ops_set_service_open', { p_service_id: row.id, p_open: !row.open })
    if (error) setError(error.message)
    await load(); setBusy('')
  }
  return <section className="ocn-ops ocn-launch" aria-label="Open services">
    <header><h2>Open services</h2><span>{rows.filter(row => row.open).length} of {rows.length} open for booking</span></header>
    {error && <p className="ocn-error" role="alert">{error}</p>}
    <div className="ocn-filter" role="group" aria-label="Category">{categories.map(name => <button type="button" key={name} aria-pressed={name === current} onClick={() => setCategory(name)}>{name}</button>)}</div>
    <div className="ocn-switches">{rows.filter(row => row.category === current).map(row => <div key={row.id} data-launch={row.id}><span><b>{row.name}</b><small>{row.ready ? `${row.ready} cleared provider${row.ready === 1 ? '' : 's'}` : 'No cleared provider yet'}</small></span><button type="button" role="switch" aria-checked={row.open} aria-label={`${row.name} open`} disabled={!!busy} onClick={() => toggle(row)}><i/></button></div>)}</div>
  </section>
}
