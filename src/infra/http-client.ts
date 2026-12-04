import { REQUEST_TIMEOUT_MS } from '../shared/constants';
import { ApiError, CancelledError } from '../shared/errors';

export interface HttpRequestOptions {
  method?: 'GET' | 'POST';
  headers?: Record<string, string>;
  body?: unknown;
  extraAttempts?: number;
  cancelSignal?: AbortSignal;
}

export class HttpClient {
  async requestJson(url: string, options: HttpRequestOptions = {}): Promise<unknown> {
    const extraAttempts = options.extraAttempts ?? 2;
    let attempt = 0;
    while (true) {
      try {
        return await this.requestOnce(url, options);
      } catch (error) {
        if (options.cancelSignal?.aborted) {
          throw new CancelledError();
        }
        const canRetry = error instanceof ApiError && error.canRetry;
        if (!canRetry || attempt >= extraAttempts) {
          throw error;
        }
        await waitBeforeRetry(attempt, error.retryAfterMilliseconds);
        attempt = attempt + 1;
      }
    }
  }

  async requestOnce(url: string, options: HttpRequestOptions): Promise<unknown> {
    const timeoutSignal = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
    let signal = timeoutSignal;
    if (options.cancelSignal) {
      signal = AbortSignal.any([options.cancelSignal, timeoutSignal]);
    }

    const headers: Record<string, string> = { ...options.headers };
    let body: string | undefined;
    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(options.body);
    }

    let response: Response;
    try {
      response = await fetch(url, {
        method: options.method ?? (body ? 'POST' : 'GET'),
        headers,
        body,
        signal,
      });
    } catch {
      if (options.cancelSignal?.aborted) {
        throw new CancelledError();
      }
      if (timeoutSignal.aborted) {
        throw new ApiError('The request timed out.', 0, true);
      }
      throw new ApiError('Network error.', 0, true);
    }

    const responseText = await response.text();
    const responseData = parseJsonSafely(responseText);
    if (response.ok) {
      if (responseData === null) {
        throw new ApiError('The server did not return valid JSON.', response.status, false);
      }
      return responseData;
    }

    const message = readErrorMessage(responseData) ?? 'HTTP ' + response.status;
    const canRetry = response.status === 429 || response.status === 503 || response.status === 529;
    const retryAfterSeconds = Number(response.headers.get('retry-after')) || 0;
    throw new ApiError(message, response.status, canRetry, retryAfterSeconds * 1000);
  }
}

function parseJsonSafely(text: string): unknown {
  if (!text) {
    return null;
  }
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function readErrorMessage(responseData: unknown): string | null {
  if (responseData && typeof responseData === 'object' && 'error' in responseData) {
    const errorPart = (responseData as { error?: { message?: string } }).error;
    if (errorPart && typeof errorPart.message === 'string') {
      return errorPart.message;
    }
  }
  return null;
}

function waitBeforeRetry(attempt: number, retryAfterMilliseconds: number): Promise<void> {
  let waitMilliseconds = 800 * Math.pow(2, attempt) + Math.random() * 300;
  if (retryAfterMilliseconds > 0) {
    waitMilliseconds = Math.min(retryAfterMilliseconds, 20000);
  }
  return new Promise((resolve) => setTimeout(resolve, waitMilliseconds));
}
