<script setup lang="ts">
import { h, reactive, ref } from 'vue';
import type { VNode } from 'vue';
import { NButton, NPopconfirm, NSpace, NTag } from 'naive-ui';
import { fetchDeleteNotices, fetchGetNoticePage, fetchPublishNotice, fetchRevokeNotice } from '@/service/api';
import { $t } from '@/locales';
import { useAppStore } from '@/store/modules/app';
import { useAuth } from '@/hooks/business/auth';
import { defaultTransform, useNaivePaginatedTable, useTableOperate } from '@/hooks/common/table';
import DictTag from '@/components/custom/dict-tag.vue';
import NoticeOperateDrawer from './modules/notice-operate-drawer.vue';
import NoticeReaderModal from './modules/notice-reader-modal.vue';
import NoticeSearch from './modules/notice-search.vue';

defineOptions({ name: 'ManageNotice' });

const appStore = useAppStore();
const { hasAuth } = useAuth();

const statusTag: Record<Api.Notify.NoticeStatus, { type: 'default' | 'success' | 'warning'; key: App.I18n.I18nKey }> = {
  '0': { type: 'default', key: 'page.notice.statusDraft' },
  '1': { type: 'success', key: 'page.notice.statusPublished' },
  '2': { type: 'warning', key: 'page.notice.statusRevoked' }
};

function getInitSearchParams(): Api.Notify.NoticeSearchParams {
  return { current: 1, size: 10, keyword: null, noticeType: null, status: null };
}

const searchParams = reactive(getInitSearchParams());

const { columns, columnChecks, data, getData, getDataByPage, loading, mobilePagination, scrollX } =
  useNaivePaginatedTable({
    api: () => fetchGetNoticePage(searchParams),
    transform: response => defaultTransform(response),
    onPaginationParamsChange: params => {
      searchParams.current = params.page ?? 1;
      searchParams.size = params.pageSize ?? 10;
    },
    columns: () => [
      { type: 'selection', align: 'center', width: 48 },
      {
        key: 'title',
        title: $t('page.notice.noticeTitle'),
        minWidth: 200,
        ellipsis: { tooltip: true },
        render: row =>
          h(NSpace, { size: 6, align: 'center', wrap: false }, () => [
            row.top ? h(NTag, { size: 'tiny', type: 'error' }, () => $t('page.notice.top')) : null,
            row.popup ? h(NTag, { size: 'tiny', type: 'warning' }, () => $t('page.notice.popup')) : null,
            h('span', {}, row.title)
          ])
      },
      {
        key: 'noticeType',
        title: $t('page.notice.noticeType'),
        align: 'center',
        width: 90,
        render: row => h(DictTag, { dict: 'notice_type', value: row.noticeType })
      },
      {
        key: 'noticeLevel',
        title: $t('page.notice.noticeLevel'),
        align: 'center',
        width: 90,
        render: row => h(DictTag, { dict: 'notice_level', value: row.noticeLevel })
      },
      {
        key: 'noticeScope',
        title: $t('page.notice.scope'),
        align: 'center',
        width: 100,
        render: row => (row.noticeScope === 'all' ? $t('page.notice.scopeAll') : $t('page.notice.scopeRole'))
      },
      {
        key: 'status',
        title: $t('page.notice.status'),
        align: 'center',
        width: 90,
        render: row => h(NTag, { size: 'small', type: statusTag[row.status].type }, () => $t(statusTag[row.status].key))
      },
      {
        key: 'readCount',
        title: $t('page.notice.readStat'),
        align: 'center',
        width: 100,
        render: row =>
          row.status === '0'
            ? '-'
            : h(
                NButton,
                { text: true, type: 'primary', onClick: () => openReaders(row) },
                () => `${row.readCount ?? 0} / ${row.targetCount ?? 0}`
              )
      },
      {
        key: 'publishTime',
        title: $t('page.notice.publishTime'),
        align: 'center',
        width: 170,
        render: row => row.publishTime ?? '-'
      },
      {
        key: 'expireTime',
        title: $t('page.notice.expireTime'),
        align: 'center',
        width: 170,
        render: row => row.expireTime ?? '-'
      },
      { key: 'createBy', title: $t('page.notice.creator'), align: 'center', width: 100 },
      {
        key: 'operate',
        title: $t('common.operate'),
        align: 'center',
        width: 260,
        fixed: 'right',
        render: row => {
          const btns: VNode[] = [];
          btns.push(h(NButton, { size: 'small', onClick: () => openPreview(row.id) }, () => $t('page.notice.preview')));
          if (hasAuth('sys:notice:edit') && row.status !== '1') {
            btns.push(
              h(NButton, { size: 'small', type: 'primary', ghost: true, onClick: () => handleEdit(row.id) }, () =>
                $t('common.edit')
              )
            );
          }
          if (hasAuth('sys:notice:publish')) {
            btns.push(
              row.status === '1'
                ? h(NButton, { size: 'small', type: 'warning', ghost: true, onClick: () => handleRevoke(row) }, () =>
                    $t('page.notice.revoke')
                  )
                : h(NButton, { size: 'small', type: 'success', ghost: true, onClick: () => handlePublish(row) }, () =>
                    $t('page.notice.publish')
                  )
            );
          }
          if (hasAuth('sys:notice:delete')) {
            btns.push(
              h(
                NPopconfirm,
                { onPositiveClick: () => handleDelete(row.id) },
                {
                  default: () => $t('common.confirmDelete'),
                  trigger: () => h(NButton, { size: 'small', type: 'error', ghost: true }, () => $t('common.delete'))
                }
              )
            );
          }
          return h(NSpace, { justify: 'center', size: 6 }, () => btns);
        }
      }
    ]
  });

const { drawerVisible, operateType, editingData, handleAdd, handleEdit, checkedRowKeys, onBatchDeleted, onDeleted } =
  useTableOperate(data, 'id', getData);

function resetSearchParams() {
  Object.assign(searchParams, getInitSearchParams());
  getDataByPage();
}

async function handleDelete(id: number) {
  const { error } = await fetchDeleteNotices([id]);
  if (!error) onDeleted();
}

function confirmBatchDelete() {
  const ids = checkedRowKeys.value.map(Number).filter(id => !Number.isNaN(id));
  if (!ids.length) return;
  window.$dialog?.warning({
    title: $t('common.tip'),
    content: $t('page.notice.batchDeleteConfirm', { count: ids.length }),
    positiveText: $t('common.confirm'),
    negativeText: $t('common.cancel'),
    onPositiveClick: async () => {
      const { error } = await fetchDeleteNotices(ids);
      if (!error) await onBatchDeleted();
    }
  });
}

function handlePublish(row: Api.Notify.Notice) {
  window.$dialog?.info({
    title: $t('common.tip'),
    content: $t('page.notice.publishConfirm', { title: row.title }),
    positiveText: $t('common.confirm'),
    negativeText: $t('common.cancel'),
    onPositiveClick: async () => {
      const { error } = await fetchPublishNotice(row.id);
      if (!error) {
        window.$message?.success($t('page.notice.publishSuccess'));
        getData();
      }
    }
  });
}

function handleRevoke(row: Api.Notify.Notice) {
  window.$dialog?.warning({
    title: $t('common.tip'),
    content: $t('page.notice.revokeConfirm', { title: row.title }),
    positiveText: $t('common.confirm'),
    negativeText: $t('common.cancel'),
    onPositiveClick: async () => {
      const { error } = await fetchRevokeNotice(row.id);
      if (!error) {
        window.$message?.success($t('page.notice.revokeSuccess'));
        getData();
      }
    }
  });
}

// ---------------- preview / readers ----------------
const previewId = ref<number | null>(null);
const previewShow = ref(false);

function openPreview(id: number) {
  previewId.value = id;
  previewShow.value = true;
}

const readerNotice = ref<Api.Notify.Notice | null>(null);
const readerShow = ref(false);

function openReaders(row: Api.Notify.Notice) {
  readerNotice.value = row;
  readerShow.value = true;
}
</script>

<template>
  <div class="min-h-500px flex-col-stretch gap-16px overflow-hidden lt-sm:overflow-auto">
    <NoticeSearch v-model:model="searchParams" @reset="resetSearchParams" @search="getDataByPage" />
    <NCard :title="$t('page.notice.title')" :bordered="false" size="small" class="card-wrapper sm:flex-1-hidden">
      <template #header-extra>
        <TableHeaderOperation v-model:columns="columnChecks" :loading="loading" @refresh="getData">
          <!-- 外面包一层 NSpace：按钮全被 v-if 隐藏时，组件不会改为显示自带的默认按钮 -->
          <template #default>
            <NSpace :size="12" wrap>
              <NButton v-if="hasAuth('sys:notice:add')" size="small" ghost type="primary" @click="handleAdd">
                <template #icon>
                  <icon-ic-round-plus class="text-icon" />
                </template>
                {{ $t('common.add') }}
              </NButton>
              <NButton
                v-if="hasAuth('sys:notice:delete')"
                size="small"
                ghost
                type="error"
                :disabled="checkedRowKeys.length === 0"
                @click="confirmBatchDelete"
              >
                <template #icon>
                  <icon-ic-round-delete class="text-icon" />
                </template>
                {{ $t('common.batchDelete') }}{{ checkedRowKeys.length ? `（${checkedRowKeys.length}）` : '' }}
              </NButton>
            </NSpace>
          </template>
        </TableHeaderOperation>
      </template>
      <NDataTable
        v-model:checked-row-keys="checkedRowKeys"
        :columns="columns"
        :data="data"
        size="small"
        :flex-height="!appStore.isMobile"
        :scroll-x="scrollX"
        :loading="loading"
        remote
        :row-key="row => row.id"
        :pagination="mobilePagination"
        class="sm:h-full"
      />
      <NoticeOperateDrawer
        v-model:visible="drawerVisible"
        :operate-type="operateType"
        :row-data="editingData"
        @submitted="getDataByPage"
      />
      <NoticeDetail v-model:show="previewShow" :notice-id="previewId" mode="manage" />
      <NoticeReaderModal v-model:show="readerShow" :notice="readerNotice" />
    </NCard>
  </div>
</template>

<style scoped></style>
