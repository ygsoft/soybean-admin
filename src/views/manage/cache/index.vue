<script setup lang="ts">
import { computed, h, onMounted, reactive, ref } from 'vue';
import { NButton, NPopconfirm, NSpace, NTag } from 'naive-ui';
import type { DataTableColumns } from 'naive-ui';
import {
  fetchCacheClear,
  fetchCacheClearAll,
  fetchCacheEntries,
  fetchCacheEntryDelete,
  fetchCacheList,
  fetchCacheRedis,
  fetchRedisKeyDelete,
  fetchRedisKeyGet,
  fetchRedisKeys
} from '@/service/api';
import { $t } from '@/locales';
import { useAuth } from '@/hooks/business/auth';

defineOptions({ name: 'ManageCache' });

const { hasAuth } = useAuth();
const tab = ref('caches');

/** 翻译缓存名称 / 说明；没有翻译时用后端返回的中文 */
function tr(key: string, fallback: string) {
  const s = $t(key as App.I18n.I18nKey);
  return s === key ? fallback : s;
}

function cacheTitle(c: Api.Cache.Info) {
  return tr(`page.cache.names.${c.name}`, c.title);
}

function fmtTtl(ttl: number) {
  if (ttl === -1) return $t('page.cache.ttlForever');
  if (ttl < 0) return '-';
  if (ttl < 60) return `${ttl} s`;
  if (ttl < 3600) return `${Math.floor(ttl / 60)} min`;
  return `${(ttl / 3600).toFixed(1)} h`;
}

// ==================== 缓存列表 ====================

const caches = ref<Api.Cache.Info[]>([]);
const loading = ref(false);

async function loadCaches() {
  loading.value = true;
  const { data, error } = await fetchCacheList();
  loading.value = false;
  if (!error) caches.value = data;
}

async function clearOne(c: Api.Cache.Info) {
  const { error } = await fetchCacheClear(c.name);
  if (!error) {
    window.$message?.success($t('page.cache.clearSuccess'));
    loadCaches();
  }
}

async function clearAll() {
  const { data, error } = await fetchCacheClearAll();
  if (!error) {
    window.$message?.success($t('page.cache.clearAllSuccess', { n: data }));
    loadCaches();
  }
}

const cacheColumns = computed<DataTableColumns<Api.Cache.Info>>(() => [
  {
    key: 'title',
    title: $t('page.cache.name'),
    minWidth: 260,
    render: row =>
      h('div', { class: 'py-4px' }, [
        h('div', { class: 'font-500' }, cacheTitle(row)),
        h('div', { class: 'text-12px text-#999' }, tr(`page.cache.descs.${row.name}`, row.description))
      ])
  },
  {
    key: 'local',
    title: $t('page.cache.location'),
    align: 'center',
    width: 170,
    render: row =>
      h(NTag, { size: 'small', type: row.local ? 'default' : 'info' }, () =>
        row.local ? $t('page.cache.locLocal') : $t('page.cache.locShared')
      )
  },
  {
    key: 'size',
    title: $t('page.cache.size'),
    align: 'center',
    width: 100,
    render: row => (row.size >= 10000 ? '10000+' : String(row.size))
  },
  {
    key: 'operate',
    title: $t('common.operate'),
    align: 'center',
    width: 180,
    render: row =>
      h(NSpace, { size: 6, justify: 'center' }, () => [
        h(NButton, { size: 'small', type: 'primary', ghost: true, onClick: () => openEntries(row) }, () =>
          $t('page.cache.view')
        ),
        hasAuth('sys:cache:clear')
          ? h(
              NPopconfirm,
              { onPositiveClick: () => clearOne(row) },
              {
                default: () => $t('page.cache.clearConfirm', { name: cacheTitle(row) }),
                trigger: () => h(NButton, { size: 'small', type: 'error', ghost: true }, () => $t('page.cache.clear'))
              }
            )
          : null
      ])
  }
]);

// ==================== 缓存内容（抽屉） ====================

const drawer = reactive({
  show: false,
  keyword: '',
  loading: false,
  cache: null as Api.Cache.Info | null,
  data: [] as Api.Cache.Entry[]
});

const pagination = reactive({
  page: 1,
  pageSize: 10,
  itemCount: 0,
  showSizePicker: true,
  pageSizes: [10, 20, 50],
  onUpdatePage: (p: number) => {
    pagination.page = p;
    loadEntries();
  },
  onUpdatePageSize: (s: number) => {
    pagination.pageSize = s;
    pagination.page = 1;
    loadEntries();
  }
});

function openEntries(c: Api.Cache.Info) {
  drawer.cache = c;
  drawer.keyword = '';
  drawer.data = [];
  pagination.page = 1;
  drawer.show = true;
  loadEntries();
}

async function loadEntries() {
  if (!drawer.cache) return;
  drawer.loading = true;
  const { data, error } = await fetchCacheEntries(drawer.cache.name, {
    current: pagination.page,
    size: pagination.pageSize,
    keyword: drawer.keyword || null
  });
  drawer.loading = false;
  if (!error) {
    drawer.data = data.records;
    pagination.itemCount = data.total;
  }
}

function searchEntries() {
  pagination.page = 1;
  loadEntries();
}

async function deleteEntry(row: Api.Cache.Entry) {
  if (!drawer.cache) return;
  const { error } = await fetchCacheEntryDelete(drawer.cache.name, row.key);
  if (!error) {
    window.$message?.success($t('page.cache.deleteSuccess'));
    loadEntries();
    loadCaches();
  }
}

const entryColumns = computed<DataTableColumns<Api.Cache.Entry>>(() => [
  { key: 'key', title: $t('page.cache.key'), minWidth: 200, ellipsis: { tooltip: true } },
  {
    key: 'value',
    title: $t('page.cache.value'),
    minWidth: 220,
    ellipsis: { tooltip: true },
    render: row => row.value ?? '-'
  },
  { key: 'ttl', title: $t('page.cache.ttl'), align: 'center', width: 110, render: row => fmtTtl(row.ttl) },
  {
    key: 'consistent',
    title: $t('page.cache.consistent'),
    align: 'center',
    width: 100,
    render: row =>
      row.consistent === null
        ? '-'
        : h(NTag, { size: 'small', type: row.consistent ? 'success' : 'error' }, () =>
            row.consistent ? $t('page.cache.consistentYes') : $t('page.cache.consistentNo')
          )
  },
  {
    key: 'operate',
    title: $t('common.operate'),
    align: 'center',
    width: 90,
    render: row =>
      drawer.cache?.deletable && hasAuth('sys:cache:clear')
        ? h(
            NPopconfirm,
            { onPositiveClick: () => deleteEntry(row) },
            {
              default: () => $t('page.cache.deleteConfirm'),
              trigger: () => h(NButton, { size: 'small', type: 'error', ghost: true }, () => $t('common.delete'))
            }
          )
        : '-'
  }
]);

// ==================== Redis ====================

const redis = ref<Api.Monitor.Redis | null>(null);
const redisLoaded = ref(false);
const keyState = reactive({ keyword: '', loading: false, data: [] as Api.Cache.RedisKey[] });
const valueModal = reactive({ show: false, loading: false, data: null as Api.Cache.RedisValue | null });

const hitRate = computed(() => {
  const hits = Number(redis.value?.info.keyspace_hits ?? 0);
  const misses = Number(redis.value?.info.keyspace_misses ?? 0);
  return hits + misses > 0 ? `${((hits / (hits + misses)) * 100).toFixed(1)}%` : '-';
});

async function loadRedis() {
  const { data, error } = await fetchCacheRedis();
  redisLoaded.value = true;
  if (error) return;
  redis.value = data;
  if (data.enabled && !data.error) loadKeys();
}

async function loadKeys() {
  keyState.loading = true;
  const { data, error } = await fetchRedisKeys({ keyword: keyState.keyword || undefined, limit: 200 });
  keyState.loading = false;
  if (!error) keyState.data = data;
}

async function viewKey(row: Api.Cache.RedisKey) {
  valueModal.show = true;
  valueModal.loading = true;
  valueModal.data = null;
  const { data, error } = await fetchRedisKeyGet(row.key);
  valueModal.loading = false;
  if (error) valueModal.show = false;
  else valueModal.data = data;
}

async function deleteKey(row: Api.Cache.RedisKey) {
  const { error } = await fetchRedisKeyDelete(row.key);
  if (!error) {
    window.$message?.success($t('page.cache.deleteSuccess'));
    loadKeys();
    loadCaches();
  }
}

const keyColumns = computed<DataTableColumns<Api.Cache.RedisKey>>(() => [
  { key: 'key', title: $t('page.cache.key'), minWidth: 300, ellipsis: { tooltip: true } },
  { key: 'type', title: $t('page.cache.type'), align: 'center', width: 90 },
  { key: 'ttl', title: $t('page.cache.ttl'), align: 'center', width: 110, render: row => fmtTtl(row.ttl) },
  {
    key: 'readOnly',
    title: '',
    align: 'center',
    width: 80,
    render: row => (row.readOnly ? h(NTag, { size: 'small' }, () => $t('page.cache.readOnly')) : null)
  },
  {
    key: 'operate',
    title: $t('common.operate'),
    align: 'center',
    width: 160,
    render: row =>
      h(NSpace, { size: 6, justify: 'center' }, () => [
        h(NButton, { size: 'small', type: 'primary', ghost: true, onClick: () => viewKey(row) }, () =>
          $t('page.cache.viewValue')
        ),
        !row.readOnly && hasAuth('sys:cache:clear')
          ? h(
              NPopconfirm,
              { onPositiveClick: () => deleteKey(row) },
              {
                default: () => $t('page.cache.deleteConfirm'),
                trigger: () => h(NButton, { size: 'small', type: 'error', ghost: true }, () => $t('common.delete'))
              }
            )
          : null
      ])
  }
]);

function onTabChange(name: string) {
  tab.value = name;
  if (name === 'redis' && !redisLoaded.value) loadRedis();
}

onMounted(loadCaches);
</script>

<template>
  <div class="min-h-500px flex-col-stretch gap-16px overflow-hidden lt-sm:overflow-auto">
    <NCard :bordered="false" size="small" class="card-wrapper">
      <NTabs :value="tab" type="line" animated @update:value="onTabChange">
        <!-- 缓存列表 -->
        <NTabPane name="caches" :tab="$t('page.cache.tabCaches')">
          <div class="flex-col gap-12px">
            <div class="flex flex-wrap items-center justify-between gap-12px">
              <NAlert type="info" :show-icon="false" class="flex-1">{{ $t('page.cache.localTip') }}</NAlert>
              <NSpace>
                <NButton :loading="loading" @click="loadCaches">{{ $t('common.refresh') }}</NButton>
                <NPopconfirm v-if="hasAuth('sys:cache:clear')" @positive-click="clearAll">
                  <template #trigger>
                    <NButton type="error" ghost>{{ $t('page.cache.clearAll') }}</NButton>
                  </template>
                  {{ $t('page.cache.clearAllConfirm') }}
                </NPopconfirm>
              </NSpace>
            </div>
            <NDataTable
              :columns="cacheColumns"
              :data="caches"
              :loading="loading"
              :bordered="false"
              size="small"
              :row-key="(row: Api.Cache.Info) => row.name"
            />
          </div>
        </NTabPane>

        <!-- Redis 键 -->
        <NTabPane name="redis" :tab="$t('page.cache.tabRedis')">
          <NSpin :show="!redisLoaded">
            <div v-if="redis && !redis.enabled" class="py-24px text-center text-#999">
              {{ $t('page.cache.redisDisabled') }}
            </div>
            <div v-else-if="redis?.error" class="py-24px text-center text-#d03050">
              {{ $t('page.cache.redisError', { msg: redis.error }) }}
            </div>
            <div v-else-if="redis" class="flex-col gap-16px">
              <NGrid :x-gap="16" :y-gap="12" cols="2 s:3 m:5" responsive="screen">
                <NGi>
                  <NStatistic :label="$t('page.cache.redisVersion')" :value="redis.info.redis_version ?? '-'" />
                </NGi>
                <NGi>
                  <NStatistic :label="$t('page.cache.redisMemory')" :value="redis.info.used_memory_human ?? '-'" />
                </NGi>
                <NGi>
                  <NStatistic :label="$t('page.cache.redisClients')" :value="redis.info.connected_clients ?? '-'" />
                </NGi>
                <NGi>
                  <NStatistic :label="$t('page.cache.redisKeys')" :value="redis.dbSize < 0 ? '-' : redis.dbSize" />
                </NGi>
                <NGi>
                  <NStatistic :label="$t('page.cache.redisHitRate')" :value="hitRate" />
                </NGi>
              </NGrid>

              <div class="flex flex-wrap items-center justify-between gap-12px">
                <NSpace align="center">
                  <NInput
                    v-model:value="keyState.keyword"
                    clearable
                    class="w-260px"
                    :placeholder="$t('page.cache.keywordPlaceholder')"
                    @keyup.enter="loadKeys"
                  />
                  <NButton type="primary" ghost :loading="keyState.loading" @click="loadKeys">
                    {{ $t('common.search') }}
                  </NButton>
                  <NButton @click="loadRedis">{{ $t('common.refresh') }}</NButton>
                </NSpace>
                <span class="text-12px text-#999">{{ $t('page.cache.redisScanTip') }}</span>
              </div>

              <NDataTable
                :columns="keyColumns"
                :data="keyState.data"
                :loading="keyState.loading"
                :bordered="false"
                size="small"
                :max-height="460"
                :row-key="(row: Api.Cache.RedisKey) => row.key"
              />
            </div>
          </NSpin>
        </NTabPane>
      </NTabs>
    </NCard>

    <!-- 缓存内容 -->
    <NDrawer v-model:show="drawer.show" :width="880" display-directive="show">
      <NDrawerContent
        closable
        :title="$t('page.cache.entriesTitle', { name: drawer.cache ? cacheTitle(drawer.cache) : '' })"
        :native-scrollbar="false"
      >
        <div class="flex-col gap-12px">
          <NSpace align="center">
            <NInput
              v-model:value="drawer.keyword"
              clearable
              class="w-260px"
              :placeholder="$t('page.cache.keywordPlaceholder')"
              @keyup.enter="searchEntries"
            />
            <NButton type="primary" ghost @click="searchEntries">{{ $t('common.search') }}</NButton>
            <NButton @click="loadEntries">{{ $t('common.refresh') }}</NButton>
          </NSpace>
          <div class="text-12px text-#999">{{ $t('page.cache.entriesTip') }}</div>
          <NDataTable
            remote
            :columns="entryColumns"
            :data="drawer.data"
            :loading="drawer.loading"
            :pagination="pagination"
            :bordered="false"
            size="small"
            :row-key="(row: Api.Cache.Entry) => row.key"
          />
        </div>
      </NDrawerContent>
    </NDrawer>

    <!-- Redis 键内容 -->
    <NModal v-model:show="valueModal.show" preset="card" :title="$t('page.cache.valueTitle')" class="w-680px">
      <NSpin :show="valueModal.loading">
        <div v-if="valueModal.data" class="flex-col gap-8px">
          <div class="break-all text-13px font-500">{{ valueModal.data.key }}</div>
          <NSpace :size="8">
            <NTag size="small">{{ valueModal.data.type }}</NTag>
            <NTag size="small">{{ fmtTtl(valueModal.data.ttl) }}</NTag>
            <NTag v-if="valueModal.data.readOnly" size="small">{{ $t('page.cache.readOnly') }}</NTag>
          </NSpace>
          <div v-if="valueModal.data.hidden" class="text-#999">{{ $t('page.cache.valueHidden') }}</div>
          <div v-else-if="valueModal.data.value === null" class="text-#999">{{ $t('page.cache.valueEmpty') }}</div>
          <pre v-else class="max-h-360px overflow-auto rd-4px bg-#f5f5f5 p-12px text-12px dark:bg-#2a2a2a">{{
            valueModal.data.value
          }}</pre>
          <div v-if="valueModal.data.truncated" class="text-12px text-#f0a020">{{ $t('page.cache.truncated') }}</div>
        </div>
        <div v-else class="h-80px" />
      </NSpin>
    </NModal>
  </div>
</template>
