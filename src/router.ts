import { createRouter, createWebHistory } from 'vue-router'
import HomeView from './views/HomeView.vue'
import ModelsView from './views/ModelsView.vue'
import AccessView from './views/AccessView.vue'
import AccessDetailView from './views/AccessDetailView.vue'
import ModelDetailView from './views/ModelDetailView.vue'
import DocDetailView from './views/DocDetailView.vue'
import CommunityView from './views/CommunityView.vue'
import CommunityPostView from './views/CommunityPostView.vue'
import PostComposerView from './views/PostComposerView.vue'
import SubmitView from './views/SubmitView.vue'
import UserProfileView from './views/UserProfileView.vue'
import LeaderboardsView from './views/LeaderboardsView.vue'
import CompareView from './views/CompareView.vue'
import AdminView from './views/AdminView.vue'
import NotFoundView from './views/NotFoundView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.path === from.path) return false
    return { top: 0 }
  },
  routes: [
    { path: '/', name: 'home', component: HomeView, meta: { title: '首页' } },
    { path: '/models', name: 'models', component: ModelsView, meta: { title: '模型库' } },
    {
      path: '/access',
      alias: '/relay',
      name: 'access',
      component: AccessView,
      meta: { title: '国内中转' },
    },
    {
      path: '/access/:id',
      name: 'access-detail',
      component: AccessDetailView,
      meta: { title: '中转详情' },
    },
    {
      path: '/models/:id',
      name: 'model-detail',
      component: ModelDetailView,
      meta: { title: '资源详情' },
    },
    { path: '/compare', name: 'compare', component: CompareView, meta: { title: '资源对比' } },
    {
      path: '/leaderboards',
      name: 'leaderboards',
      component: LeaderboardsView,
      meta: { title: '排行榜' },
    },
    {
      path: '/docs',
      name: 'docs',
      redirect: { path: '/community', query: { tab: 'docs' } },
      meta: { title: '帮助文档' },
    },
    { path: '/docs/:id', name: 'doc-detail', component: DocDetailView, meta: { title: '文档' } },
    { path: '/community', name: 'community', component: CommunityView, meta: { title: '社区' } },
    {
      path: '/community/new',
      name: 'post-composer',
      component: PostComposerView,
      meta: { title: '发帖' },
    },
    {
      path: '/community/:id',
      name: 'post-detail',
      component: CommunityPostView,
      meta: { title: '帖子' },
    },
    {
      path: '/users/:id',
      name: 'user-profile',
      component: UserProfileView,
      meta: { title: '用户主页' },
    },
    { path: '/submit', name: 'submit', component: SubmitView, meta: { title: '提交资源' } },
    { path: '/me', name: 'me', component: UserProfileView, meta: { title: '我的主页' } },
    { path: '/admin', name: 'admin', component: AdminView, meta: { title: '管理' } },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: NotFoundView },
  ],
})

router.afterEach((to) => {
  const title = typeof to.meta.title === 'string' ? to.meta.title : ''
  document.title = title ? `${title} · AI Atlas` : 'AI Atlas · AI 资源地图'
})

export default router
