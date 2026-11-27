/**
 * Minimal fetch mock for RTK Query's fetchBaseQuery. Each route handler receives the Request and
 * returns { status, body?, headers? }. Every call is recorded for assertions.
 */
export interface MockResponse {
  status: number;
  body?: unknown;
  headers?: Record<string, string>;
}

type Handler = (req: Request) => MockResponse | Promise<MockResponse>;

export interface RecordedCall {
  method: string;
  path: string;
  headers: Headers;
}

export function installFetchMock(routes: Record<string, Handler>) {
  const calls: RecordedCall[] = [];
  const fetchMock = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const req = input instanceof Request ? input : new Request(String(input), init);
    const url = new URL(req.url);
    const path = url.pathname.replace(/^\/api/, '');
    calls.push({ method: req.method, path, headers: req.headers });

    const handler = routes[`${req.method} ${path}`];
    if (!handler) throw new TypeError(`Network request failed (no mock for ${req.method} ${path})`);
    const res = await handler(req);
    const headers = new Headers({ 'content-type': 'application/json', ...(res.headers ?? {}) });
    return new Response(res.body === undefined ? null : JSON.stringify(res.body), { status: res.status, headers });
  });
  global.fetch = fetchMock as unknown as typeof fetch;
  return { calls, fetchMock };
}

export const ME = {
  id: '64b000000000000000000001',
  username: 'kyle',
  displayName: 'Kyle',
  avatarUrl: '',
  bio: '',
  email: 'kyle@example.com',
  settings: { discoverable: true, dmPolicy: 'everyone' as const },
  createdAt: '2026-01-01T00:00:00.000Z',
};

export const session = (accessToken: string) => ({ data: { user: ME, accessToken } });

export const setCookie = (token: string) => ({
  'set-cookie': `sb_rt=${token}; Path=/api/auth; Expires=Wed, 25 Dec 2026 10:00:00 GMT; HttpOnly; SameSite=Lax`,
});

export const clearCookie = { 'set-cookie': 'sb_rt=; Path=/api/auth; Expires=Thu, 01 Jan 1970 00:00:00 GMT' };

export const unauthorized = (message = 'Your session has expired. Please log in again.') => ({
  status: 401,
  body: { error: { code: 401, message } },
});

// Base64url refresh tokens like the backend issues (48 random bytes).
export const RT1 = 'rt1_AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
export const RT2 = 'rt2_BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB';
export const RT3 = 'rt3_CCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC';
