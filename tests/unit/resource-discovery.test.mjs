import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  COMPARE_LIMIT_MESSAGE,
  filterResources,
  getResourceCategories,
  getResourceScenarios,
  sanitizeCompareIds,
  sortResources,
  toggleCompareId,
} from '../../src/lib/resourceDiscovery.ts'

function resource(overrides = {}) {
  return {
    id: 'r_test',
    kind: 'model',
    name: '测试模型',
    provider: '测试厂商',
    category: '文本对话',
    summary: '用于单元测试的资源摘要',
    description: '用于单元测试的资源描述',
    tags: ['测试', '国产'],
    scenarios: ['编程'],
    officialUrl: 'https://example.com',
    pricing: '免费',
    priceNote: '以官网为准',
    platforms: ['Web'],
    versions: [],
    status: '正常',
    lastChecked: '2026-12-28',
    sourceName: '官网',
    sourceUrl: 'https://example.com',
    sourceDate: '2026-12-28',
    ...overrides,
  }
}

const sample = [
  resource({ id: 'r_b', name: 'Beta', kind: 'tool', category: '编程工具', featured: true }),
  resource({
    id: 'r_a',
    name: 'Alpha',
    provider: 'Alpha Labs',
    tags: ['长文本'],
    scenarios: ['写作', '学习'],
  }),
  resource({ id: 'r_offline', name: 'Offline', status: '已下线' }),
  resource({ id: 'r_risky', name: 'Risky', status: '疑似失效', category: '多模态' }),
]

test('filterResources hides offline resources and applies combined filters', () => {
  assert.deepEqual(
    filterResources(sample).map((item) => item.id),
    ['r_b', 'r_a', 'r_risky'],
  )
  assert.deepEqual(
    filterResources(sample, { kind: 'tool' }).map((item) => item.id),
    ['r_b'],
  )
  assert.deepEqual(
    filterResources(sample, { category: '文本对话', scenario: '写作' }).map((item) => item.id),
    ['r_a'],
  )
  assert.deepEqual(
    filterResources(sample, { keyword: '  ALPHA LABS ' }).map((item) => item.id),
    ['r_a'],
  )
  assert.deepEqual(
    filterResources(sample, { keyword: '写作' }).map((item) => item.id),
    ['r_a'],
  )
  const offlineMatch = filterResources(sample, { keyword: 'offline' })
  assert.equal(offlineMatch.length, 0)
})

test('sortResources returns a sorted copy without mutating the input', () => {
  const original = sample.slice()
  const recommended = sortResources(sample, 'recommended')
  assert.deepEqual(
    recommended.map((item) => item.id),
    ['r_b', 'r_a', 'r_offline', 'r_risky'],
  )
  const byName = sortResources(sample, 'name')
  assert.deepEqual(
    byName.map((item) => item.id),
    ['r_a', 'r_b', 'r_offline', 'r_risky'],
  )
  const byChecked = sortResources(
    [
      resource({ id: 'old', lastChecked: '2026-12-20' }),
      resource({ id: 'new', lastChecked: '2026-12-28' }),
      resource({ id: 'mid', lastChecked: '2026-12-24' }),
    ],
    'checked',
  )
  assert.deepEqual(
    byChecked.map((item) => item.id),
    ['new', 'mid', 'old'],
  )
  assert.deepEqual(
    sample.map((item) => item.id),
    original.map((item) => item.id),
  )
})

test('category and scenario options are unique and sorted', () => {
  const resources = [...sample, resource({ id: 'r_c', category: '文本对话', scenarios: ['编程'] })]
  assert.deepEqual(getResourceCategories(resources), ['编程工具', '多模态', '文本对话'])
  assert.deepEqual(getResourceScenarios(resources), ['编程', '写作', '学习'])
})

test('compare selection adds, removes and enforces the three-resource limit', () => {
  let selection = toggleCompareId([], 'r_1')
  assert.deepEqual(selection, { ids: ['r_1'], message: '' })
  selection = toggleCompareId(selection.ids, 'r_2')
  selection = toggleCompareId(selection.ids, 'r_3')
  assert.deepEqual(selection.ids, ['r_1', 'r_2', 'r_3'])
  const rejected = toggleCompareId(selection.ids, 'r_4')
  assert.deepEqual(rejected.ids, ['r_1', 'r_2', 'r_3'])
  assert.equal(rejected.message, COMPARE_LIMIT_MESSAGE)
  const removed = toggleCompareId(rejected.ids, 'r_2')
  assert.deepEqual(removed, { ids: ['r_1', 'r_3'], message: '' })
  assert.deepEqual(sanitizeCompareIds(['r_1', 'r_1', '', 'r_2', 'r_3', 'r_4']), [
    'r_1',
    'r_2',
    'r_3',
  ])
  assert.deepEqual(sanitizeCompareIds(undefined), [])
})

test('seed data keeps the documented resource and version counts', () => {
  const seed = JSON.parse(readFileSync(new URL('../../server/seed.json', import.meta.url), 'utf8'))
  assert.equal(seed.resources.length, 32)
  assert.equal(
    seed.resources.reduce((total, item) => total + item.versions.length, 0),
    60,
  )
  assert.equal(seed.leaderboards.length, 8)
  assert.equal(new Set(seed.resources.map((item) => item.id)).size, seed.resources.length)

  for (const item of seed.resources) {
    assert.ok(item.id && item.name && item.provider && item.category)
    assert.ok(item.summary && item.description)
    assert.match(item.officialUrl, /^https?:\/\//)
    assert.ok(item.versions.length > 0, `${item.name} should have at least one version`)
    assert.ok(['model', 'tool', 'agent'].includes(item.kind))
    assert.ok(['正常', '疑似失效', '已下线'].includes(item.status))
  }
})
