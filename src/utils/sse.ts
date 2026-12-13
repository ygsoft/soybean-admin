/**
 * 基于 fetch 的 SSE 客户端。
 *
 * 浏览器自带的 EventSource 不能加 Authorization 请求头，把 token 放 URL 里又会被写进访问日志，
 * 所以用 fetch + 流式读取自己解析。断开后按 2s、4s、8s… 最多 60s 的间隔自动重连。
 */
export interface SseEvent {
  event: string;
  data: string;
}

export interface SseClientOptions {
  url: string;
  getHeaders: () => Record<string, string>;
  onEvent: (event: SseEvent) => void;
  onOpen?: () => void;
  onClose?: () => void;
  /**
   * 每次重连前调用（可在这里刷新 token）；返回 false 则不再重连（例如已退出登录）
   */
  beforeReconnect?: () => Promise<boolean>;
}

const MAX_DELAY = 60_000;

export function createSseClient(options: SseClientOptions) {
  let controller: AbortController | null = null;
  let stopped = true;
  let retry = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function dispatch(raw: string) {
    let event = 'message';
    const data: string[] = [];
    raw.split(/\r?\n/).forEach(line => {
      // 空行和 ":" 开头的注释（心跳）忽略
      if (!line || line.startsWith(':')) return;
      const idx = line.indexOf(':');
      const field = idx < 0 ? line : line.slice(0, idx);
      const value = idx < 0 ? '' : line.slice(idx + 1).replace(/^ /, '');
      if (field === 'event') event = value;
      else if (field === 'data') data.push(value);
    });
    if (data.length) options.onEvent({ event, data: data.join('\n') });
  }

  async function readStream(body: ReadableStream<Uint8Array>) {
    const reader = body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    for (;;) {
      // eslint-disable-next-line no-await-in-loop
      const { done, value } = await reader.read();
      if (done) return;
      buffer += decoder.decode(value, { stream: true });
      let match = /\r?\n\r?\n/.exec(buffer);
      while (match) {
        dispatch(buffer.slice(0, match.index));
        buffer = buffer.slice(match.index + match[0].length);
        match = /\r?\n\r?\n/.exec(buffer);
      }
    }
  }

  function scheduleReconnect() {
    const delay = Math.min(MAX_DELAY, 2000 * 2 ** retry);
    retry += 1;
    timer = setTimeout(async () => {
      if (stopped) return;
      const ok = options.beforeReconnect ? await options.beforeReconnect() : true;
      if (!ok) {
        stopped = true;
        return;
      }
      if (!stopped) run();
    }, delay);
  }

  async function run() {
    controller = new AbortController();
    let opened = false;
    try {
      const res = await fetch(options.url, {
        headers: { Accept: 'text/event-stream, application/json', ...options.getHeaders() },
        signal: controller.signal,
        cache: 'no-store'
      });
      const contentType = res.headers.get('content-type') || '';
      // 未登录 / token 过期时后端返回的是 JSON
      if (!res.ok || !contentType.includes('text/event-stream') || !res.body) {
        throw new Error(`sse rejected: ${res.status}`);
      }
      opened = true;
      retry = 0;
      options.onOpen?.();
      await readStream(res.body);
    } catch {
      // 主动断开、网络异常或被拒绝，统一走重连
    } finally {
      if (opened) options.onClose?.();
    }
    if (!stopped) scheduleReconnect();
  }

  function start() {
    if (!stopped) return;
    stopped = false;
    retry = 0;
    run();
  }

  function stop() {
    stopped = true;
    clearTimeout(timer);
    controller?.abort();
    controller = null;
  }

  return { start, stop };
}
