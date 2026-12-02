const {JSDOM}=require('jsdom'),{IDBFactory}=require('fake-indexeddb');
const fs=require('node:fs'),assert=require('node:assert/strict');
const {source}=require('./codir.test.cjs');
(async()=>{
const html=fs.readFileSync('index.html','utf8'),dom=new JSDOM(html,{url:'https://example.com/deos-test-v527b/',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window;
w.indexedDB=new IDBFactory();w.fetch=async()=>({ok:true,json:async()=>[]});w.alert=()=>{};w.confirm=()=>true;w.structuredClone=structuredClone;w.HTMLElement.prototype.scrollIntoView=function(){};w.console={...console,log:()=>{},info:()=>{},warn:()=>{}};
for(const [k,v] of Object.entries(source))w.localStorage.setItem('deos_'+k,JSON.stringify(v));
const original=w.localStorage.getItem('deos_projects'),key='deos-ui:sidebar:test:v1';
try{
w.eval(fs.readFileSync('tools/codir-test-runtime.js','utf8'));await w.DeosTest.loaded;
for(const f of ['tools/grouped-navigation.js','tools/codir-project-assignments.js','tools/codir-transform.js','tools/direction-plan.js','tools/direction-release.js','supabase-client.js','remote-adapter.js','tools/codir-jarvis-core.js','tools/comdir-med.js','tools/codir-jarvis.js','app.js'])w.eval(fs.readFileSync(f,'utf8'));
for(let n=0;n<200&&!w.DeosTest.ready();n++)await new Promise(r=>setTimeout(r,20));assert(w.DeosTest.ready());await new Promise(r=>setTimeout(r,500));
assert.equal(w.document.querySelector('.sidebar-nav').children.length,5);
assert.equal(w.document.querySelector('[data-view="settings"]').parentElement.className,'sidebar');
for(const view of ['cockpit','graph','folders','projects','actions','decisions','codirJarvis','directionCommitments','mailPilot','performance','actionPlans','managers','journal','documents','links','settings','activity'])assert.equal(w.document.querySelectorAll('.nav[data-view="'+view+'"]').length,1,view);
assert.equal(w.document.querySelectorAll('.nav[data-view="priorities"]').length,0);
const before=JSON.stringify({actions:w.DeosTest.storage.getItem('deos_actions'),priorities:w.DeosTest.storage.getItem('deos_priorities')});
w.setView('priorities');assert(w.document.querySelector('[data-nav-group="pilotage"]').open);assert.equal(w.document.querySelector('.sidebar .nav[aria-current="page"]').dataset.view,'actions');assert(w.document.querySelector('.dn-workspace-switch button[aria-pressed="true"]').textContent.includes('Mes priorités'));
w.setView('actions');assert(w.document.querySelector('.dn-workspace-switch button[aria-pressed="true"]').textContent.includes('Toutes les actions'));
w.setView('codirJarvis');assert(w.document.querySelector('[data-nav-group="jarvis"]').open);assert.equal(w.document.querySelector('.sidebar .nav[aria-current="page"]').dataset.view,'codirJarvis');
w.setView('managers');const management=w.document.querySelector('[data-nav-group="management"]');assert(management.open);
management.open=false;management.dispatchEvent(new w.Event('toggle'));assert.equal(JSON.parse(w.localStorage.getItem(key)).management,false);assert.equal(management.querySelector('.dn-current').textContent,'Managers');
const resources=w.document.querySelector('[data-nav-group="resources"]');resources.open=true;resources.dispatchEvent(new w.Event('toggle'));const saved=w.localStorage.getItem(key);
const reload=new JSDOM(html,{url:'https://example.com/deos-test-v527b/',runScripts:'outside-only'});reload.window.localStorage.setItem(key,saved);reload.window.eval(fs.readFileSync('tools/grouped-navigation.js','utf8'));assert(reload.window.document.querySelector('[data-nav-group="resources"]').open);assert(!reload.window.document.querySelector('[data-nav-group="management"]').open);reload.window.close();
w.setView('documents');assert(resources.open);assert.equal(w.localStorage.getItem('deos_projects'),original);assert.equal(JSON.stringify({actions:w.DeosTest.storage.getItem('deos_actions'),priorities:w.DeosTest.storage.getItem('deos_priorities')}),before);
console.log('PASS grouped navigation: 5 main entries, every route retained, priorities under Actions, active group opens, collapsed label visible, preferences restored, business data untouched.');
}finally{w.close();}
})().catch(e=>{console.error(e);process.exit(1);});
