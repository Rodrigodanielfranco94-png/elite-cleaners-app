/* Elite Command only. No fetch interception or access to Admin/Staff. */
self.addEventListener('notificationclick',event=>{
  if(!event.notification.data?.eliteCommand)return;
  event.stopImmediatePropagation();
  event.notification.close();
  const dest='https://rodrigodanielfranco94-png.github.io/elite-cleaners-app/empresa.html#command';
  event.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(async windows=>{
    const match=windows.find(w=>w.url.startsWith(dest.split('#')[0]));
    if(match){await match.navigate(dest);return match.focus();}
    return self.clients.openWindow(dest);
  }));
});
importScripts('https://www.gstatic.com/firebasejs/11.10.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/11.10.0/firebase-messaging-compat.js');
firebase.initializeApp({"apiKey":"AIzaSyDjlK7tmBumdxCgyLzPaTzMUdPjbYZvAW8","authDomain":"elite-command-notifications.firebaseapp.com","projectId":"elite-command-notifications","storageBucket":"elite-command-notifications.firebasestorage.app","messagingSenderId":"263740760267","appId":"1:263740760267:web:8bc64dfa6bb0127530bb4e"});
const messaging=firebase.messaging();
messaging.onBackgroundMessage(()=>{
  // Firebase shows each notification payload in the background automatically.
  // Use an unread indicator, not an invented total.
  if(self.navigator.setAppBadge) return self.navigator.setAppBadge(1).catch(()=>{});
});
