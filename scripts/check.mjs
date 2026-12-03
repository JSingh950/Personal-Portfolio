import { readFileSync, existsSync, statSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(root, 'dist');
const html = readFileSync(resolve(dist, 'index.html'), 'utf8');
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
assert.equal(new Set(ids).size, ids.length, 'HTML IDs must be unique');
assert.equal((html.match(/<h1\b/g) || []).length, 1, 'Exactly one h1');
for (const [, target] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
  if (target.startsWith('#')) assert(ids.includes(target.slice(1)), `Missing anchor: ${target}`);
  else if (!/^(https?:|mailto:|data:)/.test(target)) {
    const path = resolve(dist, target.split(/[?#]/)[0]);
    assert(existsSync(path), `Missing asset: ${target}`);
    assert(statSync(path).size > 0, `Empty asset: ${target}`);
  }
}
const app = readFileSync(resolve(dist, 'app.js'), 'utf8');
const projectKeys = [...html.matchAll(/data-project="([^"]+)"/g)].map(m => m[1]);
assert.equal(new Set(projectKeys).size, 6);
for (const key of projectKeys) assert(app.includes(`${key}: {`), `Missing case study: ${key}`);
assert.equal(projectKeys.length, 6, 'Six case studies');
for (const id of ['about', 'work', 'experience', 'beyond', 'contact']) {
  assert(ids.includes(id), `Missing portfolio section: ${id}`);
}
assert(!/(?:src="laptop\.js|gsap|ScrollTrigger|progress-ruler)/.test(html), 'Portfolio must use native scrolling');
const css = readFileSync(resolve(dist, 'portfolio.css'), 'utf8');
assert.equal((css.match(/\{/g) || []).length, (css.match(/\}/g) || []).length, 'Balanced CSS blocks');
assert.equal(JSON.parse(readFileSync(resolve(root, '.openai/hosting.json'), 'utf8')).static.directory, 'dist');
console.log('PASS: unique IDs, one h1, all assets/anchors, six case studies, five linked sections, CSS blocks, hosting manifest.');
