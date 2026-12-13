<script setup lang="ts">
import { computed, reactive, watch } from 'vue';
import { fetchGetNoticeReaders } from '@/service/api';
import { $t } from '@/locales';
import { defaultTransform, useNaivePaginatedTable } from '@/hooks/common/table';

defineOptions({ name: 'NoticeReaderModal' });

interface Props {
  notice: Api.Notify.Notice | null;
}

const props = defineProps<Props>();

const show = defineModel<boolean>('show', { default: false });

const params = reactive<Api.Common.CommonSearchParams>({ current: 1, size: 10 });

const title = computed(() =>
  props.notice
    ? `${$t('page.notice.readers')}：${props.notice.title}（${props.notice.readCount ?? 0} / ${props.notice.targetCount ?? 0}）`
    : ''
);

const { columns, data, getDataByPage, loading, mobilePagination } = useNaivePaginatedTable({
  api: () => fetchGetNoticeReaders(props.notice?.id ?? 0, params),
  transform: response => defaultTransform(response),
  immediate: false,
  onPaginationParamsChange: p => {
    params.current = p.page ?? 1;
    params.size = p.pageSize ?? 10;
  },
  columns: () => [
    { key: 'userName', title: $t('page.notice.reader'), align: 'center', minWidth: 120 },
    {
      key: 'nickName',
      title: $t('page.notice.nickName'),
      align: 'center',
      minWidth: 120,
      render: row => row.nickName ?? '-'
    },
    { key: 'readTime', title: $t('page.notice.readTime'), align: 'center', width: 180 }
  ]
});

watch(show, v => {
  if (v && props.notice) getDataByPage();
});
</script>

<template>
  <NModal v-model:show="show" preset="card" :title="title" class="max-w-90vw w-640px">
    <NDataTable
      :columns="columns"
      :data="data"
      :loading="loading"
      size="small"
      remote
      :row-key="row => row.userId"
      :pagination="mobilePagination"
    />
  </NModal>
</template>

<style scoped></style>
