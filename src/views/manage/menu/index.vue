<script setup lang="ts">
import { computed, h, onMounted, ref } from 'vue';
import type { VNode } from 'vue';
import { NButton, NPopconfirm, NSpace, NTag } from 'naive-ui';
import type { DataTableColumns, FormInst, FormRules, TreeSelectOption } from 'naive-ui';
import { fetchCreateMenu, fetchDeleteMenu, fetchGetMenuTree, fetchUpdateMenu } from '@/service/api';
import { useAppStore } from '@/store/modules/app';
import { useAuth } from '@/hooks/business/auth';
import { views } from '@/router/elegant/imports';

defineOptions({ name: 'ManageMenu' });

type Menu = Api.SystemManage.Menu;
type MenuEdit = Api.SystemManage.MenuEdit;

const { hasAuth } = useAuth();
const appStore = useAppStore();

const menuTypeOptions = [
  { label: '目录', value: '1' },
  { label: '菜单', value: '2' },
  { label: '按钮', value: '3' }
];
const menuTypeTag: Record<string, 'default' | 'primary' | 'info'> = { '1': 'default', '2': 'primary', '3': 'info' };
const statusOptions = [
  { label: '启用', value: '1' },
  { label: '禁用', value: '2' }
];
const iconTypeOptions = [
  { label: 'iconify', value: '1' },
  { label: '本地图标', value: '2' }
];
const layoutOptions = [
  { label: 'base（带菜单和顶栏）', value: 'base' },
  { label: 'blank（空白页）', value: 'blank' }
];
/** 前端已有的页面组件，来自 elegant-router 生成的 imports.ts */
const pageOptions = Object.keys(views).map(k => ({ label: k, value: k }));

// ---------------- list ----------------
const loading = ref(false);
const tree = ref<Menu[]>([]);
const expandedKeys = ref<number[]>([]);
const rowKey = (row: Menu) => row.id;

async function getData() {
  loading.value = true;
  const { data, error } = await fetchGetMenuTree();
  loading.value = false;
  if (!error) {
    tree.value = data;
    // default-expand-all 只在首次渲染时生效，数据是异步加载的，所以这里手动展开全部
    const keys: number[] = [];
    const walk = (list: Menu[]) =>
      list.forEach(m => {
        if (m.children?.length) {
          keys.push(m.id);
          walk(m.children);
        }
      });
    walk(data);
    expandedKeys.value = keys;
  }
}

async function handleDelete(row: Menu) {
  const { error } = await fetchDeleteMenu(row.id);
  if (!error) {
    window.$message?.success('删除成功');
    getData();
  }
}

// ---------------- edit modal ----------------
const modalVisible = ref(false);
const editingId = ref<number | null>(null);
const submitting = ref(false);
const formRef = ref<FormInst | null>(null);
const layout = ref<string>('base');
const page = ref<string | null>(null);

function createDefaultModel(parentId = 0, menuType: Api.SystemManage.MenuType = '2'): MenuEdit {
  return {
    parentId,
    menuType,
    menuName: '',
    routeName: '',
    routePath: '',
    component: null,
    buttonCode: '',
    i18nKey: '',
    icon: '',
    iconType: '1',
    orderNum: 0,
    keepAlive: false,
    constant: false,
    hideInMenu: false,
    activeMenu: null,
    multiTab: false,
    fixedIndexInTab: null,
    href: '',
    queryParams: null,
    props: false,
    status: '1'
  };
}
const model = ref<MenuEdit>(createDefaultModel());

const isButton = computed(() => model.value.menuType === '3');
const isTop = computed(() => model.value.parentId === 0);
const needLayout = computed(() => !isButton.value && isTop.value);
const needPage = computed(() => model.value.menuType === '2');

const rules = computed<FormRules>(() => {
  const r: FormRules = { menuName: [{ required: true, message: '请输入菜单名称', trigger: 'blur' }] };
  if (isButton.value) {
    r.buttonCode = [{ required: true, message: '请输入按钮权限码', trigger: 'blur' }];
  } else {
    r.routeName = [{ required: true, message: '请输入路由名称', trigger: 'blur' }];
    r.routePath = [{ required: true, message: '请输入路由路径', trigger: 'blur' }];
  }
  return r;
});

/** 父级选项：目录/菜单只能挂在目录下，按钮只能挂在菜单下 */
const parentOptions = computed<TreeSelectOption[]>(() => {
  const allowType = isButton.value ? '2' : '1';
  const build = (menus: Menu[]): TreeSelectOption[] =>
    menus
      .filter(m => m.menuType !== '3' && !m.constant)
      .map(m => {
        const children = m.children ? build(m.children) : [];
        return {
          key: m.id,
          label: m.menuName,
          disabled: m.menuType !== allowType || m.id === editingId.value,
          children: children.length ? children : undefined
        };
      });
  const options = build(tree.value);
  return isButton.value ? options : [{ key: 0, label: '顶级' }, ...options];
});

/** component 字符串 -> 布局 / 页面 */
function parseComponent(component: string | null) {
  layout.value = 'base';
  page.value = null;
  if (!component) return;
  const parts = component.split('$');
  const first = parts[0] ?? '';
  if (first.startsWith('layout.')) {
    layout.value = first.slice('layout.'.length);
    const second = parts[1];
    if (second?.startsWith('view.')) page.value = second.slice('view.'.length);
  } else if (first.startsWith('view.')) {
    page.value = first.slice('view.'.length);
  }
}

/**
 * 布局 / 页面 -> elegant-router component
 *
 * - 顶级目录：layout.base
 * - 顶级菜单（单级路由）：layout.base$view.home
 * - 下级菜单：view.manage_user
 * - 下级目录 / 按钮：无
 */
function buildComponent(): string | null {
  const { menuType, parentId } = model.value;
  if (menuType === '3') return null;
  if (parentId === 0) {
    const l = `layout.${layout.value || 'base'}`;
    return menuType === '1' ? l : `${l}$view.${page.value}`;
  }
  return menuType === '2' ? `view.${page.value}` : null;
}

function onPageSelect(value: string | null) {
  page.value = value;
  if (!value) return;
  if (!model.value.routeName) model.value.routeName = value;
  if (!model.value.routePath) model.value.routePath = `/${value.replace(/_/g, '/')}`;
  if (!model.value.i18nKey) model.value.i18nKey = `route.${value}`;
}

function openAdd(parent?: Menu) {
  editingId.value = null;
  const parentId = parent?.id ?? 0;
  const type = parent?.menuType === '2' ? '3' : '2';
  model.value = createDefaultModel(parentId, type);
  parseComponent(null);
  modalVisible.value = true;
}

function openEdit(row: Menu) {
  editingId.value = row.id;
  model.value = {
    parentId: row.parentId ?? 0,
    menuType: row.menuType,
    menuName: row.menuName,
    routeName: row.routeName ?? '',
    routePath: row.routePath ?? '',
    component: row.component,
    buttonCode: row.buttonCode ?? '',
    i18nKey: row.i18nKey ?? '',
    icon: row.icon ?? '',
    iconType: row.iconType ?? '1',
    orderNum: row.orderNum ?? 0,
    keepAlive: Boolean(row.keepAlive),
    constant: Boolean(row.constant),
    hideInMenu: Boolean(row.hideInMenu),
    activeMenu: row.activeMenu,
    multiTab: Boolean(row.multiTab),
    fixedIndexInTab: row.fixedIndexInTab,
    href: row.href ?? '',
    queryParams: row.queryParams,
    props: Boolean(row.props),
    status: row.status ?? '1'
  };
  parseComponent(row.component);
  modalVisible.value = true;
}

async function handleSubmit() {
  try {
    await formRef.value?.validate();
  } catch {
    return;
  }
  if (needPage.value && !page.value) {
    window.$message?.error('请选择页面组件');
    return;
  }
  const payload: MenuEdit = { ...model.value, component: buildComponent() };
  submitting.value = true;
  const { error } = editingId.value ? await fetchUpdateMenu(editingId.value, payload) : await fetchCreateMenu(payload);
  submitting.value = false;
  if (!error) {
    window.$message?.success('保存成功，重新登录后菜单生效');
    modalVisible.value = false;
    getData();
  }
}

// ---------------- columns ----------------
const columns = computed<DataTableColumns<Menu>>(() => [
  { key: 'menuName', title: '名称', minWidth: 180 },
  {
    key: 'menuType',
    title: '类型',
    width: 70,
    render: row =>
      h(
        NTag,
        { size: 'small', type: menuTypeTag[row.menuType] },
        () => menuTypeOptions.find(o => o.value === row.menuType)?.label ?? row.menuType
      )
  },
  { key: 'icon', title: '图标', width: 170, ellipsis: { tooltip: true } },
  { key: 'routeName', title: '路由名称', width: 130 },
  { key: 'routePath', title: '路由路径', minWidth: 140, ellipsis: { tooltip: true } },
  {
    key: 'component',
    title: '组件 / 权限码',
    minWidth: 170,
    ellipsis: { tooltip: true },
    render: row => (row.menuType === '3' ? (row.buttonCode ?? '') : (row.component ?? ''))
  },
  { key: 'orderNum', title: '排序', width: 60 },
  {
    key: 'status',
    title: '状态',
    width: 70,
    render: row =>
      h(NTag, { size: 'small', type: row.status === '1' ? 'success' : 'warning' }, () =>
        row.status === '1' ? '启用' : '禁用'
      )
  },
  {
    key: 'operate',
    title: '操作',
    width: 220,
    fixed: 'right',
    render: row => {
      const btns: VNode[] = [];
      if (hasAuth('sys:menu:add') && row.menuType !== '3' && !row.constant) {
        btns.push(
          h(NButton, { size: 'small', onClick: () => openAdd(row) }, () =>
            row.menuType === '2' ? '新增按钮' : '新增下级'
          )
        );
      }
      if (hasAuth('sys:menu:edit')) {
        btns.push(
          h(NButton, { size: 'small', type: 'primary', ghost: true, onClick: () => openEdit(row) }, () => '编辑')
        );
      }
      // 常量路由（login / 403 / 404 / 500 等）不允许删除
      if (hasAuth('sys:menu:delete') && !row.constant) {
        btns.push(
          h(
            NPopconfirm,
            { onPositiveClick: () => handleDelete(row) },
            {
              default: () => `确认删除「${row.menuName}」及其所有下级？`,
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
    <NCard title="菜单管理" :bordered="false" size="small" class="card-wrapper sm:flex-1-hidden">
      <template #header-extra>
        <NSpace>
          <NButton v-if="hasAuth('sys:menu:add')" type="primary" size="small" @click="openAdd()">新增</NButton>
          <NButton size="small" @click="getData">刷新</NButton>
        </NSpace>
      </template>
      <NDataTable
        :flex-height="!appStore.isMobile"
        class="sm:h-full"
        size="small"
        :columns="columns"
        :data="tree"
        :loading="loading"
        :row-key="rowKey"
        :scroll-x="1300"
        v-model:expanded-row-keys="expandedKeys"
      />
    </NCard>

    <NModal v-model:show="modalVisible" preset="card" :title="editingId ? '编辑菜单' : '新增菜单'" class="w-720px">
      <NForm ref="formRef" :model="model" :rules="rules" label-placement="left" :label-width="100">
        <NGrid :cols="2" :x-gap="16">
          <NFormItemGi label="菜单类型" path="menuType">
            <NRadioGroup v-model:value="model.menuType">
              <NRadio v-for="o in menuTypeOptions" :key="o.value" :value="o.value" :label="o.label" />
            </NRadioGroup>
          </NFormItemGi>
          <NFormItemGi label="父级" path="parentId">
            <NTreeSelect
              v-model:value="model.parentId"
              :options="parentOptions"
              default-expand-all
              placeholder="选择父级"
            />
          </NFormItemGi>
          <NFormItemGi label="名称" path="menuName">
            <NInput v-model:value="model.menuName" placeholder="菜单 / 按钮名称" />
          </NFormItemGi>
          <NFormItemGi label="排序" path="orderNum">
            <NInputNumber v-model:value="model.orderNum" :min="0" class="w-full" />
          </NFormItemGi>

          <template v-if="isButton">
            <NFormItemGi label="权限码" path="buttonCode" :span="2">
              <NInput v-model:value="model.buttonCode" placeholder="如 sys:user:add，前端用 hasAuth() 判断" />
            </NFormItemGi>
          </template>

          <template v-else>
            <NFormItemGi v-if="needLayout" label="布局" path="layout">
              <NSelect v-model:value="layout" :options="layoutOptions" />
            </NFormItemGi>
            <NFormItemGi v-if="needPage" label="页面组件" path="page">
              <NSelect
                :value="page"
                :options="pageOptions"
                filterable
                clearable
                placeholder="src/views 下的页面"
                @update:value="onPageSelect"
              />
            </NFormItemGi>
            <NFormItemGi label="路由名称" path="routeName">
              <NInput v-model:value="model.routeName" placeholder="如 manage_user，下级用 _ 连接父级" />
            </NFormItemGi>
            <NFormItemGi label="路由路径" path="routePath">
              <NInput v-model:value="model.routePath" placeholder="如 /manage/user" />
            </NFormItemGi>
            <NFormItemGi label="国际化 key" path="i18nKey">
              <NInput v-model:value="model.i18nKey" placeholder="如 route.manage_user" />
            </NFormItemGi>
            <NFormItemGi label="图标类型" path="iconType">
              <NRadioGroup v-model:value="model.iconType">
                <NRadio v-for="o in iconTypeOptions" :key="o.value" :value="o.value" :label="o.label" />
              </NRadioGroup>
            </NFormItemGi>
            <NFormItemGi label="图标" path="icon">
              <NInput v-model:value="model.icon" placeholder="如 mdi:monitor-dashboard" />
            </NFormItemGi>
            <NFormItemGi label="高亮菜单" path="activeMenu">
              <NInput v-model:value="model.activeMenu" clearable placeholder="隐藏页面时高亮的菜单路由名称" />
            </NFormItemGi>
            <NFormItemGi label="外链" path="href">
              <NInput v-model:value="model.href" placeholder="https://..." />
            </NFormItemGi>
            <NFormItemGi label="固定标签序号" path="fixedIndexInTab">
              <NInputNumber v-model:value="model.fixedIndexInTab" :min="0" clearable class="w-full" />
            </NFormItemGi>
            <NFormItemGi label="缓存" path="keepAlive">
              <NSwitch v-model:value="model.keepAlive" />
            </NFormItemGi>
            <NFormItemGi label="隐藏菜单" path="hideInMenu">
              <NSwitch v-model:value="model.hideInMenu" />
            </NFormItemGi>
            <NFormItemGi label="多标签" path="multiTab">
              <NSwitch v-model:value="model.multiTab" />
            </NFormItemGi>
            <NFormItemGi label="常量路由" path="constant">
              <NSwitch v-model:value="model.constant" />
            </NFormItemGi>
          </template>

          <NFormItemGi label="状态" path="status">
            <NRadioGroup v-model:value="model.status">
              <NRadio v-for="s in statusOptions" :key="s.value" :value="s.value" :label="s.label" />
            </NRadioGroup>
          </NFormItemGi>
        </NGrid>
      </NForm>
      <template #footer>
        <NSpace justify="end">
          <NButton @click="modalVisible = false">取消</NButton>
          <NButton type="primary" :loading="submitting" @click="handleSubmit">保存</NButton>
        </NSpace>
      </template>
    </NModal>
  </div>
</template>

<style scoped></style>
