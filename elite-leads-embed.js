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
  const copy=make('p','Consulta las solicitudes residenciales y comerciales, busca por nombre, teléfono o correo y revisa las nuevas entradas de NICO. Acceso exclusivo de la cuenta empresarial.');
  copy.style.cssText='font-size:.92rem;line-height:1.5;margin:0 0 12px;color:#dce5ee';
  const controls=make('div');
  controls.style.cssText='display:flex;align-items:center;gap:8px;flex-wrap:wrap';
  const open=make('button','Abrir bandeja y buscador');
  open.type='button';
  open.className='pill';
  open.style.cssText='min-height:44px;background:#f3d28e;color:#12213a;font-weight:700;max-width:100%';
  open.setAttribute('aria-expanded','false');
  const close=make('button','Cerrar bandeja');close.type='button';close.className='pill';close.hidden=true;close.style.minHeight='44px';
  const status=make('p','No se cargan datos hasta que abras el panel.');
  status.setAttribute('role','status');
  status.style.cssText='font-size:.84rem;line-height:1.45;color:#c6d2e3;margin:10px 0 0';
  const fallback=make('a','Abrir acceso privado en Safari ↗');
  fallback.href=LOGIN_URL;fallback.target='_blank';fallback.rel='noopener noreferrer';fallback.className='pill';fallback.style.cssText='display:inline-flex;align-items:center;min-height:44px;max-width:100%';
  const host=make('div');host.style.cssText='margin-top:12px;width:100%;min-width:0';host.hidden=true;
  controls.append(open,close,fallback);wrapper.append(title,copy,controls,status,host);
  const oldRow=section.querySelector('a[href="'+DIRECT_URL+'"]');
  if(oldRow){oldRow.href=LOGIN_URL;oldRow.textContent='Acceso privado alternativo ↗';}
  const insertBefore=oldRow&&oldRow.parentElement&&oldRow.parentElement.parentElement===section?oldRow.parentElement:null;
  section.insertBefore(wrapper,insertBefore);
  let frame=null,sender=null,nonce=null,timeout=0,ready=false;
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
    clearTimeout(timeout);timeout=0;ready=false;sender=null;nonce=null;
    if(frame){frame.remove();frame=null;}
    host.hidden=true;open.hidden=false;close.hidden=true;open.setAttribute('aria-expanded','false');
    status.textContent='Bandeja cerrada. Los avisos por correo siguen activos.';
  }
  function receive(event){
    if(!frame||!trustedOrigin(event.origin)||!isFromFrame(event.source))return;
    const data=event.data;
    if(!data||typeof data!=='object'||typeof data.nonce!=='string'||!/^[a-f0-9]{36}$/.test(data.nonce))return;
    if(data.type==='elite-leads:hello'){
      if(sender&&sender!==event.source)return;
      sender=event.source;nonce=data.nonce;
      sender.postMessage({type:'elite-leads:authorize',nonce},event.origin);
      status.textContent='Acceso integrado verificado; conectando con los formularios…';
    }else if(data.type==='elite-leads:ready'&&sender===event.source&&nonce===data.nonce){
      ready=true;clearTimeout(timeout);
      status.textContent='Bandeja privada abierta. Consulta y busca aquí sin salir de Command.';
    }
  }
  window.addEventListener('message',receive);
  open.addEventListener('click',function(){
    if(frame)return;
    if(location.origin!==COMMAND_ORIGIN||window.top!==window){
      status.textContent='Este entorno no admite el acceso integrado. Usa el acceso privado alternativo.';
      return;
    }
    frame=make('iframe');frame.title='Elite Leads: bandeja privada de NICO y buscador';
    frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox');
    frame.setAttribute('referrerpolicy','strict-origin-when-cross-origin');
    frame.style.cssText='display:block;width:100%;height:clamp(620px,82vh,880px);border:1px solid #8995a3;border-radius:12px;background:#f4f6f8';
    status.textContent='Abriendo Elite Leads. Google puede solicitar iniciar sesión con la cuenta de Elite Cleaners.';
    open.hidden=true;close.hidden=false;open.setAttribute('aria-expanded','true');host.hidden=false;
    host.append(frame);frame.src=EMBED_URL;
    timeout=setTimeout(function(){
      if(!ready)status.textContent='Google no confirmó el acceso integrado. Abre el enlace privado en Safari con la cuenta empresarial; los avisos siguen activos.';
    },22000);
  });
  close.addEventListener('click',reset);
  if(document.getElementById('command'))window.addEventListener('hashchange',function(){
    if(frame&&location.hash!=='#command')reset();
  });
  window.addEventListener('pagehide',function(){if(frame)reset();});
})();
