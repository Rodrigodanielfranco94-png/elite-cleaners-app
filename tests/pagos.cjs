// Synthetic fixture. No writes to Firebase.
const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync('admin.html','utf8');
function section(start,end){
  const a=html.indexOf(start),b=html.indexOf(end,a);assert(a>=0&&b>a,start);
  return html.slice(a,b);
}
const __spreadProps=Object.assign,__spreadValues=Object.assign;
const sheets={};
const XLSX={utils:{book_new:()=>({}),aoa_to_sheet:data=>({data}),book_append_sheet:(_,ws,name)=>sheets[name]=ws.data},write:()=>[]};
const api=eval('(()=>{'+[
 section('function calcularTiempoTrabajado(', 'db.collection("clientes").onSnapshot'),
 section('function clavePersonal(', 'function resumenPorEmpleado('),
 section('const techBase =', 'function techRender('),
 section('function dinero(', 'function mesActualInput('),
 section('function elitePaymentState(', 'function renderContabilidadElite('),
 section('function eliteExpenseGroups(', 'function eliteReceiptArchive(')
].join('\n')+';return {eliteJournalChange,eliteSettlementAmount,eliteBuildAccounts,eliteQuarterPDF,eliteReceiptExcel}})()');
for(const bad of ['0','-1','4.991','1e3','NaN',''])assert.throws(()=>api.eliteSettlementAmount(bad));
assert.equal(api.eliteSettlementAmount('23,59'),2359);
const month='2026-12',apply=api.eliteJournalChange;
function payment(id,key,name,cents){return {id,key,name,cents,at:'2027-01-03T17:00:00Z',date:'2027-01-02',method:'Zelle',note:'Parcial'}}
const first=payment('a','staff:0','Prueba',3000);
let journal=apply(null,month,0,first);
assert.equal(apply(journal,month,0,first),null);
const second=payment('b','staff:0','Prueba',5000);
assert.throws(()=>apply(journal,month,0,second),/cambiaron/);
journal=apply(journal,month,1,second);
journal=apply(journal,month,2,payment('c','owner:r','Rodrigo',40000));
journal=apply(journal,month,3,payment('d','owner:d','Dayana',31500));
const undo={id:'e',at:first.at,cancel:'b',reason:'Error de carga'};
assert.throws(()=>apply(journal,month,4,{...undo,reason:''}));
const earlier=JSON.stringify(journal);
const corrected=apply(journal,month,4,undo);
assert.equal(JSON.stringify(journal),earlier);
assert.equal(corrected.entries.length,4);
assert.throws(()=>apply(corrected,month,5,{...undo,id:'another'}));
assert.equal(apply(corrected,month,4,undo),null);
const job={fecha:'2026-12-28',precio_total:1000,estado_pago:'pagado',estado:'completado',empleado_nombre:'Prueba',hora_inicio:'09:00',hora_fin:'13:00'};
const fixture=[[],[],[corrected,{fecha:'2026-12-03',monto:50}],[],[job],[{nombre:'Prueba',pago_hora:25}],[]];
const sets=fixture.map(list=>({docs:list.map((r,i)=>({id:String(i),data:()=>r}))}));
const report=api.eliteBuildAccounts([month],sets);
api.eliteReceiptExcel(report);
const totals=Object.fromEntries(sheets.Resumen.slice(1));
assert.equal(totals['Nómina pendiente'],70);
assert.equal(totals['Pagos registrados al personal'],30);
assert.equal(totals['Retiros registrados de socios'],715);
assert.equal(totals['Excedentes de socios'],85);
assert.equal(totals['Disponible de la empresa'],220);
assert.equal(totals['Gastos operativos'],50);
assert.equal(totals['Pendiente de retiro'],0);
assert.equal(sheets.Movimientos[1][1],'2027-01-02');
assert.equal(sheets.Movimientos[2][6],'Anulado');
assert.deepEqual(sheets.Saldos[3].slice(3),[100,30,70,0]);
assert.equal(sheets.Gastos.length,2);
(async()=>{
 const pdf=await api.eliteQuarterPDF(report,null,()=>{});
 const text=await pdf.text();
 for(const term of ['Saldos','Movimientos','Anulado','Error de carga','(70.00)','(220.00)'])assert(text.includes(term),term);
 if(process.env.PAY_TEST)fs.writeFileSync(process.env.PAY_TEST,Buffer.from(await pdf.arrayBuffer()));
 console.log('OK: payments, both owners, partial, excess, period, journal retries, race, void, audit, PDF and workbook rows');
})().catch(e=>{console.error(e);process.exitCode=1});
