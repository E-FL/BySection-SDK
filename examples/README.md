# Support request routing

This diagram comes from [the editable BySection document](support.bysection.json). Triage sends urgent requests to the on-call team and all other requests to the support queue. Both paths lead to the same confirmation step.

```mermaid
flowchart LR
  intake["New request"]
  triage["Triage"]
  urgent["Page on-call"]
  queue["Support queue"]
  confirm["Confirm resolution"]
  intake --> triage
  triage -->|"Urgent"| urgent
  triage -->|"Routine"| queue
  urgent --> confirm
  queue --> confirm
```

## Reproduce it

Run `npm ci` and `npm test` in the repository root with Node.js 24. The flow starts with [a draft and an edit](spec.mjs). The [revision test](verify.mjs) compares the result to the checked-in JSON and tests a stale edit. The [renderer](render.mjs) reads the JSON and exports Mermaid, Markdown, native SVG, PNG, PDF and zoomable HTML along with the editable project file. Look for them in `examples/dist/`.

To try the visual editor, download [support.bysection.json](support.bysection.json) and [open Studio](https://bysection.studio/studio/index.html?example=blank). Choose **Export → Import JSON or Mermaid**. Import the JSON to keep the original positions, or load the generated `.mmd` file for a fresh layout.

[Supported Mermaid syntax and format limits](https://bysection.studio/docs/documents/)
