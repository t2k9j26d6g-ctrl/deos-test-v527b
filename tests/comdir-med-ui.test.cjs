const {JSDOM}=require('jsdom'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
const dom=new JSDOM('<div id="medReminder"></div>',{runScripts:'outside-only',url:'https://example.com/deos-test-v527b/'}),w=dom.window;
let data={agenda:[{id:'safe',title:'COMDIR MED',date:'2020-12-09',startTime:'15:00'},{id:'social',title:'CSSCT <script>bad</script>',date:'2020-12-03'}],meetingPreparations:[]},fail=true;
w.eval(fs.readFileSync('tools/comdir-med.js','utf8'));
w.DeosMed.install({read:()=>structuredClone(data),sync:()=>null,commit:async c=>{if(fail)throw Error('Disk unavailable');data={...data,...c};}});
assert(w.document.body.textContent.includes('2020-11-30'));assert(!w.document.querySelector('script'));assert(w.document.querySelector('a').href.includes('1ngqav11'));
w.document.querySelector('[data-med-done]').click();await new Promise(r=>setTimeout(r,10));assert(w.document.body.textContent.includes('Disk unavailable'));assert.equal(data.meetingPreparations.length,0);
fail=false;w.document.querySelector('[data-med-done]').click();await new Promise(r=>setTimeout(r,10));assert.equal(data.meetingPreparations.length,1);assert(!w.document.querySelector('[data-med-done]'));
// Reloading the module with durable records must not revive the completed reminder.
assert.equal(w.DeosMed.reminders(data).length,0);
w.close();console.log('PASS COMDIR MED UI: lien, échappement, traitement durable, échec disque visible sans validation perdue.');
})().catch(e=>{console.error(e);process.exit(1);});
