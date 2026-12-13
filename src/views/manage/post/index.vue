<script setup lang="ts">
import { computed, h, onMounted, reactive, ref } from 'vue';
import type { VNode } from 'vue';
import { NButton, NPopconfirm, NSpace, NTag } from 'naive-ui';
import type { DataTableColumns, DataTableRowKey, FormInst, FormRules, PaginationProps } from 'naive-ui';
import { fetchCreatePost, fetchDeletePosts, fetchGetPostPage, fetchUpdatePost } from '@/service/api';
import { $t } from '@/locales';
import { useAppStore } from '@/store/modules/app';
import { useAuth } from '@/hooks/business/auth';

defineOptions({ name: 'ManagePost' });

type Post = Api.SystemManage.Post;

const appStore = useAppStore();
const { hasAuth } = useAuth();

const statusOptions = computed(() => [
  { label: $t('page.manage.enabled'), value: '1' },
  { label: $t('page.manage.disabled'), value: '2' }
]);

// ---------------- list ----------------
const search = reactive<Api.SystemManage.PostSearchParams>({
  current: 1,
  size: 10,
  postCode: null,
  postName: null,
  status: null
});
const loading = ref(false);
const data = ref<Post[]>([]);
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
  const { data: res, error } = await fetchGetPostPage(search);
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

function handleReset() {
  Object.assign(search, { postCode: null, postName: null, status: null });
  handleSearch();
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
  if (!ids.length) return;
  const { error } = await fetchDeletePosts(ids);
  if (!error) {
    window.$message?.success($t('common.deleteSuccess'));
    getData();
  }
}

// ---------------- edit modal ----------------
const modalVisible = ref(false);
const editingId = ref<number | null>(null);
const submitting = ref(false);
const formRef = ref<FormInst | null>(null);

function createDefaultModel(): Api.SystemManage.PostEdit {
  return { postCode: '', postName: '', orderNum: 0, status: '1', remark: '' };
}
const model = ref<Api.SystemManage.PostEdit>(createDefaultModel());

const rules = computed<FormRules>(() => ({
  postCode: [{ required: true, message: $t('page.managePost.formPostCode'), trigger: 'blur' }],
  postName: [{ required: true, message: $t('page.managePost.formPostName'), trigger: 'blur' }]
}));

function openAdd() {
  editingId.value = null;
  model.value = createDefaultModel();
  modalVisible.value = true;
}

function openEdit(row: Post) {
  editingId.value = row.id;
  model.value = {
    postCode: row.postCode,
    postName: row.postName,
    orderNum: row.orderNum ?? 0,
    status: row.status ?? '1',
    remark: row.remark ?? ''
  };
  modalVisible.value = true;
}

async function handleSubmit() {
  try {
    await formRef.value?.validate();
  } catch {
    return;
  }
  submitting.value = true;
  const { error } = editingId.value
    ? await fetchUpdatePost(editingId.value, model.value)
    : await fetchCreatePost(model.value);
  submitting.value = false;
  if (!error) {
    window.$message?.success($t('page.manage.saveSuccess'));
    modalVisible.value = false;
    getData();
  }
}

// ---------------- columns ----------------
const columns = computed<DataTableColumns<Post>>(() => [
  { type: 'selection' },
  { key: 'postCode', title: $t('page.managePost.postCode'), minWidth: 120 },
  { key: 'postName', title: $t('page.managePost.postName'), minWidth: 120 },
  { key: 'orderNum', title: $t('page.managePost.orderNum'), width: 70 },
  {
    key: 'status',
    title: $t('page.manage.status'),
    width: 80,
    render: row =>
      h(NTag, { size: 'small', type: row.status === '1' ? 'success' : 'warning' }, () =>
        row.status === '1' ? $t('page.manage.enabled') : $t('page.manage.disabled')
      )
  },
  { key: 'remark', title: $t('page.managePost.remark'), minWidth: 160, ellipsis: { tooltip: true } },
  { key: 'createTime', title: $t('page.manage.createTime'), width: 170 },
  {
    key: 'operate',
    title: $t('common.operate'),
    width: 150,
    fixed: 'right',
    render: row => {
      const btns: VNode[] = [];
      if (hasAuth('sys:post:edit')) {
        btns.push(
          h(NButton, { size: 'small', type: 'primary', ghost: true, onClick: () => openEdit(row) }, () =>
            $t('common.edit')
          )
        );
      }
      if (hasAuth('sys:post:delete')) {
        btns.push(
          h(
            NPopconfirm,
            { onPositiveClick: () => handleDelete([row.id]) },
            {
              default: () => $t('page.managePost.deleteConfirm', { name: row.postName }),
              trigger: () => h(NButton, { size: 'small', type: 'error', ghost: true }, () => $t('common.delete'))
            }
          )
        );
      }
      return h(NSpace, { size: 6 }, () => btns);
    }
  }
]);

onMounted(getData);
</script>

<template>
  <div class="min-h-500px flex-col-stretch gap-12px overflow-hidden lt-sm:overflow-auto">
    <NCard :bordered="false" size="small" class="card-wrapper">
      <NForm
        :model="search"
        label-placement="left"
        :label-width="70"
        inline
        :show-feedback="false"
        class="flex-wrap gap-y-12px"
      >
        <NFormItem :label="$t('page.managePost.postCode')">
          <NInput v-model:value="search.postCode" clearable @keyup.enter="handleSearch" />
        </NFormItem>
        <NFormItem :label="$t('page.managePost.postName')">
          <NInput v-model:value="search.postName" clearable @keyup.enter="handleSearch" />
        </NFormItem>
        <NFormItem :label="$t('page.manage.status')">
          <NSelect
            v-model:value="search.status"
            :options="statusOptions"
            clearable
            :placeholder="$t('page.manage.all')"
            class="w-120px"
          />
        </NFormItem>
        <NFormItem>
          <NSpace>
            <NButton type="primary" @click="handleSearch">{{ $t('common.search') }}</NButton>
            <NButton @click="handleReset">{{ $t('common.reset') }}</NButton>
          </NSpace>
        </NFormItem>
      </NForm>
    </NCard>

    <NCard :title="$t('page.managePost.title')" :bordered="false" size="small" class="card-wrapper sm:flex-1-hidden">
      <template #header-extra>
        <NSpace>
          <NButton v-if="hasAuth('sys:post:add')" type="primary" size="small" @click="openAdd">
            {{ $t('common.add') }}
          </NButton>
          <NPopconfirm v-if="hasAuth('sys:post:delete')" @positive-click="handleDelete(checkedRowKeys as number[])">
            <template #trigger>
              <NButton type="error" ghost size="small" :disabled="!checkedRowKeys.length">
                {{ $t('common.batchDelete') }}{{ checkedRowKeys.length ? `（${checkedRowKeys.length}）` : '' }}
              </NButton>
            </template>
            {{ $t('page.managePost.batchDeleteConfirm', { count: checkedRowKeys.length }) }}
          </NPopconfirm>
        </NSpace>
      </template>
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
        :row-key="(row: Post) => row.id"
        :scroll-x="1000"
        @update:page="onPageChange"
        @update:page-size="onPageSizeChange"
      />
    </NCard>

    <NModal
      v-model:show="modalVisible"
      preset="card"
      :title="editingId ? $t('page.managePost.editPost') : $t('page.managePost.addPost')"
      class="w-520px"
    >
      <NForm ref="formRef" :model="model" :rules="rules" label-placement="left" :label-width="90">
        <NFormItem :label="$t('page.managePost.postCode')" path="postCode">
          <NInput v-model:value="model.postCode" maxlength="64" :placeholder="$t('page.managePost.codeExample')" />
        </NFormItem>
        <NFormItem :label="$t('page.managePost.postName')" path="postName">
          <NInput v-model:value="model.postName" maxlength="64" />
        </NFormItem>
        <NFormItem :label="$t('page.managePost.orderNum')" path="orderNum">
          <NInputNumber v-model:value="model.orderNum" :min="0" class="w-full" />
        </NFormItem>
        <NFormItem :label="$t('page.manage.status')" path="status">
          <NRadioGroup v-model:value="model.status">
            <NRadio v-for="s in statusOptions" :key="s.value" :value="s.value" :label="s.label" />
          </NRadioGroup>
        </NFormItem>
        <NFormItem :label="$t('page.managePost.remark')" path="remark">
          <NInput v-model:value="model.remark" type="textarea" :rows="2" maxlength="500" />
        </NFormItem>
      </NForm>
      <template #footer>
        <NSpace justify="end">
          <NButton @click="modalVisible = false">{{ $t('common.cancel') }}</NButton>
          <NButton type="primary" :loading="submitting" @click="handleSubmit">{{ $t('page.manage.save') }}</NButton>
        </NSpace>
      </template>
    </NModal>
  </div>
</template>

<style scoped></style>
