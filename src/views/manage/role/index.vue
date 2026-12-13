<script setup lang="ts">
import { computed, h, onMounted, reactive, ref } from 'vue';
import type { VNode } from 'vue';
import { NButton, NPopconfirm, NSpace, NTag } from 'naive-ui';
import type { DataTableColumns, DataTableRowKey, FormInst, FormRules, PaginationProps, TreeOption } from 'naive-ui';
import {
  fetchCreateRole,
  fetchDeleteRoles,
  fetchGetDeptOptions,
  fetchGetRoleDataScope,
  fetchGetMenuTree,
  fetchGetRoleMenuIds,
  fetchGetRolePage,
  fetchUpdateRole,
  fetchUpdateRoleDataScope,
  fetchUpdateRoleMenus
} from '@/service/api';
import { $t } from '@/locales';
import { useAppStore } from '@/store/modules/app';
import { useAuth } from '@/hooks/business/auth';
import DictTag from '@/components/custom/dict-tag.vue';

defineOptions({ name: 'ManageRole' });

type Role = Api.SystemManage.Role;

const SUPER_ROLE = import.meta.env.VITE_STATIC_SUPER_ROLE || 'R_SUPER';

const { hasAuth } = useAuth();
const appStore = useAppStore();

const statusOptions = computed(() => [
  { label: $t('page.manage.enabled'), value: '1' },
  { label: $t('page.manage.disabled'), value: '2' }
]);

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
  prefix: info => $t('datatable.itemCount', { total: info.itemCount ?? 0 })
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
    window.$message?.success($t('common.deleteSuccess'));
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

const rules = computed<FormRules>(() => ({
  roleName: [{ required: true, message: $t('page.manageRole.formRoleName'), trigger: 'blur' }],
  roleCode: [{ required: true, message: $t('page.manageRole.formRoleCode'), trigger: 'blur' }]
}));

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
    window.$message?.success($t('page.manage.saveSuccess'));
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
    window.$message?.success($t('page.manageRole.permissionSaved'));
    permVisible.value = false;
  }
}

// ---------------- data scope modal ----------------
const scopeVisible = ref(false);
const scopeRole = ref<Role | null>(null);
const scopeLoading = ref(false);
const scopeSaving = ref(false);
const scopeModel = reactive<Api.SystemManage.RoleDataScope>({ dataScope: '5', deptIds: [] });
const scopeDeptTree = ref<Api.SystemManage.Dept[]>([]);
const scopeExpandAll = ref(true);

/** 自定义部门时，勾选一个部门可以一并勾选它的下级 */
function collectIds(list: Api.SystemManage.Dept[], ids: number[] = []) {
  list.forEach(d => {
    ids.push(d.id);
    if (d.children?.length) collectIds(d.children, ids);
  });
  return ids;
}

async function openDataScope(row: Role) {
  scopeRole.value = row;
  scopeVisible.value = true;
  scopeLoading.value = true;
  const [scopeRes, deptRes] = await Promise.all([fetchGetRoleDataScope(row.id), fetchGetDeptOptions()]);
  scopeLoading.value = false;
  if (!scopeRes.error) {
    scopeModel.dataScope = scopeRes.data.dataScope;
    scopeModel.deptIds = [...scopeRes.data.deptIds];
  }
  if (!deptRes.error) scopeDeptTree.value = deptRes.data;
}

function checkAllDepts(all: boolean) {
  scopeModel.deptIds = all ? collectIds(scopeDeptTree.value) : [];
}

async function handleSaveDataScope() {
  if (!scopeRole.value) return;
  if (scopeModel.dataScope === '2' && !scopeModel.deptIds.length) {
    window.$message?.error($t('page.manageRole.selectDepts'));
    return;
  }
  scopeSaving.value = true;
  const { error } = await fetchUpdateRoleDataScope(scopeRole.value.id, {
    dataScope: scopeModel.dataScope,
    deptIds: scopeModel.dataScope === '2' ? scopeModel.deptIds : []
  });
  scopeSaving.value = false;
  if (!error) {
    window.$message?.success($t('page.manageRole.dataScopeSaved'));
    scopeVisible.value = false;
    getData();
  }
}

// ---------------- columns ----------------
const columns = computed<DataTableColumns<Role>>(() => [
  { type: 'selection', disabled: row => row.roleCode === SUPER_ROLE },
  { key: 'roleName', title: $t('page.manageRole.roleName'), minWidth: 120 },
  { key: 'roleCode', title: $t('page.manageRole.roleCode'), minWidth: 120 },
  { key: 'roleDesc', title: $t('page.manageRole.roleDesc'), minWidth: 160 },
  {
    key: 'dataScope',
    title: $t('page.manageRole.dataScopeCol'),
    width: 120,
    render: row => h(DictTag, { dict: 'data_scope', value: row.roleCode === SUPER_ROLE ? '1' : row.dataScope })
  },
  {
    key: 'status',
    title: $t('page.manage.status'),
    width: 80,
    render: row =>
      h(NTag, { size: 'small', type: row.status === '1' ? 'success' : 'warning' }, () =>
        row.status === '1' ? $t('page.manage.enabled') : $t('page.manage.disabled')
      )
  },
  { key: 'createTime', title: $t('page.manage.createTime'), width: 170 },
  {
    key: 'operate',
    title: $t('common.operate'),
    width: 320,
    fixed: 'right',
    render: row => {
      const isSuper = row.roleCode === SUPER_ROLE;
      const btns: VNode[] = [];
      if (hasAuth('sys:role:edit')) {
        btns.push(
          h(NButton, { size: 'small', type: 'primary', ghost: true, onClick: () => openEdit(row) }, () =>
            $t('common.edit')
          )
        );
      }
      if (hasAuth('sys:role:assignMenu') && !isSuper) {
        btns.push(
          h(NButton, { size: 'small', onClick: () => openPermission(row) }, () =>
            $t('page.manageRole.assignPermission')
          )
        );
      }
      if (hasAuth('sys:role:dataScope') && row.roleCode !== SUPER_ROLE) {
        btns.push(
          h(NButton, { size: 'small', onClick: () => openDataScope(row) }, () => $t('page.manageRole.dataScope'))
        );
      }
      if (hasAuth('sys:role:delete') && !isSuper) {
        btns.push(
          h(
            NPopconfirm,
            { onPositiveClick: () => handleDelete([row.id]) },
            {
              default: () => $t('page.manageRole.deleteConfirm', { name: row.roleName }),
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
        <NFormItem :label="$t('page.manageRole.roleName')">
          <NInput
            v-model:value="search.roleName"
            clearable
            :placeholder="$t('page.manageRole.roleName')"
            @keyup.enter="handleSearch"
          />
        </NFormItem>
        <NFormItem :label="$t('page.manageRole.roleCode')">
          <NInput
            v-model:value="search.roleCode"
            clearable
            :placeholder="$t('page.manageRole.roleCode')"
            @keyup.enter="handleSearch"
          />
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

    <NCard :title="$t('page.manageRole.title')" :bordered="false" size="small" class="card-wrapper sm:flex-1-hidden">
      <template #header-extra>
        <NSpace>
          <NButton v-if="hasAuth('sys:role:add')" type="primary" size="small" @click="openAdd">
            {{ $t('common.add') }}
          </NButton>
          <NPopconfirm v-if="hasAuth('sys:role:delete')" @positive-click="handleDelete(checkedRowKeys as number[])">
            <template #trigger>
              <NButton type="error" ghost size="small" :disabled="!checkedRowKeys.length">
                {{ $t('common.batchDelete') }}{{ checkedRowKeys.length ? `（${checkedRowKeys.length}）` : '' }}
              </NButton>
            </template>
            {{ $t('page.manageRole.batchDeleteConfirm', { count: checkedRowKeys.length }) }}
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

    <NModal
      v-model:show="modalVisible"
      preset="card"
      :title="editingRole ? $t('page.manageRole.editRole') : $t('page.manageRole.addRole')"
      class="w-520px"
    >
      <NForm ref="formRef" :model="model" :rules="rules" label-placement="left" :label-width="80">
        <NFormItem :label="$t('page.manageRole.roleName')" path="roleName">
          <NInput v-model:value="model.roleName" :placeholder="$t('page.manageRole.roleNameExample')" />
        </NFormItem>
        <NFormItem :label="$t('page.manageRole.roleCode')" path="roleCode">
          <NInput
            v-model:value="model.roleCode"
            :disabled="isEditingSuper"
            :placeholder="$t('page.manageRole.roleCodeExample')"
          />
        </NFormItem>
        <NFormItem :label="$t('page.manageRole.roleDesc')" path="roleDesc">
          <NInput
            v-model:value="model.roleDesc"
            type="textarea"
            :rows="2"
            :placeholder="$t('page.manageRole.roleDescPlaceholder')"
          />
        </NFormItem>
        <NFormItem :label="$t('page.manage.status')" path="status">
          <NRadioGroup v-model:value="model.status" :disabled="isEditingSuper">
            <NRadio v-for="s in statusOptions" :key="s.value" :value="s.value" :label="s.label" />
          </NRadioGroup>
        </NFormItem>
      </NForm>
      <template #footer>
        <NSpace justify="end">
          <NButton @click="modalVisible = false">{{ $t('common.cancel') }}</NButton>
          <NButton type="primary" :loading="submitting" @click="handleSubmit">{{ $t('page.manage.save') }}</NButton>
        </NSpace>
      </template>
    </NModal>

    <NModal
      v-model:show="permVisible"
      preset="card"
      :title="$t('page.manageRole.assignPermissionTitle', { name: permRole?.roleName ?? '' })"
      class="w-520px"
    >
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
          <NButton @click="permVisible = false">{{ $t('common.cancel') }}</NButton>
          <NButton type="primary" :loading="permSaving" @click="handleSavePermission">
            {{ $t('page.manage.save') }}
          </NButton>
        </NSpace>
      </template>
    </NModal>
    <NModal
      v-model:show="scopeVisible"
      preset="card"
      :title="$t('page.manageRole.dataScopeTitle', { name: scopeRole?.roleName ?? '' })"
      class="w-520px"
    >
      <NSpin :show="scopeLoading">
        <NForm label-placement="left" :label-width="90">
          <NFormItem :label="$t('page.manageRole.dataScopeCol')">
            <DictSelect
              :value="scopeModel.dataScope"
              dict="data_scope"
              @update:value="v => (scopeModel.dataScope = (v ?? '5') as Api.SystemManage.DataScopeType)"
            />
          </NFormItem>
          <NFormItem v-if="scopeModel.dataScope === '2'" :label="$t('page.manageRole.customDepts')">
            <div class="w-full">
              <NSpace :size="12" class="mb-8px">
                <NCheckbox v-model:checked="scopeExpandAll">{{ $t('page.manageRole.expandAll') }}</NCheckbox>
                <NButton text type="primary" @click="checkAllDepts(true)">{{ $t('page.manageRole.checkAll') }}</NButton>
                <NButton text @click="checkAllDepts(false)">{{ $t('page.manageRole.uncheckAll') }}</NButton>
              </NSpace>
              <NScrollbar class="max-h-50vh rounded border border-gray-200 p-8px dark:border-gray-700">
                <NTree
                  :key="String(scopeExpandAll)"
                  checkable
                  block-line
                  :default-expand-all="scopeExpandAll"
                  :data="scopeDeptTree"
                  key-field="id"
                  label-field="deptName"
                  children-field="children"
                  :checked-keys="scopeModel.deptIds"
                  @update:checked-keys="(keys: Array<string | number>) => (scopeModel.deptIds = keys as number[])"
                />
              </NScrollbar>
              <div class="mt-6px text-12px text-#999">{{ $t('page.manageRole.customTip') }}</div>
            </div>
          </NFormItem>
          <div v-else class="pl-90px text-12px text-#999">{{ $t('page.manageRole.scopeTip') }}</div>
        </NForm>
      </NSpin>
      <template #footer>
        <NSpace justify="end">
          <NButton @click="scopeVisible = false">{{ $t('common.cancel') }}</NButton>
          <NButton type="primary" :loading="scopeSaving" @click="handleSaveDataScope">
            {{ $t('page.manage.save') }}
          </NButton>
        </NSpace>
      </template>
    </NModal>
  </div>
</template>

<style scoped></style>
