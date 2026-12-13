<script setup lang="ts">
import { computed } from 'vue';
import { productCategoryRecord, productStatusRecord, toTranslatedOptions } from '@/constants/demo';
import { $t } from '@/locales';

defineOptions({ name: 'ProductSearch' });

interface Emits {
  (e: 'reset'): void;
  (e: 'search'): void;
}

const emit = defineEmits<Emits>();

const model = defineModel<Api.Demo.ProductSearchParams>('model', { required: true });

const categoryOptions = computed(() => toTranslatedOptions(productCategoryRecord));
const statusOptions = computed(() => toTranslatedOptions(productStatusRecord));

/** 日期区间选择器 <-> createTimeStart / createTimeEnd */
const createTimeRange = computed<[string, string] | null>({
  get: () =>
    model.value.createTimeStart && model.value.createTimeEnd
      ? [model.value.createTimeStart, model.value.createTimeEnd]
      : null,
  set: val => {
    model.value.createTimeStart = val?.[0] ?? null;
    model.value.createTimeEnd = val?.[1] ?? null;
  }
});

function reset() {
  emit('reset');
}

function search() {
  emit('search');
}
</script>

<template>
  <NCard :bordered="false" size="small" class="card-wrapper">
    <NForm :model="model" label-placement="left" :label-width="80">
      <NGrid responsive="screen" item-responsive>
        <NFormItemGi span="24 s:12 m:8" :label="$t('page.demo.product.productName')" path="productName" class="pr-24px">
          <NInput
            v-model:value="model.productName"
            clearable
            :placeholder="$t('page.demo.product.formProductName')"
            @keyup.enter="search"
          />
        </NFormItemGi>
        <NFormItemGi span="24 s:12 m:8" :label="$t('page.demo.product.category')" path="category" class="pr-24px">
          <NSelect
            v-model:value="model.category"
            :options="categoryOptions"
            clearable
            :placeholder="$t('page.demo.product.formCategory')"
          />
        </NFormItemGi>
        <NFormItemGi span="24 s:12 m:8" :label="$t('page.demo.product.status')" path="status" class="pr-24px">
          <NSelect
            v-model:value="model.status"
            :options="statusOptions"
            clearable
            :placeholder="$t('page.demo.product.formStatus')"
          />
        </NFormItemGi>
        <NFormItemGi span="24 s:12 m:8" :label="$t('page.demo.product.priceRange')" class="pr-24px">
          <div class="w-full flex-y-center gap-8px">
            <NInputNumber
              v-model:value="model.minPrice"
              :min="0"
              :precision="2"
              clearable
              :show-button="false"
              :placeholder="$t('page.demo.product.minPrice')"
              class="flex-1"
            />
            <span>-</span>
            <NInputNumber
              v-model:value="model.maxPrice"
              :min="0"
              :precision="2"
              clearable
              :show-button="false"
              :placeholder="$t('page.demo.product.maxPrice')"
              class="flex-1"
            />
          </div>
        </NFormItemGi>
        <NFormItemGi span="24 s:12 m:8" :label="$t('page.demo.product.createTimeRange')" class="pr-24px">
          <NDatePicker
            v-model:formatted-value="createTimeRange"
            type="daterange"
            value-format="yyyy-MM-dd"
            clearable
            :start-placeholder="$t('page.demo.product.startDate')"
            :end-placeholder="$t('page.demo.product.endDate')"
            class="w-full"
          />
        </NFormItemGi>
        <NFormItemGi span="24 s:12 m:8" :label="$t('page.demo.product.remark')" path="remark" class="pr-24px">
          <NInput
            v-model:value="model.remark"
            clearable
            :placeholder="$t('page.demo.product.formRemark')"
            @keyup.enter="search"
          />
        </NFormItemGi>
        <!-- 按钮单独一行、居中显示，搜索在前 -->
        <NFormItemGi span="24" :show-label="false" :show-feedback="false">
          <NSpace class="w-full" justify="center">
            <NButton type="primary" ghost @click="search">
              <template #icon>
                <icon-ic-round-search class="text-icon" />
              </template>
              {{ $t('common.search') }}
            </NButton>
            <NButton @click="reset">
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
