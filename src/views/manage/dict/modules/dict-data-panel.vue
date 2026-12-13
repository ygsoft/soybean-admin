<script setup lang="ts">
import { computed, h, reactive, ref, watch } from 'vue';
import type { VNode } from 'vue';
import { NButton, NPopconfirm, NSpace, NTag } from 'naive-ui';
import type { FormInst, FormRules } from 'naive-ui';
import { fetchCreateDictData, fetchDeleteDictData, fetchGetDictDataPage, fetchUpdateDictData } from '@/service/api';
import { $t } from '@/locales';
import { useAppStore } from '@/store/modules/app';
import { useDictStore } from '@/store/modules/dict';
import { useAuth } from '@/hooks/business/auth';
import { defaultTransform, useNaivePaginatedTable, useTableOperate } from '@/hooks/common/table';

defineOptions({ name: 'DictDataPanel' });

interface Props {
  type: Api.Dict.DictType | null;
}

const props = defineProps<Props>();

const appStore = useAppStore();
const dictStore = useDictStore();
const { hasAuth } = useAuth();

const TAG_TYPES: Api.Dict.TagType[] = ['default', 'primary', 'success', 'warning', 'error', 'info'];

const statusOptions = computed(() => [
  { label: $t('page.dict.enabled'), value: '1' },
  { label: $t('page.dict.disabled'), value: '2' }
]);

const searchParams = reactive<Api.Dict.DictDataSearchParams>({
  current: 1,
  size: 10,
  dictCode: '',
  keyword: null,
  status: null
});

const title = computed(() =>
  props.type
    ? `${$t('page.dict.dataTitle')}：${props.type.dictName}（${props.type.dictCode}）`
    : $t('page.dict.dataTitle')
);

const { columns, columnChecks, data, getData, getDataByPage, loading, mobilePagination, scrollX } =
  useNaivePaginatedTable({
    api: () => fetchGetDictDataPage(searchParams),
    transform: response => defaultTransform(response),
    // 选中字典类型后才查询
    immediate: false,
    onPaginationParamsChange: params => {
      searchParams.current = params.page ?? 1;
      searchParams.size = params.pageSize ?? 10;
    },
    columns: () => [
      { type: 'selection', align: 'center', width: 48 },
      { key: 'dictValue', title: $t('page.dict.dictValue'), align: 'center', width: 90 },
      {
        key: 'labelZh',
        title: $t('page.dict.preview'),
        align: 'center',
        width: 120,
        render: row => h(NTag, { size: 'small', type: row.tagType || 'default' }, () => row.labelZh)
      },
      {
        key: 'labelEn',
        title: $t('page.dict.labelEn'),
        align: 'center',
        minWidth: 110,
        render: row => row.labelEn ?? '-'
      },
      { key: 'orderNum', title: $t('page.dict.orderNum'), align: 'center', width: 70 },
      {
        key: 'defaultFlag',
        title: $t('page.dict.defaultFlag'),
        align: 'center',
        width: 80,
        render: row => (row.defaultFlag ? h(NTag, { size: 'small', type: 'success' }, () => $t('page.dict.yes')) : '-')
      },
      {
        key: 'status',
        title: $t('page.dict.status'),
        align: 'center',
        width: 80,
        render: row =>
          h(NTag, { size: 'small', type: row.status === '1' ? 'success' : 'warning' }, () =>
            row.status === '1' ? $t('page.dict.enabled') : $t('page.dict.disabled')
          )
      },
      { key: 'remark', title: $t('page.dict.remark'), align: 'center', minWidth: 120, ellipsis: { tooltip: true } },
      {
        key: 'operate',
        title: $t('common.operate'),
        align: 'center',
        width: 140,
        fixed: 'right',
        render: row => {
          const btns: VNode[] = [];
          if (hasAuth('sys:dict:edit')) {
            btns.push(
              h(NButton, { size: 'small', type: 'primary', ghost: true, onClick: () => handleEdit(row.id) }, () =>
                $t('common.edit')
              )
            );
          }
          if (hasAuth('sys:dict:delete')) {
            btns.push(
              h(
                NPopconfirm,
                { onPositiveClick: () => removeData([row.id]) },
                {
                  default: () => $t('common.confirmDelete'),
                  trigger: () => h(NButton, { size: 'small', type: 'error', ghost: true }, () => $t('common.delete'))
                }
              )
            );
          }
          return h(NSpace, { justify: 'center', size: 6 }, () => btns);
        }
      }
    ]
  });

const { drawerVisible, operateType, editingData, handleAdd, handleEdit, checkedRowKeys, onBatchDeleted } =
  useTableOperate(data, 'id', getData);

watch(
  () => props.type?.dictCode,
  code => {
    checkedRowKeys.value = [];
    if (!code) {
      data.value = [];
      return;
    }
    Object.assign(searchParams, { dictCode: code, keyword: null, status: null });
    getDataByPage();
  },
  { immediate: true }
);

function handleReset() {
  Object.assign(searchParams, { keyword: null, status: null });
  getDataByPage();
}

async function removeData(ids: number[]) {
  const { error } = await fetchDeleteDictData(ids);
  if (!error) {
    dictStore.invalidate(searchParams.dictCode);
    await onBatchDeleted();
  }
}

function confirmBatchDelete() {
  const ids = checkedRowKeys.value.map(Number).filter(id => !Number.isNaN(id));
  if (!ids.length) return;
  window.$dialog?.warning({
    title: $t('common.tip'),
    content: $t('page.dict.batchDeleteConfirm', { count: ids.length }),
    positiveText: $t('common.confirm'),
    negativeText: $t('common.cancel'),
    onPositiveClick: () => removeData(ids)
  });
}

// ---------------- edit drawer ----------------
const submitting = ref(false);
const formRef = ref<FormInst | null>(null);

function createModel(): Api.Dict.DictDataEdit {
  return {
    dictCode: searchParams.dictCode,
    dictValue: '',
    labelZh: '',
    labelEn: '',
    tagType: 'default',
    orderNum: (data.value.length + 1) * 10,
    status: '1',
    defaultFlag: false,
    remark: ''
  };
}

const model = ref<Api.Dict.DictDataEdit>(createModel());

const rules = computed<FormRules>(() => ({
  dictValue: [{ required: true, message: $t('page.dict.formDictValue'), trigger: 'blur' }],
  labelZh: [{ required: true, message: $t('page.dict.formLabelZh'), trigger: 'blur' }]
}));

watch(drawerVisible, visible => {
  if (!visible) return;
  if (operateType.value === 'edit' && editingData.value) {
    const r = editingData.value;
    model.value = {
      dictCode: r.dictCode,
      dictValue: r.dictValue,
      labelZh: r.labelZh,
      labelEn: r.labelEn ?? '',
      tagType: r.tagType || 'default',
      orderNum: r.orderNum ?? 0,
      status: r.status ?? '1',
      defaultFlag: Boolean(r.defaultFlag),
      remark: r.remark ?? ''
    };
  } else {
    model.value = createModel();
  }
  formRef.value?.restoreValidation();
});

async function handleSubmit() {
  try {
    await formRef.value?.validate();
  } catch {
    return;
  }
  submitting.value = true;
  const { error } =
    operateType.value === 'edit' && editingData.value
      ? await fetchUpdateDictData(editingData.value.id, model.value)
      : await fetchCreateDictData(model.value);
  submitting.value = false;
  if (!error) {
    window.$message?.success(operateType.value === 'add' ? $t('common.addSuccess') : $t('common.updateSuccess'));
    dictStore.invalidate(model.value.dictCode);
    drawerVisible.value = false;
    getData();
  }
}
</script>

<template>
  <NCard :title="title" :bordered="false" size="small" class="card-wrapper flex-col-stretch">
    <template #header-extra>
      <TableHeaderOperation v-model:columns="columnChecks" :loading="loading" @refresh="getData">
        <!-- 外面包一层 NSpace：按钮全被 v-if 隐藏时，组件不会改为显示自带的默认按钮 -->
        <template #default>
          <NSpace :size="12" wrap>
            <NButton
              v-if="hasAuth('sys:dict:add')"
              size="small"
              ghost
              type="primary"
              :disabled="!type"
              @click="handleAdd"
            >
              <template #icon>
                <icon-ic-round-plus class="text-icon" />
              </template>
              {{ $t('common.add') }}
            </NButton>
            <NButton
              v-if="hasAuth('sys:dict:delete')"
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

    <NEmpty v-if="!type" :description="$t('page.dict.selectTypeFirst')" class="py-60px" />
    <template v-else>
      <div class="mb-12px flex gap-8px">
        <NInput
          v-model:value="searchParams.keyword"
          clearable
          size="small"
          :placeholder="$t('page.dict.dataKeyword')"
          class="max-w-260px"
          @keyup.enter="getDataByPage()"
        />
        <NSelect
          v-model:value="searchParams.status"
          :options="statusOptions"
          clearable
          size="small"
          :placeholder="$t('page.dict.status')"
          class="w-100px"
        />
        <NButton size="small" type="primary" ghost @click="getDataByPage()">{{ $t('common.search') }}</NButton>
        <NButton size="small" @click="handleReset">{{ $t('common.reset') }}</NButton>
      </div>
      <NDataTable
        v-model:checked-row-keys="checkedRowKeys"
        :columns="columns"
        :data="data"
        size="small"
        :max-height="appStore.isMobile ? undefined : 'calc(100vh - 330px)'"
        :scroll-x="scrollX"
        :loading="loading"
        remote
        :row-key="row => row.id"
        :pagination="mobilePagination"
      />
    </template>

    <NDrawer v-model:show="drawerVisible" display-directive="show" :width="420">
      <NDrawerContent :title="operateType === 'add' ? $t('page.dict.addData') : $t('page.dict.editData')" closable>
        <NForm ref="formRef" :model="model" :rules="rules" label-placement="top">
          <NFormItem :label="$t('page.dict.dictValue')" path="dictValue">
            <NInput v-model:value="model.dictValue" maxlength="64" :placeholder="$t('page.dict.formDictValue')" />
          </NFormItem>
          <NFormItem :label="$t('page.dict.labelZh')" path="labelZh">
            <NInput v-model:value="model.labelZh" maxlength="100" :placeholder="$t('page.dict.formLabelZh')" />
          </NFormItem>
          <NFormItem :label="$t('page.dict.labelEn')" path="labelEn">
            <NInput v-model:value="model.labelEn" maxlength="100" :placeholder="$t('page.dict.formLabelEn')" />
          </NFormItem>
          <NFormItem :label="$t('page.dict.tagType')" path="tagType">
            <NSpace :size="8">
              <NTag
                v-for="t in TAG_TYPES"
                :key="t"
                :type="t"
                size="small"
                checkable
                :checked="model.tagType === t"
                :bordered="model.tagType === t"
                class="cursor-pointer"
                @update:checked="model.tagType = t"
              >
                {{ model.labelZh || t }}
              </NTag>
            </NSpace>
          </NFormItem>
          <NFormItem :label="$t('page.dict.orderNum')" path="orderNum">
            <NInputNumber v-model:value="model.orderNum" :min="0" class="w-full" />
          </NFormItem>
          <NFormItem :label="$t('page.dict.status')" path="status">
            <NRadioGroup v-model:value="model.status">
              <NRadio v-for="item in statusOptions" :key="item.value" :value="item.value" :label="item.label" />
            </NRadioGroup>
          </NFormItem>
          <NFormItem :label="$t('page.dict.defaultFlag')" path="defaultFlag">
            <NSwitch v-model:value="model.defaultFlag" />
          </NFormItem>
          <NFormItem :label="$t('page.dict.remark')" path="remark">
            <NInput v-model:value="model.remark" type="textarea" :rows="2" maxlength="500" show-count />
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

<style scoped></style>
