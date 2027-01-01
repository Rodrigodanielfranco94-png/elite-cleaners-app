/* Local NICO unread indicator shared by Command and its dedicated service worker.
   No client details, account identifiers, credentials or network requests are stored. */
(function(root){
  'use strict';
  const page=typeof document!=='undefined';
  const CACHE='elite-command-notices-v1';
  const base=new URL('./',root.location.href);
  const latestKey=new URL('nico-local-notice-latest',base).href;
  const readKey=new URL('nico-local-notice-read',base).href;
  let volatileLatest=null,volatileRead=null;
  let chain=Promise.resolve();
  async function read(key){
    try{const cache=await caches.open(CACHE);const entry=await cache.match(key);return entry?await entry.json():null;}
    catch(_){return key===latestKey?volatileLatest:volatileRead;}
  }
  async function write(key,value){
    if(key===latestKey)volatileLatest=value;else volatileRead=value;
    try{const cache=await caches.open(CACHE);await cache.put(key,new Response(JSON.stringify(value),{headers:{'Content-Type':'application/json'}}));}catch(_){}
  }
  function badge(on){
    try{const method=on?'setAppBadge':'clearAppBadge';if(typeof root.navigator[method]==='function')return Promise.resolve(on?root.navigator[method](1):root.navigator[method]()).catch(()=>{});}catch(_){}
    return Promise.resolve();
  }
  function classify(payload){
    const text=String(payload?.notification?.title||'')+' '+String(payload?.notification?.body||'');
    const category=/residencial|residential/i.test(text)?'residencial':/comercial|commercial/i.test(text)?'comercial':'';
    const test=/prueba|test/i.test(text);
    return test?'Aviso de prueba de NICO'+(category?' · '+category:''):category?'Nueva solicitud '+category:'Aviso de NICO';
  }
  async function refresh(){
    if(!page)return;
    const [latest,seen]=await Promise.all([read(latestKey),read(readKey)]);
    const unread=!!latest&&latest.id!==seen?.id;
    const bell=document.getElementById('nicoBell');
    if(bell){bell.classList.toggle('has-unread',unread);bell.setAttribute('aria-label',unread?'Notificaciones de NICO: aviso pendiente':'Notificaciones de NICO');}
    return {latest,unread};
  }
  function receive(payload){
    const operation=chain.then(async()=>{
      const item={id:root.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2),at:Date.now(),label:classify(payload)};
      await write(latestKey,item);
      await badge(true);
      if(page)await refresh();
      else if(root.clients){
        const windows=await root.clients.matchAll({type:'window',includeUncontrolled:true});
        for(const client of windows){
          try{if(new URL(client.url).pathname===new URL('empresa.html',base).pathname)client.postMessage({type:'elite-command:notice'});}catch(_){}
        }
      }
    });
    chain=operation.catch(()=>{});
    return chain;
  }
  async function open(){
    if(!page)return;
    const state=await refresh();
    const detail=document.getElementById('nicoNoticeState');
    if(!detail)return;
    if(state.latest){
      const when=new Date(state.latest.at).toLocaleString('es-US',{dateStyle:'short',timeStyle:'short'});
      detail.textContent=state.latest.label+' · '+when+(state.unread?' · Leído ahora.':' · Leído.');
      await write(readKey,{id:state.latest.id});
    }else detail.textContent='No hay avisos nuevos registrados en este dispositivo. Puedes revisar las solicitudes en la bandeja privada.';
    await badge(false);
    const after=await refresh();
    // A new push may arrive while the previous one is being marked read.
    if(after.unread)await badge(true);
  }
  root.EliteCommandNotices={receive,refresh,open};
  if(page){
    refresh().catch(()=>{});
    root.addEventListener('pageshow',()=>refresh().catch(()=>{}));
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh().catch(()=>{});});
    root.navigator.serviceWorker?.addEventListener('message',event=>{
      if(event.data?.type==='elite-command:notice')refresh().catch(()=>{});
    });
  }
})(self);
