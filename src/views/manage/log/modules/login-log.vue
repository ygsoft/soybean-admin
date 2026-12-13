<script setup lang="ts">
import { h, reactive } from 'vue';
import { fetchGetLoginLogPage } from '@/service/api';
import { $t } from '@/locales';
import { useAppStore } from '@/store/modules/app';
import { defaultTransform, useNaivePaginatedTable } from '@/hooks/common/table';
import DictTag from '@/components/custom/dict-tag.vue';

defineOptions({ name: 'LoginLog' });

const appStore = useAppStore();

function getInitSearchParams(): Api.Log.LoginLogSearchParams {
  return {
    current: 1,
    size: 10,
    userName: null,
    ip: null,
    logType: null,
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

const { columns, columnChecks, data, getData, getDataByPage, loading, mobilePagination, scrollX } =
  useNaivePaginatedTable({
    api: () => fetchGetLoginLogPage(searchParams),
    transform: response => defaultTransform(response),
    onPaginationParamsChange: params => {
      searchParams.current = params.page ?? 1;
      searchParams.size = params.pageSize ?? 10;
    },
    columns: () => [
      { key: 'index', title: $t('common.index'), align: 'center', width: 64, render: (_, index) => index + 1 },
      { key: 'userName', title: $t('page.log.userName'), align: 'center', width: 120 },
      {
        key: 'logType',
        title: $t('page.log.logType'),
        align: 'center',
        width: 100,
        render: row => h(DictTag, { dict: 'login_type', value: row.logType })
      },
      {
        key: 'status',
        title: $t('page.log.status'),
        align: 'center',
        width: 80,
        render: row => h(DictTag, { dict: 'log_status', value: row.status })
      },
      {
        key: 'msg',
        title: $t('page.log.msg'),
        align: 'center',
        minWidth: 160,
        ellipsis: { tooltip: true },
        render: row => row.msg ?? '-'
      },
      { key: 'ip', title: $t('page.log.ip'), align: 'center', width: 140, render: row => row.ip ?? '-' },
      {
        key: 'browser',
        title: $t('page.log.browser'),
        align: 'center',
        width: 150,
        ellipsis: { tooltip: true },
        render: row => row.browser ?? '-'
      },
      { key: 'os', title: $t('page.log.os'), align: 'center', width: 120, render: row => row.os ?? '-' },
      { key: 'loginTime', title: $t('page.log.loginTime'), align: 'center', width: 170 }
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
        <NFormItemGi span="24 s:12 m:8" :label="$t('page.log.ip')" path="ip" class="pr-24px">
          <NInput v-model:value="searchParams.ip" clearable @keyup.enter="getDataByPage()" />
        </NFormItemGi>
        <NFormItemGi span="24 s:12 m:8" :label="$t('page.log.logType')" path="logType" class="pr-24px">
          <DictSelect v-model:value="searchParams.logType" dict="login_type" clearable />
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
  </div>
</template>

<style scoped></style>
