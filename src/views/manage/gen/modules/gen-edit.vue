<script setup lang="ts">
import { computed, h, ref, watch } from 'vue';
import { NCheckbox, NInput, NSelect } from 'naive-ui';
import type { DataTableColumns } from 'naive-ui';
import { fetchGetGenDetail, fetchGetGenDicts, fetchGetMenuTree, fetchSaveGen } from '@/service/api';
import { $t } from '@/locales';

defineOptions({ name: 'GenEdit' });

interface Props {
  tableId: number | null;
}

const props = defineProps<Props>();

interface Emits {
  (e: 'saved'): void;
}

const emit = defineEmits<Emits>();

const visible = defineModel<boolean>('visible', { default: false });

const loading = ref(false);
const saving = ref(false);
const tab = ref<'basic' | 'columns'>('basic');
const detail = ref<Api.Gen.Detail | null>(null);
const dicts = ref<Api.Gen.DictOption[]>([]);

interface DirOption {
  id: number;
  label: string;
  children?: DirOption[];
}
const dirOptions = ref<DirOption[]>([]);

/** 上级菜单只能选目录 */
function toDirOptions(list: Api.SystemManage.Menu[]): DirOption[] {
  return list
    .filter(m => m.menuType === '1')
    .map(m => {
      const children = m.children?.length ? toDirOptions(m.children) : [];
      return { id: m.id, label: m.menuName, children: children.length ? children : undefined };
    });
}

async function load() {
  if (!props.tableId) return;
  tab.value = 'basic';
  loading.value = true;
  const [d, dict, menus] = await Promise.all([
    fetchGetGenDetail(props.tableId),
    fetchGetGenDicts(),
    fetchGetMenuTree()
  ]);
  loading.value = false;
  if (!d.error) detail.value = d.data;
  if (!dict.error) dicts.value = dict.data;
  if (!menus.error) dirOptions.value = toDirOptions(menus.data);
}

watch(visible, v => {
  if (v) load();
});

const dictOptions = computed(() => dicts.value.map(d => ({ label: `${d.name}（${d.code}）`, value: d.code })));

const htmlOptions = computed(() =>
  (['input', 'textarea', 'number', 'select', 'radio', 'date', 'datetime', 'switch'] as Api.Gen.HtmlType[]).map(v => ({
    label: $t(`page.gen.html.${v}` as App.I18n.I18nKey),
    value: v
  }))
);

/** 和后端一致：每种 Java 类型能用的控件 */
function htmlOptionsFor(javaType: string) {
  const allowed: Record<string, Api.Gen.HtmlType[]> = {
    String: ['input', 'textarea', 'select', 'radio'],
    Boolean: ['switch'],
    LocalDate: ['date'],
    LocalDateTime: ['datetime']
  };
  const list = allowed[javaType] ?? ['number'];
  return htmlOptions.value.filter(o => list.includes(o.value));
}

const queryOptions = computed(() =>
  (['EQ', 'LIKE', 'BETWEEN'] as Api.Gen.QueryType[]).map(v => ({
    label: $t(`page.gen.queryTypes.${v}` as App.I18n.I18nKey),
    value: v
  }))
);

function check(row: Api.Gen.Column, key: 'list' | 'query' | 'form' | 'required', disabled = false) {
  return h(NCheckbox, {
    checked: row[key],
    disabled: row.pk || disabled,
    onUpdateChecked: (v: boolean) => {
      row[key] = v;
      if (key === 'form' && !v) row.required = false;
    }
  });
}

const columns = computed<DataTableColumns<Api.Gen.Column>>(() => [
  { key: 'sortNo', title: '#', width: 44, render: row => row.sortNo },
  {
    key: 'columnName',
    title: $t('page.gen.columnName'),
    width: 150,
    render: row => (row.pk ? `${row.columnName} 🔑` : row.columnName)
  },
  { key: 'columnType', title: $t('page.gen.columnType'), width: 100 },
  {
    key: 'columnComment',
    title: $t('page.gen.columnComment'),
    width: 150,
    render: row =>
      h(NInput, { size: 'small', value: row.columnComment, onUpdateValue: (v: string) => (row.columnComment = v) })
  },
  {
    key: 'javaField',
    title: $t('page.gen.javaField'),
    width: 140,
    render: row => h(NInput, { size: 'small', value: row.javaField, onUpdateValue: (v: string) => (row.javaField = v) })
  },
  { key: 'javaType', title: $t('page.gen.javaType'), width: 110 },
  { key: 'list', title: $t('page.gen.list'), width: 56, align: 'center', render: row => check(row, 'list') },
  { key: 'query', title: $t('page.gen.query'), width: 56, align: 'center', render: row => check(row, 'query') },
  {
    key: 'queryType',
    title: $t('page.gen.queryType'),
    width: 100,
    render: row =>
      h(NSelect, {
        size: 'small',
        value: row.queryType,
        options: queryOptions.value,
        disabled: !row.query,
        onUpdateValue: (v: Api.Gen.QueryType) => (row.queryType = v)
      })
  },
  { key: 'form', title: $t('page.gen.form'), width: 56, align: 'center', render: row => check(row, 'form') },
  {
    key: 'required',
    title: $t('page.gen.required'),
    width: 56,
    align: 'center',
    render: row => check(row, 'required', !row.form)
  },
  {
    key: 'htmlType',
    title: $t('page.gen.htmlType'),
    width: 110,
    render: row =>
      h(NSelect, {
        size: 'small',
        value: row.htmlType,
        options: htmlOptionsFor(row.javaType),
        onUpdateValue: (v: Api.Gen.HtmlType) => (row.htmlType = v)
      })
  },
  {
    key: 'dictCode',
    title: $t('page.gen.dictCode'),
    width: 180,
    render: row =>
      row.javaType === 'String'
        ? h(NSelect, {
            size: 'small',
            value: row.dictCode,
            options: dictOptions.value,
            clearable: true,
            filterable: true,
            onUpdateValue: (v: string | null) => {
              row.dictCode = v;
              // 选了字典自动换成下拉；清掉字典换回文本框
              if (v && row.htmlType !== 'select' && row.htmlType !== 'radio') row.htmlType = 'select';
              if (!v && (row.htmlType === 'select' || row.htmlType === 'radio')) row.htmlType = 'input';
            }
          })
        : '-'
  }
]);

async function handleSave() {
  if (!props.tableId || !detail.value) return;
  saving.value = true;
  const { error } = await fetchSaveGen(props.tableId, { table: detail.value.table, columns: detail.value.columns });
  saving.value = false;
  if (!error) {
    window.$message?.success($t('page.gen.saveSuccess'));
    visible.value = false;
    emit('saved');
  }
}
</script>

<template>
  <NModal
    v-model:show="visible"
    preset="card"
    :title="$t('page.gen.editTitle', { name: detail?.table.tableName ?? '' })"
    class="w-95vw"
  >
    <NSpin :show="loading">
      <NTabs v-if="detail" v-model:value="tab" type="line">
        <NTabPane name="basic" :tab="$t('page.gen.basic')">
          <NForm label-placement="left" :label-width="110" class="max-w-900px pt-8px">
            <NGrid :cols="2" :x-gap="24" responsive="screen" item-responsive>
              <NFormItemGi span="2 m:1" :label="$t('page.gen.functionName')">
                <NInput v-model:value="detail.table.functionName" />
              </NFormItemGi>
              <NFormItemGi span="2 m:1" :label="$t('page.gen.tableComment')">
                <NInput v-model:value="detail.table.tableComment" />
              </NFormItemGi>
              <NFormItemGi span="2 m:1" :label="$t('page.gen.moduleName')">
                <NInput v-model:value="detail.table.moduleName" :placeholder="$t('page.gen.moduleNameTip')" />
              </NFormItemGi>
              <NFormItemGi span="2 m:1" :label="$t('page.gen.businessName')">
                <NInput v-model:value="detail.table.businessName" :placeholder="$t('page.gen.businessNameTip')" />
              </NFormItemGi>
              <NFormItemGi span="2 m:1" :label="$t('page.gen.className')">
                <NInput v-model:value="detail.table.className" />
              </NFormItemGi>
              <NFormItemGi span="2 m:1" :label="$t('page.gen.menuIcon')">
                <NInput v-model:value="detail.table.menuIcon" placeholder="mdi:file-table-outline">
                  <template #suffix>
                    <SvgIcon v-if="detail.table.menuIcon" :icon="detail.table.menuIcon" class="text-16px" />
                  </template>
                </NInput>
              </NFormItemGi>
              <NFormItemGi span="2 m:1" :label="$t('page.gen.parentMenu')">
                <NTreeSelect
                  v-model:value="detail.table.parentMenuId"
                  :options="dirOptions"
                  key-field="id"
                  label-field="label"
                  clearable
                  default-expand-all
                  :placeholder="$t('page.gen.parentMenuTip')"
                />
              </NFormItemGi>
              <NFormItemGi span="2 m:1" :label="$t('page.gen.options')">
                <NSpace :size="20" align="center">
                  <NCheckbox v-model:checked="detail.table.enableExport">{{ $t('page.gen.enableExport') }}</NCheckbox>
                  <NTooltip :disabled="detail.hasBase && detail.hasDept">
                    <template #trigger>
                      <NCheckbox
                        v-model:checked="detail.table.dataScope"
                        :disabled="!detail.hasBase || !detail.hasDept"
                      >
                        {{ $t('page.gen.dataScope') }}
                      </NCheckbox>
                    </template>
                    {{ $t('page.gen.dataScopeTip') }}
                  </NTooltip>
                </NSpace>
              </NFormItemGi>
            </NGrid>
          </NForm>
          <NAlert type="info" :show-icon="false" class="mt-8px max-w-900px">
            {{
              $t('page.gen.pathTip', {
                api: `/${detail.table.moduleName}/${detail.table.businessName}`,
                view: `views/${detail.table.moduleName}/`,
                perm: `${detail.table.moduleName}:${detail.table.businessName}:*`
              })
            }}
          </NAlert>
        </NTabPane>
        <NTabPane name="columns" :tab="$t('page.gen.columns')">
          <NDataTable
            size="small"
            :columns="columns"
            :data="detail.columns"
            :row-key="(row: Api.Gen.Column) => row.id"
            :max-height="520"
            :scroll-x="1500"
          />
          <div class="mt-8px text-12px text-#999">{{ $t('page.gen.columnsTip') }}</div>
        </NTabPane>
      </NTabs>
    </NSpin>
    <template #footer>
      <NSpace justify="end">
        <NButton @click="visible = false">{{ $t('common.cancel') }}</NButton>
        <NButton type="primary" :loading="saving" @click="handleSave">{{ $t('page.manage.save') }}</NButton>
      </NSpace>
    </template>
  </NModal>
</template>

<style scoped></style>
