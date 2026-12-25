'use strict';
const API=location.hostname==='127.0.0.1'?'http://127.0.0.1:8798/':'https://renraku.nakama-no-shima.workers.dev/';
const $=i=>document.getElementById(i),KIROKU='renraku.v1';
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e};
let moku=null;
const yomu=()=>{try{return localStorage.getItem(KIROKU)}catch{return moku}};
const nokosu=v=>{moku=v;try{v?localStorage.setItem(KIROKU,v):localStorage.removeItem(KIROKU)}catch{}};
const q=async b=>{try{const r=await fetch(API,{method:'POST',body:JSON.stringify(b),signal:AbortSignal.timeout(12000)});return{s:r.status,...await r.json()}}catch{return{s:0}}};
const miseru=i=>{for(const x of['annai','hairu','ban','bango','uchi'])$(x).hidden=x!==i};
const annai=(d,b,f)=>{$('annai-dai').textContent=d;$('annai-bun').textContent=b;$('annai-b').hidden=!f;$('annai-b').onclick=f||null;miseru('annai')};
const YORU=['今はお休みの時間です','使えるのは、朝6時から夜9時までです。'],TSU='つながりませんでした。ネットを確かめて、もういちど ためしてね。';
const APURI=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
const shoutai=()=>(location.hash.match(/^#i=([0-9a-f]{32})$/)||[])[1];

let me='',tok=yomu(),rev=0,tokei=0,ban=0,isogashi=false,osareta=Date.now();

async function hajime(){
 clearTimeout(tokei);const kai=++ban;rev=0;
 if(tok){$('ms').replaceChildren();return mawaru(kai)}
 const i=shoutai();
 if(!i&&APURI)return miseru('bango');
 if(!i)return annai('連絡板','招待リンクから開いてください。リンクは、部屋を作った人にもらってね。');
 annai('連絡板','開いています…');
 const r=await q({op:'info',i});if(kai!==ban)return;
 if(r.s===200){$('heya-na').textContent=r.name;miseru('hairu')}
 else if(r.s===423)annai(...YORU,hajime);
 else if(r.s===404)annai('このリンクは使えません','新しい招待リンクを、部屋を作った人にもらってね。');
 else annai('連絡板',TSU,hajime);
}
async function mawaru(kai){
 clearTimeout(tokei);
 const r=await q({op:'read',tok,rev});if(kai!==ban)return;
 if(r.s===401){tok=null;nokosu(null);if(shoutai())return hajime();return annai('部屋から出ています','もういちど入るには、新しい招待リンクを、部屋を作った人にもらってね。')}
 if(r.s===423){rev=0;annai(...YORU,hajime)}
 else if(r.s===200){$('tsunagi').hidden=true;if(r.ms){$('ban-na').textContent=r.name;me=r.me;const hajimete=!rev;rev=r.rev;if($('uchi').hidden)miseru('ban');kaku(r.ms,hajimete);mita()}}
 else if(!rev)return annai('連絡板',TSU,()=>hajime());
 else{$('tsunagi').textContent='つながっていません。つなぎ直しています…';$('tsunagi').hidden=false}
 // 2分さわらなければ、見に行く回数を減らす
 if(!document.hidden)tokei=setTimeout(()=>mawaru(kai),r.s===423?60000:Date.now()-osareta>120000?15000:4000);
}
function kaku(ms,hajimete){
 const o=$('ms'),shita=hajimete||o.scrollHeight-o.scrollTop-o.clientHeight<80,ue=o.scrollTop;let hi='';
 o.replaceChildren(...ms.flatMap(m=>{
  const d=new Date(m.at),h=d.toLocaleDateString('ja-JP',{month:'long',day:'numeric',weekday:'short'}),r=[];
  if(h!==hi){hi=h;r.push(el('li','hi',h))}
  const li=el('li','m'+(m.mine?' w':''));
  li.append(el('div','u',(m.mine?'':m.n+'　')+d.toLocaleTimeString('ja-JP',{hour:'numeric',minute:'2-digit'})),el('div','b',m.t));
  if(!m.mine){const b=el('button','',m.kom?'大人に知らせる印をつけました':'こまった');b.type='button';b.disabled=m.kom;b.onclick=()=>komatta(b,m.id);li.append(b)}
  else{const b=el('button','','消す');b.type='button';b.onclick=()=>kesu(b,m.id);li.append(b)}
  r.push(li);return r}));
 if(!ms.length)o.append(el('li','kara','まだメッセージはありません'));
 o.scrollTop=shita?o.scrollHeight:ue;
}
async function kesu(b,id){
 if(!confirm('この書き込みを消しますか？\n\nみんなの画面から消えます。管理の画面には「本人が消した」と残ります。'))return;
 b.disabled=true;const r=await q({op:'kesu',tok,id});
 if(r.s===200||r.s===404){rev=-1;return mawaru(++ban)}
 b.disabled=false;b.textContent='消せませんでした。もういちど';
}
async function komatta(b,id){
 if(!confirm('この書き込みに「こまった」の印をつけますか？\n\n大人が管理の画面を見たときに分かります。ほかの友達には見えません。\nいそぐときは、近くの大人に話してね。'))return;
 b.disabled=true;const r=await q({op:'kom',tok,id});
 if(r.s===200){b.textContent='大人に知らせる印をつけました';rev=-1}else{b.disabled=false;b.textContent='つけられませんでした。もういちど'}
}
$('hairu-f').onsubmit=async e=>{e.preventDefault();if(isogashi)return;isogashi=true;const b=e.submitter||$('hairu-f').querySelector('button');b.disabled=true;$('hairu-e').textContent='';
 const r=await q({op:'join',i:shoutai()||'',p:$('p').value,n:$('n').value});isogashi=false;b.disabled=false;
 if(r.s===200){tok=r.tok;nokosu(tok);$('p').value='';return hajime()}
 if(r.s===423||r.s===404)return hajime();
 $('hairu-e').textContent={400:'ニックネームは、1文字から10文字で入れてね。',403:'合言葉がちがいます。',409:'そのニックネームは、もう使われています。',410:'部屋がいっぱいです（10人まで）。',429:'まちがいが続いたので、10分たってから ためしてね。'}[r.s]||TSU};
const nagasa=()=>[...$('t').value.trim()].length;
$('t').oninput=()=>{const n=nagasa();$('kazu').textContent=n;$('kazu').parentNode.classList.toggle('over',n>200)};
$('kaku').onsubmit=async e=>{e.preventDefault();const t=$('t').value,n=nagasa();$('kaku-e').textContent='';
 if(isogashi||!n)return;if(n>200){$('kaku-e').textContent='200文字までにしてね。';return}
 isogashi=true;$('okuru').disabled=true;const r=await q({op:'post',tok,t});isogashi=false;$('okuru').disabled=false;
 if(r.s===200){if($('t').value===t){$('t').value='';$('t').oninput()}$('ms').scrollTop=$('ms').scrollHeight;return mawaru(++ban)}
 if(r.s===401||r.s===423)return mawaru(++ban);
 $('kaku-e').textContent=r.s===429?'少し待ってから送ってね。':'送れたか分かりませんでした。上に出ていなければ、もういちど送ってね。'};
$('deru').onclick=async()=>{if(!confirm('この部屋から出ますか？\n\nもういちど入るには、招待リンクと合言葉がいります。'))return;
 const r=await q({op:'leave',tok});if(r.s!==200&&r.s!==401)return alert(TSU);
 try{await (await todoke())?.unsubscribe()}catch{}
 tok=null;nokosu(null);clearTimeout(tokei);ban++;$('ms').replaceChildren();$('t').value='';$('t').oninput();annai('部屋から出ました','また入るときは、招待リンクを開いてね。')};
for(const x of['pointerdown','keydown'])addEventListener(x,()=>{osareta=Date.now()});
document.addEventListener('visibilitychange',()=>{clearTimeout(tokei);if(!document.hidden&&tok){mita();osareta=Date.now();mawaru(++ban)}});
addEventListener('hashchange',()=>{if(!tok)hajime()});

// ホーム画面のアイコンと、お知らせの数字
const SW='serviceWorker'in navigator&&location.protocol.startsWith('http')?navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).catch(()=>null):Promise.resolve(null);
const TODOKU='PushManager'in window&&'Notification'in window;
const todoke=async()=>{const r=await SW;return r&&TODOKU?r.pushManager.getSubscription():null};
const mita=()=>{SW.then(r=>r?.active?.postMessage('mita'))};
const oshMiru=on=>{$('osh').textContent='お知らせ：'+(on?'入':'切');$('osh').setAttribute('aria-pressed',on)};
$('home').hidden=navigator.standalone!==false;
$('osh').hidden=!TODOKU;oshMiru(false);
const oshHajime=async()=>{const s=await todoke();if(!s||!tok)return;const r=await q({op:'push',tok,e:s.endpoint});oshMiru(r.s===200)};
$('osh').onclick=async()=>{const b=$('osh');if(b.disabled)return;b.disabled=true;
 try{
  // 許可のお願いは、押したすぐあとでないと出せない
  const ok=Notification.permission==='granted'||await Notification.requestPermission()==='granted';
  if(!ok)return alert('お知らせが許可されていません。学校のiPadでは、止められていることがあります。');
  const s=await todoke();
  if(s&&b.getAttribute('aria-pressed')==='true'){const r=await q({op:'push',tok,e:null});if(r.s!==200)return alert(TSU);await s.unsubscribe();return oshMiru(false)}
  const k=await q({op:'kagi',tok});if(k.s!==200)return alert(TSU);
  const n=s||await (await SW).pushManager.subscribe({userVisibleOnly:true,applicationServerKey:Uint8Array.from(atob(k.pub.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))});
  const r=await q({op:'push',tok,e:n.endpoint});if(r.s!==200){await n.unsubscribe();return alert(TSU)}
  oshMiru(true);
 }catch{alert('この端末では、お知らせを使えませんでした。')}finally{b.disabled=false}};
$('home').onclick=async()=>{const r=await q({op:'utsuru',tok});if(r.s!==200)return alert(TSU);$('uchi-h').textContent=r.h.slice(0,4)+' '+r.h.slice(4);miseru('uchi')};
$('namae').onclick=async()=>{const n=prompt('新しいニックネーム（10文字まで）\n前の書き込みの名前も変わります。',me);if(n===null||n.trim()===me)return;
 const r=await q({op:'namae',tok,n});if(r.s===200)return mawaru(++ban);
 alert({400:'ニックネームは、1文字から10文字で入れてね。',409:'そのニックネームは、もう使われています。'}[r.s]||TSU)};
$('uchi-b').onclick=()=>miseru('ban');
$('bango-f').onsubmit=async e=>{e.preventDefault();const b=$('bango-f').querySelector('button');b.disabled=true;$('bango-e').textContent='';
 const r=await q({op:'tsuita',h:$('bg').value.normalize('NFKC').replace(/\D/g,'')});b.disabled=false;
 if(r.s===200){tok=r.tok;nokosu(tok);$('bg').value='';return hajime()}
 $('bango-e').textContent={404:'番号がちがうか、10分すぎています。Safariで、もういちど番号を出してね。',423:YORU[1],429:'まちがいが続いたので、10分たってから ためしてね。'}[r.s]||TSU};
hajime();oshHajime();
