/* Elite Command only. No fetch interception or access to Admin/Staff. */
importScripts('./command-notice-state.js?v=4');
const notices=self.EliteCommandNotices;
const destination=new URL('empresa.html#nico-notices',self.location.href).href;
// Handle our own known NICO notifications before Firebase's generic foreground routing.
// On iOS, the showNotification call must be kept alive by the push event itself.
self.addEventListener('push',event=>{
  let payload;
  try{payload=event.data?.json();}catch(_){return;}
  const n=notices.noticeContent(payload);
  if(!n)return; // Unknown messages continue through the Firebase SDK unchanged.
  const item=notices.makeItem(payload);
  event.stopImmediatePropagation();
  const display=self.registration.showNotification(n.title,{body:n.body,tag:'nico-'+item.id,icon:new URL('assets/Logo.png',self.location.href).href,data:{eliteCommand:true,receipt:item}});
  event.waitUntil(Promise.all([display,notices.save([item],true)]));
});
self.addEventListener('notificationclick',event=>{
  if(!event.notification.data?.eliteCommand)return;
  event.stopImmediatePropagation();
  event.notification.close();
  const receipt=event.notification.data.receipt;
  event.waitUntil((async()=>{
    if(receipt)await notices.save([receipt],true);
    const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const match=windows.find(w=>new URL(w.url).pathname===new URL(destination).pathname);
    if(match){
      // Hash navigation activates the Nico panel without losing the running app.
      // The message is a fallback for installed iOS apps that restore an existing window.
      let client=match;
      try{client=await match.navigate(destination)||match;}catch(_){}
      await client.focus();
      try{client.postMessage({type:'elite-command:open-notices-v3'});}catch(_){}
      return client;
    }
    return self.clients.openWindow(destination);
  })());
});
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(Promise.all([self.clients.claim(),notices.reconcile()])));
importScripts('https://www.gstatic.com/firebasejs/11.10.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/11.10.0/firebase-messaging-compat.js');
firebase.initializeApp({"apiKey":"AIzaSyDjlK7tmBumdxCgyLzPaTzMUdPjbYZvAW8","authDomain":"elite-command-notifications.firebaseapp.com","projectId":"elite-command-notifications","storageBucket":"elite-command-notifications.firebasestorage.app","messagingSenderId":"263740760267","appId":"1:263740760267:web:8bc64dfa6bb0127530bb4e"});

const messaging=firebase.messaging();
messaging.onBackgroundMessage(payload=>notices.receive(payload));
