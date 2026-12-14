<script setup lang="ts">
import { h, reactive, ref } from 'vue';
import { NButton } from 'naive-ui';
import { fetchGetOperLogPage } from '@/service/api';
import { $t } from '@/locales';
import { useAppStore } from '@/store/modules/app';
import { defaultTransform, useNaivePaginatedTable } from '@/hooks/common/table';
import DictTag from '@/components/custom/dict-tag.vue';

defineOptions({ name: 'OperLog' });

const appStore = useAppStore();

function getInitSearchParams(): Api.Log.OperLogSearchParams {
  return {
    current: 1,
    size: 10,
    userName: null,
    module: null,
    operType: null,
    status: null,
    startDate: null,
    endDate: null
  };
}

const searchParams = reactive(getInitSearchParams());

function resetSearchParams() {
  Object.assign(searchParams, getInitSearchParams());
  getDataByPage();
}

// ---------------- detail ----------------
const detail = ref<Api.Log.OperLog | null>(null);
const detailVisible = ref(false);

function openDetail(row: Api.Log.OperLog) {
  detail.value = row;
  detailVisible.value = true;
}

function prettyParams(s: string | null) {
  if (!s) return '-';
  try {
    return JSON.stringify(JSON.parse(s), null, 2);
  } catch {
    // 被截断的参数不是合法 JSON，原样显示
    return s;
  }
}

const { columns, columnChecks, data, getData, getDataByPage, loading, mobilePagination, scrollX } =
  useNaivePaginatedTable({
    api: () => fetchGetOperLogPage(searchParams),
    transform: response => defaultTransform(response),
    onPaginationParamsChange: params => {
      searchParams.current = params.page ?? 1;
      searchParams.size = params.pageSize ?? 10;
    },
    columns: () => [
      { key: 'index', title: $t('common.index'), align: 'center', width: 64, render: (_, index) => index + 1 },
      { key: 'module', title: $t('page.log.module'), align: 'center', width: 110 },
      {
        key: 'operType',
        title: $t('page.log.operType'),
        align: 'center',
        width: 90,
        render: row => h(DictTag, { dict: 'oper_type', value: row.operType })
      },
      {
        key: 'userName',
        title: $t('page.log.userName'),
        align: 'center',
        width: 130,
        render: row =>
          row.impersonator
            ? `${row.userName ?? '-'}（${$t('page.impersonate.byShort', { by: row.impersonator })}）`
            : (row.userName ?? '-')
      },
      {
        key: 'requestUrl',
        title: $t('page.log.request'),
        align: 'center',
        minWidth: 220,
        ellipsis: { tooltip: true },
        render: row => `${row.requestMethod} ${row.requestUrl}`
      },
      { key: 'ip', title: $t('page.log.ip'), align: 'center', width: 130, render: row => row.ip ?? '-' },
      {
        key: 'status',
        title: $t('page.log.status'),
        align: 'center',
        width: 80,
        render: row => h(DictTag, { dict: 'log_status', value: row.status })
      },
      {
        key: 'durationMs',
        title: $t('page.log.duration'),
        align: 'center',
        width: 90,
        render: row => `${row.durationMs} ms`
      },
      { key: 'operTime', title: $t('page.log.operTime'), align: 'center', width: 170 },
      {
        key: 'operate',
        title: $t('common.operate'),
        align: 'center',
        width: 80,
        fixed: 'right',
        render: row =>
          h(NButton, { size: 'small', type: 'primary', ghost: true, onClick: () => openDetail(row) }, () =>
            $t('page.log.detail')
          )
      }
    ]
  });
</script>

<template>
  <div class="h-full flex-col">
    <NForm :model="searchParams" label-placement="left" :label-width="80">
      <NGrid responsive="screen" item-responsive>
        <NFormItemGi span="24 s:12 m:8" :label="$t('page.log.userName')" path="userName" class="pr-24px">
          <NInput v-model:value="searchParams.userName" clearable @keyup.enter="getDataByPage()" />
        </NFormItemGi>
        <NFormItemGi span="24 s:12 m:8" :label="$t('page.log.module')" path="module" class="pr-24px">
          <NInput v-model:value="searchParams.module" clearable @keyup.enter="getDataByPage()" />
        </NFormItemGi>
        <NFormItemGi span="24 s:12 m:8" :label="$t('page.log.operType')" path="operType" class="pr-24px">
          <DictSelect v-model:value="searchParams.operType" dict="oper_type" clearable />
        </NFormItemGi>
        <NFormItemGi span="24 s:12 m:8" :label="$t('page.log.status')" path="status" class="pr-24px">
          <DictSelect v-model:value="searchParams.status" dict="log_status" clearable />
        </NFormItemGi>
        <NFormItemGi span="24 s:12 m:8" :label="$t('page.log.startDate')" path="startDate" class="pr-24px">
          <NDatePicker
            v-model:formatted-value="searchParams.startDate"
            type="date"
            value-format="yyyy-MM-dd"
            clearable
            class="w-full"
          />
        </NFormItemGi>
        <NFormItemGi span="24 s:12 m:8" :label="$t('page.log.endDate')" path="endDate" class="pr-24px">
          <NDatePicker
            v-model:formatted-value="searchParams.endDate"
            type="date"
            value-format="yyyy-MM-dd"
            clearable
            class="w-full"
          />
        </NFormItemGi>
        <NFormItemGi span="24" :show-label="false" :show-feedback="false">
          <NSpace class="w-full" justify="center">
            <NButton type="primary" ghost @click="getDataByPage()">
              <template #icon>
                <icon-ic-round-search class="text-icon" />
              </template>
              {{ $t('common.search') }}
            </NButton>
            <NButton @click="resetSearchParams">
              <template #icon>
                <icon-ic-round-refresh class="text-icon" />
              </template>
              {{ $t('common.reset') }}
            </NButton>
          </NSpace>
        </NFormItemGi>
      </NGrid>
    </NForm>
    <div class="mb-8px flex justify-end">
      <TableHeaderOperation v-model:columns="columnChecks" :loading="loading" @refresh="getData">
        <template #default>
          <NSpace :size="12" wrap>
            <span class="text-12px text-#999">{{ $t('page.log.retainTip') }}</span>
          </NSpace>
        </template>
      </TableHeaderOperation>
    </div>
    <NDataTable
      :columns="columns"
      :data="data"
      size="small"
      :flex-height="!appStore.isMobile"
      :scroll-x="scrollX"
      :loading="loading"
      remote
      :row-key="row => row.id"
      :pagination="mobilePagination"
      class="min-h-300px flex-1-hidden"
    />
    <NModal v-model:show="detailVisible" preset="card" :title="$t('page.log.detailTitle')" class="w-720px">
      <NDescriptions v-if="detail" :column="2" label-placement="left" bordered size="small">
        <NDescriptionsItem :label="$t('page.log.module')">{{ detail.module }}</NDescriptionsItem>
        <NDescriptionsItem :label="$t('page.log.operType')">
          <DictTag dict="oper_type" :value="detail.operType" />
        </NDescriptionsItem>
        <NDescriptionsItem :label="$t('page.log.userName')">
          {{ detail.userName ?? '-' }}
          <NTag v-if="detail.impersonator" size="tiny" type="error" class="ml-4px">
            {{ $t('page.impersonate.byShort', { by: detail.impersonator }) }}
          </NTag>
        </NDescriptionsItem>
        <NDescriptionsItem :label="$t('page.log.ip')">{{ detail.ip ?? '-' }}</NDescriptionsItem>
        <NDescriptionsItem :label="$t('page.log.request')" :span="2">
          {{ detail.requestMethod }} {{ detail.requestUrl }}
        </NDescriptionsItem>
        <NDescriptionsItem :label="$t('page.log.methodName')" :span="2">{{ detail.methodName }}</NDescriptionsItem>
        <NDescriptionsItem :label="$t('page.log.status')">
          <DictTag dict="log_status" :value="detail.status" />
          <span class="ml-8px text-#999">{{ detail.resultCode }}</span>
        </NDescriptionsItem>
        <NDescriptionsItem :label="$t('page.log.duration')">{{ detail.durationMs }} ms</NDescriptionsItem>
        <NDescriptionsItem :label="$t('page.log.operTime')" :span="2">{{ detail.operTime }}</NDescriptionsItem>
        <NDescriptionsItem :label="$t('page.log.params')" :span="2">
          <pre class="m-0 max-h-260px overflow-auto whitespace-pre-wrap break-all text-12px">{{
            prettyParams(detail.requestParams)
          }}</pre>
        </NDescriptionsItem>
        <NDescriptionsItem v-if="detail.errorMsg" :label="$t('page.log.errorMsg')" :span="2">
          <span class="whitespace-pre-wrap break-all text-error">{{ detail.errorMsg }}</span>
        </NDescriptionsItem>
      </NDescriptions>
    </NModal>
  </div>
</template>

<style scoped></style>
