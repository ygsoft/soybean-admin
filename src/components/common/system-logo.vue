<script setup lang="ts">
defineOptions({ name: 'SystemLogo' });
</script>

<template>
  <!-- 系统 Logo：mdi:view-dashboard，颜色取主题色渐变，切换主题色 / 暗色模式会跟着变 -->
  <div class="app-logo">
    <svg width="100%" height="100%" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="SystemLogoGradient" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="var(--logo-color-400)" />
          <stop offset="1" stop-color="var(--logo-color-700)" />
        </linearGradient>
      </defs>
      <path fill="url(#SystemLogoGradient)" d="M13 3v6h8V3m-8 18h8V11h-8M3 21h8v-6H3m0-2h8V3H3z" />
    </svg>
  </div>
</template>

<style scoped>
.app-logo {
  --logo-color-400: rgb(var(--primary-400-color));
  --logo-color-700: rgb(var(--primary-700-color));
}
</style>
