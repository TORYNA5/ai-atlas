<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useAppStore } from '../stores/useAppStore'

const store = useAppStore()
const route = useRoute()
const router = useRouter()
const loggingOut = ref(false)

function isActive(prefix: string) {
  if (prefix === '/') return route.path === '/'
  return route.path === prefix || route.path.startsWith(`${prefix}/`)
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
</script>

<template>
  <header class="site-header">
    <div class="container header-inner">
      <RouterLink to="/" class="brand" aria-label="AI Atlas 首页">
        <span class="brand-mark">AI</span>
        <span>
          Atlas
          <small>AI 资源地图</small>
        </span>
      </RouterLink>

      <nav class="nav" aria-label="主导航">
        <RouterLink to="/" class="nav-link" :class="{ active: isActive('/') }">首页</RouterLink>
        <RouterLink to="/models" class="nav-link" :class="{ active: isActive('/models') }"
          >模型库</RouterLink
        >
        <RouterLink
          to="/access"
          class="nav-link"
          :class="{ active: isActive('/access') || route.path === '/relay' }"
        >
          国内中转
        </RouterLink>
        <RouterLink
          to="/leaderboards"
          class="nav-link"
          :class="{ active: isActive('/leaderboards') }"
          >排行榜</RouterLink
        >
        <RouterLink
          to="/community"
          class="nav-link"
          :class="{ active: isActive('/community') || isActive('/docs') }"
        >
          社区
        </RouterLink>
        <RouterLink to="/submit" class="nav-link" :class="{ active: isActive('/submit') }"
          >提交资源</RouterLink
        >
        <RouterLink to="/me" class="nav-link" :class="{ active: isActive('/me') }">我的</RouterLink>
        <RouterLink
          v-if="store.state.role === 'admin'"
          to="/admin"
          class="nav-link"
          :class="{ active: isActive('/admin') }"
        >
          管理
        </RouterLink>
      </nav>

      <div class="header-actions">
        <template v-if="store.authed.value">
          <RouterLink
            class="user-chip"
            to="/me"
            :title="`查看 ${store.currentUser.value.name} 的主页`"
          >
            <span class="user-dot">{{ store.currentUser.value.name.slice(0, 1) }}</span>
            {{ store.currentUser.value.name }}
          </RouterLink>
          <button class="btn btn-sm" type="button" :disabled="loggingOut" @click="logout">
            {{ loggingOut ? '退出中…' : '退出' }}
          </button>
        </template>
        <button
          v-else
          class="btn btn-primary btn-sm"
          type="button"
          @click="store.openAuth('登录后即可发帖、回复、收藏和关注。')"
        >
          登录 / 注册
        </button>
      </div>
    </div>
  </header>
</template>
