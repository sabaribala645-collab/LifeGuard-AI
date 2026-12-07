// Private pages, API results and files must stay off the offline cache.
const cacheName = 'lifeguard-offline-v2';
self.addEventListener('install', event => event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(['/offline.html','/brand.svg']))));
self.addEventListener('activate', event => event.waitUntil(
  caches.delete('lifeguard-offline-v1').then(() => self.clients.claim())
));
self.addEventListener('fetch', event => {
 if (event.request.mode==='navigate') event.respondWith(fetch(event.request).catch(()=>caches.match('/offline.html')));
});
self.addEventListener('push',event=>event.waitUntil(self.registration.showNotification('LifeGuard AI',{body:'Open your workspace to review a reminder.',icon:'/icon-192.png'})));
self.addEventListener('notificationclick',event=>{event.notification.close();event.waitUntil(clients.openWindow('/workspace?view=notifications'));});
