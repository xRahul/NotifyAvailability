import { hostnameOf } from '../src/domain/hostname';

it('returns the hostname for valid URLs', () => {
  expect(hostnameOf('https://shop.example.com/a')).toBe('shop.example.com');
});

it('falls back to the raw string when unparsable', () => {
  expect(hostnameOf('not a url')).toBe('not a url');
});
