<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ModelCard from '../components/ModelCard.vue'
import { useAppStore } from '../stores/useAppStore'
import { kindLabels } from '../lib/labels'
import {
  COMPARE_MIN_MESSAGE,
  filterResources,
  getResourceCategories,
  getResourceScenarios,
  sortResources,
  toggleCompareId,
} from '../lib/resourceDiscovery'
import type { Resource, ResourceKind, ResourceSort } from '../types'

const store = useAppStore()
const route = useRoute()
const router = useRouter()

const keyword = ref(String(route.query.q ?? ''))
const scenario = ref(String(route.query.scenario ?? ''))
const kind = ref<'all' | ResourceKind>('all')
const category = ref('all')
const defaultSort = computed(() => store.currentProfile.value.settings.defaultSort)
const sort = ref<ResourceSort>(defaultSort.value)
const sortApplied = ref(false)

watch(
  [() => store.ready.value, defaultSort],
  ([ready, value]) => {
    if (ready && !sortApplied.value) {
      sort.value = value
      sortApplied.value = true
    }
  },
  { immediate: true },
)
const compareIds = computed(() => store.state.compareIds)
const compareMessage = ref('')
const hasActiveFilters = computed(
  () =>
    !!keyword.value ||
    !!scenario.value ||
    kind.value !== 'all' ||
    category.value !== 'all' ||
    sort.value !== defaultSort.value,
)

watch(
  () => route.query,
  (query) => {
    keyword.value = String(query.q ?? '')
    scenario.value = String(query.scenario ?? '')
  },
)

const categories = computed(() => getResourceCategories(store.state.resources))

const scenarioOptions = computed(() => getResourceScenarios(store.state.resources))

const matched = computed(() =>
  filterResources(store.state.resources, {
    keyword: keyword.value,
    kind: kind.value,
    category: category.value,
    scenario: scenario.value,
  }),
)

const filtered = computed(() => sortResources(matched.value, sort.value))

const compareResources = computed(() =>
  compareIds.value
    .map((id) => store.state.resources.find((resource) => resource.id === id))
    .filter((resource): resource is Resource => !!resource),
)

function toggleCompare(id: string) {
  const selection = toggleCompareId(compareIds.value, id)
  if (selection.message) {
    compareMessage.value = selection.message
    return
  }
  store.setCompareIds(selection.ids)
  compareMessage.value = ''
}

function clearCompare() {
  store.setCompareIds([])
  compareMessage.value = ''
}

function goCompare() {
  if (compareIds.value.length < 2) {
    compareMessage.value = COMPARE_MIN_MESSAGE
    return
  }
  router.push({ path: '/compare', query: { ids: compareIds.value.join(',') } })
}

function clearFilters() {
  keyword.value = ''
  scenario.value = ''
  kind.value = 'all'
  category.value = 'all'
  sort.value = defaultSort.value
}
</script>

<template>
  <section>
    <div class="page-head">
      <div class="eyebrow">模型与工具</div>
      <h1>资源库</h1>
      <p>按类型、场景或关键词筛选，版本价格以官网为准。</p>
      <p class="page-guide">
        第一次用？<RouterLink to="/docs/d_choose">读 3 分钟新手指南</RouterLink>。
      </p>
    </div>

    <div class="filter-bar">
      <input
        v-model="keyword"
        class="input"
        type="search"
        placeholder="搜索名称、厂商、标签或场景"
        aria-label="搜索资源"
      />
      <select v-model="kind" class="select" aria-label="按类型筛选">
        <option value="all">全部类型</option>
        <option v-for="(label, key) in kindLabels" :key="key" :value="key">{{ label }}</option>
      </select>
      <select v-model="category" class="select" aria-label="按分类筛选">
        <option value="all">全部分类</option>
        <option v-for="item in categories" :key="item" :value="item">{{ item }}</option>
      </select>
      <select v-model="scenario" class="select" aria-label="按场景筛选">
        <option value="">全部场景</option>
        <option v-for="item in scenarioOptions" :key="item" :value="item">{{ item }}</option>
      </select>
      <select v-model="sort" class="select" aria-label="排序方式">
        <option value="recommended">综合排序</option>
        <option value="checked">最近核验</option>
        <option value="name">按名称 A-Z</option>
      </select>
      <button v-if="hasActiveFilters" class="btn btn-sm" type="button" @click="clearFilters">
        清空筛选
      </button>
      <span class="result-count" role="status" aria-live="polite">共 {{ matched.length }} 条</span>
    </div>

    <div v-if="compareIds.length" class="compare-bar">
      <div class="compare-bar-info">
        <strong>已选 {{ compareIds.length }} / 3</strong>
        <div class="meta-row">
          <button
            v-for="resource in compareResources"
            :key="resource.id"
            class="compare-chip"
            type="button"
            :title="`移除 ${resource.name}`"
            @click="toggleCompare(resource.id)"
          >
            {{ resource.name }} <span aria-hidden="true">×</span>
          </button>
        </div>
      </div>
      <div class="form-actions" style="margin-top: 0">
        <button class="btn btn-sm" type="button" @click="clearCompare">清空对比</button>
        <button
          class="btn btn-primary btn-sm"
          type="button"
          :disabled="compareIds.length < 2"
          @click="goCompare"
        >
          开始对比
        </button>
      </div>
    </div>
    <div v-if="compareMessage" class="form-message error" role="alert" style="margin-bottom: 16px">
      {{ compareMessage }}
    </div>

    <div v-if="filtered.length" class="grid grid-3">
      <ModelCard
        v-for="resource in filtered"
        :key="resource.id"
        :resource="resource"
        selectable
        :selected="compareIds.includes(resource.id)"
        @toggle-compare="toggleCompare"
      />
    </div>
    <div v-else class="empty">
      <strong>没有找到匹配的资源</strong>
      换个关键词，或清空筛选。
      <div style="margin-top: 12px">
        <button class="btn btn-sm" type="button" @click="clearFilters">清空筛选</button>
      </div>
      <p class="quick-note" style="margin: 10px 0 0">
        不熟悉 API、Token？可以看
        <RouterLink :to="{ path: '/community', query: { tab: 'docs' } }">帮助文档</RouterLink>
        。
      </p>
    </div>

    <p class="quick-note" style="margin-top: 18px">
      没有找到？可以
      <RouterLink to="/submit">提交新资源</RouterLink>
      ，管理员审核后进入目录。
    </p>
  </section>
</template>
