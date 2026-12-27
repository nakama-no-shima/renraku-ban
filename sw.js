// お知らせが来たら、アイコンに数字を出す。中身は届かないので「何か来た」とだけ出す
const KAZU=new URL('kazu',registration.scope).href;
const yomu=async()=>{const r=await (await caches.open('renraku')).match(KAZU);return r?+await r.text()||0:0};
const kaku=async n=>{await (await caches.open('renraku')).put(KAZU,new Response(String(n)));try{n?await navigator.setAppBadge?.(n):await navigator.clearAppBadge?.()}catch{}};
const tojiru=async()=>{for(const n of await registration.getNotifications())if(n.tag==='renraku')n.close()};
const mado=async()=>(await clients.matchAll({type:'window',includeUncontrolled:true})).filter(w=>w.url.startsWith(registration.scope)&&!w.url.includes('kanri.html'));
addEventListener('install',()=>skipWaiting());
addEventListener('activate',e=>e.waitUntil(clients.claim()));
addEventListener('push',e=>e.waitUntil((async()=>{
 // 中身があるのは、管理人あての「新しい部屋」のお知らせだけ。メッセージの数には入れない
 if(e.data){const d=e.data.json();return registration.showNotification(d.tm?'試しのお知らせ':'新しい部屋ができました',{body:d.tm?'届きました。新しい部屋ができると、このように届きます。':`「${d.n}」（作った人：${d.f}）`,data:'kanri',icon:'icon-192.png?v=2'})}
 const mieru=(await mado()).some(w=>w.visibilityState==='visible'),n=mieru?0:await yomu()+1;await kaku(n);
 await registration.showNotification('連絡板',{body:n>1?`新しいメッセージが${n}件あります`:'新しいメッセージがあります',tag:'renraku',icon:'icon-192.png?v=2'});
 if(mieru)await tojiru()})()));
addEventListener('message',e=>{if(e.data==='mita')e.waitUntil(kaku(0).then(tojiru))});
addEventListener('notificationclick',e=>{e.notification.close();if(e.notification.data==='kanri')return e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(w=>{const k=w.find(w=>w.url.startsWith(registration.scope+'kanri.html'));return k?k.focus():clients.openWindow('kanri.html')}));e.waitUntil(mado().then(w=>w[0]?w[0].focus():clients.openWindow('./')))});
