<script setup lang="ts">
import { computed, h, reactive, watch } from 'vue';
import { NTag } from 'naive-ui';
import { jobLogStatusRecord, jobTriggerTypeRecord, toTranslatedOptions } from '@/constants/job';
import { fetchClearJobLogs, fetchGetJobLogPage } from '@/service/api';
import { $t } from '@/locales';
import { useAuth } from '@/hooks/business/auth';
import { defaultTransform, useNaivePaginatedTable } from '@/hooks/common/table';

defineOptions({ name: 'JobLogDrawer' });

interface Props {
  job: Api.Job.Job | null;
}

const props = defineProps<Props>();

const visible = defineModel<boolean>('visible', { default: false });

const { hasAuth } = useAuth();

const title = computed(() => $t('page.job.logTitle', { name: props.job?.jobName ?? '' }));

const statusOptions = computed(() => toTranslatedOptions(jobLogStatusRecord));

function getInitParams(): Api.Job.JobLogSearchParams {
  return { current: 1, size: 10, jobId: props.job?.id ?? null, status: null, startDate: null, endDate: null };
}

const searchParams = reactive(getInitParams());

const dateRange = computed<[string, string] | null>({
  get: () =>
    searchParams.startDate && searchParams.endDate
      ? ([searchParams.startDate, searchParams.endDate] as [string, string])
      : null,
  set: val => {
    searchParams.startDate = val?.[0] ?? null;
    searchParams.endDate = val?.[1] ?? null;
  }
});

const statusTagType: Record<Api.Job.JobLogStatus, 'success' | 'error' | 'info'> = {
  '1': 'success',
  '2': 'error',
  '3': 'info'
};

const { columns, data, getData, getDataByPage, loading, mobilePagination } = useNaivePaginatedTable({
  api: () => fetchGetJobLogPage(searchParams),
  transform: response => defaultTransform(response),
  // 抽屉打开时才查询
  immediate: false,
  onPaginationParamsChange: params => {
    searchParams.current = params.page ?? 1;
    searchParams.size = params.pageSize ?? 10;
  },
  columns: () => [
    {
      type: 'expand',
      // 失败的记录可以展开看错误信息
      expandable: row => row.status === '2' && Boolean(row.errorMsg),
      renderExpand: row =>
        h(
          'pre',
          { class: 'm-0 max-h-300px overflow-auto whitespace-pre-wrap text-12px text-error' },
          row.errorMsg ?? ''
        )
    },
    {
      key: 'status',
      title: $t('page.job.logStatus'),
      align: 'center',
      width: 90,
      render: row =>
        h(NTag, { size: 'small', type: statusTagType[row.status] }, () => $t(jobLogStatusRecord[row.status]))
    },
    {
      key: 'triggerType',
      title: $t('page.job.triggerType'),
      align: 'center',
      width: 80,
      render: row => $t(jobTriggerTypeRecord[row.triggerType])
    },
    { key: 'startTime', title: $t('page.job.startTime'), align: 'center', width: 170 },
    { key: 'endTime', title: $t('page.job.endTime'), align: 'center', width: 170, render: row => row.endTime ?? '-' },
    {
      key: 'durationMs',
      title: $t('page.job.duration'),
      align: 'center',
      width: 100,
      render: row => (row.durationMs ?? '-').toString()
    },
    { key: 'jobParams', title: $t('page.job.jobParams'), align: 'center', width: 90, ellipsis: { tooltip: true } },
    {
      key: 'serverName',
      title: $t('page.job.serverName'),
      align: 'center',
      minWidth: 160,
      ellipsis: { tooltip: true }
    },
    {
      key: 'resultMsg',
      title: $t('page.job.resultMsg'),
      align: 'center',
      minWidth: 200,
      ellipsis: { tooltip: true },
      render: row => row.resultMsg ?? (row.status === '2' ? $t('page.job.expandToView') : '-')
    }
  ]
});

function handleClear() {
  if (!props.job) return;
  const jobId = props.job.id;
  window.$dialog?.warning({
    title: $t('common.tip'),
    content: $t('page.job.clearLogsConfirm'),
    positiveText: $t('common.confirm'),
    negativeText: $t('common.cancel'),
    onPositiveClick: async () => {
      const { error } = await fetchClearJobLogs(jobId);
      if (!error) {
        window.$message?.success($t('common.deleteSuccess'));
        getDataByPage();
      }
    }
  });
}

watch(visible, () => {
  if (visible.value) {
    Object.assign(searchParams, getInitParams());
    getDataByPage();
  }
});
</script>

<template>
  <NDrawer v-model:show="visible" display-directive="show" :width="1100">
    <NDrawerContent :title="title" :native-scrollbar="false" closable>
      <div class="mb-12px flex flex-wrap items-center gap-12px">
        <NSelect
          v-model:value="searchParams.status"
          :options="statusOptions"
          clearable
          :placeholder="$t('page.job.logStatus')"
          class="w-140px"
        />
        <NDatePicker
          v-model:formatted-value="dateRange"
          type="daterange"
          value-format="yyyy-MM-dd"
          clearable
          :start-placeholder="$t('page.job.startDate')"
          :end-placeholder="$t('page.job.endDate')"
          class="w-280px"
        />
        <NButton type="primary" ghost @click="getDataByPage()">{{ $t('common.search') }}</NButton>
        <NButton @click="getData">{{ $t('common.refresh') }}</NButton>
        <NButton v-if="hasAuth('sys:job:log')" type="error" ghost @click="handleClear">
          {{ $t('page.job.clearLogs') }}
        </NButton>
      </div>
      <NDataTable
        :columns="columns"
        :data="data"
        :loading="loading"
        size="small"
        remote
        :row-key="row => row.id"
        :pagination="mobilePagination"
        :scroll-x="1200"
      />
    </NDrawerContent>
  </NDrawer>
</template>

<style scoped></style>
