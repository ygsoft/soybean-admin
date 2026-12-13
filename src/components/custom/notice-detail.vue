<script setup lang="ts">
import { ref, watch } from 'vue';
import { fetchGetMyNotice, fetchGetNotice } from '@/service/api';
import { useNotifyStore } from '@/store/modules/notify';
import DictTag from './dict-tag.vue';

defineOptions({ name: 'NoticeDetail' });

interface Props {
  noticeId: number | null;
  /** mine：查看我的公告（会标记已读）；manage：后台预览（不标记） */
  mode?: 'mine' | 'manage';
}

const props = withDefaults(defineProps<Props>(), { mode: 'mine' });

const show = defineModel<boolean>('show', { default: false });

const notifyStore = useNotifyStore();

const loading = ref(false);
const detail = ref<{
  title: string;
  content?: string;
  noticeType: string;
  noticeLevel: string;
  publishTime: string | null;
  publisher: string;
} | null>(null);

async function load() {
  if (!props.noticeId) return;
  loading.value = true;
  detail.value = null;
  if (props.mode === 'manage') {
    const { data, error } = await fetchGetNotice(props.noticeId);
    if (!error) detail.value = { ...data, publisher: data.createBy };
  } else {
    const { data, error } = await fetchGetMyNotice(props.noticeId);
    if (!error) {
      detail.value = data;
      notifyStore.changed();
    }
  }
  loading.value = false;
}

watch(show, v => {
  if (v) load();
});
</script>

<template>
  <NModal v-model:show="show" preset="card" :title="detail?.title ?? ''" class="max-w-90vw w-800px">
    <NSpin :show="loading">
      <template v-if="detail">
        <div class="mb-16px flex flex-wrap items-center gap-8px text-12px text-#999">
          <DictTag dict="notice_type" :value="detail.noticeType" />
          <DictTag dict="notice_level" :value="detail.noticeLevel" />
          <span>{{ detail.publisher }}</span>
          <span>{{ detail.publishTime ?? '-' }}</span>
        </div>
        <NScrollbar class="max-h-65vh">
          <!-- 正文在后端保存时已做白名单过滤 -->
          <!-- eslint-disable-next-line vue/no-v-html -->
          <div class="notice-content" v-html="detail.content"></div>
        </NScrollbar>
      </template>
      <div v-else class="h-120px"></div>
    </NSpin>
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
.notice-content :deep(table) {
  border-collapse: collapse;
}
.notice-content :deep(td),
.notice-content :deep(th) {
  border: 1px solid #ddd;
  padding: 4px 8px;
}
.notice-content :deep(blockquote) {
  border-left: 4px solid #ddd;
  margin: 8px 0;
  padding-left: 12px;
  color: #666;
}
.notice-content :deep(pre) {
  background: rgba(127, 127, 127, 0.1);
  padding: 8px;
  overflow: auto;
}
</style>
