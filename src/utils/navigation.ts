import { router, type Href } from 'expo-router';

/** Back if there is history (e.g. not opened from a deep link), otherwise go to a safe screen. */
export function goBackOr(fallback: Href = '/chats') {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}

export function openChannel(channelUrl: string, opts: { replace?: boolean } = {}) {
  const href = { pathname: '/channel/[channelUrl]', params: { channelUrl } } as const;
  if (opts.replace) router.replace(href);
  else router.push(href);
}
