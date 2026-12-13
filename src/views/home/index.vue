<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import dayjs from 'dayjs';
import { fetchGetMyNotices } from '@/service/api';
import { $t } from '@/locales';
import { useAuthStore } from '@/store/modules/auth';
import { useNotifyStore } from '@/store/modules/notify';

defineOptions({ name: 'Home' });

const router = useRouter();
const authStore = useAuthStore();
const notifyStore = useNotifyStore();

const now = ref(dayjs());

const greeting = computed(() => {
  const h = now.value.hour();
  if (h < 6) return $t('page.welcome.night');
  if (h < 12) return $t('page.welcome.morning');
  if (h < 14) return $t('page.welcome.noon');
  if (h < 18) return $t('page.welcome.afternoon');
  return $t('page.welcome.evening');
});

const displayName = computed(() => authStore.userInfo.nickName || authStore.userInfo.userName);

// ---------------- 未读公告 ----------------
const notices = ref<Api.Notify.MyNotice[]>([]);
const loading = ref(false);

async function loadNotices() {
  loading.value = true;
  const { data, error } = await fetchGetMyNotices({ current: 1, size: 5, onlyUnread: true });
  loading.value = false;
  if (!error) notices.value = data.records;
}

watch(
  () => notifyStore.version,
  () => loadNotices()
);

const detailId = ref<number | null>(null);
const detailShow = ref(false);

function openNotice(id: number) {
  detailId.value = id;
  detailShow.value = true;
}

// ---------------- 常用入口：只显示当前用户有权限的页面 ----------------
interface Shortcut {
  name: string;
  path: string;
  icon: string;
}

const SHORTCUTS: Shortcut[] = [
  { name: 'demo_product', path: '/demo/product', icon: 'carbon:shopping-catalog' },
  { name: 'manage_user', path: '/manage/user', icon: 'ic:round-manage-accounts' },
  { name: 'manage_role', path: '/manage/role', icon: 'carbon:user-role' },
  { name: 'manage_notice', path: '/manage/notice', icon: 'mdi:bullhorn-outline' },
  { name: 'manage_job', path: '/manage/job', icon: 'ic:round-schedule' },
  { name: 'manage_dict', path: '/manage/dict', icon: 'material-symbols:dictionary-outline' },
  { name: 'manage_config', path: '/manage/config', icon: 'material-symbols:settings-applications-outline' },
  { name: 'message', path: '/message', icon: 'mdi:bell-outline' },
  { name: 'user-center', path: '/user-center', icon: 'ph:user-circle' }
];

const shortcuts = computed(() =>
  SHORTCUTS.filter(s => router.hasRoute(s.name)).map(s => ({
    ...s,
    title: $t(`route.${s.name}` as App.I18n.I18nKey)
  }))
);

onMounted(loadNotices);
</script>

<template>
  <NSpace vertical :size="16">
    <NCard :bordered="false" class="card-wrapper">
      <div class="flex items-center gap-16px">
        <NAvatar v-if="authStore.userInfo.avatar" :src="authStore.userInfo.avatar" round :size="64" />
        <div v-else class="size-64px flex-center rounded-full bg-primary/10">
          <icon-ph-user-circle class="text-48px text-primary" />
        </div>
        <div>
          <h3 class="text-20px font-600">{{ greeting }}，{{ displayName }}</h3>
          <p class="mt-4px text-#999">
            {{ now.format('YYYY-MM-DD dddd') }} · {{ $t('page.welcome.unreadSummary', { count: notifyStore.total }) }}
          </p>
        </div>
      </div>
    </NCard>

    <NGrid :x-gap="16" :y-gap="16" responsive="screen" item-responsive>
      <NGi span="24 m:14">
        <NCard :title="$t('page.welcome.unreadNotices')" :bordered="false" size="small" class="card-wrapper h-full">
          <template #header-extra>
            <NButton text type="primary" @click="router.push({ path: '/message', query: { tab: 'notice' } })">
              {{ $t('page.notify.viewAll') }}
            </NButton>
          </template>
          <NSpin :show="loading">
            <NEmpty v-if="!notices.length" :description="$t('page.welcome.noUnread')" class="py-32px" />
            <NList v-else hoverable clickable>
              <NListItem v-for="item in notices" :key="item.id" @click="openNotice(item.id)">
                <div class="flex items-center gap-8px">
                  <NTag v-if="item.top" size="tiny" type="error">{{ $t('page.notify.top') }}</NTag>
                  <DictTag dict="notice_level" :value="item.noticeLevel" size="tiny" />
                  <span class="min-w-0 flex-1 truncate font-500">{{ item.title }}</span>
                  <span class="shrink-0 text-12px text-#999">{{ item.publishTime }}</span>
                </div>
              </NListItem>
            </NList>
          </NSpin>
        </NCard>
      </NGi>
      <NGi span="24 m:10">
        <NCard :title="$t('page.welcome.shortcuts')" :bordered="false" size="small" class="card-wrapper h-full">
          <NGrid :cols="3" :x-gap="12" :y-gap="12">
            <NGi v-for="item in shortcuts" :key="item.name">
              <div
                class="flex-col-center cursor-pointer gap-8px rounded-8px py-16px transition hover:bg-primary/8"
                @click="router.push(item.path)"
              >
                <SvgIcon :icon="item.icon" class="text-28px text-primary" />
                <span class="text-13px">{{ item.title }}</span>
              </div>
            </NGi>
          </NGrid>
        </NCard>
      </NGi>
    </NGrid>
    <NoticeDetail v-model:show="detailShow" :notice-id="detailId" />
  </NSpace>
</template>

<style scoped></style>
