import { computed, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';
import { defineStore } from 'pinia';
import { useLoading } from '@sa/hooks';
import { loadPendingPopups } from '@/utils/notify-popup';
import { localStg } from '@/utils/storage';
import {
  fetchExitImpersonate,
  fetchGetUserInfo,
  fetchImpersonate,
  fetchImpersonateEnded,
  fetchLogin,
  fetchLogout
} from '@/service/api';
import { $t } from '@/locales';
import { useRouterPush } from '@/hooks/common/router';
import { SetupStoreId } from '@/enum';
import { useRouteStore } from '../route';
import { useTabStore } from '../tab';
import { clearAuthStorage, getToken } from './shared';

export const useAuthStore = defineStore(SetupStoreId.Auth, () => {
  const route = useRoute();
  const authStore = useAuthStore();
  const routeStore = useRouteStore();
  const tabStore = useTabStore();
  const { toLogin, redirectFromLogin } = useRouterPush(false);
  const { loading: loginLoading, startLoading, endLoading } = useLoading();

  const token = ref('');

  const userInfo: Api.Auth.UserInfo = reactive({
    userId: '',
    userName: '',
    nickName: null,
    avatar: null,
    roles: [],
    buttons: [],
    pwdReset: false,
    impersonatorName: null,
    impersonateExpireAt: null
  });

  /** is super role in static route */
  const isStaticSuper = computed(() => {
    const { VITE_AUTH_ROUTE_MODE, VITE_STATIC_SUPER_ROLE } = import.meta.env;

    return VITE_AUTH_ROUTE_MODE === 'static' && userInfo.roles.includes(VITE_STATIC_SUPER_ROLE);
  });

  /** Is login */
  const isLogin = computed(() => Boolean(token.value));

  /** Reset auth store */
  async function resetStore() {
    recordUserId();

    clearAuthStorage();

    authStore.$reset();

    if (!route.meta.constant) {
      await toLogin();
    }

    tabStore.cacheTabs();
    routeStore.resetStore();
  }

  /** Record the user ID of the previous login session Used to compare with the current user ID on next login */
  function recordUserId() {
    if (!userInfo.userId) {
      return;
    }

    // Store current user ID locally for next login comparison
    localStg.set('lastLoginUserId', userInfo.userId);
  }

  /**
   * Check if current login user is different from previous login user If different, clear all tabs
   *
   * @returns {boolean} Whether to clear all tabs
   */
  function checkTabClear(): boolean {
    if (!userInfo.userId) {
      return false;
    }

    const lastLoginUserId = localStg.get('lastLoginUserId');

    // Clear all tabs if current user is different from previous user
    if (!lastLoginUserId || lastLoginUserId !== userInfo.userId) {
      localStg.remove('globalTabs');
      tabStore.clearTabs();

      localStg.remove('lastLoginUserId');
      return true;
    }

    localStg.remove('lastLoginUserId');
    return false;
  }

  /**
   * Login
   *
   * @param userName User name
   * @param password Password
   * @param [redirect=true] Whether to redirect after login. Default is `true`
   */
  /** 返回是否登录成功（失败时登录页刷新验证码） */
  async function login(userName: string, password: string, redirect = true, captcha?: Api.Auth.CaptchaInput) {
    startLoading();

    const { data: loginToken, error } = await fetchLogin(userName, password, captcha);
    let success = false;

    if (!error) {
      const pass = await loginByToken(loginToken);

      if (pass) {
        success = true;
        // Check if the tab needs to be cleared
        const isClear = checkTabClear();
        let needRedirect = redirect;

        if (isClear) {
          // If the tab needs to be cleared,it means we don't need to redirect.
          needRedirect = false;
        }
        await redirectFromLogin(needRedirect);

        // 需要先改密码：路由守卫会跳到个人中心，这里只给提示
        if (userInfo.pwdReset) {
          window.$notification?.warning({
            title: $t('page.userCenter.pwdResetTitle'),
            content: $t('page.userCenter.pwdResetTip'),
            duration: 6000
          });
          endLoading();
          return true;
        }

        // 有登录弹窗要显示时，不再弹右上角的欢迎提示，避免两者同时出现
        const pending = await loadPendingPopups(userInfo.userId);
        const hasPopup = Boolean(pending && pending.notices.length + pending.messages.length > 0);

        if (!hasPopup)
          window.$notification?.success({
            title: $t('page.login.common.loginSuccess'),
            content: $t('page.login.common.welcomeBack', { userName: userInfo.userName }),
            duration: 4500
          });
      }
    } else {
      resetStore();
    }

    endLoading();
    return success;
  }

  /** Logout: notify backend to invalidate token, then reset store */
  async function logout() {
    // 模拟期间点退出登录 = 退出模拟，回到自己的身份
    if (localStg.get('impersonateOrigin')) {
      await exitImpersonate();
      return;
    }
    if (token.value) {
      await fetchLogout();
    }
    await resetStore();
  }

  async function loginByToken(loginToken: Api.Auth.LoginToken) {
    // 1. stored in the localStorage, the later requests need it in headers
    localStg.set('token', loginToken.token);
    localStg.set('refreshToken', loginToken.refreshToken);

    // 2. get user info
    const pass = await getUserInfo();

    if (pass) {
      token.value = loginToken.token;

      return true;
    }

    return false;
  }

  async function getUserInfo() {
    const { data: info, error } = await fetchGetUserInfo();

    if (!error) {
      // update store
      Object.assign(userInfo, info);

      return true;
    }

    return false;
  }

  async function initUserInfo() {
    const maybeToken = getToken();

    if (maybeToken) {
      token.value = maybeToken;
      const pass = await getUserInfo();

      if (!pass) {
        resetStore();
      }
    }
  }

  /** 修改密码后后端会重新签发 token：保存新 token，当前设备保持登录 */
  function updateToken(loginToken: Api.Auth.LoginToken) {
    localStg.set('token', loginToken.token);
    localStg.set('refreshToken', loginToken.refreshToken);
    token.value = loginToken.token;
  }

  /** 整页刷新到指定路径：重新加载菜单、路由、按钮权限 */
  function reloadTo(path: string) {
    const base = import.meta.env.VITE_BASE_URL || '/';
    window.location.href = `${base.replace(/\/$/, '')}${path}`;
  }

  /** 模拟登录：保存自己的令牌，换成目标用户的模拟令牌 */
  async function startImpersonate(userId: number) {
    if (localStg.get('impersonateOrigin')) return;
    const { data, error } = await fetchImpersonate(userId);
    if (error || !data) return;
    localStg.set('impersonateOrigin', {
      token: localStg.get('token') ?? '',
      refreshToken: localStg.get('refreshToken') ?? ''
    });
    localStg.set('token', data.token);
    localStg.set('refreshToken', '');
    localStg.remove('globalTabs');
    reloadTo('/home');
  }

  /**
   * 退出模拟：作废模拟令牌，恢复自己的令牌
   *
   * @param callBackend 模拟令牌已经失效时不用再通知后端
   * @param expired 是到期失效（补记日志）；被强制下线时后端已经记过，不用补
   */
  async function exitImpersonate(callBackend = true, expired = false) {
    const origin = localStg.get('impersonateOrigin');
    if (!origin) return;
    const target = userInfo.userName;
    if (callBackend) await fetchExitImpersonate();
    localStg.remove('impersonateOrigin');
    localStg.set('token', origin.token);
    localStg.set('refreshToken', origin.refreshToken);
    // 模拟令牌已失效（到期）：用自己的令牌补记一条退出模拟，失败不影响回到自己的身份
    if (!callBackend && expired && target) await fetchImpersonateEnded(target).catch(() => null);
    localStg.remove('globalTabs');
    reloadTo('/manage/user');
  }

  /** 个人资料修改后刷新顶栏显示 */
  async function reloadUserInfo() {
    await getUserInfo();
  }

  return {
    token,
    userInfo,
    updateToken,
    reloadUserInfo,
    startImpersonate,
    exitImpersonate,
    isStaticSuper,
    isLogin,
    loginLoading,
    resetStore,
    logout,
    login,
    initUserInfo
  };
});
