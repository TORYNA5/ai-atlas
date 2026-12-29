<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { useAppStore } from '../stores/useAppStore'
import { formatDateTime, postCategoryLabels } from '../lib/labels'

const store = useAppStore()
const route = useRoute()

const post = computed(() => store.state.posts.find((item) => item.id === route.params.id))

function recordView() {
  const id = typeof route.params.id === 'string' ? route.params.id : ''
  if (id) store.viewPost(id)
}

onMounted(recordView)
watch(() => route.params.id, recordView)
const canView = computed(
  () => !!post.value && (post.value.status === 'published' || store.state.role === 'admin'),
)
const relatedResource = computed(() =>
  post.value?.resourceId
    ? store.state.resources.find((resource) => resource.id === post.value?.resourceId)
    : undefined,
)

const replyContent = ref('')
const replyError = ref('')
const actionMessage = ref('')
const reportOpen = ref(false)
const reportReason = ref('')
const reportError = ref('')
const replySubmitting = ref(false)
const reportSubmitting = ref(false)
const visibilitySubmitting = ref(false)

function toggleReport() {
  if (!reportOpen.value && !store.ensureLogin('登录后即可提交举报。')) return
  reportOpen.value = !reportOpen.value
}

async function submitReply() {
  if (!post.value) return
  if (!store.ensureLogin('登录后即可回复。')) return
  replyError.value = ''
  if (!replyContent.value.trim()) {
    replyError.value = '回复内容不能为空。'
    return
  }
  replySubmitting.value = true
  try {
    await store.addReply(post.value.id, replyContent.value)
    replyContent.value = ''
  } catch (error) {
    replyError.value =
      error instanceof Error && error.message ? error.message : '回复失败，请稍后再试。'
  } finally {
    replySubmitting.value = false
  }
}

async function submitPostReport() {
  if (!post.value) return
  if (!store.ensureLogin('登录后即可提交举报。')) return
  reportError.value = ''
  if (!reportReason.value.trim()) {
    reportError.value = '请简单说明举报原因，例如：缺少来源、内容不实或引战。'
    return
  }
  reportSubmitting.value = true
  try {
    const report = await store.reportPost(post.value.id, reportReason.value)
    if (!report) {
      reportError.value = '提交失败，请稍后再试。'
      return
    }
    reportReason.value = ''
    reportOpen.value = false
    actionMessage.value = '已提交给管理员。帖子会先保留，管理员确认后才会隐藏。'
  } catch (error) {
    reportError.value =
      error instanceof Error && error.message ? error.message : '举报提交失败，请稍后再试。'
  } finally {
    reportSubmitting.value = false
  }
}

async function toggleVisibility() {
  if (!post.value) return
  visibilitySubmitting.value = true
  try {
    await store.togglePostVisibility(post.value.id)
    actionMessage.value =
      post.value.status === 'hidden' ? '帖子已隐藏，普通用户将看不到它。' : '帖子已恢复公开。'
  } catch (error) {
    actionMessage.value =
      error instanceof Error && error.message ? error.message : '操作失败，请稍后再试。'
  } finally {
    visibilitySubmitting.value = false
  }
}
</script>

<template>
  <section v-if="canView" class="detail-top">
    <div class="breadcrumb">
      <RouterLink to="/">首页</RouterLink>
      <span>/</span>
      <RouterLink to="/community">社区</RouterLink>
      <span>/</span>
      <span>{{ post?.title }}</span>
    </div>

    <article class="card thread">
      <div class="meta-row" style="margin-bottom: 10px">
        <span class="badge" :class="post?.category === 'alert' ? 'badge-warn' : 'badge-blue'">
          {{ post ? postCategoryLabels[post.category] : '' }}
        </span>
        <span v-if="post?.status === 'hidden'" class="badge badge-danger"
          >已隐藏（管理员可见）</span
        >
      </div>

      <h1>{{ post?.title }}</h1>
      <div class="post-meta">
        <RouterLink :to="`/users/${post?.authorId}`">{{ post?.authorName }}</RouterLink>
        <span>{{ post ? formatDateTime(post.createdAt) : '' }}</span>
        <span>{{ post?.views }} 次阅读</span>
        <span>{{ post?.replies.length }} 条回复</span>
        <span v-if="post && post.reportCount > 0">被举报 {{ post.reportCount }}</span>
      </div>

      <div class="thread-body">{{ post?.content }}</div>
      <div
        v-if="post?.images?.length"
        class="post-image-grid"
        :class="{ single: post.images.length === 1 }"
      >
        <img
          v-for="(image, index) in post.images"
          :key="index"
          class="post-image"
          :src="image"
          :alt="`帖子图片 ${index + 1}`"
        />
      </div>

      <div
        v-if="(post?.category === 'alert' || post?.category === 'news') && post.sourceUrl"
        class="source-box"
        style="margin-bottom: 14px"
      >
        <p>
          <strong>来源：</strong>
          <a :href="post.sourceUrl" target="_blank" rel="noopener noreferrer"
            >{{ post.sourceUrl }} ↗</a
          >
        </p>
        <p v-if="post.sourceDate">来源日期：{{ post.sourceDate }}</p>
      </div>

      <div v-if="relatedResource" class="quick-note" style="margin-bottom: 8px">
        相关资源：
        <RouterLink :to="`/models/${relatedResource.id}`">{{ relatedResource.name }}</RouterLink>
      </div>

      <div class="form-actions">
        <button class="btn btn-sm" type="button" @click="toggleReport">
          {{ reportOpen ? '收起举报' : '举报' }}
        </button>
        <button
          v-if="store.state.role === 'admin'"
          class="btn btn-sm btn-danger"
          type="button"
          :disabled="visibilitySubmitting"
          @click="toggleVisibility"
        >
          {{ post?.status === 'published' ? '隐藏帖子' : '恢复帖子' }}
        </button>
      </div>
      <div v-if="actionMessage" class="form-message info" style="margin-top: 10px">
        {{ actionMessage }}
      </div>

      <form
        v-if="reportOpen"
        class="inline-form"
        style="margin-top: 12px"
        @submit.prevent="submitPostReport"
      >
        <div class="field">
          <label for="post-report-reason">举报原因</label>
          <textarea
            id="post-report-reason"
            v-model="reportReason"
            class="textarea"
            placeholder="例如：缺少来源链接 / 内容与事实不符 / 广告或引战"
          ></textarea>
        </div>
        <div v-if="reportError" class="form-message error">{{ reportError }}</div>
        <div class="form-actions">
          <button class="btn btn-primary btn-sm" type="submit" :disabled="reportSubmitting">
            {{ reportSubmitting ? '提交中…' : '提交给管理员' }}
          </button>
          <button class="btn btn-sm" type="button" @click="reportOpen = false">取消</button>
        </div>
      </form>

      <div class="inline-form">
        <h3>回复</h3>
        <ul v-if="post?.replies.length" class="reply-list">
          <li v-for="reply in post?.replies" :key="reply.id" class="reply">
            <div class="reply-head">
              <RouterLink :to="`/users/${reply.authorId}`">
                <strong>{{ reply.authorName }}</strong>
              </RouterLink>
              <span>{{ formatDateTime(reply.createdAt) }}</span>
            </div>
            <p>{{ reply.content }}</p>
          </li>
        </ul>
        <p v-else class="quick-note" style="margin-top: 0">还没有回复。</p>

        <form style="margin-top: 14px" @submit.prevent="submitReply">
          <div class="field">
            <label for="reply-content">写回复</label>
            <textarea
              id="reply-content"
              v-model="replyContent"
              class="textarea"
              placeholder="补充你的经验或回答"
            ></textarea>
          </div>
          <div v-if="replyError" class="form-message error">{{ replyError }}</div>
          <button class="btn btn-primary btn-sm" type="submit" :disabled="replySubmitting">
            {{ replySubmitting ? '发布中…' : '发布回复' }}
          </button>
        </form>
      </div>
    </article>
  </section>

  <section v-else-if="post" class="not-found">
    <strong>已隐藏</strong>
    <h1>这篇帖子暂时不可查看</h1>
    <p>它可能正在等待管理员处理。</p>
    <RouterLink class="btn btn-primary" to="/community">回到社区</RouterLink>
  </section>

  <section v-else class="not-found">
    <strong>404</strong>
    <h1>没有找到这个帖子</h1>
    <p>链接可能已失效。</p>
    <RouterLink class="btn btn-primary" to="/community">回到社区</RouterLink>
  </section>
</template>
