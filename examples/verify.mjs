import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createDiagramAgent } from '@e-fl/bysection/agent';
import { parseStudioGraph } from '@e-fl/bysection/core';
import { draft, change, withConnectors } from './spec.mjs';

const diagram = createDiagramAgent();
const preview = diagram.edit({ ...draft, expectedRevision: 0, preview: true });
assert.equal(diagram.read().document.nodes.length, 0);
const created = diagram.edit({ ...draft, expectedRevision: 0 });
assert.deepEqual(created.document, preview.document);
const edited = diagram.edit(change);
assert.equal(edited.revision, 2);
assert.throws(() => diagram.edit(change), /revision/);
const json = diagram.exportJSON();
const copy = createDiagramAgent(parseStudioGraph(json));
assert.deepEqual(copy.read().document, edited.document);
assert.equal(copy.read().document.nodes.length, 5);
assert.equal(copy.read().document.edges.length, 5);
if (process.argv.includes('--generate')) {
  writeFileSync('support.bysection.json', JSON.stringify(JSON.parse(json), null, 2) + '\n');
}
assert.deepEqual(parseStudioGraph(readFileSync('support.bysection.json', 'utf8')), edited.document);
console.log('PASS. Preview, create, edit, stale revision rejection and JSON round trip match the saved graph.');

const styled = createDiagramAgent();
styled.edit({ ...withConnectors(draft), expectedRevision: 0 });
styled.edit(withConnectors(change));
const ready = JSON.parse(styled.exportJSON());
if (process.argv.includes('--generate')) {
  writeFileSync('styled.bysection.json', JSON.stringify(ready, null, 2) + '\n');
}
assert.deepEqual(parseStudioGraph(readFileSync('styled.bysection.json', 'utf8')), ready);
assert.deepEqual(ready.nodes, edited.document.nodes);
assert.deepEqual(ready.edges.map(({data, ...edge}) => edge), edited.document.edges);
console.log('PASS. The second example changes only connector metadata.');
