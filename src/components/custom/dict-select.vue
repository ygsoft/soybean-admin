<script setup lang="ts">
import { computed } from 'vue';
import { useDictStore } from '@/store/modules/dict';

defineOptions({ name: 'DictSelect' });

interface Props {
  /** 字典编码 */
  dict: string;
  /** select：下拉框；radio：单选按钮组（选项少时用） */
  mode?: 'select' | 'radio';
  clearable?: boolean;
  placeholder?: string;
  disabled?: boolean;
}

const props = withDefaults(defineProps<Props>(), { mode: 'select', clearable: false, disabled: false });

const value = defineModel<string | null>('value', { default: null });

const dictStore = useDictStore();

const options = computed(() => dictStore.options(props.dict));
</script>

<template>
  <NRadioGroup v-if="mode === 'radio'" v-model:value="value" :disabled="disabled">
    <NRadio v-for="item in options" :key="item.value" :value="item.value" :label="item.label" />
  </NRadioGroup>
  <NSelect
    v-else
    v-model:value="value"
    :options="options"
    :clearable="clearable"
    :placeholder="placeholder"
    :disabled="disabled"
  />
</template>

<style scoped></style>
