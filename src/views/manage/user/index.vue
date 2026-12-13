<script setup lang="ts">
import { computed, h, onMounted, reactive, ref } from 'vue';
import type { VNode } from 'vue';
import { NButton, NPopconfirm, NSpace, NTag } from 'naive-ui';
import type { DataTableColumns, DataTableRowKey, FormInst, FormRules, PaginationProps } from 'naive-ui';
import {
  fetchCreateUser,
  fetchDeleteUsers,
  fetchGetAllRoles,
  fetchGetUserPage,
  fetchResetUserPassword,
  fetchUpdateUser
} from '@/service/api';
import { useAppStore } from '@/store/modules/app';
import { useAuthStore } from '@/store/modules/auth';
import { useAuth } from '@/hooks/business/auth';
import DictTag from '@/components/custom/dict-tag.vue';

defineOptions({ name: 'ManageUser' });

type User = Api.SystemManage.User;

const { hasAuth } = useAuth();
const authStore = useAuthStore();

/** 内置超级管理员（ID 1）和当前登录的账号不能删除（后端也会拦截） */
const BUILTIN_SUPER_USER_ID = 1;
function canDelete(row: { id: number }) {
  return row.id !== BUILTIN_SUPER_USER_ID && String(row.id) !== authStore.userInfo.userId;
}
const appStore = useAppStore();

const statusOptions = [
  { label: '启用', value: '1' },
  { label: '禁用', value: '2' }
];

// ---------------- list ----------------
const search = reactive<Api.SystemManage.UserSearchParams>({
  current: 1,
  size: 10,
  userName: null,
  nickName: null,
  userPhone: null,
  status: null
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
  prefix: info => `共 ${info.itemCount ?? 0} 条`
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
  Object.assign(search, { userName: null, nickName: null, userPhone: null, status: null });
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
    window.$message?.success('删除成功');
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
    roleIds: []
  };
}
const model = ref<Api.SystemManage.UserEdit>(createDefaultModel());

const rules = computed<FormRules>(() => {
  const r: FormRules = {
    userName: [{ required: true, message: '请输入用户名', trigger: 'blur' }]
  };
  if (!editingId.value) {
    // 留空则使用系统参数 sys.user.initPassword
    r.password = [{ min: 6, message: '密码至少 6 位', trigger: 'blur' }];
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
    roleIds: [...row.roleIds]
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
    window.$message?.success('保存成功');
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

async function handleResetPwd() {
  if (!pwdUser.value) return;
  if (newPassword.value && newPassword.value.length < 6) {
    window.$message?.error('密码至少 6 位');
    return;
  }
  const { error } = await fetchResetUserPassword(pwdUser.value.id, newPassword.value);
  if (!error) {
    window.$message?.success('密码已重置，该用户需重新登录');
    pwdVisible.value = false;
  }
}

// ---------------- columns ----------------
const columns = computed<DataTableColumns<User>>(() => [
  { type: 'selection', disabled: row => !canDelete(row) },
  { key: 'userName', title: '用户名', minWidth: 100 },
  { key: 'nickName', title: '昵称', minWidth: 100 },
  {
    key: 'userGender',
    title: '性别',
    width: 70,
    render: row => h(DictTag, { dict: 'user_gender', value: row.userGender })
  },
  { key: 'userPhone', title: '手机号', width: 130 },
  { key: 'userEmail', title: '邮箱', minWidth: 160 },
  {
    key: 'roleCodes',
    title: '角色',
    minWidth: 140,
    render: row =>
      h(NSpace, { size: 4 }, () => row.roleCodes.map(c => h(NTag, { size: 'small', type: 'info' }, () => c)))
  },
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
      const btns: VNode[] = [];
      if (hasAuth('sys:user:edit')) {
        btns.push(
          h(NButton, { size: 'small', type: 'primary', ghost: true, onClick: () => openEdit(row) }, () => '编辑')
        );
      }
      if (hasAuth('sys:user:resetPwd')) {
        btns.push(h(NButton, { size: 'small', onClick: () => openResetPwd(row) }, () => '重置密码'));
      }
      if (hasAuth('sys:user:delete') && canDelete(row)) {
        btns.push(
          h(
            NPopconfirm,
            { onPositiveClick: () => handleDelete([row.id]) },
            {
              default: () => `确认删除用户「${row.userName}」？`,
              trigger: () => h(NButton, { size: 'small', type: 'error', ghost: true }, () => '删除')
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
});
</script>

<template>
  <div class="min-h-500px flex-col-stretch gap-12px overflow-hidden lt-sm:overflow-auto">
    <NCard :bordered="false" size="small" class="card-wrapper">
      <NForm
        :model="search"
        label-placement="left"
        :label-width="60"
        inline
        :show-feedback="false"
        class="flex-wrap gap-y-12px"
      >
        <NFormItem label="用户名">
          <NInput v-model:value="search.userName" clearable placeholder="用户名" @keyup.enter="handleSearch" />
        </NFormItem>
        <NFormItem label="昵称">
          <NInput v-model:value="search.nickName" clearable placeholder="昵称" @keyup.enter="handleSearch" />
        </NFormItem>
        <NFormItem label="手机号">
          <NInput v-model:value="search.userPhone" clearable placeholder="手机号" @keyup.enter="handleSearch" />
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

    <NCard title="用户列表" :bordered="false" size="small" class="card-wrapper sm:flex-1-hidden">
      <template #header-extra>
        <NSpace>
          <NButton v-if="hasAuth('sys:user:add')" type="primary" size="small" @click="openAdd">新增</NButton>
          <NPopconfirm v-if="hasAuth('sys:user:delete')" @positive-click="handleDelete(checkedRowKeys as number[])">
            <template #trigger>
              <NButton type="error" ghost size="small" :disabled="!checkedRowKeys.length">
                批量删除{{ checkedRowKeys.length ? `（${checkedRowKeys.length}）` : '' }}
              </NButton>
            </template>
            确认删除选中的 {{ checkedRowKeys.length }} 个用户？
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

    <NModal v-model:show="modalVisible" preset="card" :title="editingId ? '编辑用户' : '新增用户'" class="w-560px">
      <NForm ref="formRef" :model="model" :rules="rules" label-placement="left" :label-width="80">
        <NFormItem label="用户名" path="userName">
          <NInput v-model:value="model.userName" :disabled="!!editingId" placeholder="登录用户名" />
        </NFormItem>
        <NFormItem v-if="!editingId" label="密码" path="password">
          <NInput
            v-model:value="model.password"
            type="password"
            show-password-on="click"
            placeholder="至少 6 位；留空则使用系统参数中的初始密码"
          />
        </NFormItem>
        <NFormItem label="昵称" path="nickName">
          <NInput v-model:value="model.nickName" placeholder="昵称" />
        </NFormItem>
        <NFormItem label="性别" path="userGender">
          <DictSelect v-model:value="model.userGender" dict="user_gender" mode="radio" />
        </NFormItem>
        <NFormItem label="手机号" path="userPhone">
          <NInput v-model:value="model.userPhone" placeholder="手机号" />
        </NFormItem>
        <NFormItem label="邮箱" path="userEmail">
          <NInput v-model:value="model.userEmail" placeholder="邮箱" />
        </NFormItem>
        <NFormItem label="状态" path="status">
          <NRadioGroup v-model:value="model.status">
            <NRadio v-for="s in statusOptions" :key="s.value" :value="s.value" :label="s.label" />
          </NRadioGroup>
        </NFormItem>
        <NFormItem v-if="hasAuth('sys:user:assignRole')" label="角色" path="roleIds">
          <NSelect v-model:value="model.roleIds" multiple :options="roleOptions" placeholder="选择角色" />
        </NFormItem>
      </NForm>
      <template #footer>
        <NSpace justify="end">
          <NButton @click="modalVisible = false">取消</NButton>
          <NButton type="primary" :loading="submitting" @click="handleSubmit">保存</NButton>
        </NSpace>
      </template>
    </NModal>

    <NModal v-model:show="pwdVisible" preset="card" :title="`重置密码：${pwdUser?.userName ?? ''}`" class="w-420px">
      <NInput
        v-model:value="newPassword"
        type="password"
        show-password-on="click"
        placeholder="新密码，至少 6 位；留空则重置为初始密码"
      />
      <template #footer>
        <NSpace justify="end">
          <NButton @click="pwdVisible = false">取消</NButton>
          <NButton type="primary" @click="handleResetPwd">确定</NButton>
        </NSpace>
      </template>
    </NModal>
  </div>
</template>

<style scoped></style>
