import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createApp } from './app.js'

let server
let base
let closeDatabase
let alice
let aliceCookie
let adminCookie

const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'admin'
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123456'

test.before(async () => {
  const created = createApp({ dbPath: ':memory:' })
  server = created.app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  base = `http://127.0.0.1:${server.address().port}`
  closeDatabase = created.close

  const registered = await request('POST', '/api/auth/register', {
    body: {
      username: 'alice_test',
      password: 'secret123',
      name: '测试用户',
    },
  })
  assert.equal(registered.response.status, 200)
  alice = registered.data.user
  aliceCookie = registered.cookie

  const admin = await request('POST', '/api/auth/login', {
    body: { username: ADMIN_USERNAME, password: ADMIN_PASSWORD },
  })
  assert.equal(admin.response.status, 200)
  adminCookie = admin.cookie
})

test.after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()))
  })
  closeDatabase()
})

async function request(method, path, options = {}) {
  const headers = { ...(options.headers ?? {}) }
  if (options.cookie) headers.cookie = options.cookie
  if (options.body !== undefined) headers['content-type'] = 'application/json'
  const response = await fetch(base + path, {
    method,
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  })
  const text = await response.text()
  const setCookie = response.headers.get('set-cookie')
  return {
    response,
    data: text ? JSON.parse(text) : null,
    cookie: setCookie ? setCookie.split(';')[0] : undefined,
  }
}

test('health endpoint reports seeded data and bootstrap is public', async () => {
  const health = await request('GET', '/api/health')
  assert.equal(health.response.status, 200)
  assert.equal(health.data.ok, true)
  assert.equal(health.data.counts.resources, 32)

  const bootstrap = await request('GET', '/api/bootstrap')
  assert.equal(bootstrap.response.status, 200)
  assert.equal(bootstrap.data.state.currentUserId, null)
  assert.equal(bootstrap.data.state.role, 'user')
})

test('guests can browse public data but must log in to interact', async () => {
  const bootstrap = await request('GET', '/api/bootstrap')
  assert.equal(bootstrap.response.status, 200)
  const state = bootstrap.data.state
  assert.equal(state.currentUserId, null)
  assert.ok(state.posts.every((post) => post.status === 'published'))
  assert.equal(state.logs.length, 0)

  const postId = state.posts[0].id
  const view = await request('POST', `/api/posts/${postId}/view`)
  assert.equal(view.response.status, 200)

  const reply = await request('POST', `/api/posts/${postId}/replies`, {
    body: { content: '访客回复应被拒绝。' },
  })
  assert.equal(reply.response.status, 401)

  const favorite = await request('POST', `/api/favorites/${state.resources[0].id}/toggle`)
  assert.equal(favorite.response.status, 401)

  const feedback = await request('POST', '/api/feedback', {
    body: { category: 'bug', content: '访客提交反馈应被拒绝。' },
  })
  assert.equal(feedback.response.status, 401)
})

test('registration, login, cookies and duplicate usernames work', async () => {
  const bob = await request('POST', '/api/auth/register', {
    body: { username: 'bob_test', password: 'secret123', name: '第二位用户' },
  })
  assert.equal(bob.response.status, 200)
  assert.ok(bob.cookie, 'registration should set a session cookie')
  assert.equal(bob.data.user.role, 'user')
  assert.equal(bob.data.state.currentUserId, bob.data.user.id)

  const me = await request('GET', '/api/auth/me', { cookie: bob.cookie })
  assert.equal(me.data.user.name, '第二位用户')

  const duplicate = await request('POST', '/api/auth/register', {
    body: { username: 'BOB_TEST', password: 'secret123', name: '重复' },
  })
  assert.equal(duplicate.response.status, 409)

  const wrong = await request('POST', '/api/auth/login', {
    body: { username: 'bob_test', password: 'wrong-pass' },
  })
  assert.equal(wrong.response.status, 401)

  const login = await request('POST', '/api/auth/login', {
    body: { username: 'bob_test', password: 'secret123' },
  })
  assert.equal(login.response.status, 200)
  assert.ok(login.cookie)
  assert.equal(login.data.user.name, '第二位用户')

  const logout = await request('POST', '/api/auth/logout', { cookie: login.cookie })
  assert.equal(logout.response.status, 200)
  const afterLogout = await request('GET', '/api/bootstrap', { cookie: login.cookie })
  assert.equal(afterLogout.response.status, 200)
  assert.equal(afterLogout.data.state.currentUserId, null)
  const meAfterLogout = await request('GET', '/api/auth/me', { cookie: login.cookie })
  assert.equal(meAfterLogout.response.status, 200)
  assert.equal(meAfterLogout.data.user, null)
})

test('registered user sees public data and cannot call admin APIs', async () => {
  const bootstrap = await request('GET', '/api/bootstrap', { cookie: aliceCookie })
  assert.equal(bootstrap.response.status, 200)
  assert.equal(bootstrap.data.state.role, 'user')
  assert.equal(bootstrap.data.state.logs.length, 0)
  assert.ok(bootstrap.data.state.posts.every((post) => post.status === 'published'))
  assert.equal(
    bootstrap.data.state.users.some((user) => user.id === 'u_demo'),
    false,
  )

  const forbidden = await request('POST', '/api/admin/submissions/sub_seed_1/approve', {
    cookie: aliceCookie,
  })
  assert.equal(forbidden.response.status, 403)
})

test('site feedback can be submitted by a user and resolved by an admin', async () => {
  const created = await request('POST', '/api/feedback', {
    cookie: aliceCookie,
    body: {
      category: 'bug',
      content: '搜索框在手机上被顶部横幅遮挡，希望修复。',
      pagePath: '/models',
      contact: 'demo@example.com',
    },
  })
  assert.equal(created.response.status, 200)
  const feedbackId = created.data.result.id
  assert.equal(created.data.result.status, 'open')

  const userBootstrap = await request('GET', '/api/bootstrap', { cookie: aliceCookie })
  assert.ok(userBootstrap.data.state.feedback.some((item) => item.id === feedbackId))

  const denied = await request('POST', `/api/admin/feedback/${feedbackId}/resolve`, {
    cookie: aliceCookie,
    body: { decision: 'resolved' },
  })
  assert.equal(denied.response.status, 403)

  const adminBootstrap = await request('GET', '/api/bootstrap', { cookie: adminCookie })
  assert.ok(adminBootstrap.data.state.feedback.some((item) => item.id === feedbackId))

  const resolved = await request('POST', `/api/admin/feedback/${feedbackId}/resolve`, {
    cookie: adminCookie,
    body: { decision: 'resolved' },
  })
  assert.equal(resolved.response.status, 200)
  assert.equal(resolved.data.result, true)
  assert.equal(
    resolved.data.state.feedback.find((item) => item.id === feedbackId).status,
    'resolved',
  )

  const userAfter = await request('GET', '/api/bootstrap', { cookie: aliceCookie })
  assert.equal(
    userAfter.data.state.feedback.find((item) => item.id === feedbackId).status,
    'resolved',
  )
})

test('resource submission waits for admin approval before entering the directory', async () => {
  const created = await request('POST', '/api/submissions', {
    cookie: aliceCookie,
    body: {
      kind: 'tool',
      name: '自动化测试工具',
      provider: '测试实验室',
      category: '测试工具',
      summary: '用于验证投稿审核流程的测试工具。',
      description: '仅用于 API 自动化测试。',
      officialUrl: 'https://example.com/tool',
      pricing: '免费',
      priceNote: '以官网为准',
      tags: ['测试'],
      scenarios: ['测试'],
      sourceName: '自动化测试',
      sourceUrl: 'https://example.com/source',
    },
  })
  assert.equal(created.response.status, 200)
  const submissionId = created.data.result.id

  const denied = await request('POST', `/api/admin/submissions/${submissionId}/approve`, {
    cookie: aliceCookie,
  })
  assert.equal(denied.response.status, 403)

  const approved = await request('POST', `/api/admin/submissions/${submissionId}/approve`, {
    cookie: adminCookie,
  })
  assert.equal(approved.response.status, 200)
  assert.equal(approved.data.result.name, '自动化测试工具')
  assert.ok(approved.data.state.resources.some((resource) => resource.name === '自动化测试工具'))
  assert.equal(
    approved.data.state.submissions.find((item) => item.id === submissionId).status,
    'approved',
  )
})

test('posts, images, replies and post reports work end to end', async () => {
  const created = await request('POST', '/api/posts', {
    cookie: aliceCookie,
    body: {
      category: 'discussion',
      title: '自动化测试帖子',
      content: '这是一个用于验证社区帖子、图片、回复和举报流程的帖子。',
      images: ['data:image/png;base64,iVBORw0KGgo='],
    },
  })
  assert.equal(created.response.status, 200)
  const postId = created.data.result.id
  assert.equal(created.data.result.images.length, 1)
  assert.equal(created.data.result.authorId, alice.id)

  const deniedAlert = await request('POST', '/api/posts', {
    cookie: aliceCookie,
    body: {
      category: 'alert',
      title: '普通用户不能发布的提醒',
      content: '普通用户不能发布重大提醒。',
      sourceUrl: 'https://example.com/source',
    },
  })
  assert.equal(deniedAlert.response.status, 403)

  const reply = await request('POST', `/api/posts/${postId}/replies`, {
    cookie: aliceCookie,
    body: { content: '这是一条自动化测试回复。' },
  })
  assert.equal(reply.response.status, 200)
  assert.equal(reply.data.result.authorId, alice.id)
  assert.equal(reply.data.result.authorName, '测试用户')

  const report = await request('POST', '/api/reports', {
    cookie: aliceCookie,
    body: {
      targetType: 'post',
      targetId: postId,
      reason: '测试举报：内容与主题无关。',
    },
  })
  assert.equal(report.response.status, 200)
  const reportId = report.data.result.id

  const adminBootstrap = await request('GET', '/api/bootstrap', { cookie: adminCookie })
  assert.equal(adminBootstrap.data.state.posts.find((post) => post.id === postId).reportCount, 1)

  const resolved = await request('POST', `/api/admin/reports/${reportId}/resolve`, {
    cookie: adminCookie,
    body: { decision: 'confirmed' },
  })
  assert.equal(resolved.response.status, 200)
  assert.equal(resolved.data.result, true)
  assert.equal(resolved.data.state.posts.find((post) => post.id === postId).status, 'hidden')

  const userAfter = await request('GET', '/api/bootstrap', { cookie: aliceCookie })
  assert.ok(!userAfter.data.state.posts.some((post) => post.id === postId))

  const toggled = await request('POST', `/api/admin/posts/${postId}/visibility/toggle`, {
    cookie: adminCookie,
  })
  assert.equal(toggled.response.status, 200)
  assert.equal(toggled.data.result, 'published')
})

test('settings can be saved and reset', async () => {
  const saved = await request('PATCH', '/api/me/profile', {
    cookie: aliceCookie,
    body: {
      settings: {
        weeklyDigest: true,
        defaultSort: 'name',
        defaultScenario: '编程',
      },
    },
  })
  assert.equal(saved.response.status, 200)
  assert.equal(saved.data.result.saved, true)
  assert.equal(
    saved.data.state.users.find((user) => user.id === alice.id).settings.defaultSort,
    'name',
  )

  const reset = await request('POST', '/api/me/settings/reset', { cookie: aliceCookie })
  assert.equal(reset.response.status, 200)
  assert.equal(reset.data.result, true)
  assert.equal(
    reset.data.state.users.find((user) => user.id === alice.id).settings.defaultSort,
    'recommended',
  )
})
