import type {
  AccessAvailability,
  AccessRouteType,
  BillingType,
  FeedbackCategory,
  FeedbackStatus,
  PostCategory,
  ResourceKind,
  ResourceStatus,
  RiskLevel,
  Visibility,
} from '../types'

export const kindLabels: Record<ResourceKind, string> = {
  model: '模型',
  tool: '工具',
  agent: 'Agent',
}

export const postCategoryLabels: Record<PostCategory, string> = {
  discussion: '讨论求助',
  review: '评测推荐',
  news: '最新资讯',
  alert: '重大提醒',
}

export const billingLabels: Record<BillingType, string> = {
  free: '免费',
  subscription: '订阅',
  token: '按 token',
  mixed: '订阅 + 按 token',
}

export function billingClass(billing: BillingType) {
  if (billing === 'free') return 'billing-free'
  if (billing === 'subscription') return 'billing-subscription'
  if (billing === 'token') return 'billing-token'
  return 'billing-mixed'
}

export const feedbackCategoryLabels: Record<FeedbackCategory, string> = {
  bug: '功能异常',
  content: '内容/信息错误',
  suggestion: '使用建议',
  other: '其他',
}

export const feedbackStatusLabels: Record<FeedbackStatus, string> = {
  open: '待处理',
  resolved: '已解决',
  dismissed: '已忽略',
}

export const feedbackStatusClass: Record<FeedbackStatus, string> = {
  open: 'badge-warn',
  resolved: 'badge-ok',
  dismissed: 'badge-gray',
}

export const visibilityLabels: Record<Visibility, string> = {
  public: '所有人可见',
  followers: '仅关注者可见',
  private: '仅自己可见',
}

export const accessTypeLabels: Record<AccessRouteType, string> = {
  official: '官方直连',
  cloud: '云厂商',
  aggregator: 'API 聚合',
  relay: '第三方中转/代理',
  selfhost: '自建中转',
  network: '网络代理',
}

export const availabilityLabels: Record<AccessAvailability, string> = {
  'domestic-direct': '国内直连',
  'needs-network': '需海外网络',
  'self-hosted': '自行部署',
}

export function riskLabel(risk: RiskLevel) {
  return `风险${risk}`
}

export function riskClass(risk: RiskLevel) {
  if (risk === '低') return 'badge-ok'
  if (risk === '中') return 'badge-warn'
  return 'badge-danger'
}

export function availabilityClass(availability: AccessAvailability) {
  if (availability === 'domestic-direct') return 'badge-ok'
  if (availability === 'self-hosted') return 'badge-blue'
  return 'badge-warn'
}

export function statusClass(status: ResourceStatus) {
  if (status === '正常') return 'badge-ok'
  if (status === '疑似失效') return 'badge-warn'
  return 'badge-danger'
}

export function statusLabel(status: ResourceStatus) {
  return status
}

export function formatDate(value: string) {
  return value || '—'
}

export function formatDateTime(value: string) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function linkDomain(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}
