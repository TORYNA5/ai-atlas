<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useAppStore } from '../stores/useAppStore'
import { postCategoryLabels } from '../lib/labels'
import type { PostCategory } from '../types'

const MAX_IMAGES = 4
const EMOJIS = [
  '😀',
  '😂',
  '🤔',
  '😅',
  '😍',
  '😭',
  '👍',
  '👏',
  '🔥',
  '✨',
  '🎉',
  '💪',
  '🙏',
  '👀',
  '🤖',
  '🧠',
  '💡',
  '📌',
  '📝',
  '📚',
  '🧪',
  '⚡',
  '🚀',
  '🛠️',
  '🎨',
  '🎬',
  '🎵',
  '📷',
  '💬',
  '❤️',
  '⭐',
  '✅',
  '❌',
  '❓',
  '❗',
  '💯',
]

const store = useAppStore()
const router = useRouter()

const categories: PostCategory[] = ['discussion', 'review', 'news']
const category = ref<PostCategory>('discussion')
const title = ref('')
const content = ref('')
const sourceUrl = ref('')
const sourceDate = ref('')
const images = ref<string[]>([])
const showEmojis = ref(false)
const error = ref('')
const submitting = ref(false)
const contentEl = ref<HTMLTextAreaElement | null>(null)

function insertEmoji(emoji: string) {
  const el = contentEl.value
  if (!el) {
    content.value += emoji
    return
  }
  const start = el.selectionStart ?? content.value.length
  const end = el.selectionEnd ?? content.value.length
  content.value = content.value.slice(0, start) + emoji + content.value.slice(end)
  requestAnimationFrame(() => {
    el.focus()
    el.setSelectionRange(start + emoji.length, start + emoji.length)
  })
}

function compressImage(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const image = new Image()
      image.onload = () => {
        const maxSide = 1280
        const scale = Math.min(1, maxSide / Math.max(image.width, image.height))
        const width = Math.max(1, Math.round(image.width * scale))
        const height = Math.max(1, Math.round(image.height * scale))
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const context = canvas.getContext('2d')
        if (!context) {
          reject(new Error('浏览器不支持图片处理。'))
          return
        }
        context.fillStyle = '#ffffff'
        context.fillRect(0, 0, width, height)
        context.drawImage(image, 0, 0, width, height)
        resolve(canvas.toDataURL('image/jpeg', 0.78))
      }
      image.onerror = () => reject(new Error('无法读取这张图片。'))
      image.src = String(reader.result)
    }
    reader.onerror = () => reject(new Error('图片读取失败。'))
    reader.readAsDataURL(file)
  })
}

async function onImagesSelected(event: Event) {
  const input = event.target as HTMLInputElement
  const files = Array.from(input.files ?? [])
  input.value = ''
  error.value = ''
  if (!files.length) return
  const remaining = MAX_IMAGES - images.value.length
  if (remaining <= 0) {
    error.value = `最多上传 ${MAX_IMAGES} 张图片。`
    return
  }
  if (files.length > remaining) error.value = `最多上传 ${MAX_IMAGES} 张图片，多余的已忽略。`
  for (const file of files.slice(0, remaining)) {
    if (!file.type.startsWith('image/')) {
      error.value = '只能上传图片文件。'
      continue
    }
    if (file.size > 8 * 1024 * 1024) {
      error.value = `${file.name} 超过 8MB，已跳过。`
      continue
    }
    try {
      images.value.push(await compressImage(file))
    } catch (err) {
      error.value = err instanceof Error ? err.message : '图片处理失败。'
    }
  }
}

function removeImage(index: number) {
  images.value.splice(index, 1)
}

async function submit() {
  error.value = ''
  if (!store.ensureLogin('登录后即可发帖。')) return
  if (!title.value.trim() || !content.value.trim()) {
    error.value = '请填写标题和正文。'
    return
  }
  if (category.value === 'news' && !sourceUrl.value.trim()) {
    error.value = '发布资讯请填写来源链接。'
    return
  }
  if (category.value === 'news' && !sourceDate.value) {
    error.value = '发布资讯请填写来源日期。'
    return
  }
  submitting.value = true
  try {
    const post = await store.addPost({
      category: category.value,
      title: title.value.trim(),
      content: content.value.trim(),
      sourceUrl: sourceUrl.value.trim() || undefined,
      sourceDate: sourceDate.value || undefined,
      images: images.value,
    })
    if (!post) {
      error.value = '发布失败，请检查分类或来源信息。'
      return
    }
    await router.push(`/community/${post.id}`)
  } catch (err) {
    error.value = err instanceof Error && err.message ? err.message : '发布失败，请稍后再试。'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <section>
    <div class="breadcrumb">
      <RouterLink to="/community">社区</RouterLink>
      <span>/</span>
      <span>发帖</span>
    </div>

    <div class="page-head">
      <div class="eyebrow">社区</div>
      <h1>发帖</h1>
      <p>支持图片与表情。</p>
    </div>

    <div v-if="!store.authed.value" class="card card-pad login-prompt" style="max-width: 820px">
      <h2>登录后发帖</h2>
      <p class="quick-note">发帖、图片和表情都会保存到社区。</p>
      <button class="btn btn-primary" type="button" @click="store.openAuth('登录后即可发帖。')">
        登录 / 注册
      </button>
    </div>

    <form v-else class="card card-pad" style="max-width: 820px" @submit.prevent="submit">
      <div class="field">
        <label for="composer-category">分类</label>
        <select id="composer-category" v-model="category" class="select">
          <option v-for="item in categories" :key="item" :value="item">
            {{ postCategoryLabels[item] }}
          </option>
        </select>
      </div>

      <div class="field">
        <label for="composer-title">标题</label>
        <input
          id="composer-title"
          v-model="title"
          class="input"
          type="text"
          maxlength="80"
          placeholder="一句话说清问题或结论"
        />
      </div>

      <div class="field">
        <label for="composer-content">正文</label>
        <textarea
          id="composer-content"
          ref="contentEl"
          v-model="content"
          class="textarea"
          rows="9"
          placeholder="写清你的经验、对比条件或问题"
        ></textarea>
        <div class="form-actions" style="margin-top: 8px">
          <button class="btn btn-sm" type="button" @click="showEmojis = !showEmojis">
            {{ showEmojis ? '收起表情' : '添加表情' }}
          </button>
        </div>
        <div v-if="showEmojis" class="emoji-picker" aria-label="选择表情">
          <button
            v-for="emoji in EMOJIS"
            :key="emoji"
            type="button"
            :aria-label="`插入 ${emoji}`"
            @click="insertEmoji(emoji)"
          >
            {{ emoji }}
          </button>
        </div>
      </div>

      <div class="field">
        <label for="composer-images">图片（最多 4 张）</label>
        <input
          id="composer-images"
          type="file"
          accept="image/*"
          multiple
          @change="onImagesSelected"
        />
        <div class="help">图片在本机压缩后上传到本站。</div>
        <div v-if="images.length" class="image-preview-grid">
          <div v-for="(image, index) in images" :key="index" class="image-preview">
            <img :src="image" alt="待上传图片预览" />
            <button
              class="image-remove"
              type="button"
              aria-label="移除图片"
              @click="removeImage(index)"
            >
              ×
            </button>
          </div>
        </div>
      </div>

      <template v-if="category === 'news'">
        <div class="field">
          <label for="composer-source">来源链接 *</label>
          <input
            id="composer-source"
            v-model="sourceUrl"
            class="input"
            type="url"
            placeholder="https://..."
          />
        </div>
        <div class="field">
          <label for="composer-source-date">来源日期 *</label>
          <input id="composer-source-date" v-model="sourceDate" class="input" type="date" />
        </div>
      </template>

      <div v-if="error" class="form-message error" role="alert">{{ error }}</div>

      <div class="form-actions">
        <button class="btn btn-primary" type="submit" :disabled="submitting">
          {{ submitting ? '发布中…' : '发布帖子' }}
        </button>
        <RouterLink class="btn" to="/community">取消</RouterLink>
      </div>
    </form>
  </section>
</template>
