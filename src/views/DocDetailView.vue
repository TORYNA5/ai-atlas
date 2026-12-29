<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { useAppStore } from '../stores/useAppStore'

const store = useAppStore()
const route = useRoute()

const doc = computed(() => store.state.docs.find((item) => item.id === route.params.id))
const related = computed(() =>
  doc.value
    ? store.state.docs
        .filter((item) => item.category === doc.value?.category && item.id !== doc.value.id)
        .slice(0, 3)
    : [],
)
</script>

<template>
  <section v-if="doc" class="detail-top">
    <div class="breadcrumb">
      <RouterLink to="/">首页</RouterLink>
      <span>/</span>
      <RouterLink :to="{ path: '/community', query: { tab: 'docs' } }">帮助文档</RouterLink>
      <span>/</span>
      <span>{{ doc.title }}</span>
    </div>

    <article class="card doc-article">
      <span class="badge badge-gray">{{ doc.category }}</span>
      <h1 style="margin-top: 12px">{{ doc.title }}</h1>
      <div class="doc-meta">更新于 {{ doc.updatedAt }} · 内置说明</div>
      <p class="prose" style="font-size: 15.5px; color: #475467">{{ doc.summary }}</p>
      <div class="thread-body" style="border-top: 0; padding-top: 4px">
        {{ doc.content }}
      </div>
      <div class="tag-list">
        <span v-for="tag in doc.tags" :key="tag" class="tag">{{ tag }}</span>
      </div>
    </article>

    <div v-if="related.length" class="section" style="max-width: 860px; margin: 0 auto">
      <div class="section-head">
        <div>
          <h2 class="section-title">同一分类下的文章</h2>
        </div>
        <RouterLink class="btn btn-sm" :to="{ path: '/community', query: { tab: 'docs' } }"
          >全部文档 →</RouterLink
        >
      </div>
      <div class="grid grid-3">
        <RouterLink
          v-for="item in related"
          :key="item.id"
          class="card doc-card"
          :to="`/docs/${item.id}`"
        >
          <h3>{{ item.title }}</h3>
          <p>{{ item.summary }}</p>
        </RouterLink>
      </div>
    </div>
  </section>

  <section v-else class="not-found">
    <strong>404</strong>
    <h1>没有找到这篇文档</h1>
    <p>链接可能已变化。</p>
    <RouterLink class="btn btn-primary" :to="{ path: '/community', query: { tab: 'docs' } }"
      >回到帮助文档</RouterLink
    >
  </section>
</template>
