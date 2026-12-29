<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useAppStore } from '../stores/useAppStore'
import {
  feedbackCategoryLabels,
  feedbackStatusClass,
  feedbackStatusLabels,
  formatDateTime,
  kindLabels,
  postCategoryLabels,
  statusClass,
} from '../lib/labels'
import { linkChecks } from '../data/linkChecks'
import type {
  LinkCheck,
  LinkCheckStatus,
  Report,
  ReportStatus,
  ResourceStatus,
  SubmissionStatus,
} from '../types'

type AdminTab = 'queue' | 'reports' | 'feedback' | 'checks' | 'catalog' | 'community' | 'logs'

const store = useAppStore()
const router = useRouter()
const activeTab = ref<AdminTab>('queue')
const loggingOut = ref(false)

const tabIcons: Record<AdminTab, string> = {
  queue: '审',
  reports: '核',
  feedback: '馈',
  checks: '链',
  catalog: '目',
  community: '社',
  logs: '志',
}

const tabMeta: Record<AdminTab, { title: string; description: string }> = {
  queue: {
    title: '审核队列',
    description: '处理用户提交的资源，通过后立即进入公开目录。',
  },
  reports: {
    title: '报告核验',
    description: '核对资源失效与帖子举报，确认后按规则下架或隐藏。',
  },
  feedback: {
    title: '问题反馈',
    description: '查看用户遇到的页面或功能问题，并标记处理结果。',
  },
  checks: {
    title: '链接检查',
    description: '查看链接快照样例与资源报告，只做人工复核提醒。',
  },
  catalog: {
    title: '资源目录',
    description: '查看全部资源的状态、分类与最近核验记录。',
  },
  community: {
    title: '社区管理',
    description: '管理帖子的可见性，并发布重大提醒。',
  },
  logs: {
    title: '操作日志',
    description: '记录审核、状态变更和社区处理等管理动作。',
  },
}

const currentTabMeta = computed(() => tabMeta[activeTab.value])
const gateTitle = computed(() =>
  store.authed.value ? '当前账号没有管理员权限' : '管理后台需要登录',
)
const gateDescription = computed(() =>
  store.authed.value
    ? '你当前登录的是普通用户账号。切换到管理员账号后即可进入管理控制台。'
    : '这是 Atlas 的独立管理控制台。请使用管理员账号登录，普通用户账号无法进入。',
)
const gateButtonLabel = computed(() => (store.authed.value ? '切换管理员账号' : '登录管理员账号'))

const pendingSubmissions = computed(() =>
  store.state.submissions.filter((item) => item.status === 'pending'),
)
const openReports = computed(() => store.state.reports.filter((item) => item.status === 'open'))
const sortedReports = computed(() =>
  store.state.reports
    .slice()
    .sort((a, b) => Number(a.status !== 'open') - Number(b.status !== 'open')),
)
const openFeedback = computed(() => store.state.feedback.filter((item) => item.status === 'open'))
const sortedFeedback = computed(() =>
  store.state.feedback
    .slice()
    .sort(
      (a, b) =>
        Number(a.status !== 'open') - Number(b.status !== 'open') ||
        b.createdAt.localeCompare(a.createdAt),
    ),
)
const allPosts = computed(() =>
  store.state.posts.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
)
const hiddenCount = computed(
  () => store.state.posts.filter((post) => post.status === 'hidden').length,
)
const problematicCount = computed(
  () => store.state.resources.filter((resource) => resource.status === '疑似失效').length,
)

const checkMap = new Map(linkChecks.map((check) => [check.resourceId, check]))
const checkLabels: Record<LinkCheckStatus, string> = {
  ok: '检查正常',
  failed: '检查失败',
  pending: '待复核',
}
const checkClass: Record<LinkCheckStatus, string> = {
  ok: 'badge-ok',
  failed: 'badge-danger',
  pending: 'badge-warn',
}

function checkFor(resourceId: string): LinkCheck {
  return (
    checkMap.get(resourceId) ?? {
      resourceId,
      status: 'pending',
      checkedAt: '',
      reason: '尚未安排链接检查。',
    }
  )
}

const linkAttentionCount = computed(
  () =>
    store.state.resources.filter((resource) => {
      const check = checkFor(resource.id)
      return check.status !== 'ok' || resource.status === '疑似失效'
    }).length,
)

const pendingLinkReview = computed(() =>
  store.state.resources
    .filter((resource) => {
      const check = checkFor(resource.id)
      return check.status !== 'ok' || resource.status === '疑似失效'
    })
    .slice()
    .sort((a, b) => {
      const rank: Record<LinkCheckStatus, number> = { failed: 0, pending: 1, ok: 2 }
      return (
        rank[checkFor(a.id).status] - rank[checkFor(b.id).status] ||
        checkFor(b.id).checkedAt.localeCompare(checkFor(a.id).checkedAt)
      )
    }),
)

const recentLinkChecks = computed(() =>
  store.state.resources
    .slice()
    .sort((a, b) => checkFor(b.id).checkedAt.localeCompare(checkFor(a.id).checkedAt))
    .slice(0, 6),
)

const resourceReportCounts = computed(() => {
  const counts = new Map<string, number>()
  for (const report of store.state.reports) {
    if (report.targetType !== 'resource') continue
    counts.set(report.targetId, (counts.get(report.targetId) ?? 0) + 1)
  }
  return counts
})

const mostReportedResources = computed(() =>
  store.state.resources
    .map((resource) => ({
      resource,
      count: resourceReportCounts.value.get(resource.id) ?? 0,
    }))
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count || a.resource.name.localeCompare(b.resource.name, 'zh-CN'))
    .slice(0, 5),
)

const tabs = computed<{ key: AdminTab; label: string; icon: string; count?: number }[]>(() => [
  { key: 'queue', label: '审核队列', icon: tabIcons.queue, count: pendingSubmissions.value.length },
  { key: 'reports', label: '报告核验', icon: tabIcons.reports, count: openReports.value.length },
  { key: 'feedback', label: '问题反馈', icon: tabIcons.feedback, count: openFeedback.value.length },
  { key: 'checks', label: '链接检查', icon: tabIcons.checks, count: linkAttentionCount.value },
  { key: 'catalog', label: '资源目录', icon: tabIcons.catalog },
  { key: 'community', label: '社区管理', icon: tabIcons.community },
  { key: 'logs', label: '操作日志', icon: tabIcons.logs },
])

const message = ref('')
const error = ref('')
const rejectReasons = reactive<Record<string, string>>({})
const alertForm = reactive({
  title: '',
  content: '',
  sourceUrl: '',
  sourceDate: '',
})
const alertError = ref('')
const alertMessage = ref('')

const reportClass: Record<ReportStatus, string> = {
  open: 'badge-warn',
  confirmed: 'badge-danger',
  dismissed: 'badge-gray',
}

function reportStatusLabel(report: Report) {
  if (report.status === 'confirmed') {
    return report.targetType === 'post' ? '已确认并隐藏' : '已确认失效'
  }
  if (report.status === 'dismissed') return '已忽略'
  return report.targetType === 'post' ? '帖子举报待核验' : '资源报告待核验'
}
const submissionLabels: Record<SubmissionStatus, string> = {
  pending: '待审核',
  approved: '已通过',
  rejected: '已驳回',
}

function flash(text: string, isError = false) {
  if (isError) {
    error.value = text
    message.value = ''
  } else {
    message.value = text
    error.value = ''
  }
}

function errorText(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback
}

async function approve(submissionId: string, name: string) {
  try {
    await store.approveSubmission(submissionId)
    flash(`已通过「${name}」，资源已加入公开目录。`)
  } catch (error) {
    flash(errorText(error, '操作失败，请稍后再试。'), true)
  }
}

async function reject(submissionId: string, name: string) {
  try {
    const ok = await store.rejectSubmission(submissionId, rejectReasons[submissionId] ?? '')
    if (!ok) {
      flash(`驳回「${name}」需要填写理由。`, true)
      return
    }
    flash(`已驳回「${name}」。`)
  } catch (error) {
    flash(errorText(error, '操作失败，请稍后再试。'), true)
  }
}

async function resolveReport(
  id: string,
  targetName: string,
  targetType: Report['targetType'],
  decision: 'confirmed' | 'dismissed',
) {
  try {
    const ok = await store.resolveReport(id, decision)
    if (!ok) {
      flash('这条报告已处理，刷新后重试。', true)
      return
    }
    if (decision === 'confirmed') {
      flash(
        targetType === 'post'
          ? `已确认并隐藏帖子「${targetName}」。`
          : `已确认「${targetName}」疑似失效。`,
      )
    } else {
      flash(`已忽略针对「${targetName}」的报告。`)
    }
  } catch (error) {
    flash(errorText(error, '操作失败，请稍后再试。'), true)
  }
}

async function handleFeedback(id: string, decision: 'resolved' | 'dismissed') {
  try {
    const ok = await store.resolveFeedback(id, decision)
    if (!ok) {
      flash('该反馈已处理，或不存在。', true)
      return
    }
    flash(decision === 'resolved' ? '已把这条反馈标记为已解决。' : '已忽略这条问题反馈。')
  } catch (error) {
    flash(errorText(error, '操作失败，请稍后再试。'), true)
  }
}

async function changeStatus(name: string, event: Event) {
  const select = event.target as HTMLSelectElement
  const value = select.value as ResourceStatus
  try {
    const ok = await store.setResourceStatus(name, value)
    if (!ok) {
      flash('资源状态没有更新，请稍后再试。', true)
      return
    }
    flash('资源状态已更新，并写入操作日志。')
  } catch (error) {
    flash(errorText(error, '操作失败，请稍后再试。'), true)
    await store.reload().catch(() => undefined)
    select.value = store.state.resources.find((resource) => resource.id === name)?.status ?? '正常'
  }
}

async function togglePost(id: string, title: string) {
  try {
    await store.togglePostVisibility(id)
    flash(`已更新帖子「${title}」的可见性。`)
  } catch (error) {
    flash(errorText(error, '操作失败，请稍后再试。'), true)
  }
}

async function publishAlert() {
  alertError.value = ''
  alertMessage.value = ''
  if (!alertForm.title.trim() || !alertForm.content.trim() || !alertForm.sourceUrl.trim()) {
    alertError.value = '标题、正文和来源链接都要填写。'
    return
  }
  try {
    const post = await store.addPost({
      category: 'alert',
      title: alertForm.title,
      content: alertForm.content,
      sourceUrl: alertForm.sourceUrl,
      sourceDate: alertForm.sourceDate,
    })
    if (!post) {
      alertError.value = '发布失败，请确认当前是管理员身份。'
      return
    }
    alertForm.title = ''
    alertForm.content = ''
    alertForm.sourceUrl = ''
    alertForm.sourceDate = ''
    alertMessage.value = '重大提醒已发布，将在打开网页时弹窗展示。'
    flash('重大提醒已发布。')
  } catch (error) {
    alertError.value = errorText(error, '发布失败，请稍后再试。')
  }
}

async function logout() {
  if (loggingOut.value) return
  loggingOut.value = true
  try {
    await store.logout()
    await router.replace('/')
  } finally {
    loggingOut.value = false
  }
}

async function openAdminLogin() {
  try {
    if (store.authed.value) await store.logout()
    store.openAuth('管理后台需要管理员账号。')
  } catch (error) {
    flash(errorText(error, '切换账号失败，请稍后再试。'), true)
  }
}
</script>

<template>
  <div v-if="store.state.role !== 'admin'" class="admin-gate">
    <div class="admin-gate-brand">
      <span class="admin-brand-mark">AI</span>
      <span class="admin-gate-brand-text">Atlas <small>ADMIN</small></span>
    </div>
    <section class="admin-gate-card">
      <div class="admin-gate-badge">ADMIN</div>
      <div class="eyebrow">Atlas 管理控制台</div>
      <h1>{{ gateTitle }}</h1>
      <p>{{ gateDescription }}</p>
      <div class="admin-gate-actions">
        <button class="btn btn-primary" type="button" @click="openAdminLogin">
          {{ gateButtonLabel }}
        </button>
        <RouterLink class="admin-gate-secondary" to="/">← 返回前台</RouterLink>
      </div>
      <p class="admin-gate-note">审核、资源状态、社区与日志操作只对管理员账号开放。</p>
    </section>
  </div>

  <div v-else class="admin-shell">
    <aside class="admin-sidebar">
      <RouterLink class="admin-brand" to="/admin" aria-label="Atlas 管理控制台">
        <span class="admin-brand-mark">AI</span>
        <span class="admin-brand-text">
          <strong>Atlas</strong>
          <small>管理控制台</small>
        </span>
      </RouterLink>

      <div class="admin-account">
        <span class="admin-avatar">{{ store.currentUser.value.name.slice(0, 1) }}</span>
        <div>
          <strong>{{ store.currentUser.value.name }}</strong>
          <span>系统管理员</span>
        </div>
      </div>

      <nav class="admin-nav" aria-label="管理导航">
        <div class="admin-nav-label">工作区</div>
        <button
          v-for="tab in tabs"
          :key="tab.key"
          class="admin-nav-item"
          :class="{ active: activeTab === tab.key }"
          type="button"
          :aria-current="activeTab === tab.key ? 'page' : undefined"
          @click="activeTab = tab.key"
        >
          <span class="admin-nav-icon">{{ tab.icon }}</span>
          <span>{{ tab.label }}</span>
          <span v-if="tab.count" class="admin-nav-count">{{ tab.count }}</span>
        </button>
      </nav>

      <div class="admin-sidebar-footer">
        <RouterLink class="admin-side-action" to="/">← 返回前台</RouterLink>
        <button class="admin-side-action" type="button" :disabled="loggingOut" @click="logout">
          {{ loggingOut ? '退出中…' : '退出登录' }}
        </button>
      </div>
    </aside>

    <div class="admin-main">
      <header class="admin-topbar">
        <div class="admin-topbar-title">
          <div class="admin-breadcrumb">ATLAS ADMIN <span>/</span> {{ currentTabMeta.title }}</div>
          <h1>{{ currentTabMeta.title }}</h1>
          <p>{{ currentTabMeta.description }}</p>
        </div>
        <div class="admin-topbar-actions">
          <span class="admin-role-chip">
            <span class="admin-role-dot"></span>
            管理员
          </span>
          <RouterLink class="btn btn-sm" to="/">查看前台</RouterLink>
        </div>
      </header>

      <div class="admin-content">
        <div class="admin-stats">
          <div class="admin-stat">
            <span class="admin-stat-icon">审</span>
            <div>
              <strong>{{ pendingSubmissions.length }}</strong>
              <span>待审核投稿</span>
            </div>
          </div>
          <div class="admin-stat">
            <span class="admin-stat-icon">核</span>
            <div>
              <strong>{{ openReports.length }}</strong>
              <span>待处理报告</span>
            </div>
          </div>
          <div class="admin-stat">
            <span class="admin-stat-icon">馈</span>
            <div>
              <strong>{{ openFeedback.length }}</strong>
              <span>待处理反馈</span>
            </div>
          </div>
          <div class="admin-stat">
            <span class="admin-stat-icon">警</span>
            <div>
              <strong>{{ problematicCount }}</strong>
              <span>疑似失效资源</span>
            </div>
          </div>
          <div class="admin-stat">
            <span class="admin-stat-icon">藏</span>
            <div>
              <strong>{{ hiddenCount }}</strong>
              <span>已隐藏帖子</span>
            </div>
          </div>
        </div>

        <div v-if="message" class="form-message ok admin-alert">{{ message }}</div>
        <div v-if="error" class="form-message error admin-alert">{{ error }}</div>

        <div class="admin-tab-body">
          <div v-if="activeTab === 'queue'">
            <div v-if="pendingSubmissions.length" class="review-list">
              <div v-for="sub in pendingSubmissions" :key="sub.id" class="card review-card">
                <div class="meta-row" style="margin-bottom: 7px">
                  <span class="badge badge-blue">{{ kindLabels[sub.kind] }}</span>
                  <span class="badge badge-warn">{{ submissionLabels[sub.status] }}</span>
                  <span class="badge badge-gray">{{ formatDateTime(sub.createdAt) }}</span>
                  <span class="badge badge-gray">投稿人：{{ sub.submittedByName }}</span>
                </div>
                <h3>
                  {{ sub.name }}
                  <span style="color: var(--muted); font-weight: 400">/ {{ sub.provider }}</span>
                </h3>
                <p>{{ sub.summary }}</p>
                <p v-if="sub.description" class="prose" style="font-size: 13px">
                  {{ sub.description }}
                </p>
                <p>
                  分类：{{ sub.category }} · 价格：{{ sub.pricing || '未填写' }}
                  <template v-if="sub.tags.length"> · 标签：{{ sub.tags.join('、') }}</template>
                </p>
                <p>
                  <a :href="sub.officialUrl" target="_blank" rel="noopener noreferrer">官网 ↗</a>
                  <span style="color: var(--muted)"> · </span>
                  <a :href="sub.sourceUrl" target="_blank" rel="noopener noreferrer"
                    >来源：{{ sub.sourceName || '未命名来源' }} ↗</a
                  >
                </p>
                <div class="review-actions">
                  <button
                    class="btn btn-primary btn-sm"
                    type="button"
                    @click="approve(sub.id, sub.name)"
                  >
                    通过并加入目录
                  </button>
                  <input
                    v-model="rejectReasons[sub.id]"
                    class="input"
                    type="text"
                    placeholder="驳回理由（必填），例如：缺少官方来源"
                    :aria-label="`驳回 ${sub.name} 的理由`"
                  />
                  <button
                    class="btn btn-danger btn-sm"
                    type="button"
                    @click="reject(sub.id, sub.name)"
                  >
                    驳回
                  </button>
                </div>
              </div>
            </div>
            <div v-else class="empty">
              <strong>审核队列已清空</strong>
              暂无待审核投稿。
            </div>
          </div>

          <div v-if="activeTab === 'reports'">
            <div v-if="sortedReports.length" class="review-list">
              <div v-for="report in sortedReports" :key="report.id" class="card review-card">
                <div class="meta-row" style="margin-bottom: 7px">
                  <span class="badge badge-gray">{{
                    report.targetType === 'post' ? '帖子举报' : '资源报告'
                  }}</span>
                  <span class="badge" :class="reportClass[report.status]">{{
                    reportStatusLabel(report)
                  }}</span>
                  <span class="badge badge-gray">{{ formatDateTime(report.createdAt) }}</span>
                  <span class="badge badge-gray">{{ report.reporterName }}</span>
                </div>
                <h3>
                  <RouterLink
                    :to="
                      report.targetType === 'post'
                        ? `/community/${report.targetId}`
                        : `/models/${report.targetId}`
                    "
                  >
                    {{ report.targetName }}
                  </RouterLink>
                </h3>
                <p>{{ report.reason }}</p>
                <div v-if="report.status === 'open'" class="review-actions">
                  <button
                    class="btn btn-primary btn-sm"
                    type="button"
                    @click="
                      resolveReport(report.id, report.targetName, report.targetType, 'confirmed')
                    "
                  >
                    {{ report.targetType === 'post' ? '确认并隐藏' : '确认失效' }}
                  </button>
                  <button
                    class="btn btn-sm"
                    type="button"
                    @click="
                      resolveReport(report.id, report.targetName, report.targetType, 'dismissed')
                    "
                  >
                    忽略
                  </button>
                </div>
                <p v-else class="quick-note" style="margin: 8px 0 0">已处理。</p>
              </div>
            </div>
            <div v-else class="empty">
              <strong>还没有待处理报告</strong>
              资源报告和帖子举报会出现在这里。
            </div>
          </div>

          <div v-if="activeTab === 'feedback'">
            <div v-if="sortedFeedback.length" class="review-list">
              <div v-for="item in sortedFeedback" :key="item.id" class="card review-card">
                <div class="meta-row" style="margin-bottom: 7px">
                  <span class="badge badge-blue">{{ feedbackCategoryLabels[item.category] }}</span>
                  <span class="badge" :class="feedbackStatusClass[item.status]">{{
                    feedbackStatusLabels[item.status]
                  }}</span>
                  <span class="badge badge-gray">{{ formatDateTime(item.createdAt) }}</span>
                  <span class="badge badge-gray">反馈人：{{ item.submitterName }}</span>
                </div>
                <h3>
                  网站反馈 <span style="color: var(--muted); font-weight: 400">#{{ item.id }}</span>
                </h3>
                <p class="prose" style="white-space: pre-line; margin-bottom: 7px">
                  {{ item.content }}
                </p>
                <p v-if="item.pagePath">相关页面：{{ item.pagePath }}</p>
                <p v-if="item.contact">联系方式：{{ item.contact }}</p>
                <div v-if="item.status === 'open'" class="review-actions">
                  <button
                    class="btn btn-primary btn-sm"
                    type="button"
                    @click="handleFeedback(item.id, 'resolved')"
                  >
                    标记已解决
                  </button>
                  <button
                    class="btn btn-sm"
                    type="button"
                    @click="handleFeedback(item.id, 'dismissed')"
                  >
                    忽略
                  </button>
                </div>
                <p v-else class="quick-note" style="margin: 8px 0 0">已处理。</p>
              </div>
            </div>
            <div v-else class="empty">
              <strong>还没有问题反馈</strong>
              <div class="review-actions" style="justify-content: center">
                <RouterLink class="btn btn-sm" to="/submit?tab=feedback"
                  >打开问题反馈表单</RouterLink
                >
              </div>
            </div>
          </div>

          <div v-if="activeTab === 'checks'">
            <p class="quick-note" style="margin-top: 0">
              链接检查快照只做提醒，不会自动修改资源状态。
            </p>
            <div class="grid grid-2" style="align-items: start">
              <div class="card card-pad">
                <h2 style="font-size: 17px; margin-bottom: 6px">待复核</h2>
                <div v-if="pendingLinkReview.length" class="review-list" style="margin-top: 12px">
                  <div
                    v-for="resource in pendingLinkReview"
                    :key="resource.id"
                    class="review-card"
                    style="border: 1px solid var(--border); border-radius: 10px; padding: 12px"
                  >
                    <div class="meta-row" style="margin-bottom: 6px">
                      <span class="badge" :class="checkClass[checkFor(resource.id).status]">
                        {{ checkLabels[checkFor(resource.id).status] }}
                      </span>
                      <span v-if="checkFor(resource.id).httpStatus" class="badge badge-gray">
                        HTTP {{ checkFor(resource.id).httpStatus }}
                      </span>
                      <span class="badge" :class="statusClass(resource.status)">{{
                        resource.status
                      }}</span>
                    </div>
                    <h3 style="font-size: 15px">
                      <RouterLink :to="`/models/${resource.id}`">{{ resource.name }}</RouterLink>
                    </h3>
                    <p>{{ checkFor(resource.id).reason }}</p>
                    <p class="quick-note" style="margin-bottom: 0">
                      {{
                        checkFor(resource.id).checkedAt
                          ? `检查于 ${formatDateTime(checkFor(resource.id).checkedAt)}`
                          : '尚未检查'
                      }}
                      · 只提醒，不自动下架
                    </p>
                  </div>
                </div>
                <div v-else class="empty" style="margin-top: 12px">
                  <strong>没有待复核的资源</strong>
                  当前检查结果正常。
                </div>
              </div>

              <div class="card card-pad">
                <h2 style="font-size: 17px; margin-bottom: 6px">报告较多的资源</h2>
                <div
                  v-if="mostReportedResources.length"
                  class="review-list"
                  style="margin-top: 12px"
                >
                  <div
                    v-for="item in mostReportedResources"
                    :key="item.resource.id"
                    class="review-card"
                    style="border: 1px solid var(--border); border-radius: 10px; padding: 12px"
                  >
                    <div class="meta-row" style="margin-bottom: 6px">
                      <span class="badge badge-gray">{{ item.count }} 条资源报告</span>
                      <span class="badge" :class="statusClass(item.resource.status)">
                        {{ item.resource.status }}
                      </span>
                    </div>
                    <h3 style="font-size: 15px">
                      <RouterLink :to="`/models/${item.resource.id}`">{{
                        item.resource.name
                      }}</RouterLink>
                    </h3>
                    <p class="quick-note" style="margin-bottom: 0">
                      最近核验：{{ item.resource.lastChecked }}
                    </p>
                  </div>
                </div>
                <div v-else class="empty" style="margin-top: 12px">
                  <strong>还没有资源报告</strong>
                  有用户报告信息问题时，会出现在这里。
                </div>
                <div class="review-actions">
                  <RouterLink class="btn btn-sm" :to="`/models?sort=checked`"
                    >查看资源库</RouterLink
                  >
                  <button class="btn btn-sm" type="button" @click="activeTab = 'reports'">
                    去报告核验
                  </button>
                </div>
              </div>
            </div>

            <div class="card card-pad" style="margin-top: 16px">
              <div class="section-head" style="margin-bottom: 12px">
                <div>
                  <h2 class="section-title" style="font-size: 17px">最近核验</h2>
                </div>
              </div>
              <div class="table-wrap">
                <table class="table">
                  <thead>
                    <tr>
                      <th>资源</th>
                      <th>检查结果</th>
                      <th>HTTP</th>
                      <th>失败原因</th>
                      <th>检查时间</th>
                      <th>资源状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="resource in recentLinkChecks" :key="resource.id">
                      <td>
                        <RouterLink :to="`/models/${resource.id}`">{{ resource.name }}</RouterLink>
                        <div style="color: var(--muted); font-size: 12px">
                          {{ resource.provider }}
                        </div>
                      </td>
                      <td>
                        <span class="badge" :class="checkClass[checkFor(resource.id).status]">
                          {{ checkLabels[checkFor(resource.id).status] }}
                        </span>
                      </td>
                      <td>{{ checkFor(resource.id).httpStatus ?? '—' }}</td>
                      <td style="max-width: 320px">{{ checkFor(resource.id).reason }}</td>
                      <td>
                        {{
                          checkFor(resource.id).checkedAt
                            ? formatDateTime(checkFor(resource.id).checkedAt)
                            : '—'
                        }}
                      </td>
                      <td>
                        <span class="badge" :class="statusClass(resource.status)">{{
                          resource.status
                        }}</span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div v-if="activeTab === 'catalog'">
            <p class="quick-note" style="margin-top: 0">
              状态修改立即生效并写入日志；链接检查只作提醒，需人工确认。
            </p>
            <div class="table-wrap">
              <table class="table">
                <thead>
                  <tr>
                    <th>资源</th>
                    <th>类型</th>
                    <th>分类</th>
                    <th>当前状态</th>
                    <th>最新核验</th>
                    <th>改为</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="resource in store.state.resources" :key="resource.id">
                    <td>
                      <RouterLink :to="`/models/${resource.id}`">{{ resource.name }}</RouterLink>
                      <div style="color: var(--muted); font-size: 12px">
                        {{ resource.provider }}
                      </div>
                    </td>
                    <td>{{ kindLabels[resource.kind] }}</td>
                    <td>{{ resource.category }}</td>
                    <td>
                      <span class="badge" :class="statusClass(resource.status)">{{
                        resource.status
                      }}</span>
                    </td>
                    <td>{{ resource.lastChecked }}</td>
                    <td>
                      <select
                        class="select"
                        :value="resource.status"
                        :aria-label="`修改 ${resource.name} 的状态`"
                        @change="changeStatus(resource.id, $event)"
                      >
                        <option value="正常">正常</option>
                        <option value="疑似失效">疑似失效</option>
                        <option value="已下线">已下线</option>
                      </select>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div v-if="activeTab === 'community'">
            <div class="grid grid-2" style="align-items: start">
              <div class="grid">
                <div v-if="allPosts.length" class="review-list">
                  <div v-for="post in allPosts" :key="post.id" class="card review-card">
                    <div class="meta-row" style="margin-bottom: 7px">
                      <span
                        class="badge"
                        :class="post.category === 'alert' ? 'badge-warn' : 'badge-blue'"
                      >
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
                    <p>
                      {{ post.authorName }} · {{ formatDateTime(post.createdAt) }} ·
                      {{ post.replies.length }} 条回复
                    </p>
                    <div class="review-actions">
                      <button
                        class="btn btn-sm"
                        :class="post.status === 'published' ? 'btn-danger' : 'btn-primary'"
                        type="button"
                        @click="togglePost(post.id, post.title)"
                      >
                        {{ post.status === 'published' ? '隐藏' : '恢复显示' }}
                      </button>
                      <RouterLink class="btn btn-sm" :to="`/community/${post.id}`"
                        >打开帖子</RouterLink
                      >
                    </div>
                  </div>
                </div>
                <div v-else class="empty">社区里还没有帖子。</div>
              </div>

              <div class="card card-pad">
                <h2 style="font-size: 17px">发布重大提醒</h2>
                <p class="quick-note" style="margin-top: 0">
                  来源链接必填；发布后只在打开网页时弹窗展示。
                </p>
                <form @submit.prevent="publishAlert">
                  <div class="field">
                    <label for="alert-title">标题</label>
                    <input
                      id="alert-title"
                      v-model="alertForm.title"
                      class="input"
                      type="text"
                      placeholder="例如：某官方入口核验提醒"
                    />
                  </div>
                  <div class="field">
                    <label for="alert-content">正文</label>
                    <textarea
                      id="alert-content"
                      v-model="alertForm.content"
                      class="textarea"
                      placeholder="说明发生了什么、影响谁、以什么为准"
                    ></textarea>
                  </div>
                  <div class="field">
                    <label for="alert-source">来源链接 *</label>
                    <input
                      id="alert-source"
                      v-model="alertForm.sourceUrl"
                      class="input"
                      type="url"
                      placeholder="https://..."
                    />
                  </div>
                  <div class="field">
                    <label for="alert-date">来源日期</label>
                    <input
                      id="alert-date"
                      v-model="alertForm.sourceDate"
                      class="input"
                      type="date"
                    />
                  </div>
                  <div v-if="alertError" class="form-message error">{{ alertError }}</div>
                  <div v-if="alertMessage" class="form-message ok">{{ alertMessage }}</div>
                  <button class="btn btn-primary btn-block" type="submit">发布提醒</button>
                </form>
              </div>
            </div>
          </div>

          <div v-if="activeTab === 'logs'">
            <div v-if="store.state.logs.length" class="card card-pad">
              <div v-for="log in store.state.logs" :key="log.id" class="log-item">
                <span class="log-dot"></span>
                <div class="log-main">
                  <div>
                    <strong>{{ log.action }}</strong>
                    <span>{{ log.target }}</span>
                  </div>
                  <div style="color: #475467">{{ log.detail }}</div>
                  <div class="log-meta">
                    {{ log.actorName }} · {{ formatDateTime(log.createdAt) }}
                  </div>
                </div>
              </div>
            </div>
            <div v-else class="empty">还没有操作日志。</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
