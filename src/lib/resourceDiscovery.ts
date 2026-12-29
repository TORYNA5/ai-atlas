import type { Resource, ResourceKind, ResourceSort } from '../types'

export const MAX_COMPARE_RESOURCES = 3
export const COMPARE_LIMIT_MESSAGE = '最多同时对比 3 个资源，请先移除一个。'
export const COMPARE_MIN_MESSAGE = '至少选择 2 个资源才能开始对比。'

export interface ResourceFilters {
  keyword?: string
  kind?: 'all' | ResourceKind
  category?: string
  scenario?: string
}

export interface CompareSelection {
  ids: string[]
  message: string
}

export function getResourceCategories(resources: readonly Resource[]): string[] {
  return Array.from(new Set(resources.map((resource) => resource.category))).sort((a, b) =>
    a.localeCompare(b, 'zh-CN'),
  )
}

export function getResourceScenarios(resources: readonly Resource[]): string[] {
  return Array.from(new Set(resources.flatMap((resource) => resource.scenarios))).sort((a, b) =>
    a.localeCompare(b, 'zh-CN'),
  )
}

export function filterResources(
  resources: readonly Resource[],
  filters: ResourceFilters = {},
): Resource[] {
  const keyword = (filters.keyword ?? '').trim().toLowerCase()
  const kind = filters.kind ?? 'all'
  const category = filters.category ?? 'all'
  const scenario = filters.scenario ?? ''

  return resources.filter((resource) => {
    if (resource.status === '已下线') return false
    if (kind !== 'all' && resource.kind !== kind) return false
    if (category !== 'all' && resource.category !== category) return false
    if (scenario && !resource.scenarios.includes(scenario)) return false
    if (!keyword) return true
    const haystack = [
      resource.name,
      resource.provider,
      resource.category,
      resource.summary,
      resource.description,
      ...resource.tags,
      ...resource.scenarios,
    ]
      .join(' ')
      .toLowerCase()
    return haystack.includes(keyword)
  })
}

export function sortResources(resources: readonly Resource[], sort: ResourceSort): Resource[] {
  const list = resources.slice()
  if (sort === 'checked') {
    return list.sort(
      (a, b) => b.lastChecked.localeCompare(a.lastChecked) || a.name.localeCompare(b.name, 'zh-CN'),
    )
  }
  if (sort === 'name') {
    return list.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'))
  }
  return list.sort(
    (a, b) =>
      Number(!!b.featured) - Number(!!a.featured) ||
      Number(a.status !== '正常') - Number(b.status !== '正常') ||
      a.name.localeCompare(b.name, 'zh-CN'),
  )
}

export function sanitizeCompareIds(ids: readonly string[] | undefined): string[] {
  if (!ids) return []
  return Array.from(new Set(ids.filter(Boolean))).slice(0, MAX_COMPARE_RESOURCES)
}

export function toggleCompareId(current: readonly string[], id: string): CompareSelection {
  if (current.includes(id)) {
    return { ids: current.filter((item) => item !== id), message: '' }
  }
  if (current.length >= MAX_COMPARE_RESOURCES) {
    return { ids: [...current], message: COMPARE_LIMIT_MESSAGE }
  }
  return { ids: [...current, id], message: '' }
}
