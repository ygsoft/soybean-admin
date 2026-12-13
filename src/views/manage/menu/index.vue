<script setup lang="ts">
import { computed, h, onMounted, ref } from 'vue';
import type { VNode } from 'vue';
import { NButton, NPopconfirm, NSpace, NTag } from 'naive-ui';
import type { DataTableColumns, FormInst, FormRules, TreeSelectOption } from 'naive-ui';
import { fetchCreateMenu, fetchDeleteMenu, fetchGetMenuTree, fetchUpdateMenu } from '@/service/api';
import { $t } from '@/locales';
import { useAppStore } from '@/store/modules/app';
import { useAuth } from '@/hooks/business/auth';
import { views } from '@/router/elegant/imports';

defineOptions({ name: 'ManageMenu' });

type Menu = Api.SystemManage.Menu;
type MenuEdit = Api.SystemManage.MenuEdit;

const { hasAuth } = useAuth();
const appStore = useAppStore();

const menuTypeOptions = computed(() => [
  { label: $t('page.manageMenu.typeDir'), value: '1' },
  { label: $t('page.manageMenu.typeMenu'), value: '2' },
  { label: $t('page.manageMenu.typeButton'), value: '3' }
]);
const menuTypeTag: Record<string, 'default' | 'primary' | 'info'> = { '1': 'default', '2': 'primary', '3': 'info' };
const statusOptions = computed(() => [
  { label: $t('page.manage.enabled'), value: '1' },
  { label: $t('page.manage.disabled'), value: '2' }
]);
const iconTypeOptions = computed(() => [
  { label: 'iconify', value: '1' },
  { label: $t('page.manageMenu.localIcon'), value: '2' }
]);
const layoutOptions = computed(() => [
  { label: $t('page.manageMenu.layoutBase'), value: 'base' },
  { label: $t('page.manageMenu.layoutBlank'), value: 'blank' }
]);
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
    window.$message?.success($t('common.deleteSuccess'));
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
  const r: FormRules = { menuName: [{ required: true, message: $t('page.manageMenu.formMenuName'), trigger: 'blur' }] };
  if (isButton.value) {
    r.buttonCode = [{ required: true, message: $t('page.manageMenu.formButtonCode'), trigger: 'blur' }];
  } else {
    r.routeName = [{ required: true, message: $t('page.manageMenu.formRouteName'), trigger: 'blur' }];
    r.routePath = [{ required: true, message: $t('page.manageMenu.formRoutePath'), trigger: 'blur' }];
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
  return isButton.value ? options : [{ key: 0, label: $t('page.manageMenu.root') }, ...options];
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
    window.$message?.error($t('page.manageMenu.selectPage'));
    return;
  }
  const payload: MenuEdit = { ...model.value, component: buildComponent() };
  submitting.value = true;
  const { error } = editingId.value ? await fetchUpdateMenu(editingId.value, payload) : await fetchCreateMenu(payload);
  submitting.value = false;
  if (!error) {
    window.$message?.success($t('page.manageMenu.saveSuccess'));
    modalVisible.value = false;
    getData();
  }
}

// ---------------- columns ----------------
const columns = computed<DataTableColumns<Menu>>(() => [
  { key: 'menuName', title: $t('page.manageMenu.name'), minWidth: 180 },
  {
    key: 'menuType',
    title: $t('page.manageMenu.type'),
    width: 70,
    render: row =>
      h(
        NTag,
        { size: 'small', type: menuTypeTag[row.menuType] },
        () => menuTypeOptions.value.find(o => o.value === row.menuType)?.label ?? row.menuType
      )
  },
  { key: 'icon', title: $t('page.manageMenu.icon'), width: 170, ellipsis: { tooltip: true } },
  { key: 'routeName', title: $t('page.manageMenu.routeName'), width: 130 },
  { key: 'routePath', title: $t('page.manageMenu.routePath'), minWidth: 140, ellipsis: { tooltip: true } },
  {
    key: 'component',
    title: $t('page.manageMenu.componentOrCode'),
    minWidth: 170,
    ellipsis: { tooltip: true },
    render: row => (row.menuType === '3' ? (row.buttonCode ?? '') : (row.component ?? ''))
  },
  { key: 'orderNum', title: $t('page.manageMenu.orderNum'), width: 60 },
  {
    key: 'status',
    title: $t('page.manage.status'),
    width: 70,
    render: row =>
      h(NTag, { size: 'small', type: row.status === '1' ? 'success' : 'warning' }, () =>
        row.status === '1' ? $t('page.manage.enabled') : $t('page.manage.disabled')
      )
  },
  {
    key: 'operate',
    title: $t('common.operate'),
    width: 220,
    fixed: 'right',
    render: row => {
      const btns: VNode[] = [];
      if (hasAuth('sys:menu:add') && row.menuType !== '3' && !row.constant) {
        btns.push(
          h(NButton, { size: 'small', onClick: () => openAdd(row) }, () =>
            row.menuType === '2' ? $t('page.manageMenu.addButton') : $t('page.manageMenu.addChild')
          )
        );
      }
      if (hasAuth('sys:menu:edit')) {
        btns.push(
          h(NButton, { size: 'small', type: 'primary', ghost: true, onClick: () => openEdit(row) }, () =>
            $t('common.edit')
          )
        );
      }
      // 常量路由（login / 403 / 404 / 500 等）不允许删除
      if (hasAuth('sys:menu:delete') && !row.constant) {
        btns.push(
          h(
            NPopconfirm,
            { onPositiveClick: () => handleDelete(row) },
            {
              default: () => $t('page.manageMenu.deleteConfirm', { name: row.menuName }),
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
    <NCard :title="$t('page.manageMenu.title')" :bordered="false" size="small" class="card-wrapper sm:flex-1-hidden">
      <template #header-extra>
        <NSpace>
          <NButton v-if="hasAuth('sys:menu:add')" type="primary" size="small" @click="openAdd()">
            {{ $t('common.add') }}
          </NButton>
          <NButton size="small" @click="getData">{{ $t('common.refresh') }}</NButton>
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

    <NModal
      v-model:show="modalVisible"
      preset="card"
      :title="editingId ? $t('page.manageMenu.editMenu') : $t('page.manageMenu.addMenu')"
      class="w-720px"
    >
      <NForm ref="formRef" :model="model" :rules="rules" label-placement="left" :label-width="100">
        <NGrid :cols="2" :x-gap="16">
          <NFormItemGi :label="$t('page.manageMenu.menuType')" path="menuType">
            <NRadioGroup v-model:value="model.menuType">
              <NRadio v-for="o in menuTypeOptions" :key="o.value" :value="o.value" :label="o.label" />
            </NRadioGroup>
          </NFormItemGi>
          <NFormItemGi :label="$t('page.manageMenu.parent')" path="parentId">
            <NTreeSelect
              v-model:value="model.parentId"
              :options="parentOptions"
              default-expand-all
              :placeholder="$t('page.manageMenu.selectParent')"
            />
          </NFormItemGi>
          <NFormItemGi :label="$t('page.manageMenu.name')" path="menuName">
            <NInput v-model:value="model.menuName" :placeholder="$t('page.manageMenu.namePlaceholder')" />
          </NFormItemGi>
          <NFormItemGi :label="$t('page.manageMenu.orderNum')" path="orderNum">
            <NInputNumber v-model:value="model.orderNum" :min="0" class="w-full" />
          </NFormItemGi>

          <template v-if="isButton">
            <NFormItemGi :label="$t('page.manageMenu.buttonCode')" path="buttonCode" :span="2">
              <NInput v-model:value="model.buttonCode" :placeholder="$t('page.manageMenu.buttonCodePlaceholder')" />
            </NFormItemGi>
          </template>

          <template v-else>
            <NFormItemGi v-if="needLayout" :label="$t('page.manageMenu.layout')" path="layout">
              <NSelect v-model:value="layout" :options="layoutOptions" />
            </NFormItemGi>
            <NFormItemGi v-if="needPage" :label="$t('page.manageMenu.page')" path="page">
              <NSelect
                :value="page"
                :options="pageOptions"
                filterable
                clearable
                :placeholder="$t('page.manageMenu.pagePlaceholder')"
                @update:value="onPageSelect"
              />
            </NFormItemGi>
            <NFormItemGi :label="$t('page.manageMenu.routeName')" path="routeName">
              <NInput v-model:value="model.routeName" :placeholder="$t('page.manageMenu.routeNamePlaceholder')" />
            </NFormItemGi>
            <NFormItemGi :label="$t('page.manageMenu.routePath')" path="routePath">
              <NInput v-model:value="model.routePath" :placeholder="$t('page.manageMenu.routePathPlaceholder')" />
            </NFormItemGi>
            <NFormItemGi :label="$t('page.manageMenu.i18nKey')" path="i18nKey">
              <NInput v-model:value="model.i18nKey" :placeholder="$t('page.manageMenu.i18nKeyPlaceholder')" />
            </NFormItemGi>
            <NFormItemGi :label="$t('page.manageMenu.iconType')" path="iconType">
              <NRadioGroup v-model:value="model.iconType">
                <NRadio v-for="o in iconTypeOptions" :key="o.value" :value="o.value" :label="o.label" />
              </NRadioGroup>
            </NFormItemGi>
            <NFormItemGi :label="$t('page.manageMenu.icon')" path="icon">
              <NInput v-model:value="model.icon" :placeholder="$t('page.manageMenu.iconPlaceholder')" />
            </NFormItemGi>
            <NFormItemGi :label="$t('page.manageMenu.activeMenu')" path="activeMenu">
              <NInput
                v-model:value="model.activeMenu"
                clearable
                :placeholder="$t('page.manageMenu.activeMenuPlaceholder')"
              />
            </NFormItemGi>
            <NFormItemGi :label="$t('page.manageMenu.href')" path="href">
              <NInput v-model:value="model.href" placeholder="https://..." />
            </NFormItemGi>
            <NFormItemGi :label="$t('page.manageMenu.fixedIndexInTab')" path="fixedIndexInTab">
              <NInputNumber v-model:value="model.fixedIndexInTab" :min="0" clearable class="w-full" />
            </NFormItemGi>
            <NFormItemGi :label="$t('page.manageMenu.keepAlive')" path="keepAlive">
              <NSwitch v-model:value="model.keepAlive" />
            </NFormItemGi>
            <NFormItemGi :label="$t('page.manageMenu.hideInMenu')" path="hideInMenu">
              <NSwitch v-model:value="model.hideInMenu" />
            </NFormItemGi>
            <NFormItemGi :label="$t('page.manageMenu.multiTab')" path="multiTab">
              <NSwitch v-model:value="model.multiTab" />
            </NFormItemGi>
            <NFormItemGi :label="$t('page.manageMenu.constant')" path="constant">
              <NSwitch v-model:value="model.constant" />
            </NFormItemGi>
          </template>

          <NFormItemGi :label="$t('page.manage.status')" path="status">
            <NRadioGroup v-model:value="model.status">
              <NRadio v-for="s in statusOptions" :key="s.value" :value="s.value" :label="s.label" />
            </NRadioGroup>
          </NFormItemGi>
        </NGrid>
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
