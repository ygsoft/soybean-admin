<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { FormInst, FormItemRule, FormRules } from 'naive-ui';
import { jobMisfireRecord, jobStatusRecord, toTranslatedOptions } from '@/constants/job';
import { fetchCheckCron, fetchCreateJob, fetchUpdateJob } from '@/service/api';
import { $t } from '@/locales';

defineOptions({ name: 'JobOperateDrawer' });

interface Props {
  operateType: NaiveUI.TableOperateType;
  rowData?: Api.Job.Job | null;
  handlerOptions: { label: string; value: string }[];
}

const props = defineProps<Props>();

interface Emits {
  (e: 'submitted'): void;
}

const emit = defineEmits<Emits>();

const visible = defineModel<boolean>('visible', { default: false });

const formRef = ref<FormInst | null>(null);
const submitting = ref(false);

const title = computed(() => (props.operateType === 'add' ? $t('page.job.addJob') : $t('page.job.editJob')));

const statusOptions = computed(() => toTranslatedOptions(jobStatusRecord));
const misfireOptions = computed(() => toTranslatedOptions(jobMisfireRecord));

function createDefaultModel(): Api.Job.JobEdit {
  return {
    jobName: '',
    handlerName: null,
    jobParams: '',
    cronExpression: '',
    misfirePolicy: '2',
    concurrent: false,
    status: '1',
    alertEmails: '',
    remark: ''
  };
}

const model = ref<Api.Job.JobEdit>(createDefaultModel());

const EMAIL_REG = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const rules = computed<FormRules>(() => ({
  jobName: [{ required: true, message: $t('page.job.formJobName'), trigger: 'blur' }],
  handlerName: [{ required: true, message: $t('page.job.formHandler'), trigger: 'change' }],
  cronExpression: [{ required: true, message: $t('page.job.formCron'), trigger: 'blur' }],
  alertEmails: [
    {
      trigger: 'blur',
      validator: (_rule: FormItemRule, value: string) => {
        if (!value?.trim()) return true;
        const ok = value
          .split(/[,;，；\s]+/)
          .filter(Boolean)
          .every(item => EMAIL_REG.test(item));
        return ok || new Error($t('page.job.emailInvalid'));
      }
    }
  ]
}));

// ---------------- cron preview ----------------
const cronCheck = ref<Api.Job.CronCheck | null>(null);
let cronTimer: ReturnType<typeof setTimeout> | undefined;

watch(
  () => model.value.cronExpression,
  cron => {
    clearTimeout(cronTimer);
    if (!cron?.trim()) {
      cronCheck.value = null;
      return;
    }
    cronTimer = setTimeout(async () => {
      const { data, error } = await fetchCheckCron(cron.trim());
      if (!error) cronCheck.value = data;
    }, 400);
  }
);

function handleInitModel() {
  model.value = createDefaultModel();
  cronCheck.value = null;

  if (props.operateType === 'edit' && props.rowData) {
    const r = props.rowData;
    model.value = {
      jobName: r.jobName,
      handlerName: r.handlerName,
      jobParams: r.jobParams ?? '',
      cronExpression: r.cronExpression,
      misfirePolicy: r.misfirePolicy,
      concurrent: r.concurrent,
      status: r.status,
      alertEmails: r.alertEmails ?? '',
      remark: r.remark ?? ''
    };
  }
}

function closeDrawer() {
  visible.value = false;
}

async function handleSubmit() {
  try {
    await formRef.value?.validate();
  } catch {
    return;
  }
  if (cronCheck.value && !cronCheck.value.valid) {
    window.$message?.error(cronCheck.value.message || $t('page.job.cronInvalid'));
    return;
  }

  submitting.value = true;
  const { error } =
    props.operateType === 'edit' && props.rowData
      ? await fetchUpdateJob(props.rowData.id, model.value)
      : await fetchCreateJob(model.value);
  submitting.value = false;

  if (!error) {
    window.$message?.success(props.operateType === 'add' ? $t('common.addSuccess') : $t('common.updateSuccess'));
    closeDrawer();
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
        <NFormItem :label="$t('page.job.jobName')" path="jobName">
          <NInput v-model:value="model.jobName" maxlength="64" show-count :placeholder="$t('page.job.formJobName')" />
        </NFormItem>
        <NFormItem :label="$t('page.job.handlerName')" path="handlerName">
          <NSelect
            v-model:value="model.handlerName"
            :options="handlerOptions"
            :placeholder="$t('page.job.formHandler')"
          />
        </NFormItem>
        <NFormItem :label="$t('page.job.jobParams')" path="jobParams">
          <NInput v-model:value="model.jobParams" maxlength="500" :placeholder="$t('page.job.formParams')" />
        </NFormItem>
        <NFormItem :label="$t('page.job.cronExpression')" path="cronExpression" :show-feedback="false">
          <NInput v-model:value="model.cronExpression" placeholder="0 0 3 * * ?" />
        </NFormItem>
        <div class="mb-18px mt-6px min-h-20px text-12px leading-20px">
          <template v-if="cronCheck">
            <template v-if="cronCheck.valid">
              <div class="text-#999">{{ $t('page.job.cronNextTimes') }}</div>
              <div v-for="time in cronCheck.nextTimes" :key="time">{{ time }}</div>
            </template>
            <div v-else class="text-error">{{ cronCheck.message || $t('page.job.cronInvalid') }}</div>
          </template>
          <div v-else class="text-#999">{{ $t('page.job.cronTip') }}</div>
        </div>
        <NFormItem :label="$t('page.job.misfirePolicy')" path="misfirePolicy">
          <NRadioGroup v-model:value="model.misfirePolicy">
            <NRadio v-for="item in misfireOptions" :key="item.value" :value="item.value" :label="item.label" />
          </NRadioGroup>
        </NFormItem>
        <NFormItem :label="$t('page.job.concurrent')" path="concurrent">
          <NSwitch v-model:value="model.concurrent">
            <template #checked>{{ $t('page.job.allowConcurrent') }}</template>
            <template #unchecked>{{ $t('page.job.disallowConcurrent') }}</template>
          </NSwitch>
        </NFormItem>
        <NFormItem :label="$t('page.job.status')" path="status">
          <NRadioGroup v-model:value="model.status">
            <NRadio v-for="item in statusOptions" :key="item.value" :value="item.value" :label="item.label" />
          </NRadioGroup>
        </NFormItem>
        <NFormItem :label="$t('page.job.alertEmails')" path="alertEmails">
          <NInput v-model:value="model.alertEmails" maxlength="500" :placeholder="$t('page.job.formAlertEmails')" />
        </NFormItem>
        <NFormItem :label="$t('page.job.remark')" path="remark">
          <NInput
            v-model:value="model.remark"
            type="textarea"
            :rows="3"
            maxlength="500"
            show-count
            :placeholder="$t('page.job.formRemark')"
          />
        </NFormItem>
      </NForm>
      <template #footer>
        <NSpace :size="16">
          <NButton @click="closeDrawer">{{ $t('common.cancel') }}</NButton>
          <NButton type="primary" :loading="submitting" @click="handleSubmit">{{ $t('common.confirm') }}</NButton>
        </NSpace>
      </template>
    </NDrawerContent>
  </NDrawer>
</template>

<style scoped></style>
