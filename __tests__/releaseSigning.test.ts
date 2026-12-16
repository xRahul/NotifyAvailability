declare const __dirname: string;
const fs = require('fs');
const path = require('path');
const gradle = fs.readFileSync(path.join(__dirname, '..', 'android/app/build.gradle'), 'utf8');

test('release block never falls back to the debug keystore', () => {
  const buildTypes = gradle.slice(gradle.indexOf('buildTypes {'), gradle.indexOf('splits {'));
  const release = buildTypes.slice(buildTypes.indexOf('release {'));
  expect(release).not.toContain('signingConfig signingConfigs.debug');
});
test('release build shrinks resources', () => {
  expect(gradle).toContain('shrinkResources enableProguardInReleaseBuilds');
});
export {};
