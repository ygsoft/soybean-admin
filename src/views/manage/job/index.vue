<script setup lang="ts">
import { computed, h, onMounted, reactive, ref } from 'vue';
import type { VNode } from 'vue';
import { NButton, NPopconfirm, NSpace, NSwitch, NTag, NTooltip } from 'naive-ui';
import {
  fetchDeleteJobs,
  fetchGetJobHandlers,
  fetchGetJobPage,
  fetchRunJob,
  fetchUpdateJobStatus
} from '@/service/api';
import { $t } from '@/locales';
import { useAppStore } from '@/store/modules/app';
import { useAuth } from '@/hooks/business/auth';
import { defaultTransform, useNaivePaginatedTable, useTableOperate } from '@/hooks/common/table';
import JobLogDrawer from './modules/job-log-drawer.vue';
import JobOperateDrawer from './modules/job-operate-drawer.vue';
import JobSearch from './modules/job-search.vue';

defineOptions({ name: 'ManageJob' });

const appStore = useAppStore();
const { hasAuth } = useAuth();

// ---------------- handlers ----------------
const handlers = ref<Api.Job.Handler[]>([]);
const handlerOptions = computed(() =>
  handlers.value.map(item => ({ value: item.name, label: item.desc ? `${item.desc}（${item.name}）` : item.name }))
);

async function getHandlers() {
  const { data, error } = await fetchGetJobHandlers();
  if (!error) handlers.value = data;
}

function handlerLabel(name: string) {
  return handlers.value.find(item => item.name === name)?.desc || name;
}

// ---------------- table ----------------
function getInitSearchParams(): Api.Job.JobSearchParams {
  return { current: 1, size: 10, jobName: null, handlerName: null, status: null };
}

const searchParams = reactive(getInitSearchParams());

const { columns, columnChecks, data, getData, getDataByPage, loading, mobilePagination, scrollX } =
  useNaivePaginatedTable({
    api: () => fetchGetJobPage(searchParams),
    transform: response => defaultTransform(response),
    onPaginationParamsChange: params => {
      searchParams.current = params.page ?? 1;
      searchParams.size = params.pageSize ?? 10;
    },
    columns: () => [
      { type: 'selection', align: 'center', width: 48 },
      { key: 'index', title: $t('common.index'), align: 'center', width: 64, render: (_, index) => index + 1 },
      { key: 'jobName', title: $t('page.job.jobName'), align: 'center', minWidth: 140 },
      {
        key: 'handlerName',
        title: $t('page.job.handlerName'),
        align: 'center',
        width: 160,
        ellipsis: { tooltip: false },
        // 标签只显示处理器名（短），说明放在悬浮提示里，避免长说明撑出单元格、盖住后面的列
        render: row =>
          h(
            NTooltip,
            {},
            {
              trigger: () => h(NTag, { size: 'small', type: 'info', class: 'max-w-full' }, () => row.handlerName),
              default: () => handlerLabel(row.handlerName)
            }
          )
      },
      { key: 'jobParams', title: $t('page.job.jobParams'), align: 'center', width: 100, ellipsis: { tooltip: true } },
      { key: 'cronExpression', title: $t('page.job.cronExpression'), align: 'center', width: 140 },
      {
        key: 'nextFireTime',
        title: $t('page.job.nextFireTime'),
        align: 'center',
        width: 170,
        render: row => row.nextFireTime ?? '-'
      },
      {
        key: 'status',
        title: $t('page.job.status'),
        align: 'center',
        width: 100,
        render: row =>
          h(
            NSwitch,
            {
              value: row.status === '1',
              size: 'small',
              disabled: !hasAuth('sys:job:edit'),
              onUpdateValue: (value: boolean) => handleToggleStatus(row, value)
            },
            { checked: () => $t('page.job.statusRunning'), unchecked: () => $t('page.job.statusPaused') }
          )
      },
      { key: 'remark', title: $t('page.job.remark'), align: 'center', minWidth: 140, ellipsis: { tooltip: true } },
      {
        key: 'operate',
        title: $t('common.operate'),
        align: 'center',
        width: 300,
        fixed: 'right',
        render: row => {
          const btns: VNode[] = [];
          if (hasAuth('sys:job:edit')) {
            btns.push(
              h(NButton, { type: 'primary', ghost: true, size: 'small', onClick: () => handleEdit(row.id) }, () =>
                $t('common.edit')
              )
            );
          }
          if (hasAuth('sys:job:run')) {
            btns.push(h(NButton, { size: 'small', onClick: () => handleRun(row) }, () => $t('page.job.runOnce')));
          }
          if (hasAuth('sys:job:log')) {
            btns.push(h(NButton, { size: 'small', onClick: () => openLogs(row) }, () => $t('page.job.logs')));
          }
          if (hasAuth('sys:job:delete')) {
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

// ---------------- operations ----------------
async function handleDelete(id: number) {
  const { error } = await fetchDeleteJobs([id]);
  if (!error) onDeleted();
}

function confirmBatchDelete() {
  const ids = checkedRowKeys.value.map(Number).filter(id => !Number.isNaN(id));
  if (!ids.length) {
    window.$message?.warning($t('page.job.selectFirst'));
    return;
  }
  window.$dialog?.warning({
    title: $t('common.tip'),
    content: $t('page.job.batchDeleteConfirm', { count: ids.length }),
    positiveText: $t('common.confirm'),
    negativeText: $t('common.cancel'),
    onPositiveClick: async () => {
      const { error } = await fetchDeleteJobs(ids);
      if (!error) await onBatchDeleted();
    }
  });
}

async function handleToggleStatus(row: Api.Job.Job, running: boolean) {
  const { error } = await fetchUpdateJobStatus(row.id, running ? '1' : '2');
  if (!error) {
    window.$message?.success(running ? $t('page.job.resumeSuccess') : $t('page.job.pauseSuccess'));
    getData();
  }
}

function handleRun(row: Api.Job.Job) {
  window.$dialog?.info({
    title: $t('common.tip'),
    content: $t('page.job.runConfirm', { name: row.jobName }),
    positiveText: $t('common.confirm'),
    negativeText: $t('common.cancel'),
    onPositiveClick: async () => {
      const { error } = await fetchRunJob(row.id);
      if (!error) window.$message?.success($t('page.job.runSuccess'));
    }
  });
}

// ---------------- logs ----------------
const logVisible = ref(false);
const logJob = ref<Api.Job.Job | null>(null);

function openLogs(row: Api.Job.Job) {
  logJob.value = row;
  logVisible.value = true;
}

onMounted(getHandlers);
</script>

<template>
  <div class="min-h-500px flex-col-stretch gap-16px overflow-hidden lt-sm:overflow-auto">
    <JobSearch
      v-model:model="searchParams"
      :handler-options="handlerOptions"
      @reset="resetSearchParams"
      @search="getDataByPage"
    />
    <NCard :title="$t('page.job.title')" :bordered="false" size="small" class="card-wrapper sm:flex-1-hidden">
      <template #header-extra>
        <TableHeaderOperation v-model:columns="columnChecks" :loading="loading" @refresh="getData">
          <!-- 外面包一层 NSpace：按钮全被 v-if 隐藏时，组件不会改为显示自带的默认按钮 -->
          <template #default>
            <NSpace :size="12" wrap>
              <NButton v-if="hasAuth('sys:job:add')" size="small" ghost type="primary" @click="handleAdd">
                <template #icon>
                  <icon-ic-round-plus class="text-icon" />
                </template>
                {{ $t('common.add') }}
              </NButton>
              <NButton
                v-if="hasAuth('sys:job:delete')"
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
      <JobOperateDrawer
        v-model:visible="drawerVisible"
        :operate-type="operateType"
        :row-data="editingData"
        :handler-options="handlerOptions"
        @submitted="getDataByPage"
      />
      <JobLogDrawer v-model:visible="logVisible" :job="logJob" />
    </NCard>
  </div>
</template>

<style scoped></style>
