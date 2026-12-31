// The founder's starting list: 25 provider types and the services each one offers. The database holds the same list and refuses to open anything else.
import list from './starting-services.json'
import { supabase } from './supabase'
import type { MarketplaceCategory, MarketplaceService } from './marketplace-client'

export type ProviderType = (typeof list)[number]
export const PROVIDER_TYPES: ProviderType[] = list
export const GROUPS = [...new Set(list.map(type => type.group))]
export const SERVICE_COUNT = list.reduce((sum, type) => sum + type.services.length, 0)
export const TYPE_ICON: Record<string, string> = Object.fromEntries(list.map(type => [type.id, type.icon]))

// Prices come only from the live catalog. No price there means the provider confirms it first.
export function startingCatalog(rows: any[]): { categories: MarketplaceCategory[]; services: MarketplaceService[] } {
  const live = new Map(rows.map(row => [row.id, row]))
  return {
    categories: list.map((type, index) => ({ id: type.id, name: type.name, description: type.offers, icon_key: null, sort_order: index })),
    services: list.flatMap(type => type.services.map((service, index) => {
      const row = live.get(service.id)
      return {
        id: service.id, category_id: type.id, name: service.name, description: service.description,
        base_price: Number(row?.base_price || 0), pricing_unit: row?.pricing_unit || 'starting', duration_minutes: row?.duration_minutes ?? null,
        on_demand_available: row?.on_demand_available ?? service.now, scheduled_available: row?.scheduled_available ?? service.later, recurring_available: row?.recurring_available ?? service.repeat,
        icon_key: null, image_url: null, sort_order: index,
      }
    })),
  }
}
export async function loadStartingCatalog() {
  const { data, error } = await supabase.from('oc_service_catalog').select('id,base_price,pricing_unit,duration_minutes,on_demand_available,scheduled_available,recurring_available').eq('is_active', true)
  if (error) throw error
  return startingCatalog(data || [])
}
export const inGroup = (group: string) => (category: { id: string }) => list.find(type => type.id === category.id)?.group === group
