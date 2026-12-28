import {resumen} from './resumen.mjs'
const el=id=>document.getElementById(id)
const dialog=el('ec-call'), status=el('ec-state'), start=el('ec-start'), mic=el('ec-mic')
el('ec-audio').hidden=true
const video=el('ec-video'), sound=el('ec-audio'), out=el('ec-report')
const money=n=>n.toLocaleString('es-US',{style:'currency',currency:'USD'})
let call,controller,watch,report
function panel(key){
  if(!report||!['resumen','agenda','previstos','pendientes'].includes(key))return
  for(const btn of dialog.querySelectorAll('[data-ec]'))btn.setAttribute('aria-pressed',String(btn.dataset.ec===key))
  out.replaceChildren()
  function line(label,value){
    const item=document.createElement('div'),b=document.createElement('b')
    b.textContent=value;item.append(label,b);out.append(item)
  }
  if(key==='resumen'){
    line('Servicios',report.servicios);line('Completados',report.completados);line('Por completar',report.pendientes)
  }
  if(key==='resumen'||key==='previstos'){
    line('Previsto · sin verificar cobro',money(report.previstosUSD))
    if(report.sinPrecio)line('Sin precio · total parcial',report.sinPrecio)
  }
  if(key!=='resumen'){
    const rows=report.agenda.filter(f=>key!=='pendientes'||!f.completado)
    if(!rows.length)line(key==='pendientes'?'Sin pendientes':'Sin servicios','')
    for(const f of rows)line((f.hora||'Sin hora')+' · '+(f.completado?'Listo':'Pendiente'),f.centavos===null?'Sin precio':money(f.centavos/100))
  }
  out.scrollTop=0
}
function stop(message='Llamada finalizada'){
  clearInterval(watch);controller?.abort();controller=null
  const previous=call;call=null;previous?.end().catch(()=>{})
  sound.hidden=true;video.srcObject=sound.srcObject=null;report=null
  out.replaceChildren();el('ec-data').hidden=video.hidden=true
  start.hidden=mic.disabled=false;mic.hidden=true;status.textContent=message
  el('ec-end').textContent='Cerrar'
}
el('ec-open').onclick=()=>{
  if(!connected)return login()
  status.textContent=live?'Usa créditos de Runway y comparte audio, horarios, estados e importes de hoy. Cámara apagada. Máximo 2 minutos.':'Esperando datos reales de Elite Admin. Volvé a abrir cuando se sincronice.'
  start.hidden=!live;dialog.showModal()
}
el('ec-end').onclick=()=>dialog.close()
dialog.addEventListener('close',()=>stop())
for(const btn of dialog.querySelectorAll('[data-ec]'))btn.onclick=()=>panel(btn.dataset.ec)
for(const event of ['pagehide','offline','popstate','elite-reset'])window.addEventListener(event,()=>{if(dialog.open){stop();dialog.close()}})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&call)stop('Llamada cerrada al salir de la app.')})
mic.onclick=async()=>{
  const c=call
  if(!c)return
  try{await c.mic.toggle();mic.textContent=c.mic.isEnabled?'Silenciar':'Activar micrófono'}
  catch{if(c===call)stop('Revisá el permiso del micrófono.')}
}
start.onclick=async()=>{
  if(controller||!live||!connected||day!==now())return stop('Esperá a que se sincronice Elite Admin.')
  controller=new AbortController()
  const {signal}=controller, owner=session, date=day
  const valid=()=>!signal.aborted&&owner===session&&connected&&live&&date===now()&&dialog.open
  start.hidden=true;el('ec-end').textContent='Cancelar'
  sound.hidden=true
  status.textContent='Comprobando el micrófono y la agenda…'
  try{
    const stream=await navigator.mediaDevices.getUserMedia({audio:true,video:false})
    stream.getTracks().forEach(t=>t.stop())
    if(!valid())throw Error()
    const [sdk,credentials,snap]=await Promise.all([
      import('./avatar-sdk.mjs'),auth.getSession(),
      firebase.firestore().collection('servicios').where('fecha','==',date).get({source:'server'})
    ])
    const token=credentials.data.session?.access_token
    if(!valid()||!token||snap.metadata.fromCache||snap.metadata.hasPendingWrites)throw Error()
    const filas=snap.docs.map(doc=>{
      const {hora,estado,precio_total}=doc.data()
      return {hora:String(hora||'').slice(0,12),estado:estado==='cancelado'||estado==='completado'?estado:'pendiente',precio_total}
    }).sort((a,b)=>a.hora.localeCompare(b.hora))
    report=resumen(date,filas)
    const stamp=new Date().toLocaleTimeString('es-US',{timeZone:'America/Los_Angeles',hour:'2-digit',minute:'2-digit'})
    const clean=report.agenda.map(f=>({hora:f.hora,estado:f.completado?'completado':'pendiente',precio_total:f.centavos===null?null:f.centavos/100}))
    status.textContent='Conectando con NICO…'
    const response=await fetch('https://wfwojwnbtcpeaumudyjl.supabase.co/functions/v1/elite-nico',{
      method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body:JSON.stringify({fecha:date,filas:clean}),signal:AbortSignal.any([signal,AbortSignal.timeout(60000)])
    })
    if(!valid())throw Error()
    if(!response.ok)return stop(({401:'Volvé a iniciar sesión.',403:'Acceso restringido a propietarios.',409:'Revisá el personaje NICO en Runway.',404:'Falta activar la función de llamadas.',503:'Falta configurar Runway.'})[response.status]||'No se pudo iniciar la llamada. Revisá Runway antes de reintentar.')
    const creds=await response.json()
    if(!valid())throw Error()
    const c=await sdk.connect({credentials:{sessionId:creds.sessionId,sessionKey:creds.sessionKey},audio:true,video:false})
    if(!valid()||document.hidden||['ended','error'].includes(c.state)){await c.end();throw Error()}
    call=c
    c.on('stateChanged',s=>{if(call===c&&['ended','error'].includes(s))stop('Llamada terminada.')})
    c.onClientEvent('mostrar_panel',args=>{if(call===c)panel(args.panel)})
    video.hidden=mic.hidden=el('ec-data').hidden=false
    c.streamTo(video);c.attachAudio(sound)
    sound.hidden=false
    mic.textContent=c.mic.isEnabled?'Silenciar':'Activar micrófono'
    el('ec-end').textContent='Colgar'
    panel('resumen')
    const begin=Date.now()
    function tick(){
      if(!valid()||Date.now()-begin>=120000)return stop()
      status.textContent='Corte de hoy · '+stamp+' California · '+Math.ceil(120-(Date.now()-begin)/1000)+' s'
    }
    watch=setInterval(tick,1000);tick()
  }catch(e){
    if(!signal.aborted)stop(e.name==='NotAllowedError'?'Permití el micrófono en Safari.':'No se pudo conectar. Verificá la agenda, internet y la configuración de Runway.')
  }
}
