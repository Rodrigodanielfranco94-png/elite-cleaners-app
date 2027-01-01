// Synthetic tests, no Firebase access.
const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync('admin.html','utf8');
function section(a,b){const i=html.indexOf(a),j=html.indexOf(b,i);assert(i>=0&&j>i);return html.slice(i,j)}
const state=new Function(section('function elitePaymentState(','function datosPagoServicio(')+section('  function smartState(','  window.opsStateClass=smartState;')+'return smartState')();
const cases=[
  [
    {
      "fecha": "2027-01-02",
      "estado_calendario": "no_seguro",
      "estado_pago": "pagado"
    },
    "no-seguro"
  ],
  [
    {
      "fecha": "2027-01-02",
      "estado_calendario": "pendiente"
    },
    "smart-confirmed"
  ],
  [
    {
      "fecha": "2026-12-31",
      "estado": "completado"
    },
    "smart-unpaid"
  ],
  [
    {
      "fecha": "2026-12-31",
      "estado": "completado",
      "estado_pago": "pagado"
    },
    "smart-paid"
  ],
  [
    {
      "fecha": "2027-01-02",
      "estado": "completado",
      "estado_calendario": "completado",
      "estado_pago": "pagado"
    },
    "no-seguro"
  ],
  [
    {
      "estado": "cancelado"
    },
    "smart-cancelled"
  ]
];
for(const [job,expected] of cases)assert.equal(state(job,'2027-01-01'),expected);
console.log('OK: calendar states and future payment guard');
