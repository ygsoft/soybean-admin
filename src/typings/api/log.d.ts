declare namespace Api {
  /** backend api module: "systemManage/logs" (rongsoft) */
  namespace Log {
    /** "1" success, "2" failed */
    type LogStatus = '1' | '2';

    type OperLog = {
      id: number;
      userId: number | null;
      userName: string | null;
      /** impersonator when the operation was done while impersonating */
      impersonator: string | null;
      module: string;
      /** dict oper_type */
      operType: string;
      requestMethod: string;
      requestUrl: string;
      methodName: string;
      requestParams: string | null;
      status: LogStatus;
      resultCode: string | null;
      errorMsg: string | null;
      durationMs: number;
      ip: string | null;
      operTime: string;
    };

    type OperLogSearchParams = Common.CommonSearchParams & {
      userName: string | null;
      module: string | null;
      operType: string | null;
      status: string | null;
      startDate: string | null;
      endDate: string | null;
    };

    type OperLogList = Common.PaginatingQueryRecord<OperLog>;

    type LoginLog = {
      id: number;
      userName: string;
      /** dict login_type */
      logType: string;
      status: LogStatus;
      msg: string | null;
      ip: string | null;
      browser: string | null;
      os: string | null;
      loginTime: string;
    };

    type LoginLogSearchParams = Common.CommonSearchParams & {
      userName: string | null;
      ip: string | null;
      logType: string | null;
      status: string | null;
      startDate: string | null;
      endDate: string | null;
    };

    type LoginLogList = Common.PaginatingQueryRecord<LoginLog>;
  }
}
