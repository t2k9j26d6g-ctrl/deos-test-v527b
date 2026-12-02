const {JSDOM}=require('jsdom'),{IDBFactory}=require('fake-indexeddb');
const fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
const dom=new JSDOM(fs.readFileSync('index.html','utf8'),{url:'https://example.com/deos-test-v527b/',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window;
w.indexedDB=new IDBFactory();w.fetch=async()=>({ok:true,json:async()=>[]});w.alert=()=>{};w.confirm=()=>true;w.structuredClone=structuredClone;w.HTMLElement.prototype.scrollIntoView=function(){};w.console={...console,log:()=>{},info:()=>{},warn:()=>{}};
try{
w.eval(fs.readFileSync('tools/codir-test-runtime.js','utf8'));await w.DeosTest.loaded;
for(const f of ['tools/codir-project-assignments.js','tools/codir-transform.js','tools/direction-plan.js','tools/direction-release.js','supabase-client.js','remote-adapter.js','tools/codir-jarvis-core.js','tools/comdir-med.js','tools/codir-jarvis.js','app.js'])w.eval(fs.readFileSync(f,'utf8'));
const until=async fn=>{for(let n=0;n<150&&!fn();n++)await new Promise(r=>setTimeout(r,20));assert(fn());};
await until(()=>w.document.querySelector('.nav[data-view="codirJarvis"]').onclick);
assert.equal(w.DeosTest.ready(),false);w.setView('codirJarvis');assert.equal(w.document.getElementById('app').inert,false);assert(w.document.querySelector('.j-readonly'));assert(w.document.querySelector('[data-jarvis="create"]').disabled);
for(const tab of ['arbitrate','follow','brief','prepare']){w.document.querySelector('[data-tab="'+tab+'"]').click();assert.equal(w.document.querySelector('.j-tabs [aria-current="page"]').dataset.tab,tab);assert.equal(w.document.getElementById('app').inert,false);}
w.setView('cockpit');assert.equal(w.document.getElementById('app').inert,true);w.setView('codirJarvis');assert.equal(w.document.getElementById('app').inert,false);
await assert.rejects(w.DeosCodirBridge.commit({actions:[]}),/pas encore prête/);assert.equal(w.DeosTest.ready(),false);
w.document.querySelector('[data-jarvis="prepare-copy"]').click();await until(()=>w.document.getElementById('jNotice').textContent.includes('Connecte-toi'));assert.equal(w.DeosTest.ready(),false);assert.equal(w.document.querySelector('[data-jarvis="create"]').disabled,true);
console.log('PASS Jarvis pending: startup inert reproduced, read-only tabs usable, other views still locked, no fake empty copy, writes refused until ready.');
}finally{w.close();}
})().catch(e=>{console.error(e);process.exit(1);});
