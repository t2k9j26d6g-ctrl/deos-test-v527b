const {JSDOM}=require('jsdom'),{IDBFactory}=require('fake-indexeddb');
const fs=require('node:fs'),assert=require('node:assert/strict');
const {source}=require('./codir.test.cjs');
async function main(){
 const dom=new JSDOM(fs.readFileSync('index.html','utf8'),{url:'https://example.com/deos-test-v527b/',runScripts:'outside-only',pretendToBeVisual:true});const w=dom.window;
 w.indexedDB=new IDBFactory();w.fetch=async()=>({ok:true,json:async()=>[]});w.alert=()=>{};w.confirm=()=>true;w.structuredClone=structuredClone;w.HTMLElement.prototype.scrollIntoView=function(){};
 w.console={...console,log:()=>{},info:()=>{},warn:()=>{}};
 for(const [k,v] of Object.entries(source))w.localStorage.setItem('deos_'+k,JSON.stringify(v));
 const original=w.localStorage.getItem('deos_projects');
 w.document.getElementById('app').addEventListener('click',e=>e.stopPropagation());
 w.eval(fs.readFileSync('tools/codir-test-runtime.js','utf8'));await w.DeosTest.loaded;
 for(const f of ['tools/codir-project-assignments.js','tools/codir-transform.js','tools/direction-plan.js','tools/direction-release.js','supabase-client.js','remote-adapter.js','tools/codir-jarvis-core.js','tools/comdir-med.js','tools/codir-jarvis.js','app.js'])w.eval(fs.readFileSync(f,'utf8'));
 const until=async(test)=>{const end=Date.now()+10000;while(!test()&&Date.now()<end)await new Promise(r=>setTimeout(r,20));assert(test(),'Timeout: '+w.document.getElementById('jNotice')?.textContent+' / '+w.document.getElementById('deosStartupStatus')?.textContent);};
 const click=(action)=>{const el=w.document.querySelector('[data-jarvis="'+action+'"]');assert(el,action);el.click();};
 const fill=(id,value)=>{const el=w.document.getElementById(id);assert(el,id);el.value=value;};
 const page=()=>w.document.querySelector('#app').textContent;
 try{
  await until(()=>w.DeosTest.ready());await new Promise(r=>setTimeout(r,1000));w.setView('cockpit');assert(w.document.querySelector('#medReminder').textContent.includes('COMDIR MED'));w.setView('codirJarvis');assert(page().includes('CODIR & Jarvis'));assert(page().includes('pas activées'));assert.equal(w.document.querySelector('.j-med-overview').open,false);assert.equal(w.document.getElementById('jNavigation').nextElementSibling.id,'jActivePanel');
  fill('jTitle','Réunion CODIR');fill('jDate','2026-12-03');fill('jCustom','<script>alert(1)</script> Besoin à arbitrer');click('create');await until(()=>page().includes('Préparation enregistrée'));
  const snap=w.DeosCodirBridge.read();assert.equal(snap.meetingPreparations.filter(p=>p.kind==='codir-jarvis').length,1);assert.equal(snap.agenda.filter(a=>a.type==='CODIR').length,1);assert(!w.document.querySelector('.j-workspace script'));
  w.document.querySelector('[data-j-topic]').value='Point révisé';
  click('save-preparation');await until(()=>page().includes('Modifications enregistrées'));
  click('open-meeting');await until(()=>w.document.getElementById('app').textContent.includes('Point révisé'));
  w.setView('codirJarvis');
  click('follow');fill('jNotes','Action : Préparer le pilote');click('preview');click('integrate');await until(()=>page().includes('Valide les éléments'));assert.equal(w.DeosCodirBridge.read().actions.length,snap.actions.length);
  w.document.getElementById('jApprove').checked=true;click('integrate');await until(()=>page().includes('Notes intégrées'));
  let state=w.DeosCodirBridge.read();const newAction=state.actions.find(x=>x.title==='Préparer le pilote');assert(newAction);assert.equal(newAction.owner,'');assert.equal(newAction.due,'');assert.equal(state.documents.filter(x=>x.id.startsWith('jarvis-report-')).length,1);
  click('open-report');assert(w.document.querySelector('.modal')||page().includes('Documents'));w.closeDocumentEditModal();w.setView('codirJarvis');
  w.document.querySelector('[data-tab="arbitrate"]').click();fill('ja-title','Choix pilote');fill('ja-problem','Faut-il réaliser un essai ?');fill('ja-facts','Devis reçu');click('save-arbitration');await until(()=>page().includes('Arbitrage préparé'));
  state=w.DeosCodirBridge.read();assert.equal(state.decisions.find(x=>x.title==='Choix pilote').status,'review');fill('ja-chosen','Essai limité');click('decide');await until(()=>page().includes('Coche la validation'));
  w.document.getElementById('jaApprove').checked=true;click('decide');await until(()=>page().includes('Décision validée'));assert.equal(w.DeosCodirBridge.read().decisions.find(x=>x.title==='Choix pilote').decision,'Essai limité');
  w.document.querySelector('[data-tab="brief"]').click();assert(w.document.getElementById('jActivePanel').textContent.includes('Brief Jarvis'));assert.equal(w.document.getElementById('jActivePanel').getAttribute('aria-label'),'Brief Jarvis');assert(w.document.querySelector('[data-jarvis="speak"]').disabled);
  const backup=w.eval('buildBackupPayload()');assert(JSON.stringify(backup).includes('codir-jarvis'));assert(JSON.stringify(backup).includes('Essai limité'));
  await w.DeosTest.flush();assert.equal(w.localStorage.getItem('deos_projects'),original);assert.equal(w.DeosTest.requestAllowed('https://example.supabase.co/rest/v1/deos_actions',{method:'POST'}),false);
  const stored=w.DeosTest.record();assert(stored.values.deos_meetingPreparations.includes('codir-jarvis'));assert(stored.values.deos_actions.includes('Préparer le pilote'));
  await assert.rejects(w.DeosCodirBridge.commit({settings:[]}),/non autorisée/);
  // An IndexedDB failure must neither mutate the UI state nor lose unrelated writes.
  const {IDBDatabase}=require('fake-indexeddb'),transaction=IDBDatabase.prototype.transaction;
  const beforeFailure=JSON.stringify(w.DeosCodirBridge.read().actions),recordBefore=w.DeosTest.record().values.deos_actions;
  let failOnce=true;
  IDBDatabase.prototype.transaction=function(names,mode,...rest){if(mode==='readwrite'&&failOnce){failOnce=false;throw Error('Disk unavailable');}return transaction.call(this,names,mode,...rest);};
  try{await assert.rejects(w.DeosCodirBridge.commit({actions:[]}),/Disk unavailable/);}finally{IDBDatabase.prototype.transaction=transaction;}
  assert.equal(JSON.stringify(w.DeosCodirBridge.read().actions),beforeFailure);assert.equal(w.DeosTest.record().values.deos_actions,recordBefore);
  const writing=w.DeosCodirBridge.commit({actions:w.DeosCodirBridge.read().actions});
  w.DeosTest.storage.setItem('jarvis-concurrent-setting','preserved');await writing;await w.DeosTest.flush();
  assert.equal(w.DeosTest.storage.getItem('jarvis-concurrent-setting'),'preserved');

  console.log('PASS Jarvis UI: application réelle, création CODIR, validation requise, compte rendu ouvrable, arbitrage, décision, sauvegarde DEOS et isolation PROD.');
 }finally{w.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
