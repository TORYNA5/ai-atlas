import type { LinkCheck } from '../types'

// 原型使用的静态巡检快照，不代表真实联网检查结果。
export const linkChecks: LinkCheck[] = [
  {
    resourceId: 'r_deepseek',
    status: 'ok',
    checkedAt: '2026-12-27T10:20:00+08:00',
    httpStatus: 200,
    reason: '官网首页返回正常。',
  },
  {
    resourceId: 'r_claude',
    status: 'ok',
    checkedAt: '2026-12-27T10:18:00+08:00',
    httpStatus: 200,
    reason: '官网首页返回正常。',
  },
  {
    resourceId: 'r_chatgpt',
    status: 'failed',
    checkedAt: '2026-12-27T10:14:00+08:00',
    httpStatus: 403,
    reason: '自动检查被站点拒绝（HTTP 403），需要管理员人工确认。',
  },
  {
    resourceId: 'r_gemini',
    status: 'pending',
    checkedAt: '2026-12-26T18:05:00+08:00',
    reason: '官网有地区限制，自动检查无法判断普通用户是否可访问。',
  },
  {
    resourceId: 'r_doubao',
    status: 'ok',
    checkedAt: '2026-12-27T10:11:00+08:00',
    httpStatus: 200,
    reason: '官网首页返回正常。',
  },
  {
    resourceId: 'r_tongyi',
    status: 'ok',
    checkedAt: '2026-12-27T10:09:00+08:00',
    httpStatus: 200,
    reason: '官网首页返回正常。',
  },
  {
    resourceId: 'r_jimeng',
    status: 'failed',
    checkedAt: '2026-12-27T10:07:00+08:00',
    httpStatus: 502,
    reason: '上游网关错误（HTTP 502），可能是短暂不可用。',
  },
  {
    resourceId: 'r_cursor',
    status: 'failed',
    checkedAt: '2026-12-27T10:03:00+08:00',
    httpStatus: 403,
    reason: '价格页返回 403，可能拦截自动请求；需要人工打开核对。',
  },
  {
    resourceId: 'r_manus',
    status: 'pending',
    checkedAt: '2026-12-26T17:40:00+08:00',
    reason: '上次检查未在超时时间内返回，等待重新核验。',
  },
  {
    resourceId: 'r_kimi',
    status: 'ok',
    checkedAt: '2026-12-27T09:58:00+08:00',
    httpStatus: 200,
    reason: '官网首页返回正常。',
  },
  {
    resourceId: 'r_perplexity',
    status: 'failed',
    checkedAt: '2026-12-27T09:55:00+08:00',
    httpStatus: 503,
    reason: '服务暂时不可用（HTTP 503），且短时间内收到多条用户报告。',
  },
  {
    resourceId: 'r_suno',
    status: 'ok',
    checkedAt: '2026-12-27T09:50:00+08:00',
    httpStatus: 200,
    reason: '官网首页返回正常。',
  },
]
