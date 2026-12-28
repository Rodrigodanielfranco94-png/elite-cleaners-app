import { resumen } from './resumen.mjs'
const owners = new Set([
  'bc75629e1350c1918f6640564c539fb89489b4510eb982ae8c6d9da1646f9619',
  '65de486d12136f1f4bad1819db85dc6e243f6b9ce62cf7455b7bd93c033c6b03'
])
const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, content-type, apikey',
  'Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store'}
const reply=(status,body)=>Response.json(body,{status,headers})
export async function handle(request,env,send=fetch){
  if(request.method==='OPTIONS')return new Response(null,{headers})
  if(request.method!=='POST')return reply(405,{})
  const authorization=request.headers.get('authorization')
  if(!authorization?.startsWith('Bearer '))return reply(401,{})
  try{
    const u=await send(env('SUPABASE_URL')+'/auth/v1/user',{headers:{authorization,apikey:env('SUPABASE_ANON_KEY')},signal:AbortSignal.timeout(6000)})
    if(!u.ok)return reply(401,{})
    const user=await u.json()
    if(!user.email_confirmed_at||!user.email)return reply(403,{})
    const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(user.email.toLowerCase()))
    if(!owners.has(Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')))return reply(403,{})
    const key=env('RUNWAYML_API_SECRET')
    if(!key)return reply(503,{error:'config'})
    let report
    try{
      const raw=await request.text()
      if(raw.length>12000)return reply(413,{})
      const {fecha,filas}=JSON.parse(raw)
      report=resumen(fecha,filas)
    }catch{return reply(400,{error:'agenda'})}
    const api=async(path,body=undefined)=>{
      const r=await send('https://api.dev.runwayml.com/v1/'+path,{
        method:body?'POST':'GET',headers:{Authorization:'Bearer '+key,'X-Runway-Version':'2024-11-06','Content-Type':'application/json'},
        body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(10000)})
      if(!r.ok)throw Error('provider')
      return r.json()
    }
    let avatarId=env('NICO_AVATAR_ID')
    if(!avatarId){
      const matches=(await api('avatars')).data.filter(a=>a.name.trim().toUpperCase()==='NICO'&&a.status==='READY')
      if(matches.length!==1)return reply(409,{error:'avatar'})
      avatarId=matches[0].id
    }
    const {id}=await api('realtime_sessions',{
      model:'gwm1_avatars',avatar:{type:'custom',avatarId},maxDuration:120,
      startScript:'¡Hola! Soy Nico. Ya tengo la agenda de hoy. ¿Qué querés revisar?',
      personality:'Sos Nico, asistente interno de Elite Cleaners Company. Hablá en español latino con voseo y frases breves. Antes de explicar cifras usá mostrar_panel con resumen, agenda, previstos o pendientes según el tema. Usá solo este corte de hoy de California, tomado al inicio, sin cancelaciones. Los importes individuales están en centavos, dividí por 100 al hablar. Previstos son dólares de servicios programados, no cobros ni ganancia. Si hay precios faltantes, avisá que es parcial. Pendientes significa servicios sin completar, no deudas. No inventes clientes, pagos, gastos ni datos de otros días. Si falta información decilo. No podés realizar cambios. Datos: '+JSON.stringify(report),
      tools:[{type:'client_event',name:'mostrar_panel',description:'Mostrá el panel correspondiente a la pregunta antes de responder.',
        parameters:[{name:'panel',type:'string',description:'Sección del informe',enum:['resumen','agenda','previstos','pendientes'],required:true}]}]
    })
    if(!id)throw Error()
    for(let n=0;n<35;n++){
      await new Promise(resolve=>setTimeout(resolve,1000))
      const state=await api('realtime_sessions/'+encodeURIComponent(id))
      if(state.status==='READY'&&state.sessionKey)return reply(200,{sessionId:id,sessionKey:state.sessionKey})
      if(state.status!=='NOT_READY')break
    }
    return reply(504,{error:'timeout'})
  }catch{return reply(502,{error:'provider'})}
}
