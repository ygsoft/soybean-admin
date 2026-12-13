import { request } from '../request';

const PREFIX = '/systemManage/configs';

export function fetchGetConfigPage(params: Api.Config.ConfigSearchParams) {
  return request<Api.Config.ConfigList>({ url: PREFIX, params });
}

export function fetchCreateConfig(data: Api.Config.ConfigEdit) {
  return request<number>({ url: PREFIX, method: 'post', data });
}

export function fetchUpdateConfig(id: number, data: Api.Config.ConfigEdit) {
  return request({ url: `${PREFIX}/${id}`, method: 'put', data });
}

export function fetchDeleteConfigs(ids: number[]) {
  return request({ url: PREFIX, method: 'delete', params: { ids: ids.join(',') } });
}

/** refresh config cache of all servers */
export function fetchRefreshConfigCache() {
  return request({ url: `${PREFIX}/cache/refresh`, method: 'post' });
}

/**
 * public configs (no login required): key -> value
 *
 * only configs marked as public and not sensitive are returned
 */
export function fetchGetPublicConfigs() {
  return request<Record<string, string>>({ url: '/config/public' });
}
