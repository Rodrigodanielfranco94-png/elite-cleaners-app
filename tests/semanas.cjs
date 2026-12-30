const fs=require("node:fs"),assert=require("node:assert/strict");
const admin=fs.readFileSync("admin.html","utf8"),staff=fs.readFileSync("staff_v3.html","utf8");
function part(src,start,end){
  const i=src.indexOf(start),j=src.indexOf(end,i);
  assert(i>=0&&j>i,start);return src.slice(i,j);
}
const __spreadProps=Object.assign,__spreadValues=Object.assign;
const api=eval("(()=>{"+[
 part(admin,'function calcularTiempoTrabajado(', 'db.collection("clientes").onSnapshot'),
 part(admin,'function clavePersonal(', 'function resumenPorEmpleado('),
 part(admin,'const techBase =', 'function techRender('),
 part(admin,'function dinero(', 'function mesActualInput('),
 part(admin,'function elitePaymentState(', 'function renderContabilidadElite('),
 part(admin,'function eliteExpenseGroups(', 'function eliteReceiptArchive(')
].join("\n")+";return {eccWeek,eccIndividual,eccSummary,eccDatesInMonth,obtenerDatosContabilidad,eliteQuarterPDF}})()");
const view=eval("(()=>{"+part(staff,"function calcularTiempoTrabajado(","let eccStopIncome=")+";return {eccStaffRows,eccWeek}})()");
const w=api.eccWeek("2027-01-03");
assert.deepEqual(w,{first:"2026-12-28",last:"2027-01-03",pay:"2027-01-09"});
assert.deepEqual(w,view.eccWeek("2026-12-28"));
assert.equal(api.eccWeek("2027-01-09").pay,"2027-01-16");
assert.equal(api.eccDatesInMonth("2026-11").length,6);
const person={id:"staff1",nombre:"Ana",email:"a@example.invalid",pago_hora:20};
const job={estado:"completado",hora_inicio:"08:00",hora_fin:"16:00",empleado_email_2:person.email,empleado_nombre_2:person.nombre,precio_total:300,estado_pago:"pagado",cliente:"PRIVATE_CLIENT"};
const services=["2026-12-28","2026-12-29","2026-12-30","2026-12-31","2027-01-01","2027-01-02","2027-01-03"].map((fecha,i)=>({...job,fecha,id:String(i)}));
const source={services,staff:[person],expenses:[],technology:[],closings:[]};
const months=["2026-12","2027-01"].map(m=>api.obtenerDatosContabilidad(m,source));
function read(jobs,now){
 const list=new Map(jobs.map(j=>[j.id,j]));
 return view.eccStaffRows(new Map([["a",list],["b",list]]),person,w.first,now);
}
const red={...services[0],id:"testRed",precio_total:715,estado_calendario:"no_seguro"};
const confirmed={...services[0],estado_calendario:"pendiente",estado_pago:"no_pagado"};
const filtered=api.obtenerDatosContabilidad("2026-12",{...source,services:[red,confirmed,{...red,id:"open",estado:"no_iniciado",estado_pago:"no_pagado"}]});
assert.deepEqual(filtered.filas.map(r=>r.id),[confirmed.id]);
assert.equal(read([red,confirmed]).length,1);
assert.equal(read([{...red,estado_calendario:"pendiente"}]).length,1);
const simple=api.eccIndividual("2026-12",w,{key:"staff:staff1",name:"Ana"},[filtered],[]);
assert(!JSON.stringify(simple).match(/Extra |tarifa doble|tarifa de 1,5x/));
const staffWeek=read([...services,{...services[0],id:"other",empleado_email_2:"other@example.invalid"}]);
assert.equal(staffWeek.length,7);
assert.equal(staffWeek[5].overtime,480);
assert.equal(staffWeek[6].overtime,480);
assert.equal(staffWeek.reduce((s,e)=>s+e.monto,0),1280);
const total=api.eccSummary(w,months,[]);
assert.equal(total.payroll,1280);
assert.equal(total.rodrigo+total.dayana+total.empresa,820);
const extra=read([{...services[0],hora_fin:"21:00"}])[0];
assert.deepEqual([extra.regular,extra.overtime,extra.double,extra.monto],[480,240,60,320]);
const own=read([{...services[0],staff_horarios:{2:{inicio:"09:00",fin:"10:30"}}}])[0];
assert.equal(own.monto,30);
const live={...services[0],estado:"en_progreso",hora_fin:"",inicio_ms:Date.parse("2026-12-28T16:00Z"),pausa_total_minutos:15};
const now=live.inicio_ms+7200000;
assert.equal(read([live],now)[0].monto,35);
assert.equal(read([{...live,pausa_activa_inicio_ms:now-900000}],now)[0].monto,30);
const journal=[{month:"2026-12",entries:[
 {key:"staff:staff1",week:w.first,cents:30000,date:w.pay,method:"Cheque"},
 {key:"staff:staff1",week:w.first,cents:15000,voided:true},
 {key:"owner:d",week:w.first,cents:18000,method:"PRIVATE_METHOD"},
 {key:"staff:staff1",cents:400,date:w.pay,method:"UNASSIGNED"}]}];
const report=api.eccIndividual("2026-12",w,{key:"staff:staff1",name:"Ana"},months,journal);
assert.equal(report.tables[1].rows.length,7);
assert.equal(report.tables[2].rows.length,1);
assert.equal(Object.fromEntries(report.tables[0].rows)["Pendiente según registros"],"$980.00");
(async()=>{
 const pdf=await api.eliteQuarterPDF(report);
 const text=await pdf.text();
 assert(!/PRIVATE_|UNASSIGNED|dayana|rodrigo|example.invalid/i.test(text));
 assert(text.includes("980.00")&&text.includes("09/01/2027"));
 if(process.env.WEEK_PDF)fs.writeFileSync(process.env.WEEK_PDF,Buffer.from(await pdf.arrayBuffer()));
 console.log("OK: cross-year, 6 weeks, Saturday, live, pauses, multiple slots, overtime, balances and private PDF");
})().catch(e=>{console.error(e);process.exitCode=1});
// Exercise the real income view with a fake signed-in profile, local storage and a ticking clock.
{
  const nodes=new Map(),doc=()=>({children:[],textContent:"",append(x){this.children.push(x)},replaceChildren(){this.children=[]},setAttribute(){},style:{}});
  const document={createElement:doc,getElementById(id){if(!nodes.has(id))nodes.set(id,doc());return nodes.get(id)},addEventListener(){},removeEventListener(){}};
  const window=document,navigator={onLine:true},currentUser=person;
  let tick,now=live.inicio_ms+7200000;
  const Date=class extends global.Date{constructor(...args){super(...(args.length?args:[now]))}static now(){return now}};
  const jobSources=new Map([[1,new Map([["x",live]])],[2,new Map()],[3,new Map()]]);
  const setInterval=fn=>{tick=fn;return 1},clearInterval=()=>{};
  const db={collection(name){assert.equal(name,"usuarios");return {doc(id){assert.equal(id,person.id);return {onSnapshot(cb){cb({data:()=>person});return ()=>{}}}}}}};
  const prefs=new Map(),localStorage={getItem:k=>prefs.get(k),setItem:(k,v)=>prefs.set(k,v)};
  const ui=eval("(()=>{"+part(staff,"function calcularTiempoTrabajado(","return {start:eccStartIncome")+";return {start:eccStartIncome,stop:()=>eccStopIncome()}})()");
  ui.start(person);
  assert.equal(nodes.get("ei-pay").textContent,"••••");
  nodes.get("ei-eye").onclick();
  assert.equal(nodes.get("ei-pay").textContent,"$35.00");
  now+=1800000;tick();
  assert.equal(nodes.get("ei-pay").textContent,"$45.00");
  nodes.get("ei-eye").onclick();tick();
  assert(!nodes.get("ei-list").children.some(n=>n.textContent.includes("$")));
  ui.stop();ui.start(person);
  assert.equal(nodes.get("ei-pay").textContent,"••••");
  ui.stop();
  console.log("OK: employee-only profile, ticking earnings and privacy preference");
}
