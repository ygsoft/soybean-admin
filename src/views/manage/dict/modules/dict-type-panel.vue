<script setup lang="ts">
import { computed, h, reactive, ref, watch } from 'vue';
import type { VNode } from 'vue';
import { NButton, NPopconfirm, NSpace, NTag } from 'naive-ui';
import type { FormInst, FormRules } from 'naive-ui';
import {
  fetchCreateDictType,
  fetchDeleteDictTypes,
  fetchGetDictTypePage,
  fetchRefreshDictCache,
  fetchUpdateDictType
} from '@/service/api';
import { $t } from '@/locales';
import { useAppStore } from '@/store/modules/app';
import { useDictStore } from '@/store/modules/dict';
import { useAuth } from '@/hooks/business/auth';
import { defaultTransform, useNaivePaginatedTable } from '@/hooks/common/table';

defineOptions({ name: 'DictTypePanel' });

const current = defineModel<Api.Dict.DictType | null>('current', { default: null });

const appStore = useAppStore();
const dictStore = useDictStore();
const { hasAuth } = useAuth();

const statusOptions = computed(() => [
  { label: $t('page.dict.enabled'), value: '1' },
  { label: $t('page.dict.disabled'), value: '2' }
]);

const searchParams = reactive<Api.Dict.DictTypeSearchParams>({ current: 1, size: 10, keyword: null, status: null });

const { columns, data, getData, getDataByPage, loading, mobilePagination } = useNaivePaginatedTable({
  api: () => fetchGetDictTypePage(searchParams),
  transform: response => defaultTransform(response),
  onPaginationParamsChange: params => {
    searchParams.current = params.page ?? 1;
    searchParams.size = params.pageSize ?? 10;
  },
  columns: () => [
    {
      key: 'dictName',
      title: $t('page.dict.dictName'),
      minWidth: 120,
      render: row =>
        h('div', { class: 'leading-18px' }, [
          h('div', {}, [
            row.dictName,
            row.builtin ? h(NTag, { size: 'tiny', class: 'ml-6px' }, () => $t('page.dict.builtin')) : null,
            row.status === '2'
              ? h(NTag, { size: 'tiny', type: 'warning', class: 'ml-6px' }, () => $t('page.dict.disabled'))
              : null
          ]),
          h('div', { class: 'text-12px text-#999' }, row.dictCode)
        ])
    },
    {
      key: 'operate',
      title: $t('common.operate'),
      align: 'center',
      width: 130,
      render: row => {
        const btns: VNode[] = [];
        if (hasAuth('sys:dict:edit')) {
          btns.push(
            h(
              NButton,
              {
                size: 'tiny',
                type: 'primary',
                ghost: true,
                onClick: (e: MouseEvent) => (e.stopPropagation(), openEdit(row))
              },
              () => $t('common.edit')
            )
          );
        }
        if (hasAuth('sys:dict:delete') && !row.builtin) {
          btns.push(
            h(
              NPopconfirm,
              { onPositiveClick: () => handleDelete(row) },
              {
                default: () => $t('page.dict.deleteTypeConfirm'),
                trigger: () =>
                  h(
                    NButton,
                    { size: 'tiny', type: 'error', ghost: true, onClick: (e: MouseEvent) => e.stopPropagation() },
                    () => $t('common.delete')
                  )
              }
            )
          );
        }
        return h(NSpace, { justify: 'center', size: 4 }, () => btns);
      }
    }
  ]
});

/** 加载完后默认选中第一个；当前选中的被删掉时也重新选 */
watch(data, list => {
  if (!list.length) {
    current.value = null;
    return;
  }
  const still = current.value && list.find(item => item.id === current.value?.id);
  current.value = still || list[0];
});

function rowProps(row: Api.Dict.DictType) {
  return {
    class: row.id === current.value?.id ? 'dict-type-row--active' : '',
    style: 'cursor: pointer',
    onClick: () => {
      current.value = row;
    }
  };
}

function handleReset() {
  Object.assign(searchParams, { keyword: null, status: null });
  getDataByPage();
}

async function handleDelete(row: Api.Dict.DictType) {
  const { error } = await fetchDeleteDictTypes([row.id]);
  if (!error) {
    window.$message?.success($t('common.deleteSuccess'));
    dictStore.invalidate(row.dictCode);
    getData();
  }
}

async function handleRefreshCache() {
  const { error } = await fetchRefreshDictCache();
  if (!error) {
    dictStore.invalidate();
    window.$message?.success($t('page.dict.refreshCacheSuccess'));
  }
}

// ---------------- edit drawer ----------------
const drawerVisible = ref(false);
const editing = ref<Api.Dict.DictType | null>(null);
const submitting = ref(false);
const formRef = ref<FormInst | null>(null);

function createModel(): Api.Dict.DictTypeEdit {
  return { dictCode: '', dictName: '', status: '1', remark: '' };
}

const model = ref<Api.Dict.DictTypeEdit>(createModel());

const rules = computed<FormRules>(() => ({
  dictCode: [
    { required: true, message: $t('page.dict.formDictCode'), trigger: 'blur' },
    { pattern: /^[a-z][a-z0-9_]*$/, message: $t('page.dict.ruleDictCode'), trigger: 'blur' }
  ],
  dictName: [{ required: true, message: $t('page.dict.formDictName'), trigger: 'blur' }]
}));

function openAdd() {
  editing.value = null;
  model.value = createModel();
  drawerVisible.value = true;
}

function openEdit(row: Api.Dict.DictType) {
  editing.value = row;
  model.value = { dictCode: row.dictCode, dictName: row.dictName, status: row.status ?? '1', remark: row.remark ?? '' };
  drawerVisible.value = true;
}

async function handleSubmit() {
  try {
    await formRef.value?.validate();
  } catch {
    return;
  }
  submitting.value = true;
  const { error } = editing.value
    ? await fetchUpdateDictType(editing.value.id, model.value)
    : await fetchCreateDictType(model.value);
  submitting.value = false;
  if (!error) {
    window.$message?.success(editing.value ? $t('common.updateSuccess') : $t('common.addSuccess'));
    dictStore.invalidate(editing.value ? [editing.value.dictCode, model.value.dictCode] : model.value.dictCode);
    drawerVisible.value = false;
    getData();
  }
}
</script>

<template>
  <NCard :title="$t('page.dict.typeTitle')" :bordered="false" size="small" class="card-wrapper flex-col-stretch">
    <template #header-extra>
      <NSpace :size="8">
        <NButton v-if="hasAuth('sys:dict:add')" size="small" ghost type="primary" @click="openAdd">
          <template #icon>
            <icon-ic-round-plus class="text-icon" />
          </template>
          {{ $t('common.add') }}
        </NButton>
        <NButton v-if="hasAuth('sys:dict:edit')" size="small" @click="handleRefreshCache">
          {{ $t('page.dict.refreshCache') }}
        </NButton>
      </NSpace>
    </template>
    <div class="mb-12px flex gap-8px">
      <NInput
        v-model:value="searchParams.keyword"
        clearable
        size="small"
        :placeholder="$t('page.dict.typeKeyword')"
        @keyup.enter="getDataByPage()"
      />
      <NSelect
        v-model:value="searchParams.status"
        :options="statusOptions"
        clearable
        size="small"
        :placeholder="$t('page.dict.status')"
        class="w-100px shrink-0"
      />
      <NButton size="small" type="primary" ghost @click="getDataByPage()">{{ $t('common.search') }}</NButton>
      <NButton size="small" @click="handleReset">{{ $t('common.reset') }}</NButton>
    </div>
    <NDataTable
      :columns="columns"
      :data="data"
      size="small"
      :max-height="appStore.isMobile ? undefined : 'calc(100vh - 330px)'"
      :loading="loading"
      remote
      :row-key="row => row.id"
      :row-props="rowProps"
      :pagination="mobilePagination"
      class="flex-1"
    />

    <NDrawer v-model:show="drawerVisible" display-directive="show" :width="420">
      <NDrawerContent :title="editing ? $t('page.dict.editType') : $t('page.dict.addType')" closable>
        <NForm ref="formRef" :model="model" :rules="rules" label-placement="top">
          <NFormItem :label="$t('page.dict.dictCode')" path="dictCode">
            <NInput
              v-model:value="model.dictCode"
              :disabled="Boolean(editing?.builtin)"
              maxlength="64"
              :placeholder="$t('page.dict.formDictCode')"
            />
          </NFormItem>
          <NFormItem :label="$t('page.dict.dictName')" path="dictName">
            <NInput v-model:value="model.dictName" maxlength="64" :placeholder="$t('page.dict.formDictName')" />
          </NFormItem>
          <NFormItem :label="$t('page.dict.status')" path="status">
            <NRadioGroup v-model:value="model.status">
              <NRadio v-for="item in statusOptions" :key="item.value" :value="item.value" :label="item.label" />
            </NRadioGroup>
          </NFormItem>
          <NFormItem :label="$t('page.dict.remark')" path="remark">
            <NInput v-model:value="model.remark" type="textarea" :rows="3" maxlength="500" show-count />
          </NFormItem>
        </NForm>
        <template #footer>
          <NSpace :size="16">
            <NButton @click="drawerVisible = false">{{ $t('common.cancel') }}</NButton>
            <NButton type="primary" :loading="submitting" @click="handleSubmit">{{ $t('common.confirm') }}</NButton>
          </NSpace>
        </template>
      </NDrawerContent>
    </NDrawer>
  </NCard>
</template>

<style scoped>
:deep(.dict-type-row--active td) {
  background-color: rgb(var(--primary-color) / 0.08) !important;
}
</style>
