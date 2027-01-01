import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
import { getMessaging, getToken, deleteToken, isSupported, onMessage } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-messaging.js';
import { CONFIG, VAPID_KEY, PRIVATE_URL } from './command-push-config.mjs';
function pairChecksum(s){let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return (h>>>0).toString(16).padStart(8,'0');}
function encodePairCode(id,token){if(!/^[a-f0-9]{32}$/.test(id)||typeof token!=='string'||token.length<40||token.length>2048||!/^[\x21-\x7E]+$/.test(token))throw Error('El registro de notificaciones no tiene el formato esperado.');const hex=Array.from(token,c=>c.charCodeAt(0).toString(16).padStart(2,'0')).join('');return 'nico2.'+id+'.'+hex+'.'+pairChecksum(id+'.'+hex);}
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
  // iOS Home Screen apps may block third-party Google cookies in embedded frames.
  // Pair directly inside the installed app, then complete registration in the owner-only Google page.
  const pairBox=make('div');pairBox.hidden=true;pairBox.style.cssText='margin-top:12px;padding-top:10px;border-top:1px solid #8c7754';
  const pairHelp=make('p','1. Copia el código privado. 2. Abre la vinculación segura y pégalo allí. 3. Pulsa Vincular mi dispositivo y haz las pruebas. No compartas el código por chat ni correo.');
  pairHelp.style.cssText='font-size:.9rem;line-height:1.45';
  const copyPair=button('Copiar código privado');
  const pairLink=make('a','Abrir vinculación segura ↗');pairLink.className='pill';pairLink.style.cssText='margin:8px 0;display:inline-flex;min-height:44px;align-items:center;white-space:normal';
  pairLink.href='https://accounts.google.com/AccountChooser?Email=elitecleanerscompany%40gmail.com&continue='+encodeURIComponent(PRIVATE_URL+'?mode=pair');
  pairLink.target='_blank';pairLink.rel='noopener noreferrer';
  const manualCode=make('textarea');manualCode.hidden=true;manualCode.readOnly=true;manualCode.spellcheck=false;manualCode.setAttribute('autocapitalize','off');manualCode.setAttribute('autocorrect','off');manualCode.setAttribute('aria-label','Código privado para copiar');manualCode.style.cssText='width:100%;font-size:16px;min-height:70px';
  pairBox.append(pairHelp,copyPair,manualCode,pairLink);box.append(pairBox);
  let pairCode='',pairCreated=0;
  const managePair=make('a','Administrar dispositivos / pruebas ↗');managePair.className='pill';managePair.href=pairLink.href;managePair.target='_blank';managePair.rel='noopener noreferrer';managePair.style.cssText='display:inline-flex;margin:10px 0 0;align-items:center;min-height:44px;white-space:normal';box.append(managePair);
  managePair.hidden=!iOS;
  copyPair.addEventListener('click',async()=>{
    if(!pairCode||Date.now()-pairCreated>1800000){message('El código caducó. Pulsa Conectar dispositivo para generar uno nuevo.');pairBox.hidden=true;return;}
    try{await navigator.clipboard.writeText(pairCode);manualCode.hidden=true;message('Código seguro copiado. Pulsa Abrir vinculación segura y pégalo allí sin escribirlo.');}
    catch(_){manualCode.value=pairCode;manualCode.hidden=false;manualCode.focus();manualCode.select();manualCode.setSelectionRange(0,pairCode.length);message('Mantén pulsado el código, selecciona Copiar y abre el enlace seguro.');}
  });
  async function preparePair(){
    if(busy)return;
    busy=true;connect.disabled=true;pairBox.hidden=true;message('Solicitando permiso de notificaciones al iPhone…');
    try{
      // Permission is requested synchronously from the real tap, before any asynchronous preparation.
      const permission=Notification.permission==='granted'?'granted':await Notification.requestPermission();
      if(permission!=='granted'){message('El iPhone no concedió el permiso. Revisa Ajustes → Notificaciones → Elite Command y vuelve a intentarlo.');return;}
      message('Preparando el servicio de notificaciones del iPhone…');deviceId();
      await withLimit(setupWorker(),25000,'El servicio de notificaciones no terminó de cargar.');
      message('Generando el registro privado de este dispositivo…');
      const token=await withLimit(getToken(messaging,{vapidKey:VAPID_KEY,serviceWorkerRegistration:registration}),30000,'Firebase no respondió a tiempo. Comprueba tu conexión e inténtalo otra vez.');
      if(!token)throw Error('No se recibió un registro de notificación.');
      pairCreated=Date.now();pairCode=encodePairCode(deviceId(),token);manualCode.value='';manualCode.hidden=true;pairBox.hidden=false;
      message('Permiso concedido. Código seguro listo (versión 4). Copia el código privado y completa la vinculación en la cuenta empresarial.');
    }catch(e){message('No se pudo preparar el dispositivo: '+(e.message||'Error desconocido.'));}
    finally{busy=false;connect.disabled=false;}
  }
  function withLimit(p,ms,err){let handle;return Promise.race([p,new Promise((_,reject)=>{handle=setTimeout(()=>reject(Error(err)),ms);})]).finally(()=>clearTimeout(handle));}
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
  let setupPromise=null, foregroundListening=false;
  async function setupWorker(existing){
    if(registration?.active&&messaging&&foregroundListening)return;
    if(setupPromise)return setupPromise;
    setupPromise=(async()=>{
      if(!(await isSupported()))throw Error('Este navegador no permite notificaciones Web Push.');
      if(!messaging) messaging=getMessaging(initializeApp(CONFIG,'elite-command-push'));
      registration=existing||await navigator.serviceWorker.register('./command-push-sw.js',{scope:'./empresa.html'});
      // Wait for the worker on the exact command scope; do not register another scope.
      if(!registration.active) await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('El servicio de notificaciones no está listo.')),15000))]);
      if(!registration.active)throw Error('El servicio de notificaciones aún no está activo.');
      if(!foregroundListening){
        onMessage(messaging,async payload=>{
          // Compatibility for older workers; the current worker directly handles known NICO pushes.
          const receipt=await window.EliteCommandNotices?.receive(payload).catch(()=>null);
          const n=window.EliteCommandNotices?.noticeContent(payload)||payload.notification;
          if(n?.title&&n?.body&&Notification.permission==='granted'){
            registration.showNotification(n.title,{body:n.body,data:{eliteCommand:true,receipt},tag:'nico-'+(receipt?.id||Date.now())}).catch(()=>{});
          }
        });
        foregroundListening=true;
      }
    })();
    try{await setupPromise;}finally{setupPromise=null;}
  }
  connect.addEventListener('click',async()=>{
    if(busy)return;
    if(iOS&&!installed){message('Añade Elite Command a la pantalla de inicio del iPhone y ábrelo desde ese icono.');return;}
    if(!('Notification'in window)||!('serviceWorker'in navigator)||!('PushManager'in window)){message('Este navegador no admite las notificaciones necesarias. Abre Elite Command desde su icono de la pantalla de inicio.');return;}
    if(iOS){preparePair();return;}
    busy=true;connect.disabled=true;message('Preparando conexión privada de NICO…');
    try{
      deviceId();await withLimit(setupWorker(),25000,'El servicio de notificaciones no terminó de cargar.');cleanup();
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
  // Observe an existing subscription only; never prompt, create, or re-register a device on load.
  async function resumeExisting(){
    if(!('Notification'in window)||!('serviceWorker'in navigator)||Notification.permission!=='granted')return;
    if(iOS&&!installed)return;
    try{
      const scope=new URL('./empresa.html',location.href).href;
      const reg=await navigator.serviceWorker.getRegistration(scope);
      if(!reg||reg.scope!==scope||!reg.active||!await reg.pushManager.getSubscription())return;
      await setupWorker(reg);
      if(iOS&&!busy&&!pairCode){
        connect.textContent='Volver a vincular';
        message('Permiso concedido y suscripción local activa. Consulta el registro privado en Administrar dispositivos / pruebas. No necesitas volver a vincular si ya recibes avisos.');
      }
      reg.update().catch(()=>{});
    }catch(_){/* Keep the manual connection available. */}
  }
  resumeExisting();
}
