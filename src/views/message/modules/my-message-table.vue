<script setup lang="ts">
import { computed, h, reactive, shallowRef, watch } from 'vue';
import { useRouter } from 'vue-router';
import { NBadge, NButton, NPopconfirm, NSpace } from 'naive-ui';
import type { DataTableRowKey } from 'naive-ui';
import { fetchDeleteMyMessages, fetchGetMyMessages, fetchReadAllMessages, fetchReadMessage } from '@/service/api';
import { $t } from '@/locales';
import { useNotifyStore } from '@/store/modules/notify';
import { defaultTransform, useNaivePaginatedTable } from '@/hooks/common/table';
import DictTag from '@/components/custom/dict-tag.vue';

defineOptions({ name: 'MyMessageTable' });

const router = useRouter();
const notifyStore = useNotifyStore();

const searchParams = reactive<Api.Notify.MyMessageSearchParams>({ current: 1, size: 10, read: null, category: null });

const readOptions = computed(() => [
  { label: $t('page.notify.unread'), value: 'false' },
  { label: $t('page.notify.read'), value: 'true' }
]);

/** NSelect 不支持 boolean 值，这里转一下 */
const readValue = computed<string | null>({
  get: () => (searchParams.read === null ? null : String(searchParams.read)),
  set: v => {
    searchParams.read = v === null ? null : v === 'true';
  }
});

const checkedRowKeys = shallowRef<DataTableRowKey[]>([]);

const { columns, data, getData, getDataByPage, loading, mobilePagination } = useNaivePaginatedTable({
  api: () => fetchGetMyMessages(searchParams),
  transform: response => defaultTransform(response),
  onPaginationParamsChange: params => {
    searchParams.current = params.page ?? 1;
    searchParams.size = params.pageSize ?? 10;
  },
  columns: () => [
    { type: 'selection', align: 'center', width: 48 },
    {
      key: 'read',
      title: '',
      width: 40,
      align: 'center',
      render: row => (row.read ? null : h(NBadge, { dot: true, type: 'error' }))
    },
    {
      key: 'category',
      title: $t('page.notify.category'),
      align: 'center',
      width: 100,
      render: row => h(DictTag, { dict: 'message_category', value: row.category })
    },
    {
      key: 'title',
      title: $t('page.notify.noticeTitle'),
      minWidth: 180,
      render: row => h('span', { class: row.read ? '' : 'font-600' }, row.title)
    },
    { key: 'content', title: $t('page.notify.content'), minWidth: 260, ellipsis: { tooltip: true } },
    { key: 'createTime', title: $t('page.notify.time'), align: 'center', width: 170 },
    {
      key: 'operate',
      title: $t('common.operate'),
      align: 'center',
      width: 200,
      render: row =>
        h(NSpace, { justify: 'center', size: 6 }, () => [
          row.read
            ? null
            : h(NButton, { size: 'small', onClick: () => markRead(row) }, () => $t('page.notify.markRead')),
          row.link
            ? h(NButton, { size: 'small', type: 'primary', ghost: true, onClick: () => view(row) }, () =>
                $t('page.notify.view')
              )
            : null,
          h(
            NPopconfirm,
            { onPositiveClick: () => remove([row.id]) },
            {
              default: () => $t('common.confirmDelete'),
              trigger: () => h(NButton, { size: 'small', type: 'error', ghost: true }, () => $t('common.delete'))
            }
          )
        ])
    }
  ]
});

watch(
  () => notifyStore.version,
  () => getData()
);

async function markRead(row: Api.Notify.MyMessage) {
  const { error } = await fetchReadMessage(row.id);
  if (!error) notifyStore.changed();
}

async function view(row: Api.Notify.MyMessage) {
  if (!row.read) await markRead(row);
  if (row.link) router.push(row.link);
}

async function readAll() {
  const { error } = await fetchReadAllMessages();
  if (!error) {
    window.$message?.success($t('page.notify.readAllSuccess'));
    notifyStore.changed();
  }
}

async function remove(ids: number[]) {
  const { error } = await fetchDeleteMyMessages(ids);
  if (!error) {
    window.$message?.success($t('common.deleteSuccess'));
    checkedRowKeys.value = [];
    notifyStore.changed();
  }
}

function confirmBatchDelete() {
  const ids = checkedRowKeys.value.map(Number).filter(id => !Number.isNaN(id));
  if (!ids.length) return;
  window.$dialog?.warning({
    title: $t('common.tip'),
    content: $t('page.notify.batchDeleteConfirm', { count: ids.length }),
    positiveText: $t('common.confirm'),
    negativeText: $t('common.cancel'),
    onPositiveClick: () => remove(ids)
  });
}
</script>

<template>
  <div>
    <div class="mb-12px flex flex-wrap items-center justify-between gap-8px">
      <NSpace>
        <NSelect
          v-model:value="readValue"
          :options="readOptions"
          clearable
          size="small"
          :placeholder="$t('page.notify.status')"
          class="w-120px"
          @update:value="getDataByPage()"
        />
        <DictSelect
          v-model:value="searchParams.category"
          dict="message_category"
          clearable
          :placeholder="$t('page.notify.category')"
          class="w-140px"
          @update:value="getDataByPage()"
        />
      </NSpace>
      <NSpace>
        <NButton size="small" @click="getData">{{ $t('common.refresh') }}</NButton>
        <NButton size="small" type="error" ghost :disabled="!checkedRowKeys.length" @click="confirmBatchDelete">
          {{ $t('common.batchDelete') }}{{ checkedRowKeys.length ? `（${checkedRowKeys.length}）` : '' }}
        </NButton>
        <NButton size="small" type="primary" ghost @click="readAll">{{ $t('page.notify.readAll') }}</NButton>
      </NSpace>
    </div>
    <NDataTable
      v-model:checked-row-keys="checkedRowKeys"
      :columns="columns"
      :data="data"
      :loading="loading"
      size="small"
      remote
      :row-key="row => row.id"
      :pagination="mobilePagination"
      :scroll-x="1000"
    />
  </div>
</template>

<style scoped></style>
