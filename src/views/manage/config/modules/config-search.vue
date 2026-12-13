<script setup lang="ts">
import { computed } from 'vue';
import { $t } from '@/locales';

defineOptions({ name: 'ConfigSearch' });

interface Emits {
  (e: 'reset'): void;
  (e: 'search'): void;
}

const emit = defineEmits<Emits>();

const model = defineModel<Api.Config.ConfigSearchParams>('model', { required: true });

const valueTypeOptions = ['string', 'number', 'boolean', 'json'].map(v => ({ label: v, value: v }));

const builtinOptions = computed(() => [
  { label: $t('page.config.builtin'), value: 'true' },
  { label: $t('page.config.custom'), value: 'false' }
]);

/** NSelect 不支持 boolean 作为值，这里转一下 */
const builtinValue = computed<string | null>({
  get: () => (model.value.builtin === null ? null : String(model.value.builtin)),
  set: v => {
    model.value.builtin = v === null ? null : v === 'true';
  }
});
</script>

<template>
  <NCard :bordered="false" size="small" class="card-wrapper">
    <NForm :model="model" label-placement="left" :label-width="80">
      <NGrid responsive="screen" item-responsive>
        <NFormItemGi span="24 s:12 m:8" :label="$t('page.config.keyword')" path="keyword" class="pr-24px">
          <NInput
            v-model:value="model.keyword"
            clearable
            :placeholder="$t('page.config.keywordPlaceholder')"
            @keyup.enter="emit('search')"
          />
        </NFormItemGi>
        <NFormItemGi span="24 s:12 m:8" :label="$t('page.config.valueType')" path="valueType" class="pr-24px">
          <NSelect v-model:value="model.valueType" :options="valueTypeOptions" clearable />
        </NFormItemGi>
        <NFormItemGi span="24 s:12 m:8" :label="$t('page.config.builtin')" class="pr-24px">
          <NSelect v-model:value="builtinValue" :options="builtinOptions" clearable />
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
