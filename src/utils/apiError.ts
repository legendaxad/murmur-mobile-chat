import type { SerializedError } from '@reduxjs/toolkit';
import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';

import type { ApiErrorBody } from '@/types/api';

export interface NormalizedError {
  /** HTTP status, or a transport failure kind. */
  status: number | 'network' | 'timeout' | 'parse' | 'unknown';
  /** Safe to show to the user. */
  message: string;
  /** Validation errors by field path, from the backend's `details`. */
  fieldErrors: Record<string, string>;
}

const isApiErrorBody = (v: unknown): v is ApiErrorBody =>
  typeof v === 'object' &&
  v !== null &&
  'error' in v &&
  typeof (v as ApiErrorBody).error === 'object' &&
  typeof (v as ApiErrorBody).error?.message === 'string';

const isFetchError = (e: unknown): e is FetchBaseQueryError =>
  typeof e === 'object' && e !== null && 'status' in e;

const GENERIC = 'Something went wrong. Please try again.';

/** Turns any RTK Query / thrown error into one shape the UI can rely on. */
export function normalizeError(err: unknown, fallback = GENERIC): NormalizedError {
  if (isFetchError(err)) {
    if (err.status === 'FETCH_ERROR') {
      return { status: 'network', message: "Can't reach the server. Check your connection.", fieldErrors: {} };
    }
    if (err.status === 'TIMEOUT_ERROR') return { status: 'timeout', message: 'The request timed out.', fieldErrors: {} };
    if (err.status === 'PARSING_ERROR') return { status: 'parse', message: fallback, fieldErrors: {} };
    if (err.status === 'CUSTOM_ERROR') return { status: 'unknown', message: err.error || fallback, fieldErrors: {} };

    const fieldErrors: Record<string, string> = {};
    if (isApiErrorBody(err.data)) {
      for (const d of err.data.error.details ?? []) if (d.path && !fieldErrors[d.path]) fieldErrors[d.path] = d.message;
      return { status: err.status, message: err.data.error.message, fieldErrors };
    }
    if (err.status === 429) return { status: 429, message: 'Too many attempts. Please try again later.', fieldErrors };
    return { status: err.status, message: fallback, fieldErrors };
  }

  const se = err as SerializedError | Error | undefined;
  if (se && typeof se.message === 'string' && se.message) return { status: 'unknown', message: se.message, fieldErrors: {} };
  return { status: 'unknown', message: fallback, fieldErrors: {} };
}

export const errorMessage = (err: unknown, fallback?: string) => normalizeError(err, fallback).message;
