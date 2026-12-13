<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { fetchGetPopup, fetchReadMessage, fetchReadNotice } from '@/service/api';
import { $t } from '@/locales';
import { useAuthStore } from '@/store/modules/auth';
import { useNotifyStore } from '@/store/modules/notify';
import DictTag from './dict-tag.vue';

defineOptions({ name: 'NotifyPopup' });

/**
 * 登录弹窗：依次逐条弹出未读的"弹窗公告"和未读的安全类消息。
 * - 我知道了：标记已读，以后不再弹
 * - 关闭（右上角 ×）：本次会话不再弹（sessionStorage 记录），下次登录还会弹
 * - 在线时收到 SSE 推送（例如管理员刚发布）也会检查一次
 */
type PopupItem =
  | { key: string; kind: 'notice'; data: Api.Notify.MyNotice }
  | { key: string; kind: 'message'; data: Api.Notify.MyMessage };

const STORAGE_KEY = 'notify-popup-dismissed';

const router = useRouter();
const authStore = useAuthStore();
const notifyStore = useNotifyStore();

const queue = ref<PopupItem[]>([]);
/** 已经排进队列或弹过的，避免重复加入 */
const known = new Set<string>();
let loading = false;
const submitting = ref(false);

const current = computed(() => queue.value[0] ?? null);
const remaining = computed(() => Math.max(queue.value.length - 1, 0));

function getDismissed(): string[] {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
}

function addDismissed(key: string) {
  const list = getDismissed();
  if (!list.includes(key)) sessionStorage.setItem(STORAGE_KEY, JSON.stringify([...list, key]));
}

async function load() {
  if (loading || !authStore.isLogin) return;
  loading = true;
  const { data, error } = await fetchGetPopup();
  loading = false;
  if (error || !data) return;
  const uid = authStore.userInfo.userId;
  const dismissed = new Set(getDismissed());
  const items: PopupItem[] = [
    ...data.notices.map(n => ({ key: `n:${uid}:${n.id}`, kind: 'notice' as const, data: n })),
    ...data.messages.map(m => ({ key: `m:${uid}:${m.id}`, kind: 'message' as const, data: m }))
  ];
  items.forEach(item => {
    if (!known.has(item.key) && !dismissed.has(item.key)) {
      known.add(item.key);
      queue.value.push(item);
    }
  });
}

function next() {
  queue.value = queue.value.slice(1);
}

async function acknowledge() {
  const item = current.value;
  if (!item) return;
  submitting.value = true;
  const { error } = item.kind === 'notice' ? await fetchReadNotice(item.data.id) : await fetchReadMessage(item.data.id);
  submitting.value = false;
  next();
  if (!error) notifyStore.changed();
}

async function view() {
  const item = current.value;
  if (item?.kind !== 'message' || !item.data.link) return;
  const link = item.data.link;
  await acknowledge();
  router.push(link);
}

function dismiss() {
  const item = current.value;
  if (!item) return;
  addDismissed(item.key);
  next();
}

function onUpdateShow(v: boolean) {
  if (!v) dismiss();
}

watch(
  () => notifyStore.version,
  () => load()
);

onMounted(load);
</script>

<template>
  <NModal
    :show="Boolean(current)"
    preset="card"
    :title="current?.data.title ?? ''"
    :mask-closable="false"
    class="max-w-90vw w-720px"
    @update:show="onUpdateShow"
  >
    <template v-if="current?.kind === 'notice'">
      <div class="mb-12px flex flex-wrap items-center gap-8px text-12px text-#999">
        <DictTag dict="notice_type" :value="current.data.noticeType" />
        <DictTag dict="notice_level" :value="current.data.noticeLevel" />
        <span>{{ current.data.publisher }}</span>
        <span>{{ current.data.publishTime }}</span>
      </div>
      <NScrollbar class="max-h-60vh">
        <!-- 正文在后端保存时已做白名单过滤 -->
        <!-- eslint-disable-next-line vue/no-v-html -->
        <div class="notice-content" v-html="current.data.content"></div>
      </NScrollbar>
    </template>
    <template v-else-if="current?.kind === 'message'">
      <div class="mb-12px flex items-center gap-8px text-12px text-#999">
        <DictTag dict="message_category" :value="current.data.category" />
        <span>{{ current.data.createTime }}</span>
      </div>
      <p class="whitespace-pre-wrap leading-1.75">{{ current.data.content }}</p>
    </template>
    <template #footer>
      <div class="flex items-center justify-between">
        <span class="text-12px text-#999">
          {{ remaining ? $t('page.notify.popupRemaining', { count: remaining }) : '' }}
        </span>
        <NSpace>
          <NButton v-if="current?.kind === 'message' && current.data.link" :loading="submitting" @click="view">
            {{ $t('page.notify.view') }}
          </NButton>
          <NButton type="primary" :loading="submitting" @click="acknowledge">
            {{ $t('page.notify.popupConfirm') }}
          </NButton>
        </NSpace>
      </div>
    </template>
  </NModal>
</template>

<style scoped>
.notice-content {
  line-height: 1.75;
  word-break: break-word;
}
.notice-content :deep(img) {
  max-width: 100%;
  height: auto;
}
.notice-content :deep(td),
.notice-content :deep(th) {
  border: 1px solid #ddd;
  padding: 4px 8px;
}
</style>
