/* TEST-only, opt-in click diagnostics. No storage, network or business-data reads. */
(function(g){
 if(!g.DeosTest||!new URLSearchParams(g.location.search).has('jarvisDiagnostic'))return;
 const panel=g.document.createElement('output');panel.id='jarvisDiagnostic';panel.setAttribute('aria-label','Diagnostic commandes Jarvis');panel.style.cssText='position:fixed;bottom:8px;left:270px;right:60px;z-index:2147483647;background:#142b49;color:white;padding:10px;border-radius:8px;white-space:pre-wrap;font:13px monospace;pointer-events:none;max-height:150px;overflow:auto';
 const lines=['Diagnostic Jarvis actif'];g.document.body.append(panel);
 function log(s){lines.push(s);if(lines.length>7)lines.shift();panel.textContent=lines.join('\n');}
 for(const type of ['pointerdown','click'])g.document.addEventListener(type,e=>log(type+' cible='+e.target.tagName+' id='+e.target.id+' commande='+(e.target.closest?.('[data-jarvis]')?.getAttribute('data-jarvis')||'')+' confiance='+e.isTrusted),true);
 g.addEventListener('error',e=>log('ERREUR '+e.message+' '+e.filename?.split('/').pop()+':'+e.lineno));
 g.addEventListener('unhandledrejection',e=>log('PROMESSE '+String(e.reason?.message||e.reason)));
 g.DeosJarvisDiagnostic=log;
})(window);
