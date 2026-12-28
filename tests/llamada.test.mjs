import test from 'node:test'
import assert from 'node:assert/strict'
import {fechaCA,resumen} from '../assets/command/resumen.mjs'
import {handle} from '../supabase/functions/elite-nico/handler.mjs'
import {readFileSync as read} from 'node:fs'
test('Mismo cálculo en ambos extremos',()=>{
  assert.deepEqual(read('assets/command/resumen.mjs'),read('supabase/functions/elite-nico/resumen.mjs'))
})
test('Agenda, privacidad y centavos',()=>{
 const r=resumen(fechaCA(),[{cliente:'private',hora:'09:00',precio_total:'100.10',estado:'completado'},{precio_total:25.20,hora:'private'},{precio_total:null},{estado:'cancelado',precio_total:900}])
 assert.equal(r.previstosUSD,125.3)
 assert.equal(r.pendientes,2)
 assert.equal(r.completados,1)
 assert.equal(r.sinPrecio,1)
 assert.ok(!JSON.stringify(r).includes('private'))
 assert.throws(()=>resumen('2000-01-01',[]))
 assert.equal(resumen(fechaCA(),[]).servicios,0)
})
test('No se abre Runway sin una cuenta autorizada',async()=>{
 for(const [authorization,code] of [['',401],['Bearer test',403]]){
  const req=new Request('https://example.org',{method:'POST',headers:{authorization}})
  const r=await handle(req,()=>'',async url=>{
    assert.equal(url,'/auth/v1/user')
    return Response.json({email:'test@example.org',email_confirmed_at:'ok'})
  })
  assert.equal(r.status,code)
 }
})
