// Run from repository root with node tests/nico-receipts.cjs
const assert=require('node:assert/strict');
const html=require('node:fs').readFileSync('admin.html','utf8');
const part=(start,end)=>{const i=html.indexOf(start),j=html.indexOf(end,i);assert(i>=0&&j>i);return html.slice(i,j)};
const rows=new Map();
function snapshot(ref){
  const data=rows.get(ref.key);
  return {ref,id:ref.id,exists:!!data,data:()=>data};
}
const db={
  collection(name){return {
    doc(id){return {key:name+'/'+id,id,get(){return snapshot(this)}}},
    where(field,_,value){return {get:()=>({docs:[...rows].filter(([k,v])=>k.startsWith(name+'/')&&v[field]===value).map(([k])=>snapshot(this.doc(k.split('/')[1])))})}}
  }},
  async runTransaction(fn){
    const writes=new Map();
    function set(ref,data,opts){writes.set(ref.key,{...opts?.merge&&(writes.get(ref.key)||rows.get(ref.key)),...data})}
    const result=await fn({get(ref){assert.equal(writes.size,0);return snapshot(ref)},set,update:(ref,data)=>set(ref,data,{merge:true})});
    for(const [k,v] of writes)rows.set(k,v);
    return result;
  }
};
const archive=db.collection('archive'),ledger=db.collection('ledger');
const firebase={firestore:{FieldValue:{serverTimestamp:()=>1}}};
const archiveOnly={checked:false},root={isConnected:true},cents=x=>Math.round(x*100);
const selected={fileKey:'fake',url:'fixture',store:'Walmart',catalog:[],inventory:[
  {id:'soap',nombre:'Jabon',codigo_barras:'123456789012',cantidad:4}
],requests:[1,3].map((cantidad,id)=>({id:String(id),producto_nombre:'Jabon',codigo_barras:'123456789012',cantidad}))};
for(const r of selected.requests)rows.set('solicitudes_inventario/'+r.id,r);
rows.set('inventario/soap',selected.inventory[0]);
class Element {
  children=[]; style={};
  append(...children){this.children.push(...children)}
  replaceChildren(){this.children=[]}
  add(){} setAttribute(){}
}
const Option=Element,document={createElement:()=>new Element()},productsBox=new Element();
const fields={store:{value:'Walmart'},day:{value:'2026-12-29'},amount:{value:'6.50'},note:{}};
const manual=()=>{};
const clearChoices=()=>{},message={};
const sheets={};
const XLSX={utils:{book_new:()=>({}),aoa_to_sheet:data=>({data}),book_append_sheet:(_,sheet,key)=>sheets[key]=sheet.data},write:()=>[]};
const api=eval('(()=>{'+part('function eliteUPC','function eliteReceiptArchive')+
  part('function showProducts(draft)','async function loadProducts(draft)')+
  part('async function saveReceipt(draft,data)','const scanInfo=get(')+
  'return {eliteAmazonItems,eliteAmazonFields,eliteUPC,eliteReceiptCode,eliteCategory,eliteQuarterReport,eliteQuarterPDF,eliteReceiptExcel,eliteNicoMemory,showProducts,eliteReadReceiptText,eliteReceiptGroups,eliteNicoCheck,eliteNicoPreview,saveReceipt}})()');
const day='2026-12-29';
const ticket='Walmart\n12/29/2026\nJABON 123456789012 3.00 X\nJABON 123456789012 3.00 X\nSUBTOTAL 6.00\nTAX 0.50\nTOTAL 6.50';
const info=api.eliteReadReceiptText(ticket,95,day);
assert.equal(info.auto,true);
function parse(text){return api.eliteReceiptGroups(selected.requests,text,day,selected)}
const plan=parse(ticket);
assert.equal(api.eliteNicoCheck(plan,info.stats,info.amount),'');
assert.match(api.eliteNicoCheck(parse(ticket.replace(/JABON.*\n/,'')),info.stats,6.50),/3.00 de \$6.00/);
assert.match(api.eliteNicoCheck(plan,info.stats,7),/impuestos/);
assert.match(api.eliteNicoCheck(plan,{},6.50),/subtotal/);
assert.equal(parse(ticket+'\nREFUND').review,true);
Object.assign(selected,{text:ticket,stats:info.stats,recognized:plan.recognized,plans:plan.all.map(p=>({...p,input:{value:p.units}}))});
assert.match(api.eliteNicoPreview(selected.plans),/Stock \+2 .*completas 1 .*Parciales 1/);
assert.equal(api.showProducts({...selected,text:ticket.replace(/JABON.*\n/,'')}),true);
assert.match(productsBox.children[2].textContent,/3.00 de \$6.00/);
assert.equal(api.showProducts(selected),false);
assert.match(productsBox.children[2].textContent,/Stock \+2/);
selected.plans[0].input.value='1';
selected.plans[0].input.oninput();
assert.match(productsBox.children[2].textContent,/Stock \+1/);
assert.equal(api.showProducts(selected),false);
const save=()=>api.saveReceipt(selected,{total:6.5,fecha:day,tienda:'Walmart'});
(async()=>{
  const request=rows.get('solicitudes_inventario/1');
  rows.set('solicitudes_inventario/1',{...request,cantidad:2});
  await assert.rejects(save,/request-changed/);
  assert.equal(rows.size,3);
  assert.equal(rows.get('inventario/soap').cantidad,4);
  rows.set('solicitudes_inventario/1',request);
  const result=await save();
  assert.equal(result.data.lectura_nico.reconocidos_centavos,600);
  assert.equal(rows.get('ledger/recibo_'+day+'_650').monto,6.5);
  assert.equal(rows.get('solicitudes_inventario/0').estado,'cerrada');
  assert.equal(rows.get('solicitudes_inventario/1').cantidad,2);
  const before=JSON.stringify([...rows]);
  assert.match((await save()).notice,/ya estaba archivada/);
  assert.equal(JSON.stringify([...rows]),before);
  assert.equal(rows.get('inventario/soap').cantidad,6);
  assert.equal(api.eliteUPC('123456789012'),'123456789012');
  assert.equal(api.eliteUPC('123456789013'),'');
  assert.throws(()=>api.eliteReceiptCode('https://invalid.invalid/'));
  assert.equal(api.eliteReceiptCode(' ABC 123 '),'ABC123');
  assert.equal(api.eliteCategory('Fuel'),'Vehículo');
  assert.equal(api.eliteAmazonItems("2 of: Soap $3.00\nShipping $1.50\nGrand Total: $7.50"),"2 x Soap $3.00");
  assert.deepEqual(api.eliteAmazonFields('Order placed: December 28, 2026 Order 123-1234567-1234567 Grand Total: $1,203.50'),
    {order:'123-1234567-1234567',day:'2026-12-28',amount:'1203.50'});
  selected.text='Walmart\nXYZ CLEAN 444444444444 9.00 X';
  selected.fileKey='other';
  selected.url='https://example.invalid/test.jpg';
  selected.requests=[];
  selected.memory=new Map();
  api.showProducts(selected);
  const card=productsBox.children.find(e=>e.children.some(c=>c.placeholder==='UPC o EAN del envase'));
  const upc=card.children.find(c=>c.placeholder==='UPC o EAN del envase');
  upc.value='123456789012';upc.oninput();
  assert.equal(selected.plans[0].target.stockId,'soap');
  const purchase=()=>api.saveReceipt(selected,{total:9,fecha:'2026-12-28',tienda:'Walmart',categoria:'Lavandería',referencia:'TEST1234'});
  const learned=await purchase();
  assert.equal(learned.data.nico_vinculos.length,2);
  selected.memory=api.eliteNicoMemory([{data:()=>learned.data}]);
  assert.equal(parse(selected.text).all[0].learned,true);
  selected.fileKey='differentPhoto';
  const saved=JSON.stringify([...rows]);
  assert.match((await purchase()).notice,/referencia/);
  assert.equal(JSON.stringify([...rows]),saved);
  assert.equal(rows.get('inventario/soap').cantidad,7);
  const expense={id:'second',data:()=>rows.get('ledger/recibo_2026-12-28_900')};
  const report=api.eliteQuarterReport('2026-T4',[{docs:[]},{docs:[]},{docs:[expense]},{docs:[]}]);
  assert.equal(report.expenses,900);
  api.eliteReceiptExcel(report);
  assert.deepEqual(sheets['Categorías'][1],['Lavandería',9]);
  assert.equal(sheets.Gastos[1][3],9);
  assert.equal(sheets.Recibos[1][3],1);
  const pdf=await api.eliteQuarterPDF({...report,rows:[]},null,()=>{});
  assert.match(await pdf.text(),/Lavander/);
  if(process.env.PDF_TEST)require('node:fs').writeFileSync(process.env.PDF_TEST,Buffer.from(await pdf.arrayBuffer()));
  console.log('OK: UPC learning, second photo, Amazon, categories, PDF and Excel sheets');
  console.log('OK: OCR text, reconciliation, preview, rollback, expense, stock, requests and retry');
})().catch(err=>{console.error(err);process.exitCode=1});

