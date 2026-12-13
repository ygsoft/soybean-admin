import { request } from '../request';

const PREFIX = '/systemManage/logs';

export function fetchGetOperLogPage(params: Api.Log.OperLogSearchParams) {
  return request<Api.Log.OperLogList>({ url: `${PREFIX}/oper`, params });
}

export function fetchGetLoginLogPage(params: Api.Log.LoginLogSearchParams) {
  return request<Api.Log.LoginLogList>({ url: `${PREFIX}/login`, params });
}
