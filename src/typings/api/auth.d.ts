declare namespace Api {
  /**
   * namespace Auth
   *
   * backend api module: "auth"
   */
  namespace Auth {
    interface LoginToken {
      token: string;
      refreshToken: string;
    }

    interface UserInfo {
      userId: string;
      userName: string;
      nickName: string | null;
      /** base64 data URL */
      avatar: string | null;
      roles: string[];
      buttons: string[];
      /** must change password before using other pages */
      pwdReset: boolean;
      /** impersonating: the impersonator's user name */
      impersonatorName: string | null;
      /** impersonating: token expire time (ms) */
      impersonateExpireAt: number | null;
    }

    interface Captcha {
      /** false: captcha is disabled, do not show it */
      enabled: boolean;
      captchaId: string | null;
      /** base64 data URL */
      image: string | null;
    }

    interface CaptchaInput {
      captchaId: string | null;
      captchaCode: string;
    }
  }
}
