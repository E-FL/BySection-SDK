import { readFileSync,writeFileSync,mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { parseStudioGraph } from '@e-fl/bysection/core';
import { fromMermaid,toMermaid,toSVG,toHTML,toProjectJSON } from '@e-fl/bysection/documents';
import { toPNG,toPDF } from '@e-fl/bysection/documents/node';
const source=parseStudioGraph(readFileSync('support.bysection.json','utf8'));
const text=toMermaid(source);
const imported=fromMermaid(text);
assert.deepEqual(imported.edges.map(e=>[e.source,e.target,e.label]),source.edges.map(e=>[e.source,e.target,e.label]));
mkdirSync('dist',{recursive:true});
for (const [ext,data] of Object.entries({mmd:text,html:toHTML(source),svg:toSVG(source),json:toProjectJSON(source),
  png:await toPNG(source),pdf:await toPDF(source),md:'\x60\x60\x60mermaid\n'+text+'\x60\x60\x60\n'})) {
  writeFileSync('dist/support.'+ext,data);
}
console.log('PASS. Mermaid link round trip and seven documentation outputs in examples/dist.');

