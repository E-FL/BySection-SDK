# Run the comparisons

From the repository root, use Node.js 24, Chrome and `npm ci`. Run one suite at a time on an idle machine. Keep the hardware, browser version, zoom, device scale, power mode and GPU settings with any numbers you publish.

| Command | What it does |
| --- | --- |
| `npm test` | Recompute medians and ranges for 39 rows from the archived CSV, then check all 18 elapsed times in graph-results.json. |
| `npm run bench:graphs` | Run a browser comparison with the installed SDK and save the 18 trials to benchmarks/dist/graphs.json. |
| `npm run bench:spatial` | Measure the 140 moving sprites and 2,400 projected points in benchmarks/dist/spatial-results.json. |

## Reproduce the RC.12 graph run

Install the versioned SDK after running npm ci. This leaves the example lockfile intact.

~~~sh
npm install --no-save --package-lock=false --ignore-scripts https://bysection.studio/downloads/e-fl-bysection-0.9.0-rc.12.tgz
npm run bench:graphs
~~~

The example lockfile uses a GitHub-hosted package for CI. The command above selects the SDK version used by the RC.12 measurements.

## Which results are comparable?

The site shows current [drag and camera results](https://bysection.studio/compare/drag/) and archived [RC.7 graph trials](https://bysection.studio/compare/) with React Flow 13.1.0. The CSV lets readers check the published arithmetic. Compare elapsed times within the same fixture. The current browser script and the archived RC.7 harness use different fixtures.

The new Chrome script creates the same 504 cards and 431 links for each renderer. It moves a connected card through 84 pointer positions, then pans and zooms across 48 animation frames. It verifies the final position and camera transform. There is one warm-up followed by six measured rounds with rotated order. Times include browser scheduling and automation overhead. The heap sample after garbage collection covers JavaScript allocations only. Review the DOM and WebGL renderers separately for visual fidelity.

Spatial trials share the same transforms and sprite source. Each adapter gets 18 warm-up frames and 90 measured steps. Compare drawing submissions on the same machine. GPU completion and interaction handling are outside the timer. The point test compares projection and depth sorting with a shared painter. It does not time a full 3D scene engine. Archived spatial-results.json describes the RC.9 measurements shown on the site.

## RC.12 results

The [raw six-run sample](rc12-sample.json) covers the same fixture and protocol as the RC.10 example below. These medians describe one Windows machine with Chrome 158.0.8127.109.

| Renderer | Drag (ms) | Pan and zoom (ms) | JS heap (MiB) |
| --- | ---: | ---: | ---: |
| React Flow 13.1.0 | 597.00 | 393.35 | 6.24 |
| BySection Standard | 631.95 | 455.85 | 4.22 |
| BySection WebGL | 611.05 | 387.65 | 3.28 |

## Example RC.10 results

[Raw six-run sample](rc10-sample.json) from a Windows machine using Chrome 158.0.8127.109. Values are medians from the fresh script. Milliseconds include browser scheduling. Memory is retained JavaScript heap after both actions.

| Renderer | Drag (ms) | Pan and zoom (ms) | JS heap (MiB) |
| --- | ---: | ---: | ---: |
| React Flow 13.1.0 | 600.60 | 368.95 | 6.24 |
| BySection Standard | 604.10 | 407.05 | 4.22 |
| BySection WebGL | 1201.25 | 422.25 | 3.23 |

React Flow led the combined camera test here. Standard finished the drag within 4 ms of React Flow. WebGL took about twice as long to drag and used the least JS heap. The heap measurement excludes graphics memory. These measurements are internal and require replication before drawing broad conclusions.
