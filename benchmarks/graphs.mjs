// Fresh controlled browser comparison. The CSV contains historical runs with a different harness.
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const base=new URL('./dist/',import.meta.url);
mkdirSync(base,{recursive:true});
const browser=await chromium.launch({channel:'chrome'});
const engines=['React Flow','BySection Standard','BySection WebGL'];
const bundles=[];
const runs=[];
try{
 for(const name of engines){
  const rf=name===engines[0];
  const result=await build({
    stdin:{loader:'jsx',resolveDir:process.cwd(),contents:`
      import React from 'react';
      import {createRoot} from 'react-dom/client';
      import { ${rf?'ReactFlow':'BySection'} as Canvas, useNodesState,Handle,Position } from '${rf?'@xyflow/react':'@e-fl/bysection/react'}';
      import '${rf?'@xyflow/react/dist/style.css':'@e-fl/bysection/styles.css'}';
      ${rf?'':"import {defaultAppearance} from '@e-fl/bysection/appearance'"}
      const nodes=Array.from({length:504},(_,i)=>({id:String(i),type:'step',width:140,height:56,
        data:{label:'Step '+i},position:{x:40+(i%24)*182,y:40+Math.floor(i/24)*94}}));
      const edges=Array.from({length:431},(_,i)=>({id:'e'+i,source:String(i),target:String(i+1)}));
      function Card({data}){return <div className="box"><Handle type="target" position={Position.Left}/>{data.label}<Handle type="source" position={Position.Right}/></div>}
      const nodeTypes={step:Card};
      function App(){
        const [items,,change]=useNodesState(nodes);
        const config=${rf?'{}':name.endsWith('WebGL')?"{appearance:{...defaultAppearance, renderer:'webgl'}}":"{}"};
        return <Canvas {...config} nodes={items} nodeTypes={nodeTypes} edges={edges} onNodesChange={change}
          onInit={flow=>window.flow=flow} onlyRenderVisibleElements={true} minZoom={0.1}/>;
      }
      createRoot(document.querySelector('main')).render(<App/>);
    `},bundle:true,write:false,outdir:'dist',minify:true,define:{'process.env.NODE_ENV':'"production"'}
  });
  bundles.push({js:result.outputFiles.find(f=>f.path.endsWith('.js')).text,css:result.outputFiles.find(f=>f.path.endsWith('.css')).text});
 }
 for(let round=-1;round<6;round++){
  for(let index=0;index<3;index++){
   const n=(index+round+3)%3;
   const page=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:1});
   const tick=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(performance.now())))));
   const errors=[]; page.on('pageerror',e=>errors.push(e.message));
   await page.setContent('<style>body{margin:0}main{width:1280px;height:800px}.box{box-sizing:border-box;width:140px;height:56px;background:white;border:1px solid #333;display:grid;place-items:center}</style><main></main>');
   await page.addStyleTag({content:bundles[n].css});
   await page.addScriptTag({content:bundles[n].js});
   await page.waitForFunction(()=>window.flow?.getNodes().length===504,null,{timeout:6000});
   await tick();
   await page.mouse.move(110,68); await page.mouse.down();
   const start=await tick();
   for(let i=1;i<=84;i++) await page.mouse.move(110+2*i,68+i);
   await page.mouse.up();
   const drag=await tick()-start;
   const pos=await page.evaluate(()=>window.flow.getNodes().find(n=>n.id==='0').position);
   assert.ok(Math.abs(pos.x-208)<5&&Math.abs(pos.y-124)<5,engines[n]+' drag mismatch '+JSON.stringify(pos));
   const navigate=await page.evaluate(async()=>{
     const start=performance.now();
     for(let i=0;i<48;i++){
       await window.flow.setViewport({x:-i*4,y:-i*2,zoom:1-0.55*Math.sin(i*Math.PI/47)});
       await new Promise(r=>requestAnimationFrame(r));
     }
     return performance.now()-start;
   });
   const end=await page.evaluate(()=>window.flow.getViewport());
   assert.ok(Math.abs(end.x+188)<1&&Math.abs(end.zoom-1)<0.01);
   const session=await page.context().newCDPSession(page);
   await session.send('HeapProfiler.collectGarbage');
   const heapMiB=(await session.send('Runtime.getHeapUsage')).usedSize/1048576;
   assert.deepEqual(errors,[]);
   if(round>=0)runs.push({round:round+1,engine:engines[n],drag,navigate,heapMiB});
   console.log(round,engines[n],Math.round(drag),Math.round(navigate),heapMiB.toFixed(2));
   await page.close();
  }
 }
 writeFileSync(new URL('graphs.json',base),JSON.stringify({browser:browser.version(),platform:process.platform,dependencies:JSON.parse(readFileSync('package.json')).devDependencies,runs},null,2));
} finally{await browser.close()}

