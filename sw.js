// お知らせが来たら、アイコンに数字を出す。中身は届かないので「何か来た」とだけ出す
const KAZU=new URL('kazu',registration.scope).href;
const yomu=async()=>{const r=await (await caches.open('renraku')).match(KAZU);return r?+await r.text()||0:0};
const kaku=async n=>{await (await caches.open('renraku')).put(KAZU,new Response(String(n)));try{n?await navigator.setAppBadge?.(n):await navigator.clearAppBadge?.()}catch{}};
const tojiru=async()=>{for(const n of await registration.getNotifications())n.close()};
const mado=async()=>(await clients.matchAll({type:'window',includeUncontrolled:true})).filter(w=>w.url.startsWith(registration.scope)&&!w.url.includes('kanri.html'));
addEventListener('install',()=>skipWaiting());
addEventListener('activate',e=>e.waitUntil(clients.claim()));
addEventListener('push',e=>e.waitUntil((async()=>{
 const mieru=(await mado()).some(w=>w.visibilityState==='visible'),n=mieru?0:await yomu()+1;await kaku(n);
 await registration.showNotification('連絡板',{body:n>1?`新しいメッセージが${n}件あります`:'新しいメッセージがあります',tag:'renraku',icon:'icon-192.png?v=2'});
 if(mieru)await tojiru()})()));
addEventListener('message',e=>{if(e.data==='mita')e.waitUntil(kaku(0).then(tojiru))});
addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(mado().then(w=>w[0]?w[0].focus():clients.openWindow('./')))});
