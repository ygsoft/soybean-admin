<script setup lang="ts">
import { h, reactive } from 'vue';
import type { VNode } from 'vue';
import { NButton, NPopconfirm, NSpace, NTag } from 'naive-ui';
import { fetchGetOnlinePage, fetchKickoutSession, fetchKickoutUser } from '@/service/api';
import { $t } from '@/locales';
import { useAppStore } from '@/store/modules/app';
import { useAuthStore } from '@/store/modules/auth';
import { useAuth } from '@/hooks/business/auth';
import { defaultTransform, useNaivePaginatedTable } from '@/hooks/common/table';

defineOptions({ name: 'ManageOnline' });

const appStore = useAppStore();
const { hasAuth } = useAuth();
const authStore = useAuthStore();

function getInitSearchParams(): Api.Online.OnlineSearchParams {
  return { current: 1, size: 10, keyword: null };
}

const searchParams = reactive(getInitSearchParams());

function resetSearchParams() {
  Object.assign(searchParams, getInitSearchParams());
  getDataByPage();
}

async function kickoutSession(row: Api.Online.OnlineUser) {
  const { error } = await fetchKickoutSession(row.sessionId);
  if (!error) {
    window.$message?.success($t('page.online.kickoutSuccess'));
    getData();
  }
}

async function kickoutUser(row: Api.Online.OnlineUser) {
  const { error } = await fetchKickoutUser(row.userId);
  if (!error) {
    window.$message?.success($t('page.online.kickoutSuccess'));
    getData();
  }
}

const { columns, columnChecks, data, getData, getDataByPage, loading, mobilePagination, scrollX } =
  useNaivePaginatedTable({
    api: () => fetchGetOnlinePage(searchParams),
    transform: response => defaultTransform(response),
    onPaginationParamsChange: params => {
      searchParams.current = params.page ?? 1;
      searchParams.size = params.pageSize ?? 10;
    },
    columns: () => [
      { key: 'index', title: $t('common.index'), align: 'center', width: 64, render: (_, index) => index + 1 },
      {
        key: 'userName',
        title: $t('page.online.userName'),
        align: 'center',
        minWidth: 120,
        render: row =>
          h(NSpace, { size: 4, justify: 'center', align: 'center' }, () => [
            row.userName,
            row.current ? h(NTag, { size: 'tiny', type: 'success' }, () => $t('page.online.currentDevice')) : null,
            row.impersonator
              ? h(NTag, { size: 'tiny', type: 'error' }, () =>
                  $t('page.impersonate.onlineTag', { by: row.impersonator })
                )
              : null
          ])
      },
      {
        key: 'nickName',
        title: $t('page.online.nickName'),
        align: 'center',
        minWidth: 100,
        render: row => row.nickName ?? '-'
      },
      { key: 'ip', title: $t('page.online.ip'), align: 'center', width: 140, render: row => row.ip ?? '-' },
      {
        key: 'browser',
        title: $t('page.online.browser'),
        align: 'center',
        width: 150,
        ellipsis: { tooltip: true },
        render: row => row.browser ?? '-'
      },
      { key: 'os', title: $t('page.online.os'), align: 'center', width: 120, render: row => row.os ?? '-' },
      {
        key: 'loginTime',
        title: $t('page.online.loginTime'),
        align: 'center',
        width: 170,
        render: row => row.loginTime ?? '-'
      },
      {
        key: 'expireTime',
        title: $t('page.online.expireTime'),
        align: 'center',
        width: 170,
        render: row => row.expireTime ?? '-'
      },
      {
        key: 'operate',
        title: $t('common.operate'),
        align: 'center',
        width: 220,
        fixed: 'right',
        render: row => {
          if (row.current || !hasAuth('sys:online:kickout')) return '-';
          const btns: (VNode | null)[] = [
            h(
              NPopconfirm,
              { onPositiveClick: () => kickoutSession(row) },
              {
                default: () => $t('page.online.kickoutSessionConfirm', { name: row.userName }),
                trigger: () =>
                  h(NButton, { size: 'small', type: 'warning', ghost: true }, () => $t('page.online.kickoutSession'))
              }
            ),
            // 自己的其他设备只能逐个下线（后端也不允许"下线自己的全部设备"）
            String(row.userId) === authStore.userInfo.userId
              ? null
              : h(
                  NPopconfirm,
                  { onPositiveClick: () => kickoutUser(row) },
                  {
                    default: () => $t('page.online.kickoutUserConfirm', { name: row.userName }),
                    trigger: () =>
                      h(NButton, { size: 'small', type: 'error', ghost: true }, () => $t('page.online.kickoutUser'))
                  }
                )
          ];
          return h(NSpace, { size: 6, justify: 'center' }, () => btns);
        }
      }
    ]
  });
</script>

<template>
  <div class="min-h-500px flex-col-stretch gap-16px overflow-hidden lt-sm:overflow-auto">
    <NCard :bordered="false" size="small" class="card-wrapper">
      <NForm :model="searchParams" label-placement="left" :label-width="80">
        <NGrid responsive="screen" item-responsive>
          <NFormItemGi span="24 s:12 m:8" :label="$t('page.online.keyword')" path="keyword" class="pr-24px">
            <NInput
              v-model:value="searchParams.keyword"
              clearable
              :placeholder="$t('page.online.keywordPlaceholder')"
              @keyup.enter="getDataByPage()"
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
    </NCard>
    <NCard :title="$t('page.online.title')" :bordered="false" size="small" class="card-wrapper sm:flex-1-hidden">
      <template #header-extra>
        <TableHeaderOperation v-model:columns="columnChecks" :loading="loading" @refresh="getData">
          <template #default>
            <NSpace :size="12" wrap>
              <span class="text-12px text-#999">{{ $t('page.online.tip') }}</span>
            </NSpace>
          </template>
        </TableHeaderOperation>
      </template>
      <NDataTable
        :columns="columns"
        :data="data"
        size="small"
        :flex-height="!appStore.isMobile"
        :scroll-x="scrollX"
        :loading="loading"
        remote
        :row-key="row => row.sessionId"
        :pagination="mobilePagination"
        class="sm:h-full"
      />
    </NCard>
  </div>
</template>

<style scoped></style>
