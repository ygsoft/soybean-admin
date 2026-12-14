<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { $t } from '@/locales';
import { useAuthStore } from '@/store/modules/auth';

defineOptions({ name: 'ImpersonateBar' });

const authStore = useAuthStore();
const now = ref(Date.now());
let timer: ReturnType<typeof setInterval> | null = null;

onMounted(() => {
  timer = setInterval(() => (now.value = Date.now()), 30_000);
});
onUnmounted(() => timer && clearInterval(timer));

const visible = computed(() => Boolean(authStore.userInfo.impersonatorName));
const target = computed(() => {
  const u = authStore.userInfo;
  return u.nickName ? `${u.userName}（${u.nickName}）` : u.userName;
});
const minutes = computed(() => {
  const at = authStore.userInfo.impersonateExpireAt;
  return at ? Math.max(0, Math.ceil((at - now.value) / 60000)) : null;
});

const exiting = ref(false);
async function exit() {
  exiting.value = true;
  await authStore.exitImpersonate();
  exiting.value = false;
}
</script>

<template>
  <div
    v-if="visible"
    class="fixed left-1/2 top-6px z-9999 flex items-center gap-10px rounded-full bg-#d03050 px-14px py-4px text-13px text-white shadow-lg -translate-x-1/2"
  >
    <icon-mdi-account-switch class="text-16px" />
    <span>
      {{ $t('page.impersonate.bar', { target, by: authStore.userInfo.impersonatorName ?? '' }) }}
      <template v-if="minutes !== null">· {{ $t('page.impersonate.remaining', { minutes }) }}</template>
    </span>
    <NButton size="tiny" round :loading="exiting" @click="exit">{{ $t('page.impersonate.exit') }}</NButton>
  </div>
</template>

<style scoped></style>
