<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import {
  fetchGetMyMessages,
  fetchGetMyNotices,
  fetchReadAllMessages,
  fetchReadAllNotices,
  fetchReadMessage
} from '@/service/api';
import { $t } from '@/locales';
import { useAuthStore } from '@/store/modules/auth';
import { useNotifyStore } from '@/store/modules/notify';
import NotifyPopup from '@/components/custom/notify-popup.vue';

defineOptions({ name: 'NotifyBell' });

const router = useRouter();
const authStore = useAuthStore();
const notifyStore = useNotifyStore();

const show = ref(false);
const tab = ref<'notice' | 'message'>('notice');
const loading = ref(false);
const notices = ref<Api.Notify.MyNotice[]>([]);
const messages = ref<Api.Notify.MyMessage[]>([]);

async function loadLists() {
  loading.value = true;
  const [n, m] = await Promise.all([
    fetchGetMyNotices({ current: 1, size: 6, onlyUnread: null }),
    fetchGetMyMessages({ current: 1, size: 6, read: null, category: null })
  ]);
  loading.value = false;
  if (!n.error) notices.value = n.data.records;
  if (!m.error) messages.value = m.data.records;
}

watch(show, v => {
  if (v) loadLists();
});

watch(
  () => notifyStore.version,
  () => {
    if (show.value) loadLists();
  }
);

// ---------------- notice detail ----------------
const detailId = ref<number | null>(null);
const detailShow = ref(false);

function openNotice(item: Api.Notify.MyNotice) {
  show.value = false;
  detailId.value = item.id;
  detailShow.value = true;
}

async function openMessage(item: Api.Notify.MyMessage) {
  show.value = false;
  if (!item.read) {
    await fetchReadMessage(item.id);
    notifyStore.changed();
  }
  router.push(item.link || { path: '/message', query: { tab: 'message' } });
}

async function readAll() {
  const { error } = tab.value === 'notice' ? await fetchReadAllNotices() : await fetchReadAllMessages();
  if (!error) {
    window.$message?.success($t('page.notify.readAllSuccess'));
    notifyStore.changed();
  }
}

function viewAll() {
  show.value = false;
  router.push({ path: '/message', query: { tab: tab.value } });
}

watch(
  () => authStore.isLogin,
  login => (login ? notifyStore.start() : notifyStore.stop())
);

onMounted(() => notifyStore.start());
onBeforeUnmount(() => notifyStore.stop());
</script>

<template>
  <NPopover v-model:show="show" trigger="click" placement="bottom-end" :show-arrow="false" class="p-0!">
    <template #trigger>
      <NButton quaternary class="h-36px px-10px">
        <NBadge :value="notifyStore.total" :max="99" :show="notifyStore.total > 0">
          <icon-mdi-bell-outline class="text-18px" />
        </NBadge>
      </NButton>
    </template>
    <div class="w-360px">
      <NTabs v-model:value="tab" type="line" justify-content="space-evenly" class="px-12px">
        <NTabPane
          name="notice"
          :tab="`${$t('page.notify.tabNotice')}${notifyStore.noticeUnread ? ` (${notifyStore.noticeUnread})` : ''}`"
        >
          <NSpin :show="loading">
            <NEmpty v-if="!notices.length" :description="$t('page.notify.empty')" class="py-32px" />
            <NList v-else hoverable clickable class="max-h-360px overflow-auto">
              <NListItem v-for="item in notices" :key="item.id" class="px-4px!" @click="openNotice(item)">
                <div class="flex items-start gap-8px">
                  <span
                    class="mt-7px h-6px w-6px shrink-0 rounded-full"
                    :class="item.read ? 'bg-transparent' : 'bg-error'"
                  ></span>
                  <div class="min-w-0 flex-1">
                    <div class="flex items-center gap-6px">
                      <NTag v-if="item.top" size="tiny" type="error">{{ $t('page.notify.top') }}</NTag>
                      <DictTag dict="notice_level" :value="item.noticeLevel" size="tiny" />
                      <span class="truncate" :class="{ 'font-600': !item.read }">{{ item.title }}</span>
                    </div>
                    <div class="mt-2px text-12px text-#999">{{ item.publisher }} · {{ item.publishTime }}</div>
                  </div>
                </div>
              </NListItem>
            </NList>
          </NSpin>
        </NTabPane>
        <NTabPane
          name="message"
          :tab="`${$t('page.notify.tabMessage')}${notifyStore.messageUnread ? ` (${notifyStore.messageUnread})` : ''}`"
        >
          <NSpin :show="loading">
            <NEmpty v-if="!messages.length" :description="$t('page.notify.empty')" class="py-32px" />
            <NList v-else hoverable clickable class="max-h-360px overflow-auto">
              <NListItem v-for="item in messages" :key="item.id" class="px-4px!" @click="openMessage(item)">
                <div class="flex items-start gap-8px">
                  <span
                    class="mt-7px h-6px w-6px shrink-0 rounded-full"
                    :class="item.read ? 'bg-transparent' : 'bg-error'"
                  ></span>
                  <div class="min-w-0 flex-1">
                    <div class="flex items-center gap-6px">
                      <DictTag dict="message_category" :value="item.category" size="tiny" />
                      <span class="truncate" :class="{ 'font-600': !item.read }">{{ item.title }}</span>
                    </div>
                    <div class="mt-2px truncate text-12px text-#999">{{ item.content }}</div>
                    <div class="text-12px text-#999">{{ item.createTime }}</div>
                  </div>
                </div>
              </NListItem>
            </NList>
          </NSpin>
        </NTabPane>
      </NTabs>
      <div class="flex justify-between border-t border-#eee px-12px py-8px dark:border-#333">
        <NButton text size="small" @click="readAll">{{ $t('page.notify.readAll') }}</NButton>
        <NButton text size="small" type="primary" @click="viewAll">{{ $t('page.notify.viewAll') }}</NButton>
      </div>
    </div>
  </NPopover>
  <NoticeDetail v-model:show="detailShow" :notice-id="detailId" />
  <!-- 登录后 / 收到推送时，逐条弹出未读的弹窗公告和安全消息 -->
  <NotifyPopup />
</template>

<style scoped></style>
