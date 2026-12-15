import test from 'node:test';
import assert from 'node:assert/strict';
import semver from 'semver';
import { branchUpdates, nextDevelopmentVersion } from './release-policy.mjs';

for (const [start, first, second] of [
  ['0.9.0-rc.10', '0.9.0-rc.10.dev.1', '0.9.0-rc.10.dev.2'],
  ['1.0.0', '1.0.1-dev.1', '1.0.1-dev.2'],
  ['1.0.1-dev.9', '1.0.1-dev.10', '1.0.1-dev.11'],
]) {
  test('development pushes after ' + start, () => {
    assert.equal(nextDevelopmentVersion(start), first);
    assert.equal(nextDevelopmentVersion(first), second);
    assert.ok(semver.lt(start, first) && semver.lt(first, second));
  });
}

const zero = '0'.repeat(40), sha = 'a'.repeat(40), other = 'b'.repeat(40);
const branch = 'refs/heads/1.0.0', tag = 'refs/tags/v1.0.0';
const row = (ref, head = sha, old = zero) => [head === zero ? '(delete)' : head, head, ref, old].join(' ') + '\n';

test('a release requires a new matching pair at one commit', () => {
  assert.deepEqual(branchUpdates(row(tag) + row(branch)), [{ ref: branch, head: sha, old: zero }]);
  assert.throws(() => branchUpdates(row(branch)), /together/);
  assert.throws(() => branchUpdates(row(tag) + row(branch, other)), /together/);
  assert.throws(() => branchUpdates(row(tag + '-dev.1') + row(branch + '-dev.1')), /numbered/);
});

test('release refs stay fixed and development advances independently', () => {
  for (const ref of [branch, tag]) {
    assert.throws(() => branchUpdates(row(ref, sha, other)), /move or delete/);
    assert.throws(() => branchUpdates(row(ref, zero, sha)), /move or delete/);
  }
  const ref = 'refs/heads/development';
  assert.throws(() => branchUpdates(row(ref, zero, sha)), /Keep/);
  assert.throws(() => branchUpdates(row('refs/heads/main', sha, other)), /development/);
  assert.deepEqual(branchUpdates(row(ref, sha, other)), [{ ref, head: sha, old: other }]);
  assert.deepEqual(branchUpdates(row('refs/heads/topic', zero, other)), []);
});
