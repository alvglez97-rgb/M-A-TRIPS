// Real OCR with synthetic image and scanned PDF. Dev-only dependencies: tesseract.js 7, @napi-rs/canvas, pdf-lib.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createReservationOCR, OCR_LIMITS } from '../shared/ocr-import.mjs';
import { readReservationPDF } from '../shared/pdf-import.mjs';
const require=createRequire(import.meta.url);
const { createCanvas }=require('@napi-rs/canvas'),{ PDFDocument }=require('pdf-lib'),{ createWorker }=require('tesseract.js');
const langPath=fileURLToPath(new URL('../shared/lib/ocr/',import.meta.url));
const source=fs.readFileSync(new URL('../tools/cloud-extras.js',import.meta.url),'utf8'),html=fs.readFileSync(new URL('../f/index.html',import.meta.url),'utf8');
const start='/* ---------- importación local de una reserva:',end='/* ---------- reservas por secciones';
const cut=s=>s.slice(s.indexOf(start),s.indexOf(end,s.indexOf(start)));assert.equal(cut(source),cut(html));
const c=vm.createContext({document:{addEventListener(){}},Date});vm.runInContext(cut(source)+'\nthis.parse=wfImportParse;',c);
const canvas=createCanvas(1500,600),ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,1500,600);ctx.fillStyle='#101010';ctx.font='48px sans-serif';
['Hotel: Example Hotel','Ciudad: Madrid','Entrada: 2027-03-21','Salida: 2027-03-24','Passport: SYNTHETIC-PRIVATE'].forEach((line,i)=>ctx.fillText(line,60,100+i*90));
const png=canvas.toBuffer('image/png');
let progress=0;
const ocr=createReservationOCR({createWorker,options:{langPath,cacheMethod:'none',gzip:true},onProgress:()=>progress++});
try{
 const photo=await ocr.recognize(new Uint8Array(png));assert.ok(photo.confidence>70);assert.ok(progress>0);
 const h=c.parse('hotels',photo.text);assert.equal(h.values.name,'Example Hotel');assert.equal(h.values.checkin,'2027-03-21');assert.equal(h.values.checkout,'2027-03-24');assert.doesNotMatch(JSON.stringify(h),/SYNTHETIC-PRIVATE/);
 const doc=await PDFDocument.create(),im=await doc.embedPng(png),p=doc.addPage([750,300]);p.drawImage(im,{x:0,y:0,width:750,height:300});
 const pdf=await readReservationPDF(new Uint8Array(await doc.save()),{recognizePage:async page=>{const viewport=page.getViewport({scale:2});const cv=createCanvas(viewport.width,viewport.height);await page.render({canvasContext:cv.getContext('2d'),viewport}).promise;return ocr.recognize(new Uint8Array(cv.toBuffer('image/png')))}});
 const hp=c.parse('hotels',pdf.text);assert.equal(pdf.ocrPages,1);assert.equal(pdf.blankPages,0);assert.equal(hp.values.checkin,'2027-03-21');assert.equal(hp.values.name,'Example Hotel');
}finally{await ocr.close()}
let closeCount=0,workerCount=0;
const stub={recognize:async()=>({data:{text:'Hotel: Example',confidence:90}}),terminate:async()=>closeCount++};
const test=createReservationOCR({createWorker:async()=>{workerCount++;return stub}});
assert.equal((await test.recognize(new Uint8Array([1]))).text,'Hotel: Example');await test.recognize(new Uint8Array([2]));await test.close();assert.equal(closeCount,1);assert.equal(workerCount,1);await assert.rejects(()=>test.recognize(new Uint8Array([1])),/cancelada/);
const ac=new AbortController();ac.abort();const cancelled=createReservationOCR({signal:ac.signal,createWorker:async()=>{throw Error('Unexpected')}});await assert.rejects(()=>cancelled.recognize(new Uint8Array([1])),/cancelada/);
const fake=await PDFDocument.create();for(let i=0;i<6;i++)fake.addPage();let count=0;
await assert.rejects(async()=>readReservationPDF(new Uint8Array(await fake.save()),{recognizePage:async()=>{count++;return{text:'Hotel: Example',confidence:50}}}),/5 páginas escaneadas/);assert.equal(count,OCR_LIMITS.pages);
assert.match(html,/Texto reconocido mediante OCR/);assert.match(html,/image\/jpeg,image\/png,image\/webp/);assert.match(html,/readReservationImage/);
console.log('PASS: actual local OCR of a synthetic reservation photo and scanned PDF, Spanish and English model data, required review, no private identifier extracted, session reuse, cancellation and page limit.');
