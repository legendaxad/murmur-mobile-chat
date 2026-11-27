/**
 * Client-side checks that mirror the backend's Zod schemas (backend/src/validators/index.ts), so users
 * get instant feedback. The backend remains the authority; its field errors are shown too.
 */

export type FieldErrors<K extends string> = Partial<Record<K, string>>;

export function validateLogin(v: { identifier: string; password: string }): FieldErrors<'identifier' | 'password'> {
  const e: FieldErrors<'identifier' | 'password'> = {};
  if (!v.identifier.trim()) e.identifier = 'Username or email is required';
  else if (v.identifier.trim().length > 254) e.identifier = 'Too long';
  if (!v.password) e.password = 'Password is required';
  else if (v.password.length > 128) e.password = 'Password is too long';
  return e;
}

type RegisterField = 'username' | 'email' | 'displayName' | 'password';

export function validateRegister(v: Record<RegisterField, string>): FieldErrors<RegisterField> {
  const e: FieldErrors<RegisterField> = {};
  const username = v.username.trim().toLowerCase();
  if (username.length < 3) e.username = 'Username must be at least 3 characters';
  else if (username.length > 30) e.username = 'Username must be at most 30 characters';
  else if (!/^[a-z0-9_.]+$/.test(username)) e.username = 'Use only letters, numbers, underscores and dots';

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) e.email = 'Invalid email';

  const name = v.displayName.trim();
  if (!name) e.displayName = 'Display name is required';
  else if (name.length > 50) e.displayName = 'Display name is too long';

  if (v.password.length < 8) e.password = 'Password must be at least 8 characters';
  else if (v.password.length > 128) e.password = 'Password is too long';
  else if (!/[A-Za-z]/.test(v.password)) e.password = 'Password must contain a letter';
  else if (!/[0-9]/.test(v.password)) e.password = 'Password must contain a number';
  return e;
}
