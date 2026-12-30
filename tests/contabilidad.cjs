// Run from repository root with node tests/contabilidad.cjs. Only synthetic data.
const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync('admin.html','utf8');
function section(a,b){
  const i=html.indexOf(a),j=html.indexOf(b,i);
  assert(i>=0&&j>i,a);return html.slice(i,j);
}
const __spreadValues=Object.assign,__spreadProps=Object.assign;
const sheets={};
const XLSX={utils:{book_new:()=>({}),aoa_to_sheet:data=>({data}),book_append_sheet:(_,ws,name)=>sheets[name]=ws.data},write:()=>[]};
const api=eval('(()=>{'+[
 section('function calcularTiempoTrabajado(', 'db.collection("clientes").onSnapshot'),
 section('function clavePersonal(', 'function resumenPorEmpleado('),
 section('const techBase =', 'function techRender('),
 section('function dinero(', 'function mesActualInput('),
 section('function elitePaymentState(', 'function renderContabilidadElite('),
 section('function eliteExpenseGroups(', 'function eliteReceiptArchive(')
].join('\n')+';return {eliteSplit,eliteBuildAccounts,elitePeriods,eliteQuarterMonths,eliteQuarterPDF,eliteReceiptExcel,eliteTablePages}})()');
const split=api.eliteSplit(30000,10000,2000,0);
assert.deepEqual([split.rodrigo,split.dayana,split.empresa,split.netoEmpresa],[7000,7000,6000,4000]);
assert.equal(api.eliteSplit(100,0,39,1).netoEmpresa,-10);
assert.equal(api.eliteSplit(20,30,5,2).netoEmpresa,-17);
for(let i=0;i<5000;i++){
  const t=api.eliteSplit(i/100,0,5,1);
  assert.equal(t.rodrigo,t.dayana);
  assert.equal(Math.round(100*(t.rodrigo+t.dayana+t.netoEmpresa)),i-600);
}
assert.deepEqual(api.eliteQuarterMonths("2026-T4"),["2026-10","2026-11","2026-12"]);
assert.throws(()=>api.elitePeriods('2026-10','2026-08'));
const dates=api.elitePeriods("2026-12","2027-01");
const fecha='2026-12-29',recibo_url='https://example.invalid/img.jpg';
const original={mes:"2026-12",cerrado:true,resumen:{empresa_neta:900,rodrigo:555},tecnologia:[{name:'Hosting',cost:1000,due:true}]};
const job={fecha,precio_total:1000,estado_pago:'pagado',estado:'completado',cliente:'Ejemplo',empleado_nombre:'Prueba',hora_inicio:'09:00',hora_fin:'13:00'};
const fixture=[
 [{fecha,recibo_url,total:100,gasto_ids:['0'],entradas_inventario:[{nombre:'Jabón',cantidad:5}]}],[],
 [{fecha,recibo_url,monto:100,categoria:'Insumos'},{fecha:'2026-11-01',monto:888},{kind:'eliteTech',rules:{'2027-01':{name:'Hosting',active:true,key:'hosting',period:1,day:1,cents:2500}}}],[],
 [job,{...job,estado:'cancelado'},{fecha:'2027-01-02',precio_total:200,deposito_pagado:true,deposito_monto:50}],
 [{nombre:'Prueba',pago_hora:25}],[original]
];
const before=JSON.stringify(fixture);
const sets=fixture.map(list=>({docs:list.map((r,i)=>({id:String(i),data:()=>r}))}));
const report=api.eliteBuildAccounts(dates,sets);
assert.equal(JSON.stringify(fixture),before);
api.eliteReceiptExcel(report);
const totals=Object.fromEntries(sheets.Resumen.slice(1));
assert.equal(totals.Cobrado,1050);
assert.equal(totals['Nómina calculada'],100);
assert.equal(totals['Rodrigo · 35%'],332.5);
assert.equal(totals['Gastos operativos'],100);
assert.equal(totals['Tecnología con previsiones'],35);
assert.equal(totals['Disponible de la empresa'],150);
assert.equal(sheets['Cierres originales'][1].at(-1),900);
assert.equal(sheets.Personal[1][3],"4 h 0 min");
assert.equal(sheets.Recibos.length,2);
assert.equal(sheets.Productos[1].at(-1),5);
assert.equal(sheets.Servicios.length,3);
assert.equal(api.eliteTablePages(report.tables).every(p=>p.bottom<=740),true);
(async()=>{
  const pdf=await api.eliteQuarterPDF(report,async()=>({jpg:new Blob([process.env.JPEG_TEST?fs.readFileSync(process.env.JPEG_TEST):'test']),w:100,h:100}),()=>{});
  const text=await pdf.text();
  assert(text.includes('(150.00)')&&text.includes('Cierres originales')&&text.includes('Recibo 1 de 1'));
  if(process.env.PDF_TEST)fs.writeFileSync(process.env.PDF_TEST,Buffer.from(await pdf.arrayBuffer()));
  console.log('OK: split, deficits, rounding, closed history, payroll, receipts, annual boundary, PDF and workbook rows');
})().catch(e=>{console.error(e);process.exitCode=1});
