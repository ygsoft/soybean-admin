<script setup lang="ts">
import { computed, h, onMounted, reactive, ref } from 'vue';
import type { VNode } from 'vue';
import { NButton, NPopconfirm, NSpace, NTag } from 'naive-ui';
import type { DataTableColumns, DataTableRowKey, FormInst, FormRules, PaginationProps, TreeOption } from 'naive-ui';
import {
  fetchCreateRole,
  fetchDeleteRoles,
  fetchGetMenuTree,
  fetchGetRoleMenuIds,
  fetchGetRolePage,
  fetchUpdateRole,
  fetchUpdateRoleMenus
} from '@/service/api';
import { useAppStore } from '@/store/modules/app';
import { useAuth } from '@/hooks/business/auth';

defineOptions({ name: 'ManageRole' });

type Role = Api.SystemManage.Role;

const SUPER_ROLE = import.meta.env.VITE_STATIC_SUPER_ROLE || 'R_SUPER';

const { hasAuth } = useAuth();
const appStore = useAppStore();

const statusOptions = [
  { label: '启用', value: '1' },
  { label: '禁用', value: '2' }
];

// ---------------- list ----------------
const search = reactive<Api.SystemManage.RoleSearchParams>({
  current: 1,
  size: 10,
  roleName: null,
  roleCode: null,
  status: null
});
const loading = ref(false);
const data = ref<Role[]>([]);
const checkedRowKeys = ref<DataTableRowKey[]>([]);
const pagination = reactive<PaginationProps>({
  page: 1,
  pageSize: 10,
  itemCount: 0,
  showSizePicker: true,
  pageSizes: [10, 20, 50],
  prefix: info => `共 ${info.itemCount ?? 0} 条`
});
const rowKey = (row: Role) => row.id;

async function getData() {
  loading.value = true;
  search.current = pagination.page ?? 1;
  search.size = pagination.pageSize ?? 10;
  const { data: res, error } = await fetchGetRolePage(search);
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
  Object.assign(search, { roleName: null, roleCode: null, status: null });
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
  const { error } = await fetchDeleteRoles(ids);
  if (!error) {
    window.$message?.success('删除成功');
    getData();
  }
}

// ---------------- edit modal ----------------
const modalVisible = ref(false);
const editingRole = ref<Role | null>(null);
const submitting = ref(false);
const formRef = ref<FormInst | null>(null);

function createDefaultModel(): Api.SystemManage.RoleEdit {
  return { roleName: '', roleCode: '', roleDesc: '', status: '1' };
}
const model = ref<Api.SystemManage.RoleEdit>(createDefaultModel());

const rules: FormRules = {
  roleName: [{ required: true, message: '请输入角色名称', trigger: 'blur' }],
  roleCode: [{ required: true, message: '请输入角色编码', trigger: 'blur' }]
};

const isEditingSuper = computed(() => editingRole.value?.roleCode === SUPER_ROLE);

function openAdd() {
  editingRole.value = null;
  model.value = createDefaultModel();
  modalVisible.value = true;
}

function openEdit(row: Role) {
  editingRole.value = row;
  model.value = {
    roleName: row.roleName,
    roleCode: row.roleCode,
    roleDesc: row.roleDesc ?? '',
    status: row.status ?? '1'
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
  const { error } = editingRole.value
    ? await fetchUpdateRole(editingRole.value.id, model.value)
    : await fetchCreateRole(model.value);
  submitting.value = false;
  if (!error) {
    window.$message?.success('保存成功');
    modalVisible.value = false;
    getData();
  }
}

// ---------------- permission modal ----------------
const permVisible = ref(false);
const permRole = ref<Role | null>(null);
const permLoading = ref(false);
const permSaving = ref(false);
const menuTree = ref<TreeOption[]>([]);
const checkedKeys = ref<number[]>([]);
const indeterminateKeys = ref<number[]>([]);
const leafIds = new Set<number>();

function toTreeOptions(menus: Api.SystemManage.Menu[]): TreeOption[] {
  return menus
    .filter(m => !m.constant)
    .map(m => {
      const children = m.children?.length ? toTreeOptions(m.children) : undefined;
      if (!children?.length) leafIds.add(m.id);
      return {
        key: m.id,
        label: m.menuType === '3' ? `${m.menuName}（${m.buttonCode}）` : m.menuName,
        children: children?.length ? children : undefined
      };
    });
}

async function openPermission(row: Role) {
  permRole.value = row;
  permVisible.value = true;
  permLoading.value = true;
  checkedKeys.value = [];
  indeterminateKeys.value = [];
  const [treeRes, idsRes] = await Promise.all([fetchGetMenuTree(), fetchGetRoleMenuIds(row.id)]);
  permLoading.value = false;
  if (!treeRes.error) {
    leafIds.clear();
    menuTree.value = toTreeOptions(treeRes.data);
  }
  if (!idsRes.error) {
    // 级联模式下只回显叶子节点，父节点的勾选状态由组件自动计算
    checkedKeys.value = idsRes.data.filter(id => leafIds.has(id));
  }
}

function onCheckedKeys(keys: Array<string | number>) {
  checkedKeys.value = keys as number[];
}

function onIndeterminateKeys(keys: Array<string | number>) {
  indeterminateKeys.value = keys as number[];
}

async function handleSavePermission() {
  if (!permRole.value) return;
  permSaving.value = true;
  const menuIds = [...new Set([...checkedKeys.value, ...indeterminateKeys.value])];
  const { error } = await fetchUpdateRoleMenus(permRole.value.id, menuIds);
  permSaving.value = false;
  if (!error) {
    window.$message?.success('权限已保存，相关用户重新登录后生效');
    permVisible.value = false;
  }
}

// ---------------- columns ----------------
const columns = computed<DataTableColumns<Role>>(() => [
  { type: 'selection', disabled: row => row.roleCode === SUPER_ROLE },
  { key: 'roleName', title: '角色名称', minWidth: 120 },
  { key: 'roleCode', title: '角色编码', minWidth: 120 },
  { key: 'roleDesc', title: '描述', minWidth: 160 },
  {
    key: 'status',
    title: '状态',
    width: 80,
    render: row =>
      h(NTag, { size: 'small', type: row.status === '1' ? 'success' : 'warning' }, () =>
        row.status === '1' ? '启用' : '禁用'
      )
  },
  { key: 'createTime', title: '创建时间', width: 170 },
  {
    key: 'operate',
    title: '操作',
    width: 230,
    fixed: 'right',
    render: row => {
      const isSuper = row.roleCode === SUPER_ROLE;
      const btns: VNode[] = [];
      if (hasAuth('sys:role:edit')) {
        btns.push(
          h(NButton, { size: 'small', type: 'primary', ghost: true, onClick: () => openEdit(row) }, () => '编辑')
        );
      }
      if (hasAuth('sys:role:assignMenu') && !isSuper) {
        btns.push(h(NButton, { size: 'small', onClick: () => openPermission(row) }, () => '分配权限'));
      }
      if (hasAuth('sys:role:delete') && !isSuper) {
        btns.push(
          h(
            NPopconfirm,
            { onPositiveClick: () => handleDelete([row.id]) },
            {
              default: () => `确认删除角色「${row.roleName}」？`,
              trigger: () => h(NButton, { size: 'small', type: 'error', ghost: true }, () => '删除')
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
        <NFormItem label="角色名称">
          <NInput v-model:value="search.roleName" clearable placeholder="角色名称" @keyup.enter="handleSearch" />
        </NFormItem>
        <NFormItem label="角色编码">
          <NInput v-model:value="search.roleCode" clearable placeholder="角色编码" @keyup.enter="handleSearch" />
        </NFormItem>
        <NFormItem label="状态">
          <NSelect
            v-model:value="search.status"
            :options="statusOptions"
            clearable
            placeholder="全部"
            class="w-120px"
          />
        </NFormItem>
        <NFormItem>
          <NSpace>
            <NButton type="primary" @click="handleSearch">查询</NButton>
            <NButton @click="handleReset">重置</NButton>
          </NSpace>
        </NFormItem>
      </NForm>
    </NCard>

    <NCard title="角色列表" :bordered="false" size="small" class="card-wrapper sm:flex-1-hidden">
      <template #header-extra>
        <NSpace>
          <NButton v-if="hasAuth('sys:role:add')" type="primary" size="small" @click="openAdd">新增</NButton>
          <NPopconfirm v-if="hasAuth('sys:role:delete')" @positive-click="handleDelete(checkedRowKeys as number[])">
            <template #trigger>
              <NButton type="error" ghost size="small" :disabled="!checkedRowKeys.length">
                批量删除{{ checkedRowKeys.length ? `（${checkedRowKeys.length}）` : '' }}
              </NButton>
            </template>
            确认删除选中的 {{ checkedRowKeys.length }} 个角色？
          </NPopconfirm>
        </NSpace>
      </template>
      <NDataTable
        :flex-height="!appStore.isMobile"
        class="sm:h-full"
        v-model:checked-row-keys="checkedRowKeys"
        remote
        size="small"
        :columns="columns"
        :data="data"
        :loading="loading"
        :pagination="pagination"
        :row-key="rowKey"
        :scroll-x="1000"
        @update:page="onPageChange"
        @update:page-size="onPageSizeChange"
      />
    </NCard>

    <NModal v-model:show="modalVisible" preset="card" :title="editingRole ? '编辑角色' : '新增角色'" class="w-520px">
      <NForm ref="formRef" :model="model" :rules="rules" label-placement="left" :label-width="80">
        <NFormItem label="角色名称" path="roleName">
          <NInput v-model:value="model.roleName" placeholder="如：财务" />
        </NFormItem>
        <NFormItem label="角色编码" path="roleCode">
          <NInput v-model:value="model.roleCode" :disabled="isEditingSuper" placeholder="如：R_FINANCE" />
        </NFormItem>
        <NFormItem label="描述" path="roleDesc">
          <NInput v-model:value="model.roleDesc" type="textarea" :rows="2" placeholder="角色描述" />
        </NFormItem>
        <NFormItem label="状态" path="status">
          <NRadioGroup v-model:value="model.status" :disabled="isEditingSuper">
            <NRadio v-for="s in statusOptions" :key="s.value" :value="s.value" :label="s.label" />
          </NRadioGroup>
        </NFormItem>
      </NForm>
      <template #footer>
        <NSpace justify="end">
          <NButton @click="modalVisible = false">取消</NButton>
          <NButton type="primary" :loading="submitting" @click="handleSubmit">保存</NButton>
        </NSpace>
      </template>
    </NModal>

    <NModal v-model:show="permVisible" preset="card" :title="`分配权限：${permRole?.roleName ?? ''}`" class="w-520px">
      <NSpin :show="permLoading">
        <NScrollbar class="max-h-60vh">
          <NTree
            checkable
            cascade
            block-line
            default-expand-all
            :data="menuTree"
            :checked-keys="checkedKeys"
            @update:checked-keys="onCheckedKeys"
            @update:indeterminate-keys="onIndeterminateKeys"
          />
        </NScrollbar>
      </NSpin>
      <template #footer>
        <NSpace justify="end">
          <NButton @click="permVisible = false">取消</NButton>
          <NButton type="primary" :loading="permSaving" @click="handleSavePermission">保存</NButton>
        </NSpace>
      </template>
    </NModal>
  </div>
</template>

<style scoped></style>
