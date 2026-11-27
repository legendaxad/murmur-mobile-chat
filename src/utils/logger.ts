/**
 * Development-only structured logging. Production builds log nothing.
 *
 * Never pass credentials to the logger. As a second line of defence, any context key that looks
 * like a credential is redacted, and token-shaped strings are masked.
 */

type Level = 'debug' | 'info' | 'warn' | 'error';
type Context = Record<string, unknown>;

const SENSITIVE_KEY = /pass(word)?|token|secret|authorization|cookie|session|credential|refresh/i;
const JWT_LIKE = /\beyJ[\w-]+\.[\w-]+\.[\w-]+\b/g;

export function redact(value: unknown, depth = 0): unknown {
  if (depth > 4) return '[…]';
  if (typeof value === 'string') return value.replace(JWT_LIKE, '[jwt]');
  if (Array.isArray(value)) return value.map((v) => redact(v, depth + 1));
  if (value instanceof Error) return { name: value.name, message: redact(value.message, depth + 1) };
  if (value && typeof value === 'object') {
    const out: Context = {};
    for (const [k, v] of Object.entries(value)) out[k] = SENSITIVE_KEY.test(k) ? '[redacted]' : redact(v, depth + 1);
    return out;
  }
  return value;
}

function write(level: Level, scope: string, message: string, context?: Context) {
  if (!__DEV__) return;
  const line = `[${scope}] ${message}`;
  const args = context ? [line, redact(context)] : [line];
  // eslint-disable-next-line no-console
  console[level](...args);
}

export const createLogger = (scope: string) => ({
  debug: (message: string, context?: Context) => write('debug', scope, message, context),
  info: (message: string, context?: Context) => write('info', scope, message, context),
  warn: (message: string, context?: Context) => write('warn', scope, message, context),
  error: (message: string, context?: Context) => write('error', scope, message, context),
});
