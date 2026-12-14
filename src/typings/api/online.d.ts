declare namespace Api {
  /** backend api module: "systemManage/online" (rongsoft) */
  namespace Online {
    type OnlineUser = {
      /** digest of the token, used to kick out one device */
      sessionId: string;
      userId: number;
      userName: string;
      nickName: string | null;
      ip: string | null;
      browser: string | null;
      os: string | null;
      loginTime: string | null;
      expireTime: string | null;
      /** is this the current device */
      current: boolean;
      /** impersonation token: the impersonator's user name */
      impersonator: string | null;
    };

    type OnlineSearchParams = Common.CommonSearchParams & {
      keyword: string | null;
    };

    type OnlineList = Common.PaginatingQueryRecord<OnlineUser>;
  }
}
