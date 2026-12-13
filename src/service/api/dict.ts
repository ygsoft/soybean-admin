import { request } from '../request';

const MANAGE = '/systemManage/dicts';

/** get dict items by codes (only enabled items), for select / tag */
export function fetchGetDicts(codes: string[]) {
  return request<Record<string, Api.Dict.DictItem[]>>({ url: '/dict/data', params: { codes: codes.join(',') } });
}

// ---------------- dict type ----------------

export function fetchGetDictTypePage(params: Api.Dict.DictTypeSearchParams) {
  return request<Api.Dict.DictTypeList>({ url: `${MANAGE}/types`, params });
}

export function fetchCreateDictType(data: Api.Dict.DictTypeEdit) {
  return request<number>({ url: `${MANAGE}/types`, method: 'post', data });
}

export function fetchUpdateDictType(id: number, data: Api.Dict.DictTypeEdit) {
  return request({ url: `${MANAGE}/types/${id}`, method: 'put', data });
}

export function fetchDeleteDictTypes(ids: number[]) {
  return request({ url: `${MANAGE}/types`, method: 'delete', params: { ids: ids.join(',') } });
}

// ---------------- dict data ----------------

export function fetchGetDictDataPage(params: Api.Dict.DictDataSearchParams) {
  return request<Api.Dict.DictDataList>({ url: `${MANAGE}/data`, params });
}

export function fetchCreateDictData(data: Api.Dict.DictDataEdit) {
  return request<number>({ url: `${MANAGE}/data`, method: 'post', data });
}

export function fetchUpdateDictData(id: number, data: Api.Dict.DictDataEdit) {
  return request({ url: `${MANAGE}/data/${id}`, method: 'put', data });
}

export function fetchDeleteDictData(ids: number[]) {
  return request({ url: `${MANAGE}/data`, method: 'delete', params: { ids: ids.join(',') } });
}

/** refresh dict cache of all servers */
export function fetchRefreshDictCache() {
  return request({ url: `${MANAGE}/cache/refresh`, method: 'post' });
}
