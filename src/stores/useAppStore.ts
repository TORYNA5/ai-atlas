import { computed, reactive, ref, watch } from 'vue'
import type {
  AppState,
  Feedback,
  FeedbackDraft,
  Post,
  PostDraft,
  Reply,
  Report,
  Resource,
  ResourceStatus,
  Role,
  Submission,
  SubmissionDraft,
  UserProfile,
  UserSettings,
  Visibility,
} from '../types'
import { defaultUserSettings } from '../data/seed'
import { api } from '../lib/api'

const UI_PREF_KEY = 'ai-atlas-ui-v1'
const COMPARE_LIMIT = 3

function today() {
  return new Date().toISOString().slice(0, 10)
}

function localDateKey(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function readUiPrefs() {
  try {
    const raw = localStorage.getItem(UI_PREF_KEY)
    if (!raw) return { compareIds: [] as string[], alertMutedDate: '' }
    const parsed = JSON.parse(raw) as { compareIds?: unknown; alertMutedDate?: unknown }
    return {
      compareIds: Array.isArray(parsed.compareIds)
        ? parsed.compareIds
            .filter((id): id is string => typeof id === 'string')
            .slice(0, COMPARE_LIMIT)
        : [],
      alertMutedDate: typeof parsed.alertMutedDate === 'string' ? parsed.alertMutedDate : '',
    }
  } catch {
    return { compareIds: [] as string[], alertMutedDate: '' }
  }
}

function writeUiPrefs() {
  try {
    localStorage.setItem(
      UI_PREF_KEY,
      JSON.stringify({ compareIds: state.compareIds, alertMutedDate: state.alertMutedDate }),
    )
  } catch {
    // 浏览器禁用本地存储时，对比栏与“今日不再提醒”只在当前页面有效。
  }
}

function emptyState(): AppState {
  return {
    role: 'user',
    currentUserId: '',
    resources: [],
    docs: [],
    posts: [],
    submissions: [],
    reports: [],
    feedback: [],
    logs: [],
    compareIds: [],
    users: [],
    leaderboards: [],
    leaderboardSources: [],
    alertMutedDate: '',
  }
}

const uiPrefs = readUiPrefs()
const state = reactive<AppState>({
  ...emptyState(),
  compareIds: uiPrefs.compareIds,
  alertMutedDate: uiPrefs.alertMutedDate,
})

const ready = ref(false)
const loading = ref(true)
const bootError = ref('')
const authOpen = ref(false)
const authReason = ref('')
let initStarted = false

watch(
  () => [state.alertMutedDate, state.compareIds.join('|')],
  () => writeUiPrefs(),
)

const alertMutedToday = computed(() => state.alertMutedDate === localDateKey())

const currentUser = computed(() => {
  const id = state.currentUserId || ''
  const profile = state.users.find((user) => user.id === id)
  return {
    id,
    name: profile?.name || '未登录',
    role: (state.role || 'user') as Role,
  }
})

const authed = computed(() => !!currentUser.value.id)

const currentProfile = computed<UserProfile>(() => {
  const found = state.users.find((user) => user.id === currentUser.value.id)
  if (found) return found
  return {
    id: currentUser.value.id,
    name: currentUser.value.name,
    bio: '',
    joinedAt: today(),
    postVisibility: 'public',
    favoritesVisibility: 'public',
    favoriteIds: [],
    following: [],
    settings: defaultUserSettings(),
  }
})

function applyState(next: AppState) {
  const compareIds = [...state.compareIds]
  const alertMutedDate = state.alertMutedDate
  Object.assign(state, next)
  state.compareIds.splice(0, state.compareIds.length, ...compareIds)
  state.alertMutedDate = alertMutedDate
}

async function mutate<T>(path: string, method: string, body?: unknown): Promise<T> {
  const response = await api<{ state: AppState; result: T }>(path, { method, body })
  applyState(response.state)
  return response.result
}

async function loadBootstrap() {
  const response = await api<{ state: AppState }>('/bootstrap')
  applyState(response.state)
}

function openAuth(reason = '') {
  authReason.value = reason
  authOpen.value = true
}

function closeAuth() {
  authOpen.value = false
  authReason.value = ''
}

function ensureLogin(reason = '登录后即可继续操作。') {
  if (authed.value) return true
  openAuth(reason)
  return false
}

async function init() {
  if (initStarted) return
  initStarted = true
  try {
    await loadBootstrap()
    ready.value = true
    bootError.value = ''
  } catch (error) {
    bootError.value = error instanceof Error ? error.message : '加载失败，请刷新页面重试。'
  } finally {
    loading.value = false
  }
}

void init()

async function login(username: string, password: string) {
  const response = await api<{ state: AppState }>('/auth/login', {
    method: 'POST',
    body: { username, password },
  })
  applyState(response.state)
  closeAuth()
  ready.value = true
  bootError.value = ''
}

async function register(input: { username: string; password: string; name: string }) {
  const response = await api<{ state: AppState }>('/auth/register', {
    method: 'POST',
    body: input,
  })
  applyState(response.state)
  closeAuth()
  ready.value = true
  bootError.value = ''
}

async function logout() {
  await api<{ ok: boolean }>('/auth/logout', { method: 'POST' })
  await loadBootstrap()
  closeAuth()
}

function toggleFavorite(id: string) {
  return mutate<{ favorited: boolean }>(`/favorites/${encodeURIComponent(id)}/toggle`, 'POST')
}

function setProfileVisibility(field: 'postVisibility' | 'favoritesVisibility', value: Visibility) {
  return mutate<{ saved: boolean }>('/me/profile', 'PATCH', { [field]: value })
}

function updateProfile(input: { name: string; bio: string }) {
  return mutate<{ saved: boolean }>('/me/profile', 'PATCH', {
    name: input.name,
    bio: input.bio,
  }).then((result) => result.saved)
}

function saveSettings(settings: UserSettings) {
  return mutate<{ saved: boolean }>('/me/profile', 'PATCH', { settings })
}

function resetSettings() {
  return mutate<boolean>('/me/settings/reset', 'POST')
}

function muteAlertsToday() {
  state.alertMutedDate = localDateKey()
}

function isFollowing(userId: string) {
  return currentProfile.value.following.includes(userId)
}

function toggleFollow(userId: string) {
  return mutate<{ following: boolean }>(
    `/me/follow/${encodeURIComponent(userId)}/toggle`,
    'POST',
  ).then((result) => result.following)
}

function followerCount(userId: string) {
  return state.users.filter((user) => user.following.includes(userId)).length
}

function setCompareIds(ids: string[]) {
  state.compareIds.splice(
    0,
    state.compareIds.length,
    ...Array.from(new Set(ids)).slice(0, COMPARE_LIMIT),
  )
}

function addSubmission(draft: SubmissionDraft) {
  return mutate<Submission>('/submissions', 'POST', draft)
}

function approveSubmission(id: string) {
  return mutate<Resource | null>(`/admin/submissions/${encodeURIComponent(id)}/approve`, 'POST')
}

function rejectSubmission(id: string, reason: string) {
  return mutate<boolean>(`/admin/submissions/${encodeURIComponent(id)}/reject`, 'POST', { reason })
}

function addReport(targetId: string, reason: string) {
  return mutate<Report>('/reports', 'POST', {
    targetType: 'resource',
    targetId,
    reason,
  })
}

function resolveReport(id: string, decision: 'confirmed' | 'dismissed') {
  return mutate<boolean>(`/admin/reports/${encodeURIComponent(id)}/resolve`, 'POST', {
    decision,
  })
}

function setResourceStatus(id: string, status: ResourceStatus) {
  return mutate<boolean>(`/admin/resources/${encodeURIComponent(id)}/status`, 'PATCH', {
    status,
  })
}

function addPost(draft: PostDraft) {
  return mutate<Post>('/posts', 'POST', draft)
}

function viewPost(id: string) {
  void mutate<boolean>(`/posts/${encodeURIComponent(id)}/view`, 'POST').catch(() => {
    // 阅读数写入失败不影响阅读正文。
  })
}

function addReply(postId: string, content: string) {
  return mutate<Reply>(`/posts/${encodeURIComponent(postId)}/replies`, 'POST', { content })
}

function togglePostVisibility(id: string) {
  return mutate<string>(`/admin/posts/${encodeURIComponent(id)}/visibility/toggle`, 'POST')
}

function reportPost(id: string, reason: string) {
  return mutate<Report>('/reports', 'POST', {
    targetType: 'post',
    targetId: id,
    reason,
  })
}

function addFeedback(draft: FeedbackDraft) {
  return mutate<Feedback>('/feedback', 'POST', draft)
}

function resolveFeedback(id: string, decision: 'resolved' | 'dismissed') {
  return mutate<boolean>(`/admin/feedback/${encodeURIComponent(id)}/resolve`, 'POST', {
    decision,
  })
}

export function useAppStore() {
  return {
    state,
    ready,
    loading,
    bootError,
    authOpen,
    authReason,
    reload: loadBootstrap,
    currentUser,
    currentProfile,
    authed,
    openAuth,
    closeAuth,
    ensureLogin,
    alertMutedToday,
    login,
    register,
    logout,
    toggleFavorite,
    setProfileVisibility,
    updateProfile,
    saveSettings,
    resetSettings,
    muteAlertsToday,
    isFollowing,
    toggleFollow,
    followerCount,
    setCompareIds,
    addSubmission,
    approveSubmission,
    rejectSubmission,
    addReport,
    resolveReport,
    setResourceStatus,
    addPost,
    viewPost,
    addReply,
    togglePostVisibility,
    reportPost,
    addFeedback,
    resolveFeedback,
  }
}
