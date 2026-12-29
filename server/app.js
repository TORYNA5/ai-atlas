import express from 'express'
import path from 'node:path'
import fs from 'node:fs'
import { randomBytes } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { openDatabase } from './db.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

const RESOURCE_STATUS = new Set(['正常', '疑似失效', '已下线'])
const RESOURCE_KINDS = new Set(['model', 'tool', 'agent'])
const FEEDBACK_CATEGORIES = new Set(['bug', 'content', 'suggestion', 'other'])
const POST_CATEGORIES = new Set(['discussion', 'review', 'news', 'alert'])
const VISIBILITIES = new Set(['public', 'followers', 'private'])
const RESOURCE_SORTS = new Set(['recommended', 'checked', 'name'])
const BOOL_SETTINGS = ['notifyReplies', 'notifyFollowed', 'notifyResourceChanges', 'weeklyDigest']

function defaultUserSettings() {
  return {
    notifyReplies: true,
    notifyFollowed: true,
    notifyResourceChanges: true,
    weeklyDigest: false,
    defaultSort: 'recommended',
    defaultScenario: '写作',
  }
}

function nowIso() {
  return new Date().toISOString()
}

function today() {
  return new Date().toISOString().slice(0, 10)
}

function newId(prefix) {
  return `${prefix}_${Date.now()}_${randomBytes(3).toString('hex')}`
}

function requireText(value, label, max = 2000) {
  if (typeof value !== 'string') throw new HttpError(400, `${label}格式不正确。`)
  const text = value.trim()
  if (!text) throw new HttpError(400, `请填写${label}。`)
  if (text.length > max) throw new HttpError(400, `${label}不能超过 ${max} 个字符。`)
  return text
}

function optionalText(value, label, max = 2000) {
  if (value === undefined || value === null) return ''
  if (typeof value !== 'string') throw new HttpError(400, `${label}格式不正确。`)
  const text = value.trim()
  if (text.length > max) throw new HttpError(400, `${label}不能超过 ${max} 个字符。`)
  return text
}

function stringList(value, label, maxItems = 30) {
  if (value === undefined || value === null) return []
  if (!Array.isArray(value)) throw new HttpError(400, `${label}格式不正确。`)
  return value
    .filter((item) => typeof item === 'string')
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, maxItems)
}

function imageList(value) {
  if (value === undefined || value === null) return []
  if (!Array.isArray(value)) throw new HttpError(400, '图片格式不正确。')
  const images = value
    .filter((item) => typeof item === 'string')
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 4)
  for (const image of images) {
    if (image.length > 1_600_000) throw new HttpError(400, '单张图片不能超过约 1.5MB。')
    if (!/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(image) && !/^https?:\/\//i.test(image)) {
      throw new HttpError(400, '图片需要是上传的图片或 http(s) 链接。')
    }
  }
  return images
}

function validUrl(value, label) {
  const text = requireText(value, label, 500)
  try {
    const url = new URL(text)
    if (!['http:', 'https:'].includes(url.protocol)) throw new Error('bad protocol')
  } catch {
    throw new HttpError(400, `${label}需要是 http 或 https 链接。`)
  }
  return text
}

function parseCookies(header) {
  const cookies = {}
  if (!header) return cookies
  for (const part of header.split(';')) {
    const index = part.indexOf('=')
    if (index < 0) continue
    const key = part.slice(0, index).trim()
    const value = part.slice(index + 1).trim()
    try {
      cookies[key] = decodeURIComponent(value)
    } catch {
      cookies[key] = value
    }
  }
  return cookies
}

function roleOfUser(userId) {
  return userId === 'u_admin' ? 'admin' : 'user'
}

function recordLog(state, userId, action, target, detail) {
  const actor = state.users.find((user) => user.id === userId)
  const actorName = actor?.name || userId
  state.logs.unshift({
    id: newId('log'),
    actorId: userId,
    actorName,
    action,
    target,
    detail,
    createdAt: nowIso(),
  })
}

function updateAuthorName(state, userId, name) {
  for (const post of state.posts) {
    if (post.authorId === userId) post.authorName = name
    for (const reply of post.replies) {
      if (reply.authorId === userId) reply.authorName = name
    }
  }
  for (const submission of state.submissions) {
    if (submission.submittedBy === userId) submission.submittedByName = name
  }
  for (const report of state.reports) {
    if (report.reporterId === userId) report.reporterName = name
  }
  for (const feedback of state.feedback) {
    if (feedback.submitterId === userId) feedback.submitterName = name
  }
  for (const log of state.logs) {
    if (log.actorId === userId) log.actorName = name
  }
}

function visibleState(state, userId) {
  const role = roleOfUser(userId)
  const viewer = state.users.find((user) => user.id === userId)
  const users = state.users.map((user) => {
    const favoritesVisible =
      user.id === userId ||
      user.favoritesVisibility === 'public' ||
      (user.favoritesVisibility === 'followers' && viewer?.following.includes(user.id))
    return { ...user, favoriteIds: favoritesVisible ? [...user.favoriteIds] : [] }
  })
  const posts =
    role === 'admin'
      ? state.posts.map((post) => ({ ...post, replies: [...post.replies] }))
      : state.posts
          .filter((post) => post.status === 'published')
          .map((post) => ({ ...post, replies: [...post.replies] }))

  return {
    ...state,
    role,
    users,
    posts,
    submissions:
      role === 'admin'
        ? state.submissions
        : state.submissions.filter((item) => item.submittedBy === userId),
    reports:
      role === 'admin' ? state.reports : state.reports.filter((item) => item.reporterId === userId),
    feedback:
      role === 'admin'
        ? state.feedback
        : state.feedback.filter((item) => item.submitterId === userId),
    logs: role === 'admin' ? state.logs : [],
    currentUserId: userId,
    compareIds: [],
    alertMutedDate: '',
  }
}

function sendMutation(res, database, userId, result) {
  res.json({ state: visibleState(database.getState(), userId), result })
}

export function createApp(options = {}) {
  const dbPath = options.dbPath ?? process.env.DB_PATH
  const database = openDatabase(dbPath)
  const {
    db,
    getState,
    withState,
    findAccountByUsername,
    findAccountById,
    createAccount,
    verifyPassword,
  } = database
  const app = express()
  app.disable('x-powered-by')
  app.set('trust proxy', 1)
  app.use(express.json({ limit: '8mb' }))

  function cookieOptions(req) {
    const secure = req.secure || req.headers['x-forwarded-proto'] === 'https'
    return {
      httpOnly: true,
      sameSite: 'lax',
      secure,
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    }
  }

  function cookieSession(req) {
    const sid = parseCookies(req.headers.cookie).sid
    if (!sid) return null
    const row = db.prepare('SELECT id, user_id, expires_at FROM sessions WHERE id = ?').get(sid)
    if (!row) return null
    if (Date.parse(row.expires_at) <= Date.now()) {
      db.prepare('DELETE FROM sessions WHERE id = ?').run(sid)
      return null
    }
    return row
  }

  function createSession(userId) {
    const id = randomBytes(32).toString('hex')
    const created = new Date()
    const expires = new Date(created.getTime() + 7 * 24 * 60 * 60 * 1000)
    db.prepare(
      'INSERT INTO sessions (id, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)',
    ).run(id, userId, created.toISOString(), expires.toISOString())
    return id
  }

  function destroySession(sid) {
    if (sid) db.prepare('DELETE FROM sessions WHERE id = ?').run(sid)
  }

  app.use((req, res, next) => {
    const session = cookieSession(req)
    if (session && !findAccountById(session.user_id)) {
      destroySession(session.id)
      req.userId = null
      req.sessionId = null
    } else {
      req.userId = session?.user_id ?? null
      req.sessionId = session?.id ?? null
    }
    next()
  })

  function setSessionCookie(req, res, sid) {
    res.setHeader(
      'Set-Cookie',
      `sid=${sid}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${7 * 24 * 60 * 60}${cookieOptions(req).secure ? '; Secure' : ''}`,
    )
  }

  function ensureProfile(userId, username) {
    withState((state) => {
      if (state.users.some((user) => user.id === userId)) return
      state.users.unshift({
        id: userId,
        name: username,
        bio: '',
        joinedAt: today(),
        postVisibility: 'public',
        favoritesVisibility: 'public',
        favoriteIds: [],
        following: [],
        settings: defaultUserSettings(),
      })
    })
  }

  function requireAuth(req, res, next) {
    if (!req.userId) return res.status(401).json({ error: '请先登录。' })
    next()
  }

  function requireAdmin(req, res, next) {
    if (!req.userId) return res.status(401).json({ error: '请先登录。' })
    if (roleOfUser(req.userId) !== 'admin') {
      return res.status(403).json({ error: '需要管理员身份。' })
    }
    next()
  }

  function route(handler) {
    return (req, res, next) => {
      try {
        const result = handler(req, res, next)
        if (result && typeof result.catch === 'function') result.catch(next)
      } catch (error) {
        next(error)
      }
    }
  }

  app.get('/api/health', (req, res) => {
    const state = getState()
    const sessionCount = db.prepare('SELECT COUNT(*) AS count FROM sessions').get().count
    res.json({
      ok: true,
      service: 'ai-atlas-api',
      storage: 'sqlite',
      time: nowIso(),
      counts: {
        resources: state.resources.length,
        posts: state.posts.length,
        users: state.users.length,
        sessions: sessionCount,
      },
    })
  })

  app.post(
    '/api/auth/register',
    route((req, res) => {
      const body = req.body ?? {}
      const username = requireText(body.username, '用户名', 20)
      if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
        throw new HttpError(400, '用户名需要是 3–20 位字母、数字或下划线。')
      }
      const password = typeof body.password === 'string' ? body.password : ''
      if (password.length < 6 || password.length > 72) {
        throw new HttpError(400, '密码长度需要在 6–72 位之间。')
      }
      const name = requireText(body.name, '昵称', 20)
      if (findAccountByUsername(username)) throw new HttpError(409, '这个用户名已被注册。')
      const userId = `u_${randomBytes(8).toString('hex')}`
      createAccount({ id: userId, username, password, role: 'user' })
      ensureProfile(userId, name)
      destroySession(req.sessionId)
      const sid = createSession(userId)
      setSessionCookie(req, res, sid)
      res.json({
        user: { id: userId, username: username.toLowerCase(), name, role: 'user' },
        state: visibleState(getState(), userId),
      })
    }),
  )

  app.post(
    '/api/auth/login',
    route((req, res) => {
      const body = req.body ?? {}
      const username = requireText(body.username, '用户名', 20)
      const password = typeof body.password === 'string' ? body.password : ''
      const account = findAccountByUsername(username)
      if (!account || !verifyPassword(account, password)) {
        throw new HttpError(401, '用户名或密码不正确。')
      }
      ensureProfile(account.id, account.username)
      destroySession(req.sessionId)
      const sid = createSession(account.id)
      setSessionCookie(req, res, sid)
      const state = getState()
      const profile = state.users.find((user) => user.id === account.id)
      res.json({
        user: {
          id: account.id,
          username: account.username,
          name: profile?.name || account.username,
          role: roleOfUser(account.id),
        },
        state: visibleState(state, account.id),
      })
    }),
  )

  app.post(
    '/api/auth/logout',
    route((req, res) => {
      destroySession(req.sessionId)
      res.setHeader(
        'Set-Cookie',
        `sid=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${cookieOptions(req).secure ? '; Secure' : ''}`,
      )
      res.json({ ok: true })
    }),
  )

  app.get(
    '/api/auth/me',
    route((req, res) => {
      if (!req.userId) return res.json({ user: null })
      const account = findAccountById(req.userId)
      if (!account) return res.json({ user: null })
      const profile = getState().users.find((user) => user.id === account.id)
      res.json({
        user: {
          id: account.id,
          username: account.username,
          name: profile?.name || account.username,
          role: roleOfUser(account.id),
        },
      })
    }),
  )

  // 公开浏览：未登录访客也能拿到公开的资源和社区数据，登录用户额外拿到自己的记录。
  app.get(
    '/api/bootstrap',
    route((req, res) => {
      res.json({ state: visibleState(getState(), req.userId) })
    }),
  )

  app.post(
    '/api/favorites/:id/toggle',
    requireAuth,
    route((req, res) => {
      const id = req.params.id
      const result = withState((state) => {
        const user = state.users.find((item) => item.id === req.userId)
        if (!user) throw new HttpError(404, '当前用户不存在。')
        if (!state.resources.some((item) => item.id === id))
          throw new HttpError(404, '资源不存在。')
        const index = user.favoriteIds.indexOf(id)
        if (index >= 0) user.favoriteIds.splice(index, 1)
        else user.favoriteIds.unshift(id)
        return !user.favoriteIds.includes(id) ? false : true
      })
      sendMutation(res, database, req.userId, { favorited: result })
    }),
  )

  app.patch(
    '/api/me/profile',
    requireAuth,
    route((req, res) => {
      const body = req.body ?? {}
      const saved = withState((state) => {
        const user = state.users.find((item) => item.id === req.userId)
        if (!user) throw new HttpError(404, '当前用户不存在。')
        let changed = false
        if (body.name !== undefined) {
          const name = requireText(body.name, '昵称', 20)
          user.name = name
          updateAuthorName(state, user.id, name)
          changed = true
        }
        if (body.bio !== undefined) {
          user.bio = optionalText(body.bio, '个人简介', 140)
          changed = true
        }
        if (body.postVisibility !== undefined) {
          if (!VISIBILITIES.has(body.postVisibility))
            throw new HttpError(400, '帖子可见范围不正确。')
          user.postVisibility = body.postVisibility
          changed = true
        }
        if (body.favoritesVisibility !== undefined) {
          if (!VISIBILITIES.has(body.favoritesVisibility))
            throw new HttpError(400, '收藏可见范围不正确。')
          user.favoritesVisibility = body.favoritesVisibility
          changed = true
        }
        if (body.settings !== undefined) {
          if (!body.settings || typeof body.settings !== 'object' || Array.isArray(body.settings)) {
            throw new HttpError(400, '设置格式不正确。')
          }
          const next = { ...user.settings }
          for (const key of BOOL_SETTINGS) {
            if (key in body.settings) {
              if (typeof body.settings[key] !== 'boolean')
                throw new HttpError(400, `${key} 必须是布尔值。`)
              next[key] = body.settings[key]
            }
          }
          if ('defaultSort' in body.settings) {
            if (!RESOURCE_SORTS.has(body.settings.defaultSort))
              throw new HttpError(400, '默认排序不正确。')
            next.defaultSort = body.settings.defaultSort
          }
          if ('defaultScenario' in body.settings) {
            next.defaultScenario = requireText(body.settings.defaultScenario, '默认用途', 20)
          }
          user.settings = next
          changed = true
        }
        return changed
      })
      sendMutation(res, database, req.userId, { saved })
    }),
  )

  app.post(
    '/api/me/settings/reset',
    requireAuth,
    route((req, res) => {
      withState((state) => {
        const user = state.users.find((item) => item.id === req.userId)
        if (!user) throw new HttpError(404, '当前用户不存在。')
        user.settings = defaultUserSettings()
        return true
      })
      sendMutation(res, database, req.userId, true)
    }),
  )

  app.post(
    '/api/me/follow/:id/toggle',
    requireAuth,
    route((req, res) => {
      const id = req.params.id
      const result = withState((state) => {
        const user = state.users.find((item) => item.id === req.userId)
        if (!user) throw new HttpError(404, '当前用户不存在。')
        if (id === user.id) return false
        if (!state.users.some((item) => item.id === id)) throw new HttpError(404, '用户不存在。')
        const index = user.following.indexOf(id)
        if (index >= 0) user.following.splice(index, 1)
        else user.following.push(id)
        return user.following.includes(id)
      })
      sendMutation(res, database, req.userId, { following: result })
    }),
  )

  app.post(
    '/api/feedback',
    requireAuth,
    route((req, res) => {
      const body = req.body ?? {}
      const created = withState((state) => {
        const user = state.users.find((item) => item.id === req.userId)
        if (!user) throw new HttpError(404, '当前用户不存在。')
        if (!FEEDBACK_CATEGORIES.has(body.category)) throw new HttpError(400, '反馈类型不正确。')
        const content = requireText(body.content, '问题描述', 1000)
        if (content.length < 5) throw new HttpError(400, '问题描述至少写 5 个字。')
        const feedback = {
          id: newId('fb'),
          category: body.category,
          content,
          pagePath: optionalText(body.pagePath, '相关页面', 200) || undefined,
          contact: optionalText(body.contact, '联系方式', 160) || undefined,
          submitterId: user.id,
          submitterName: user.name,
          createdAt: nowIso(),
          status: 'open',
        }
        state.feedback.unshift(feedback)
        return feedback
      })
      sendMutation(res, database, req.userId, created)
    }),
  )

  app.post(
    '/api/admin/feedback/:id/resolve',
    requireAdmin,
    route((req, res) => {
      const decision = req.body?.decision
      if (!['resolved', 'dismissed'].includes(decision))
        throw new HttpError(400, '处理结果不正确。')
      const result = withState((state) => {
        const feedback = state.feedback.find((item) => item.id === req.params.id)
        if (!feedback) throw new HttpError(404, '反馈不存在。')
        if (feedback.status !== 'open') return false
        feedback.status = decision
        recordLog(
          state,
          req.userId,
          decision === 'resolved' ? '标记反馈已解决' : '忽略问题反馈',
          feedback.content.slice(0, 24),
          `问题反馈 ${feedback.id}${decision === 'resolved' ? ' 已标记为解决' : ' 已忽略'}`,
        )
        return true
      })
      sendMutation(res, database, req.userId, result)
    }),
  )

  app.post(
    '/api/submissions',
    requireAuth,
    route((req, res) => {
      const body = req.body ?? {}
      const created = withState((state) => {
        const user = state.users.find((item) => item.id === req.userId)
        if (!user) throw new HttpError(404, '当前用户不存在。')
        if (!RESOURCE_KINDS.has(body.kind)) throw new HttpError(400, '资源类型不正确。')
        const submission = {
          kind: body.kind,
          name: requireText(body.name, '名称', 80),
          provider: requireText(body.provider, '厂商', 80),
          category: requireText(body.category, '分类', 80),
          summary: requireText(body.summary, '一句话简介', 300),
          description: optionalText(body.description, '详细说明', 5000),
          officialUrl: validUrl(body.officialUrl, '官网链接'),
          pricing: optionalText(body.pricing, '价格说明', 500),
          priceNote: optionalText(body.priceNote, '价格备注', 500),
          tags: stringList(body.tags, '标签'),
          scenarios: stringList(body.scenarios, '适用场景'),
          sourceName: requireText(body.sourceName, '来源名称', 120),
          sourceUrl: validUrl(body.sourceUrl, '来源链接'),
          id: newId('sub'),
          submittedBy: user.id,
          submittedByName: user.name,
          createdAt: nowIso(),
          status: 'pending',
        }
        state.submissions.unshift(submission)
        return submission
      })
      sendMutation(res, database, req.userId, created)
    }),
  )

  app.post(
    '/api/admin/submissions/:id/approve',
    requireAdmin,
    route((req, res) => {
      const result = withState((state) => {
        const submission = state.submissions.find((item) => item.id === req.params.id)
        if (!submission) throw new HttpError(404, '投稿不存在。')
        if (submission.status !== 'pending') return null
        const resource = {
          id: newId('r'),
          kind: submission.kind,
          name: submission.name,
          provider: submission.provider || '未填写',
          category: submission.category || '未分类',
          summary: submission.summary,
          description: submission.description || submission.summary,
          tags: [...submission.tags],
          scenarios: [...submission.scenarios],
          officialUrl: submission.officialUrl,
          pricing: submission.pricing || '以官网为准',
          priceNote: submission.priceNote || '以官网为准',
          platforms: [],
          versions: [],
          status: '正常',
          lastChecked: today(),
          sourceName: submission.sourceName || '用户投稿',
          sourceUrl: submission.sourceUrl || submission.officialUrl,
          sourceDate: today(),
        }
        state.resources.unshift(resource)
        submission.status = 'approved'
        submission.rejectReason = undefined
        recordLog(
          state,
          req.userId,
          '通过投稿',
          resource.name,
          `审核通过并加入资源目录（${submission.id}）`,
        )
        return resource
      })
      sendMutation(res, database, req.userId, result)
    }),
  )

  app.post(
    '/api/admin/submissions/:id/reject',
    requireAdmin,
    route((req, res) => {
      const reason = requireText(req.body?.reason, '驳回理由', 300)
      const result = withState((state) => {
        const submission = state.submissions.find((item) => item.id === req.params.id)
        if (!submission) throw new HttpError(404, '投稿不存在。')
        if (submission.status !== 'pending') return false
        submission.status = 'rejected'
        submission.rejectReason = reason
        recordLog(state, req.userId, '驳回投稿', submission.name, `理由：${reason}`)
        return true
      })
      sendMutation(res, database, req.userId, result)
    }),
  )

  app.post(
    '/api/reports',
    requireAuth,
    route((req, res) => {
      const body = req.body ?? {}
      const created = withState((state) => {
        const reporter = state.users.find((item) => item.id === req.userId)
        if (!reporter) throw new HttpError(404, '当前用户不存在。')
        const targetType = body.targetType
        if (!['resource', 'post'].includes(targetType)) throw new HttpError(400, '举报对象不正确。')
        const targetId = requireText(body.targetId, '举报对象', 120)
        const reason = requireText(body.reason, '举报原因', 500)
        let targetName = ''
        if (targetType === 'resource') {
          const resource = state.resources.find((item) => item.id === targetId)
          if (!resource) throw new HttpError(404, '资源不存在。')
          targetName = resource.name
        } else {
          const post = state.posts.find((item) => item.id === targetId)
          if (!post) throw new HttpError(404, '帖子不存在。')
          if (post.status !== 'published' && roleOfUser(req.userId) !== 'admin') {
            throw new HttpError(404, '帖子不存在。')
          }
          targetName = post.title
          post.reportCount += 1
        }
        const report = {
          id: newId('rep'),
          targetType,
          targetId,
          targetName,
          reason,
          reporterId: reporter.id,
          reporterName: reporter.name,
          createdAt: nowIso(),
          status: 'open',
        }
        state.reports.unshift(report)
        return report
      })
      sendMutation(res, database, req.userId, created)
    }),
  )

  app.post(
    '/api/admin/reports/:id/resolve',
    requireAdmin,
    route((req, res) => {
      const decision = req.body?.decision
      if (!['confirmed', 'dismissed'].includes(decision))
        throw new HttpError(400, '处理结果不正确。')
      const result = withState((state) => {
        const report = state.reports.find((item) => item.id === req.params.id)
        if (!report) throw new HttpError(404, '报告不存在。')
        if (report.status !== 'open') return false
        report.status = decision
        if (decision === 'confirmed') {
          if (report.targetType === 'post') {
            const post = state.posts.find((item) => item.id === report.targetId)
            if (post && post.status !== 'hidden') post.status = 'hidden'
            recordLog(
              state,
              req.userId,
              '确认并隐藏帖子',
              report.targetName,
              `根据举报 ${report.id}：${report.reason}`,
            )
          } else {
            const resource = state.resources.find((item) => item.id === report.targetId)
            if (resource) resource.status = '疑似失效'
            recordLog(
              state,
              req.userId,
              '确认失效',
              report.targetName,
              `根据报告 ${report.id}：${report.reason}`,
            )
          }
        } else {
          recordLog(state, req.userId, '忽略报告', report.targetName, `报告 ${report.id} 未确认`)
        }
        return true
      })
      sendMutation(res, database, req.userId, result)
    }),
  )

  app.post(
    '/api/posts',
    requireAuth,
    route((req, res) => {
      const body = req.body ?? {}
      const created = withState((state) => {
        const author = state.users.find((item) => item.id === req.userId)
        if (!author) throw new HttpError(404, '当前用户不存在。')
        const category = body.category
        if (!POST_CATEGORIES.has(category)) throw new HttpError(400, '帖子分类不正确。')
        if (category === 'alert' && roleOfUser(req.userId) !== 'admin') {
          throw new HttpError(403, '只有管理员可以发布重大提醒。')
        }
        const title = requireText(body.title, '标题', 120)
        const content = requireText(body.content, '正文', 8000)
        const images = imageList(body.images)
        let sourceUrl
        let sourceDate
        if (category === 'alert' || category === 'news') {
          sourceUrl = validUrl(body.sourceUrl, '来源链接')
          sourceDate = optionalText(body.sourceDate, '来源日期', 20)
          if (category === 'news' && !sourceDate)
            throw new HttpError(400, '发布资讯请填写来源日期。')
        } else {
          sourceUrl = optionalText(body.sourceUrl, '来源链接', 500) || undefined
          sourceDate = optionalText(body.sourceDate, '来源日期', 20) || undefined
        }
        let resourceId
        if (body.resourceId !== undefined && body.resourceId !== null && body.resourceId !== '') {
          resourceId = requireText(body.resourceId, '关联资源', 120)
          if (!state.resources.some((item) => item.id === resourceId))
            throw new HttpError(400, '关联资源不存在。')
        }
        const post = {
          id: newId('p'),
          category,
          title,
          content,
          authorId: author.id,
          authorName: author.name,
          createdAt: nowIso(),
          replies: [],
          status: 'published',
          reportCount: 0,
          views: 0,
          images,
          ...(resourceId ? { resourceId } : {}),
          ...(sourceUrl ? { sourceUrl } : {}),
          ...(sourceDate ? { sourceDate } : {}),
        }
        state.posts.unshift(post)
        if (category === 'alert')
          recordLog(state, req.userId, '发布重大提醒', post.title, '管理员发布，附来源')
        return post
      })
      sendMutation(res, database, req.userId, created)
    }),
  )

  app.post(
    '/api/posts/:id/view',
    route((req, res) => {
      const result = withState((state) => {
        const post = state.posts.find((item) => item.id === req.params.id)
        if (!post) throw new HttpError(404, '帖子不存在。')
        if (post.status !== 'published') return false
        post.views += 1
        return true
      })
      sendMutation(res, database, req.userId, result)
    }),
  )

  app.post(
    '/api/posts/:id/replies',
    requireAuth,
    route((req, res) => {
      const content = requireText(req.body?.content, '回复内容', 2000)
      const created = withState((state) => {
        const author = state.users.find((item) => item.id === req.userId)
        if (!author) throw new HttpError(404, '当前用户不存在。')
        const post = state.posts.find((item) => item.id === req.params.id)
        if (!post || (post.status !== 'published' && roleOfUser(req.userId) !== 'admin')) {
          throw new HttpError(404, '帖子不存在。')
        }
        const reply = {
          id: newId('rp'),
          authorId: author.id,
          authorName: author.name,
          content,
          createdAt: nowIso(),
        }
        post.replies.push(reply)
        return reply
      })
      sendMutation(res, database, req.userId, created)
    }),
  )

  app.post(
    '/api/admin/posts/:id/visibility/toggle',
    requireAdmin,
    route((req, res) => {
      const result = withState((state) => {
        const post = state.posts.find((item) => item.id === req.params.id)
        if (!post) throw new HttpError(404, '帖子不存在。')
        post.status = post.status === 'published' ? 'hidden' : 'published'
        recordLog(
          state,
          req.userId,
          post.status === 'hidden' ? '隐藏帖子' : '恢复帖子',
          post.title,
          `帖子 ${post.id}`,
        )
        return post.status
      })
      sendMutation(res, database, req.userId, result)
    }),
  )

  app.patch(
    '/api/admin/resources/:id/status',
    requireAdmin,
    route((req, res) => {
      const status = req.body?.status
      if (!RESOURCE_STATUS.has(status)) throw new HttpError(400, '资源状态不正确。')
      const result = withState((state) => {
        const resource = state.resources.find((item) => item.id === req.params.id)
        if (!resource) throw new HttpError(404, '资源不存在。')
        resource.status = status
        recordLog(state, req.userId, '修改核验状态', resource.name, `状态改为「${status}」`)
        return true
      })
      sendMutation(res, database, req.userId, result)
    }),
  )

  app.use('/api', (req, res) => {
    res.status(404).json({ error: '接口不存在。' })
  })

  const distDir = path.resolve(__dirname, '..', 'dist')
  if (fs.existsSync(path.join(distDir, 'index.html'))) {
    app.use(express.static(distDir, { index: false }))
    app.use((req, res, next) => {
      if (req.method !== 'GET') return next()
      res.sendFile(path.join(distDir, 'index.html'))
    })
  }

  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error)
    if (error instanceof HttpError) return res.status(error.status).json({ error: error.message })
    if (error?.type === 'entity.parse.failed') {
      return res.status(400).json({ error: '请求内容不是有效的 JSON。' })
    }
    console.error(error)
    res.status(500).json({ error: '服务器内部错误，请稍后再试。' })
  })

  return { app, database, close: () => db.close() }
}
