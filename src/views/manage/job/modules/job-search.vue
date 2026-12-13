<script setup lang="ts">
import { computed } from 'vue';
import { jobStatusRecord, toTranslatedOptions } from '@/constants/job';
import { $t } from '@/locales';

defineOptions({ name: 'JobSearch' });

interface Props {
  handlerOptions: { label: string; value: string }[];
}

defineProps<Props>();

interface Emits {
  (e: 'reset'): void;
  (e: 'search'): void;
}

const emit = defineEmits<Emits>();

const model = defineModel<Api.Job.JobSearchParams>('model', { required: true });

const statusOptions = computed(() => toTranslatedOptions(jobStatusRecord));
</script>

<template>
  <NCard :bordered="false" size="small" class="card-wrapper">
    <NForm :model="model" label-placement="left" :label-width="80">
      <NGrid responsive="screen" item-responsive>
        <NFormItemGi span="24 s:12 m:8" :label="$t('page.job.jobName')" path="jobName" class="pr-24px">
          <NInput
            v-model:value="model.jobName"
            clearable
            :placeholder="$t('page.job.formJobName')"
            @keyup.enter="emit('search')"
          />
        </NFormItemGi>
        <NFormItemGi span="24 s:12 m:8" :label="$t('page.job.handlerName')" path="handlerName" class="pr-24px">
          <NSelect
            v-model:value="model.handlerName"
            :options="handlerOptions"
            clearable
            :placeholder="$t('page.job.formHandler')"
          />
        </NFormItemGi>
        <NFormItemGi span="24 s:12 m:8" :label="$t('page.job.status')" path="status" class="pr-24px">
          <NSelect
            v-model:value="model.status"
            :options="statusOptions"
            clearable
            :placeholder="$t('page.job.formStatus')"
          />
        </NFormItemGi>
        <!-- 按钮单独一行、居中显示，搜索在前 -->
        <NFormItemGi span="24" :show-label="false" :show-feedback="false">
          <NSpace class="w-full" justify="center">
            <NButton type="primary" ghost @click="emit('search')">
              <template #icon>
                <icon-ic-round-search class="text-icon" />
              </template>
              {{ $t('common.search') }}
            </NButton>
            <NButton @click="emit('reset')">
              <template #icon>
                <icon-ic-round-refresh class="text-icon" />
              </template>
              {{ $t('common.reset') }}
            </NButton>
          </NSpace>
        </NFormItemGi>
      </NGrid>
    </NForm>
  </NCard>
</template>

<style scoped></style>
