export type BrandGroup<T> = { brand: string; items: T[] }

const NO_BRAND = 'Other'

// Brand is typed by hand, so capitals and spaces don't make a new brand.
export function groupByBrand<T extends { spec?: { brand: string } }>(items: T[]): BrandGroup<T>[] {
  const groups = new Map<string, BrandGroup<T>>()
  for (const item of items) {
    const brand = item.spec?.brand.trim() || NO_BRAND
    const key = brand.toLowerCase()
    const group = groups.get(key) ?? { brand, items: [] }
    group.items.push(item)
    groups.set(key, group)
  }
  const last = (g: BrandGroup<T>) => Number(g.brand === NO_BRAND)
  return [...groups.values()].sort((a, b) => last(a) - last(b) || b.items.length - a.items.length || a.brand.localeCompare(b.brand))
}
