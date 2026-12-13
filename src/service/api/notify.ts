import { request } from '../request';

const MANAGE = '/systemManage/notices';

// ---------------- mine ----------------

export function fetchGetUnread() {
  return request<Api.Notify.Unread>({ url: '/notify/unread' });
}

export function fetchGetMyNotices(params: Api.Notify.MyNoticeSearchParams) {
  return request<Api.Notify.MyNoticeList>({ url: '/notify/notices', params });
}

/** notice detail, also marks it as read */
export function fetchGetMyNotice(id: number) {
  return request<Api.Notify.MyNotice>({ url: `/notify/notices/${id}` });
}

/** login popup items */
export function fetchGetPopup() {
  return request<Api.Notify.Popup>({ url: '/notify/popup' });
}

/** mark a notice as read without loading its content */
export function fetchReadNotice(id: number) {
  return request({ url: `/notify/notices/${id}/read`, method: 'put' });
}

export function fetchReadAllNotices() {
  return request({ url: '/notify/notices/read-all', method: 'put' });
}

export function fetchGetMyMessages(params: Api.Notify.MyMessageSearchParams) {
  return request<Api.Notify.MyMessageList>({ url: '/notify/messages', params });
}

export function fetchReadMessage(id: number) {
  return request({ url: `/notify/messages/${id}/read`, method: 'put' });
}

export function fetchReadAllMessages() {
  return request({ url: '/notify/messages/read-all', method: 'put' });
}

export function fetchDeleteMyMessages(ids: number[]) {
  return request<number>({ url: '/notify/messages', method: 'delete', params: { ids: ids.join(',') } });
}

// ---------------- manage ----------------

export function fetchGetNoticePage(params: Api.Notify.NoticeSearchParams) {
  return request<Api.Notify.NoticeList>({ url: MANAGE, params });
}

export function fetchGetNotice(id: number) {
  return request<Api.Notify.Notice>({ url: `${MANAGE}/${id}` });
}

export function fetchCreateNotice(data: Api.Notify.NoticeEdit) {
  return request<number>({ url: MANAGE, method: 'post', data });
}

export function fetchUpdateNotice(id: number, data: Api.Notify.NoticeEdit) {
  return request({ url: `${MANAGE}/${id}`, method: 'put', data });
}

export function fetchDeleteNotices(ids: number[]) {
  return request({ url: MANAGE, method: 'delete', params: { ids: ids.join(',') } });
}

export function fetchPublishNotice(id: number) {
  return request({ url: `${MANAGE}/${id}/publish`, method: 'put' });
}

export function fetchRevokeNotice(id: number) {
  return request({ url: `${MANAGE}/${id}/revoke`, method: 'put' });
}

export function fetchGetNoticeReaders(id: number, params: Api.Common.CommonSearchParams) {
  return request<Api.Notify.ReaderList>({ url: `${MANAGE}/${id}/readers`, params });
}
