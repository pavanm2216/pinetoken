import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import ts from 'typescript';
const temp=await mkdtemp(join(tmpdir(),'offer-pdf-'));
try {
const source=(await readFile('src/lib/offer-pdf.ts','utf8')).replace('import("html2canvas")','Promise.resolve({default:globalThis.testRenderer})').replace('import("jspdf")','Promise.resolve({jsPDF:globalThis.TestPDF})');
await writeFile(join(temp,'pdf.mjs'),ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText);
const {downloadOfferHTMLPDF}=await import(pathToFileURL(join(temp,'pdf.mjs')).href);
let removed=false, saved='', images=[], canvases=[], pages=[{id:1},{id:2}], fail=false, frame;
globalThis.window={setTimeout,clearTimeout};
globalThis.document={createElement(){frame={style:{},setAttribute(){},remove(){removed=true},contentDocument:{fonts:{ready:Promise.resolve()},querySelectorAll(){return pages}}};return frame;},body:{appendChild(){queueMicrotask(()=>frame.onload());}}};
globalThis.TestPDF=class {addPage(){images.push('new-page');}addImage(data){images.push(data);}async save(name){saved=name;}};
globalThis.testRenderer=async page=>{if(fail&&page.id===2)throw Error('render failure');const c={width:100,height:200,toDataURL(){return `page-${page.id}`;}};canvases.push(c);return c;};
await downloadOfferHTMLPDF('<html>Offer</html>','Employee-Offer.pdf');
assert.equal(saved,'Employee-Offer.pdf');assert.deepEqual(images,['page-1','new-page','page-2']);assert.equal(removed,true);assert.ok(canvases.every(c=>c.width===0&&c.height===0));
removed=false;saved='';fail=true;
await assert.rejects(()=>downloadOfferHTMLPDF('<html>Offer</html>'),/render failure/);
assert.equal(removed,true);assert.equal(saved,'');
removed=false;fail=false;pages=[];
await assert.rejects(()=>downloadOfferHTMLPDF('<html></html>'),/no pages/);assert.equal(removed,true);
console.log('PDF export flow checks passed: page order, file save, released canvases, failure cleanup and empty-letter rejection. Browser rendering remains unverified.');
} finally {await rm(temp,{recursive:true,force:true});delete globalThis.window;delete globalThis.document;delete globalThis.testRenderer;delete globalThis.TestPDF;}
