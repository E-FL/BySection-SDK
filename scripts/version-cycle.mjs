import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import semver from 'semver';

const run = (bin, ...args) => execFileSync(bin, args, { encoding: 'utf8', stdio: ['ignore','pipe','inherit'] }).trim();
const git = (...args) => run('git', ...args);
const gh = (...args) => run('gh', ...args);
const file = path => JSON.parse(readFileSync(path,'utf8'));
const manifest = file('package.json');
const sdk = manifest.name === 'bysection-sdk-examples';
const repo = 'E-FL/' + (sdk ? 'BySection-SDK' : 'BySection');
const workflow = sdk ? 'verify.yml' : 'bysection.yml';
const empty = sha => !sha || /^0+$/.test(sha);
const read = (sha, path) => git('show', sha + ':' + path);
const versionOf = pkg => pkg.version ?? pkg.dependencies?.['@e-fl/bysection']?.match(/\/download\/v([^/]+)\//)?.[1];
const note = version => 'releases/' + version + '.md';
const needed = (ok, message) => { if (!ok) throw Error(message); };

function next(current) {
  const match = /^(.*)\.dev\.(\d+)$/.exec(current);
  if (match) return match[1] + '.dev.' + (Number(match[2]) + 1);
  return semver.prerelease(current) ? current + '.dev.1' : semver.inc(current,'patch') + '-dev.1';
}
function issue(number) {
  needed(/^[1-9]\d*$/.test(number), 'Provide a GitHub issue number.');
  const item = JSON.parse(gh('api','repos/'+repo+'/issues/'+number));
  needed(!item.pull_request && item.body?.trim(), 'Use a ticket that describes the changes.');
  return item;
}
function prepare(number, exact) {
  needed(git('branch','--show-current') === 'development', 'Switch to development first.');
  const current = versionOf(manifest);
  const version = exact || next(current);
  needed(semver.valid(version) === version && semver.gt(version,current), 'Choose a higher semantic version.');
  needed(!existsSync(note(version)), 'This version already has a change record.');
  const ticket = issue(number);
  const lock = file('package-lock.json');
  manifest.version = lock.version = lock.packages[''].version = version;
  mkdirSync('releases',{recursive:true});
  const title = ticket.title.replace(/^([0-9]+\.)+\S*\s*[•·-]\s*/, '');
  writeFileSync(note(version), '# '+version+' · '+title+'\n\n'+ticket.body.trim()+'\n\nTicket '+ticket.html_url+'\n');
  for (const [name,pkg] of [['package.json',manifest],['package-lock.json',lock]])
    writeFileSync(name,JSON.stringify(pkg,null,2)+'\n');
  console.log('Prepared '+version+' for '+repo+'#'+number+'. Review '+note(version)+' before committing.');
}

function check(base, head) {
  if (empty(base)) base = git('rev-parse',head+'^');
  const previous = versionOf(JSON.parse(read(base,'package.json')));
  const version = JSON.parse(read(head,'package.json')).version;
  needed(semver.valid(version) && semver.gt(version,previous),
    'Each push must advance beyond '+previous+'. Use npm run version:push -- <issue-number>.');
  const lock = JSON.parse(read(head,'package-lock.json'));
  needed(lock.version === version && lock.packages[''].version === version, 'Lockfile version does not match.');
  needed(!git('ls-tree','--name-only',base,'--',note(version)), 'Use a fresh change record.');
  const record = read(head,note(version));
  const url = 'https://github.com/'+repo+'/issues/';
  const ticket = record.split('\n').find(line=>line.startsWith('Ticket '+url))?.slice(('Ticket '+url).length);
  needed(record.startsWith('# '+version+' · ') && record.split('\n').slice(1).some(s=>s.trim() && !s.startsWith('Ticket ')),
    'The version record must describe the changes.');
  needed(ticket && issue(ticket).html_url === url+ticket,'Link a real change ticket for this repository.');
  console.log('Verified '+repo+' '+previous+' -> '+version+' with ticket #'+ticket);
}
function prePush(remote) {
  for (const line of readFileSync(0,'utf8').trim().split(/\r?\n/).filter(Boolean)) {
    const [,head,ref,old] = line.split(' ');
    if (!ref.startsWith('refs/heads/') || empty(head)) continue;
    const branch = ref.slice(11);
    if (semver.valid(branch)) {
      needed(empty(old) && JSON.parse(read(head,'package.json')).version===branch &&
        git('ls-remote',remote,'refs/heads/development').split(/\s/)[0]===head,
        'A release branch must be a new snapshot of the matching development commit.');
      continue;
    }
    needed(branch!=='main','Work on development. main is retained for historical links.');
    const base = empty(old) ? git('merge-base',remote+'/'+(branch==='development'?'main':'development'),head) : old;
    check(base,head);
  }
}
function cut() {
  const version = manifest.version;
  needed(git('branch','--show-current')==='development' && !git('status','--porcelain'), 'Use a clean development checkout.');
  needed(semver.valid(version) && !/(?:-|\.)dev\./.test(version), 'Prepare a numbered release version first.');
  const sha = git('rev-parse','HEAD');
  needed(git('ls-remote','origin','refs/heads/development').split(/\s/)[0]===sha,'Push development first.');
  needed(gh('repo','view','--json','nameWithOwner','--jq','.nameWithOwner')===repo,'Check the repository owner.');
  const checks = JSON.parse(gh('run','list','--repo',repo,'--workflow',workflow,'--commit',sha,'--branch','development',
    '--event','push','--limit','1','--json','conclusion'));
  needed(checks[0]?.conclusion==='success','Wait for a successful development build on this commit.');
  const branch = 'refs/heads/'+version, tag = 'refs/tags/v'+version;
  const refs = git('ls-remote','origin',branch,tag);
  needed(!refs, 'The release already has a branch or tag. Never move released refs.');
  needed(existsSync(note(version)), 'Missing release record.');
  git('push','--atomic','origin',sha+':'+branch,sha+':'+tag);
  console.log(gh('release','create','v'+version,'--repo',repo,'--verify-tag','--draft','--title','BySection '+version,
    '--notes-file',note(version),...(semver.prerelease(version)?['--prerelease']:[])));
  console.log('Cut '+version+' at '+sha+'. Review the draft and assets. Continue on development.');
}
try {
  const [command,...args] = process.argv.slice(2);
  if (command==='prepare') prepare(...args);
  else if (command==='pre-push') prePush(args[0]);
  else if (command==='check') check(args[0],args[1] || 'HEAD');
  else if (command==='cut') cut();
  else throw Error('Use prepare, pre-push, check or cut.');
} catch (error) {
  console.error(error.message);
  process.exitCode=1;
}
