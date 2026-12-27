'use strict';
const API=location.hostname==='127.0.0.1'?'http://127.0.0.1:8798/':'https://renraku.nakama-no-shima.workers.dev/';
// いつもの住所。招待リンクは、どの画面から作ってもここに向ける（手元の試しだけは今の住所）
const MOTO=location.hostname==='127.0.0.1'?new URL('./',location.href).href:API;
const $=i=>document.getElementById(i),KIROKU='renraku.v2';
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e};
// 文字を1つ入れてもらう。ブラウザの入力の窓（prompt）は、出せない画面があるので使わない。やめたら null
const kiku=(dai,setsu,ne='',max=40,min=1)=>new Promise(k=>{const d=el('dialog','kiku'),h=el('h2','',dai),f=el('form'),i=el('input'),g=el('div','gyo'),y=el('button','usui','やめる'),o=el('button','','決める');let r=null;
 i.value=ne;i.required=true;i.maxLength=max;i.minLength=min;i.autocomplete='off';i.setAttribute('autocapitalize','off');i.setAttribute('aria-label',dai);y.type='button';y.onclick=()=>d.close();f.onsubmit=e=>{e.preventDefault();r=i.value;d.close()};
 d.onclose=()=>{d.remove();k(r)};g.append(y,o);f.append(i,g);d.append(h,...(setsu?[el('p','',setsu)]:[]),f);document.body.append(d);d.showModal();i.focus();i.select()});
// 入っている部屋の一覧：tok 参加の印、name 部屋の名前、i 招待の印、mita 最後に見たメッセージ。先頭が今の部屋
let hs=[];
const nokosu=()=>{try{localStorage.setItem(KIROKU,JSON.stringify(hs))}catch{}};
try{const v=JSON.parse(localStorage.getItem(KIROKU)),mae=localStorage.getItem('renraku.v1');
 if(Array.isArray(v))hs=v.filter(h=>h&&typeof h.tok==='string');
 if(mae){if(!hs.some(h=>h.tok===mae))hs.push({tok:mae,mita:0});nokosu();localStorage.removeItem('renraku.v1')}}catch{}
const q=async(b,ms=12000)=>{try{const r=await fetch(API,{method:'POST',body:JSON.stringify(b),signal:AbortSignal.timeout(ms)});return{s:r.status,...await r.json()}}catch{return{s:0}}};
const miseru=i=>{for(const x of['annai','hairu','ban','bango','uchi','heyas'])$(x).hidden=x!==i};
const KAN=(()=>{try{return!!localStorage.getItem('renraku.kan')}catch{return false}})();
const annai=(d,b,f,l)=>{$('annai-dai').textContent=d;$('annai-bun').textContent=b;$('annai-b').hidden=!f;$('annai-b').textContent=l||'もういちど';$('annai-b').onclick=f||null;$('annai-k').hidden=!KAN;miseru('annai')};
const ji=h=>h===24?'夜12時':h<4?'夜中'+h+'時':h<12?'朝'+h+'時':h===12?'昼12時':h<18?'昼'+(h-12)+'時':'夜'+(h-12)+'時';
// 使える時間は部屋ごとにちがう。前の預かり所は時間を返さないので、そのときは6時から22時
const yoru=r=>['今はお休みの時間です',(r.na?'「'+r.na+'」を':'')+'使えるのは、'+ji(r.a??6)+'から'+ji(r.o??22)+'までです。'],TSU='つながりませんでした。ネットを確かめて、もういちど ためしてね。';
const APURI=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
const shoutai=()=>(location.hash.match(/^#i=([0-9a-f]{32})$/)||[])[1];

let tsu=false,kazoe=0,nokori=0;
let me='',tok=hs[0]?.tok,sasoi='',rev=0,yasumi=false,tokei=0,ban=0,isogashi=false,osareta=Date.now();

const kesuHash=()=>history.replaceState(null,'',location.pathname+location.search);
// 部屋を替えるときは書きかけを消す。別の部屋に送ってしまわないように
// メッセージの中の招待リンクを押したときの部屋。もう入っている部屋だと画面が変わらないので、言葉で知らせる
let osiTok='';
const mouIru=(h,o)=>{if(o&&o===h.tok)setTimeout(()=>alert('この部屋の招待リンクです。\n\nあなたは、もう入っています。まだ入っていない友達が押すと、部屋に入る画面が出ます。'),50)};
const erabu=h=>{hs=[h,...hs.filter(x=>x!==h)];if(tok!==h.tok){$('t').value='';$('t').oninput();$('kaku-e').textContent=''}tok=h.tok;nokosu()};
const hazusu=t=>{hs=hs.filter(h=>h.tok!==t);tok=hs[0]?.tok;$('t').value='';$('t').oninput();nokosu()};
const haitta=(t,i)=>{erabu({tok:t,i,mita:0});kesuHash();oshHajime();annai('連絡板','開いています…');return hajime()};
const mi=(h,ms)=>ms.filter(m=>!m.mine&&m.id>(h.mita||0)).length;
// ほかの部屋の新着を数える
async function hokaMiru(){
 const n=await Promise.all(hs.slice(1).map(async h=>{const r=await q({op:'read',tok:h.tok,rev:0});if(r.s===401){hs=hs.filter(x=>x!==h);nokosu()}if(r.ms){h.name=r.name;h.atara=mi(h,r.ms)}return h.atara||0}));
 const s=n.reduce((a,b)=>a+b,0);$('hoka').textContent=s;$('hoka').hidden=!s;$('hoka').setAttribute('aria-label','ほかの部屋に新着'+s+'件');
}
async function hajime(){
 clearTimeout(tokei);const kai=++ban;rev=0;yasumi=false;let i=shoutai();const osi=osiTok;osiTok='';
 // 住所が2つあると記録が分かれるので、はじめて入る人は、いつもの住所に移す
 if(i&&!hs.length&&!APURI&&new URL(MOTO).origin!==location.origin)return location.replace(MOTO+'#i='+i);
 if(i&&hs.length){
  const k=hs.find(h=>h.i===i);
  if(k){mouIru(k,osi);erabu(k);kesuHash();i=''}
  else{
   annai('連絡板','開いています…');
   for(const h of hs.filter(h=>!h.name)){const r=await q({op:'read',tok:h.tok,rev:0});if(r.name)h.name=r.name}
   const r=await q({op:'info',i});if(kai!==ban)return;
   let onaji=null;
   // 同じ名前の部屋でも、もう出されているなら忘れて、入る画面を出す
   if(r.s===200)for(const h of hs.filter(h=>!h.i&&h.name===r.name)){
    const x=await q({op:'read',tok:h.tok,rev:0});if(kai!==ban)return;
    if(x.s===401){hs=hs.filter(y=>y!==h);tok=hs[0]?.tok;nokosu()}else{onaji=h;break}
   }
   if(onaji){mouIru(onaji,osi);onaji.i=i;erabu(onaji);kesuHash();i=''}
   else if(r.s===404){kesuHash();return annai('このリンクは使えません','新しい招待リンクを、部屋の人にもらってね。',hajime,'もどる')}
  }
 }
 sasoi=i;
 if(tok&&!i){$('ms').replaceChildren();hokaMiru();return mawaru(kai)}
 if(!i)return bangoE();
 annai('連絡板','開いています…');
 const r=await q({op:'info',i});if(kai!==ban)return;
 if(r.s===200){$('heya-na').textContent=r.name;$('hairu-i').hidden=!IOS||APURI;miseru('hairu')}
 else if(r.s===423)hs.length?annai(...yoru(r),()=>{kesuHash();hajime()},'もどる'):annai(...yoru(r),hajime);
 else if(r.s===404)annai('このリンクは使えません','新しい招待リンクを、部屋の人にもらってね。',()=>{kesuHash();hajime()},'番号やほかのリンクで入る');
 else annai('連絡板',TSU,hajime);
}
const DETA='もういちど入るときは、使っているほかの端末で「端末を足す」を押して番号を出すか、管理人に「入り直しの番号」を出してもらってね。作った人が消した部屋には、もう入れません。';
// 知らない端末が自分の名前で入ったら気づけるように、新しく足されたら部屋の上に出す。自分がその端末のときは出さない
let dai=1,ta=0;
const toki=t=>new Date(t).toLocaleString('ja-JP',{month:'long',day:'numeric',hour:'numeric',minute:'2-digit'});
function tanmatsu(r){if(r.dai===undefined)return;const h=hs[0];dai=r.dai;ta=r.ta;if(h.ta===undefined&&r.ex||r.ta<h.ta){h.ta=r.ta;nokosu()}
 const a=r.ta>(h.ta||0);$('atarashii').hidden=!a;if(a)$('atarashii').firstChild.textContent=toki(r.ta)+'に、新しい端末があなたの名前で入りました。心当たりはありますか？';tanMiru()}
const tanMiru=()=>{$('uchi-d').textContent=dai;$('uchi-z').hidden=dai<2;$('uchi-t').textContent=dai<2?'この端末だけです。':'最後に足した日：'+toki(ta)+'。心当たりがないときや、なくした端末があるときは、下のボタンで外してね。'};
const bangoE=()=>{$('bango-m').hidden=$('bango-b').hidden=!hs.length&&!shoutai();$('bango-e').textContent=$('shotai-e').textContent='';miseru('bango')};
async function mawaru(kai){
 clearTimeout(tokei);
 const r=await q({op:'read',tok,rev});if(kai!==ban)return;
 if(r.s===401){hazusu(tok);if(hs.length)return annai('この部屋からは出ています',DETA,hajime,'ほかの部屋を開く');return annai('部屋から出ています',DETA,hajime,'番号や招待リンクで入る')}
 if(r.s===423){rev=0;yasumi=true;if($('uchi').hidden&&$('heyas').hidden)hs.length>1?annai(...yoru({...r,na:hs[0].name}),()=>$('erabi').onclick(),'ほかの部屋を開く'):annai(...yoru(r),hajime)}
 else if(r.s===200){yasumi=false;tsu=!!r.tsu;$('heyakeshi').hidden=!r.saku;tanmatsu(r);$('tsunagi').hidden=true;if(r.ms){$('ban-na').textContent=r.name;me=r.me;$('sha-b').hidden=!r.sha;$('fil-b').hidden=!r.fil;const h=hs[0];h.name=r.name;h.mita=Math.max(h.mita||0,...r.ms.map(m=>m.id));nokosu();const hajimete=!rev;rev=r.rev;if($('uchi').hidden&&$('heyas').hidden)miseru('ban');kaku(r.ms,hajimete);mita()}}
 else if(!rev)return annai('連絡板',TSU,()=>hajime());
 else{$('tsunagi').textContent='つながっていません。つなぎ直しています…';$('tsunagi').hidden=false}
 // 2分さわらなければ、見に行く回数を減らす
 if(!document.hidden)tokei=setTimeout(()=>mawaru(kai),r.s===423?60000:Date.now()-osareta>120000?15000:4000);
}
// スタンプは「【スタンプ】ことば」という文字で送り、画面で絵にする
const ST=['やったー','ありがとう','オッケー','ごめんね','おやすみ','がんばれ','いまいくよ','まってね','りょ','おつかれ','それな','わらった','テストやばい','ねむい','いまむり','たすけて','ゲームしよう','いまオンライン','あと10分','またあした','まぜて','ナイス','もう1かい','ごはんいくね','おはよう','おめでとう','だいすき','ついたよ','かえるね','むかえにきて','なにしてる','おなかすいた'],STM='【スタンプ】',KUMI=['きほん','おしゃべり','ゲーム','毎日'];
const stE=n=>{const e=el('img','st');e.src='st-'+(n+1)+'.svg';e.alt='スタンプ：'+ST[n];e.width=150;e.height=125;return e};
// 文の中の http(s) の住所を、押せるリンクにする。すぐ後ろに続く日本語や、終わりの記号は入れない
const rinku=t=>{const r=[];let i=0;for(const x of t.matchAll(/https?:\/\/[\w\-.~:/?#[\]@!$&'()*+,;=%]+/gi)){let u=x[0];
  for(;;){const v=u.replace(/[.,!?;:'\]]+$/,''),w=v.endsWith(')')&&v.split(')').length>v.split('(').length?v.slice(0,-1):v;if(w===u)break;u=w}
  let h;try{h=new URL(u)}catch{continue}
  const a=el('a','',u);a.href=h.href;a.rel='noopener noreferrer';
  // この連絡板への招待は、別の画面を出さずにここで開く
  if(u.startsWith(MOTO)&&/#i=[0-9a-f]{32}$/.test(u))a.onclick=e=>{e.preventDefault();osiTok=tok;location.hash=h.hash};else a.target='_blank';
  r.push(t.slice(i,x.index),a);i=x.index+u.length}
 r.push(t.slice(i));return r};
const honbun=t=>{const n=t.startsWith(STM)?ST.indexOf(t.slice(STM.length)):-1;if(n>=0)return stE(n);const b=el('div','b');b.append(...rinku(t));return b};
// 写真は、画面に見えたときに1枚ずつ取りに行き、開いている間だけ覚えておく
const PIC=new Map();
const toru=async(e,id,t)=>{if(!PIC.has(id)){const r=await q({op:'pic',tok:t,id},30000);if(r.s!==200){e.classList.add('dame');e.textContent='写真を開けませんでした。押すと、もういちど開きます';return}PIC.set(id,'data:image/jpeg;base64,'+r.d);if(PIC.size>40)PIC.delete(PIC.keys().next().value)}
 const i=el('img');i.src=PIC.get(id);i.alt='写真';e.classList.remove('dame');e.replaceChildren(i)};
const mihari=new IntersectionObserver(x=>{for(const v of x)if(v.isIntersecting){mihari.unobserve(v.target);v.target.toru()}},{rootMargin:'200px'});
// iPhoneやiPadは、共有の画面の「画像を保存」から写真アプリに入れる。ほかの端末は、そのまま保存する
const IOS=navigator.standalone!==undefined&&!!navigator.canShare;
const hozonP=id=>{const d=PIC.get(id);if(d)hozon(kaeru(d.slice(d.indexOf(',')+1)),'renraku-'+id+'.jpg','image/jpeg',IOS)};
const picE=id=>{const e=el('button','pic','写真'),t=tok;e.type='button';e.setAttribute('aria-label','写真を大きく見る');e.toru=()=>toru(e,id,t);
 e.onclick=()=>{if(!PIC.has(id))return e.toru();$('miru-e').src=PIC.get(id);$('miru-s').textContent=IOS?'次の画面で「画像を保存」を押すと、「写真」アプリに入ります。':'';$('miru-h').onclick=()=>{hozonP(id);if(!IOS)$('miru-s').textContent='保存しました。「ダウンロード」の中にあります。'};$('miru-d').showModal()};if(PIC.has(id))e.toru();else mihari.observe(e);return e};
// ファイルは切れはしに分けて送り、受け取る人の端末でつなぐ。画面の中では開かず、保存だけにする
const STF='【ファイル】',KIRE=740000,FMAX=10*1024*1024,ABUNAI=/\.(exe|com|scr|bat|cmd|ps1|vbs|vbe|js|jse|wsf|hta|msi|msix|lnk|reg|jar|app|dmg|pkg|command|sh|apk|iso|xhtml|svg)$/i,UGOKU=/\.html?$/i;
const okisa=n=>n<1024?n+'バイト':n<1048576?Math.round(n/1024)+'KB':(n/1048576).toFixed(1)+'MB';
const fna=s=>{const t=[...s.replace(/[\/\\:*?"<>|\n]/g,'_').replace(/[. ]+$/,'')];return t.length>80?t.slice(0,60).join('')+'…'+t.slice(-15).join(''):t.join('')||'ファイル'};
const fmoji=t=>{const[n,o]=t.startsWith(STF)?t.slice(STF.length).split('\n'):['ファイル',''];return{n:fna(n),o:o||''}};
const FIL=new Map();
const hozon=(b,n,k='application/octet-stream',kyoyu=APURI)=>{const f=new File([b],n,{type:k}),g=()=>{const a=el('a'),u=URL.createObjectURL(f);a.href=u;a.download=n;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)};
 // ホーム画面のアイコンから開いたiPhoneなどは、共有の画面から保存する
 if(kyoyu&&navigator.canShare?.({files:[f]}))navigator.share({files:[f]}).catch(e=>{if(e.name!=='AbortError')g()});else g()};
function filE(m){
 const t=tok,{n,o}=fmoji(m.t),e=el('button','fil'),j=el('span','fil-j');e.type='button';e.append(el('strong','',n),el('span','',o),j);
 const x=FIL.get(m.id)||{j:'押すと保存できます'};FIL.set(m.id,x);x.e=j;j.textContent=x.j;
 const iu=t=>{x.j=t;x.e.textContent=t};
 e.onclick=async()=>{
  if(x.toru)return;if(ABUNAI.test(n))return iu('あぶないかもしれない種類なので、開けません');
  if(x.b)return hozon(x.b,n);
  if(!m.mine&&UGOKU.test(n)&&!confirm('「'+n+'」は、開くと動くページのファイルです。\n\n送った人が、自分で作ったものや知っているものなら大丈夫です。保存しますか？'))return;
  x.toru=true;const u=[];
  try{for(let i=0;i<m.fil;i++){iu('受け取っています… '+(i+1)+' / '+m.fil);let r;for(let k=0;k<2;k++){r=await q({op:'ftoru',tok:t,id:m.id,i},45000);if(r.s===200||r.s===404)break}if(r.s!==200)throw 0;u.push(kaeru(r.d))}
   x.b=new Blob(u);if(APURI)iu('受け取りました。もういちど押すと保存できます');else{iu('保存しました。もういちど押すと、また保存できます');hozon(x.b,n)}
   // 覚えておくのは、新しい5つまで
   const b=[...FIL.values()].filter(y=>y.b&&y!==x);for(const y of b.slice(0,Math.max(0,b.length-4))){y.b=null;y.j='押すと保存できます';y.e.textContent=y.j}
  }catch{iu('受け取れませんでした。押すと、もういちど試します')}finally{x.toru=false}};
 return e}
const kaeru=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),moji64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)};
$('miru-t').onclick=()=>$('miru-d').close();
$('miru-d').onclick=e=>{if(e.target===$('miru-d'))$('miru-d').close()};
const HAN=[['ii','👍','いいね'],['suki','💗','すき'],['kira','✨','すてき']];
function hanno(m){
 const o=el('span','han');
 for(const[k,e,na]of HAN){const x=m.han.find(h=>h.k===k),n=x?x.n:0;if(m.mine&&!n)continue;
  const b=el(m.mine?'span':'button',x?.mine?'on':'',e+(n?' '+n:''));b.setAttribute('aria-label',na+(n?' '+n+'人':''));
  if(m.mine)b.setAttribute('role','img');
  else{b.type='button';b.setAttribute('aria-pressed',!!x?.mine);b.onclick=async()=>{b.disabled=true;const r=await q({op:'han',tok,id:m.id,k,on:!x?.mine});if(r.s===200||r.s===404)rev=-1;b.disabled=false;mawaru(++ban)}}
  o.append(b)}
 return o}
function kaku(ms,hajimete){
 mihari.disconnect();const o=$('ms'),shita=hajimete||o.scrollHeight-o.scrollTop-o.clientHeight<80,ue=o.scrollTop;let hi='';
 o.replaceChildren(...ms.flatMap(m=>{
  const d=new Date(m.at),h=d.toLocaleDateString('ja-JP',{month:'long',day:'numeric',weekday:'short'}),r=[];
  if(h!==hi){hi=h;r.push(el('li','hi',h))}
  const li=el('li','m'+(m.mine?' w':''));
  li.append(el('div','u',(m.mine?'':m.n+'　')+d.toLocaleTimeString('ja-JP',{hour:'numeric',minute:'2-digit'})),m.pic?picE(m.id):m.t==='【写真】'?el('div','b','（古い写真は消えました）'):m.fil?filE(m):m.t.startsWith(STF)?el('div','b','（古いファイルは消えました）'):honbun(m.t));const a=el('div','ato');li.append(a);if(m.han)a.append(hanno(m));
  if(!m.mine){const b=el('button','',m.kom?'管理人に知らせる印をつけました':'こまった');b.type='button';b.disabled=m.kom;b.onclick=()=>komatta(b,m.id);a.append(b)}
  else{const b=el('button','','消す');b.type='button';b.onclick=()=>kesu(b,m.id);a.append(b)}
  if(m.pic){const b=el('button','ho','保存');b.type='button';b.setAttribute('aria-label','写真を保存する');b.onclick=()=>{if(!PIC.has(m.id))return li.querySelector('.pic').click();hozonP(m.id);if(!IOS){b.textContent='保存しました';setTimeout(()=>{b.textContent='保存'},2500)}};a.append(b)}
  r.push(li);return r}));
 if(!ms.length)o.append(el('li','kara','まだメッセージはありません'));
 o.scrollTop=shita?o.scrollHeight:ue;
}
async function kesu(b,id){
 if(!confirm('このメッセージを消しますか？\n\nみんなの画面から消えます。管理の画面には「本人が消した」と残ります。'))return;
 b.disabled=true;const r=await q({op:'kesu',tok,id});
 if(r.s===200||r.s===404){rev=-1;return mawaru(++ban)}
 b.disabled=false;b.textContent='消せませんでした。もういちど';
}
async function komatta(b,id){
 if(!confirm('このメッセージに「こまった」の印をつけますか？\n\n管理人が管理の画面を見たときに分かります。ほかの友達には見えません。\nいそぐときは、近くの大人に話してね。'))return;
 b.disabled=true;const r=await q({op:'kom',tok,id});
 if(r.s===200){b.textContent='管理人に知らせる印をつけました';rev=-1}else{b.disabled=false;b.textContent='つけられませんでした。もういちど'}
}
$('hairu-f').onsubmit=async e=>{e.preventDefault();if(isogashi)return;isogashi=true;const b=e.submitter||$('hairu-f').querySelector('button');b.disabled=true;$('hairu-e').textContent='';
 const r=await q({op:'join',i:sasoi||'',p:$('p').value,n:$('n').value});isogashi=false;b.disabled=false;
 if(r.s===200){$('p').value='';return haitta(r.tok,sasoi)}
 if(r.s===423||r.s===404)return hajime();
 $('hairu-e').textContent={400:'ニックネームは、1文字から10文字で入れてね。',403:'合言葉がちがいます。',409:'そのニックネームは、もう使われています。それが自分なら、使っている端末で「端末を足す」を押して番号を出し、下の「もう別の端末で入っている人」から入ってね。',410:'部屋がいっぱいです（10人まで）。',429:'まちがいが続いたので、10分たってから ためしてね。'}[r.s]||TSU};
const nagasa=()=>[...$('t').value.trim()].length;
$('t').oninput=()=>{const n=nagasa();$('kazu').textContent=n;$('kazu').parentNode.classList.toggle('over',n>200)};
const stTojiru=v=>{$('st-l').hidden=v;$('st-b').setAttribute('aria-expanded',!v);$('st-b').textContent=v?'スタンプ':'とじる'};
// スタンプは8個ずつ、4つの組に分けて出す
const stKumi=k=>{[...$('st-k').children].forEach((b,i)=>b.setAttribute('aria-pressed',i===k));$('st-n').replaceChildren(...ST.slice(k*8,k*8+8).map((s,i)=>{const b=el('button');b.type='button';b.onclick=()=>okuru(STM+s);b.setAttribute('aria-label',s);b.append(stE(k*8+i));return b}))};
$('st-k').append(...KUMI.map((x,i)=>{const b=el('button','',x);b.type='button';b.onclick=()=>stKumi(i);return b}));stKumi(0);
$('st-b').onclick=()=>stTojiru(!$('st-l').hidden);
// 端末の中で小さくしてから送る。描き直すので、撮った場所などの情報は残らない
async function chiisaku(f){
 const u=URL.createObjectURL(f),i=new Image();
 try{i.src=u;await i.decode();const c=document.createElement('canvas');
  for(const[nagai,shitsu]of[[1280,.8],[1280,.6],[960,.6],[640,.6]]){const b=Math.min(1,nagai/Math.max(i.naturalWidth,i.naturalHeight));c.width=Math.max(1,Math.round(i.naturalWidth*b));c.height=Math.max(1,Math.round(i.naturalHeight*b));const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(i,0,0,c.width,c.height);const d=c.toDataURL('image/jpeg',shitsu);if(d.startsWith('data:image/jpeg')&&d.length<400000)return d}
  return null}catch{return null}finally{URL.revokeObjectURL(u)}
}
let okuruPic=null;
$('sha-b').onclick=()=>$('sha-f').click();
$('sha-f').onchange=async()=>{const f=$('sha-f').files[0];$('sha-f').value='';if(!f)return;$('kaku-e').textContent='';const t=tok;$('sha-b').disabled=true;const d=await chiisaku(f);$('sha-b').disabled=false;
 if(t!==tok)return;if(!d){$('kaku-e').textContent='この写真は開けませんでした。ほかの写真をえらんでね。';return}
 okuruPic={d,t};$('okuru-e').src=d;$('okuru-er').textContent='';$('okuru-d').showModal()};
$('okuru-y').onclick=()=>$('okuru-d').close();
$('okuru-d').onclose=()=>{okuruPic=null;$('okuru-e').removeAttribute('src')};
$('okuru-o').onclick=async()=>{const p=okuruPic;if(!p||isogashi)return;isogashi=true;$('okuru-o').disabled=true;$('okuru-er').textContent='';
 const r=await q({op:'sha',tok:p.t,d:p.d.slice(p.d.indexOf(',')+1)},45000);isogashi=false;$('okuru-o').disabled=false;
 if([200,401,423].includes(r.s)){if(okuruPic===p)$('okuru-d').close();$('ms').scrollTop=$('ms').scrollHeight;return mawaru(++ban)}
 if(okuruPic===p)$('okuru-er').textContent={403:'この部屋では、写真を送れません。',409:'この部屋の写真がいっぱいです。管理人に、古い写真を消してもらってね。',413:'写真が大きすぎました。ほかの写真をえらんでね。',429:'少し待ってから送ってね。'}[r.s]||'送れたか分かりませんでした。「やめる」を押して、出ていなければ、もういちど送ってね。'};
let okuruF=null;
$('fil-b').onclick=()=>$('fil-f').click();
$('fil-f').onchange=()=>{const f=$('fil-f').files[0],h=tok;if(!f||!h)return;const er=x=>{$('kaku-e').textContent=x;$('fil-f').value=''};$('kaku-e').textContent='';
 if(!f.size)return er('中身が空のファイルは送れません。');if(f.size>FMAX)return er('ファイルは10MBまでです。これは'+okisa(f.size)+'あります。');if(ABUNAI.test(fna(f.name)))return er('この種類のファイルは、あぶないことがあるので送れません。');
 okuruF={f,h,n:fna(f.name)};$('fil-n').textContent=okuruF.n+'（'+okisa(f.size)+'）';$('fil-s').hidden=!f.type.startsWith('image/');$('fil-e').textContent='';$('fil-o').disabled=false;$('fil-d').showModal()};
$('fil-y').onclick=()=>$('fil-d').close();
$('fil-d').onclose=()=>{okuruF=null;$('fil-f').value=''};
$('fil-o').onclick=async()=>{const p=okuruF,er=x=>{if(okuruF===p)$('fil-e').textContent=x};if(!p||isogashi)return;isogashi=true;$('fil-o').disabled=true;let r={s:0};
 try{er('送っています…');const u=new Uint8Array(await p.f.arrayBuffer()),n=Math.ceil(u.length/KIRE),na=[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join('');
  for(let i=0;i<n;i++){if(okuruF!==p)return;er('送っています… '+(i+1)+' / '+n);const d=moji64(u.subarray(i*KIRE,(i+1)*KIRE));for(let k=0;k<2;k++){r=await q({op:'fha',tok:p.h,u:na,i,d},45000);if(r.s&&r.s!==503)break}if(r.s!==200)break}
  if(okuruF!==p)return;
  if(r.s===200){const t=p.n,k=okisa(u.length);r=await q({op:'fil',tok:p.h,u:na,n,t,k});if(r.s===429){await new Promise(k=>setTimeout(k,1600));r=await q({op:'fil',tok:p.h,u:na,n,t,k})}}
 }catch{return er('このファイルは開けませんでした。ほかのファイルをえらんでね。')}finally{isogashi=false;$('fil-o').disabled=false}
 if([200,401,423].includes(r.s)){if(okuruF===p)$('fil-d').close();$('ms').scrollTop=$('ms').scrollHeight;return mawaru(++ban)}
 er({403:'この部屋では、ファイルを送れません。'}[r.s]||'送れたか分かりませんでした。上に出ていなければ、もういちど送ってね。')};
$('kaku').onsubmit=e=>{e.preventDefault();okuru($('t').value)};
async function okuru(t){const n=[...t.trim()].length;$('kaku-e').textContent='';
 if(isogashi||!n)return;if(n>200){$('kaku-e').textContent='200文字までにしてね。';return}
 isogashi=true;$('okuru').disabled=true;const r=await q({op:'post',tok,t});isogashi=false;$('okuru').disabled=false;
 if(r.s===200){stTojiru(true);if($('t').value===t){$('t').value='';$('t').oninput()}$('ms').scrollTop=$('ms').scrollHeight;return mawaru(++ban)}
 if(r.s===401||r.s===423)return mawaru(++ban);
 $('kaku-e').textContent=r.s===429?'少し待ってから送ってね。':'送れたか分かりませんでした。上に出ていなければ、もういちど送ってね。'}
$('deru').onclick=async()=>{if(!confirm(dai>1?'この端末だけ、この部屋から出ますか？\n\nほかの端末では、そのまま使えます。もういちど入るには、8けたの番号がいります。':'この部屋から出ますか？\n\nもういちど入るには、招待リンクと合言葉がいります。'))return;
 const t=tok,r=await q({op:'leave',tok:t});if(r.s!==200&&r.s!==401)return alert(TSU);
 hazusu(t);clearTimeout(tokei);ban++;if(hs.length)return hajime();
 try{await (await todoke())?.unsubscribe()}catch{}
 $('ms').replaceChildren();annai('部屋から出ました','また入るときは、招待リンクを開いてね。',hajime,'番号や招待リンクで入る')};
$('heyakeshi').onclick=async()=>{const t=tok;if(!confirm('「'+$('ban-na').textContent+'」を消しますか？\n\n入っている人みんなが使えなくなり、メッセージも見られなくなります。\n消すと、新しい部屋をまた1つ作れます。\n\nこの部屋だけ消えます。ほかの部屋は、そのままです。'))return;
 const r=await q({op:'heyakeshi',tok:t});if(r.s===423)return alert(yoru(r)[1]);if(r.s!==200)return alert(TSU);
 hazusu(t);clearTimeout(tokei);ban++;if(hs.length){alert('部屋を消しました。');return hajime()}
 try{await (await todoke())?.unsubscribe()}catch{}
 $('ms').replaceChildren();annai('部屋を消しました','ほかの部屋に入るときは、招待リンクを開いてね。',hajime,'番号や招待リンクで入る')};
for(const x of['pointerdown','keydown'])addEventListener(x,()=>{osareta=Date.now()});
document.addEventListener('visibilitychange',()=>{clearTimeout(tokei);if(!document.hidden&&tok){mita();hokaMiru();osareta=Date.now();mawaru(++ban)}});
addEventListener('hashchange',()=>{if(shoutai())hajime()});
setInterval(()=>{if(!document.hidden&&hs.length>1&&!$('ban').hidden)hokaMiru()},60000);

// ホーム画面のアイコンと、お知らせの数字
const SW='serviceWorker'in navigator&&location.protocol.startsWith('http')?navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).catch(()=>null):Promise.resolve(null);
const TODOKU='PushManager'in window&&'Notification'in window;
const todoke=async()=>{const r=await SW;return r&&TODOKU?r.pushManager.getSubscription():null};
const mita=()=>{SW.then(r=>r?.active?.postMessage('mita'))};
const oshMiru=on=>{$('osh').textContent='お知らせ：'+(on?'入':'切');$('osh').setAttribute('aria-pressed',on)};
$('uchi-i').open=navigator.standalone===false;
$('osh').hidden=!TODOKU;oshMiru(false);
// お知らせの入・切は、入っている部屋ぜんぶに効く。renraku.kosh は「管理のお知らせをこの端末で受けている」、renraku.osh の 0 は「メッセージのお知らせは切」の印。届け先は端末に1つなので、管理のほうで使っている間は消さない
const shi=(k,v)=>{try{return v===undefined?localStorage.getItem(k):v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch{return null}};
const oshOkuru=async e=>(await Promise.all(hs.map(h=>q({op:'push',tok:h.tok,e})))).every(r=>r.s===200||r.s===401);
const oshHajime=async()=>{const s=await todoke();if(!s||!tok||shi('renraku.osh')==='0')return;oshMiru(await oshOkuru(s.endpoint))};
$('osh').onclick=async()=>{const b=$('osh');if(b.disabled)return;b.disabled=true;
 try{
  // 許可のお願いは、押したすぐあとでないと出せない
  const ok=Notification.permission==='granted'||await Notification.requestPermission()==='granted';
  if(!ok)return alert('お知らせが許可されていません。学校のiPadでは、止められていることがあります。');
  const s=await todoke();
  if(s&&b.getAttribute('aria-pressed')==='true'){if(!await oshOkuru(null))return alert(TSU);if(shi('renraku.kosh'))shi('renraku.osh','0');else await s.unsubscribe();return oshMiru(false)}
  const k=await q({op:'kagi',tok});if(k.s!==200)return alert(TSU);
  const n=s||await (await SW).pushManager.subscribe({userVisibleOnly:true,applicationServerKey:Uint8Array.from(atob(k.pub.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))});
  if(!await oshOkuru(n.endpoint)){if(!shi('renraku.kosh'))await n.unsubscribe();return alert(TSU)}
  shi('renraku.osh',null);oshMiru(true);
 }catch{alert('この端末では、お知らせを使えませんでした。')}finally{b.disabled=false}};
$('home').onclick=async()=>{const r=await q({op:'utsuru',tok});if(r.s!==200)return alert(TSU);$('uchi-h').textContent=r.h.slice(0,4)+' '+r.h.slice(4);tanMiru();$('uchi-l').onclick=()=>kopi($('uchi-l'),MOTO,'連絡板のリンクをコピー');
 $('uchi-c').onclick=()=>kopi($('uchi-c'),r.h,'番号をコピー');
 nokori=Date.now()+6e5;clearInterval(kazoe);const f=()=>{const n=Math.max(0,Math.ceil((nokori-Date.now())/1000));$('uchi-j').textContent=n?'あと'+(n>=60?Math.ceil(n/60)+'分':n+'秒')+'使えます。使えるのは1回です。':'時間がすぎました。もどって、もういちど押すと、新しい番号が出ます。';if(!n||$('uchi').hidden)clearInterval(kazoe)};miseru('uchi');scrollTo(0,0);f();kazoe=setInterval(f,1000)};
$('atarashii-b').onclick=()=>{hs[0].ta=ta;nokosu();$('atarashii').hidden=true};
$('atarashii-m').onclick=()=>$('home').click();
$('uchi-z').onclick=async()=>{if(!confirm('この端末だけを残して、ほかの端末を全部外しますか？\n\n外した端末で使うには、もういちど番号がいります。'))return;$('uchi-z').disabled=true;const r=await q({op:'hazusu',tok});$('uchi-z').disabled=false;if(r.s!==200)return alert(TSU);dai=1;ta=0;hs[0].ta=0;nokosu();$('atarashii').hidden=true;tanMiru();$('uchi-t').textContent='外しました。今は、この端末だけです。';$('uchi-h').textContent='－';nokori=0;$('uchi-j').textContent='番号も使えなくしました。もどって、もういちど「端末を足す」を押すと、新しい番号が出ます。';clearInterval(kazoe)};
$('namae').onclick=async()=>{const n=await kiku('新しいニックネーム（10文字まで）','前のメッセージの名前も変わります。',me,20);if(n===null||n.trim()===me)return;
 const r=await q({op:'namae',tok,n});if(r.s===200)return mawaru(++ban);
 alert({400:'ニックネームは、1文字から10文字で入れてね。',409:'そのニックネームは、もう使われています。'}[r.s]||TSU)};
// コピーが止められている画面では、文字をえらんでコピーする
async function kopi(b,t,moto){let ok=true;try{await navigator.clipboard.writeText(t)}catch{const i=el('textarea');i.value=t;i.readOnly=true;(b.closest('dialog')||document.body).append(i);i.select();try{ok=document.execCommand('copy')}catch{ok=false}i.remove()}
 b.textContent=ok?'コピーしました':'コピーできませんでした。長押しでコピーしてね';setTimeout(()=>{b.textContent=moto},2500)}
const sasouE=(i,p,r={})=>{const l=MOTO+'#i='+i;$('sasou-l').value=l;$('sasou-p').textContent=p?'：「'+p+'」':'（忘れたときは、'+(r.saku?'部屋を作った「'+r.saku+'」か、':'')+'管理人'+(r.kan?'「'+r.kan+'」':'')+'に聞いてね）';$('sasou-c').onclick=()=>kopi($('sasou-c'),l,'リンクをコピー');$('sasou-q').onclick=()=>qrDasu(hs[0]?.name||'部屋',l);$('sasou-d').showModal()};
// iPhoneやiPadは、ブラウザとホーム画面のアイコンで記録が別になる。QRコードはブラウザで開くので、アイコンで使う人にはリンクをコピーしてもらう
$('hairu-c').onclick=()=>kopi($('hairu-c'),MOTO+'#i='+sasoi,'招待リンクをコピー');
$('sasou-t').onclick=()=>$('sasou-d').close();
$('sasou').onclick=async()=>{const t=tok,r=await q({op:'sasou',tok:t});if(t!==tok)return;if(r.s===200)return sasouE(r.i,r.p,r);if(r.s===401||r.s===423)return mawaru(++ban);alert(TSU)};
$('tsuku-f').onsubmit=async e=>{e.preventDefault();if(isogashi)return;isogashi=true;const b=$('tsuku-f').querySelector('button'),p=$('tsuku-p').value;b.disabled=true;$('tsuku-e').textContent='';
 const r=await q({op:'tsuku',tok,name:$('tsuku-n').value,pass:p});isogashi=false;b.disabled=false;
 if(r.s===200){$('tsuku-f').reset();$('tsuku').open=false;await haitta(r.tok,r.i);return sasouE(r.i,p.trim())}
 $('tsuku-e').textContent={400:'名前は1文字から20文字、合言葉は4文字以上で入れてね。',401:'今の部屋から出ています。もどって、ほかの部屋を開いてね。',403:'今は、管理人だけが部屋を作れます。',409:'部屋を作れるのは、1人3つまでです。自分で作った部屋を開いて「この部屋を消す」を押すと、また作れます。',410:'部屋がいっぱいです。管理人に聞いてね。',423:yoru(r)[1]}[r.s]||TSU};
const modoru=()=>{if(!yasumi)return miseru('ban');miseru('annai');hajime()};
$('uchi-b').onclick=modoru;
// 名前の横の「もどる」は、下の「もどる」と同じ動き
for(const b of document.querySelectorAll('.modoru'))b.onclick=()=>$(b.dataset.b).click();
for(const b of document.querySelectorAll('.kan-b'))b.onclick=()=>{location.href='kanri.html'};
$('hairu-n').onclick=bangoE;$('bango-b').onclick=()=>hajime();
// 招待リンクか、8けたの番号を入れて部屋に入る
const ireru=(f,inp,er)=>{$(f).onsubmit=async e=>{e.preventDefault();const b=$(f).querySelector('button'),v=$(inp).value.normalize('NFKC'),i=(v.match(/#i=([0-9a-f]{32})/)||[])[1],h=v.replace(/[\s-]/g,'');$(er).textContent='';
 if(i){$(inp).value='';history.replaceState(null,'',location.pathname+location.search+'#i='+i);return hajime()}
 if(!/^\d{8}$/.test(h)){$(er).textContent='招待リンクか、8けたの番号を入れてね。';return}
 b.disabled=true;const r=await q({op:'tsuita',h,toks:hs.map(x=>x.tok)});b.disabled=false;
 if(r.s===200){$(inp).value='';sasoi='';const x=hs.find(x=>x.tok===r.tok);if(x){erabu(x);miseru('annai');kesuHash();return hajime()}return haitta(r.tok)}
 $(er).textContent={404:'番号がちがうか、もう使えない番号です。新しい番号を出してもらってね。',423:yoru(r)[1],429:'まちがいが続いたので、10分たってから ためしてね。'}[r.s]||TSU}};
for(const b of document.querySelectorAll('.na-b'))b.onclick=()=>{$('na-f').reset();$('na-e').textContent='';$('na-d').showModal()};
$('na-y').onclick=()=>$('na-d').close();
$('na-f').onsubmit=async e=>{e.preventDefault();const b=$('na-f').querySelector('button');b.disabled=true;$('na-e').textContent='';const r=await q({op:'nahairu',na:$('na-n').value,p:$('na-p').value,n:$('na-i').value,toks:hs.map(x=>x.tok)});b.disabled=false;
 if(r.s===200){$('na-d').close();sasoi='';const x=hs.find(x=>x.tok===r.tok);if(x){erabu(x);miseru('annai');kesuHash();return hajime()}return haitta(r.tok,r.i)}
 $('na-e').textContent={400:'部屋の名前と合言葉を入れてね。ニックネームは10文字までです。',403:'入れませんでした。部屋の名前か合言葉がちがうか、この入り方を使えない部屋です。招待リンクなら入れます。',409:'そのニックネームは、もう使われています。それが自分なら、使っている端末で「端末を足す」を押して、番号で入ってね。',410:'部屋がいっぱいです（10人まで）。',423:'今はお休みの時間です。',429:'まちがいが多いので、少しお休み中です。10分たってから試すか、招待リンクで入ってね。'}[r.s]||TSU};
ireru('bango-f','bg','bango-e');ireru('shotai-f','sl','shotai-e');ireru('fuyasu','fu','fu-e');
const ichiran=()=>$('heya-l').replaceChildren(...hs.map((h,n)=>{const li=el('li'),b=el('button',n?'usui':'',h.name||'部屋');b.type='button';if(!n)b.append(el('span','ima','今の部屋'));else if(h.atara)b.append(el('span','kazu-maru',h.atara));b.onclick=()=>{if(!n)return modoru();erabu(h);miseru('annai');hajime()};li.append(b);return li}));
$('erabi').onclick=async()=>{ichiran();$('tsuku').hidden=!tsu;$('tsuku-e').textContent='';$('fu-e').textContent='';miseru('heyas');await hokaMiru();if(!$('heyas').hidden)ichiran()};
$('heyas-b').onclick=modoru;
// 入るのをやめたら、前の部屋か、最初の画面へ
$('hairu-b').onclick=()=>{$('hairu-f').reset();$('hairu-e').textContent='';kesuHash();hajime()};
hajime();oshHajime();
