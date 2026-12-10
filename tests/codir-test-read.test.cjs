const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {JSDOM}=require('jsdom');
const read=fs.readFileSync('tools/codir-atlas-read.js','utf8');
const html=fs.readFileSync('index.html','utf8');
const template=html.match(/<template id="test-recovery-settings">[\s\S]*?<\/template>/)[0];
const inline=html.match(/<script>\s+document\.querySelector\('button\[data-view="settings"\]'\)[\s\S]*?<\/script>/)[0];
const fixture='proj-exemple-test';
function harness(options={}){
  const dom=new JSDOM('<button class="nav" data-view="settings">Paramètres</button>'+template+inline+'<h1 id="viewTitle">Cockpit</h1><section id="app"></section>',
    {url:'https://example.test/deos-test-v527b/',runScripts:'dangerously'});
  const w=dom.window,calls=[];
  const project={workspaceId:'test-workspace',clientId:fixture,project:{linkedFolders:['folder-a','folder-b']}};
  const sb={
    rpc:async function(name){
      calls.push(name); assert.equal(name,'deos_current_workspace_id');
      return {data:options.activeId||'test-workspace'};
    },
    from(table){
      calls.push(table);
      assert(['workspaces','sites'].includes(table));
      const predicates={};
      const query={
        select(columns){assert.equal(columns,table==='sites'?'id,workspace_id,name':'id,name');return this;},
        eq(key,value){predicates[key]=value;return this;},
        async maybeSingle(){
          if(table==='workspaces'){assert.equal(predicates.id,'test-workspace');return {data:{id:'test-workspace',name:'Espace fictif'}};}
          assert.equal(predicates.workspace_id,'test-workspace');assert.equal(predicates.id,'site-1');
          return {data:{id:'site-1',workspace_id:options.otherSite?'other-workspace':'test-workspace',name:'Site fictif'}};
        }
      };
      return query;
    }
  };
  Object.assign(w,{
    DeosTest:{ready:()=>false,commit:()=>{throw Error('ÉCRITURE INTERDITE');}},
    deosRemoteRuntime:{environment:options.env||'test',workspace:{id:'test-workspace'},site:{id:options.siteId||'site-1'}},
    deosRemoteAuthService:{getClient:()=>sb,isAuthenticated:()=>!options.noAuth},
    deosRemoteAdapter:{getProject:async id=>{
      calls.push('getProject');assert.equal(id,fixture);
      if(options.denied)throw Error('Lecture distante refusée.');
      if(options.contextChange)w.deosRemoteRuntime.workspace={id:'other-workspace'};
      if(options.wrongProject)return {...project,workspaceId:'other-workspace'};
      return options.notFound?null:project;
    }},
    withRemoteTimeout:p=>p
  });
  vm.runInContext(read,dom.getInternalVMContext());
  w.document.querySelector('[data-view="settings"]').click();
  assert.equal(w.document.getElementById('viewTitle').textContent,'Paramètres');
  const button=w.document.getElementById('testRemoteReadButton');
  assert.equal(button.textContent,'Vérifier la lecture distante de TEST');
  w.document.getElementById('testRemoteReadProject').value=options.projectId??fixture;
  const handler=w.checkCodirTestRemoteRead;
  let task;
  w.checkCodirTestRemoteRead=()=>task=handler();
  async function run(){
    button.click(); await task; assert(!button.disabled);
    return w.document.getElementById('testRemoteReadResult').textContent;
  }
  return {run,calls,close:()=>dom.window.close()};
}
test('Paramètres TEST permet une vraie requête simulée sans préparer la copie',async t=>{
  const h=harness();t.after(h.close);
  assert.match(await h.run(),/Lecture serveur réussie : Espace fictif \/ Site fictif.*Référence projet trouvée.*Rattachements lus.*folder-a.*folder-b.*Copie TEST non prête/);
  assert.deepEqual(h.calls,['deos_current_workspace_id','workspaces','sites','getProject']);
});
test('Un échec de transport ne renvoie pas une liste vide déclarée lisible',async t=>{
  const h=harness({denied:true});t.after(h.close);
  assert.equal(await h.run(),'Lecture distante refusée.');
});
test('Une ligne absente ne vaut pas échec de lecture ni existence du projet',async t=>{
  const h=harness({notFound:true});t.after(h.close);
  assert.match(await h.run(),/Lecture serveur réussie.*Référence projet non renvoyée/);
});
for (const [label,opts,msg] of [
  ['PROD',{env:'production'},/environnement distant TEST non confirmé/],
  ['Pas de session',{noAuth:true},/ouverture de session/],
  ['Site local de secours',{siteId:'site-fallback'},/site affiché n’a pas été confirmé/],
  ['Autre espace serveur',{activeId:'other'},/contexte serveur diffère/],
  ['Site incohérent',{otherSite:true},/contexte serveur diffère/]
]) test(label+' : aucune lecture du projet',async t=>{
  const h=harness(opts);t.after(h.close);assert.match(await h.run(),msg);assert(!h.calls.includes('getProject'));
});
test('Le changement de contexte pendant la requête invalide le résultat',async t=>{
  const h=harness({contextChange:true});t.after(h.close);
  assert.match(await h.run(),/contexte a changé/);
});
test('Une réponse provenant d’un autre workspace est rejetée',async t=>{
  const h=harness({wrongProject:true});t.after(h.close);
  assert.match(await h.run(),/hors du périmètre attendu/);
});

test('Un identifiant invalide ne déclenche aucun appel',async t=>{
  const h=harness({projectId:'../autre'});t.after(h.close);
  assert.match(await h.run(),/identifiant de projet valide/);assert.deepEqual(h.calls,[]);
});

test('Copie prête : le diagnostic fait partie du rendu régénéré et ne donne aucun bouton de synchronisation', async t=>{
  const code=fs.readFileSync('app.js','utf8');
  const render=code.match(/function renderMultiDeviceSyncSettingsCardHtml\(\) \{[\s\S]*?\n\}/)[0];
  const dom=new JSDOM('<div id="app"></div>',{runScripts:'dangerously'});
  t.after(()=>dom.window.close());
  const w=dom.window;
  w.DeosTest={ready:()=>true};
  w.checkCodirTestRemoteRead=()=>calls++;
  let calls=0;
  vm.runInContext(render,dom.getInternalVMContext());
  const app=w.document.querySelector('#app');
  for(let i=0;i<2;i++){
    app.innerHTML=w.renderMultiDeviceSyncSettingsCardHtml();
    assert.equal(app.querySelectorAll('#testRemoteReadButton').length,1);
    assert.equal(app.querySelectorAll('button').length,1);
    app.querySelector('#testRemoteReadButton').click();
  }
  assert.equal(calls,2);
});
