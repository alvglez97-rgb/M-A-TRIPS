const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const html=fs.readFileSync(process.argv[2]||path.join(__dirname,'../f/index.html'),'utf8');
const cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);assert(i>=0&&j>i,a);return html.slice(i,j)};
const line=a=>html.split('\n').find(l=>l.startsWith(a));
const c=vm.createContext({EN:false,Date,Intl,PPL:()=>[{name:'Ejemplo'},{name:'Persona'}],FOLDER_NAME:'Club de ejemplo',IMG:k=>k==='photo'?'cover.webp':'',focoDe:()=>'',foldSVG:()=>'<svg viewBox="0 0 1200 520"><rect width="1200" height="520" fill="#893C21"/><path d="M520 0H1200V300Z" fill="#fff" opacity=".16"/><path d="M1200 300L520 0 0 420V520H380Z" fill="#000" opacity=".12"/><path d="M1200 300V520H380Z" fill="#000" opacity=".34"/></svg>'});
const core=[line('const esc='),cut('const MES=','const today='),line('const nightsOf='),line('const corta='),line('const fechas='),line('const tx=(es,en)'),cut('const wfStoryKinds=','let WFST=')].join('\n');
vm.runInContext(core+'\nthis.api={wfStoryRows,wfStorySelect,wfStoryRowsHTML,wfStoryHTML,wfStoryEntry,wfStoryDate,wfStoryRange};',c);
const a=c.api;
const t={id:'demo',name:'Japón · viaje de ejemplo',start:'2027-01-15',end:'2027-01-20',presentationTitle:'El Japón que queremos descubrir',presentationText:'Empezamos en Tokio, donde los pequeños detalles de la vida cotidiana invitan a mirar de otra manera.\n\nDespués, unos días entre montañas y paisajes de nieve. Una pausa para disfrutar del camino y de la buena compañía.',flights:[
 {id:'f1',date:'2027-01-15',from:'MAD',to:'NRT',number:'IB000',dep:'20:10',arr:'17:45',arrDate:'2027-01-16',depWas:'20:00',status:'confirmado',conf:'PRIVATE-LOCATOR',notes:'PRIVATE-NOTE'},
 {id:'f2',from:'NRT',to:'CTS',status:'pendiente',est:true}],
 hotels:[{id:'h2',name:'Alojamiento de montaña',city:'Niseko',checkin:'2027-01-18',checkout:'2027-01-20',status:'pendiente'},{id:'h1',name:'Hotel de ejemplo',city:'Tokio',checkin:'2027-01-16',checkout:'2027-01-18',status:'reservado',room:'Habitación doble',board:'Desayuno',conf:'PRIVATE-HOTEL'}],
 events:[{id:'late',date:'2027-01-16',time:'19:30',title:'Paseo de tarde',place:'Tokio'},{id:'early',date:'2027-01-16',time:'18:30',title:'Paseo por el barrio',place:'Tokio'},{id:'no-date',title:'Por decidir',status:'pendiente'}],
 restaurants:[{id:'r',date:'2027-01-17',time:'20:00',name:'Cena de ejemplo',city:'Tokio',status:'reservado'},{id:'suggest',name:'Sugerencia sin reservar'}]};
const initial=JSON.stringify(t),rows=a.wfStoryRows(t,{});
assert.equal(rows.length,8);assert.equal(a.wfStorySelect(rows,'flights').length,2);assert.equal(a.wfStorySelect(rows,'hotels').length,2);assert.equal(a.wfStorySelect(rows,'plans').length,4);
assert.ok(rows.findIndex(r=>r.id==='early')<rows.findIndex(r=>r.id==='late'));assert.equal(rows.at(-1).date,'');assert.equal(a.wfStoryDate('2027-02-31'),'');
const h=a.wfStoryHTML(t,'all',{},true);
assert.match(h,/data-ficha="flights\|f1"/);assert.match(h,/data-ficha="hotels\|h1"/);assert.match(h,/data-ficha="events\|early"/);assert.match(h,/data-ficha="restaurants\|r"/);assert.match(h,/Horario modificado/);assert.match(h,/Llegada sin confirmar/);assert.match(h,/Sin fecha/);assert.match(h,/Tokio<\/li><li data-noi18n>Niseko/);
assert.match(h,/data-wf-story-edit/);assert.match(h,/data-ics/);assert.match(h,/data-wf-story-map/);assert.match(h,/data-view="plan"/);assert.doesNotMatch(h,/PRIVATE-|Sugerencia sin reservar/);
assert.equal(JSON.stringify(t),initial,'render must not mutate trip');
const old={id:'old',name:'Viaje antiguo'};
assert.doesNotMatch(a.wfStoryHTML(old,'all',{},false),/data-wf-story-edit|Invalid Date|NaN|undefined/);
assert.match(a.wfStoryHTML(old,'all',{},true),/Preparar historia y destinos/);
assert.match(a.wfStoryHTML(old,'all',{},false),/Fechas por definir/);
const hidden=a.wfStoryHTML(t,'all',{log:true,stay:true,cal:true,food:true,map:true},false);
assert.doesNotMatch(hidden,/data-ficha=|data-wf-story-map|data-view="plan"|data-wf-story-edit/);
assert.doesNotMatch(a.wfStoryHTML({...t,presentationText:'<img src=x onerror=alert(1)>',presentationTitle:'<script>bad</script>'},'all',{},false),/<img src=x|<script>bad/);
assert.doesNotMatch(a.wfStoryRowsHTML(rows,'flights'),/data-ficha="hotels\|/);
const changed={...t,flights:[{...t.flights[0],dep:'21:00'}]};
assert.match(a.wfStoryHTML(changed,'flights',{},false),/21:00/);
assert.match(a.wfStoryEntry(t,true),/id="nowStoryLink" data-view="viaje"/);
assert.match(html,/const VIEWS=\[\['viaje','Mi viaje',\['viaje'\]/);
assert.match(html,/for\(const id of \['ahora','mas','viaje'\]\)/);
assert.match(html,/if\(VIEW==='viaje'\)wfStoryPaint\(t\)/);
assert.match(html,/body\.wfv \.av-now,\.nowov,\.nav \.nowb\{background:var\(--cta/);
assert.match(html,/t\.presentationTitle=f\.elements\.title\.value\.trim\(\)\.slice\(0,160\);t\.presentationText=f\.elements\.body\.value\.trim\(\)\.slice\(0,12000\);save\(t\)/);
if(process.env.WF_FIXTURES){
 const dir=process.env.WF_FIXTURES,css=html.match(/<style>([\s\S]*?)<\/style>/)[1],story=cut('const wfStoryKinds=','/* ---------- fin de Tu viaje ---------- */');
 const header='<!doctype html><html lang="es"><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Wayfold · Sprint 02 · Vista de prueba</title><style>'+css+'\n.testbar{display:flex;justify-content:space-between;align-items:center;padding:12px 5%;font-size:13px;border-bottom:1px solid #D4DBD8;color:#10444B;background:#FFFEFB}.testbar b{font-size:20px;letter-spacing:-.04em}.testnotice{font-size:12px;color:#52706e;margin:12px 5% 0}.band{padding-top:16px!important}.wf-story{max-width:1220px!important}.wf-story-cover{background:#893C21}.wfsd{z-index:100}.wf-story-index button{touch-action:manipulation}</style><body class="wfv" style="--wfg:#893C21"><header class="testbar"><b>wayfold.</b><span>TRAVEL · Vista de prueba</span></header><p class="testnotice">Datos ficticios · no se modifican viajes reales.</p><main id="viaje" class="band">';
 const nav='<nav class="vbar"><div class="vbar-in">'+['Mi viaje','Hoy','Itinerario','Reservas','Explorar'].map((l,i)=>'<button type="button" aria-current="'+(i===0)+'" data-demo-nav="'+l+'"><span>'+l+'</span></button>').join('')+'</div></nav>';
 // Render with the real formatters, filters and editor; off-network, with an in-memory trip only.
 const deps=[line('const esc='),cut('const MES=','const today='),line('const nightsOf='),line('const corta='),line('const fechas='),line('const tx=(es,en)')].join('\n');
 const stub='const EN=false,PPL=()=>[{},{}],FOLDER_NAME="Club de ejemplo",IMG=k=>"",focoDe=()=>"",foldSVG=()=>'+JSON.stringify(c.foldSVG())+';const $=s=>document.querySelector(s),FID="demo",OFFS=()=>({}),ADM=()=>true,readOnly=false,useLocal=true;let VIEW="viaje",LUGM="lista",wfD=null,trip='+JSON.stringify(t)+';const T=()=>trip,save=()=>{},toast=m=>{},wfDlg=h=>{if(!wfD){wfD=document.createElement("dialog");wfD.className="wfsd";document.body.appendChild(wfD);wfD.addEventListener("click",e=>{if(e.target.closest("[data-dclose]"))wfD.close()})}wfD.innerHTML="<div class=wfs>"+h+"</div>";wfD.showModal()},irA=v=>{},applyView=()=>{},scrollTo=()=>{};';
 const script=stub+'\n'+deps+'\n'+story+'\nwfStoryPaint(trip);document.addEventListener("click",e=>{const b=e.target.closest("[data-ficha],[data-ics],[data-demo-nav],[data-view],[data-wf-story-map]");if(!b)return; if(b.dataset.ficha){const r=wfStoryRows(trip,{}).find(r=>r.k+"|"+r.id===b.dataset.ficha);if(r)wfDlg("<h3>"+esc(r.title)+"</h3><p>"+esc(r.detail)+"</p><button class=btn data-dclose>Cerrar</button>")}else if(!e.target.closest("[data-wf-story-jump],[data-wf-story-filter]")){wfDlg("<h3>Vista de prueba</h3><p>En Wayfold, este acceso conecta con la sección existente del viaje.</p><button class=btn data-dclose>Cerrar</button>")}});';
 fs.writeFileSync(path.join(dir,'tu-viaje.html'),header+h+'</main>'+nav+'<script>'+script+'</script></body></html>');
}
console.log('PASS: shared view, chronological overview, missing dates, filters, original IDs, flight changes, no private notes, editable presentation, escaping, old trips/section settings, no data mutations.');
