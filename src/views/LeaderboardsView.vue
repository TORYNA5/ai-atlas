<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useAppStore } from '../stores/useAppStore'

const store = useAppStore()

const activeId = ref(store.state.leaderboards[0]?.id ?? '')
const activeBoard = computed(
  () =>
    store.state.leaderboards.find((board) => board.id === activeId.value) ??
    store.state.leaderboards[0],
)
</script>

<template>
  <section>
    <div class="page-head">
      <div class="eyebrow">排行榜</div>
      <h1>AI 榜单快照</h1>
      <p>第三方公开榜单的站内快照，排名可能延迟，以原站为准。</p>
    </div>

    <div class="form-message info" style="margin-bottom: 18px">
      快照不是实时数据，本站不提供 API 中转、账号共享或代充。
    </div>

    <div v-if="store.state.leaderboards.length" class="tabs" role="tablist" aria-label="榜单切换">
      <button
        v-for="board in store.state.leaderboards"
        :key="board.id"
        class="tab"
        :class="{ active: activeId === board.id }"
        type="button"
        role="tab"
        :aria-selected="activeId === board.id"
        @click="activeId = board.id"
      >
        {{ board.name }}
      </button>
    </div>

    <div v-if="activeBoard" class="card card-pad">
      <div class="detail-head" style="margin-bottom: 10px">
        <div>
          <h2 style="margin-bottom: 4px; font-size: 21px">{{ activeBoard.name }}</h2>
          <p class="quick-note" style="margin-top: 0">
            {{ activeBoard.metric }} · {{ activeBoard.sourceName }} · 快照
            {{ activeBoard.snapshotDate }}
          </p>
          <div class="meta-row">
            <span class="badge badge-warn">可能延迟</span>
            <span class="badge badge-gray">站内快照</span>
          </div>
        </div>
        <div class="detail-actions">
          <a
            class="btn btn-primary"
            :href="activeBoard.url"
            target="_blank"
            rel="noopener noreferrer"
          >
            查看原站 ↗
          </a>
          <a
            v-if="activeBoard.backupUrl"
            class="btn"
            :href="activeBoard.backupUrl"
            target="_blank"
            rel="noopener noreferrer"
          >
            {{ activeBoard.backupLabel || '备用入口' }} ↗
          </a>
        </div>
      </div>

      <p class="prose">{{ activeBoard.note }}</p>

      <div class="table-wrap" style="margin-top: 14px">
        <table class="table">
          <thead>
            <tr>
              <th>排名</th>
              <th>模型</th>
              <th>厂商</th>
              <th>指标</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="entry in activeBoard.entries" :key="entry.rank">
              <td>
                <strong>#{{ entry.rank }}</strong>
              </td>
              <td>{{ entry.model }}</td>
              <td>{{ entry.maker }}</td>
              <td>
                <strong>{{ entry.score }}</strong>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <section class="section">
      <div class="section-head">
        <div>
          <h2 class="section-title">来源与口径</h2>
          <p class="section-sub">不同榜单口径不同，评测榜不等于真实使用量。</p>
        </div>
        <RouterLink class="btn btn-sm" to="/community?category=news">相关资讯 →</RouterLink>
      </div>
      <div class="grid grid-2">
        <div
          v-for="source in store.state.leaderboardSources"
          :key="source.id"
          class="card card-pad"
        >
          <div class="meta-row" style="margin-bottom: 7px">
            <span class="badge badge-blue">外部来源</span>
            <span v-if="source.backupUrl" class="badge badge-gray">有备用入口</span>
          </div>
          <h3 style="font-size: 17px; margin-bottom: 5px">{{ source.name }}</h3>
          <p class="prose" style="font-size: 13.5px">{{ source.note }}</p>
          <div class="form-actions">
            <a :href="source.url" target="_blank" rel="noopener noreferrer">原站榜单 ↗</a>
            <a
              v-if="source.backupUrl"
              :href="source.backupUrl"
              target="_blank"
              rel="noopener noreferrer"
            >
              {{ source.backupLabel || '备用入口' }} ↗
            </a>
          </div>
        </div>
      </div>
    </section>
  </section>
</template>
