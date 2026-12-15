# BySection development and release cycle

Work on **development**. Each push that adds or changes code, docs, tests or configuration gets a higher version and a GitHub ticket that explains the change. Keep working on development after each cut. The historical main branch stays available for old links.

| Ref | Role |
| --- | --- |
| `development` | Active work and automatic testing. Successful pushes deliver a versioned build artifact in GitHub Actions. |
| `0.9.0-rc.10` | Snapshot of the RC.10 release. Every release gets its own branch named exactly after the version. |
| `v0.9.0-rc.10` | Version tag. The leading v distinguishes it from the branch. |

## Set up a checkout

Use Node.js 24, Git and the GitHub CLI signed into an account with repository access. Run these commands in each new checkout. Check for an existing hook manager before setting a repository-local hook path.

```sh
git switch development
git pull --ff-only
npm ci
npm run hooks:enable
```

The local hook rejects changes to an existing release branch or tag, including deletions. It also checks that a new release branch and its tag point to the same development commit. GitHub Actions runs the release policy tests and checks versions and tickets on development pushes. Enable the hook on each machine for checks before a push leaves that checkout.

## Prepare each push

1. Open a ticket in this repository. Describe what is changing, why, and how to verify it. Include no credentials or customer data.
2. Run `npm run version:push -- 42` with the actual ticket number. It advances the development version, updates both manifests and creates a record in `releases/`. Review that record and the diff.
3. Test and commit the intended files, including both manifests and the new record. Run `git push origin development`. One push may contain multiple commits. The checked version is the version at the tip.
4. Check GitHub Actions. The local hook checks the outgoing commit against the remote commit and verifies the ticket. CI independently checks development pushes. Fixes after a failed push that reached GitHub need a new version.

After RC.10, the first two builds are `0.9.0-rc.10.dev.1` and `0.9.0-rc.10.dev.2`. After a stable version like 1.0.0, work starts at `1.0.1-dev.1`. Development artifacts stay separate from publicly released packages. The public example project uses the most recently published SDK until its dependency is deliberately updated.

## Cut a release

1. Choose the release number when the work is ready. Prepare the final development push with an explicit version, for example `npm run version:push -- 43 0.9.0-rc.11`. Update release notes, compatibility information and download URLs together. The product's release directory should describe only actual releases.
2. Push to development. Wait for the exact commit to pass CI. Test the versioned release artifacts. Coordinate the implementation and example repositories so the public examples install a real released archive.
3. Run `npm run release:cut` from the clean development checkout for the release. It checks the remote commit and CI, creates the version branch and v-prefixed tag atomically and prepares a GitHub release draft from the ticket record. If drafting fails after the refs exist, finish the draft at that tag. Never recreate or move the refs.
4. Review the notes, license, version and checksums. Attach only the intended public SDK, MCP and checksum files to the public release. Publish after verification. Publishing to npm and deploying the website are separate actions.
5. Continue on development. For a correction, issue a new version with a new release snapshot. Leave earlier cuts fixed.

Creating a release branch or tag only names a tested commit. It does not require a second bump. An ordinary development push never changes production or creates a stable release.
