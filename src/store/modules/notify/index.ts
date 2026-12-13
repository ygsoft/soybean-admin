import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { getServiceBaseURL } from '@/utils/service';
import { createSseClient } from '@/utils/sse';
import { fetchGetUnread } from '@/service/api';
import { getAuthorization } from '@/service/request/shared';
import { SetupStoreId } from '@/enum';
import { useAuthStore } from '../auth';

/** SSE 断开期间的兜底轮询间隔 */
const POLL_INTERVAL = 60_000;

/**
 * 通知仓库：未读数 + SSE 推送。
 *
 * 服务端只推送"有变化"的信号，收到后重新查未读数，并把 version + 1，列表组件 watch version 自己刷新。
 */
export const useNotifyStore = defineStore(SetupStoreId.Notify, () => {
  const authStore = useAuthStore();

  const noticeUnread = ref(0);
  const messageUnread = ref(0);
  const total = computed(() => noticeUnread.value + messageUnread.value);
  const connected = ref(false);
  /** 每次有变化 +1 */
  const version = ref(0);

  let pollTimer: ReturnType<typeof setInterval> | undefined;

  async function refreshUnread() {
    // 走统一的请求实例：token 过期会自动刷新，被踢下线会自动退出
    const { data, error } = await fetchGetUnread();
    if (!error && data) {
      noticeUnread.value = data.notice;
      messageUnread.value = data.message;
    }
    return !error;
  }

  /** 有变化：刷新未读数，并通知列表刷新（本地操作后也调用它） */
  function changed() {
    version.value += 1;
    refreshUnread();
  }

  const isHttpProxy = import.meta.env.DEV && import.meta.env.VITE_HTTP_PROXY === 'Y';
  const { baseURL } = getServiceBaseURL(import.meta.env, isHttpProxy);

  const client = createSseClient({
    url: `${baseURL}/notify/stream`,
    getHeaders: () => {
      const auth = getAuthorization();
      return auth ? { Authorization: auth } : ({} as Record<string, string>);
    },
    onEvent: event => {
      if (event.event === 'notify') changed();
    },
    onOpen: () => {
      connected.value = true;
      refreshUnread();
    },
    onClose: () => {
      connected.value = false;
    },
    beforeReconnect: async () => {
      await refreshUnread();
      return authStore.isLogin;
    }
  });

  function start() {
    if (!authStore.isLogin) return;
    refreshUnread();
    client.start();
    if (!pollTimer) {
      pollTimer = setInterval(() => {
        if (!connected.value && authStore.isLogin) refreshUnread();
      }, POLL_INTERVAL);
    }
  }

  function stop() {
    client.stop();
    clearInterval(pollTimer);
    pollTimer = undefined;
    connected.value = false;
    noticeUnread.value = 0;
    messageUnread.value = 0;
  }

  return { noticeUnread, messageUnread, total, connected, version, refreshUnread, changed, start, stop };
});
