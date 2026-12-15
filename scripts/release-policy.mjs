import semver from 'semver';

export const empty = sha => !sha || /^0+$/.test(sha);
export const isDevelopment = version => /(?:-|\.)dev(?:\.|$)/.test(version);

export function nextDevelopmentVersion(current) {
  if (/(?:-|\.)dev\.\d+$/.test(current)) return semver.inc(current, 'prerelease');
  if (semver.prerelease(current)) return current + '.dev.1';
  return semver.inc(current,'patch') + '-dev.1';
}

// Git supplies one line per ref, in no guaranteed order, including deletions.
export function branchUpdates(input) {
  const updates = input.trim().split(/\r?\n/).filter(Boolean).map(line => {
    const [, head, ref, old] = line.split(/\s+/);
    return { head, ref, old };
  });
  for (const { head, ref, old } of updates) {
    if (ref === 'refs/heads/main') throw Error('Work on development. main is retained for historical links.');
    if (ref === 'refs/heads/development' && empty(head)) throw Error('Keep the development branch.');
    const match = /^refs\/(?:heads\/|tags\/v)([^/]+)$/.exec(ref);
    const version = match && semver.valid(match[1]);
    if (!version) continue;
    if (!empty(old) || empty(head)) throw Error('Never move or delete a release branch or tag.');
    if (version !== match[1] || isDevelopment(version)) throw Error('Use a numbered release version.');
    const pair = ['refs/heads/' + version, 'refs/tags/v' + version];
    if (!pair.every(name => updates.some(update => update.ref === name && update.head === head)))
      throw Error('Create the version branch and matching tag together with npm run release:cut.');
  }
  return updates.filter(({ ref, head }) => ref.startsWith('refs/heads/') && !empty(head));
}
