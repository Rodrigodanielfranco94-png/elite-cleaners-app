(function(){
  'use strict';
  const COMMAND_ORIGIN='https://rodrigodanielfranco94-png.github.io';
  const EMBED_URL='https://script.google.com/macros/s/AKfycbz-pkO_r1UOn_7VjpiSJxbWsv3vlMczIDlfuQRagyW0oCGRY_Pnhp55HDRR8cABKEA4/exec?mode=command';
  const DIRECT_URL='https://script.google.com/macros/s/AKfycbxBll6ZeRpIo9bq4tK_CpqZufJvF9KilmgQNDzyFaPHo2zR132jtQQRkLluUif5Vqlf/exec';
  const LOGIN_URL='https://accounts.google.com/AccountChooser?Email=elitecleanerscompany%40gmail.com&continue='+encodeURIComponent(DIRECT_URL);
  const section=document.getElementById('website-leads');
  if(!section||section.querySelector('[data-elite-leads-panel]'))return;
  function make(tag,text){
    const el=document.createElement(tag);
    if(text)el.textContent=text;
    return el;
  }
  const wrapper=make('div');
  wrapper.dataset.eliteLeadsPanel='';
  wrapper.style.cssText='margin:14px 0 16px;padding:14px;border:1px solid #8c7754;border-radius:15px;background:#0a172b;min-width:0';
  const title=make('h3','NICO · Solicitudes de clientes');
  title.style.cssText='font-size:1.05rem;margin:0 0 10px;color:#f5d589';
  const copy=make('p','Consulta las solicitudes residenciales y comerciales, busca por nombre, teléfono o correo y recibe avisos de NICO mientras Command está abierto y conectado. Acceso exclusivo de la cuenta empresarial.');
  copy.style.cssText='font-size:.92rem;line-height:1.5;margin:0 0 12px;color:#dce5ee';
  const controls=make('div');
  controls.style.cssText='display:flex;align-items:center;gap:8px;flex-wrap:wrap';
  const open=make('button','Abrir bandeja y buscador');
  open.type='button';
  open.className='pill';
  open.style.cssText='min-height:44px;background:#f3d28e;color:#12213a;font-weight:700;max-width:100%';
  open.setAttribute('aria-expanded','false');
  const close=make('button','Ocultar bandeja');close.type='button';close.className='pill';close.hidden=true;close.style.minHeight='44px';
  const stop=make('button','Desactivar avisos aquí');stop.type='button';stop.className='pill';stop.hidden=true;stop.style.minHeight='44px';
  const test=make('button','Probar aviso de NICO');test.type='button';test.className='pill';test.hidden=true;test.style.minHeight='44px';
  const status=make('p','Los avisos se conectan al entrar a Command; abre la bandeja para revisar solicitudes.');
  status.setAttribute('role','status');
  status.style.cssText='font-size:.84rem;line-height:1.45;color:#c6d2e3;margin:10px 0 0';
  const fallback=make('a','Abrir acceso privado en Safari ↗');
  fallback.href=LOGIN_URL;fallback.target='_blank';fallback.rel='noopener noreferrer';fallback.className='pill';fallback.style.cssText='display:inline-flex;align-items:center;min-height:44px;max-width:100%';
  const host=make('div');host.style.cssText='margin-top:12px;width:100%;min-width:0';host.hidden=true;
  controls.append(open,close,stop,test,fallback);wrapper.append(title,copy,controls,status,host);
  const oldRow=section.querySelector('a[href="'+DIRECT_URL+'"]');
  if(oldRow){oldRow.href=LOGIN_URL;oldRow.textContent='Acceso privado alternativo ↗';}
  const insertBefore=oldRow&&oldRow.parentElement&&oldRow.parentElement.parentElement===section?oldRow.parentElement:null;
  section.insertBefore(wrapper,insertBefore);
  const toast=make('div');toast.hidden=true;toast.setAttribute('role','alert');
  toast.style.cssText='position:fixed;z-index:10000;left:12px;right:12px;top:calc(12px + env(safe-area-inset-top,0px));margin:0 auto;max-width:420px;box-sizing:border-box;padding:14px;border:1px solid #d8b568;border-radius:14px;background:#10263c;color:#fff;box-shadow:0 8px 28px #0006;overflow-wrap:anywhere';
  const toastTitle=make('strong','NICO · Solicitudes');toastTitle.style.cssText='color:#f5d589;display:block;margin-bottom:6px';
  const toastText=make('p');toastText.style.cssText='margin:0 0 10px;font-size:1rem;line-height:1.4;color:white';
  const toastActions=make('div');toastActions.style.cssText='display:flex;flex-wrap:wrap;gap:8px';
  const view=make('button','Ver solicitudes');view.type='button';view.className='pill';view.style.cssText='min-height:44px;background:#f3d28e;color:#12213a';
  const dismiss=make('button','Cerrar aviso');dismiss.type='button';dismiss.className='pill';dismiss.style.minHeight='44px';
  toastActions.append(view,dismiss);toast.append(toastTitle,toastText,toastActions);document.body.append(toast);
  let frame=null,sender=null,senderOrigin=null,nonce=null,timeout=0,ready=false,lastTotal=null,connected=false,optedOut=false;
  function notify(message,isTest=false){
    toastTitle.textContent=isTest?'NICO · Aviso de prueba':'NICO · Nueva solicitud';
    toastText.textContent=message;toast.hidden=false;
  }
  function hidePanel(){
    host.hidden=true;open.hidden=false;close.hidden=true;open.setAttribute('aria-expanded','false');
  }
  function showPanel(){
    host.hidden=false;open.hidden=true;close.hidden=false;open.setAttribute('aria-expanded','true');
  }
  dismiss.addEventListener('click',()=>{toast.hidden=true;});
  test.addEventListener('click',()=>{if(connected)notify('PRUEBA: así te avisará NICO cuando llegue una solicitud. No se creó ningún cliente.',true);});
  view.addEventListener('click',()=>{toast.hidden=true;if(typeof window.commandOpen==='function')window.commandOpen();else location.hash='#command';showPanel();if(wrapper.scrollIntoView)wrapper.scrollIntoView({block:'start'});});
  function isFromFrame(source){
    if(!source||!frame||!frame.contentWindow)return false;
    try{
      let current=source;
      for(let i=0;i<8;i++){
        if(current===frame.contentWindow)return true;
        if(!current.parent||current===current.parent)return false;
        current=current.parent;
      }
    }catch(_){return false;}
    return false;
  }
  function trustedOrigin(origin){
    try{
      const u=new URL(origin);
      return u.protocol==='https:'&&!u.port&&(u.hostname==='script.googleusercontent.com'||u.hostname.endsWith('-script.googleusercontent.com'));
    }catch(_){return false;}
  }
  function reset(){
    clearTimeout(timeout);timeout=0;ready=false;sender=null;senderOrigin=null;nonce=null;lastTotal=null;connected=false;
    if(frame){frame.remove();frame=null;}
    hidePanel();stop.hidden=true;test.hidden=true;toast.hidden=true;
    status.textContent='Avisos en esta sesión desconectados. Los avisos por correo siguen activos.';
  }
  function receive(event){
    if(!frame||!trustedOrigin(event.origin)||!isFromFrame(event.source))return;
    const data=event.data;
    if(!data||typeof data!=='object'||typeof data.nonce!=='string'||!/^[a-f0-9]{36}$/.test(data.nonce))return;
    if(data.type==='elite-leads:hello'){
      if(sender&&sender!==event.source)return;
      sender=event.source;senderOrigin=event.origin;nonce=data.nonce;
      sender.postMessage({type:'elite-leads:authorize',nonce},event.origin);
      status.textContent='Acceso integrado verificado; conectando con los formularios…';
    }else if(data.type==='elite-leads:ready'&&sender===event.source&&senderOrigin===event.origin&&nonce===data.nonce){
      ready=true;clearTimeout(timeout);
      status.textContent='Bandeja privada abierta. Comprobando avisos de NICO…';
    }else if(data.type==='elite-leads:inbox'&&ready&&sender===event.source&&senderOrigin===event.origin&&nonce===data.nonce){
      if(data.active!==true||!Number.isSafeInteger(data.total)||data.total<0){connected=false;test.hidden=true;status.textContent='No se pudo confirmar los avisos internos. Los avisos por correo no se modificaron.';return;}
      connected=true;test.hidden=false;
      if(lastTotal!==null&&data.total>lastTotal){const count=data.total-lastTotal;notify(count===1?'Llegó una nueva solicitud. Abre la bandeja para revisarla.':'Llegaron '+count+' nuevas solicitudes. Abre la bandeja para revisarlas.');}
      lastTotal=data.total;
      status.textContent='NICO conectado · '+data.total+' nueva(s) desde la activación · se actualiza aproximadamente cada minuto mientras Command esté abierto.';
    }
  }
  window.addEventListener('message',receive);
  function connect(show){
    if(frame){if(show)showPanel();return;}
    if(location.origin!==COMMAND_ORIGIN||window.top!==window){
      status.textContent='Este entorno no admite el acceso integrado. Usa el acceso privado alternativo.';
      return;
    }
    frame=make('iframe');frame.title='Elite Leads: bandeja privada de NICO y buscador';
    frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox');
    frame.setAttribute('referrerpolicy','strict-origin-when-cross-origin');
    frame.style.cssText='display:block;width:100%;height:clamp(620px,82vh,880px);border:1px solid #8995a3;border-radius:12px;background:#f4f6f8';
    status.textContent='Abriendo Elite Leads. Google puede solicitar iniciar sesión con la cuenta de Elite Cleaners.';
    if(show)showPanel();else hidePanel();stop.hidden=false;
    host.append(frame);frame.src=EMBED_URL;
    timeout=setTimeout(function(){
      if(!ready)status.textContent='Google no confirmó el acceso integrado. Abre el enlace privado en Safari con la cuenta empresarial; los avisos siguen activos.';
    },22000);
  }
  open.addEventListener('click',()=>{optedOut=false;connect(true);});
  close.addEventListener('click',hidePanel);
  stop.addEventListener('click',()=>{optedOut=true;reset();});
  const command=document.getElementById('command');
  if(command){
    function syncCommand(){
      if(!command.hidden&&location.hash==='#command'){if(!optedOut&&!frame)connect(false);}
      else if(frame)hidePanel();
    }
    window.addEventListener('hashchange',syncCommand);
    window.addEventListener('popstate',syncCommand);
    if(typeof MutationObserver==='function')new MutationObserver(syncCommand).observe(command,{attributes:true,attributeFilter:['hidden']});
    syncCommand();
  }
  window.addEventListener('pagehide',function(){if(frame)reset();});
})();
