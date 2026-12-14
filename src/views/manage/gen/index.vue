<script setup lang="ts">
import { computed, h, onMounted, reactive, ref } from 'vue';
import { NButton, NPopconfirm, NSpace, NTag } from 'naive-ui';
import type { DataTableColumns, DataTableRowKey, PaginationProps } from 'naive-ui';
import {
  downloadGenZip,
  fetchDeleteGen,
  fetchGetGenDbTables,
  fetchGetGenPage,
  fetchImportGenTables,
  fetchPreviewGen,
  fetchSyncGen
} from '@/service/api';
import { $t } from '@/locales';
import { useAppStore } from '@/store/modules/app';
import GenEdit from './modules/gen-edit.vue';

defineOptions({ name: 'ManageGen' });

type Table = Api.Gen.Table;

const appStore = useAppStore();

// ---------------- list ----------------
const search = reactive<Api.Gen.SearchParams>({ current: 1, size: 10, keyword: null });
const loading = ref(false);
const data = ref<Table[]>([]);
const checkedRowKeys = ref<DataTableRowKey[]>([]);
const pagination = reactive<PaginationProps>({
  page: 1,
  pageSize: 10,
  itemCount: 0,
  showSizePicker: true,
  pageSizes: [10, 20, 50],
  prefix: info => $t('datatable.itemCount', { total: info.itemCount ?? 0 })
});

async function getData() {
  loading.value = true;
  search.current = pagination.page ?? 1;
  search.size = pagination.pageSize ?? 10;
  const { data: res, error } = await fetchGetGenPage(search);
  loading.value = false;
  if (!error) {
    data.value = res.records;
    pagination.itemCount = res.total;
    checkedRowKeys.value = [];
  }
}

function handleSearch() {
  pagination.page = 1;
  getData();
}

function onPageChange(page: number) {
  pagination.page = page;
  getData();
}

function onPageSizeChange(size: number) {
  pagination.pageSize = size;
  pagination.page = 1;
  getData();
}

async function handleDelete(ids: number[]) {
  const { error } = await fetchDeleteGen(ids);
  if (!error) {
    window.$message?.success($t('common.deleteSuccess'));
    getData();
  }
}

async function handleSync(row: Table) {
  const { error } = await fetchSyncGen(row.id);
  if (!error) window.$message?.success($t('page.gen.syncSuccess'));
}

const downloading = ref(false);
async function handleDownload(ids: number[]) {
  if (!ids.length) {
    window.$message?.warning($t('page.gen.selectFirst'));
    return;
  }
  downloading.value = true;
  await downloadGenZip(ids);
  downloading.value = false;
}

// ---------------- import ----------------
const importVisible = ref(false);
const importKeyword = ref('');
const importLoading = ref(false);
const importing = ref(false);
const dbTables = ref<Api.Gen.DbTable[]>([]);
const importChecked = ref<DataTableRowKey[]>([]);

async function loadDbTables() {
  importLoading.value = true;
  const { data: res, error } = await fetchGetGenDbTables(importKeyword.value || null);
  importLoading.value = false;
  if (!error) dbTables.value = res;
}

function openImport() {
  importKeyword.value = '';
  importChecked.value = [];
  importVisible.value = true;
  loadDbTables();
}

async function handleImport() {
  if (!importChecked.value.length) {
    window.$message?.warning($t('page.gen.importSelect'));
    return;
  }
  importing.value = true;
  const { data: n, error } = await fetchImportGenTables(importChecked.value as string[]);
  importing.value = false;
  if (!error) {
    window.$message?.success($t('page.gen.importSuccess', { count: n }));
    importVisible.value = false;
    handleSearch();
  }
}

const importColumns = computed<DataTableColumns<Api.Gen.DbTable>>(() => [
  { type: 'selection' },
  { key: 'tableName', title: $t('page.gen.tableName'), minWidth: 180 },
  { key: 'tableComment', title: $t('page.gen.tableComment'), minWidth: 160, render: row => row.tableComment ?? '-' }
]);

// ---------------- preview ----------------
const previewVisible = ref(false);
const previewTitle = ref('');
const previewFiles = ref<Api.Gen.PreviewFile[]>([]);
const previewTab = ref('');
const previewLoading = ref(false);

async function openPreview(row: Table) {
  previewTitle.value = row.tableName;
  previewFiles.value = [];
  previewVisible.value = true;
  previewLoading.value = true;
  const { data: res, error } = await fetchPreviewGen(row.id);
  previewLoading.value = false;
  if (!error) {
    previewFiles.value = res;
    previewTab.value = res[0]?.path ?? '';
  } else {
    previewVisible.value = false;
  }
}

function fileName(path: string) {
  return path.slice(path.lastIndexOf('/') + 1);
}

async function copy(text: string) {
  await navigator.clipboard.writeText(text);
  window.$message?.success($t('page.gen.copied'));
}

// ---------------- edit ----------------
const editVisible = ref(false);
const editId = ref<number | null>(null);

function openEdit(row: Table) {
  editId.value = row.id;
  editVisible.value = true;
}

// ---------------- columns ----------------
const columns = computed<DataTableColumns<Table>>(() => [
  { type: 'selection' },
  { key: 'tableName', title: $t('page.gen.tableName'), minWidth: 160 },
  { key: 'tableComment', title: $t('page.gen.tableComment'), minWidth: 140, render: row => row.tableComment ?? '-' },
  { key: 'className', title: $t('page.gen.className'), minWidth: 140 },
  {
    key: 'moduleName',
    title: $t('page.gen.path'),
    minWidth: 160,
    render: row => `${row.moduleName} / ${row.businessName}`
  },
  { key: 'functionName', title: $t('page.gen.functionName'), minWidth: 100 },
  {
    key: 'dataScope',
    title: $t('page.gen.dataScope'),
    width: 90,
    render: row =>
      h(NTag, { size: 'small', type: row.dataScope ? 'success' : 'default' }, () =>
        row.dataScope ? $t('common.yesOrNo.yes') : $t('common.yesOrNo.no')
      )
  },
  { key: 'updateTime', title: $t('page.gen.updateTime'), width: 170 },
  {
    key: 'operate',
    title: $t('common.operate'),
    width: 330,
    fixed: 'right',
    render: row =>
      h(NSpace, { size: 6 }, () => [
        h(NButton, { size: 'small', type: 'primary', ghost: true, onClick: () => openEdit(row) }, () =>
          $t('common.edit')
        ),
        h(NButton, { size: 'small', onClick: () => openPreview(row) }, () => $t('page.gen.preview')),
        h(
          NPopconfirm,
          { onPositiveClick: () => handleSync(row) },
          {
            default: () => $t('page.gen.syncConfirm'),
            trigger: () => h(NButton, { size: 'small' }, () => $t('page.gen.sync'))
          }
        ),
        h(NButton, { size: 'small', onClick: () => handleDownload([row.id]) }, () => $t('page.gen.download')),
        h(
          NPopconfirm,
          { onPositiveClick: () => handleDelete([row.id]) },
          {
            default: () => $t('page.gen.deleteConfirm', { name: row.tableName }),
            trigger: () => h(NButton, { size: 'small', type: 'error', ghost: true }, () => $t('common.delete'))
          }
        )
      ])
  }
]);

onMounted(getData);
</script>

<template>
  <div class="min-h-500px flex-col-stretch gap-12px overflow-hidden lt-sm:overflow-auto">
    <NCard :bordered="false" size="small" class="card-wrapper">
      <NForm :model="search" label-placement="left" :label-width="70" inline :show-feedback="false">
        <NFormItem :label="$t('page.gen.keyword')">
          <NInput
            v-model:value="search.keyword"
            clearable
            :placeholder="$t('page.gen.keywordPlaceholder')"
            @keyup.enter="handleSearch"
          />
        </NFormItem>
        <NFormItem>
          <NButton type="primary" @click="handleSearch">{{ $t('common.search') }}</NButton>
        </NFormItem>
      </NForm>
    </NCard>

    <NCard :title="$t('page.gen.title')" :bordered="false" size="small" class="card-wrapper sm:flex-1-hidden">
      <template #header-extra>
        <NSpace>
          <NButton type="primary" size="small" @click="openImport">{{ $t('page.gen.import') }}</NButton>
          <NButton
            size="small"
            :loading="downloading"
            :disabled="!checkedRowKeys.length"
            @click="handleDownload(checkedRowKeys as number[])"
          >
            {{ $t('page.gen.batchDownload') }}{{ checkedRowKeys.length ? `（${checkedRowKeys.length}）` : '' }}
          </NButton>
        </NSpace>
      </template>
      <NAlert type="info" :show-icon="false" class="mb-12px">{{ $t('page.gen.tip') }}</NAlert>
      <NDataTable
        v-model:checked-row-keys="checkedRowKeys"
        :flex-height="!appStore.isMobile"
        class="sm:h-full"
        remote
        size="small"
        :columns="columns"
        :data="data"
        :loading="loading"
        :pagination="pagination"
        :row-key="(row: Table) => row.id"
        :scroll-x="1300"
        @update:page="onPageChange"
        @update:page-size="onPageSizeChange"
      />
    </NCard>

    <!-- 导入表 -->
    <NModal v-model:show="importVisible" preset="card" :title="$t('page.gen.importTitle')" class="w-720px">
      <NInputGroup class="mb-12px">
        <NInput
          v-model:value="importKeyword"
          clearable
          :placeholder="$t('page.gen.keywordPlaceholder')"
          @keyup.enter="loadDbTables"
        />
        <NButton type="primary" ghost @click="loadDbTables">{{ $t('common.search') }}</NButton>
      </NInputGroup>
      <NDataTable
        v-model:checked-row-keys="importChecked"
        size="small"
        :columns="importColumns"
        :data="dbTables"
        :loading="importLoading"
        :row-key="(row: Api.Gen.DbTable) => row.tableName"
        :max-height="400"
      />
      <div class="mt-8px text-12px text-#999">{{ $t('page.gen.importTip') }}</div>
      <template #footer>
        <NSpace justify="end">
          <NButton @click="importVisible = false">{{ $t('common.cancel') }}</NButton>
          <NButton type="primary" :loading="importing" @click="handleImport">{{ $t('page.gen.import') }}</NButton>
        </NSpace>
      </template>
    </NModal>

    <!-- 预览 -->
    <NModal
      v-model:show="previewVisible"
      preset="card"
      :title="$t('page.gen.previewTitle', { name: previewTitle })"
      class="w-90vw"
    >
      <NSpin :show="previewLoading">
        <NTabs v-model:value="previewTab" type="card" size="small">
          <NTabPane v-for="f in previewFiles" :key="f.path" :name="f.path" :tab="fileName(f.path)">
            <div class="mb-8px flex items-center justify-between gap-12px">
              <span class="break-all text-12px text-#999">{{ f.path }}</span>
              <NButton size="tiny" @click="copy(f.content)">{{ $t('page.gen.copy') }}</NButton>
            </div>
            <NScrollbar class="max-h-65vh rounded bg-#f6f8fa p-12px dark:bg-#1e1e1e">
              <pre class="m-0 text-12px leading-18px">{{ f.content }}</pre>
            </NScrollbar>
          </NTabPane>
        </NTabs>
      </NSpin>
    </NModal>

    <GenEdit v-model:visible="editVisible" :table-id="editId" @saved="getData" />
  </div>
</template>

<style scoped></style>
