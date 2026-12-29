<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useAppStore } from '../stores/useAppStore'
import { accessRoutes } from '../data/accessRoutes'
import {
  accessTypeLabels,
  availabilityClass,
  availabilityLabels,
  riskClass,
  riskLabel,
} from '../lib/labels'
import type { AccessAvailability, AccessRouteType } from '../types'

const store = useAppStore()
const route = useRoute()
const router = useRouter()

const typeKeys = Object.keys(accessTypeLabels) as AccessRouteType[]

function parseQueryString(value: unknown) {
  return typeof value === 'string' ? value : ''
}

const modelOptions = computed(() =>
  store.state.resources.filter((resource) => resource.kind === 'model'),
)

const selectedModelId = ref(
  modelOptions.value.some((model) => model.id === parseQueryString(route.query.model))
    ? parseQueryString(route.query.model)
    : '',
)
const selectedType = ref<'all' | AccessRouteType>(
  typeKeys.includes(parseQueryString(route.query.type) as AccessRouteType)
    ? (parseQueryString(route.query.type) as AccessRouteType)
    : 'all',
)
const availability = ref<'all' | AccessAvailability>(
  ['domestic-direct', 'needs-network', 'self-hosted'].includes(
    parseQueryString(route.query.availability),
  )
    ? (parseQueryString(route.query.availability) as AccessAvailability)
    : 'all',
)
const keyword = ref(parseQueryString(route.query.q))

const selectedModel = computed(() =>
  modelOptions.value.find((model) => model.id === selectedModelId.value),
)

const typeOrder: Record<AccessRouteType, number> = {
  official: 0,
  cloud: 1,
  aggregator: 2,
  relay: 3,
  selfhost: 4,
  network: 5,
}

const riskOrder = { 低: 0, 中: 1, 高: 2 }

function modelById(id: string) {
  return store.state.resources.find((resource) => resource.id === id)
}

function modelName(id: string) {
  return modelById(id)?.name ?? id
}

function supportedModels(routeModelIds: string[]) {
  return routeModelIds
    .map((id) => modelById(id))
    .filter((model): model is NonNullable<typeof model> => !!model)
}

const filteredRoutes = computed(() => {
  const q = keyword.value.trim().toLowerCase()
  return accessRoutes
    .filter((routeItem) => {
      if (selectedModelId.value && !routeItem.modelIds.includes(selectedModelId.value)) return false
      if (selectedType.value !== 'all' && routeItem.type !== selectedType.value) return false
      if (availability.value !== 'all' && routeItem.availability !== availability.value)
        return false
      if (!q) return true
      const haystack = [
        routeItem.name,
        routeItem.provider,
        routeItem.summary,
        routeItem.notes,
        routeItem.payment,
        ...routeItem.modelIds.map(modelName),
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(q)
    })
    .slice()
    .sort(
      (a, b) =>
        typeOrder[a.type] - typeOrder[b.type] ||
        riskOrder[a.risk] - riskOrder[b.risk] ||
        a.name.localeCompare(b.name, 'zh-CN'),
    )
})

function selectModel(id: string) {
  selectedModelId.value = id
  router.replace({ query: { ...route.query, model: id || undefined } })
}

function clearFilters() {
  selectedModelId.value = ''
  selectedType.value = 'all'
  availability.value = 'all'
  keyword.value = ''
  router.replace({ query: {} })
}

const hasFilters = computed(
  () =>
    !!selectedModelId.value ||
    selectedType.value !== 'all' ||
    availability.value !== 'all' ||
    !!keyword.value.trim(),
)
</script>

<template>
  <section>
    <div class="page-head">
      <div class="eyebrow">国内使用途径</div>
      <h1>想用的模型，国内从哪里用？</h1>
      <p>先选模型，再比较官方、云厂商、聚合与中转。</p>
    </div>

    <div class="form-message info access-disclaimer">
      本站只做入口索引，不运营、不担保第三方服务；不收录共享账号、来源不明 Key 或代充。
    </div>

    <div class="card access-filter">
      <div class="access-filter-head">
        <div>
          <h2>先选你想用的模型</h2>
        </div>
        <RouterLink class="btn btn-sm" to="/models">模型库 →</RouterLink>
      </div>
      <div class="access-model-list">
        <button
          class="access-model-chip"
          :class="{ active: selectedModelId === '' }"
          type="button"
          @click="selectModel('')"
        >
          全部模型
        </button>
        <button
          v-for="model in modelOptions"
          :key="model.id"
          class="access-model-chip"
          :class="{ active: selectedModelId === model.id }"
          type="button"
          @click="selectModel(model.id)"
        >
          {{ model.name }}
        </button>
      </div>

      <div class="access-type-row">
        <span class="access-filter-label">途径类型</span>
        <div class="tabs" role="tablist" aria-label="按途径类型筛选" style="margin-bottom: 0">
          <button
            class="tab"
            :class="{ active: selectedType === 'all' }"
            type="button"
            role="tab"
            :aria-selected="selectedType === 'all'"
            @click="selectedType = 'all'"
          >
            全部途径
          </button>
          <button
            v-for="typeKey in typeKeys"
            :key="typeKey"
            class="tab"
            :class="{ active: selectedType === typeKey }"
            type="button"
            role="tab"
            :aria-selected="selectedType === typeKey"
            @click="selectedType = typeKey"
          >
            {{ accessTypeLabels[typeKey] }}
          </button>
        </div>
      </div>

      <div class="filter-bar" style="margin-bottom: 0">
        <input
          v-model="keyword"
          class="input"
          type="search"
          placeholder="搜索平台、模型或说明"
          aria-label="搜索使用途径"
        />
        <select v-model="availability" class="select" aria-label="按可用方式筛选">
          <option value="all">全部可用方式</option>
          <option value="domestic-direct">国内直连</option>
          <option value="needs-network">需海外网络</option>
          <option value="self-hosted">自行部署</option>
        </select>
        <button v-if="hasFilters" class="btn btn-sm" type="button" @click="clearFilters">
          清空筛选
        </button>
        <span class="result-count">共 {{ filteredRoutes.length }} 条途径</span>
      </div>
    </div>

    <div v-if="selectedModel" class="access-target card card-pad">
      <div>
        <span class="quick-note" style="margin: 0">当前目标模型</span>
        <h2>{{ selectedModel.name }}</h2>
        <p class="quick-note" style="margin: 0">
          {{ selectedModel.provider }} · {{ selectedModel.summary }}
        </p>
      </div>
      <div class="form-actions" style="margin-top: 0">
        <RouterLink class="btn btn-sm" :to="`/models/${selectedModel.id}`">看模型详情 →</RouterLink>
      </div>
    </div>

    <div v-if="filteredRoutes.length" class="grid grid-2 access-grid">
      <article
        v-for="routeItem in filteredRoutes"
        :key="routeItem.id"
        class="card card-pad access-route"
      >
        <div class="access-route-head">
          <div>
            <div class="meta-row">
              <RouterLink
                class="badge badge-blue badge-link"
                :to="`/access/${routeItem.id}`"
                :title="`查看 ${routeItem.name} 的中转详情`"
              >
                {{ accessTypeLabels[routeItem.type] }}
              </RouterLink>
              <RouterLink
                class="badge badge-link"
                :class="availabilityClass(routeItem.availability)"
                :to="`/access/${routeItem.id}`"
                :title="`查看 ${routeItem.name} 的中转详情`"
              >
                {{ availabilityLabels[routeItem.availability] }}
              </RouterLink>
            </div>
            <h3>
              <RouterLink
                class="access-route-title"
                :to="`/access/${routeItem.id}`"
                :title="`查看 ${routeItem.name} 的中转详情`"
              >
                {{ routeItem.name }}
              </RouterLink>
            </h3>
            <div class="resource-provider">{{ routeItem.provider }}</div>
          </div>
          <RouterLink
            class="badge badge-link"
            :class="riskClass(routeItem.risk)"
            :to="`/access/${routeItem.id}`"
            :title="`查看 ${routeItem.name} 的中转详情`"
          >
            {{ riskLabel(routeItem.risk) }}
          </RouterLink>
        </div>

        <p class="access-route-summary">{{ routeItem.summary }}</p>

        <div class="access-route-models">
          <span class="access-filter-label">可用模型</span>
          <RouterLink
            v-for="model in supportedModels(routeItem.modelIds)"
            :key="model.id"
            class="access-model-tag"
            :to="`/models/${model.id}`"
            :title="`查看 ${model.name} 详情`"
          >
            {{ model.name }}
          </RouterLink>
        </div>

        <dl class="access-route-facts">
          <div>
            <dt>计费</dt>
            <dd>{{ routeItem.payment }}</dd>
          </div>
          <div>
            <dt>最近核验</dt>
            <dd>{{ routeItem.lastChecked }}</dd>
          </div>
        </dl>

        <div class="access-route-foot">
          <span class="quick-note" style="margin: 0">来源：{{ routeItem.sourceName }}</span>
          <div class="form-actions" style="margin-top: 0">
            <a
              v-if="routeItem.url"
              class="btn btn-sm btn-primary"
              :href="routeItem.url"
              target="_blank"
              rel="noopener noreferrer"
            >
              前往入口 ↗
            </a>
            <a
              v-if="routeItem.docsUrl"
              class="btn btn-sm"
              :href="routeItem.docsUrl"
              target="_blank"
              rel="noopener noreferrer"
            >
              文档 ↗
            </a>
            <span v-if="!routeItem.url" class="badge badge-gray">不提供具体商家</span>
          </div>
        </div>
      </article>
    </div>
    <div v-else class="empty">
      <strong>没有符合条件的途径</strong>
      换个模型，或放宽筛选。
      <div style="margin-top: 12px">
        <button class="btn btn-sm" type="button" @click="clearFilters">清空筛选</button>
        <RouterLink class="btn btn-sm" to="/community" style="margin-left: 8px"
          >去社区 →</RouterLink
        >
      </div>
    </div>

    <section class="section">
      <div class="card card-pad">
        <h2 class="section-title">选途径前</h2>
        <p class="quick-note" style="margin-bottom: 0">
          优先官方或正规云厂商。使用第三方平台前，核清模型、计费、退款、数据与密钥规则；不买共享账号，不把账号密码或验证码交给他人；自建网关需自负运维与安全。
        </p>
      </div>
    </section>
  </section>
</template>
