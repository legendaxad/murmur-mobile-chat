import { normalizeError } from '@/utils/apiError';

describe('normalizeError', () => {
  it('uses the backend error message and maps field details', () => {
    const err = {
      status: 400,
      data: {
        error: {
          code: 400,
          message: 'Validation failed',
          details: [
            { path: 'username', message: 'Username must be at least 3 characters' },
            { path: 'username', message: 'second message is ignored' },
            { path: 'password', message: 'Password must contain a number' },
          ],
        },
      },
    };
    expect(normalizeError(err)).toEqual({
      status: 400,
      message: 'Validation failed',
      fieldErrors: { username: 'Username must be at least 3 characters', password: 'Password must contain a number' },
    });
  });

  it('maps transport failures to friendly messages', () => {
    expect(normalizeError({ status: 'FETCH_ERROR', error: 'TypeError: Network request failed' })).toMatchObject({
      status: 'network',
      message: expect.stringMatching(/reach the server/),
    });
    expect(normalizeError({ status: 'TIMEOUT_ERROR', error: 'AbortError' }).status).toBe('timeout');
    expect(normalizeError({ status: 'PARSING_ERROR', originalStatus: 502, data: '<html>', error: 'x' }).status).toBe('parse');
  });

  it('never leaks non-API bodies and falls back to a generic message', () => {
    const n = normalizeError({ status: 500, data: { stack: 'Error at db.connect(mongodb+srv://secret)' } });
    expect(n.message).toBe('Something went wrong. Please try again.');
    expect(JSON.stringify(n)).not.toContain('mongodb');
  });

  it('handles rate limiting and plain errors', () => {
    expect(normalizeError({ status: 429, data: null }).message).toMatch(/Too many attempts/);
    expect(normalizeError(new Error('boom')).message).toBe('boom');
    expect(normalizeError(undefined).status).toBe('unknown');
  });
});
