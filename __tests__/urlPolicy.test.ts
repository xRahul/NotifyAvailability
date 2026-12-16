import { isSameOriginTarget } from '../src/domain/urlPolicy';

describe('isSameOriginTarget', () => {
  it.each([
    ['same host', 'https://shop.example.com/a', 'https://shop.example.com/p', true],
    ['other host', 'https://evil.example.net/a', 'https://shop.example.com/p', false],
    ['different port', 'https://shop.example.com:8443/a', 'https://shop.example.com/p', false],
    ['javascript scheme', 'javascript:alert(1)', 'https://shop.example.com/p', false],
    ['about:blank', 'about:blank', 'https://shop.example.com/p', true],
    ['malformed', 'not a url', 'https://shop.example.com/p', false],
  ])('%s', (_name, requestUrl, watchUrl, expected) => {
    expect(isSameOriginTarget(String(requestUrl), String(watchUrl))).toBe(expected);
  });
});
