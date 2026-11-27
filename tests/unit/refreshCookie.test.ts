import { parseRefreshCookie, refreshCookieHeader } from '@/services/api/refreshCookie';

const TOKEN = 'Abc_def-123456789012345678901234567890';

describe('parseRefreshCookie', () => {
  it('reads the token from a single Set-Cookie header', () => {
    expect(parseRefreshCookie(`sb_rt=${TOKEN}; Path=/api/auth; HttpOnly; SameSite=Lax`)).toEqual({ kind: 'set', value: TOKEN });
  });

  it('reads the token when iOS joins several Set-Cookie headers and Expires contains commas', () => {
    const header = `other=1; Expires=Wed, 25 Dec 2026 10:00:00 GMT, sb_rt=${TOKEN}; Path=/api/auth; Expires=Thu, 24 Dec 2026 10:00:00 GMT`;
    expect(parseRefreshCookie(header)).toEqual({ kind: 'set', value: TOKEN });
  });

  it('does not match a cookie whose name merely ends with sb_rt', () => {
    expect(parseRefreshCookie(`xsb_rt=${TOKEN}; Path=/`)).toBeNull();
  });

  it('reports a cleared cookie (logout or failed refresh)', () => {
    expect(parseRefreshCookie('sb_rt=; Path=/api/auth; Expires=Thu, 01 Jan 1970 00:00:00 GMT')).toEqual({ kind: 'cleared' });
  });

  it('ignores missing headers and malformed values', () => {
    expect(parseRefreshCookie(null)).toBeNull();
    expect(parseRefreshCookie(undefined)).toBeNull();
    expect(parseRefreshCookie('')).toBeNull();
    expect(parseRefreshCookie('sb_rt=short; Path=/')).toBeNull();
    expect(parseRefreshCookie('sb_rt=%E0%A4%A; Path=/')).toBeNull();
  });

  it('builds the Cookie header', () => {
    expect(refreshCookieHeader(TOKEN)).toBe(`sb_rt=${TOKEN}`);
  });
});
