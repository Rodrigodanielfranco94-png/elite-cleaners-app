/* Local generic NICO receipts. No client details, credentials or network requests. */
(function(root){
  'use strict';
  const page=typeof document!=='undefined';
  const CACHE='elite-command-notices-v1';
  const base=new URL('./',root.location.href);
  const key=name=>new URL('nico-local-notice-'+name,base).href;
  const historyKey=key('history-v2'), seenKey=key('seen-v2');
  const legacyLatest=key('latest'), legacyRead=key('read');
  const labels=new Set(['Aviso de NICO','Aviso de prueba de NICO','Aviso de prueba de NICO · residencial','Aviso de prueba de NICO · comercial','Nueva solicitud residencial','Nueva solicitud comercial']);
  const memory=new Map();
  let chain=Promise.resolve();
  function safeItem(x){
    if(!x||typeof x.id!=='string'||!(/^[\w:.-]{1,160}$/.test(x.id))||!Number.isFinite(x.at)||x.at<=0||!labels.has(x.label))return null;
    return {id:x.id,at:x.at,label:x.label};
  }
  function merge(...lists){
    const map=new Map();
    for(const list of lists)for(const raw of Array.isArray(list)?list:[]){const item=safeItem(raw);if(item&&!map.has(item.id))map.set(item.id,item);}
    return [...map.values()].sort((a,b)=>b.at-a.at).slice(0,20);
  }
  async function backing(k){
    let cached=null,local=null;
    try{const cache=await root.caches.open(CACHE);const entry=await cache.match(k);if(entry)cached=await entry.json();}catch(_){}
    if(page)try{local=JSON.parse(root.localStorage.getItem(k));}catch(_){}
    return [cached,local,memory.get(k)];
  }
  async function write(k,v){
    memory.set(k,v);
    if(page)try{root.localStorage.setItem(k,JSON.stringify(v));}catch(_){}
    try{const cache=await root.caches.open(CACHE);await cache.put(k,new Response(JSON.stringify(v),{headers:{'Content-Type':'application/json'}}));}catch(_){}
  }
  async function history(){
    const [current,legacy]=await Promise.all([backing(historyKey),backing(legacyLatest)]);
    return merge(...current,legacy);
  }
  async function seenIds(){
    const [current,legacy]=await Promise.all([backing(seenKey),backing(legacyRead)]);
    return [...new Set([...current.flatMap(x=>Array.isArray(x)?x:[]),...legacy.map(x=>x?.id)].filter(x=>typeof x==='string'&&/^[\w:.-]{1,160}$/.test(x)))].slice(-100);
  }
  function badge(on){
    try{const method=on?'setAppBadge':'clearAppBadge';if(typeof root.navigator[method]==='function')return Promise.resolve(on?root.navigator[method](1):root.navigator[method]()).catch(()=>{});}catch(_){}
    return Promise.resolve();
  }
  function noticeContent(payload){
    const n=payload?.notification;
    const title=typeof n?.title==='string'?n.title:'';
    const match=/^NICO\s*·\s*(Prueba|Nueva solicitud)\s+(residencial|comercial)$/i.exec(title.trim());
    if(!match)return null;
    const test=match[1].toLowerCase()==='prueba', kind=match[2].toLowerCase();
    return {title:test?'NICO · Prueba '+kind:'NICO · Nueva solicitud '+kind,body:test?'Prueba '+kind+' de Elite Command. No se creó un cliente.':'Llegó una solicitud de limpieza '+kind+'. Toca para revisarla.',label:test?'Aviso de prueba de NICO · '+kind:'Nueva solicitud '+kind};
  }
  function makeItem(payload){
    const content=noticeContent(payload), id=payload?.messageId||payload?.fcmMessageId||payload?.notification?.tag;
    return {id:typeof id==='string'&&/^[\w:.-]{1,160}$/.test(id)?id:root.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2),at:Date.now(),label:content?.label||'Aviso de NICO'};
  }
  async function refresh(){
    if(!page)return;
    const [items,seen]=await Promise.all([history(),seenIds()]);
    const unread=items.filter(item=>!seen.includes(item.id));
    const bell=document.getElementById('nicoBell');
    if(bell){bell.classList.toggle('has-unread',unread.length>0);bell.setAttribute('aria-label',unread.length?'Notificaciones de NICO: '+unread.length+' pendientes':'Notificaciones de NICO');}
    return {items,seen,unread};
  }
  function run(task){const operation=chain.then(task);chain=operation.catch(()=>{});return operation;}
  function save(items,relay=false){
    return run(async()=>{
      const old=await history(), next=merge(old,items);
      await write(historyKey,next);
      const seen=await seenIds();
      const unread=next.some(item=>!seen.includes(item.id));
      await badge(unread);
      if(page)await refresh();
      else if(relay&&root.clients){
        const windows=await root.clients.matchAll({type:'window',includeUncontrolled:true});
        for(const client of windows)try{
          if(new URL(client.url).pathname===new URL('empresa.html',base).pathname)client.postMessage({type:'elite-command:records-v2',items:next});
        }catch(_){}
      }
    });
  }
  function receive(payload){const item=makeItem(payload);return save([item],true).then(()=>item);}
  function readWorker(){
    if(!page||!root.navigator.serviceWorker)return;
    try{
      const target=root.navigator.serviceWorker.controller;
      if(target){target.postMessage({type:'elite-command:request-records-v2'});return;}
      root.navigator.serviceWorker.getRegistration(new URL('empresa.html',base).href).then(reg=>reg?.active?.postMessage({type:'elite-command:request-records-v2'})).catch(()=>{});
    }catch(_){}
  }
  async function showPanel(){
    if(!page)return;
    const detail=document.getElementById('nicoNoticeState');if(!detail)return;
    const state=await refresh();
    if(!detail.isConnected&&detail.isConnected!==undefined)return;
    if(state.items.length){
      detail.textContent='';
      for(const item of state.items){
        const row=document.createElement('div');row.style.cssText='margin-bottom:12px;padding-bottom:10px;border-bottom:1px solid #34465a';
        const name=document.createElement('strong');name.textContent=item.label;
        const time=document.createElement('small');time.style.cssText='display:block;margin-top:5px';time.textContent=new Date(item.at).toLocaleString('es-US',{dateStyle:'short',timeStyle:'short'})+(state.unread.some(x=>x.id===item.id)?' · Leído ahora.':' · Leído.');
        row.append(name,time);detail.append(row);
      }
      await write(seenKey,[...new Set([...state.seen,...state.items.map(item=>item.id)])].slice(-100));
    }else detail.textContent='No hay avisos nuevos registrados en este dispositivo. Puedes revisar las solicitudes en la bandeja privada.';
    const after=await refresh();await badge(after.unread.length>0);
  }
  function open(){
    if(!page)return Promise.resolve();
    readWorker();
    return run(showPanel);
  }
  root.EliteCommandNotices={receive,refresh,open,makeItem,noticeContent,save,history};
  if(page){
    const sync=()=>{refresh().catch(()=>{});readWorker();};
    sync();root.addEventListener('pageshow',sync);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync();});
    root.navigator.serviceWorker?.addEventListener('message',event=>{
      if(event.data?.type==='elite-command:records-v2'&&Array.isArray(event.data.items)){
        save(event.data.items).then(()=>{if(document.getElementById('nicoNoticeState'))run(showPanel).catch(()=>{});}).catch(()=>{});
      }else if(event.data?.type==='elite-command:notice')sync();
    });
  }else{
    root.addEventListener('message',event=>{
      if(event.data?.type!=='elite-command:request-records-v2'||!event.source?.url)return;
      try{if(new URL(event.source.url).pathname!==new URL('empresa.html',base).pathname)return;}catch(_){return;}
      event.waitUntil(history().then(items=>event.source.postMessage({type:'elite-command:records-v2',items})));
    });
  }
})(self);
