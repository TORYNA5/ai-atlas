<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<template>
  <section class="not-found">
    <strong>404</strong>
    <h1>这张地图上暂时没有这个位置</h1>
    <p>链接可能输错了，或者页面已经被移动。</p>
    <div class="form-actions" style="justify-content: center">
      <RouterLink class="btn btn-primary" to="/">回到首页</RouterLink>
      <RouterLink class="btn" to="/models">浏览资源库</RouterLink>
    </div>
  </section>
</template>
