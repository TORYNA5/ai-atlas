<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useAppStore } from '../stores/useAppStore'
import { formatDateTime, postCategoryLabels } from '../lib/labels'
import type { PostSort } from '../types'

type TabKey = 'all' | 'following' | 'docs' | 'discussion' | 'review' | 'news'

const PAGE_SIZE = 6
const POST_SORTS: PostSort[] = ['latest', 'views', 'replies']

const store = useAppStore()
const route = useRoute()
const router = useRouter()

function queryText(value: unknown) {
  return typeof value === 'string' ? value : ''
}

function resolveSort(value: unknown): PostSort {
  return typeof value === 'string' && POST_SORTS.includes(value as PostSort)
    ? (value as PostSort)
    : 'latest'
}

function resolveTab(): TabKey {
  const category = route.query.category
  if (typeof category === 'string' && ['discussion', 'review', 'news'].includes(category)) {
    return category as TabKey
  }
  if (route.query.tab === 'following') return 'following'
  if (route.query.tab === 'docs') return 'docs'
  return 'all'
}

const activeTab = ref<TabKey>(resolveTab())
const keyword = ref(queryText(route.query.q))
const postSort = ref<PostSort>(resolveSort(route.query.sort))
const docCategory = ref(queryText(route.query.docCategory) || 'all')
const visibleCount = ref(PAGE_SIZE)

const tabs: { key: TabKey; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'following', label: '关注动态' },
  { key: 'news', label: '最新资讯' },
  { key: 'discussion', label: '讨论求助' },
  { key: 'review', label: '评测推荐' },
  { key: 'docs', label: '帮助文档' },
]

watch(
  () => [
    route.query.category,
    route.query.tab,
    route.query.q,
    route.query.sort,
    route.query.docCategory,
  ],
  () => {
    activeTab.value = resolveTab()
    keyword.value = queryText(route.query.q)
    postSort.value = resolveSort(route.query.sort)
    docCategory.value = queryText(route.query.docCategory) || 'all'
  },
)

const visiblePosts = computed(() =>
  store.state.posts.filter(
    (post) =>
      post.category !== 'alert' && (post.status === 'published' || store.state.role === 'admin'),
  ),
)

function postsForTab(key: TabKey) {
  if (key === 'all') return visiblePosts.value
  if (key === 'following') {
    const following = new Set(store.currentProfile.value.following)
    return visiblePosts.value.filter(
      (post) => post.status === 'published' && following.has(post.authorId),
    )
  }
  return visiblePosts.value.filter((post) => post.category === key)
}

const searchedPosts = computed(() => {
  const q = keyword.value.trim().toLowerCase()
  return postsForTab(activeTab.value).filter((post) => {
    if (!q) return true
    return [
      post.title,
      post.content,
      post.authorName,
      ...post.replies.map((reply) => reply.content),
    ]
      .join(' ')
      .toLowerCase()
      .includes(q)
  })
})

const filteredPosts = computed(() => {
  const list = searchedPosts.value.slice()
  if (postSort.value === 'views') {
    return list.sort((a, b) => b.views - a.views || b.createdAt.localeCompare(a.createdAt))
  }
  if (postSort.value === 'replies') {
    return list.sort(
      (a, b) => b.replies.length - a.replies.length || b.createdAt.localeCompare(a.createdAt),
    )
  }
  return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
})

const pagedPosts = computed(() => filteredPosts.value.slice(0, visibleCount.value))
const hasMorePosts = computed(() => pagedPosts.value.length < filteredPosts.value.length)

function loadMore() {
  visibleCount.value += PAGE_SIZE
}

function startPost() {
  if (!store.ensureLogin('登录后即可发帖。')) return
  router.push('/community/new')
}

function tabCount(key: TabKey) {
  if (key === 'docs') return store.state.docs.length
  return postsForTab(key).length
}

function buildQuery() {
  const query: Record<string, string> = {}
  if (activeTab.value === 'following') query.tab = 'following'
  else if (activeTab.value === 'docs') query.tab = 'docs'
  else if (activeTab.value !== 'all') query.category = activeTab.value
  if (keyword.value) query.q = keyword.value
  if (postSort.value !== 'latest') query.sort = postSort.value
  if (activeTab.value === 'docs' && docCategory.value !== 'all') {
    query.docCategory = docCategory.value
  }
  return query
}

function queryKey(query: Record<string, unknown>) {
  return JSON.stringify(
    Object.entries(query)
      .filter(([, value]) => typeof value === 'string')
      .map(([key, value]) => [key, String(value)])
      .sort(),
  )
}

function syncUrl() {
  if (router.currentRoute.value.path !== '/community') return
  const next = buildQuery()
  if (queryKey(route.query) === queryKey(next)) return
  router.replace({ path: '/community', query: next })
}

function selectTab(key: TabKey) {
  activeTab.value = key
  visibleCount.value = PAGE_SIZE
  syncUrl()
}

watch([keyword, postSort, docCategory], () => {
  visibleCount.value = PAGE_SIZE
  syncUrl()
})

const docCategories = computed(() =>
  Array.from(new Set(store.state.docs.map((doc) => doc.category))).sort((a, b) =>
    a.localeCompare(b, 'zh-CN'),
  ),
)
const filteredDocs = computed(() => {
  const q = keyword.value.trim().toLowerCase()
  return store.state.docs.filter((doc) => {
    if (docCategory.value !== 'all' && doc.category !== docCategory.value) return false
    if (!q) return true
    return [doc.title, doc.summary, doc.content, ...doc.tags].join(' ').toLowerCase().includes(q)
  })
})
</script>

<template>
  <section>
    <div class="page-head">
      <div class="eyebrow">社区</div>
      <h1>社区</h1>
      <p>问问题、写评测、分享资讯；新手可先看帮助文档。</p>
    </div>

    <div class="grid grid-3" style="align-items: start">
      <div class="card card-pad" :class="activeTab === 'docs' ? 'span-3' : 'span-2'">
        <div class="tabs" role="tablist" aria-label="社区板块">
          <button
            v-for="tab in tabs"
            :key="tab.key"
            class="tab"
            :class="{ active: activeTab === tab.key }"
            type="button"
            role="tab"
            :aria-selected="activeTab === tab.key"
            @click="selectTab(tab.key)"
          >
            {{ tab.label }}
            <span style="color: var(--muted)">({{ tabCount(tab.key) }})</span>
          </button>
        </div>

        <template v-if="activeTab === 'docs'">
          <div class="filter-bar">
            <input
              v-model="keyword"
              class="input"
              type="search"
              placeholder="搜索概念，例如：Token、上下文、Agent"
              aria-label="搜索帮助文档"
            />
            <select v-model="docCategory" class="select" aria-label="按文档分类筛选">
              <option value="all">全部分类</option>
              <option v-for="item in docCategories" :key="item" :value="item">{{ item }}</option>
            </select>
            <span class="result-count">共 {{ filteredDocs.length }} 篇</span>
          </div>

          <div v-if="filteredDocs.length" class="grid grid-3">
            <RouterLink
              v-for="doc in filteredDocs"
              :key="doc.id"
              class="card doc-card"
              :to="`/docs/${doc.id}`"
            >
              <div class="meta-row" style="margin-bottom: 9px">
                <span class="badge badge-gray">{{ doc.category }}</span>
              </div>
              <h3>{{ doc.title }}</h3>
              <p>{{ doc.summary }}</p>
              <div class="post-meta">
                <span>更新于 {{ doc.updatedAt }}</span>
                <span v-for="tag in doc.tags.slice(0, 2)" :key="tag">#{{ tag }}</span>
              </div>
            </RouterLink>
          </div>
          <div v-else class="empty">
            <strong>没有找到匹配的文档</strong>
            换一个关键词试试。
          </div>
        </template>

        <template v-else>
          <div class="filter-bar">
            <input
              v-model="keyword"
              class="input"
              type="search"
              placeholder="搜索帖子标题、正文、作者或回复"
              aria-label="搜索帖子"
            />
            <select v-model="postSort" class="select" aria-label="帖子排序">
              <option value="latest">最新发布</option>
              <option value="views">最热 · 阅读最多</option>
              <option value="replies">最热 · 回复最多</option>
            </select>
            <button v-if="keyword" class="btn btn-sm" type="button" @click="keyword = ''">
              清空搜索
            </button>
            <span class="result-count">共 {{ filteredPosts.length }} 条</span>
          </div>

          <div v-if="filteredPosts.length" class="post-list">
            <article v-for="post in pagedPosts" :key="post.id" class="post-card card">
              <div class="meta-row" style="margin-bottom: 7px">
                <span class="badge badge-blue">
                  {{ postCategoryLabels[post.category] }}
                </span>
                <span v-if="post.status === 'hidden'" class="badge badge-danger">已隐藏</span>
                <span v-if="post.reportCount > 0" class="badge badge-gray"
                  >被举报 {{ post.reportCount }}</span
                >
              </div>
              <h3>
                <RouterLink :to="`/community/${post.id}`">{{ post.title }}</RouterLink>
              </h3>
              <p class="post-excerpt">{{ post.content }}</p>
              <img v-if="post.images?.length" class="post-thumb" :src="post.images[0]" alt="" />
              <div class="post-meta">
                <RouterLink :to="`/users/${post.authorId}`">{{ post.authorName }}</RouterLink>
                <span>{{ formatDateTime(post.createdAt) }}</span>
                <span>{{ post.views }} 次阅读</span>
                <span>{{ post.replies.length }} 条回复</span>
              </div>
            </article>
          </div>
          <div v-if="hasMorePosts" class="load-more">
            <button class="btn" type="button" @click="loadMore">
              加载更多（还剩 {{ filteredPosts.length - pagedPosts.length }} 条）
            </button>
            <span class="quick-note"
              >已显示 {{ pagedPosts.length }} / {{ filteredPosts.length }} 条</span
            >
          </div>
          <div v-if="!filteredPosts.length" class="empty">
            <template v-if="keyword.trim()">
              <strong>没有找到匹配的帖子</strong>
              换一个关键词，或者清空搜索。
            </template>
            <template v-else-if="activeTab === 'following'">
              <template v-if="!store.authed.value">
                <strong>登录后查看关注动态</strong>
                关注感兴趣的人，新帖会出现在这里。
                <div style="margin-top: 10px">
                  <button
                    class="btn btn-primary btn-sm"
                    type="button"
                    @click="store.openAuth('登录后即可查看关注动态。')"
                  >
                    登录 / 注册
                  </button>
                </div>
              </template>
              <template v-else>
                <strong>关注动态里还没有帖子</strong>
                关注感兴趣的人，新帖会出现在这里。
              </template>
            </template>
            <template v-else>
              <strong>这里还没有帖子</strong>
              换个分类，或者来发第一篇。
            </template>
          </div>
        </template>
      </div>

      <aside v-if="activeTab !== 'docs'" class="card card-pad">
        <h2 style="font-size: 17px; margin-bottom: 8px">分享你的发现</h2>
        <p class="quick-note" style="margin-top: 0">支持图片和表情，发布资讯请附来源。</p>
        <button class="btn btn-primary btn-block" type="button" @click="startPost">发帖</button>
      </aside>
    </div>
  </section>
</template>
