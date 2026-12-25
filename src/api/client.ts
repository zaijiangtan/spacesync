import { ApiError } from '@/api/mockServer';

export interface RequestOptions {
  /** 模拟网络延迟（毫秒） */
  delayMs?: number;
  /** 超时时间（毫秒） */
  timeoutMs?: number;
  /** 可选取消信号 */
  signal?: AbortSignal;
}

const DEFAULT_DELAY_MS = 180;
const DEFAULT_TIMEOUT_MS = 5000;

let faultInjectionEnabled = false;

export function setFaultInjection(enabled: boolean): void {
  faultInjectionEnabled = enabled;
}

export function isFaultInjectionEnabled(): boolean {
  return faultInjectionEnabled;
}

function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new ApiError({ code: 'REQUEST_ABORTED', status: 0, message: '请求已取消' }));
      return;
    }
    const timer = setTimeout(() => {
      resolve();
    }, ms);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(new ApiError({ code: 'REQUEST_ABORTED', status: 0, message: '请求已取消' }));
      },
      { once: true },
    );
  });
}

/**
 * 统一请求层：集中处理网络延迟模拟、故障注入、超时与错误标准化。
 * 未来切换真实后端时，仅需替换 services.ts 中的处理器为 fetch 调用。
 */
export async function executeRequest<T>(
  operation: () => T,
  options: RequestOptions = {},
): Promise<T> {
  const delayMs = options.delayMs ?? DEFAULT_DELAY_MS;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  const task = async () => {
    if (delayMs > 0) {
      await wait(delayMs, options.signal);
    }
    if (faultInjectionEnabled) {
      throw new ApiError({
        code: 'SIMULATED_SERVER_ERROR',
        status: 500,
        message: '服务暂时不可用（演示故障注入 500），请稍后重试或在演示工具中关闭故障开关',
      });
    }
    return operation();
  };

  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(
        new ApiError({
          code: 'REQUEST_TIMEOUT',
          status: 408,
          message: '请求超时，请检查网络后重试',
        }),
      );
    }, timeoutMs);
  });

  try {
    return await Promise.race([task(), timeoutPromise]);
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError({
      code: 'UNKNOWN_ERROR',
      status: 500,
      message: err instanceof Error ? err.message : '发生未知错误，请重试',
    });
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

export function normalizeErrorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return '操作失败，请稍后重试';
}
