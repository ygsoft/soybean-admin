<script setup lang="ts">
import { h, reactive, ref } from 'vue';
import type { VNode } from 'vue';
import { NButton, NPopconfirm, NSpace } from 'naive-ui';
import { exportProducts, fetchDeleteProducts, fetchGetProductPage } from '@/service/api';
import { $t } from '@/locales';
import { useAppStore } from '@/store/modules/app';
import { useAuth } from '@/hooks/business/auth';
import { defaultTransform, useNaivePaginatedTable, useTableOperate } from '@/hooks/common/table';
import DictTag from '@/components/custom/dict-tag.vue';
import ProductOperateDrawer from './modules/product-operate-drawer.vue';
import ProductSearch from './modules/product-search.vue';

defineOptions({ name: 'DemoProduct' });

const appStore = useAppStore();
const { hasAuth } = useAuth();

function getInitSearchParams(): Api.Demo.ProductSearchParams {
  return {
    current: 1,
    size: 10,
    productName: null,
    category: null,
    status: null,
    minPrice: null,
    maxPrice: null,
    remark: null,
    createTimeStart: null,
    createTimeEnd: null
  };
}

const searchParams = reactive(getInitSearchParams());

const { columns, columnChecks, data, getData, getDataByPage, loading, mobilePagination, scrollX } =
  useNaivePaginatedTable({
    api: () => fetchGetProductPage(searchParams),
    transform: response => defaultTransform(response),
    onPaginationParamsChange: params => {
      searchParams.current = params.page ?? 1;
      searchParams.size = params.pageSize ?? 10;
    },
    columns: () => [
      { type: 'selection', align: 'center', width: 48 },
      { key: 'index', title: $t('common.index'), align: 'center', width: 64, render: (_, index) => index + 1 },
      { key: 'productName', title: $t('page.demo.product.productName'), align: 'center', minWidth: 160 },
      {
        key: 'category',
        title: $t('page.demo.product.category'),
        align: 'center',
        width: 90,
        render: row => h(DictTag, { dict: 'product_category', value: row.category })
      },
      {
        key: 'price',
        title: $t('page.demo.product.price'),
        align: 'center',
        width: 110,
        render: row => row.price.toFixed(2)
      },
      { key: 'stock', title: $t('page.demo.product.stock'), align: 'center', width: 90 },
      {
        key: 'status',
        title: $t('page.demo.product.status'),
        align: 'center',
        width: 90,
        render: row => h(DictTag, { dict: 'product_status', value: row.status })
      },
      {
        key: 'remark',
        title: $t('page.demo.product.remark'),
        align: 'center',
        minWidth: 160,
        ellipsis: { tooltip: true }
      },
      {
        key: 'deptName',
        title: $t('page.demo.product.deptName'),
        align: 'center',
        width: 110,
        render: row => row.deptName ?? '-'
      },
      { key: 'createBy', title: $t('page.demo.product.createBy'), align: 'center', width: 100 },
      { key: 'createTime', title: $t('page.demo.product.createTime'), align: 'center', width: 170 },
      {
        key: 'operate',
        title: $t('common.operate'),
        align: 'center',
        width: 140,
        fixed: 'right',
        render: row => {
          const btns: VNode[] = [];
          if (hasAuth('demo:product:edit')) {
            btns.push(
              h(NButton, { type: 'primary', ghost: true, size: 'small', onClick: () => handleEdit(row.id) }, () =>
                $t('common.edit')
              )
            );
          }
          if (hasAuth('demo:product:delete')) {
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

/** 批量删除：用对话框确认（不依赖 Popconfirm 包裹禁用按钮的触发） */
function confirmBatchDelete() {
  const ids = checkedRowKeys.value.map(Number).filter(id => !Number.isNaN(id));
  if (!ids.length) {
    window.$message?.warning($t('page.demo.product.selectFirst'));
    return;
  }
  window.$dialog?.warning({
    title: $t('common.tip'),
    content: $t('page.demo.product.batchDeleteConfirm', { count: ids.length }),
    positiveText: $t('common.confirm'),
    negativeText: $t('common.cancel'),
    onPositiveClick: async () => {
      const { error } = await fetchDeleteProducts(ids);
      if (!error) await onBatchDeleted();
    }
  });
}

async function handleDelete(id: number) {
  const { error } = await fetchDeleteProducts([id]);
  if (!error) onDeleted();
}

function resetSearchParams() {
  Object.assign(searchParams, getInitSearchParams());
  getDataByPage();
}

const exporting = ref(false);

async function handleExport() {
  exporting.value = true;
  await exportProducts(searchParams);
  exporting.value = false;
}
</script>

<template>
  <div class="min-h-500px flex-col-stretch gap-16px overflow-hidden lt-sm:overflow-auto">
    <ProductSearch v-model:model="searchParams" @reset="resetSearchParams" @search="getDataByPage" />
    <NCard :title="$t('page.demo.product.title')" :bordered="false" size="small" class="card-wrapper sm:flex-1-hidden">
      <template #header-extra>
        <TableHeaderOperation v-model:columns="columnChecks" :loading="loading" @refresh="getData">
          <!--
            覆盖默认的新增/批量删除按钮，按权限显示。
            注意：外面必须包一层始终渲染的元素（NSpace）。如果插槽里的按钮全被 v-if 隐藏，
            Vue 会把插槽当成空的，转而显示 TableHeaderOperation 自带的默认按钮（不受权限控制）。
          -->
          <template #default>
            <NSpace :size="12" wrap>
              <NButton v-if="hasAuth('demo:product:add')" size="small" ghost type="primary" @click="handleAdd">
                <template #icon>
                  <icon-ic-round-plus class="text-icon" />
                </template>
                {{ $t('common.add') }}
              </NButton>
              <NButton
                v-if="hasAuth('demo:product:delete')"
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
          <template #suffix>
            <NButton v-if="hasAuth('demo:product:export')" size="small" :loading="exporting" @click="handleExport">
              <template #icon>
                <icon-mdi-file-excel-outline class="text-icon" />
              </template>
              {{ $t('page.demo.product.export') }}
            </NButton>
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
      <ProductOperateDrawer
        v-model:visible="drawerVisible"
        :operate-type="operateType"
        :row-data="editingData"
        @submitted="getDataByPage"
      />
    </NCard>
  </div>
</template>

<style scoped></style>
