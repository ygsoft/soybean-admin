<script setup lang="ts">
import { computed } from 'vue';
import { $t } from '@/locales';

defineOptions({ name: 'NoticeSearch' });

interface Emits {
  (e: 'reset'): void;
  (e: 'search'): void;
}

const emit = defineEmits<Emits>();

const model = defineModel<Api.Notify.NoticeSearchParams>('model', { required: true });

const statusOptions = computed(() => [
  { label: $t('page.notice.statusDraft'), value: '0' },
  { label: $t('page.notice.statusPublished'), value: '1' },
  { label: $t('page.notice.statusRevoked'), value: '2' }
]);
</script>

<template>
  <NCard :bordered="false" size="small" class="card-wrapper">
    <NForm :model="model" label-placement="left" :label-width="80">
      <NGrid responsive="screen" item-responsive>
        <NFormItemGi span="24 s:12 m:8" :label="$t('page.notice.noticeTitle')" path="keyword" class="pr-24px">
          <NInput
            v-model:value="model.keyword"
            clearable
            :placeholder="$t('page.notice.formTitle')"
            @keyup.enter="emit('search')"
          />
        </NFormItemGi>
        <NFormItemGi span="24 s:12 m:8" :label="$t('page.notice.noticeType')" path="noticeType" class="pr-24px">
          <DictSelect v-model:value="model.noticeType" dict="notice_type" clearable />
        </NFormItemGi>
        <NFormItemGi span="24 s:12 m:8" :label="$t('page.notice.status')" path="status" class="pr-24px">
          <NSelect v-model:value="model.status" :options="statusOptions" clearable />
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
