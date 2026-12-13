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
    }
  }
}
