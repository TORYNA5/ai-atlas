<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useAppStore } from '../stores/useAppStore'
import {
  feedbackCategoryLabels,
  feedbackStatusClass,
  feedbackStatusLabels,
  formatDateTime,
  kindLabels,
} from '../lib/labels'
import type { FeedbackCategory, ResourceKind } from '../types'

type SubmitTab = 'resource' | 'feedback'

const store = useAppStore()
const route = useRoute()
const router = useRouter()
const activeTab = ref<SubmitTab>(route.query.tab === 'feedback' ? 'feedback' : 'resource')

function selectTab(next: SubmitTab) {
  activeTab.value = next
  const query = { ...route.query }
  if (next === 'feedback') query.tab = 'feedback'
  else delete query.tab
  router.replace({ query })
}

watch(
  () => route.query.tab,
  (value) => {
    activeTab.value = value === 'feedback' ? 'feedback' : 'resource'
  },
)

const form = reactive({
  kind: 'model' as ResourceKind,
  name: '',
  provider: '',
  category: '',
  summary: '',
  description: '',
  officialUrl: '',
  pricing: '',
  priceNote: '',
  tags: '',
  scenarios: '',
  sourceName: '',
  sourceUrl: '',
})

const error = ref('')
const message = ref('')
const submitting = ref(false)

function errorText(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback
}

function resetForm() {
  form.name = ''
  form.provider = ''
  form.category = ''
  form.summary = ''
  form.description = ''
  form.officialUrl = ''
  form.pricing = ''
  form.priceNote = ''
  form.tags = ''
  form.scenarios = ''
  form.sourceName = ''
  form.sourceUrl = ''
}

async function submit() {
  error.value = ''
  message.value = ''
  if (!form.name.trim() || !form.provider.trim() || !form.category.trim()) {
    error.value = '请至少填写名称、厂商和分类。'
    return
  }
  if (!form.summary.trim() || !form.officialUrl.trim() || !form.sourceUrl.trim()) {
    error.value = '请填写一句话简介、官网链接和来源链接。'
    return
  }
  if (!store.ensureLogin('登录后即可提交资源。')) return
  submitting.value = true
  try {
    await store.addSubmission({
      kind: form.kind,
      name: form.name.trim(),
      provider: form.provider.trim(),
      category: form.category.trim(),
      summary: form.summary.trim(),
      description: form.description.trim(),
      officialUrl: form.officialUrl.trim(),
      pricing: form.pricing.trim(),
      priceNote: form.priceNote.trim(),
      tags: form.tags
        .split(/[,，\s]+/)
        .map((item) => item.trim())
        .filter(Boolean),
      scenarios: form.scenarios
        .split(/[,，\s]+/)
        .map((item) => item.trim())
        .filter(Boolean),
      sourceName: form.sourceName.trim(),
      sourceUrl: form.sourceUrl.trim(),
    })
    message.value = '已提交，等待管理员审核。审核通过后资源才会进入公开目录。'
    resetForm()
  } catch (submitError) {
    error.value = errorText(submitError, '提交失败，请稍后再试。')
  } finally {
    submitting.value = false
  }
}

const feedbackForm = reactive({
  category: 'bug' as FeedbackCategory,
  content: '',
  pagePath: '',
  contact: '',
})
const feedbackError = ref('')
const feedbackMessage = ref('')
const feedbackSubmitting = ref(false)
const myFeedback = computed(() =>
  store.state.feedback.filter((item) => item.submitterId === store.currentUser.value.id),
)

function resetFeedback() {
  feedbackForm.content = ''
  feedbackForm.pagePath = ''
  feedbackForm.contact = ''
}

async function submitFeedback() {
  feedbackError.value = ''
  feedbackMessage.value = ''
  const content = feedbackForm.content.trim()
  if (!content) {
    feedbackError.value = '请填写问题描述。'
    return
  }
  if (content.length < 5) {
    feedbackError.value = '问题描述至少 5 个字。'
    return
  }
  if (!store.ensureLogin('登录后即可提交问题反馈。')) return
  feedbackSubmitting.value = true
  try {
    const created = await store.addFeedback({
      category: feedbackForm.category,
      content,
      pagePath: feedbackForm.pagePath.trim() || undefined,
      contact: feedbackForm.contact.trim() || undefined,
    })
    if (!created) {
      feedbackError.value = '反馈提交失败，请检查内容后重试。'
      return
    }
    feedbackMessage.value = '反馈已提交，可在下方查看处理状态。'
    resetFeedback()
  } catch (submitError) {
    feedbackError.value = errorText(submitError, '反馈提交失败，请稍后再试。')
  } finally {
    feedbackSubmitting.value = false
  }
}
</script>

<template>
  <section>
    <div class="page-head">
      <div class="eyebrow">{{ activeTab === 'feedback' ? '网站反馈' : '资源投稿' }}</div>
      <h1>{{ activeTab === 'feedback' ? '反馈问题' : '提交 AI 资源' }}</h1>
      <p v-if="activeTab === 'resource'">提交模型、工具、Agent 或文档入口，管理员核验后上线。</p>
      <p v-else>告诉管理员哪里不对。反馈进入后台，并显示处理状态。</p>
    </div>

    <div class="tabs" role="tablist" aria-label="提交与反馈">
      <button
        class="tab"
        :class="{ active: activeTab === 'resource' }"
        type="button"
        role="tab"
        :aria-selected="activeTab === 'resource'"
        @click="selectTab('resource')"
      >
        提交资源
      </button>
      <button
        class="tab"
        :class="{ active: activeTab === 'feedback' }"
        type="button"
        role="tab"
        :aria-selected="activeTab === 'feedback'"
        @click="selectTab('feedback')"
      >
        问题反馈
      </button>
    </div>

    <div class="grid grid-3" style="align-items: start">
      <div class="card card-pad span-2">
        <form v-show="activeTab === 'resource'" @submit.prevent="submit">
          <div class="form-grid">
            <div class="field">
              <label for="submit-kind">类型</label>
              <select id="submit-kind" v-model="form.kind" class="select">
                <option v-for="(label, key) in kindLabels" :key="key" :value="key">
                  {{ label }}
                </option>
              </select>
            </div>
            <div class="field">
              <label for="submit-category">分类</label>
              <input
                id="submit-category"
                v-model="form.category"
                class="input"
                type="text"
                placeholder="例如：文本对话、编程工具、视频"
              />
            </div>
            <div class="field">
              <label for="submit-name">名称 *</label>
              <input
                id="submit-name"
                v-model="form.name"
                class="input"
                type="text"
                placeholder="例如：DeepSeek"
              />
            </div>
            <div class="field">
              <label for="submit-provider">厂商 *</label>
              <input
                id="submit-provider"
                v-model="form.provider"
                class="input"
                type="text"
                placeholder="公司或团队名称"
              />
            </div>
            <div class="field full">
              <label for="submit-summary">一句话简介 *</label>
              <input
                id="submit-summary"
                v-model="form.summary"
                class="input"
                type="text"
                placeholder="它适合谁、主要解决什么问题"
              />
            </div>
            <div class="field full">
              <label for="submit-description">详细说明</label>
              <textarea
                id="submit-description"
                v-model="form.description"
                class="textarea"
                placeholder="补充使用场景、版本或限制；不确定的信息可以写“以官网为准”"
              ></textarea>
            </div>
            <div class="field">
              <label for="submit-url">官网链接 *</label>
              <input
                id="submit-url"
                v-model="form.officialUrl"
                class="input"
                type="url"
                placeholder="https://..."
              />
              <div class="help">仅官方入口。</div>
            </div>
            <div class="field">
              <label for="submit-pricing">价格说明</label>
              <input
                id="submit-pricing"
                v-model="form.pricing"
                class="input"
                type="text"
                placeholder="例如：网页版免费，API 按量计费"
              />
            </div>
            <div class="field">
              <label for="submit-price-note">价格备注</label>
              <input
                id="submit-price-note"
                v-model="form.priceNote"
                class="input"
                type="text"
                placeholder="例如：以官网价格页为准"
              />
            </div>
            <div class="field">
              <label for="submit-tags">标签</label>
              <input
                id="submit-tags"
                v-model="form.tags"
                class="input"
                type="text"
                placeholder="用逗号分隔，例如：国产, API"
              />
            </div>
            <div class="field">
              <label for="submit-scenarios">适用场景</label>
              <input
                id="submit-scenarios"
                v-model="form.scenarios"
                class="input"
                type="text"
                placeholder="用逗号分隔，例如：写作, 编程"
              />
            </div>
            <div class="field">
              <label for="submit-source-name">来源名称 *</label>
              <input
                id="submit-source-name"
                v-model="form.sourceName"
                class="input"
                type="text"
                placeholder="例如：官网 / 官方文档"
              />
            </div>
            <div class="field">
              <label for="submit-source-url">来源链接 *</label>
              <input
                id="submit-source-url"
                v-model="form.sourceUrl"
                class="input"
                type="url"
                placeholder="https://..."
              />
              <div class="help">便于核对，不接受仅凭听说。</div>
            </div>
          </div>

          <div v-if="error" class="form-message error">{{ error }}</div>
          <div v-if="message" class="form-message ok">
            {{ message }}
            <RouterLink to="/me?tab=submissions" style="margin-left: 6px"
              >查看我的提交 →</RouterLink
            >
          </div>
          <div class="form-actions">
            <button class="btn btn-primary" type="submit" :disabled="submitting">
              {{ submitting ? '提交中…' : '提交给管理员审核' }}
            </button>
            <RouterLink class="btn" to="/models">先看看已有资源</RouterLink>
          </div>
        </form>

        <form v-show="activeTab === 'feedback'" @submit.prevent="submitFeedback">
          <div class="form-grid">
            <div class="field">
              <label for="feedback-category">问题类型</label>
              <select id="feedback-category" v-model="feedbackForm.category" class="select">
                <option v-for="(label, key) in feedbackCategoryLabels" :key="key" :value="key">
                  {{ label }}
                </option>
              </select>
            </div>
            <div class="field">
              <label for="feedback-page">相关页面 / 链接</label>
              <input
                id="feedback-page"
                v-model="feedbackForm.pagePath"
                class="input"
                type="text"
                maxlength="120"
                placeholder="例如：/models?q=DeepSeek"
              />
            </div>
            <div class="field full">
              <label for="feedback-content">问题描述 *</label>
              <textarea
                id="feedback-content"
                v-model="feedbackForm.content"
                class="textarea"
                rows="5"
                maxlength="1000"
                placeholder="请描述你遇到了什么、在哪一步发生、期望怎样改进。"
              ></textarea>
            </div>
            <div class="field full">
              <label for="feedback-contact">联系方式（选填）</label>
              <input
                id="feedback-contact"
                v-model="feedbackForm.contact"
                class="input"
                type="text"
                maxlength="120"
                placeholder="邮箱或微信号"
              />
            </div>
          </div>
          <div v-if="feedbackError" class="form-message error">{{ feedbackError }}</div>
          <div v-if="feedbackMessage" class="form-message ok">{{ feedbackMessage }}</div>
          <div class="form-actions">
            <button class="btn btn-primary" type="submit" :disabled="feedbackSubmitting">
              {{ feedbackSubmitting ? '提交中…' : '提交问题反馈' }}
            </button>
            <RouterLink class="btn" to="/community?tab=docs">先看看帮助文档</RouterLink>
          </div>
        </form>

        <div v-if="activeTab === 'feedback' && myFeedback.length" class="feedback-history">
          <h2 style="font-size: 17px; margin-bottom: 4px">我提交的反馈</h2>
          <p class="quick-note" style="margin-top: 0">管理员处理后状态会更新。</p>
          <div class="review-list" style="margin-top: 10px">
            <div v-for="item in myFeedback" :key="item.id" class="feedback-item">
              <div class="meta-row" style="margin-bottom: 6px">
                <span class="badge badge-blue">{{ feedbackCategoryLabels[item.category] }}</span>
                <span class="badge" :class="feedbackStatusClass[item.status]">{{
                  feedbackStatusLabels[item.status]
                }}</span>
                <span class="badge badge-gray">{{ formatDateTime(item.createdAt) }}</span>
              </div>
              <p class="prose" style="white-space: pre-line; margin: 0">{{ item.content }}</p>
              <p v-if="item.pagePath" class="quick-note" style="margin: 6px 0 0">
                相关页面：{{ item.pagePath }}
              </p>
            </div>
          </div>
        </div>
      </div>

      <aside class="grid">
        <template v-if="activeTab === 'resource'">
          <div class="card card-pad">
            <h2 style="font-size: 17px">通过标准</h2>
            <p class="quick-note" style="margin-bottom: 0">
              有官方入口和可核对来源；简介不夸大；价格写清单位并以官网为准。
            </p>
          </div>
          <div class="card card-pad">
            <h2 style="font-size: 17px">不会通过</h2>
            <p class="quick-note" style="margin-bottom: 0">
              无来源推荐、广告/邀请码、代充、共享账号或来路不明的中转。
            </p>
          </div>
        </template>
        <template v-else>
          <div class="card card-pad">
            <h2 style="font-size: 17px">可以反馈</h2>
            <p class="quick-note" style="margin-bottom: 0">页面异常、内容或价格错误、功能建议。</p>
          </div>
          <div class="card card-pad">
            <h2 style="font-size: 17px">处理方式</h2>
            <p class="quick-note" style="margin-bottom: 0">
              进入后台反馈列表，可标为已解决或忽略；状态会同步回这里。
            </p>
          </div>
        </template>
      </aside>
    </div>
  </section>
</template>
