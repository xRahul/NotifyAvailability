declare const __dirname: string;
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const gradle = fs.readFileSync(path.join(root, 'android/app/build.gradle'), 'utf8');
const props = fs.readFileSync(path.join(root, 'android/version.properties'), 'utf8');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

test('version comes from android/version.properties', () => {
  expect(props).toContain('versionCode=20');
  expect(props).toContain('versionName=2.0.0');
  expect(gradle).not.toContain('versionName "1.0.0"');
  expect(gradle).toContain('version.properties');
  expect(pkg.version).toBe('2.0.0');
});
export {};
