<script setup lang="ts">
import { RouterLink } from 'vue-router'
import type { Resource } from '../types'
import { billingClass, billingLabels, kindLabels, statusClass } from '../lib/labels'

withDefaults(
  defineProps<{
    resource: Resource
    selectable?: boolean
    selected?: boolean
  }>(),
  { selectable: false, selected: false },
)

const emit = defineEmits<{
  (e: 'toggle-compare', id: string): void
}>()
</script>

<template>
  <article class="card resource-card resource-card-clickable">
    <RouterLink
      class="resource-card-hit"
      :to="`/models/${resource.id}`"
      tabindex="-1"
      aria-hidden="true"
    />
    <div class="resource-card-head">
      <div class="resource-avatar">{{ resource.name.slice(0, 1) }}</div>
      <div>
        <h3>
          <RouterLink :to="`/models/${resource.id}`">{{ resource.name }}</RouterLink>
        </h3>
        <div class="resource-provider">{{ resource.provider }} · {{ resource.category }}</div>
      </div>
    </div>

    <p class="resource-card-summary">{{ resource.summary }}</p>

    <div class="meta-row">
      <span class="badge badge-blue">{{ kindLabels[resource.kind] }}</span>
      <span class="badge" :class="statusClass(resource.status)">{{ resource.status }}</span>
      <span
        v-for="scenario in resource.scenarios.slice(0, 2)"
        :key="scenario"
        class="badge badge-gray"
      >
        {{ scenario }}
      </span>
    </div>

    <div class="tag-list">
      <RouterLink
        v-for="tag in resource.tags.slice(0, 3)"
        :key="tag"
        class="tag tag-link"
        :to="{ path: '/models', query: { q: tag } }"
        :title="`查看标签「${tag}」的资源`"
      >
        {{ tag }}
      </RouterLink>
    </div>

    <div v-if="resource.versions.length" class="version-price-list">
      <div v-for="version in resource.versions" :key="version.name" class="version-price-item">
        <div class="version-price-head">
          <strong>{{ version.name }}</strong>
          <span class="billing-pill" :class="billingClass(version.billing)">
            {{ billingLabels[version.billing] }}
          </span>
        </div>
        <p>{{ version.price }}</p>
      </div>
    </div>

    <div v-if="selectable" class="compare-row">
      <button
        class="btn btn-sm"
        :class="{ 'btn-primary': selected }"
        type="button"
        :aria-pressed="selected"
        :aria-label="selected ? `将 ${resource.name} 移出对比` : `将 ${resource.name} 加入对比`"
        @click="emit('toggle-compare', resource.id)"
      >
        {{ selected ? '✓ 已加入对比' : '+ 加入对比' }}
      </button>
    </div>

    <div class="resource-card-foot">
      <span>{{ resource.pricing }}</span>
      <span>核验 {{ resource.lastChecked }}</span>
    </div>
  </article>
</template>
