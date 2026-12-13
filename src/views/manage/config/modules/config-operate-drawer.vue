<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { FormInst, FormItemRule, FormRules } from 'naive-ui';
import { fetchCreateConfig, fetchUpdateConfig } from '@/service/api';
import { $t } from '@/locales';

defineOptions({ name: 'ConfigOperateDrawer' });

interface Props {
  operateType: NaiveUI.TableOperateType;
  rowData?: Api.Config.Config | null;
}

const props = defineProps<Props>();

interface Emits {
  (e: 'submitted'): void;
}

const emit = defineEmits<Emits>();

const visible = defineModel<boolean>('visible', { default: false });

const formRef = ref<FormInst | null>(null);
const submitting = ref(false);

const MASK = '******';

const title = computed(() =>
  props.operateType === 'add' ? $t('page.config.addConfig') : $t('page.config.editConfig')
);

const isEdit = computed(() => props.operateType === 'edit' && Boolean(props.rowData));
const isBuiltin = computed(() => isEdit.value && Boolean(props.rowData?.builtin));

const valueTypeOptions = ['string', 'number', 'boolean', 'json'].map(v => ({ label: v, value: v }));

function createDefaultModel(): Api.Config.ConfigEdit {
  return {
    configKey: '',
    configName: '',
    configValue: '',
    valueType: 'string',
    sensitive: false,
    publicFlag: false,
    remark: ''
  };
}

const model = ref<Api.Config.ConfigEdit>(createDefaultModel());

/** 开关：boolean 类型的值和 'true' / 'false' 字符串互转 */
const boolValue = computed({
  get: () => model.value.configValue === 'true',
  set: (v: boolean) => {
    model.value.configValue = v ? 'true' : 'false';
  }
});

/** 数字框：number 类型的值和字符串互转 */
const numberValue = computed<number | null>({
  get: () => (model.value.configValue === '' ? null : Number(model.value.configValue)),
  set: v => {
    model.value.configValue = v === null || v === undefined ? '' : String(v);
  }
});

/** 编辑敏感参数时，值留空表示不修改 */
const keepSecret = computed(() => isEdit.value && model.value.sensitive && props.rowData?.sensitive);

const rules = computed<FormRules>(() => ({
  configKey: [
    { required: true, message: $t('page.config.formConfigKey'), trigger: 'blur' },
    { pattern: /^[a-zA-Z][a-zA-Z0-9_.-]*$/, message: $t('page.config.ruleConfigKey'), trigger: 'blur' }
  ],
  configName: [{ required: true, message: $t('page.config.formConfigName'), trigger: 'blur' }],
  configValue: [
    {
      trigger: 'blur',
      validator: (_rule: FormItemRule, value: string) => {
        if (!value || model.value.valueType !== 'json') return true;
        try {
          JSON.parse(value);
          return true;
        } catch {
          return new Error($t('page.config.ruleJson'));
        }
      }
    }
  ]
}));

watch(
  () => model.value.valueType,
  (type, old) => {
    if (!old || type === old) return;
    if (type === 'boolean') model.value.configValue = model.value.configValue === 'true' ? 'true' : 'false';
    if (type === 'number' && Number.isNaN(Number(model.value.configValue))) model.value.configValue = '';
  }
);

watch(
  () => model.value.sensitive,
  v => {
    if (v) model.value.publicFlag = false;
  }
);

function handleInitModel() {
  model.value = createDefaultModel();
  if (isEdit.value && props.rowData) {
    const r = props.rowData;
    model.value = {
      configKey: r.configKey,
      configName: r.configName,
      // 敏感参数不回显（后端返回的是 ******），留空表示不修改
      configValue: r.sensitive ? '' : (r.configValue ?? ''),
      valueType: r.valueType,
      sensitive: r.sensitive,
      publicFlag: r.publicFlag,
      remark: r.remark ?? ''
    };
  }
}

async function handleSubmit() {
  try {
    await formRef.value?.validate();
  } catch {
    return;
  }
  if (model.value.configValue === MASK) model.value.configValue = '';
  submitting.value = true;
  const { error } =
    isEdit.value && props.rowData
      ? await fetchUpdateConfig(props.rowData.id, model.value)
      : await fetchCreateConfig(model.value);
  submitting.value = false;
  if (!error) {
    window.$message?.success(isEdit.value ? $t('common.updateSuccess') : $t('common.addSuccess'));
    visible.value = false;
    emit('submitted');
  }
}

watch(visible, () => {
  if (visible.value) {
    handleInitModel();
    formRef.value?.restoreValidation();
  }
});
</script>

<template>
  <NDrawer v-model:show="visible" display-directive="show" :width="460">
    <NDrawerContent :title="title" :native-scrollbar="false" closable>
      <NForm ref="formRef" :model="model" :rules="rules" label-placement="top">
        <NFormItem :label="$t('page.config.configName')" path="configName">
          <NInput v-model:value="model.configName" maxlength="100" :placeholder="$t('page.config.formConfigName')" />
        </NFormItem>
        <NFormItem :label="$t('page.config.configKey')" path="configKey">
          <NInput
            v-model:value="model.configKey"
            :disabled="isBuiltin"
            maxlength="100"
            :placeholder="$t('page.config.formConfigKey')"
          />
        </NFormItem>
        <NFormItem :label="$t('page.config.valueType')" path="valueType">
          <NRadioGroup v-model:value="model.valueType" :disabled="isBuiltin">
            <NRadioButton v-for="item in valueTypeOptions" :key="item.value" :value="item.value" :label="item.label" />
          </NRadioGroup>
        </NFormItem>
        <NFormItem :label="$t('page.config.configValue')" path="configValue">
          <NSwitch v-if="model.valueType === 'boolean'" v-model:value="boolValue" />
          <NInputNumber
            v-else-if="model.valueType === 'number'"
            v-model:value="numberValue"
            class="w-full"
            :placeholder="keepSecret ? $t('page.config.keepSecret') : ''"
          />
          <NInput
            v-else-if="model.valueType === 'json'"
            v-model:value="model.configValue"
            type="textarea"
            :rows="6"
            maxlength="2000"
            :placeholder="keepSecret ? $t('page.config.keepSecret') : '{ }'"
          />
          <NInput
            v-else
            v-model:value="model.configValue"
            :type="model.sensitive ? 'password' : 'text'"
            show-password-on="click"
            maxlength="2000"
            :placeholder="keepSecret ? $t('page.config.keepSecret') : ''"
          />
        </NFormItem>
        <NFormItem :label="$t('page.config.sensitive')" path="sensitive">
          <NSpace vertical :size="4">
            <NSwitch v-model:value="model.sensitive" />
            <span class="text-12px text-#999">{{ $t('page.config.sensitiveTip') }}</span>
          </NSpace>
        </NFormItem>
        <NFormItem :label="$t('page.config.public')" path="publicFlag">
          <NSpace vertical :size="4">
            <NSwitch v-model:value="model.publicFlag" :disabled="model.sensitive" />
            <span class="text-12px text-#999">{{ $t('page.config.publicTip') }}</span>
          </NSpace>
        </NFormItem>
        <NFormItem :label="$t('page.config.remark')" path="remark">
          <NInput v-model:value="model.remark" type="textarea" :rows="3" maxlength="500" show-count />
        </NFormItem>
      </NForm>
      <template #footer>
        <NSpace :size="16">
          <NButton @click="visible = false">{{ $t('common.cancel') }}</NButton>
          <NButton type="primary" :loading="submitting" @click="handleSubmit">{{ $t('common.confirm') }}</NButton>
        </NSpace>
      </template>
    </NDrawerContent>
  </NDrawer>
</template>

<style scoped></style>
