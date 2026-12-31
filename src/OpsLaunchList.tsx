import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'

type Row = { id: string; name: string; type_id: string; type: string; group: string; price: number; unit: string; open: boolean; opened_by: string | null; ready: number }
const UNITS: [string, string][] = [['flat', 'Flat price'], ['hourly', 'Per hour'], ['starting', 'Starting at']]
const priceText = (row: Row) => Number(row.price) > 0 ? `${row.unit === 'starting' ? 'From ' : ''}$${Number(row.price)}${row.unit === 'hourly' ? ' per hour' : ''}` : 'Provider confirms price'

// The founder's starting list. Closed until an owner or admin opens a service; the server records every change.
export default function OpsLaunchList() {
  const [rows, setRows] = useState<Row[] | null>(null)
  const [group, setGroup] = useState('')
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [pricing, setPricing] = useState<{ id: string; price: string; unit: string } | null>(null)
  const load = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return setRows(null)
    const { data, error } = await supabase.rpc('oc_ops_launch_list')
    if (!error) setRows((data || []) as Row[])
  }, [])
  useEffect(() => { void load(); const { data } = supabase.auth.onAuthStateChange(() => { setTimeout(load, 0) }); return () => data.subscription.unsubscribe() }, [load])
  if (!rows?.length) return null
  const groups = [...new Set(rows.map(row => row.group))], current = group || groups[0]
  const types = [...new Set(rows.filter(row => row.group === current).map(row => row.type_id))]
  const run = async (key: string, name: string, args: Record<string, unknown>) => {
    setBusy(key); setError('')
    const { error } = await supabase.rpc(name, args)
    if (error) setError(error.message); else setPricing(null)
    await load(); setBusy('')
  }
  return <section className="ocn-ops ocn-launch" aria-label="Open services">
    <header><h2>Open services</h2><span>{rows.filter(row => row.open).length} of {rows.length} open for booking</span></header>
    {error && <p className="ocn-error" role="alert">{error}</p>}
    <div className="ocn-filter" role="group" aria-label="Group">{groups.map(name => <button type="button" key={name} aria-pressed={name === current} onClick={() => setGroup(name)}>{name}</button>)}</div>
    {types.map(id => {
      const list = rows.filter(row => row.type_id === id), open = list.filter(row => row.open).length, all = open === list.length
      return <div key={id} className="ocn-type" data-type={id}>
        <div className="ocn-type-head"><h3>{list[0].type}</h3><span>{open} of {list.length} open</span><button type="button" className="ocn-secondary" disabled={!!busy} onClick={() => run(id, 'oc_ops_set_type_open', { p_type_id: id, p_open: !all })}>{all ? 'Close all' : 'Open all'}</button></div>
        <div className="ocn-switches">{list.map(row => <div key={row.id} data-launch={row.id}>
          <span><b>{row.name}</b><small>{row.ready ? `${row.ready} cleared provider${row.ready === 1 ? '' : 's'}` : 'No cleared provider yet'}</small><button type="button" className="ocn-price-edit" aria-label={`Change price for ${row.name}`} onClick={() => setPricing({ id: row.id, price: Number(row.price) > 0 ? String(Number(row.price)) : '', unit: Number(row.price) > 0 ? row.unit : 'flat' })}>{priceText(row)}</button></span>
          <button type="button" role="switch" aria-checked={row.open} aria-label={`${row.name} open`} disabled={!!busy} onClick={() => run(row.id, 'oc_ops_set_service_open', { p_service_id: row.id, p_open: !row.open })}><i/></button>
          {pricing?.id === row.id && <form className="ocn-price-form" onSubmit={e => { e.preventDefault(); void run(row.id, 'oc_ops_set_service_price', { p_service_id: row.id, p_price: Number(pricing.price || 0), p_unit: pricing.unit }) }}>
            <label>Price in dollars<input autoFocus inputMode="decimal" value={pricing.price} placeholder="Blank: provider confirms" onChange={e => setPricing({ ...pricing, price: e.target.value.replace(/[^0-9.]/g, '') })}/></label>
            <label>How it is charged<select value={pricing.unit} onChange={e => setPricing({ ...pricing, unit: e.target.value })}>{UNITS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
            <div className="ocn-row"><button type="button" className="ocn-secondary" onClick={() => setPricing(null)}>Cancel</button><button className="ocn-primary" disabled={!!busy}>Save price</button></div>
          </form>}
        </div>)}</div>
      </div>
    })}
  </section>
}
