import { EngineError, type ErrorCode } from '@secret-hitler/core';

export class ServiceError extends Error {
  readonly code: ErrorCode;

  constructor(code: ErrorCode) {
    super(code);
    this.name = 'ServiceError';
    this.code = code;
  }
}

/** Known errors map to their code; anything else is a bug and becomes `internal`. */
export function errorCode(error: unknown): ErrorCode | null {
  if (error instanceof ServiceError || error instanceof EngineError) return error.code;
  return null;
}
