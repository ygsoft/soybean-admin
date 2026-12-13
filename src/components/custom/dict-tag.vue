<script setup lang="ts">
import { computed } from 'vue';
import { useDictStore } from '@/store/modules/dict';

defineOptions({ name: 'DictTag' });

interface Props {
  /** 字典编码 */
  dict: string;
  /** 值 */
  value: string | number | null | undefined;
  size?: 'tiny' | 'small' | 'medium' | 'large';
}

const props = withDefaults(defineProps<Props>(), { size: 'small' });

const dictStore = useDictStore();

const item = computed(() =>
  props.value === null || props.value === undefined ? undefined : dictStore.find(props.dict, String(props.value))
);
const text = computed(() =>
  props.value === null || props.value === undefined ? '' : dictStore.label(props.dict, String(props.value))
);
</script>

<template>
  <NTag v-if="item" :size="size" :type="item.tagType || 'default'">{{ text }}</NTag>
  <span v-else-if="text">{{ text }}</span>
  <span v-else>-</span>
</template>

<style scoped></style>
