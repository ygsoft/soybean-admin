<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { FormInst, FormRules } from 'naive-ui';
import {
  fetchCreateNotice,
  fetchGetAllRoles,
  fetchGetNotice,
  fetchPublishNotice,
  fetchUpdateNotice
} from '@/service/api';
import { $t } from '@/locales';
import { useDictStore } from '@/store/modules/dict';
import { useAuth } from '@/hooks/business/auth';

defineOptions({ name: 'NoticeOperateDrawer' });

interface Props {
  operateType: NaiveUI.TableOperateType;
  rowData?: Api.Notify.Notice | null;
}

const props = defineProps<Props>();

interface Emits {
  (e: 'submitted'): void;
}

const emit = defineEmits<Emits>();

const visible = defineModel<boolean>('visible', { default: false });

const { hasAuth } = useAuth();
const dictStore = useDictStore();

const formRef = ref<FormInst | null>(null);
const loading = ref(false);
const submitting = ref(false);

const title = computed(() =>
  props.operateType === 'add' ? $t('page.notice.addNotice') : $t('page.notice.editNotice')
);

const roleOptions = ref<{ label: string; value: number }[]>([]);

async function loadRoles() {
  if (roleOptions.value.length) return;
  const { data, error } = await fetchGetAllRoles();
  if (!error) roleOptions.value = data.map(r => ({ label: `${r.roleName}（${r.roleCode}）`, value: r.id }));
}

const scopeOptions = computed(() => [
  { label: $t('page.notice.scopeAll'), value: 'all' },
  { label: $t('page.notice.scopeRole'), value: 'role' }
]);

function createDefaultModel(): Api.Notify.NoticeEdit {
  return {
    title: '',
    content: '',
    noticeType: dictStore.defaultValue('notice_type'),
    noticeLevel: dictStore.defaultValue('notice_level'),
    noticeScope: 'all',
    roleIds: [],
    expireTime: null,
    top: false,
    popup: false
  };
}

const model = ref<Api.Notify.NoticeEdit>(createDefaultModel());

/** 编辑器空内容是 <p><br></p> */
function isEmptyHtml(html: string) {
  return !html || html.replace(/<p><br><\/p>/g, '').replace(/\s|&nbsp;/g, '') === '';
}

const rules = computed<FormRules>(() => ({
  title: [{ required: true, message: $t('page.notice.formTitle'), trigger: 'blur' }],
  noticeType: [{ required: true, message: $t('page.notice.noticeType'), trigger: 'change' }],
  noticeLevel: [{ required: true, message: $t('page.notice.noticeLevel'), trigger: 'change' }],
  roleIds: [
    {
      trigger: 'change',
      validator: () =>
        model.value.noticeScope !== 'role' || model.value.roleIds.length > 0 || new Error($t('page.notice.formRoles'))
    }
  ]
}));

/** 只能选当前时间之后 */
function disablePast(ts: number) {
  return ts < Date.now() - 24 * 3600 * 1000;
}

async function handleInit() {
  model.value = createDefaultModel();
  loadRoles();
  if (props.operateType === 'edit' && props.rowData) {
    // 列表不带正文，编辑时单独查详情
    loading.value = true;
    const { data, error } = await fetchGetNotice(props.rowData.id);
    loading.value = false;
    if (!error) {
      model.value = {
        title: data.title,
        content: data.content ?? '',
        noticeType: data.noticeType,
        noticeLevel: data.noticeLevel,
        noticeScope: data.noticeScope,
        roleIds: data.roleIds ?? [],
        expireTime: data.expireTime,
        top: data.top,
        popup: Boolean(data.popup)
      };
    }
  }
}

async function handleSubmit(publish: boolean) {
  try {
    await formRef.value?.validate();
  } catch {
    return;
  }
  if (isEmptyHtml(model.value.content)) {
    window.$message?.error($t('page.notice.formContent'));
    return;
  }
  submitting.value = true;
  let id = props.rowData?.id ?? null;
  if (props.operateType === 'edit' && id) {
    const { error } = await fetchUpdateNotice(id, model.value);
    if (error) {
      submitting.value = false;
      return;
    }
  } else {
    const { data, error } = await fetchCreateNotice(model.value);
    if (error) {
      submitting.value = false;
      return;
    }
    id = data;
  }
  if (publish && id) {
    const { error } = await fetchPublishNotice(id);
    if (!error) window.$message?.success($t('page.notice.publishSuccess'));
  } else {
    window.$message?.success(props.operateType === 'add' ? $t('common.addSuccess') : $t('common.updateSuccess'));
  }
  submitting.value = false;
  visible.value = false;
  emit('submitted');
}

watch(visible, () => {
  if (visible.value) {
    handleInit();
    formRef.value?.restoreValidation();
  }
});
</script>

<template>
  <NDrawer v-model:show="visible" display-directive="show" :width="960" class="max-w-100vw">
    <NDrawerContent :title="title" :native-scrollbar="false" closable>
      <NSpin :show="loading">
        <NForm ref="formRef" :model="model" :rules="rules" label-placement="top">
          <NFormItem :label="$t('page.notice.noticeTitle')" path="title">
            <NInput v-model:value="model.title" maxlength="200" show-count :placeholder="$t('page.notice.formTitle')" />
          </NFormItem>
          <NGrid :cols="24" :x-gap="16" item-responsive responsive="screen">
            <NFormItemGi span="24 m:8" :label="$t('page.notice.noticeType')" path="noticeType">
              <DictSelect v-model:value="model.noticeType" dict="notice_type" mode="radio" />
            </NFormItemGi>
            <NFormItemGi span="24 m:8" :label="$t('page.notice.noticeLevel')" path="noticeLevel">
              <DictSelect v-model:value="model.noticeLevel" dict="notice_level" mode="radio" />
            </NFormItemGi>
            <NFormItemGi span="24 m:8" :label="$t('page.notice.top')" path="top">
              <NSwitch v-model:value="model.top" />
            </NFormItemGi>
            <NFormItemGi span="24 m:16" :label="$t('page.notice.popupLabel')" path="popup">
              <NSpace align="center" :size="12">
                <NSwitch v-model:value="model.popup" />
                <span class="text-12px text-#999">{{ $t('page.notice.popupTip') }}</span>
              </NSpace>
            </NFormItemGi>
            <NFormItemGi span="24 m:8" :label="$t('page.notice.scope')" path="noticeScope">
              <NRadioGroup v-model:value="model.noticeScope">
                <NRadio v-for="item in scopeOptions" :key="item.value" :value="item.value" :label="item.label" />
              </NRadioGroup>
            </NFormItemGi>
            <NFormItemGi
              v-if="model.noticeScope === 'role'"
              span="24 m:8"
              :label="$t('page.notice.roles')"
              path="roleIds"
            >
              <NSelect
                v-model:value="model.roleIds"
                :options="roleOptions"
                multiple
                :placeholder="$t('page.notice.formRoles')"
              />
            </NFormItemGi>
            <NFormItemGi span="24 m:8" :label="$t('page.notice.expireTime')" path="expireTime">
              <NDatePicker
                v-model:formatted-value="model.expireTime"
                type="datetime"
                value-format="yyyy-MM-dd HH:mm:ss"
                clearable
                :is-date-disabled="disablePast"
                :placeholder="$t('page.notice.expireTip')"
                class="w-full"
              />
            </NFormItemGi>
          </NGrid>
          <NFormItem :label="$t('page.notice.content')" path="content">
            <RichEditor
              v-if="visible"
              v-model:value="model.content"
              :placeholder="$t('page.notice.editorPlaceholder')"
            />
          </NFormItem>
        </NForm>
      </NSpin>
      <template #footer>
        <NSpace :size="16">
          <NButton @click="visible = false">{{ $t('common.cancel') }}</NButton>
          <NButton :loading="submitting" @click="handleSubmit(false)">{{ $t('page.notice.saveDraft') }}</NButton>
          <NButton
            v-if="hasAuth('sys:notice:publish')"
            type="primary"
            :loading="submitting"
            @click="handleSubmit(true)"
          >
            {{ $t('page.notice.saveAndPublish') }}
          </NButton>
        </NSpace>
      </template>
    </NDrawerContent>
  </NDrawer>
</template>

<style scoped></style>
