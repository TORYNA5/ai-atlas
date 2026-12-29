<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAppStore } from '../stores/useAppStore'

const store = useAppStore()
const route = useRoute()
const router = useRouter()

const mode = ref<'login' | 'register'>('login')
const username = ref('')
const password = ref('')
const name = ref('')
const error = ref('')
const submitting = ref(false)

function switchMode(next: 'login' | 'register') {
  mode.value = next
  error.value = ''
}

async function submit() {
  error.value = ''
  if (!username.value.trim() || !password.value) {
    error.value = '请填写用户名和密码。'
    return
  }
  if (mode.value === 'register' && !name.value.trim()) {
    error.value = '请填写昵称。'
    return
  }
  submitting.value = true
  try {
    if (mode.value === 'login') {
      await store.login(username.value.trim(), password.value)
      if (store.state.role === 'admin' && route.path !== '/admin') {
        await router.push('/admin')
      }
    } else {
      await store.register({
        username: username.value.trim(),
        password: password.value,
        name: name.value.trim(),
      })
    }
  } catch (err) {
    error.value = err instanceof Error && err.message ? err.message : '提交失败，请稍后再试。'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <Teleport to="body">
    <div class="modal-backdrop" role="presentation" @click.self="store.closeAuth()">
      <section
        class="modal-card auth-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-title"
      >
        <div class="modal-head">
          <div class="brand auth-brand">
            <span class="brand-mark">AI</span>
            <span>
              Atlas
              <small>AI 资源地图</small>
            </span>
          </div>
          <button
            class="modal-close"
            type="button"
            aria-label="关闭登录"
            @click="store.closeAuth()"
          >
            ×
          </button>
        </div>

        <div class="eyebrow" style="margin-top: 12px">
          {{ mode === 'login' ? '欢迎回来' : '加入社区' }}
        </div>
        <h1 id="auth-title" class="auth-title">
          {{ mode === 'login' ? '登录 AI Atlas' : '创建账号' }}
        </h1>
        <p v-if="store.authReason.value" class="quick-note auth-reason">
          {{ store.authReason.value }}
        </p>

        <div class="tabs" role="tablist" aria-label="登录或注册" style="margin-top: 16px">
          <button
            class="tab"
            :class="{ active: mode === 'login' }"
            type="button"
            @click="switchMode('login')"
          >
            登录
          </button>
          <button
            class="tab"
            :class="{ active: mode === 'register' }"
            type="button"
            @click="switchMode('register')"
          >
            注册
          </button>
        </div>

        <form style="margin-top: 14px" @submit.prevent="submit">
          <div v-if="mode === 'register'" class="field">
            <label for="auth-name">昵称</label>
            <input
              id="auth-name"
              v-model="name"
              class="input"
              type="text"
              maxlength="20"
              autocomplete="nickname"
              placeholder="社区里显示的名字"
            />
          </div>
          <div class="field">
            <label for="auth-username">用户名</label>
            <input
              id="auth-username"
              v-model="username"
              class="input"
              type="text"
              maxlength="20"
              autocomplete="username"
              placeholder="3–20 位字母、数字或下划线"
            />
          </div>
          <div class="field">
            <label for="auth-password">密码</label>
            <input
              id="auth-password"
              v-model="password"
              class="input"
              type="password"
              :autocomplete="mode === 'login' ? 'current-password' : 'new-password'"
              placeholder="至少 6 位"
            />
          </div>
          <div v-if="error" class="form-message error" role="alert">{{ error }}</div>
          <button
            class="btn btn-primary btn-block"
            type="submit"
            :disabled="submitting"
            style="margin-top: 10px"
          >
            {{ submitting ? '请稍候…' : mode === 'login' ? '登录' : '注册并登录' }}
          </button>
        </form>
      </section>
    </div>
  </Teleport>
</template>
