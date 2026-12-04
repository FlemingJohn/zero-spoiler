export class ApiError extends Error {
  status: number;
  canRetry: boolean;
  retryAfterMilliseconds: number;

  constructor(message: string, status: number, canRetry: boolean, retryAfterMilliseconds = 0) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.canRetry = canRetry;
    this.retryAfterMilliseconds = retryAfterMilliseconds;
  }

  isKeyProblem(): boolean {
    return this.status === 400 || this.status === 401 || this.status === 403;
  }
}

export class MissingApiKeyError extends Error {
  constructor() {
    super('Add your Gemini key first.');
    this.name = 'MissingApiKeyError';
  }
}

export class IncompleteAiAnswerError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'IncompleteAiAnswerError';
  }
}

export class CancelledError extends Error {
  constructor() {
    super('Cancelled');
    this.name = 'CancelledError';
  }
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}
