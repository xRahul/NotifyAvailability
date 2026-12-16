export const isSameOriginTarget = (
  requestUrl: string,
  watchUrl: string,
): boolean => {
  if (requestUrl === 'about:blank') {
    return true;
  }
  try {
    const req = new URL(requestUrl);
    const watch = new URL(watchUrl);
    return req.protocol === 'https:' && watch.protocol === 'https:' && req.origin === watch.origin;
  } catch {
    return false;
  }
};
