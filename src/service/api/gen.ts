import { getServiceBaseURL } from '@/utils/service';
import { localStg } from '@/utils/storage';
import { $t } from '@/locales';
import { request } from '../request';

const PREFIX = '/tool/gen';

export function fetchGetGenPage(params: Api.Gen.SearchParams) {
  return request<Api.Gen.TableList>({ url: PREFIX, params });
}

/** tables in database that can be imported */
export function fetchGetGenDbTables(keyword?: string | null) {
  return request<Api.Gen.DbTable[]>({ url: `${PREFIX}/db-tables`, params: { keyword } });
}

export function fetchGetGenDicts() {
  return request<Api.Gen.DictOption[]>({ url: `${PREFIX}/dicts` });
}

export function fetchImportGenTables(tableNames: string[]) {
  return request<number>({ url: `${PREFIX}/import`, method: 'post', data: { tableNames } });
}

export function fetchGetGenDetail(id: number) {
  return request<Api.Gen.Detail>({ url: `${PREFIX}/${id}` });
}

export function fetchSaveGen(id: number, data: Pick<Api.Gen.Detail, 'table' | 'columns'>) {
  return request({ url: `${PREFIX}/${id}`, method: 'put', data });
}

export function fetchSyncGen(id: number) {
  return request({ url: `${PREFIX}/${id}/sync`, method: 'put' });
}

export function fetchDeleteGen(ids: number[]) {
  return request({ url: PREFIX, method: 'delete', params: { ids: ids.join(',') } });
}

export function fetchPreviewGen(id: number) {
  return request<Api.Gen.PreviewFile[]>({ url: `${PREFIX}/${id}/preview` });
}

/** download generated code as zip; the response is a file stream */
export async function downloadGenZip(ids: number[]) {
  const isHttpProxy = import.meta.env.DEV && import.meta.env.VITE_HTTP_PROXY === 'Y';
  const { baseURL } = getServiceBaseURL(import.meta.env, isHttpProxy);
  const token = localStg.get('token');
  const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
  try {
    const res = await fetch(`${baseURL}${PREFIX}/download?ids=${ids.join(',')}`, { headers });
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || contentType.includes('application/json')) {
      let message = $t('page.gen.downloadFailed');
      try {
        const body = (await res.json()) as App.Service.Response;
        message = body.message || message;
      } catch {
        // ignore
      }
      window.$message?.error(message);
      return false;
    }
    const blob = await res.blob();
    const match = /filename=([^;]+)/i.exec(res.headers.get('content-disposition') || '');
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = match?.[1] ?? 'rongsoft-gen.zip';
    link.click();
    URL.revokeObjectURL(url);
    return true;
  } catch {
    window.$message?.error($t('page.gen.downloadFailed'));
    return false;
  }
}
