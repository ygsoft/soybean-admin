import { request } from '../request';

/**
 * Login
 *
 * @param userName User name
 * @param password Password
 */
export function fetchLogin(userName: string, password: string, captcha?: Api.Auth.CaptchaInput) {
  return request<Api.Auth.LoginToken>({
    url: '/auth/login',
    method: 'post',
    data: {
      userName,
      password,
      captchaId: captcha?.captchaId ?? null,
      captchaCode: captcha?.captchaCode ?? null
    }
  });
}

/** Get captcha; enabled=false when captcha is turned off */
export function fetchGetCaptcha() {
  return request<Api.Auth.Captcha>({ url: '/auth/captcha' });
}

/** Get user info */
export function fetchGetUserInfo() {
  return request<Api.Auth.UserInfo>({ url: '/auth/getUserInfo' });
}

/**
 * Refresh token
 *
 * @param refreshToken Refresh token
 */
export function fetchRefreshToken(refreshToken: string) {
  return request<Api.Auth.LoginToken>({
    url: '/auth/refreshToken',
    method: 'post',
    data: {
      refreshToken
    }
  });
}

/** start impersonating a user, returns a short-lived token (no refreshToken) */
export function fetchImpersonate(userId: number) {
  return request<Api.Auth.LoginToken>({ url: `/auth/impersonate/${userId}`, method: 'post' });
}

/** record that the impersonation token expired (called with the impersonator's own token) */
export function fetchImpersonateEnded(target: string) {
  return request({ url: '/auth/impersonate/ended', method: 'post', params: { target } });
}

/** exit impersonating */
export function fetchExitImpersonate() {
  return request({ url: '/auth/impersonate/exit', method: 'post' });
}

/** Logout */
export function fetchLogout() {
  return request({ url: '/auth/logout', method: 'post' });
}

/**
 * return custom backend error
 *
 * @param code error code
 * @param msg error message
 */
export function fetchCustomBackendError(code: string, msg: string) {
  return request({ url: '/auth/error', params: { code, msg } });
}
