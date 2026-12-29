<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { accessRoutes } from '../data/accessRoutes'
import { useAppStore } from '../stores/useAppStore'
import {
  accessTypeLabels,
  availabilityClass,
  availabilityLabels,
  riskClass,
  riskLabel,
} from '../lib/labels'

const store = useAppStore()
const route = useRoute()

const accessRoute = computed(() => accessRoutes.find((item) => item.id === route.params.id))

function modelById(id: string) {
  return store.state.resources.find((resource) => resource.id === id)
}

const models = computed(() =>
  accessRoute.value
    ? accessRoute.value.modelIds
        .map((id) => modelById(id))
        .filter((model): model is NonNullable<typeof model> => !!model)
    : [],
)

const otherRoutes = computed(() => {
  const current = accessRoute.value
  if (!current) return []
  const ids = new Set(current.modelIds)
  return accessRoutes.filter(
    (item) => item.id !== current.id && item.modelIds.some((id) => ids.has(id)),
  )
})
</script>

<template>
  <section v-if="accessRoute" class="detail-top">
    <div class="breadcrumb">
      <RouterLink to="/">首页</RouterLink>
      <span>/</span>
      <RouterLink to="/access">国内中转</RouterLink>
      <span>/</span>
      <span>{{ accessRoute.name }}</span>
    </div>

    <div class="detail-head">
      <div>
        <div class="detail-title">
          <div class="resource-avatar">{{ accessRoute.name.slice(0, 1) }}</div>
          <h1>{{ accessRoute.name }}</h1>
        </div>
        <div class="detail-meta">
          <span class="badge badge-blue">{{ accessTypeLabels[accessRoute.type] }}</span>
          <span class="badge" :class="availabilityClass(accessRoute.availability)">
            {{ availabilityLabels[accessRoute.availability] }}
          </span>
          <span class="badge" :class="riskClass(accessRoute.risk)">
            {{ riskLabel(accessRoute.risk) }}
          </span>
          <span class="badge badge-gray">{{ accessRoute.provider }}</span>
        </div>
      </div>
      <div class="detail-actions">
        <RouterLink class="btn" to="/access">← 返回国内中转</RouterLink>
        <a
          v-if="accessRoute.url"
          class="btn btn-primary"
          :href="accessRoute.url"
          target="_blank"
          rel="noopener noreferrer"
        >
          前往入口 ↗
        </a>
      </div>
    </div>

    <div class="detail-grid">
      <div class="grid">
        <div class="card panel">
          <h2>这条途径是什么</h2>
          <p class="prose">{{ accessRoute.summary }}</p>
          <p class="prose">{{ accessRoute.notes }}</p>
        </div>

        <div class="card panel">
          <h2>可用模型</h2>
          <p class="quick-note" style="margin: 0 0 12px">点击模型可查看版本、价格与能力。</p>
          <div v-if="models.length" class="access-route-models" style="margin-top: 0">
            <RouterLink
              v-for="model in models"
              :key="model.id"
              class="access-model-tag"
              :to="`/models/${model.id}`"
              :title="`查看 ${model.name} 详情`"
            >
              {{ model.name }}
            </RouterLink>
          </div>
          <p v-else class="quick-note" style="margin: 0">暂未标注具体模型。</p>
        </div>

        <div class="card panel">
          <h2>使用与费用</h2>
          <dl class="access-route-facts" style="margin: 0; border-bottom: 0">
            <div>
              <dt>可用方式</dt>
              <dd>{{ availabilityLabels[accessRoute.availability] }}</dd>
            </div>
            <div>
              <dt>计费</dt>
              <dd>{{ accessRoute.payment }}</dd>
            </div>
            <div>
              <dt>最近核验</dt>
              <dd>{{ accessRoute.lastChecked }}</dd>
            </div>
          </dl>
        </div>
      </div>

      <div class="grid">
        <div class="card panel">
          <h2>同模型的其他途径</h2>
          <div v-if="otherRoutes.length" class="access-related-list">
            <RouterLink
              v-for="item in otherRoutes"
              :key="item.id"
              class="access-related-item"
              :to="`/access/${item.id}`"
            >
              <strong>{{ item.name }}</strong>
              <span>
                {{ accessTypeLabels[item.type] }} · {{ availabilityLabels[item.availability] }} ·
                {{ item.payment }}
              </span>
            </RouterLink>
          </div>
          <p v-else class="quick-note" style="margin: 0">暂时没有其他同模型途径。</p>
        </div>

        <div class="card panel">
          <h2>来源与核验</h2>
          <p class="prose">
            来源：
            <a
              v-if="accessRoute.sourceUrl"
              :href="accessRoute.sourceUrl"
              target="_blank"
              rel="noopener noreferrer"
            >
              {{ accessRoute.sourceName }} ↗
            </a>
            <span v-else>{{ accessRoute.sourceName }}</span>
          </p>
          <p class="prose">最近核验：{{ accessRoute.lastChecked }}</p>
          <p class="quick-note">
            本页只是途径索引，不运营、不担保第三方服务；上线前请以官网条款、价格与可用范围为准。
          </p>
          <div class="form-actions" style="margin-top: 12px">
            <a
              v-if="accessRoute.docsUrl"
              class="btn btn-sm"
              :href="accessRoute.docsUrl"
              target="_blank"
              rel="noopener noreferrer"
            >
              查看文档 ↗
            </a>
            <RouterLink
              class="btn btn-sm"
              :to="{ path: '/community', query: { tab: 'discussion' } }"
            >
              去社区反馈 →
            </RouterLink>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section v-else class="empty" style="margin-top: 26px">
    <strong>没有找到这条国内中转途径</strong>
    链接可能已失效，或者这条途径已下线。
    <div style="margin-top: 12px">
      <RouterLink class="btn" to="/access">返回国内中转</RouterLink>
    </div>
  </section>
</template>
