import { request } from '../request';

const PREFIX = '/systemManage/cache';

export function fetchCacheList() {
  return request<Api.Cache.Info[]>({ url: PREFIX });
}

export function fetchCacheEntries(name: string, params: Api.Cache.EntrySearchParams) {
  return request<Api.Cache.EntryList>({ url: `${PREFIX}/${name}/entries`, params });
}

export function fetchCacheEntryDelete(name: string, key: string) {
  return request({ url: `${PREFIX}/${name}/entries`, method: 'delete', params: { key } });
}

export function fetchCacheClear(name: string) {
  return request({ url: `${PREFIX}/${name}`, method: 'delete' });
}

/** clear all business caches, returns how many kinds were cleared */
export function fetchCacheClearAll() {
  return request<number>({ url: PREFIX, method: 'delete' });
}

export function fetchCacheRedis() {
  return request<Api.Monitor.Redis>({ url: `${PREFIX}/redis` });
}

export function fetchRedisKeys(params: { keyword?: string; limit?: number }) {
  return request<Api.Cache.RedisKey[]>({ url: `${PREFIX}/redis/keys`, params });
}

export function fetchRedisKeyGet(key: string) {
  return request<Api.Cache.RedisValue>({ url: `${PREFIX}/redis/key`, params: { key } });
}

export function fetchRedisKeyDelete(key: string) {
  return request({ url: `${PREFIX}/redis/key`, method: 'delete', params: { key } });
}
