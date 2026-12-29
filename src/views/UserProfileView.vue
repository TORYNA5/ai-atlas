<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import ModelCard from '../components/ModelCard.vue'
import { useAppStore } from '../stores/useAppStore'
import { formatDateTime, kindLabels, postCategoryLabels, visibilityLabels } from '../lib/labels'
import type { Report, ReportStatus, SubmissionStatus, UserProfile, Visibility } from '../types'

type ProfileTab =
  | 'posts'
  | 'replies'
  | 'favorites'
  | 'following'
  | 'followers'
  | 'submissions'
  | 'reports'
  | 'settings'

const store = useAppStore()
const route = useRoute()
const router = useRouter()

const tab = ref<ProfileTab>('posts')
const actionMessage = ref('')
const settingsMessage = ref('')
const settingsError = ref(false)
const editName = ref('')
const editBio = ref('')

const scenarioOptions = [
  { key: '写作', label: '写作与办公' },
  { key: '编程', label: '编程开发' },
  { key: '图像', label: '图像生成' },
  { key: '视频', label: '视频生成' },
  { key: '学习', label: '学习与检索' },
  { key: '自动化', label: 'Agent 与自动化' },
]

const isMeRoute = computed(() => route.name === 'me')
const profileId = computed(() => {
  if (isMeRoute.value) return store.currentUser.value.id
  const value = route.params.id
  return Array.isArray(value) ? (value[0] ?? '') : (value ?? '')
})
const profile = computed(() => {
  if (isMeRoute.value && !store.authed.value) return undefined
  const found = store.state.users.find((user) => user.id === profileId.value)
  if (found) return found
  return isMeRoute.value ? store.currentProfile.value : undefined
})
const isSelf = computed(() => !!profile.value && profile.value.id === store.currentUser.value.id)
const following = computed(() => !!profile.value && store.isFollowing(profile.value.id))
const followingUsers = computed<UserProfile[]>(() => {
  if (!profile.value) return []
  return profile.value.following
    .map((id) => store.state.users.find((user) => user.id === id))
    .filter((user): user is UserProfile => !!user)
})
const followerUsers = computed<UserProfile[]>(() => {
  if (!profile.value) return []
  return store.state.users.filter((user) => user.following.includes(profile.value!.id))
})
const followers = computed(() => followerUsers.value.length)
const followingCount = computed(() => followingUsers.value.length)

function userLink(userId: string) {
  return userId === store.currentUser.value.id ? '/me' : `/users/${userId}`
}

function canSee(visibility: Visibility) {
  if (!profile.value) return false
  if (isSelf.value) return true
  if (visibility === 'public') return true
  if (visibility === 'followers') {
    return store.currentProfile.value.following.includes(profile.value.id)
  }
  return false
}

const canViewPosts = computed(() => (profile.value ? canSee(profile.value.postVisibility) : false))
const canViewFavorites = computed(() =>
  profile.value ? canSee(profile.value.favoritesVisibility) : false,
)

const posts = computed(() => {
  if (!profile.value) return []
  return store.state.posts
    .filter(
      (post) =>
        post.authorId === profile.value?.id &&
        (post.status === 'published' || isSelf.value || store.state.role === 'admin'),
    )
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
})

const myReplies = computed(() => {
  if (!profile.value) return []
  const authorId = profile.value.id
  return store.state.posts
    .flatMap((post) => {
      if (post.status !== 'published' && !isSelf.value && store.state.role !== 'admin') return []
      return post.replies
        .filter((reply) => reply.authorId === authorId)
        .map((reply) => ({
          ...reply,
          postTitle: post.title,
          postCategory: post.category,
          postStatus: post.status,
          postId: post.id,
        }))
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
})

const favoriteResources = computed(() => {
  if (!profile.value) return []
  return store.state.resources.filter(
    (resource) =>
      profile.value?.favoriteIds.includes(resource.id) &&
      (resource.status !== '已下线' || isSelf.value),
  )
})

const mySubmissions = computed(() => {
  if (!profile.value || !isSelf.value) return []
  return store.state.submissions.filter((item) => item.submittedBy === profile.value?.id)
})

const myReports = computed(() => {
  if (!profile.value || !isSelf.value) return []
  return store.state.reports
    .filter((item) => item.reporterId === profile.value?.id)
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
})

function tabFromQuery(): ProfileTab {
  const raw = Array.isArray(route.query.tab) ? route.query.tab[0] : route.query.tab
  if (
    raw === 'replies' ||
    raw === 'favorites' ||
    raw === 'following' ||
    raw === 'followers' ||
    raw === 'submissions' ||
    raw === 'reports' ||
    raw === 'settings'
  ) {
    return raw
  }
  return 'posts'
}

function selectTab(next: ProfileTab) {
  tab.value = next
  const nextQuery = { ...route.query }
  if (next === 'posts') {
    delete nextQuery.tab
  } else {
    nextQuery.tab = next
  }
  if (String(route.query.tab ?? 'posts') === next) return
  router.replace({ path: route.path, query: nextQuery })
}

const activeTab = computed<ProfileTab>(() => {
  if (
    !isSelf.value &&
    (tab.value === 'submissions' || tab.value === 'reports' || tab.value === 'settings')
  ) {
    return 'posts'
  }
  return tab.value
})

async function toggleFollow() {
  if (!profile.value) return
  if (!store.ensureLogin('登录后即可关注。')) return
  const targetId = profile.value.id
  const name = profile.value.name
  try {
    const isNowFollowing = await store.toggleFollow(targetId)
    actionMessage.value = isNowFollowing ? `已关注 ${name}` : `已取消关注 ${name}`
  } catch (error) {
    actionMessage.value =
      error instanceof Error && error.message ? error.message : '操作失败，请稍后再试。'
  }
}

function lockText(visibility: Visibility) {
  if (visibility === 'private') return '仅本人可见。'
  return '仅关注者可见。'
}

function errorText(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback
}

async function onVisibilityChange(field: 'postVisibility' | 'favoritesVisibility', event: Event) {
  const value = (event.target as HTMLSelectElement).value as Visibility
  try {
    await store.setProfileVisibility(field, value)
    settingsMessage.value = '已保存。'
    settingsError.value = false
  } catch (error) {
    settingsMessage.value = errorText(error, '保存失败，请稍后再试。')
    settingsError.value = true
    await store.reload().catch(() => undefined)
  }
}

async function onSettingsChanged() {
  if (!profile.value) return
  try {
    await store.saveSettings({ ...profile.value.settings })
    settingsMessage.value = '已保存。'
    settingsError.value = false
  } catch (error) {
    settingsMessage.value = errorText(error, '保存失败，请稍后再试。')
    settingsError.value = true
    await store.reload().catch(() => undefined)
  }
}

async function saveProfile() {
  try {
    const saved = await store.updateProfile({ name: editName.value, bio: editBio.value })
    settingsMessage.value = saved ? '已保存。' : '昵称不能为空。'
    settingsError.value = !saved
  } catch (error) {
    settingsMessage.value = errorText(error, '保存失败，请稍后再试。')
    settingsError.value = true
  }
}

async function resetSettings() {
  try {
    await store.resetSettings()
    settingsMessage.value = '已恢复默认。'
    settingsError.value = false
  } catch (error) {
    settingsMessage.value = errorText(error, '恢复失败，请稍后再试。')
    settingsError.value = true
  }
}

watch(
  () => (profile.value ? [profile.value.id, profile.value.name, profile.value.bio] : null),
  () => {
    editName.value = profile.value?.name ?? ''
    editBio.value = profile.value?.bio ?? ''
  },
  { immediate: true },
)

const submissionLabels: Record<SubmissionStatus, string> = {
  pending: '待审核',
  approved: '已通过',
  rejected: '已驳回',
}

const submissionClass: Record<SubmissionStatus, string> = {
  pending: 'badge-warn',
  approved: 'badge-ok',
  rejected: 'badge-danger',
}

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

function reportTargetLink(report: Report) {
  return report.targetType === 'post'
    ? `/community/${report.targetId}`
    : `/models/${report.targetId}`
}

watch(
  () => [route.name, route.params.id, route.query.tab],
  () => {
    tab.value = profile.value ? tabFromQuery() : 'posts'
    actionMessage.value = ''
    settingsMessage.value = ''
    if (!isMeRoute.value && profile.value && profile.value.id === store.currentUser.value.id) {
      router.replace({ path: '/me', query: route.query })
    }
  },
  { immediate: true },
)

watch(
  () => store.currentUser.value.id,
  (id) => {
    settingsMessage.value = ''
    if (route.name === 'user-profile' && String(route.params.id) === id) {
      router.replace({ path: '/me', query: route.query })
    }
  },
)
</script>

<template>
  <section v-if="isMeRoute && !store.authed.value" class="not-found">
    <strong>我的主页</strong>
    <h1>登录后查看你的主页</h1>
    <p>浏览资源、帖子和榜单无需登录。</p>
    <button
      class="btn btn-primary"
      type="button"
      @click="store.openAuth('登录后即可查看你的主页。')"
    >
      登录 / 注册
    </button>
  </section>

  <section v-else-if="profile">
    <div class="breadcrumb">
      <RouterLink to="/">首页</RouterLink>
      <span>/</span>
      <template v-if="isSelf">
        <span>我的主页</span>
      </template>
      <template v-else>
        <RouterLink to="/community">社区</RouterLink>
        <span>/</span>
        <span>{{ profile.name }} 的主页</span>
      </template>
    </div>

    <div class="card card-pad profile-head">
      <div class="profile-avatar">{{ profile.name.slice(0, 1) }}</div>
      <div class="profile-main">
        <div class="detail-head" style="margin-bottom: 4px">
          <div>
            <h1>{{ profile.name }}</h1>
            <p class="quick-note" style="margin-top: 4px">{{ profile.bio }}</p>
          </div>
          <div class="detail-actions">
            <button
              v-if="!isSelf"
              class="btn"
              :class="{ 'btn-primary': !following }"
              type="button"
              @click="toggleFollow"
            >
              {{ following ? '已关注 · 取消关注' : '+ 关注' }}
            </button>
            <RouterLink
              v-if="isSelf"
              class="btn btn-sm"
              :to="{ path: '/me', query: { tab: 'settings' } }"
            >
              设置
            </RouterLink>
          </div>
        </div>
        <div class="meta-row">
          <span class="badge badge-gray">加入于 {{ profile.joinedAt }}</span>
          <span class="badge badge-gray">帖子：{{ canViewPosts ? posts.length : '私密' }}</span>
          <span class="badge badge-gray">
            收藏：{{ canViewFavorites ? favoriteResources.length : '私密' }}
          </span>
          <span class="badge badge-gray">关注 {{ followingCount }} 人</span>
          <span class="badge badge-gray">{{ followers }} 人关注</span>
        </div>
        <p v-if="!isSelf" class="quick-note" style="margin-bottom: 0">
          帖子：{{ visibilityLabels[profile.postVisibility] }} · 收藏：{{
            visibilityLabels[profile.favoritesVisibility]
          }}
        </p>
      </div>
    </div>

    <div v-if="actionMessage" class="form-message info" style="margin-top: 14px">
      {{ actionMessage }}
    </div>

    <div class="tabs" role="tablist" aria-label="个人主页分类" style="margin-top: 18px">
      <button
        class="tab"
        :class="{ active: activeTab === 'posts' }"
        type="button"
        role="tab"
        :aria-selected="activeTab === 'posts'"
        @click="selectTab('posts')"
      >
        帖子
        <span style="color: var(--muted)">({{ canViewPosts ? posts.length : '私密' }})</span>
      </button>
      <button
        class="tab"
        :class="{ active: activeTab === 'replies' }"
        type="button"
        role="tab"
        :aria-selected="activeTab === 'replies'"
        @click="selectTab('replies')"
      >
        回复
        <span style="color: var(--muted)">({{ myReplies.length }})</span>
      </button>
      <button
        class="tab"
        :class="{ active: activeTab === 'favorites' }"
        type="button"
        role="tab"
        :aria-selected="activeTab === 'favorites'"
        @click="selectTab('favorites')"
      >
        收藏
        <span style="color: var(--muted)">{{
          canViewFavorites ? favoriteResources.length : '私密'
        }}</span>
      </button>
      <button
        class="tab"
        :class="{ active: activeTab === 'following' }"
        type="button"
        role="tab"
        :aria-selected="activeTab === 'following'"
        @click="selectTab('following')"
      >
        关注
        <span style="color: var(--muted)">({{ followingUsers.length }})</span>
      </button>
      <button
        class="tab"
        :class="{ active: activeTab === 'followers' }"
        type="button"
        role="tab"
        :aria-selected="activeTab === 'followers'"
        @click="selectTab('followers')"
      >
        粉丝
        <span style="color: var(--muted)">({{ followerUsers.length }})</span>
      </button>
      <button
        v-if="isSelf"
        class="tab"
        :class="{ active: activeTab === 'submissions' }"
        type="button"
        role="tab"
        :aria-selected="activeTab === 'submissions'"
        @click="selectTab('submissions')"
      >
        投稿
        <span style="color: var(--muted)">({{ mySubmissions.length }})</span>
      </button>
      <button
        v-if="isSelf"
        class="tab"
        :class="{ active: activeTab === 'reports' }"
        type="button"
        role="tab"
        :aria-selected="activeTab === 'reports'"
        @click="selectTab('reports')"
      >
        报告
        <span style="color: var(--muted)">({{ myReports.length }})</span>
      </button>
      <button
        v-if="isSelf"
        class="tab"
        :class="{ active: activeTab === 'settings' }"
        type="button"
        role="tab"
        :aria-selected="activeTab === 'settings'"
        @click="selectTab('settings')"
      >
        设置
      </button>
    </div>

    <div v-if="activeTab === 'posts'">
      <div v-if="!canViewPosts" class="lock-box">
        <strong>帖子暂不可见</strong>
        <p>{{ lockText(profile.postVisibility) }}</p>
        <button
          v-if="!following && profile.postVisibility === 'followers'"
          class="btn btn-primary btn-sm"
          type="button"
          @click="toggleFollow"
        >
          关注 TA
        </button>
      </div>
      <div v-else-if="posts.length" class="post-list">
        <article v-for="post in posts" :key="post.id" class="post-card card">
          <div class="meta-row" style="margin-bottom: 7px">
            <span class="badge" :class="post.category === 'alert' ? 'badge-warn' : 'badge-blue'">
              {{ postCategoryLabels[post.category] }}
            </span>
            <span v-if="post.status === 'hidden'" class="badge badge-danger">已隐藏</span>
          </div>
          <h3>
            <RouterLink :to="`/community/${post.id}`">{{ post.title }}</RouterLink>
          </h3>
          <p class="post-excerpt">{{ post.content }}</p>
          <div class="post-meta">
            <span>{{ formatDateTime(post.createdAt) }}</span>
            <span>{{ post.views }} 次阅读</span>
            <span>{{ post.replies.length }} 条回复</span>
          </div>
        </article>
      </div>
      <div v-else class="empty">
        <strong>还没有帖子</strong>
        还没有公开帖子。
      </div>
    </div>

    <div v-else-if="activeTab === 'replies'">
      <div class="section-head" style="margin-top: 18px">
        <div>
          <h2 class="section-title">{{ isSelf ? '我的回复' : '公开回复' }}</h2>
          <p class="section-sub">{{ myReplies.length }} 条回复</p>
        </div>
      </div>
      <div v-if="myReplies.length" class="post-list">
        <article v-for="reply in myReplies" :key="reply.id" class="post-card card">
          <div class="meta-row" style="margin-bottom: 7px">
            <span class="badge badge-blue">{{ postCategoryLabels[reply.postCategory] }}</span>
            <span v-if="reply.postStatus === 'hidden'" class="badge badge-danger">帖子已隐藏</span>
          </div>
          <h3>
            <RouterLink :to="`/community/${reply.postId}`">{{ reply.postTitle }}</RouterLink>
          </h3>
          <p class="prose" style="font-size: 13.5px; margin-bottom: 8px; white-space: pre-line">
            {{ reply.content }}
          </p>
          <div class="post-meta">
            <span>{{ formatDateTime(reply.createdAt) }}</span>
          </div>
        </article>
      </div>
      <div v-else class="empty">
        <strong>还没有回复</strong>
        {{ isSelf ? '回复会汇总在这里。' : '还没有公开回复。' }}
      </div>
    </div>

    <div v-else-if="activeTab === 'favorites'">
      <div v-if="!canViewFavorites" class="lock-box">
        <strong>收藏暂不可见</strong>
        <p>{{ lockText(profile.favoritesVisibility) }}</p>
        <button
          v-if="!following && profile.favoritesVisibility === 'followers'"
          class="btn btn-primary btn-sm"
          type="button"
          @click="toggleFollow"
        >
          关注 TA
        </button>
      </div>
      <div v-else-if="favoriteResources.length" class="grid grid-3">
        <ModelCard v-for="resource in favoriteResources" :key="resource.id" :resource="resource" />
      </div>
      <div v-else class="empty">
        <strong>还没有收藏</strong>
        {{ isSelf ? '去资源页点“收藏”。' : '收藏夹是空的。' }}
      </div>
    </div>

    <div v-else-if="activeTab === 'following' || activeTab === 'followers'">
      <div class="section-head" style="margin-top: 18px">
        <div>
          <h2 class="section-title">{{ activeTab === 'following' ? '关注' : '粉丝' }}</h2>
          <p class="section-sub">
            {{
              activeTab === 'following'
                ? `关注了 ${followingUsers.length} 人`
                : `${followerUsers.length} 人关注`
            }}
          </p>
        </div>
      </div>
      <div
        v-if="(activeTab === 'following' ? followingUsers : followerUsers).length"
        class="user-list"
      >
        <div
          v-for="user in activeTab === 'following' ? followingUsers : followerUsers"
          :key="user.id"
          class="user-row card card-pad"
        >
          <div class="profile-avatar user-row-avatar">{{ user.name.slice(0, 1) }}</div>
          <div class="user-row-main">
            <RouterLink :to="userLink(user.id)"
              ><strong>{{ user.name }}</strong></RouterLink
            >
            <p>{{ user.bio || '还没有填写简介。' }}</p>
          </div>
          <span class="badge badge-gray">{{ user.following.length }} 关注</span>
        </div>
      </div>
      <div v-else class="empty">
        <strong>{{ activeTab === 'following' ? '还没有关注任何人' : '还没有粉丝' }}</strong>
        {{ activeTab === 'following' ? '去社区关注作者。' : '发布帖子后会被更多人看到。' }}
      </div>
    </div>

    <div v-else-if="activeTab === 'submissions' && isSelf">
      <div class="section-head" style="margin-top: 18px">
        <div>
          <h2 class="section-title">我的投稿</h2>
          <p class="section-sub">{{ mySubmissions.length }} 条提交记录</p>
        </div>
        <RouterLink class="btn btn-sm" to="/submit">提交新资源 →</RouterLink>
      </div>
      <div v-if="mySubmissions.length" class="grid" style="gap: 10px">
        <div v-for="item in mySubmissions" :key="item.id" class="card card-pad">
          <div class="meta-row" style="margin-bottom: 6px">
            <span class="badge badge-gray">{{ kindLabels[item.kind] }}</span>
            <span class="badge" :class="submissionClass[item.status]">{{
              submissionLabels[item.status]
            }}</span>
            <span class="badge badge-gray">{{ formatDateTime(item.createdAt) }}</span>
          </div>
          <h3 style="font-size: 16px; margin-bottom: 4px">{{ item.name }}</h3>
          <p class="prose" style="font-size: 13px; margin-bottom: 0">{{ item.summary }}</p>
          <p v-if="item.rejectReason" class="form-message error" style="margin: 10px 0 0">
            驳回理由：{{ item.rejectReason }}
          </p>
        </div>
      </div>
      <div v-else class="empty">
        <strong>还没有投稿</strong>
        提交后会由管理员审核。
      </div>
    </div>

    <div v-else-if="activeTab === 'reports' && isSelf">
      <div class="section-head" style="margin-top: 18px">
        <div>
          <h2 class="section-title">我的报告</h2>
          <p class="section-sub">{{ myReports.length }} 条问题报告</p>
        </div>
      </div>
      <div v-if="myReports.length" class="card card-pad">
        <div
          v-for="report in myReports"
          :key="report.id"
          class="log-item"
          style="border-bottom-color: var(--border)"
        >
          <span class="log-dot"></span>
          <div class="log-main">
            <strong>
              <RouterLink :to="reportTargetLink(report)">{{ report.targetName }}</RouterLink>
            </strong>
            <span class="badge badge-gray">{{
              report.targetType === 'post' ? '帖子举报' : '资源报告'
            }}</span>
            <span class="badge" :class="reportClass[report.status]">{{
              reportStatusLabel(report)
            }}</span>
            <div style="margin-top: 4px; color: #475467">{{ report.reason }}</div>
            <div class="log-meta">提交于 {{ formatDateTime(report.createdAt) }}</div>
          </div>
        </div>
      </div>
      <div v-else class="empty">
        <strong>还没有问题报告</strong>
        可在资源或帖子页提交报告。
      </div>
    </div>

    <div v-else-if="activeTab === 'settings' && isSelf">
      <div class="section-head" style="margin-top: 18px">
        <div>
          <h2 class="section-title">设置</h2>
          <p class="section-sub">修改会自动保存。</p>
        </div>
        <button class="btn btn-sm" type="button" @click="selectTab('posts')">返回主页</button>
      </div>

      <div class="settings-nav" aria-label="设置分类">
        <a href="#profile">个人资料</a>
        <a href="#notifications">通知提醒</a>
        <a href="#browsing">浏览偏好</a>
        <a href="#privacy">主页访问权限</a>
      </div>

      <div
        v-if="settingsMessage"
        class="form-message"
        :class="settingsError ? 'error' : 'ok'"
        style="margin-bottom: 14px"
      >
        {{ settingsMessage }}
      </div>

      <div class="settings-stack">
        <div id="profile" class="card card-pad">
          <div class="section-head" style="margin-bottom: 12px">
            <div>
              <h3 class="section-title" style="font-size: 17px">个人资料</h3>
            </div>
          </div>
          <div class="form-grid">
            <div class="field">
              <label for="settings-name">昵称</label>
              <input
                id="settings-name"
                v-model="editName"
                class="input"
                type="text"
                maxlength="20"
                placeholder="请输入昵称"
              />
            </div>
            <div class="field">
              <label for="settings-bio">个人简介</label>
              <textarea
                id="settings-bio"
                v-model="editBio"
                class="input textarea"
                maxlength="140"
                rows="2"
                placeholder="常关注的 AI 方向"
              ></textarea>
            </div>
          </div>
          <div class="form-actions">
            <button class="btn btn-primary btn-sm" type="button" @click="saveProfile">
              保存资料
            </button>
          </div>
        </div>

        <div id="notifications" class="card card-pad">
          <div class="section-head" style="margin-bottom: 12px">
            <div>
              <h3 class="section-title" style="font-size: 17px">通知提醒</h3>
              <p class="section-sub">通知投递尚未接入，当前只保存偏好。</p>
            </div>
          </div>
          <div class="setting-list">
            <label class="setting-row" for="notify-replies">
              <input
                id="notify-replies"
                v-model="profile.settings.notifyReplies"
                type="checkbox"
                @change="onSettingsChanged"
              />
              <span>
                <strong>社区回复提醒</strong>
              </span>
            </label>
            <label class="setting-row" for="notify-followed">
              <input
                id="notify-followed"
                v-model="profile.settings.notifyFollowed"
                type="checkbox"
                @change="onSettingsChanged"
              />
              <span>
                <strong>关注的人发帖提醒</strong>
              </span>
            </label>
            <label class="setting-row" for="notify-resource">
              <input
                id="notify-resource"
                v-model="profile.settings.notifyResourceChanges"
                type="checkbox"
                @change="onSettingsChanged"
              />
              <span>
                <strong>资源变更提醒</strong>
              </span>
            </label>
            <label class="setting-row" for="notify-weekly">
              <input
                id="notify-weekly"
                v-model="profile.settings.weeklyDigest"
                type="checkbox"
                @change="onSettingsChanged"
              />
              <span>
                <strong>每周摘要</strong>
              </span>
            </label>
          </div>
        </div>

        <div id="browsing" class="card card-pad">
          <div class="section-head" style="margin-bottom: 12px">
            <div>
              <h3 class="section-title" style="font-size: 17px">浏览偏好</h3>
            </div>
          </div>
          <div class="form-grid">
            <div class="field" style="margin-bottom: 0">
              <label for="default-sort">资源库默认排序</label>
              <select
                id="default-sort"
                v-model="profile.settings.defaultSort"
                class="select"
                @change="onSettingsChanged"
              >
                <option value="recommended">综合排序</option>
                <option value="checked">最近核验</option>
                <option value="name">按名称 A-Z</option>
              </select>
            </div>
            <div class="field" style="margin-bottom: 0">
              <label for="default-scenario">首页默认用途推荐</label>
              <select
                id="default-scenario"
                v-model="profile.settings.defaultScenario"
                class="select"
                @change="onSettingsChanged"
              >
                <option v-for="option in scenarioOptions" :key="option.key" :value="option.key">
                  {{ option.label }}
                </option>
              </select>
            </div>
          </div>
          <div class="form-actions" style="margin-top: 12px">
            <button class="btn btn-sm" type="button" @click="resetSettings">恢复默认偏好</button>
          </div>
        </div>

        <div id="privacy" class="card card-pad">
          <div class="section-head" style="margin-bottom: 8px">
            <div>
              <h3 class="section-title" style="font-size: 17px">主页访问权限</h3>
              <p class="section-sub">控制主页中帖子与收藏的展示范围。</p>
            </div>
            <span class="badge badge-gray"
              >已关注 {{ followingCount }} 人 · 被 {{ followers }} 人关注</span
            >
          </div>
          <div class="form-grid">
            <div class="field" style="margin-bottom: 0">
              <label for="post-visibility">帖子可见范围</label>
              <select
                id="post-visibility"
                class="select"
                :value="profile.postVisibility"
                @change="onVisibilityChange('postVisibility', $event)"
              >
                <option value="public">所有人可见</option>
                <option value="followers">仅关注者可见</option>
                <option value="private">仅自己可见</option>
              </select>
            </div>
            <div class="field" style="margin-bottom: 0">
              <label for="favorites-visibility">收藏可见范围</label>
              <select
                id="favorites-visibility"
                class="select"
                :value="profile.favoritesVisibility"
                @change="onVisibilityChange('favoritesVisibility', $event)"
              >
                <option value="public">所有人可见</option>
                <option value="followers">仅关注者可见</option>
                <option value="private">仅自己可见</option>
              </select>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section v-else class="not-found">
    <strong>404</strong>
    <h1>没有找到这个用户</h1>
    <p>账号可能不存在，或者链接有误。</p>
    <RouterLink class="btn btn-primary" to="/community">回到社区</RouterLink>
  </section>
</template>
