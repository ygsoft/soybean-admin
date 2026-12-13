import { request } from '../request';

const PREFIX = '/systemManage/online';

export function fetchGetOnlinePage(params: Api.Online.OnlineSearchParams) {
  return request<Api.Online.OnlineList>({ url: PREFIX, params });
}

/** kick out one device */
export function fetchKickoutSession(sessionId: string) {
  return request({ url: `${PREFIX}/sessions/${sessionId}`, method: 'delete' });
}

/** kick out all devices of a user */
export function fetchKickoutUser(userId: number) {
  return request({ url: `${PREFIX}/users/${userId}`, method: 'delete' });
}
