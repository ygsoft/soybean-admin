<script setup lang="ts">
import { ref } from 'vue';
import DictDataPanel from './modules/dict-data-panel.vue';
import DictTypePanel from './modules/dict-type-panel.vue';

defineOptions({ name: 'ManageDict' });

/** 左边选中的字典类型 */
const currentType = ref<Api.Dict.DictType | null>(null);
</script>

<template>
  <div class="h-full min-h-500px flex gap-16px overflow-hidden lt-md:flex-col lt-sm:overflow-auto">
    <DictTypePanel v-model:current="currentType" class="w-420px shrink-0 lt-md:w-full" />
    <DictDataPanel :type="currentType" class="min-w-0 flex-1" />
  </div>
</template>

<style scoped></style>
