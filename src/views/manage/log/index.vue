<script setup lang="ts">
import { ref } from 'vue';
import LoginLog from './modules/login-log.vue';
import OperLog from './modules/oper-log.vue';

defineOptions({ name: 'ManageLog' });

const tab = ref<'oper' | 'login'>('oper');
</script>

<template>
  <div class="h-full min-h-500px flex-col-stretch overflow-hidden lt-sm:overflow-auto">
    <NCard :bordered="false" size="small" class="card-wrapper sm:flex-1-hidden" content-class="h-full flex-col">
      <NTabs v-model:value="tab" type="line" animated class="h-full flex-col" pane-class="flex-1-hidden">
        <NTabPane name="oper" :tab="$t('page.log.tabOper')" class="h-full">
          <OperLog />
        </NTabPane>
        <NTabPane name="login" :tab="$t('page.log.tabLogin')" display-directive="show:lazy" class="h-full">
          <LoginLog />
        </NTabPane>
      </NTabs>
    </NCard>
  </div>
</template>

<style scoped></style>
