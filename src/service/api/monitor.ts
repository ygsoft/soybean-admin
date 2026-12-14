import { request } from '../request';

export function fetchGetMonitor() {
  return request<Api.Monitor.Info>({ url: '/systemManage/monitor' });
}
