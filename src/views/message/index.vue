<script setup lang="ts">
import { ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { $t } from '@/locales';
import { useNotifyStore } from '@/store/modules/notify';
import MyMessageTable from './modules/my-message-table.vue';
import MyNoticeTable from './modules/my-notice-table.vue';

defineOptions({ name: 'Message' });

const route = useRoute();
const notifyStore = useNotifyStore();

const tab = ref<'notice' | 'message'>(route.query.tab === 'message' ? 'message' : 'notice');

watch(
  () => route.query.tab,
  v => {
    if (v === 'notice' || v === 'message') tab.value = v;
  }
);
</script>

<template>
  <NCard :bordered="false" size="small" class="card-wrapper h-full">
    <NTabs v-model:value="tab" type="line" animated>
      <NTabPane
        name="notice"
        :tab="`${$t('page.notify.tabNotice')}${notifyStore.noticeUnread ? ` (${notifyStore.noticeUnread})` : ''}`"
      >
        <MyNoticeTable />
      </NTabPane>
      <NTabPane
        name="message"
        :tab="`${$t('page.notify.tabMessage')}${notifyStore.messageUnread ? ` (${notifyStore.messageUnread})` : ''}`"
      >
        <MyMessageTable />
      </NTabPane>
    </NTabs>
  </NCard>
</template>

<style scoped></style>
