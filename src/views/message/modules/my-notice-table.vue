<script setup lang="ts">
import { h, reactive, ref, watch } from 'vue';
import { NBadge, NButton, NSpace, NTag } from 'naive-ui';
import { fetchGetMyNotices, fetchReadAllNotices } from '@/service/api';
import { $t } from '@/locales';
import { useNotifyStore } from '@/store/modules/notify';
import { defaultTransform, useNaivePaginatedTable } from '@/hooks/common/table';
import DictTag from '@/components/custom/dict-tag.vue';

defineOptions({ name: 'MyNoticeTable' });

const notifyStore = useNotifyStore();

const searchParams = reactive<Api.Notify.MyNoticeSearchParams>({ current: 1, size: 10, onlyUnread: null });

const { columns, data, getData, getDataByPage, loading, mobilePagination } = useNaivePaginatedTable({
  api: () => fetchGetMyNotices(searchParams),
  transform: response => defaultTransform(response),
  onPaginationParamsChange: params => {
    searchParams.current = params.page ?? 1;
    searchParams.size = params.pageSize ?? 10;
  },
  columns: () => [
    {
      key: 'read',
      title: '',
      width: 40,
      align: 'center',
      render: row => (row.read ? null : h(NBadge, { dot: true, type: 'error' }))
    },
    {
      key: 'title',
      title: $t('page.notify.noticeTitle'),
      minWidth: 240,
      render: row =>
        h(NSpace, { size: 6, align: 'center' }, () => [
          row.top ? h(NTag, { size: 'tiny', type: 'error' }, () => $t('page.notify.top')) : null,
          h(
            NButton,
            { text: true, type: 'primary', class: row.read ? '' : 'font-600', onClick: () => openDetail(row.id) },
            () => row.title
          )
        ])
    },
    {
      key: 'noticeType',
      title: $t('page.notify.noticeType'),
      align: 'center',
      width: 90,
      render: row => h(DictTag, { dict: 'notice_type', value: row.noticeType })
    },
    {
      key: 'noticeLevel',
      title: $t('page.notify.noticeLevel'),
      align: 'center',
      width: 90,
      render: row => h(DictTag, { dict: 'notice_level', value: row.noticeLevel })
    },
    { key: 'publisher', title: $t('page.notify.publisher'), align: 'center', width: 120 },
    { key: 'publishTime', title: $t('page.notify.publishTime'), align: 'center', width: 170 }
  ]
});

const onlyUnread = ref(false);

watch(onlyUnread, v => {
  searchParams.onlyUnread = v || null;
  getDataByPage();
});

watch(
  () => notifyStore.version,
  () => getData()
);

const detailId = ref<number | null>(null);
const detailShow = ref(false);

function openDetail(id: number) {
  detailId.value = id;
  detailShow.value = true;
}

async function readAll() {
  const { error } = await fetchReadAllNotices();
  if (!error) {
    window.$message?.success($t('page.notify.readAllSuccess'));
    notifyStore.changed();
  }
}
</script>

<template>
  <div>
    <div class="mb-12px flex items-center justify-between">
      <NCheckbox v-model:checked="onlyUnread">{{ $t('page.notify.onlyUnread') }}</NCheckbox>
      <NSpace>
        <NButton size="small" @click="getData">{{ $t('common.refresh') }}</NButton>
        <NButton size="small" type="primary" ghost @click="readAll">{{ $t('page.notify.readAll') }}</NButton>
      </NSpace>
    </div>
    <NDataTable
      :columns="columns"
      :data="data"
      :loading="loading"
      size="small"
      remote
      :row-key="row => row.id"
      :pagination="mobilePagination"
      :scroll-x="800"
    />
    <NoticeDetail v-model:show="detailShow" :notice-id="detailId" />
  </div>
</template>

<style scoped></style>
