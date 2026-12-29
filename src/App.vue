<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import AppHeader from './components/AppHeader.vue'
import AuthScreen from './components/AuthScreen.vue'
import { useAppStore } from './stores/useAppStore'
import { formatDateTime } from './lib/labels'

const store = useAppStore()
const route = useRoute()
const isAdminArea = computed(() => route.path.startsWith('/admin'))

const alerts = computed(() =>
  store.state.posts
    .filter((post) => post.status === 'published' && post.category === 'alert')
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
)
const showAlertModal = ref(false)
const alertChecked = ref(false)
const muteToday = ref(false)

watch(
  [() => store.ready.value, alerts, () => route.path],
  ([ready, list, path]) => {
    if (!ready) {
      showAlertModal.value = false
      return
    }
    if (path.startsWith('/admin')) {
      showAlertModal.value = false
      return
    }
    if (alertChecked.value) return
    alertChecked.value = true
    showAlertModal.value = list.length > 0 && !store.alertMutedToday.value
  },
  { immediate: true },
)

function closeAlertModal() {
  if (muteToday.value) store.muteAlertsToday()
  showAlertModal.value = false
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && showAlertModal.value) closeAlertModal()
}

function reloadPage() {
  window.location.reload()
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <div v-if="store.bootError.value" class="auth-screen">
    <section class="card card-pad auth-card">
      <strong>无法连接服务</strong>
      <p class="quick-note" style="margin-top: 8px">{{ store.bootError.value }}</p>
      <button class="btn btn-primary" type="button" style="margin-top: 14px" @click="reloadPage">
        重试
      </button>
    </section>
  </div>

  <div v-else-if="!store.ready.value" class="auth-screen">
    <section class="card card-pad auth-card">
      <p class="quick-note" style="margin: 0">正在加载…</p>
    </section>
  </div>

  <template v-else>
    <AppHeader v-if="!isAdminArea" />

    <main :class="{ 'admin-route': isAdminArea }">
      <RouterView v-if="isAdminArea" />
      <div v-else class="container">
        <RouterView />
      </div>
    </main>

    <footer v-if="!isAdminArea" class="site-footer">
      <div class="container footer-inner">
        <p>AI Atlas · 模型、工具与社区</p>
        <div class="footer-links">
          <RouterLink to="/models">模型库</RouterLink>
          <RouterLink :to="{ path: '/community', query: { tab: 'docs' } }">帮助文档</RouterLink>
          <RouterLink to="/community">社区</RouterLink>
        </div>
      </div>
    </footer>

    <AuthScreen v-if="store.authOpen.value" />

    <Teleport to="body">
      <div
        v-if="showAlertModal"
        class="modal-backdrop"
        role="presentation"
        @click.self="closeAlertModal"
      >
        <section
          class="modal-card alert-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="alert-modal-title"
        >
          <div class="modal-head">
            <div>
              <div class="eyebrow">重大提醒</div>
              <h2 id="alert-modal-title">请先看这些提醒</h2>
            </div>
            <button
              class="modal-close"
              type="button"
              aria-label="关闭重大提醒"
              @click="closeAlertModal"
            >
              ×
            </button>
          </div>

          <div class="alert-modal-list">
            <RouterLink
              v-for="post in alerts"
              :key="post.id"
              class="alert-modal-item"
              :to="`/community/${post.id}`"
              @click="closeAlertModal"
            >
              <span class="badge badge-warn">重大提醒</span>
              <h3>{{ post.title }}</h3>
              <p v-if="post.content" class="alert-modal-summary">{{ post.content }}</p>
              <div class="post-meta">
                <span>{{ post.authorName }}</span>
                <span>{{ formatDateTime(post.createdAt) }}</span>
                <span>查看详情 →</span>
              </div>
            </RouterLink>
          </div>

          <div class="alert-modal-actions">
            <label class="alert-mute">
              <input v-model="muteToday" type="checkbox" />
              今日不再提醒
            </label>
            <button class="btn" type="button" @click="closeAlertModal">知道了</button>
          </div>
        </section>
      </div>
    </Teleport>
  </template>
</template>
