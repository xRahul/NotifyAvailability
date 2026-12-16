declare const __dirname: string;
const fs = require('fs');
const path = require('path');

const DOMAIN = path.join(__dirname, '..', 'src', 'domain');
const FORBIDDEN = [
  'react-native',
  '@react-native-async-storage/async-storage',
  'react-native-notify-kit',
  'react-native-background-fetch',
  'react-native-webview',
];

test('domain layer imports no native or IO modules', () => {
  const files = fs.readdirSync(DOMAIN).filter((f: string) => f.endsWith('.ts'));
  expect(files.length).toBeGreaterThan(0);
  for (const f of files) {
    const src = fs.readFileSync(path.join(DOMAIN, f), 'utf8');
    for (const mod of FORBIDDEN) {
      expect(src).not.toMatch(
        new RegExp(`from ['"]${mod.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`),
      );
    }
  }
});

export {};
