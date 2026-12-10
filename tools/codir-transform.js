/* Pure migration: no database access, no storage, source snapshot unchanged. */
(function(g){
  "use strict";
  const targets={"Direction":"DE","Exploitation":"Exploitation","RH":"RH","RMPQ":"Qualité","RAMSES / Moyens généraux":"Infrastructure","Contrôle de gestion":"Contrôle Gestion"};
  const themes={"Adaptation des effectifs et recours à l'intérim":"RH","Gestion des pointage 099 et des temps improductifs":"Exploitation","IPO":"Direction","Réduction casse / non-livrés / litiges magasins":"RMPQ","Productivité":"Exploitation","Réduction des heures de polyvalence":"Exploitation","Mise en place de tables rondes":"Direction"};
  const copy=x=>JSON.parse(JSON.stringify(x));
  const norm=x=>String(x||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/pointages/g,"pointage").trim().toLowerCase();
  function transform(source,assignments={}){
    if(!Array.isArray(source?.folders)||!Array.isArray(source?.projects))throw Error("Dossiers et projets requis.");
    const data=copy(source), folders=data.folders, projects=data.projects;
    const names=Object.keys(targets);
    if(folders.length===6&&names.every(n=>folders.some(f=>f.name===n)))return {data,report:{alreadyApplied:true,converted:0}};
    if(folders.length!==13)throw Error("Inventaire des dossiers modifié : reclassement automatique suspendu.");
    const byName=new Map(folders.map(f=>[norm(f.name),f]));
    if(byName.size!==13||folders.some(f=>!f.id)||new Set(folders.map(f=>f.id)).size!==13)throw Error("Dossiers sans identifiant ou dupliqués.");
    if(projects.some(p=>!p.id)||new Set(projects.map(p=>p.id)).size!==projects.length)throw Error("Identifiants projets absents ou dupliqués.");
    const ids={}, replacement={}, convertedIds={};
    for(const [name,old] of Object.entries(targets)){
      const legacy = byName.get(norm(old));
      const current = byName.get(norm(name));
      if (legacy && current && legacy !== current) throw Error("Deux dossiers candidats pour : " + name);
      const f = legacy || current;
      if (!f) throw Error("Dossier introuvable : " + old);
      ids[name]=f.id; f.name=name;f.category=name;
    }
    const converted=[];
    const resumedProjects=new Map();
    for(const [old,name] of Object.entries(themes)){
      const f=byName.get(norm(old));if(!f)throw Error("Dossier thématique introuvable : "+old);
      const id="proj-from-"+f.id;
      const existing=projects.find(p=>p.id===id);
      if(existing && existing.migrationSourceFolderId!==f.id)throw Error("Conversion partielle détectée : "+id);
      replacement[f.id]=ids[name];convertedIds[f.id]=id;
      if(existing){
        resumedProjects.set(existing.id,ids[name]);
        converted.push(existing);
        continue;
      }
      converted.push({...copy(f),id,clientId:id,name:f.name,objective:f.objectives||f.objective||"",context:[f.description,f.context].filter(Boolean).join("\n\n"),linkedFolders:[ids[name]],launchDate:f.launchDate||f.createdAt||"",progress:Number(f.progress||0),directorNotes:Array.isArray(f.directorNotes)?f.directorNotes:(f.directorNotes?[{id:"note-from-"+f.id,date:f.updatedAt||f.createdAt||"",content:f.directorNotes}]:[]),migrationSourceFolderId:f.id,migrationSourceFolderSnapshot:copy(f)});
    }
    const originalIds=new Set(folders.map(f=>f.id));
    const mapped=id=>replacement[id]||id;
    const assignedFolders=new Set(Object.values(ids));
    const preservedProjects=new Set();
    const folderFields=["linkedFolders","linkedFolderIds","folderId","linkedFolderId"];
    for(const p of projects){
      const known=[p.clientId,p.id].find(key=>key && Object.hasOwn(assignments,key));
      const target=known?ids[assignments[known]]:resumedProjects.get(p.id);
      if(!known&&!target){
        // No approved assignment: only carry forward links as they are, or no link.
        // Never pick one of several links, infer a new destination, or drop a legacy link.
        const refs=[];
        for (const key of folderFields){
          const value=p[key];
          if (value==null||value==="")continue;
          const values=key.endsWith("s")?(Array.isArray(value)?value:[null]):[value];
          refs.push(...values);
        }
        if(refs.every(id=>assignedFolders.has(id))){
          preservedProjects.add(p);
          continue;
        }
      }
      if(!target||!assignedFolders.has(target))throw Error("Affectation projet à vérifier : "+p.name+" ("+p.id+")");
      p.linkedFolders=[target];
      if("linkedFolderIds" in p)p.linkedFolderIds=[target];
      if("folderId" in p)p.folderId=target;
      if("linkedFolderId" in p)p.linkedFolderId=target;
    }
    // Preserve thematic membership in both directions, as well as its new CODIR folder.
    for(const [entity,items] of Object.entries(data)){
      if(entity==="folders"||!Array.isArray(items))continue;
      for(let i=0;i<items.length;i++){
        const original=source[entity]?.[i], item=items[i];if(!original||!item||typeof item!=="object")continue;
        const refs=original.linkedFolders||original.linkedFolderIds||(original.folderId?[original.folderId]:[]);
        for(const oldId of refs){
          const projectId=convertedIds[oldId];if(!projectId||entity==="projects")continue;
          item.linkedProjects=[...new Set([...(item.linkedProjects||[]),projectId])];
          if("linkedProjectIds" in item)item.linkedProjectIds=[...new Set([...(item.linkedProjectIds||[]),projectId])];
          const project=converted.find(p=>p.id===projectId),key={actions:"linkedActions",decisions:"linkedDecisions",documents:"linkedDocuments",managers:"linkedManagers"}[entity];
          if(key)project[key]=[...new Set([...(project[key]||[]),item.id])];
        }
      }
    }
    function rewrite(node){
      if(Array.isArray(node)){node.forEach(rewrite);return;}
      if(!node||typeof node!=="object")return;
      for(const [key,val] of Object.entries(node)){
        if(key==="migrationSourceFolderSnapshot"||(preservedProjects.has(node)&&folderFields.includes(key)))continue;
        if(["linkedFolders","linkedFolderIds"].includes(key)&&Array.isArray(val))node[key]=[...new Set(val.map(mapped))];
        else if(["folderId","linkedFolderId"].includes(key)&&typeof val==="string")node[key]=mapped(val);
        else rewrite(val);
      }
      if(["folder","folders","Dossier"].includes(node.sourceType)&&convertedIds[node.sourceId]){node.sourceType=node.sourceType==="folders"?"projects":"project";node.sourceId=convertedIds[node.sourceId];}
      if(["folder","folders"].includes(node.entity)&&convertedIds[node.id]){node.entity=node.entity==="folders"?"projects":"project";node.id=convertedIds[node.id];}
    }
    data.projects.push(...converted.filter(p=>!resumedProjects.has(p.id)));data.folders=folders.filter(f=>!replacement[f.id]);rewrite(data);
    const valid=new Set(data.folders.map(f=>f.id));
    function validate(node){
      if(Array.isArray(node)){node.forEach(validate);return;}
      if(!node||typeof node!=="object")return;
      for(const [key,val] of Object.entries(node)){
        if(key==="migrationSourceFolderSnapshot")continue;
        if(["linkedFolders","linkedFolderIds"].includes(key)&&Array.isArray(val)){if(val.some(id=>!valid.has(id)))throw Error("Référence dossier invalide.");}
        else if(["folderId","linkedFolderId"].includes(key)&&val&&!valid.has(val))throw Error("Référence dossier invalide.");
        else validate(val);
      }
    }
    validate(data);
    return {data,report:{foldersBefore:originalIds.size,foldersAfter:data.folders.length,projectsBefore:source.projects.length,projectsAfter:data.projects.length,converted:converted.length,referencesValid:true}};
  }
  g.DeosCodir=Object.freeze({transform,targets,themes});
})(typeof window!=="undefined"?window:globalThis);
