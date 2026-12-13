import { fetchGetPopup } from '@/service/api';

/** 本次会话里点了 × 关掉的弹窗（下次登录还会弹） */
const STORAGE_KEY = 'notify-popup-dismissed';

export function popupKey(kind: 'notice' | 'message', userId: string, id: number) {
  return `${kind === 'notice' ? 'n' : 'm'}:${userId}:${id}`;
}

export function getDismissedPopups(): string[] {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
}

export function addDismissedPopup(key: string) {
  const list = getDismissedPopups();
  if (!list.includes(key)) sessionStorage.setItem(STORAGE_KEY, JSON.stringify([...list, key]));
}

/** 取出要弹的内容（已去掉本次会话关掉的） */
export async function loadPendingPopups(userId: string) {
  const { data, error } = await fetchGetPopup();
  if (error || !data) return null;
  const dismissed = new Set(getDismissedPopups());
  return {
    notices: data.notices.filter(n => !dismissed.has(popupKey('notice', userId, n.id))),
    messages: data.messages.filter(m => !dismissed.has(popupKey('message', userId, m.id)))
  };
}
