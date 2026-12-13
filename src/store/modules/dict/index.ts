import { reactive } from 'vue';
import { defineStore } from 'pinia';
import { fetchGetDicts } from '@/service/api';
import { SetupStoreId } from '@/enum';
import { useAppStore } from '../app';

/**
 * 字典仓库：按编码缓存，同一个字典只请求一次；
 * 同一时刻多个组件请求的字典会合并成一次请求（例如一个页面里的多个 DictTag / DictSelect）。
 */
export const useDictStore = defineStore(SetupStoreId.Dict, () => {
  const appStore = useAppStore();

  /** 已加载的字典 */
  const dicts = reactive<Record<string, Api.Dict.DictItem[]>>({});

  /** 正在加载（含排队中）的字典 */
  const pending = new Map<string, Promise<void>>();

  /** 排队等待合并请求的编码 */
  let queue: string[] = [];
  let flushPromise: Promise<void> | null = null;

  function flush() {
    if (!flushPromise) {
      flushPromise = Promise.resolve().then(async () => {
        const codes = [...new Set(queue)];
        queue = [];
        flushPromise = null;
        if (!codes.length) return;
        const { data, error } = await fetchGetDicts(codes);
        codes.forEach(code => {
          dicts[code] = !error && data ? (data[code] ?? []) : [];
        });
      });
    }
    return flushPromise;
  }

  /** 确保这些字典已加载 */
  function load(codes: string | string[]) {
    const list = (Array.isArray(codes) ? codes : [codes]).filter(Boolean);
    const tasks = list.map(code => {
      if (dicts[code]) return Promise.resolve();
      let task = pending.get(code);
      if (!task) {
        queue.push(code);
        task = flush().finally(() => pending.delete(code));
        pending.set(code, task);
      }
      return task;
    });
    return Promise.all(tasks).then(() => undefined);
  }

  /** 取字典项（未加载时返回空数组，并触发加载；结果是响应式的） */
  function items(code: string) {
    if (!dicts[code]) load(code);
    return dicts[code] ?? [];
  }

  /** 按当前语言取文字 */
  function labelOf(item: Api.Dict.DictItem) {
    return appStore.locale === 'en-US' && item.labelEn ? item.labelEn : item.labelZh;
  }

  function find(code: string, value: string | null | undefined) {
    if (value === null || value === undefined) return undefined;
    return items(code).find(item => item.value === String(value));
  }

  /** 值 -> 文字；找不到时原样返回 */
  function label(code: string, value: string | null | undefined) {
    const item = find(code, value);
    return item ? labelOf(item) : (value ?? '');
  }

  /** 下拉框选项（文字随语言切换） */
  function options(code: string) {
    return items(code).map(item => ({ label: labelOf(item), value: item.value }));
  }

  /** 字典默认值 */
  function defaultValue(code: string) {
    return items(code).find(item => item.defaultFlag)?.value ?? null;
  }

  /** 清缓存（不传则全部清掉）；字典管理页修改后调用 */
  function invalidate(codes?: string | string[]) {
    const list = codes === undefined ? Object.keys(dicts) : Array.isArray(codes) ? codes : [codes];
    list.forEach(code => {
      delete dicts[code];
    });
  }

  return { dicts, load, items, find, label, options, defaultValue, invalidate };
});
