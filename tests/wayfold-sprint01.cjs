const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
// Offline test harness: synthetic travel data, no calls to Supabase or external services.
// Run from the repository with: node tests/wayfold-sprint01.cjs
const html=fs.readFileSync(process.argv[2]||path.join(__dirname,'../f/index.html'),'utf8');
const root=fs.readFileSync(process.argv[3]||path.join(__dirname,'../index.html'),'utf8');
const cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);assert(i>=0&&j>i,a);return html.slice(i,j)};
const cutLine=a=>html.split('\n').find(l=>l.startsWith(a));
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
new vm.Script(script);
const rootScripts=[...root.matchAll(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/g)];for(const m of rootScripts)if(m[1].trim()){const p=require('node:child_process').spawnSync(process.execPath,['--check','--input-type=module'],{input:m[1],encoding:'utf8'});assert.equal(p.status,0,p.stderr);}
const css=html.match(/<style>([\s\S]*?)<\/style>/)[1];
let now=Date.parse('2027-01-15T21:15:00Z');
class MockDate extends Date {constructor(...a){super(...(a.length?a:[now]))}static now(){return now}}
const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const noop=()=>'', ctx=vm.createContext({document:{addEventListener(){}},Date:MockDate,EN:false,localStorage:{getItem:()=>null},wxSpots:()=>[],natOf:()=>['ja',null,'japonés'],esc,OFFS:()=>({}),ME:{uid:'demo',name:'Alex'},PPL:()=>[{k:'demo',name:'Alex'},{k:'guest',name:'Sam'}],wxOf:()=>null,wxSpot:()=>null,WX:{},fichaFoto:()=>null,itemLink:(t,x)=>x.k==='events'?{u:'https://example.invalid/map'}:null,destino:(t,k,id)=>k==='events'?{name:'Lugar de ejemplo'}:null,foldSVG:()=>'<svg viewBox="0 0 1200 520"><rect width="1200" height="520" fill="#844026"/><path d="M520 0H1200V300Z" fill="#fff" opacity=".16"/><path d="M1200 300L520 0 0 420V520H380Z" fill="#000" opacity=".12"/><path d="M1200 300V520H380Z" fill="#000" opacity=".34"/></svg>',mstNow:noop,pedirTop:noop,ll:noop,enc:encodeURIComponent,avisosHTML:noop,vienenHTML:noop,stopsHTML:()=>'<section class="av-s"><h2>Hoy vamos a</h2><button class="av-l">Elegir los sitios de hoy</button></section>',cuando:d=>d,antesHTML:()=>'<section>Antes</section>',despuesHTML:()=>'<section>Después</section>',IMG:noop,wmo:()=>['☀️',''],deg:()=>'',console});
vm.runInContext([
cut('const MES=','const today='),cut('const TZ_OFF=','function utcStamp('),cut('const OFFW=','/* ---------- campos nuevos'),cutLine('const corta='),cutLine('const horaL='),cutLine('const llegaTxt='),cut('function dayItems(','const enc='),cutLine('const sleep='),cutLine('function itemTime('),cutLine('const durTxt='),cutLine('const tx=(es,en)'),cut('function trHTML(t)','let dpD='),cut('const todo=t=>','const avisosHTML='),cut('const subDe=','document.addEventListener(\'click\',e=>{if(!e.target.closest(\'[data-nota]'),cutLine('const gmdir='),cutLine('const wfStoryDate='),cut('const WF_PUBLIC_ENTRY=','const wfStoryLabel='),cut('const WF_TRANSFER_MODES=','function ficha(k,id)'),cut('function wfStoryEntry(','function wfStoryHTML('),cut('const wfClockLabel=','function nowPaint(')
].join('\n')+'\nthis.api={wfTripClock,tripNow,wfClocksHTML,wfFlightHTML,wfNextTime,momento,volando,offDe,faltaMs,ahoraHTML,iso,wfClockText,trHTML};',ctx);
const a=ctx.api;
const t={name:'Viaje de ejemplo',start:'2027-01-15',end:'2027-01-20',utcOffset:9,
flights:[{id:'flight-example',date:'2027-01-15',dep:'20:00',arr:'17:45 (+1)',arrDate:'2027-01-16',from:'MAD',to:'NRT',airline:'Aerolinea de ejemplo'}],
events:[{id:'evt-b',date:'2027-01-16',time:'20:15',title:'Segunda actividad',place:'Lugar B'},{id:'evt-a',date:'2027-01-16',time:'18:30',title:'Primera actividad al llegar',place:'Lugar A'}],hotels:[{id:'hotel-example',name:'Hotel de ejemplo',checkin:'2027-01-16',checkout:'2027-01-20',address:'Dirección de ejemplo'}],budget:{rates:{JPY:0.006}},phrases:[['Gracias','Agradecimiento']]};
const clock=c=>[c.kind,c.code,a.iso(c.date),a.wfClockText(c.date)];
assert.deepEqual(clock(a.wfTripClock(t)),['departure','MAD','2027-01-15','22:15']);
assert.match(a.wfClocksHTML(t,a.volando(t)),/06:15/);assert.match(a.wfClocksHTML(t,a.volando(t)),/sáb 16 ene/);
assert.equal(a.offDe(t,'2027-01-16','18:30'),9);assert.equal(a.faltaMs(t,'events',t.events[1],'2027-01-16'),44100000);
assert.equal(a.momento(t),'durante');
const inflight=a.ahoraHTML(t);assert.match(inflight,/En vuelo/);assert.match(inflight,/no es seguimiento en directo/);assert.match(inflight,/17:45 · sáb 16 ene/);assert.match(inflight,/Primera actividad al llegar/);assert.match(inflight,/data-ficha="flights\|flight-example"/);assert.match(inflight,/data-destinos/);assert.match(inflight,/data-gasto/);assert.match(inflight,/data-ficha="events\|evt-a"/);
now=Date.parse('2027-01-16T09:00:00Z');assert.deepEqual(clock(a.wfTripClock(t)),['arrival','NRT','2027-01-16','18:00']);assert.equal(a.volando(t),null);const arrived=a.ahoraHTML(t);assert.match(arrived,/Esta noche/);assert.match(arrived,/data-ficha="hotels\|hotel-example"/);assert.match(arrived,/Segunda actividad/);
now=Date.parse('2027-01-14T08:00:00Z');assert.equal(a.momento(t),'antes');
now=Date.parse('2027-01-21T08:00:00Z');assert.equal(a.momento(t),'despues');
const unconfirmed={...t,flights:[{...t.flights[0],arr:undefined,arrDate:undefined,est:true}]};assert.match(a.wfFlightHTML(unconfirmed.flights[0]),/sin confirmar/);
const translate=a.trHTML(t);
assert.match(translate,/Traducir al japonés/);assert.match(translate,/Traducir al español/);
assert.match(translate,/sl=es&amp;tl=ja&amp;op=translate/);assert.match(translate,/sl=ja&amp;tl=es&amp;op=translate/);
assert.match(translate,/rel="noopener noreferrer"/);assert.doesNotMatch(translate,/text=|Viaje de ejemplo/);
assert.match(inflight,/id="nowTranslateOut"/);assert.match(arrived,/id="nowTranslateBack"/);
ctx.natOf=()=>['zh',null,'chino'];assert.match(a.trHTML(t),/tl=zh-CN/);
ctx.natOf=()=>null;assert.match(a.trHTML(t),/sl=auto&amp;tl=es/);
ctx.natOf=()=>null;assert.equal(a.wfTripClock({name:'Sin datos',start:'2027-01-20',end:'2027-01-22',flights:[]}).kind,'device');
// Unknown destination: no speculative countdown
const unknown={...t,utcOffset:undefined,flights:[{...t.flights[0],from:'QQQ',to:'ZZZ'}]};
ctx.natOf=()=>null;assert.equal(a.offDe(unknown,'2027-01-15','20:00'),null);
assert.match(root,/class="px-action"/);assert.match(root,/T\('Abrir viaje'\)/);
if(process.env.WF_FIXTURES)fs.writeFileSync(path.join(process.env.WF_FIXTURES,'test-fixture.html'),'<!doctype html><html lang="es"><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>'+css+'</style><body class="wfv" style="--wfg:#844026"><main class="band" id="ahora">'+inflight+'</main></body></html>');
if(process.env.WF_FIXTURES)fs.writeFileSync(path.join(process.env.WF_FIXTURES,'test-arrived.html'),'<!doctype html><html lang="es"><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>'+css+'</style><body class="wfv" style="--wfg:#844026"><main class="band" id="ahora">'+arrived+'</main></body></html>');
console.log('PASS: scripts, time zones, overnight flight, two clocks, ordering, actions, before/during/after, unknown arrival/zone, CTA, translator (both directions, fallback, no trip data).');
