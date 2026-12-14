<script setup lang="ts">
import { computed, h, onMounted, reactive, ref } from 'vue';
import type { VNode } from 'vue';
import { NButton, NPopconfirm, NSpace, NTag } from 'naive-ui';
import type { DataTableColumns, DataTableRowKey, FormInst, FormRules, PaginationProps, TreeOption } from 'naive-ui';
import {
  fetchCreateUser,
  fetchDeleteUsers,
  fetchGetAllPosts,
  fetchGetAllRoles,
  fetchGetDeptOptions,
  fetchGetUserPage,
  fetchResetUserPassword,
  fetchUnlockUser,
  fetchUpdateUser
} from '@/service/api';
import { $t } from '@/locales';
import { useAppStore } from '@/store/modules/app';
import { useAuthStore } from '@/store/modules/auth';
import { useAuth } from '@/hooks/business/auth';
import DictTag from '@/components/custom/dict-tag.vue';
import SvgIcon from '@/components/custom/svg-icon.vue';

defineOptions({ name: 'ManageUser' });

type User = Api.SystemManage.User;

const { hasAuth } = useAuth();
const authStore = useAuthStore();

/** 自己、超级管理员、禁用的账号不显示"模拟登录"；模拟期间也不显示（后端也会拦截） */
function canImpersonate(row: User) {
  return (
    String(row.id) !== authStore.userInfo.userId &&
    row.status === '1' &&
    !row.roleCodes.includes(import.meta.env.VITE_STATIC_SUPER_ROLE || 'R_SUPER') &&
    !authStore.userInfo.impersonatorName
  );
}

/** 内置超级管理员（ID 1）和当前登录的账号不能删除（后端也会拦截） */
const BUILTIN_SUPER_USER_ID = 1;
function canDelete(row: { id: number }) {
  return row.id !== BUILTIN_SUPER_USER_ID && String(row.id) !== authStore.userInfo.userId;
}
const appStore = useAppStore();

const statusOptions = computed(() => [
  { label: $t('page.manage.enabled'), value: '1' },
  { label: $t('page.manage.disabled'), value: '2' }
]);

// ---------------- list ----------------
const search = reactive<Api.SystemManage.UserSearchParams>({
  current: 1,
  size: 10,
  userName: null,
  nickName: null,
  userPhone: null,
  status: null,
  deptId: null
});
const loading = ref(false);
const data = ref<User[]>([]);
const checkedRowKeys = ref<DataTableRowKey[]>([]);
const pagination = reactive<PaginationProps>({
  page: 1,
  pageSize: 10,
  itemCount: 0,
  showSizePicker: true,
  pageSizes: [10, 20, 50],
  prefix: info => $t('datatable.itemCount', { total: info.itemCount ?? 0 })
});
const rowKey = (row: User) => row.id;

async function getData() {
  loading.value = true;
  search.current = pagination.page ?? 1;
  search.size = pagination.pageSize ?? 10;
  const { data: res, error } = await fetchGetUserPage(search);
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
  Object.assign(search, { userName: null, nickName: null, userPhone: null, status: null, deptId: null });
  selectedDeptKeys.value = [];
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
  const { error } = await fetchDeleteUsers(ids);
  if (!error) {
    window.$message?.success($t('common.deleteSuccess'));
    getData();
  }
}

// ---------------- roles ----------------
const roleOptions = ref<{ label: string; value: number }[]>([]);

async function getRoles() {
  const { data: roles, error } = await fetchGetAllRoles();
  if (!error) {
    roleOptions.value = roles.map(r => ({ label: `${r.roleName}（${r.roleCode}）`, value: r.id }));
  }
}

// ---------------- dept tree / posts ----------------
const deptTree = ref<Api.SystemManage.Dept[]>([]);
const deptPattern = ref('');
const selectedDeptKeys = ref<number[]>([]);

async function getDepts() {
  const { data: res, error } = await fetchGetDeptOptions();
  if (!error) deptTree.value = res;
}

/** 左侧点部门：查这个部门及下级的用户；再点一次取消 */
function onSelectDept(keys: Array<string | number>) {
  selectedDeptKeys.value = keys as number[];
  search.deptId = (keys[0] as number | undefined) ?? null;
  handleSearch();
}

/** 和部门管理页一致：顶级用大楼，有下级用文件夹，最底层用人员 */
function renderDeptPrefix({ option }: { option: TreeOption }) {
  const d = option as unknown as Api.SystemManage.Dept;
  let icon = 'mdi:account-group-outline';
  if (d.parentId === 0) icon = 'mdi:office-building-outline';
  else if (d.children?.length) icon = 'mdi:folder-account-outline';
  return h(SvgIcon, { icon, class: 'text-16px text-primary' });
}

const postOptions = ref<{ label: string; value: number }[]>([]);

async function getPosts() {
  const { data: posts, error } = await fetchGetAllPosts();
  if (!error) postOptions.value = posts.map(p => ({ label: p.postName, value: p.id }));
}

// ---------------- edit modal ----------------
const modalVisible = ref(false);
const editingId = ref<number | null>(null);
const submitting = ref(false);
const formRef = ref<FormInst | null>(null);

function createDefaultModel(): Api.SystemManage.UserEdit {
  return {
    userName: '',
    password: '',
    nickName: '',
    userGender: null,
    userPhone: '',
    userEmail: '',
    status: '1',
    roleIds: [],
    // 新增时默认放到左侧选中的部门
    deptId: search.deptId ?? null,
    postIds: []
  };
}
const model = ref<Api.SystemManage.UserEdit>(createDefaultModel());

const rules = computed<FormRules>(() => {
  const r: FormRules = {
    userName: [{ required: true, message: $t('page.manageUser.formUserName'), trigger: 'blur' }]
  };
  if (!editingId.value) {
    // 留空则使用系统参数 sys.user.initPassword
    r.password = [{ min: 6, message: $t('page.manageUser.rulePassword'), trigger: 'blur' }];
  }
  return r;
});

function openAdd() {
  editingId.value = null;
  model.value = createDefaultModel();
  modalVisible.value = true;
}

function openEdit(row: User) {
  editingId.value = row.id;
  model.value = {
    userName: row.userName,
    nickName: row.nickName ?? '',
    userGender: row.userGender,
    userPhone: row.userPhone ?? '',
    userEmail: row.userEmail ?? '',
    status: row.status ?? '1',
    roleIds: [...row.roleIds],
    deptId: row.deptId,
    postIds: [...(row.postIds ?? [])]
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
    ? await fetchUpdateUser(editingId.value, model.value)
    : await fetchCreateUser(model.value);
  submitting.value = false;
  if (!error) {
    window.$message?.success($t('page.manage.saveSuccess'));
    modalVisible.value = false;
    getData();
  }
}

// ---------------- reset password ----------------
const pwdVisible = ref(false);
const pwdUser = ref<User | null>(null);
const newPassword = ref('');

function openResetPwd(row: User) {
  pwdUser.value = row;
  newPassword.value = '';
  pwdVisible.value = true;
}

async function handleUnlock(row: User) {
  const { error } = await fetchUnlockUser(row.id);
  if (!error) {
    window.$message?.success($t('page.manageUser.unlockSuccess'));
    getData();
  }
}

async function handleResetPwd() {
  if (!pwdUser.value) return;
  if (newPassword.value && newPassword.value.length < 6) {
    window.$message?.error($t('page.manageUser.rulePassword'));
    return;
  }
  const { error } = await fetchResetUserPassword(pwdUser.value.id, newPassword.value);
  if (!error) {
    window.$message?.success($t('page.manageUser.resetPwdSuccess'));
    pwdVisible.value = false;
  }
}

// ---------------- columns ----------------
const columns = computed<DataTableColumns<User>>(() => [
  { type: 'selection', disabled: row => !canDelete(row) },
  { key: 'userName', title: $t('page.manageUser.userName'), minWidth: 100 },
  { key: 'nickName', title: $t('page.manageUser.nickName'), minWidth: 100 },
  { key: 'deptName', title: $t('page.manageUser.dept'), minWidth: 100, render: row => row.deptName ?? '-' },
  {
    key: 'userGender',
    title: $t('page.manageUser.gender'),
    width: 70,
    render: row => h(DictTag, { dict: 'user_gender', value: row.userGender })
  },
  { key: 'userPhone', title: $t('page.manageUser.phone'), width: 130 },
  { key: 'userEmail', title: $t('page.manageUser.email'), minWidth: 160 },
  {
    key: 'roleCodes',
    title: $t('page.manageUser.roles'),
    minWidth: 140,
    render: row =>
      h(NSpace, { size: 4 }, () => row.roleCodes.map(c => h(NTag, { size: 'small', type: 'info' }, () => c)))
  },
  {
    key: 'status',
    title: $t('page.manage.status'),
    width: 130,
    render: row =>
      h(NSpace, { size: 4 }, () => [
        h(NTag, { size: 'small', type: row.status === '1' ? 'success' : 'warning' }, () =>
          row.status === '1' ? $t('page.manage.enabled') : $t('page.manage.disabled')
        ),
        row.locked ? h(NTag, { size: 'small', type: 'error' }, () => $t('page.manageUser.locked')) : null
      ])
  },
  { key: 'createTime', title: $t('page.manage.createTime'), width: 170 },
  {
    key: 'operate',
    title: $t('common.operate'),
    width: 320,
    fixed: 'right',
    render: row => {
      const btns: VNode[] = [];
      if (hasAuth('sys:user:edit')) {
        btns.push(
          h(NButton, { size: 'small', type: 'primary', ghost: true, onClick: () => openEdit(row) }, () =>
            $t('common.edit')
          )
        );
      }
      if (hasAuth('sys:user:unlock') && row.locked) {
        btns.push(
          h(NButton, { size: 'small', type: 'warning', ghost: true, onClick: () => handleUnlock(row) }, () =>
            $t('page.manageUser.unlock')
          )
        );
      }
      if (hasAuth('sys:user:impersonate') && canImpersonate(row)) {
        btns.push(
          h(
            NPopconfirm,
            { onPositiveClick: () => authStore.startImpersonate(row.id) },
            {
              default: () => $t('page.impersonate.confirm', { name: row.userName }),
              trigger: () =>
                h(NButton, { size: 'small', type: 'warning', ghost: true }, () => $t('page.impersonate.action'))
            }
          )
        );
      }
      if (hasAuth('sys:user:resetPwd')) {
        btns.push(
          h(NButton, { size: 'small', onClick: () => openResetPwd(row) }, () => $t('page.manageUser.resetPwd'))
        );
      }
      if (hasAuth('sys:user:delete') && canDelete(row)) {
        btns.push(
          h(
            NPopconfirm,
            { onPositiveClick: () => handleDelete([row.id]) },
            {
              default: () => $t('page.manageUser.deleteConfirm', { name: row.userName }),
              trigger: () => h(NButton, { size: 'small', type: 'error', ghost: true }, () => $t('common.delete'))
            }
          )
        );
      }
      return h(NSpace, { size: 6 }, () => btns);
    }
  }
]);

onMounted(() => {
  getData();
  getRoles();
  getDepts();
  getPosts();
});
</script>

<template>
  <div class="min-h-500px flex-col-stretch gap-12px overflow-hidden lt-sm:overflow-auto">
    <div class="flex gap-12px sm:flex-1-hidden lt-sm:flex-col">
      <NCard
        :bordered="false"
        size="small"
        class="card-wrapper w-240px shrink-0 lt-sm:w-full"
        content-class="flex-col gap-8px overflow-hidden"
      >
        <NInput v-model:value="deptPattern" clearable size="small" :placeholder="$t('page.manageUser.deptSearch')" />
        <div
          class="cursor-pointer rounded px-8px py-4px text-13px"
          :class="search.deptId === null ? 'bg-primary/10 text-primary' : ''"
          @click="onSelectDept([])"
        >
          {{ $t('page.manageUser.allDepts') }}
        </div>
        <NTree
          v-if="deptTree.length"
          :data="deptTree"
          key-field="id"
          label-field="deptName"
          children-field="children"
          block-line
          default-expand-all
          :pattern="deptPattern"
          :show-irrelevant-nodes="false"
          :selected-keys="selectedDeptKeys"
          :render-prefix="renderDeptPrefix"
          class="flex-1-hidden overflow-auto"
          @update:selected-keys="onSelectDept"
        />
      </NCard>
      <div class="min-w-0 flex-col-stretch flex-1 gap-12px overflow-hidden">
        <NCard :bordered="false" size="small" class="card-wrapper">
          <NForm
            :model="search"
            label-placement="left"
            :label-width="60"
            inline
            :show-feedback="false"
            class="flex-wrap gap-y-12px"
          >
            <NFormItem :label="$t('page.manageUser.userName')">
              <NInput
                v-model:value="search.userName"
                clearable
                :placeholder="$t('page.manageUser.userName')"
                @keyup.enter="handleSearch"
              />
            </NFormItem>
            <NFormItem :label="$t('page.manageUser.nickName')">
              <NInput
                v-model:value="search.nickName"
                clearable
                :placeholder="$t('page.manageUser.nickName')"
                @keyup.enter="handleSearch"
              />
            </NFormItem>
            <NFormItem :label="$t('page.manageUser.phone')">
              <NInput
                v-model:value="search.userPhone"
                clearable
                :placeholder="$t('page.manageUser.phone')"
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

        <NCard
          :title="$t('page.manageUser.title')"
          :bordered="false"
          size="small"
          class="card-wrapper sm:flex-1-hidden"
        >
          <template #header-extra>
            <NSpace>
              <NButton v-if="hasAuth('sys:user:add')" type="primary" size="small" @click="openAdd">
                {{ $t('common.add') }}
              </NButton>
              <NPopconfirm v-if="hasAuth('sys:user:delete')" @positive-click="handleDelete(checkedRowKeys as number[])">
                <template #trigger>
                  <NButton type="error" ghost size="small" :disabled="!checkedRowKeys.length">
                    {{ $t('common.batchDelete') }}{{ checkedRowKeys.length ? `（${checkedRowKeys.length}）` : '' }}
                  </NButton>
                </template>
                {{ $t('page.manageUser.batchDeleteConfirm', { count: checkedRowKeys.length }) }}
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
            :scroll-x="1200"
            @update:page="onPageChange"
            @update:page-size="onPageSizeChange"
          />
        </NCard>
      </div>
    </div>

    <NModal
      v-model:show="modalVisible"
      preset="card"
      :title="editingId ? $t('page.manageUser.editUser') : $t('page.manageUser.addUser')"
      class="w-560px"
    >
      <NForm ref="formRef" :model="model" :rules="rules" label-placement="left" :label-width="80">
        <NFormItem :label="$t('page.manageUser.userName')" path="userName">
          <NInput
            v-model:value="model.userName"
            :disabled="!!editingId"
            :placeholder="$t('page.manageUser.loginName')"
          />
        </NFormItem>
        <NFormItem v-if="!editingId" :label="$t('page.manageUser.password')" path="password">
          <NInput
            v-model:value="model.password"
            type="password"
            show-password-on="click"
            :placeholder="$t('page.manageUser.passwordPlaceholder')"
          />
        </NFormItem>
        <NFormItem :label="$t('page.manageUser.nickName')" path="nickName">
          <NInput v-model:value="model.nickName" :placeholder="$t('page.manageUser.nickName')" />
        </NFormItem>
        <NFormItem :label="$t('page.manageUser.gender')" path="userGender">
          <DictSelect v-model:value="model.userGender" dict="user_gender" mode="radio" />
        </NFormItem>
        <NFormItem :label="$t('page.manageUser.phone')" path="userPhone">
          <NInput v-model:value="model.userPhone" :placeholder="$t('page.manageUser.phone')" />
        </NFormItem>
        <NFormItem :label="$t('page.manageUser.email')" path="userEmail">
          <NInput v-model:value="model.userEmail" :placeholder="$t('page.manageUser.email')" />
        </NFormItem>
        <NFormItem :label="$t('page.manageUser.dept')" path="deptId">
          <NTreeSelect
            v-model:value="model.deptId"
            :options="deptTree"
            key-field="id"
            label-field="deptName"
            children-field="children"
            default-expand-all
            clearable
            :placeholder="$t('page.manageUser.selectDept')"
          />
        </NFormItem>
        <NFormItem :label="$t('page.manageUser.posts')" path="postIds">
          <NSelect
            v-model:value="model.postIds"
            multiple
            :options="postOptions"
            :placeholder="$t('page.manageUser.selectPosts')"
          />
        </NFormItem>
        <NFormItem :label="$t('page.manage.status')" path="status">
          <NRadioGroup v-model:value="model.status">
            <NRadio v-for="s in statusOptions" :key="s.value" :value="s.value" :label="s.label" />
          </NRadioGroup>
        </NFormItem>
        <NFormItem v-if="hasAuth('sys:user:assignRole')" :label="$t('page.manageUser.roles')" path="roleIds">
          <NSelect
            v-model:value="model.roleIds"
            multiple
            :options="roleOptions"
            :placeholder="$t('page.manageUser.selectRoles')"
          />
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
      v-model:show="pwdVisible"
      preset="card"
      :title="$t('page.manageUser.resetPwdTitle', { name: pwdUser?.userName ?? '' })"
      class="w-420px"
    >
      <NInput
        v-model:value="newPassword"
        type="password"
        show-password-on="click"
        :placeholder="$t('page.manageUser.newPasswordPlaceholder')"
      />
      <template #footer>
        <NSpace justify="end">
          <NButton @click="pwdVisible = false">{{ $t('common.cancel') }}</NButton>
          <NButton type="primary" @click="handleResetPwd">{{ $t('common.confirm') }}</NButton>
        </NSpace>
      </template>
    </NModal>
  </div>
</template>

<style scoped></style>
