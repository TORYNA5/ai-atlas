<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { useAppStore } from '../stores/useAppStore'
import { billingClass, billingLabels, kindLabels, statusClass } from '../lib/labels'
import { sanitizeCompareIds } from '../lib/resourceDiscovery'
import type { Resource } from '../types'

const store = useAppStore()
const route = useRoute()

const ids = computed(() => {
  const raw = route.query.ids
  const source = typeof raw === 'string' ? raw.split(',') : store.state.compareIds
  return sanitizeCompareIds(source)
})

onMounted(() => {
  if (ids.value.length) store.setCompareIds(ids.value)
})

const resources = computed(() =>
  ids.value
    .map((id) => store.state.resources.find((resource) => resource.id === id))
    .filter((resource): resource is Resource => !!resource),
)

const backQuery = computed(() =>
  resources.value.length ? resources.value.map((r) => r.id).join(',') : '',
)
</script>

<template>
  <section>
    <div class="page-head">
      <div class="eyebrow">资源对比</div>
      <h1>资源对比</h1>
      <p>最多比较 3 个资源，价格与可用性以官网为准。</p>
    </div>

    <div v-if="resources.length >= 2" class="card card-pad">
      <div class="table-wrap">
        <table class="table compare-table">
          <thead>
            <tr>
              <th>维度</th>
              <th v-for="resource in resources" :key="resource.id">
                <div class="resource-card-head" style="margin-bottom: 0">
                  <div class="resource-avatar">{{ resource.name.slice(0, 1) }}</div>
                  <div>
                    <h3>
                      <RouterLink :to="`/models/${resource.id}`">{{ resource.name }}</RouterLink>
                    </h3>
                    <div class="resource-provider">{{ resource.provider }}</div>
                  </div>
                </div>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th>类型</th>
              <td v-for="resource in resources" :key="resource.id">
                <span class="badge badge-blue">{{ kindLabels[resource.kind] }}</span>
              </td>
            </tr>
            <tr>
              <th>分类</th>
              <td v-for="resource in resources" :key="resource.id">{{ resource.category }}</td>
            </tr>
            <tr>
              <th>适合场景</th>
              <td v-for="resource in resources" :key="resource.id">
                <div class="meta-row">
                  <span
                    v-for="scenario in resource.scenarios"
                    :key="scenario"
                    class="badge badge-gray"
                  >
                    {{ scenario }}
                  </span>
                </div>
              </td>
            </tr>
            <tr>
              <th>简介</th>
              <td v-for="resource in resources" :key="resource.id" class="prose">
                {{ resource.summary }}
              </td>
            </tr>
            <tr>
              <th>价格</th>
              <td v-for="resource in resources" :key="resource.id">{{ resource.pricing }}</td>
            </tr>
            <tr>
              <th>版本费用</th>
              <td v-for="resource in resources" :key="resource.id">
                <div v-if="resource.versions.length" class="version-price-list">
                  <div
                    v-for="version in resource.versions"
                    :key="version.name"
                    class="version-price-item"
                  >
                    <div class="version-price-head">
                      <strong>{{ version.name }}</strong>
                      <span class="billing-pill" :class="billingClass(version.billing)">
                        {{ billingLabels[version.billing] }}
                      </span>
                    </div>
                    <p>{{ version.price }}</p>
                  </div>
                </div>
                <span v-else>以官网为准</span>
              </td>
            </tr>
            <tr>
              <th>价格说明</th>
              <td v-for="resource in resources" :key="resource.id">{{ resource.priceNote }}</td>
            </tr>
            <tr>
              <th>平台</th>
              <td v-for="resource in resources" :key="resource.id">
                {{ resource.platforms.length ? resource.platforms.join('、') : '以官网为准' }}
              </td>
            </tr>
            <tr>
              <th>状态</th>
              <td v-for="resource in resources" :key="resource.id">
                <span class="badge" :class="statusClass(resource.status)">{{
                  resource.status
                }}</span>
              </td>
            </tr>
            <tr>
              <th>最近核验</th>
              <td v-for="resource in resources" :key="resource.id">{{ resource.lastChecked }}</td>
            </tr>
            <tr>
              <th>入口</th>
              <td v-for="resource in resources" :key="resource.id">
                <a :href="resource.officialUrl" target="_blank" rel="noopener noreferrer">官网 ↗</a>
                <span v-if="resource.docsUrl">
                  · <a :href="resource.docsUrl" target="_blank" rel="noopener noreferrer">文档 ↗</a>
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="form-actions" style="margin-top: 16px">
        <RouterLink class="btn btn-primary" to="/models">回到资源库继续筛选</RouterLink>
        <RouterLink
          v-if="backQuery"
          class="btn"
          :to="{ path: '/models', query: { compare: backQuery } }"
        >
          带着这些资源返回
        </RouterLink>
      </div>
    </div>

    <div v-else class="empty">
      <strong>至少选择 2 个资源</strong>
      <p>在资源库点“加入对比”，最多 3 个。</p>
      <RouterLink class="btn btn-primary" to="/models">去资源库选择 →</RouterLink>
    </div>
  </section>
</template>
