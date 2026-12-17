# BySection

[Development and releases](CONTRIBUTING.md) · Work on `development` and keep a versioned change record for each push.

TypeScript and React tools for diagrams, workflows, schedules, maps, floor plans and spatial applications. Created and maintained by **Arik Aizikovich** at [E-FL](https://github.com/E-FL).

[Studio Free](https://bysection.studio/studio/index.html?example=automation) · [Documentation](https://bysection.studio/docs/start/) · [Release notes](https://bysection.studio/whats-new/) · [Report a bug](https://github.com/E-FL/BySection-SDK/issues)

## Install RC.12

This is a release candidate. Pin a version and test your app before upgrading. Download the [compiled packages and checksums](https://github.com/E-FL/BySection-SDK/releases/tag/v0.9.0-rc.12) or install directly.

```sh
npm install https://github.com/E-FL/BySection-SDK/releases/download/v0.9.0-rc.12/e-fl-bysection-0.9.0-rc.12.tgz
```

[Import by feature](https://bysection.studio/docs/imports/). Use modules independently to keep unnecessary renderers and views out of your application.

```js
import { fromMermaid, toProjectJSON, toSVG } from '@e-fl/bysection/documents'
const flow = fromMermaid('flowchart LR\nA[Request] --> B[Review]')
console.log(toProjectJSON(flow))
console.log(toSVG(flow))
```

## Build a real flow

![Triage branches with a shared resolution step](examples/styled.png)

Install Node.js 24 and run `npm ci` followed by `npm test` in this repository. The [example](examples/) previews a draft, creates a board, applies an edit, rejects a stale revision and restores the saved document. It writes seven outputs including Markdown, SVG, PDF and editable JSON into `examples/dist/`. The test also checks the archived benchmark calculations.

## Connect an agent

```sh
npm install -g https://github.com/E-FL/BySection-SDK/releases/download/v0.9.0-rc.12/e-fl-bysection-mcp-0.9.0-rc.12.tgz
```

```json
{"mcpServers":{"bysection":{"command":"bysection-mcp","args":[]}}}
```

The [standalone MCP server](https://bysection.studio/docs/mcp/) exposes 34 local tools via stdio. No model key or Studio login is required. Use a separate `BYSECTION_DB` path for each private workspace, or pass `--memory` to avoid persistent storage. The default database is `~/.bysection/diagrams.sqlite`. The hosted HTTP and MCP endpoints remain planned.

## Performance and support

[Run the benchmarks](benchmarks/) and inspect the archived trials. Results vary across workloads. Include the package version, OS, browser and a minimal example in an issue. Omit secrets and customer information. For private support contact [support@bysection.studio](mailto:support@bysection.studio).

## License

The [BySection Library Use License](LICENSE.md) permits free personal and commercial embedding. Keep existing notices. Redistribution of the library itself requires permission. You own your original templates, diagrams and assets. The implementation repository and Studio service are private. Support is best effort.
