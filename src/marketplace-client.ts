import { supabase } from './supabase'

export type MarketplaceCategory = {
  id: string
  name: string
  description: string | null
  icon_key: string | null
  sort_order: number
}

export type MarketplaceService = {
  id: string
  category_id: string
  name: string
  description: string | null
  base_price: number
  pricing_unit: string
  duration_minutes: number | null
  on_demand_available: boolean
  scheduled_available: boolean
  recurring_available: boolean
  icon_key: string | null
  image_url: string | null
  sort_order: number
}

export type MarketplaceBooking = {
  id: string
  service_id: string | null
  service_name: string
  category_name: string | null
  status: string
  address: string | null
  lat: number | null
  lng: number | null
  market_city?: string | null
  market_state?: string | null
  total_price: number
  pricing_status?: string | null
  scheduled_at: string | null
  request_type: string | null
  recurring_rule: string | null
  pricing_unit: string | null
  duration_minutes: number | null
  customer_notes: string | null
  provider_id: string | null
  created_at: string
  completed_at: string | null
  rating: number | null
  provider?: {
    id: string
    rating: number | null
    total_jobs: number | null
    user?: { full_name: string | null } | null
  } | null
}

export type CancellationQuote = {
  bookingId: string
  status: string
  canCancel: boolean
  feeAmount: number
  providerCompensation: number
  reason: string
  policyVersion: number
}

export type ServiceArea = { city: string; state: string; lat: number; lng: number }
export type LiveView = {
  status: string
  searching: boolean
  radius_miles?: number | null
  providers_asked?: number | null
  provider?: { name: string; rating: number | null; jobs: number | null }
  position?: { lat: number; lng: number; updated_at: string } | null
  eta_minutes?: number | null
}

export async function loadMarketplaceCatalog() {
  const [categoriesResult, servicesResult] = await Promise.all([
    supabase.from('oc_service_categories').select('*').eq('is_active', true).order('sort_order'),
    supabase.from('oc_service_catalog').select('*').eq('is_active', true).order('category_id').order('sort_order'),
  ])
  if (categoriesResult.error) throw categoriesResult.error
  if (servicesResult.error) throw servicesResult.error
  return { categories: (categoriesResult.data || []) as MarketplaceCategory[], services: (servicesResult.data || []) as MarketplaceService[] }
}

// The founder's launch list lives in the database. If it cannot be read, nothing is open.
export async function loadOpenServices(): Promise<Set<string>> {
  const { data, error } = await supabase.rpc('oc_open_services')
  if (error || !Array.isArray(data)) return new Set()
  return new Set(data.map((row: any) => String(typeof row === 'string' ? row : row?.oc_open_services ?? row?.service_id ?? '')).filter(Boolean))
}

export async function loadServiceAreas(): Promise<ServiceArea[]> {
  const { data, error } = await supabase.from('oc_service_zones').select('city,state_code,center_lat,center_lng').eq('is_active', true)
  if (error) throw error
  const areas = new Map<string, { city: string; state: string; lat: number[]; lng: number[] }>()
  for (const zone of data || []) {
    const key = `${zone.city}|${zone.state_code}`
    const area = areas.get(key) || { city: zone.city, state: zone.state_code, lat: [], lng: [] }
    if (zone.center_lat != null && zone.center_lng != null) { area.lat.push(Number(zone.center_lat)); area.lng.push(Number(zone.center_lng)) }
    areas.set(key, area)
  }
  const middle = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length
  return [...areas.values()].filter(area => area.lat.length).map(area => ({ city: area.city, state: area.state, lat: middle(area.lat), lng: middle(area.lng) })).sort((a, b) => a.city.localeCompare(b.city))
}

// Money is stored in cents. Screens show dollars.
const BOOKING_FIELDS = '*,provider:oc_provider_profiles!oc_bookings_provider_id_fkey(id,rating,total_jobs)'
const toBooking = (row: any): MarketplaceBooking => ({
  ...row,
  total_price: (Number(row.final_price_cents ?? row.total_price_cents ?? row.estimated_price_cents ?? 0) + Number(row.tax_amount_cents || 0)) / 100,
  address: row.address ?? row.service_address ?? null,
  lat: row.lat ?? row.service_lat ?? null,
  lng: row.lng ?? row.service_lng ?? null,
})

export async function loadMarketplaceBooking(bookingId: string) {
  const { data, error } = await supabase.from('oc_bookings').select(BOOKING_FIELDS).eq('id', bookingId).single()
  if (error) throw error
  return toBooking(data)
}

export async function loadLiveView(bookingId: string): Promise<LiveView | null> {
  const { data, error } = await supabase.rpc('oc_booking_live', { p_booking_id: bookingId })
  return error ? null : data as LiveView
}

export async function loadMarketplaceProfile(authId: string) {
  const read = () => supabase.from('oc_users').select('*').eq('auth_id', authId).maybeSingle()
  let { data, error } = await read()
  // One login can already exist from S.O.S. The first ON CALL sign-in adds the customer profile.
  if (!error && !data) { await supabase.rpc('oc_join'); ({ data, error } = await read()) }
  if (error) throw error
  if (!data) throw new Error('This sign-in has no ON CALL profile yet. Contact support and we will connect it.')
  return data
}

export async function loadMarketplaceBookings(customerId: string) {
  const { data, error } = await supabase.from('oc_bookings').select(BOOKING_FIELDS).eq('customer_id', customerId).order('created_at', { ascending: false })
  if (error) throw error
  return (data || []).map(toBooking)
}

export type PriceQuote = { unit: string; units: number; base_price: number; busy_rate: number; subtotal: number; tax: number; total: number; estimate: boolean }
// Same math the server books with. Null when quotes are not available, which also means booking is closed.
export async function loadPriceQuote(serviceId: string, lat: number, lng: number): Promise<PriceQuote | null> {
  const { data, error } = await supabase.rpc('oc_quote_service', { p_service_id: serviceId, p_lat: lat, p_lng: lng })
  return error ? null : data as PriceQuote
}

export async function countUnread(): Promise<number> {
  const { count } = await supabase.from('oc_notifications').select('id', { count: 'exact', head: true }).eq('is_read', false)
  return count || 0
}

export async function createMarketplaceBooking(input: {
  serviceId: string
  expectedPrice: number
  requestKey: string
  street: string
  city: string
  state: string
  latitude: number | null
  longitude: number | null
  scheduledLocal?: string | null
  recurringRule?: string | null
  notes?: string | null
}) {
  const { data, error } = await supabase.rpc('oc_request_service', {
    p_service_id: input.serviceId,
    p_address: `${input.street.trim()}, ${input.city}, ${input.state}`,
    p_city: input.city,
    p_state: input.state,
    p_lat: input.latitude,
    p_lng: input.longitude,
    p_expected_price: input.expectedPrice,
    p_request_key: input.requestKey,
    p_scheduled_local: input.scheduledLocal || null,
    p_recurring_rule: input.recurringRule ?? null,
    p_notes: input.notes || null,
  })
  if (error) throw new Error(error.code === 'PGRST202' ? 'Booking is closed for this service. No booking was created.' : error.message)
  return toBooking(data)
}

export async function getMarketplaceCancellationQuote(bookingId: string) {
  const { data, error } = await supabase.functions.invoke('oc-cancel-booking', { body: { bookingId, action: 'quote' } })
  if (error) throw error
  if (data?.error) throw new Error(data.error)
  return data as CancellationQuote
}

// The customer sees the fee first; the server refuses if it changed since.
export async function cancelMarketplaceBooking(bookingId: string, quote: CancellationQuote) {
  if (!quote.canCancel) throw new Error(quote.reason || 'This booking can no longer be canceled here.')
  const { data, error } = await supabase.functions.invoke('oc-cancel-booking', {
    body: { bookingId, action: 'cancel', expectedFeeAmount: Number(quote.feeAmount || 0), reason: quote.reason },
  })
  if (error) throw error
  if (data?.error) throw new Error(data.error)
  return loadMarketplaceBooking(bookingId)
}

export async function rateMarketplaceBooking(bookingId: string, rating: number) {
  const { data, error } = await supabase.rpc('oc_rate_booking', { p_booking_id: bookingId, p_rating: rating })
  if (error) throw error
  return data as MarketplaceBooking
}

export function bookingStage(status: string) {
  return ({ pending:'requested',matching:'matching',assigned:'assigned',en_route:'en_route',on_site:'on_site',working:'working',completed:'completed',canceled:'canceled' } as Record<string,string>)[status] || 'requested'
}
