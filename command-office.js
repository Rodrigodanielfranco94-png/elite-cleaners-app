/* Private virtual office. No Firestore access, no changes to other applications. */
(() => {
  'use strict';
  const ROOT = 'https://wfwojwnbtcpeaumudyjl.supabase.co';
  const API_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Indmd29qd25idGNwZWF1bXVkeWpsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk0ODIwMzIsImV4cCI6MjA5NTA1ODAzMn0.ln6meZvxfSZwtTSnF8PhI7B9tB0hCb6xPfg1_q6jgFE';
  const HTML_SHA = Object.freeze({'office.html':'9981561eaed7287b3d7c21539feabe9f115a6446d7aa36aa9ab469c53566b64d','office-v2.html':'6072e5c7a955017d98d43112b0712f8d6ab1558e7fd8f7ec99e126bc7c1d805e','office-v3.html':'75c80b554bdc4a875b87217ab36280cd4c3a6a7b8d61fd38af4f23ec5b19ee51','office-v4.html':'6b4f605e593eac728491c15db7b537202817aa06af5e2814c7c02bcfb3a8ade0','office-v5.html':'492417a80326b38156a1f3a765ec03b95a68fc8cfea54b25cd13dac1786a6e3b'});
  const htmlPath=path=>Object.prototype.hasOwnProperty.call(HTML_SHA,path);
  const PROTOCOL = 'elite-private-office/v1';
  const AUTHORIZED = new Set([
    'bc75629e1350c1918f6640564c539fb89489b4510eb982ae8c6d9da1646f9619',
    '65de486d12136f1f4bad1819db85dc6e243f6b9ce62cf7455b7bd93c033c6b03'
  ]);
  const digest = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), b=>b.toString(16).padStart(2,'0')).join('');
  const enc = new TextEncoder();
  const allowed = path => htmlPath(path) || /^(portraits|voices)\/[a-z0-9-]+\.(webp|jpg|jpeg|mp3)$/.test(path);
  let view, iframe, status, generation=0, active=null, savedOverflow='';
  let previousFocus, inertBefore=[];
  function makeView(){
    if(view)return;
    const style=document.createElement('style');
    style.textContent=`
#eliteOfficeView{position:fixed;inset:0;z-index:10000;display:flex;flex-direction:column;background:radial-gradient(ellipse at 50% 0,#142944 0%,#07101c 70%);color:#f1f5fc;overflow:hidden;overscroll-behavior:contain;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}
#eliteOfficeView[hidden]{display:none!important}
#eliteOfficeBar{display:flex;align-items:center;gap:12px;justify-content:space-between;padding:12px 16px;border-bottom:1px solid #8a7449;background:#0b172a;flex:none}
#eliteOfficeBar strong{font-size:17px;color:#ffe09a;text-align:center}
#eliteOfficeBack{min-height:44px;min-width:88px;padding:8px 14px;border-radius:24px;border:1px solid #465973;background:#14263b;color:#fff;font-size:15px;font-family:inherit}
#eliteOfficeStatus{margin:20px 16px;color:#cdd9e9;line-height:1.5;flex:none;font-size:16px}
#eliteOfficeFrame{border:0;width:100%;min-height:0;flex:1;background:#07101c}
#eliteOfficeFrame[hidden]{display:none!important}
`;
    document.head.append(style);
    view=document.createElement('section');view.id='eliteOfficeView';view.hidden=true;view.setAttribute('role','dialog');view.setAttribute('aria-modal','true');view.setAttribute('aria-label','Oficinas virtuales');
    view.innerHTML='<header id="eliteOfficeBar"><button type="button" id="eliteOfficeBack">‹ Inicio</button><strong>Oficinas virtuales</strong><span aria-hidden="true" style="width:40px"></span></header><p id="eliteOfficeStatus" role="status"></p>';
    document.body.append(view);
    status=view.querySelector('#eliteOfficeStatus');
    view.querySelector('#eliteOfficeBack').addEventListener('click',close);
  }
  function close(){
    generation++;
    if(active){active.abort.abort();active.cache.clear();active=null}
    if(iframe){iframe.remove();iframe=null}
    if(view&&!view.hidden){
      view.hidden=true;document.body.style.overflow=savedOverflow;
      for(const [el,wasInert] of inertBefore)el.inert=wasInert;inertBefore=[];
      previousFocus?.focus?.({preventScroll:true});
    }
  }
  async function readFile(path,session){
    if(!allowed(path)||active!==session)throw Error('Archivo no permitido');
    if(session.cache.has(path))return session.cache.get(path);
    const promise=(async()=>{
      const result=await auth.getSession();
      const s=result.data?.session;
      if(result.error||!s?.access_token||s.user?.id!==session.uid||active!==session)throw Error('Sesión expirada');
      const url=new URL(ROOT+'/rest/v1/elite_virtual_office_files');
      url.searchParams.set('select','mime,body,sha256');
      url.searchParams.set('path','eq.'+path);
      const res=await fetch(url,{headers:{apikey:API_KEY,Authorization:'Bearer '+s.access_token,Accept:'application/json'},cache:'no-store',signal:session.abort.signal});
      if(!res.ok)throw Error('No se pudo acceder al archivo privado');
      const rows=await res.json();
      const row=Array.isArray(rows)&&rows.length===1?rows[0]:null;
      const mime=htmlPath(path)?'text/html':path.endsWith('.mp3')?'audio/mpeg':path.endsWith('.webp')?'image/webp':'image/jpeg';
      if(!row||row.mime!==mime||typeof row.body!=='string'||row.body.length>1100000||!/^[A-Za-z0-9+/=]+$/.test(row.body)||!/^[0-9a-f]{64}$/.test(row.sha256))throw Error('Archivo privado no disponible');
      const bytes=Uint8Array.from(atob(row.body),c=>c.charCodeAt(0));
      if(await digest(bytes)!==row.sha256||(htmlPath(path)&&row.sha256!==HTML_SHA[path]))throw Error('No se pudo verificar el archivo');
      return {mime,body:row.body,bytes};
    })();
    session.cache.set(path,promise);
    promise.catch(()=>{if(session.cache.get(path)===promise)session.cache.delete(path)});
    return promise;
  }
  // Fixed read-only projection of the private office registry; no Firebase access.
  const taskAgents=new Set(['nico','kenji','gabriel','sofia','lucas','valentina','emma','isabella','mateo','leonardo','lucia','victoria','sebastian','camila','natalia','andres','daniela']);
  const taskStates=new Set(['pendiente','bloqueada','seguimiento','verificada']);
  const taskFields=['task_key','agent_id','title','state','source','evidence','next_step','observed_at'];
  function isTaskRow(r){return r&&typeof r.task_key==='string'&&/^[a-z0-9-]{1,40}$/.test(r.task_key)&&taskAgents.has(r.agent_id)&&taskStates.has(r.state)&&['title','source','evidence','next_step'].every(k=>typeof r[k]==='string'&&r[k].length>=1&&r[k].length<=700)&&typeof r.observed_at==='string'&&r.observed_at.length<=60&&Number.isFinite(Date.parse(r.observed_at))}
  async function readTasks(session,frame){
    const send=(packet)=>{if(active===session&&iframe===frame)frame.contentWindow.postMessage({protocol:PROTOCOL,channel:session.channel,type:'tasks',...packet},'*')};
    if(session.taskPending)return;
    if(Date.now()-(session.taskLastRead||0)<60000){send(session.taskPacket||{status:'error'});return}
    session.taskPending=true;session.taskLastRead=Date.now();
    let packet={status:'error'};
    try{
      const result=await auth.getSession();const s=result.data?.session;
      if(result.error||!s?.access_token||s.user?.id!==session.uid||active!==session)throw Error('Sesión expirada');
      const url=new URL(ROOT+'/rest/v1/elite_office_tasks');
      url.searchParams.set('select',taskFields.join(','));
      url.searchParams.set('order','agent_id.asc,task_key.asc');url.searchParams.set('limit','41');
      const res=await fetch(url,{method:'GET',headers:{apikey:API_KEY,Authorization:'Bearer '+s.access_token,Accept:'application/json'},cache:'no-store',signal:session.abort.signal});
      if(!res.ok)throw Error('Acceso denegado');
      const rows=await res.json();
      if(!Array.isArray(rows)||!rows.length||rows.length>40||!rows.every(isTaskRow)||new Set(rows.map(r=>r.task_key)).size!==rows.length)throw Error('Registro inválido');
      packet={status:'verified',rows:rows.map(r=>Object.fromEntries(taskFields.map(k=>[k,r[k]])))};
    }catch{}
    session.taskPending=false;session.taskPacket=packet;send(packet);
  }
  async function open(preferred='office-v5.html'){
    makeView();close();const attempt=++generation;previousFocus=document.activeElement;
    savedOverflow=document.body.style.overflow;document.body.style.overflow='hidden';
    inertBefore=Array.from(document.querySelectorAll('main'),el=>[el,el.inert]);for(const [el] of inertBefore)el.inert=true;
    view.hidden=false;status.hidden=false;status.textContent='Verificando tu cuenta de Elite Command…';
    view.querySelector('#eliteOfficeBack').focus();
    try{
      if(typeof auth==='undefined'||!auth){status.textContent='El acceso todavía no está listo. Vuelve a Inicio y abre Elite Command con conexión.';return}
      const {data,error}=await auth.getUser();
      if(attempt!==generation)return;
      if(error||!data?.user?.email){
        status.textContent='Inicia sesión con tu cuenta de Elite Admin para entrar a la oficina.';
        const b=document.createElement('button');b.className='pill';b.type='button';b.textContent='Iniciar sesión';b.addEventListener('click',()=>{close();login()});status.append(document.createElement('br'),b);return;
      }
      if(!AUTHORIZED.has(await digest(enc.encode(data.user.email.toLowerCase())))){status.textContent='Oficina privada: acceso reservado a las cuentas autorizadas.';return}
      if(attempt!==generation)return;
      const session={uid:data.user.id,channel:crypto.randomUUID(),abort:new AbortController(),cache:new Map()};
      active=session;status.textContent='Cargando la oficina privada…';
      const versions=['office-v5.html','office-v4.html','office-v3.html','office-v2.html','office.html'];let index=versions.indexOf(preferred);if(index<0)throw Error('Versión inválida');let file;while(index<versions.length&&active===session){try{file=await readFile(versions[index],session);break}catch(error){if(index===versions.length-1||active!==session)throw error;index++}}if(!file)return;
      if(attempt!==generation||active!==session)return;
      const html=new TextDecoder().decode(file.bytes);
      if(!html.includes('__OFFICE_CHANNEL__')||!html.includes('__OFFICE_PARENT__'))throw Error('Versión inválida');
      iframe=document.createElement('iframe');iframe.id='eliteOfficeFrame';iframe.title='Sede digital de Elite Command';iframe.setAttribute('sandbox','allow-scripts');iframe.setAttribute('referrerpolicy','no-referrer');iframe.hidden=true;
      view.append(iframe);
      iframe.srcdoc=html.replace('__OFFICE_CHANNEL__',session.channel).replace('__OFFICE_PARENT__',location.origin);
      setTimeout(()=>{if(active===session&&iframe?.hidden){status.hidden=false;status.textContent='La oficina tardó demasiado en abrir. Vuelve a Inicio e inténtalo otra vez.';if(index<versions.length-1){const b=document.createElement('button');b.type='button';b.className='pill';b.textContent='Abrir versión anterior';b.addEventListener('click',()=>open(versions[index+1]));status.append(document.createElement('br'),b)}}},20000);
    }catch(e){if(attempt===generation){status.hidden=false;status.textContent='No se pudo abrir la oficina privada. Revisa la conexión y vuelve a intentarlo desde Inicio.'}}
  }
  window.addEventListener('message',async e=>{
    const session=active,frame=iframe,d=e.data;
    if(!session||!frame||e.source!==frame.contentWindow||e.origin!=='null'||d?.protocol!==PROTOCOL||d?.channel!==session.channel)return;
    if(d.type==='ready'){status.hidden=true;frame.hidden=false;return}
    if(d.type==='get-tasks'){await readTasks(session,frame);return}
    if(d.type!=='get-media'||typeof d.path!=='string'||htmlPath(d.path)||!allowed(d.path))return;
    let url=null;try{const f=await readFile(d.path,session);url='data:'+f.mime+';base64,'+f.body}catch{}
    if(active===session&&iframe===frame)frame.contentWindow.postMessage({protocol:PROTOCOL,channel:session.channel,type:'media',path:d.path,url},'*');
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&view&&!view.hidden)close()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)close()});
  window.EliteVirtualOffice=Object.freeze({open:()=>open(),close});
})();
