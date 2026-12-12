import { getServiceBaseURL } from '@/utils/service';
import { localStg } from '@/utils/storage';
import { $t } from '@/locales';
import { request } from '../request';

const PREFIX = '/demo/products';

/** get product page list */
export function fetchGetProductPage(params: Api.Demo.ProductSearchParams) {
  return request<Api.Demo.ProductList>({ url: PREFIX, params });
}

export function fetchGetProduct(id: number) {
  return request<Api.Demo.Product>({ url: `${PREFIX}/${id}` });
}

export function fetchCreateProduct(data: Api.Demo.ProductEdit) {
  return request<number>({ url: PREFIX, method: 'post', data });
}

export function fetchUpdateProduct(id: number, data: Api.Demo.ProductEdit) {
  return request({ url: `${PREFIX}/${id}`, method: 'put', data });
}

/** delete products (single or batch) */
export function fetchDeleteProducts(ids: number[]) {
  return request({ url: PREFIX, method: 'delete', params: { ids: ids.join(',') } });
}

/**
 * export products to excel by current search params (pagination ignored)
 *
 * the response is a file stream, so it does not go through the json request instance
 */
export async function exportProducts(params: Api.Demo.ProductSearchParams) {
  const isHttpProxy = import.meta.env.DEV && import.meta.env.VITE_HTTP_PROXY === 'Y';
  const { baseURL } = getServiceBaseURL(import.meta.env, isHttpProxy);

  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (key === 'current' || key === 'size') return;
    if (value !== null && value !== undefined && value !== '') query.append(key, String(value));
  });

  const token = localStg.get('token');
  const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};

  try {
    const res = await fetch(`${baseURL}${PREFIX}/export?${query.toString()}`, { headers });
    const contentType = res.headers.get('content-type') || '';

    // backend returns json when failed (no permission, not login, ...)
    if (!res.ok || contentType.includes('application/json')) {
      let message = $t('page.demo.product.exportFailed');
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
    const disposition = res.headers.get('content-disposition') || '';
    const match = /filename\*=utf-8''([^;]+)/i.exec(disposition);
    const fileName = match?.[1] ? decodeURIComponent(match[1]) : 'products.xlsx';

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
    return true;
  } catch {
    window.$message?.error($t('page.demo.product.exportFailed'));
    return false;
  }
}
