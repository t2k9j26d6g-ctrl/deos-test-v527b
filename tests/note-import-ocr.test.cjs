const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const src = fs.readFileSync(path.join(__dirname,'../tools/note-import.js'),'utf8');
assert.doesNotThrow(()=>new Function(src));
const bounds = new Function(src.slice(src.indexOf(' function boundaries('),src.indexOf(' async function read(image,mode)'))+';return boundaries')();
const counts = new Float64Array(900).fill(28);
counts.fill(0,420,441);
const e = bounds(counts,900);
assert.equal(e.length,3); assert.ok(e[1]>=420&&e[1]<=440);
for(const height of [1,2,20,300,450,900,1800]){
 const cuts=bounds(new Float64Array(height),height);
 assert.equal(cuts[0],0);assert.equal(cuts.at(-1),height);
 assert.ok(cuts.every((x,i)=>i===0||x>cuts[i-1]));
}
assert.ok(src.includes("if(binary&&!$('transcriptionOk').checked)throw Error"));
assert.ok(!src.includes("if(text.trim().split(/\\n+/).length<=150&&text.length<=90000)analyse();"));
console.log('OCR note: syntax, band boundaries, verification gate OK');

const pdfLines = new Function(src.slice(src.indexOf(' const pdfLines='),src.indexOf(' const progress='))+';return pdfLines')();
const item=(str,y,hasEOL=false)=>({str,transform:[1,0,0,10,0,y],height:10,hasEOL});
assert.equal(pdfLines([item('CSE',100),item('zonage',100),item('REX',80,true)]),'CSE zonage\nREX');
assert.equal(pdfLines([item('CSE',100)]),'CSE');
assert.equal(pdfLines([]),'');
assert.ok(src.includes("if(mode==='text'&&!embeddedPages)"));
assert.ok(!src.includes('raw.length>=50'));
console.log('PDF : lecture du texte court, lignes et absence de couche vérifiées');
