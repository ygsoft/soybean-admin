<script setup lang="ts">
import { computed, h, onMounted, reactive, ref } from 'vue';
import type { VNode } from 'vue';
import { NButton, NPopconfirm, NSpace, NTag } from 'naive-ui';
import type { DataTableColumns, FormInst, FormRules, TreeSelectOption } from 'naive-ui';
import { fetchCreateDept, fetchDeleteDept, fetchGetDeptTree, fetchUpdateDept } from '@/service/api';
import { $t } from '@/locales';
import { useAppStore } from '@/store/modules/app';
import { useAuth } from '@/hooks/business/auth';
import SvgIcon from '@/components/custom/svg-icon.vue';

defineOptions({ name: 'ManageDept' });

type Dept = Api.SystemManage.Dept;

const appStore = useAppStore();
const { hasAuth } = useAuth();

const statusOptions = computed(() => [
  { label: $t('page.manage.enabled'), value: '1' },
  { label: $t('page.manage.disabled'), value: '2' }
]);

// ---------------- list ----------------
const search = reactive<Api.SystemManage.DeptSearchParams>({ deptName: null, status: null });
const loading = ref(false);
const tree = ref<Dept[]>([]);
const expandedKeys = ref<number[]>([]);

function parentKeys(list: Dept[], keys: number[] = []) {
  list.forEach(d => {
    if (d.children?.length) {
      keys.push(d.id);
      parentKeys(d.children, keys);
    }
  });
  return keys;
}

async function getData() {
  loading.value = true;
  const { data, error } = await fetchGetDeptTree(search);
  loading.value = false;
  if (!error) {
    tree.value = data;
    // 数据是异步加载的，default-expand-all 不生效，这里手动全部展开
    expandedKeys.value = parentKeys(data);
  }
}

function handleReset() {
  Object.assign(search, { deptName: null, status: null });
  getData();
}

async function handleDelete(id: number) {
  const { error } = await fetchDeleteDept(id);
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

function createDefaultModel(parentId = 0): Api.SystemManage.DeptEdit {
  return { parentId, deptName: '', orderNum: 0, leader: '', phone: '', email: '', status: '1' };
}
const model = ref<Api.SystemManage.DeptEdit>(createDefaultModel());

const rules = computed<FormRules>(() => ({
  parentId: [{ required: true, type: 'number', message: $t('page.manageDept.selectParent'), trigger: 'change' }],
  deptName: [{ required: true, message: $t('page.manageDept.formDeptName'), trigger: 'blur' }],
  email: [{ type: 'email', message: $t('page.manageDept.ruleEmail'), trigger: 'blur' }]
}));

/** 继承 TreeSelectOption：NTreeSelect 的 options 要求带索引签名 */
interface DeptOption extends TreeSelectOption {
  id: number;
  deptName: string;
  disabled?: boolean;
  children?: DeptOption[];
}

/** 编辑时不能选自己和自己的下级作为上级 */
function toOptions(list: Dept[], disabledId: number | null, parentDisabled = false): DeptOption[] {
  return list.map(d => {
    const disabled = parentDisabled || d.id === disabledId;
    return {
      id: d.id,
      deptName: d.deptName,
      disabled,
      children: d.children?.length ? toOptions(d.children, disabledId, disabled) : undefined
    };
  });
}

const parentOptions = computed<DeptOption[]>(() => [
  { id: 0, deptName: $t('page.manageDept.root'), children: toOptions(tree.value, editingId.value) }
]);

function openAdd(parentId = 0) {
  editingId.value = null;
  model.value = createDefaultModel(parentId);
  modalVisible.value = true;
}

function openEdit(row: Dept) {
  editingId.value = row.id;
  model.value = {
    parentId: row.parentId,
    deptName: row.deptName,
    orderNum: row.orderNum ?? 0,
    leader: row.leader ?? '',
    phone: row.phone ?? '',
    email: row.email ?? '',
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
  const { error } = editingId.value
    ? await fetchUpdateDept(editingId.value, model.value)
    : await fetchCreateDept(model.value);
  submitting.value = false;
  if (!error) {
    window.$message?.success($t('page.manage.saveSuccess'));
    modalVisible.value = false;
    getData();
  }
}

// ---------------- columns ----------------
/** 顶级部门用大楼图标，有下级的用文件夹图标，最底层用人员图标 */
function deptIcon(row: Dept) {
  if (row.parentId === 0) return 'mdi:office-building-outline';
  if (row.children?.length) return 'mdi:folder-account-outline';
  return 'mdi:account-group-outline';
}

const columns = computed<DataTableColumns<Dept>>(() => [
  {
    key: 'deptName',
    title: $t('page.manageDept.deptName'),
    minWidth: 220,
    render: row =>
      h('span', { class: 'inline-flex items-center gap-6px align-middle' }, [
        h(SvgIcon, { icon: deptIcon(row), class: 'text-16px text-primary shrink-0' }),
        h('span', {}, row.deptName)
      ])
  },
  { key: 'orderNum', title: $t('page.manageDept.orderNum'), width: 70 },
  { key: 'leader', title: $t('page.manageDept.leader'), width: 110, render: row => row.leader ?? '-' },
  { key: 'phone', title: $t('page.manageDept.phone'), width: 130, render: row => row.phone ?? '-' },
  { key: 'email', title: $t('page.manageDept.email'), minWidth: 160, render: row => row.email ?? '-' },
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
    width: 240,
    fixed: 'right',
    render: row => {
      const btns: VNode[] = [];
      if (hasAuth('sys:dept:add')) {
        btns.push(h(NButton, { size: 'small', onClick: () => openAdd(row.id) }, () => $t('page.manageDept.addChild')));
      }
      if (hasAuth('sys:dept:edit')) {
        btns.push(
          h(NButton, { size: 'small', type: 'primary', ghost: true, onClick: () => openEdit(row) }, () =>
            $t('common.edit')
          )
        );
      }
      if (hasAuth('sys:dept:delete')) {
        btns.push(
          h(
            NPopconfirm,
            { onPositiveClick: () => handleDelete(row.id) },
            {
              default: () => $t('page.manageDept.deleteConfirm', { name: row.deptName }),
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
        <NFormItem :label="$t('page.manageDept.deptName')">
          <NInput v-model:value="search.deptName" clearable @keyup.enter="getData" />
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
            <NButton type="primary" @click="getData">{{ $t('common.search') }}</NButton>
            <NButton @click="handleReset">{{ $t('common.reset') }}</NButton>
          </NSpace>
        </NFormItem>
      </NForm>
    </NCard>

    <NCard :title="$t('page.manageDept.title')" :bordered="false" size="small" class="card-wrapper sm:flex-1-hidden">
      <template #header-extra>
        <NSpace>
          <NButton v-if="hasAuth('sys:dept:add')" type="primary" size="small" @click="openAdd()">
            {{ $t('common.add') }}
          </NButton>
          <NButton size="small" @click="getData">{{ $t('common.refresh') }}</NButton>
        </NSpace>
      </template>
      <NDataTable
        v-model:expanded-row-keys="expandedKeys"
        :flex-height="!appStore.isMobile"
        class="sm:h-full"
        size="small"
        :columns="columns"
        :data="tree"
        :loading="loading"
        :row-key="(row: Dept) => row.id"
        :scroll-x="1100"
      />
    </NCard>

    <NModal
      v-model:show="modalVisible"
      preset="card"
      :title="editingId ? $t('page.manageDept.editDept') : $t('page.manageDept.addDept')"
      class="w-560px"
    >
      <NForm ref="formRef" :model="model" :rules="rules" label-placement="left" :label-width="90">
        <NFormItem :label="$t('page.manageDept.parent')" path="parentId">
          <NTreeSelect
            v-model:value="model.parentId"
            :options="parentOptions"
            key-field="id"
            label-field="deptName"
            children-field="children"
            default-expand-all
            :placeholder="$t('page.manageDept.selectParent')"
          />
        </NFormItem>
        <NFormItem :label="$t('page.manageDept.deptName')" path="deptName">
          <NInput v-model:value="model.deptName" maxlength="64" />
        </NFormItem>
        <NFormItem :label="$t('page.manageDept.orderNum')" path="orderNum">
          <NInputNumber v-model:value="model.orderNum" :min="0" class="w-full" />
        </NFormItem>
        <NFormItem :label="$t('page.manageDept.leader')" path="leader">
          <NInput v-model:value="model.leader" maxlength="32" />
        </NFormItem>
        <NFormItem :label="$t('page.manageDept.phone')" path="phone">
          <NInput v-model:value="model.phone" maxlength="20" />
        </NFormItem>
        <NFormItem :label="$t('page.manageDept.email')" path="email">
          <NInput v-model:value="model.email" maxlength="128" />
        </NFormItem>
        <NFormItem :label="$t('page.manage.status')" path="status">
          <NRadioGroup v-model:value="model.status">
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
  </div>
</template>

<style scoped></style>
