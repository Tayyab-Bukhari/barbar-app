export type AppErrorCode =
  'validation' | 'not-found' | 'conflict' | 'unauthorized' | 'network' | 'unknown';

export interface AppError {
  readonly code: AppErrorCode;
  /** For logs and developers. UI text comes from the i18n catalog, keyed by `code`. */
  readonly message: string;
  readonly cause?: unknown;
}

export const appError = (code: AppErrorCode, message: string, cause?: unknown): AppError => ({
  code,
  message,
  cause,
});
