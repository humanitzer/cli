import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

const run = (args: string[], env: Record<string, string> = {}) =>
  spawnSync(process.execPath, ['--import', 'tsx', 'src/index.ts', ...args], {
    encoding: 'utf8',
    env: { ...process.env, HUMANITZER_API_KEY: '', HOME: '/nonexistent', ...env },
  });

test('--help prints usage', () => {
  const r = run(['--help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Usage: humanitzer <command>/);
});

test('missing key exits 1 with a hint', () => {
  const r = run(['whoami']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /No API key/);
});

test('unknown command exits 1', () => {
  const r = run(['nope'], { HUMANITZER_API_KEY: 'hz_live_x' });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /Unknown command "nope"/);
});
