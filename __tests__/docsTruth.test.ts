declare const __dirname: string;
const fs = require('fs');
const path = require('path');

const readme = fs.readFileSync(path.join(__dirname, '..', 'README.md'), 'utf8');

test('README excludes deleted paths and names the domain layer', () => {
  expect(readme).not.toContain('watchRepository');
  expect(readme).not.toContain('benchmark_moment');
  expect(readme).toContain('src/domain/');
});

export {};
