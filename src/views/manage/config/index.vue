<script setup lang="ts">
import { h, reactive } from 'vue';
import type { VNode } from 'vue';
import { NButton, NPopconfirm, NSpace, NTag } from 'naive-ui';
import { fetchDeleteConfigs, fetchGetConfigPage, fetchRefreshConfigCache } from '@/service/api';
import { $t } from '@/locales';
import { useAppStore } from '@/store/modules/app';
import { useAuth } from '@/hooks/business/auth';
import { defaultTransform, useNaivePaginatedTable, useTableOperate } from '@/hooks/common/table';
import ConfigOperateDrawer from './modules/config-operate-drawer.vue';
import ConfigSearch from './modules/config-search.vue';

defineOptions({ name: 'ManageConfig' });

const appStore = useAppStore();
const { hasAuth } = useAuth();

function getInitSearchParams(): Api.Config.ConfigSearchParams {
  return { current: 1, size: 10, keyword: null, valueType: null, builtin: null };
}

const searchParams = reactive(getInitSearchParams());

function renderValue(row: Api.Config.Config) {
  if (row.valueType === 'boolean') {
    return h(NTag, { size: 'small', type: row.configValue === 'true' ? 'success' : 'default' }, () =>
      row.configValue === 'true' ? $t('page.config.true') : $t('page.config.false')
    );
  }
  return row.configValue ?? '-';
}

const { columns, columnChecks, data, getData, getDataByPage, loading, mobilePagination, scrollX } =
  useNaivePaginatedTable({
    api: () => fetchGetConfigPage(searchParams),
    transform: response => defaultTransform(response),
    onPaginationParamsChange: params => {
      searchParams.current = params.page ?? 1;
      searchParams.size = params.pageSize ?? 10;
    },
    columns: () => [
      { type: 'selection', align: 'center', width: 48, disabled: row => row.builtin },
      { key: 'configName', title: $t('page.config.configName'), align: 'center', minWidth: 140 },
      { key: 'configKey', title: $t('page.config.configKey'), align: 'center', minWidth: 180 },
      {
        key: 'configValue',
        title: $t('page.config.configValue'),
        align: 'center',
        minWidth: 160,
        ellipsis: { tooltip: true },
        render: renderValue
      },
      {
        key: 'valueType',
        title: $t('page.config.valueType'),
        align: 'center',
        width: 90,
        render: row => h(NTag, { size: 'small', type: 'info' }, () => row.valueType)
      },
      {
        key: 'flags',
        title: $t('page.config.flags'),
        align: 'center',
        width: 170,
        render: row =>
          h(NSpace, { justify: 'center', size: 4 }, () => [
            row.builtin ? h(NTag, { size: 'small' }, () => $t('page.config.builtin')) : null,
            row.sensitive ? h(NTag, { size: 'small', type: 'warning' }, () => $t('page.config.sensitive')) : null,
            row.publicFlag ? h(NTag, { size: 'small', type: 'success' }, () => $t('page.config.public')) : null
          ])
      },
      { key: 'remark', title: $t('page.config.remark'), align: 'center', minWidth: 160, ellipsis: { tooltip: true } },
      {
        key: 'updateTime',
        title: $t('page.config.updateTime'),
        align: 'center',
        width: 170,
        render: row => row.updateTime ?? row.createTime
      },
      {
        key: 'operate',
        title: $t('common.operate'),
        align: 'center',
        width: 140,
        fixed: 'right',
        render: row => {
          const btns: VNode[] = [];
          if (hasAuth('sys:config:edit')) {
            btns.push(
              h(NButton, { type: 'primary', ghost: true, size: 'small', onClick: () => handleEdit(row.id) }, () =>
                $t('common.edit')
              )
            );
          }
          if (hasAuth('sys:config:delete') && !row.builtin) {
            btns.push(
              h(
                NPopconfirm,
                { onPositiveClick: () => handleDelete(row.id) },
                {
                  default: () => $t('common.confirmDelete'),
                  trigger: () => h(NButton, { type: 'error', ghost: true, size: 'small' }, () => $t('common.delete'))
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
  const { error } = await fetchDeleteConfigs([id]);
  if (!error) onDeleted();
}

function confirmBatchDelete() {
  const ids = checkedRowKeys.value.map(Number).filter(id => !Number.isNaN(id));
  if (!ids.length) return;
  window.$dialog?.warning({
    title: $t('common.tip'),
    content: $t('page.config.batchDeleteConfirm', { count: ids.length }),
    positiveText: $t('common.confirm'),
    negativeText: $t('common.cancel'),
    onPositiveClick: async () => {
      const { error } = await fetchDeleteConfigs(ids);
      if (!error) await onBatchDeleted();
    }
  });
}

async function handleRefreshCache() {
  const { error } = await fetchRefreshConfigCache();
  if (!error) window.$message?.success($t('page.config.refreshCacheSuccess'));
}
</script>

<template>
  <div class="min-h-500px flex-col-stretch gap-16px overflow-hidden lt-sm:overflow-auto">
    <ConfigSearch v-model:model="searchParams" @reset="resetSearchParams" @search="getDataByPage" />
    <NCard :title="$t('page.config.title')" :bordered="false" size="small" class="card-wrapper sm:flex-1-hidden">
      <template #header-extra>
        <TableHeaderOperation v-model:columns="columnChecks" :loading="loading" @refresh="getData">
          <!-- 外面包一层 NSpace：按钮全被 v-if 隐藏时，组件不会改为显示自带的默认按钮 -->
          <template #default>
            <NSpace :size="12" wrap>
              <NButton v-if="hasAuth('sys:config:add')" size="small" ghost type="primary" @click="handleAdd">
                <template #icon>
                  <icon-ic-round-plus class="text-icon" />
                </template>
                {{ $t('common.add') }}
              </NButton>
              <NButton
                v-if="hasAuth('sys:config:delete')"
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
              <NButton v-if="hasAuth('sys:config:edit')" size="small" @click="handleRefreshCache">
                {{ $t('page.config.refreshCache') }}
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
      <ConfigOperateDrawer
        v-model:visible="drawerVisible"
        :operate-type="operateType"
        :row-data="editingData"
        @submitted="getDataByPage"
      />
    </NCard>
  </div>
</template>

<style scoped></style>
