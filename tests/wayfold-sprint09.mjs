// Synthetic PDFs only. Self-contained fixtures; no external testing dependency.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { readReservationPDF, pdfItemsToText, PDF_LIMITS } from '../shared/pdf-import.mjs';
const make=async(arr)=>{
 const objs=['<< /Type /Catalog /Pages 2 0 R >>','', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'], kids=[];
 for(const lines of arr){
  const p=objs.length+1,streamId=p+1;kids.push(p+' 0 R');
  objs.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents '+streamId+' 0 R >>');
  const commands=lines.map((line,i)=>'BT /F1 12 Tf 40 '+(750-i*20)+' Td ('+line.replace(/[\\()]/g,'\\$&')+') Tj ET').join('\n');
  objs.push('<< /Length '+Buffer.byteLength(commands)+' >>\nstream\n'+commands+'\nendstream');
 }
 objs[1]='<< /Type /Pages /Count '+kids.length+' /Kids ['+kids.join(' ')+'] >>';
 let output='%PDF-1.4\n',offsets=[0];objs.forEach((o,i)=>{offsets.push(Buffer.byteLength(output));output+=(i+1)+' 0 obj\n'+o+'\nendobj\n'});
 const xref=Buffer.byteLength(output);output+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(x=>String(x).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
 return new Uint8Array(Buffer.from(output));
};
assert.equal(pdfItemsToText([{str:'Hotel:',transform:[1,0,0,1,0,10],height:12},{str:'Example',transform:[1,0,0,1,30,10],hasEOL:true},{str:'Entrada:',transform:[1,0,0,1,0,0],hasEOL:true}]),'Hotel: Example\nEntrada:');
const source=fs.readFileSync(new URL('../tools/cloud-extras.js',import.meta.url),'utf8'),html=fs.readFileSync(new URL('../f/index.html',import.meta.url),'utf8');
const start='/* ---------- importación local de una reserva:',end='/* ---------- reservas por secciones';
const cut=s=>s.slice(s.indexOf(start),s.indexOf(end,s.indexOf(start)));assert.equal(cut(source),cut(html));
const c=vm.createContext({document:{addEventListener(){}},Date});
vm.runInContext(cut(source)+'\nthis.parse=wfImportParse;',c);
const progress=[];
const hotel=await readReservationPDF(await make([['Hotel','Fictional Hotel','Ciudad: Example Town','Entrada:','2027-03-21','Salida: 2027-03-24','Passport: SYNTHETIC-PRIVATE'],[]]),{onProgress:(i,n)=>progress.push([i,n])});
assert.equal(hotel.pages,2);assert.equal(hotel.blankPages,1);assert.deepEqual(progress,[[1,2],[2,2]]);
const h=c.parse('hotels',hotel.text);assert.equal(h.values.name,'Fictional Hotel');assert.equal(h.values.checkin,'2027-03-21');assert.equal(h.values.checkout,'2027-03-24');assert.doesNotMatch(JSON.stringify(h),/SYNTHETIC-PRIVATE/);
const flight=await readReservationPDF(await make([['Flight number: IB 123','Departure date: 2027-03-21','From: MAD','To: NRT','Departure time:','09:10','Arrival time: 12:00']]));
const f=c.parse('flights',flight.text);assert.equal(f.values.number,'IB123');assert.equal(f.values.dep,'09:10');assert.equal(f.values.from,'MAD');
const restaurant=await readReservationPDF(await make([['Restaurant: Example Restaurant','Reservation date: 2027-03-21','Reservation time: 19:30','Reservation time: 20:00']]));
const r=c.parse('restaurants',restaurant.text);assert.ok(r.warnings.includes('Hora (local)'));assert.equal(r.values.time,'');
await assert.rejects(()=>readReservationPDF(new Uint8Array([1,2,3])),/no es un PDF válido/);
await assert.rejects(()=>readReservationPDF(new Uint8Array(PDF_LIMITS.bytes+1)),/10 MB/);
await assert.rejects(async()=>readReservationPDF(await make([[]])),/No se ha encontrado texto seleccionable/);
await assert.rejects(async()=>readReservationPDF(await make(Array.from({length:21},()=>['Hotel: Example']))),/20 páginas/);
const abort=new AbortController();abort.abort();await assert.rejects(async()=>readReservationPDF(await make([['Hotel: Example']]),{signal:abort.signal}),/cancelada/);
assert.match(html,/accept="\.pdf,application\/pdf,\.txt,text\/plain"/);assert.match(html,/import\('\.\.\/shared\/pdf-import\.mjs\?v=1'\)/);
console.log('PASS: actual PDFs (hotel, flight, restaurant), page progress, ambiguity, blank pages, invalid/oversized PDF, cancellation and no private identifiers in extracted fields.');
