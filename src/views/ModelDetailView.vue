<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { useAppStore } from '../stores/useAppStore'
import {
  billingClass,
  billingLabels,
  formatDateTime,
  kindLabels,
  linkDomain,
  statusClass,
  postCategoryLabels,
} from '../lib/labels'

const store = useAppStore()
const route = useRoute()

const resource = computed(() => store.state.resources.find((item) => item.id === route.params.id))
const favorite = computed(
  () => !!resource.value && store.currentProfile.value.favoriteIds.includes(resource.value.id),
)
const relatedPosts = computed(() =>
  resource.value
    ? store.state.posts.filter(
        (post) => post.status === 'published' && post.resourceId === resource.value?.id,
      )
    : [],
)

const reportReason = ref('')
const reportMessage = ref('')
const reportError = ref('')
const favoriteSubmitting = ref(false)
const reportSubmitting = ref(false)

async function toggleFavorite() {
  if (!resource.value) return
  if (!store.ensureLogin('登录后即可收藏资源。')) return
  favoriteSubmitting.value = true
  try {
    await store.toggleFavorite(resource.value.id)
  } catch (error) {
    const message =
      error instanceof Error && error.message ? error.message : '收藏失败，请稍后再试。'
    window.alert(message)
  } finally {
    favoriteSubmitting.value = false
  }
}

async function submitReport() {
  if (!resource.value) return
  if (!store.ensureLogin('登录后即可提交报告。')) return
  reportMessage.value = ''
  reportError.value = ''
  if (!reportReason.value.trim()) {
    reportError.value = '请简单说明哪里有问题，例如官网打不开、价格或版本已变化。'
    return
  }
  reportSubmitting.value = true
  try {
    const report = await store.addReport(resource.value.id, reportReason.value)
    if (!report) {
      reportError.value = '提交失败，请稍后再试。'
      return
    }
    reportReason.value = ''
    reportMessage.value = '已提交给管理员。报告只会进入核验队列，不会自动修改资源状态。'
  } catch (error) {
    reportError.value =
      error instanceof Error && error.message ? error.message : '举报提交失败，请稍后再试。'
  } finally {
    reportSubmitting.value = false
  }
}
</script>

<template>
  <section v-if="resource" class="detail-top">
    <div class="breadcrumb">
      <RouterLink to="/">首页</RouterLink>
      <span>/</span>
      <RouterLink to="/models">资源库</RouterLink>
      <span>/</span>
      <span>{{ resource.name }}</span>
    </div>

    <div class="detail-head">
      <div>
        <div class="detail-title">
          <div class="resource-avatar">{{ resource.name.slice(0, 1) }}</div>
          <h1>{{ resource.name }}</h1>
        </div>
        <div class="detail-meta">
          <span class="badge badge-blue">{{ kindLabels[resource.kind] }}</span>
          <span class="badge" :class="statusClass(resource.status)">{{ resource.status }}</span>
          <span class="badge badge-gray">{{ resource.provider }}</span>
          <span class="badge badge-gray">{{ resource.category }}</span>
        </div>
      </div>
      <div class="detail-actions">
        <RouterLink
          v-if="resource.kind === 'model'"
          class="btn"
          :to="{ path: '/access', query: { model: resource.id } }"
        >
          国内使用途径
        </RouterLink>
        <button class="btn" type="button" :disabled="favoriteSubmitting" @click="toggleFavorite">
          {{ favorite ? '★ 已收藏' : '☆ 收藏' }}
        </button>
        <a
          class="btn btn-primary"
          :href="resource.officialUrl"
          target="_blank"
          rel="noopener noreferrer"
        >
          访问官网 ↗
        </a>
      </div>
    </div>

    <div class="detail-grid">
      <div class="grid">
        <div class="card panel">
          <h2>它是什么</h2>
          <p class="prose">{{ resource.description }}</p>
          <div class="tag-list">
            <RouterLink
              v-for="tag in resource.tags"
              :key="tag"
              class="tag tag-link"
              :to="{ path: '/models', query: { q: tag } }"
              :title="`查看标签「${tag}」的资源`"
            >
              {{ tag }}
            </RouterLink>
          </div>
          <div class="meta-row" style="margin-top: 14px">
            <span v-for="scenario in resource.scenarios" :key="scenario" class="badge badge-gray">
              适合：{{ scenario }}
            </span>
          </div>
        </div>

        <div class="card panel">
          <h2>版本与能力</h2>
          <ul v-if="resource.versions.length" class="version-list">
            <li v-for="version in resource.versions" :key="version.name">
              <div class="version-head">
                <strong>{{ version.name }}</strong>
                <span class="billing-pill" :class="billingClass(version.billing)">
                  {{ billingLabels[version.billing] }}
                </span>
              </div>
              <span class="version-note">{{ version.note }}</span>
              <span class="version-price">{{ version.price }}</span>
            </li>
          </ul>
          <p v-else class="prose">提交者尚未补充版本信息，建议直接查看官网。</p>
          <p class="quick-note">
            版本与价格以官网为准。基础概念见
            <RouterLink :to="{ path: '/community', query: { tab: 'docs' } }">帮助文档</RouterLink>。
          </p>
        </div>

        <div class="card panel">
          <h2>相关讨论</h2>
          <div v-if="relatedPosts.length" class="post-list">
            <RouterLink
              v-for="post in relatedPosts"
              :key="post.id"
              class="post-card card"
              :to="`/community/${post.id}`"
            >
              <h3>{{ post.title }}</h3>
              <div class="post-meta">
                <span class="badge badge-gray">{{ postCategoryLabels[post.category] }}</span>
                <span>{{ post.authorName }}</span>
                <span>{{ formatDateTime(post.createdAt) }}</span>
                <span>{{ post.replies.length }} 条回复</span>
              </div>
            </RouterLink>
          </div>
          <p v-else class="prose">还没有相关讨论，去社区发帖问问别人？</p>
          <p class="quick-note" style="margin-top: 12px">
            <RouterLink to="/community">前往社区 →</RouterLink>
          </p>
        </div>
      </div>

      <aside class="grid">
        <div class="card panel">
          <h2>基本信息</h2>
          <dl class="info-list">
            <div class="info-row">
              <dt>厂商</dt>
              <dd>{{ resource.provider }}</dd>
            </div>
            <div class="info-row">
              <dt>分类</dt>
              <dd>{{ resource.category }}</dd>
            </div>
            <div class="info-row">
              <dt>使用平台</dt>
              <dd>
                {{ resource.platforms.length ? resource.platforms.join('、') : '以官网为准' }}
              </dd>
            </div>
            <div class="info-row">
              <dt>价格</dt>
              <dd>{{ resource.pricing }}</dd>
            </div>
            <div class="info-row">
              <dt>价格说明</dt>
              <dd>{{ resource.priceNote }}</dd>
            </div>
            <div class="info-row">
              <dt>核验时间</dt>
              <dd>{{ resource.lastChecked }}</dd>
            </div>
          </dl>
          <div class="source-box">
            <p>
              <strong>来源：</strong>
              <a :href="resource.sourceUrl" target="_blank" rel="noopener noreferrer">
                {{ resource.sourceName }} · {{ linkDomain(resource.sourceUrl) }} ↗
              </a>
            </p>
            <p>来源日期：{{ resource.sourceDate }} · 最后核验：{{ resource.lastChecked }}</p>
          </div>
        </div>

        <div v-if="resource.docsUrl" class="card panel">
          <h2>官方文档</h2>
          <a
            class="btn btn-block"
            :href="resource.docsUrl"
            target="_blank"
            rel="noopener noreferrer"
          >
            打开官方文档 ↗
          </a>
        </div>

        <div class="card panel">
          <h2>发现信息有问题？</h2>
          <p class="prose" style="font-size: 13px">
            官网打不开、价格变化或版本过期，都可以提交报告，管理员会核对处理。
          </p>
          <form class="inline-form" @submit.prevent="submitReport">
            <div class="field">
              <label for="report-reason">问题说明</label>
              <textarea
                id="report-reason"
                v-model="reportReason"
                class="textarea"
                placeholder="例如：官网入口无法打开 / 价格页已经变化 / 版本信息过期"
              ></textarea>
            </div>
            <button class="btn btn-primary btn-sm" type="submit" :disabled="reportSubmitting">
              {{ reportSubmitting ? '提交中…' : '提交给管理员' }}
            </button>
            <div v-if="reportMessage" class="form-message ok">{{ reportMessage }}</div>
            <div v-if="reportError" class="form-message error">{{ reportError }}</div>
          </form>
        </div>
      </aside>
    </div>
  </section>

  <section v-else class="not-found">
    <strong>404</strong>
    <h1>没有找到这个资源</h1>
    <p>它可能已被移除，或者链接有误。</p>
    <RouterLink class="btn btn-primary" to="/models">回到资源库</RouterLink>
  </section>
</template>
