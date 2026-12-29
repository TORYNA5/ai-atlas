<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { useAppStore } from '../stores/useAppStore'
import { formatDateTime } from '../lib/labels'
import { recommendations } from '../data/recommendations'
import type { Recommendation, Resource } from '../types'

const store = useAppStore()

interface RecommendationView extends Recommendation {
  resource: Resource
}

const scenarioKeys = ['写作', '编程', '图像', '视频', '学习', '自动化']
const defaultScenario = store.currentProfile.value.settings.defaultScenario
const activeScenario = ref(scenarioKeys.includes(defaultScenario) ? defaultScenario : '写作')

watch(
  () => store.currentProfile.value.settings.defaultScenario,
  (value) => {
    if (store.ready.value) {
      activeScenario.value = scenarioKeys.includes(value) ? value : '写作'
    }
  },
)
const guideRef = ref<HTMLElement | null>(null)
const scenarioSection = ref<HTMLElement | null>(null)
const recSection = ref<HTMLElement | null>(null)

const recommended = computed<RecommendationView[]>(() =>
  recommendations
    .filter((item) => item.scenario === activeScenario.value)
    .map((item) => {
      const resource = store.state.resources.find((candidate) => candidate.id === item.resourceId)
      return resource ? { ...item, resource } : null
    })
    .filter(
      (item): item is RecommendationView => item !== null && item.resource.status !== '已下线',
    ),
)

function selectScenario(key: string) {
  activeScenario.value = key
  nextTick(() => recSection.value?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
}

function scrollToGuide() {
  guideRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function goToScenarios() {
  scenarioSection.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function goToRecommendations() {
  recSection.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

const latestNews = computed(() =>
  store.state.posts
    .filter((post) => post.status === 'published' && post.category === 'news')
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5),
)

const scenarios = [
  { key: '写作', label: '写作与办公', desc: '文案、总结、改稿', icon: '✍️' },
  { key: '编程', label: '编程开发', desc: '写代码、读项目', icon: '💻' },
  { key: '图像', label: '图像生成', desc: '配图、海报、灵感', icon: '🎨' },
  { key: '视频', label: '视频生成', desc: '镜头、短片、分镜', icon: '🎬' },
  { key: '学习', label: '学习与检索', desc: '读资料、查概念', icon: '📚' },
  { key: '自动化', label: 'Agent 与自动化', desc: '多步骤任务执行', icon: '🤖' },
]
</script>

<template>
  <section>
    <div class="home-top">
      <div class="hero">
        <div class="eyebrow">AI Atlas · 先找对，再用好</div>
        <h1>把 AI 资源，收进一张<em>可信的地图</em></h1>
        <p>找模型、查入口、看价格、判断可用性。</p>
        <p v-if="!store.authed.value" class="quick-note hero-login-note">
          浏览无需登录；
          <button
            class="link-button"
            type="button"
            @click="store.openAuth('登录后即可发帖、回复、收藏和关注。')"
          >
            登录 / 注册
          </button>
          后参与互动。
        </p>

        <div class="hero-actions">
          <button class="btn btn-primary" type="button" @click="scrollToGuide">
            新手从这里开始 ↓
          </button>
          <RouterLink class="btn" to="/models">浏览全部资源</RouterLink>
          <RouterLink class="btn btn-ghost" to="/access">国内使用途径</RouterLink>
        </div>
      </div>

      <aside class="card card-pad home-news">
        <div class="home-news-head">
          <div>
            <h2 class="section-title">最新资讯</h2>
          </div>
          <RouterLink class="btn btn-sm" :to="{ path: '/community', query: { category: 'news' } }">
            更多 →
          </RouterLink>
        </div>
        <div v-if="latestNews.length" class="news-list home-news-list">
          <RouterLink
            v-for="post in latestNews"
            :key="post.id"
            class="news-item home-news-item"
            :to="`/community/${post.id}`"
          >
            <h4>{{ post.title }}</h4>
            <time class="home-news-time" :datetime="post.createdAt">
              {{ formatDateTime(post.createdAt) }}
            </time>
          </RouterLink>
        </div>
        <div v-else class="empty">还没有资讯。</div>
      </aside>
    </div>

    <section
      id="new-user-guide"
      ref="guideRef"
      class="section new-user-guide"
      aria-labelledby="new-user-title"
    >
      <div class="card card-pad new-user-card">
        <div class="new-user-head">
          <span class="badge badge-blue">第一次用 AI？</span>
          <h2 id="new-user-title">按 3 步开始</h2>
        </div>
        <ol class="new-user-steps">
          <li class="new-user-step">
            <div class="new-user-step-top">
              <span class="new-user-num">1</span>
              <strong>选你要做的事</strong>
            </div>
            <p>先选场景，不用知道模型名。</p>
            <button class="btn btn-sm" type="button" @click="goToScenarios">看 6 个用途 →</button>
          </li>
          <li class="new-user-step">
            <div class="new-user-step-top">
              <span class="new-user-num">2</span>
              <strong>看具体版本推荐</strong>
            </div>
            <p>看具体到版本的推荐。</p>
            <button class="btn btn-sm" type="button" @click="goToRecommendations">看推荐 →</button>
          </li>
          <li class="new-user-step">
            <div class="new-user-step-top">
              <span class="new-user-num">3</span>
              <strong>先免费试，再决定</strong>
            </div>
            <p>先试免费档，核对官网与计费。</p>
            <RouterLink class="btn btn-sm" to="/docs/d_choose">读 3 分钟入门 →</RouterLink>
          </li>
        </ol>
      </div>
    </section>

    <section class="section">
      <div class="section-head">
        <div>
          <h2 class="section-title">站内榜单快照</h2>
          <p class="section-sub">第三方榜单快照，排名以原站为准。</p>
        </div>
        <RouterLink class="btn btn-sm" to="/leaderboards">查看全部榜单 →</RouterLink>
      </div>
      <div class="grid grid-3">
        <div v-for="board in store.state.leaderboards" :key="board.id" class="card card-pad">
          <div class="meta-row" style="margin-bottom: 8px">
            <span class="badge badge-warn">可能延迟</span>
            <span class="badge badge-gray">快照 {{ board.snapshotDate }}</span>
          </div>
          <h3 style="font-size: 17px; margin-bottom: 3px">{{ board.name }}</h3>
          <p class="quick-note" style="margin-top: 0">
            {{ board.metric }} · {{ board.sourceName }}
          </p>
          <ol class="rank-list">
            <li v-for="(entry, index) in board.entries.slice(0, 3)" :key="entry.rank">
              <span
                ><em class="rank-num">{{ index + 1 }}</em
                >{{ entry.model }}</span
              >
              <strong>{{ entry.score }}</strong>
            </li>
          </ol>
        </div>
      </div>
    </section>

    <section id="scenarios" ref="scenarioSection" class="section">
      <div class="section-head">
        <div>
          <div class="step-kicker">第 1 步 · 选用途</div>
          <h2 class="section-title">从场景出发</h2>
        </div>
      </div>
      <div class="scenario-grid">
        <button
          v-for="scenario in scenarios"
          :key="scenario.key"
          type="button"
          class="scenario-card"
          @click="selectScenario(scenario.key)"
        >
          <span class="scenario-icon">{{ scenario.icon }}</span>
          <strong>{{ scenario.label }}</strong>
          <span>{{ scenario.desc }}</span>
        </button>
      </div>
    </section>

    <section id="recommendations" ref="recSection" class="section">
      <div class="section-head">
        <div>
          <div class="step-kicker">第 2 步 · 看推荐</div>
          <h2 class="section-title">按用途推荐</h2>
          <p class="section-sub">具体到版本的建议，使用前以官网为准。</p>
        </div>
        <RouterLink
          class="btn btn-sm"
          :to="{ path: '/models', query: { scenario: activeScenario } }"
        >
          查看全部 →
        </RouterLink>
      </div>

      <div class="rec-tabs" role="tablist" aria-label="按用途筛选推荐">
        <button
          v-for="scenario in scenarios"
          :key="scenario.key"
          type="button"
          class="rec-tab"
          :class="{ 'is-active': activeScenario === scenario.key }"
          role="tab"
          :aria-selected="activeScenario === scenario.key"
          @click="activeScenario = scenario.key"
        >
          {{ scenario.icon }} {{ scenario.label }}
        </button>
      </div>

      <div v-if="recommended.length" class="grid grid-3 rec-grid">
        <article
          v-for="item in recommended"
          :key="`${item.scenario}-${item.resourceId}-${item.version}`"
          class="card card-pad rec-card"
        >
          <div class="meta-row">
            <span class="badge badge-gray">{{ item.scenario }}</span>
          </div>
          <h3 class="rec-version">
            <RouterLink :to="`/models/${item.resourceId}`">{{ item.version }}</RouterLink>
          </h3>
          <p class="rec-resource">{{ item.resource.name }} · {{ item.resource.provider }}</p>
          <p class="rec-reason">{{ item.reason }}</p>
          <div class="rec-tags">
            <RouterLink
              v-for="tag in item.resource.tags.slice(0, 2)"
              :key="tag"
              class="tag tag-link"
              :to="{ path: '/models', query: { q: tag } }"
            >
              {{ tag }}
            </RouterLink>
          </div>
          <div class="rec-foot">
            <span class="rec-price">{{ item.resource.pricing }}</span>
            <RouterLink class="rec-link" :to="`/models/${item.resourceId}`">
              查看资源 →
            </RouterLink>
          </div>
        </article>
      </div>
      <div v-else class="empty">
        <strong>暂时没有推荐</strong>
        可以先查看全部资源。
      </div>
    </section>
  </section>
</template>
