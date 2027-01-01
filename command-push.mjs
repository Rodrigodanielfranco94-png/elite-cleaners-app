import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
import { getMessaging, getToken, deleteToken, isSupported, onMessage } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-messaging.js';
import { CONFIG, VAPID_KEY, PRIVATE_URL } from './command-push-config.mjs';
const ORIGIN='https://rodrigodanielfranco94-png.github.io';
const section=document.getElementById('website-leads');
if(section&&location.origin===ORIGIN&&!section.querySelector('[data-command-push]')){
  const make=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e;};
  const box=make('div');box.dataset.commandPush='';box.style.cssText='margin:14px 0;padding:14px;border:1px solid #8c7754;border-radius:15px;background:#0a172b;color:#dce5ee;min-width:0';
  const title=make('h3','NICO · Notificaciones en tu iPhone');title.style.cssText='color:#f5d589;font-size:1.03rem;margin:0 0 8px';
  const desc=make('p','Recibe avisos aunque Elite Command esté cerrado. No se muestran datos privados de clientes en la pantalla bloqueada.');
  desc.style.cssText='font-size:.9rem;line-height:1.45;margin:0 0 10px';
  const status=make('p','Conecta tu dispositivo para activar los avisos.');status.setAttribute('role','status');status.style.cssText='font-size:.86rem;line-height:1.45;overflow-wrap:anywhere;margin:10px 0 0';
  const controls=make('div');controls.style.cssText='display:flex;flex-wrap:wrap;gap:8px';
  function button(label){const b=make('button',label);b.type='button';b.className='pill';b.style.cssText='min-height:44px;white-space:normal;max-width:100%';return b;}
  const connect=button('Conectar dispositivo'),activate=button('Activar notificaciones'),remove=button('Desactivar en este dispositivo'),testR=button('Prueba residencial (12 s)'),testC=button('Prueba comercial (12 s)');
  const instructions=make('p','En iPhone, abre Elite Command en Safari, toca Compartir → Añadir a pantalla de inicio. Después abre el icono y vuelve a esta sección.');
  instructions.style.cssText='font-size:.88rem;line-height:1.5;margin:10px 0 0';
  activate.hidden=remove.hidden=testR.hidden=testC.hidden=true;
  controls.append(connect,activate,testR,testC,remove);box.append(title,desc,controls,status,instructions);section.append(box);
  const iOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  const installed=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
  instructions.hidden=!iOS||installed;
  const rand=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
  let id=null,registration=null,messaging=null,frame=null,sender=null,senderOrigin=null,nonce=null,ready=false,registered=false,waiting=null,timeout=null,busy=false;
  function deviceId(){if(!id){try{id=localStorage.getItem('eliteCommandPushDeviceV1');if(!/^[a-f0-9]{32}$/.test(id||'')){id=rand();localStorage.setItem('eliteCommandPushDeviceV1',id);}}catch(_){throw Error('No se puede guardar el identificador del dispositivo.');}}return id;}
  function message(s){status.textContent=s;}
  function state(on){
    registered=on;activate.hidden=!ready||on;remove.hidden=!ready||!on;testR.hidden=testC.hidden=!ready||!on;
  }
  function trusted(origin){try{const u=new URL(origin);return u.protocol==='https:'&&!u.port&&(u.hostname==='script.googleusercontent.com'||u.hostname.endsWith('-script.googleusercontent.com'));}catch(_){return false;}}
  function childOf(source){try{let w=source;for(let i=0;i<8&&w;i++){if(w===frame?.contentWindow)return true;if(w===w.parent)return false;w=w.parent;}}catch(_){}return false;}
  function rpc(action,extra={}){
    if(!ready||!sender||waiting)return Promise.reject(Error('Conexión privada no disponible.'));
    return new Promise((resolve,reject)=>{
      const requestId=rand();const timer=setTimeout(()=>{waiting=null;reject(Error('Tiempo de espera agotado.'));},35000);
      waiting={requestId,timer,resolve,reject};
      sender.postMessage({type:'elite-push:rpc',nonce,requestId,action,id:deviceId(),...extra},senderOrigin);
    });
  }
  async function check(){
    try{
      const r=await rpc('status');
      if(r.registered===true&&Notification.permission==='granted'){
        const token=await getToken(messaging,{vapidKey:VAPID_KEY,serviceWorkerRegistration:registration});
        if(token)await rpc('register',{token});
      }
      state(r.registered===true&&Notification.permission==='granted');
      if(r.registered===true&&!registered){remove.hidden=false;message('El dispositivo está registrado, pero los permisos están desactivados. Activa las notificaciones o desvincúlalo.');}
      else message(registered?'Dispositivo registrado. Envía una prueba para comprobar la recepción.':'Cuenta privada verificada. Toca Activar notificaciones.');
    }
    catch(_){message('No se pudo consultar el registro privado. Vuelve a conectar.');}
  }
  window.addEventListener('message',e=>{
    const d=e.data;if(!frame||!trusted(e.origin)||!childOf(e.source)||!d||!/^([a-f0-9]{36})$/.test(d.nonce||''))return;
    if(d.type==='elite-push:hello'&&!ready&&!sender){sender=e.source;senderOrigin=e.origin;nonce=d.nonce;sender.postMessage({type:'elite-push:authorize',nonce},senderOrigin);}
    else if(sender===e.source&&senderOrigin===e.origin&&nonce===d.nonce){
      if(d.type==='elite-push:ready'&&!ready){ready=true;clearTimeout(timeout);connect.hidden=true;check();}
      else if(d.type==='elite-push:result'&&waiting&&d.requestId===waiting.requestId){const pending=waiting;waiting=null;clearTimeout(pending.timer);d.ok===true?pending.resolve(d.result):pending.reject(Error('La operación privada no se completó.'));}
    }
  });
  function cleanup(){
    clearTimeout(timeout);if(waiting){clearTimeout(waiting.timer);waiting.reject(Error('Conexión cerrada.'));waiting=null;}
    if(frame)frame.remove();frame=null;sender=null;senderOrigin=null;nonce=null;ready=false;connect.hidden=false;state(false);
  }
  async function setupWorker(){
    if(registration&&messaging)return;
    if(!(await isSupported()))throw Error('Este navegador no permite notificaciones Web Push.');
    const app=initializeApp(CONFIG,'elite-command-push');
    messaging=getMessaging(app);
    registration=await navigator.serviceWorker.register('./command-push-sw.js',{scope:'./empresa.html'});
    // Wait for the worker on the exact command scope; do not register another scope.
    if(!registration.active) await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('El servicio de notificaciones no está listo.')),15000))]);
    onMessage(messaging,payload=>{
      if(navigator.setAppBadge)navigator.setAppBadge(1).catch(()=>{});
      const n=payload.notification;
      if(n?.title&&n?.body&&Notification.permission==='granted')registration.showNotification(n.title,{body:n.body,data:{eliteCommand:true},tag:'elite-command-foreground-'+Date.now()}).catch(()=>{});
    });
  }
  connect.addEventListener('click',async()=>{
    if(busy)return;
    if(iOS&&!installed){message('Añade Elite Command a la pantalla de inicio del iPhone y ábrelo desde ese icono.');return;}
    if(!('Notification'in window)||!('serviceWorker'in navigator)||!('PushManager'in window)){message('Este navegador no admite las notificaciones necesarias.');return;}
    busy=true;connect.disabled=true;
    try{
      deviceId();await setupWorker();cleanup();
      frame=make('iframe');frame.hidden=true;frame.title='Autorización privada de notificaciones de NICO';
      frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox');
      frame.setAttribute('referrerpolicy','strict-origin-when-cross-origin');
      box.append(frame);frame.src=PRIVATE_URL;
      message('Verificando la sesión de Google de Elite Cleaners…');
      timeout=setTimeout(()=>{if(!ready){cleanup();message('No se pudo verificar la cuenta empresarial. Inicia sesión con la cuenta de Elite Cleaners y vuelve a conectar.');}},24000);
    }catch(e){message(e.message||'No se pudo preparar el dispositivo.');}
    finally{busy=false;connect.disabled=false;}
  });
  activate.addEventListener('click',async()=>{
    if(busy||!ready)return;
    // This call must happen directly from the user's tap, before any asynchronous operation.
    const permission=Notification.requestPermission();
    busy=true;activate.disabled=true;
    try{
      if(await permission!=='granted'){message('Notificaciones no autorizadas. Puedes permitirlas en Ajustes del iPhone.');return;}
      const token=await getToken(messaging,{vapidKey:VAPID_KEY,serviceWorkerRegistration:registration});
      if(!token)throw Error('No se recibió un registro de notificación.');
      const r=await rpc('register',{token});if(!r.registered)throw Error('No se confirmó el registro.');
      state(true);message('Listo: este dispositivo está vinculado. Envía una prueba y comprueba que aparezca con Command cerrado.');
    }catch(e){message(e.message||'No se pudo vincular este dispositivo.');}
    finally{busy=false;activate.disabled=false;}
  });
  async function test(category){
    if(busy||!registered)return;
    busy=true;testR.disabled=testC.disabled=true;
    try{message('Prueba programada en unos 12 segundos. Cierra Elite Command ahora.');const r=await rpc('test',{category});if(!r.accepted)throw Error('No se confirmó el envío.');message('Firebase aceptó la prueba '+(category==='residential'?'residencial':'comercial')+'. Comprueba la notificación del sistema.');}
    catch(e){message(e.message||'No se pudo enviar la prueba.');}
    finally{busy=false;testR.disabled=testC.disabled=false;}
  }
  testR.addEventListener('click',()=>test('residential'));testC.addEventListener('click',()=>test('commercial'));
  remove.addEventListener('click',async()=>{
    if(busy||!ready)return;busy=true;remove.disabled=true;
    try{await rpc('remove');state(false);try{await deleteToken(messaging);}catch(_){}message('Dispositivo desvinculado. El correo de NICO sigue activo.');}
    catch(e){message(e.message||'No se pudo desvincular.');}
    finally{busy=false;remove.disabled=false;}
  });
  // No notification permission prompt or device registration occurs automatically.
  if(navigator.clearAppBadge)navigator.clearAppBadge().catch(()=>{});
}
