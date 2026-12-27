'use strict';
const API=location.hostname==='127.0.0.1'?'http://127.0.0.1:8798/':'https://renraku.nakama-no-shima.workers.dev/';
const MOTO=location.hostname==='127.0.0.1'?new URL('./',location.href).href:API;
const $=i=>document.getElementById(i),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e};
let key='',room='',mieru=null;
// 鍵はこのタブの中だけに置く。タブを閉じるか、1時間さわらないか、「鍵をかける」で消える
const KG='renraku.kagi',JIKAN=36e5;let saigo=0;
const oboeru=()=>{saigo=Date.now();try{sessionStorage.setItem(KG,JSON.stringify({k:key,t:saigo}))}catch{}};
const wasureru=()=>{try{sessionStorage.removeItem(KG)}catch{}};
const oboeta=()=>{try{const v=JSON.parse(sessionStorage.getItem(KG));if(v&&typeof v.k==='string'&&Date.now()-v.t<JIKAN)return v.k}catch{}wasureru();return''};
const q=async(op,b={},ms=12000)=>{let r;try{const x=await fetch(API,{method:'POST',body:JSON.stringify({op,key,...b}),signal:AbortSignal.timeout(ms)});r={s:x.status,...await x.json()}}catch{r={s:0}}
 if(r.s===200)oboeru();else if(r.s===401)wasureru();
 $('kan-e').textContent=r.s===200?'':{0:'つながりませんでした。',400:'入れた内容を確かめてください。',404:'見つかりませんでした。もう消えているかもしれません。',503:'預かり所の準備ができていないか、混み合っています。'}[r.s]||'できませんでした（'+r.s+'）。';return r};
// 文字を1つ入れてもらう。ブラウザの入力の窓（prompt）は、出せない画面があるので使わない。やめたら null
const kiku=(dai,setsu,ne='',max=40,min=1)=>new Promise(k=>{const d=el('dialog','kiku'),h=el('h2','',dai),f=el('form'),i=el('input'),g=el('div','gyo'),y=el('button','usui','やめる'),o=el('button','','決める');let r=null;
 i.value=ne;i.required=true;i.maxLength=max;i.minLength=min;i.autocomplete='off';i.setAttribute('autocapitalize','off');i.setAttribute('aria-label',dai);y.type='button';y.onclick=()=>d.close();f.onsubmit=e=>{e.preventDefault();r=i.value;d.close()};
 d.onclose=()=>{d.remove();k(r)};g.append(y,o);f.append(i,g);d.append(h,...(setsu?[el('p','',setsu)]:[]),f);document.body.append(d);d.showModal();i.focus();i.select()});
const ji=h=>h===24?'夜12時':h<4?'夜中'+h+'時':h<12?'朝'+h+'時':h===12?'昼12時':h<18?'昼'+(h-12)+'時':'夜'+(h-12)+'時';
const botan=(x,c,f)=>{const b=el('button',c,x);b.type='button';b.onclick=async()=>{b.disabled=true;try{await f()}finally{b.disabled=false}};return b};
const hiji=t=>new Date(t).toLocaleString('ja-JP',{month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit'});

async function akeru(k){key=k;const r=await q('k.rooms');
 if(r.s!==200){$('kagi-e').textContent=r.s===401?'鍵がちがいます。':$('kan-e').textContent;key='';return}
 $('key').value='';$('kagi-e').textContent='';if(r.osh)koshHajime();$('kagi').hidden=true;$('kan').hidden=false;try{localStorage.setItem('renraku.kan','1')}catch{}heyas(r)}
$('kagi-f').onsubmit=e=>{e.preventDefault();return akeru($('key').value)};
// 開いたままで1時間たったら、鍵をかける
const kireta=()=>{if(key&&saigo&&Date.now()-saigo>=JIKAN){wasureru();location.reload()}};
setInterval(kireta,6e4);addEventListener('visibilitychange',kireta);addEventListener('pageshow',e=>{if(e.persisted)kireta()});
// この端末で入っている部屋。連絡板の画面と同じ記録を使う
const HS='renraku.v2',yomu=()=>{try{const v=JSON.parse(localStorage.getItem(HS));return Array.isArray(v)?v.filter(h=>h&&typeof h.tok==='string'):[]}catch{return[]}};
// どの部屋にも入っていなければ、もどる先が無いので出さない
for(const b of document.querySelectorAll('.modoru')){b.hidden=!yomu().length;b.onclick=()=>{location.href='./'}}
let hairuH='';
const jibunE=e=>{$('jibun-e').textContent=e};
async function hairu(id){
 const r=await q('k.hairu',{room:id,toks:yomu().map(h=>h.tok)});if(r.s!==200)return;if(r.tok)return haitta(r);
 hairuH=id;jibunE('');$('jibun-n').value='';$('jibun-h').textContent=r.hito.length?'この中に、もう自分はいますか？':'ニックネームを決めてください';$('jibun-h').nextElementSibling.hidden=!r.hito.length;$('jibun-f').querySelector('label').firstChild.textContent=(r.hito.length?'いないとき：はじめて使う':'この部屋で使う')+'ニックネーム（10文字まで）';
 $('jibun-l').replaceChildren(...r.hito.map(m=>botan(m.nick+(m.oya?'（前に選んだ自分）':''),m.oya?'':'usui',async()=>{if(!confirm('「'+m.nick+'」として入ります。\n\n書いたものは「'+m.nick+'」の名前で出ます。自分の名前でまちがいないですか？'))return;const x=await q('k.hairu',{room:id,id:m.id});x.tok?haitta(x):jibunE('入れませんでした。もういちど試してください。')})));
 $('jibun-d').showModal()}
$('jibun-y').onclick=()=>$('jibun-d').close();
$('jibun-f').onsubmit=async e=>{e.preventDefault();const b=$('jibun-f').querySelector('button');b.disabled=true;const r=await q('k.hairu',{room:hairuH,n:$('jibun-n').value});b.disabled=false;if(r.tok)return haitta(r);
 jibunE({400:'ニックネームは、1文字から10文字で入れてください。',409:'そのニックネームは、もう使われています。それが自分なら、上の名前を押してください。',410:'部屋がいっぱいです（10人まで）。'}[r.s]||'つながりませんでした。もういちど試してください。')};
function haitta(r){
 const hs=yomu(),h=hs.find(h=>h.tok===r.tok)||{tok:r.tok,mita:0};h.i=r.i;
 try{localStorage.setItem(HS,JSON.stringify([h,...hs.filter(x=>x!==h)]))}catch{$('jibun-d').close();$('kan-e').textContent='この画面では記録を残せないので、入れません。';return}
 location.href='./'}
$('jibun').onclick=()=>hairu(room);
$('kaki-b').onclick=()=>$('kaki-h').scrollIntoView({behavior:'smooth',block:'start'});
$('toji').onclick=()=>{wasureru();location.reload()};
function heyas({rooms:rs,kodomo,osh}){$('kosh').parentNode.hidden=$('kosh-e').hidden=$('kosh-k').hidden=!osh;if(osh)koshMiru(osh);$('kodomo').parentNode.hidden=kodomo===undefined;$('kodomo').checked=!!kodomo;if(!rs.length)$('tsukuru').open=true;$('heyas').replaceChildren(...rs.map(r=>{const li=el('li'),d=el('div','',r.name+'（'+r.nin+'人）');if(r.kom)d.append(el('div','kom','こまった '+r.kom+'件'));if(r.tsukuri)d.append(el('div','usui-ji','作った人：'+r.tsukuri));if(r.kie)d.append(el('div','kom','作った人が消した部屋（'+hiji(r.kie)+' に全部消えます）'));const g=el('div','futatsu');li.append(d,g);g.append(botan('入る','',()=>hairu(r.id)),botan('メッセージ・設定','usui',async()=>{await hiraku(r.id);if(room===r.id)$('heya').scrollIntoView({behavior:'smooth',block:'start'})}));return li}))}
const ichiran=async()=>{const r=await q('k.rooms');if(r.s===200)heyas(r)};
$('kodomo').onchange=async()=>{const on=$('kodomo').checked;$('kodomo').disabled=true;const r=await q('k.kodomo',{on});$('kodomo').disabled=false;if(r.s!==200)$('kodomo').checked=!on};
// 新しい部屋のお知らせ。届け先は端末に1つで、連絡板のお知らせと同じものを使う（印の意味は ban.js）
const TODOKU='serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window;
const SW=TODOKU?navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).catch(()=>null):Promise.resolve(null);
const shi=(k,v)=>{try{return v===undefined?localStorage.getItem(k):v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch{return null}};
const koshOkuru=s=>{const{endpoint:e,keys:{p256dh:p,auth:a}}=s.toJSON();return q('k.osh',{on:true,e,p,a})};
const kekka=r=>r>=200&&r<300?'送れました':'送れませんでした（'+r+'）';
const koshMiru=o=>{$('kosh-k').textContent='お知らせを受ける端末：'+o.dai+'台'+(o.at?'。最後に部屋ができたのは '+hiji(o.at)+'：'+(o.r.length?o.r.map(kekka).join('、'):'受ける端末が無かったので、送っていません'):'')};
$('kosh-t').onclick=async()=>{const b=$('kosh-t'),iu=t=>{$('kosh-e').textContent=t};b.disabled=true;iu('送っています…');
 try{const s=await(await SW)?.pushManager.getSubscription(),r=s?await q('k.tameshi',{e:s.endpoint},20000):{s:404};
  iu(r.s===404?'この端末は登録されていません。上の印を一度外して、もう一度付けてください。':r.s!==200?'送れませんでした。もういちど試してください。':r.r>=200&&r.r<300?'送りました。1分待っても出ないときは、端末の「設定」→「通知」→「連絡板」を見てください。':'送れませんでした（'+r.r+'）。この画面の写真をとってください。')}catch{iu('この端末では、お知らせを使えませんでした。')}finally{b.disabled=false}};
async function koshHajime(){
 if(!TODOKU){$('kosh').disabled=true;$('kosh-e').textContent=/iPhone|iPad|Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1?'iPhoneやiPadでは、ホーム画面の「連絡板」のアイコンから管理の画面を開くと使えます。':'このブラウザでは使えません。';return}
 const s=shi('renraku.kosh')&&await(await SW)?.pushManager.getSubscription();if(!s){shi('renraku.kosh',null);return}
 $('kosh').checked=(await koshOkuru(s)).s===200;$('kosh-t').hidden=!$('kosh').checked}
$('kosh').onchange=async()=>{const c=$('kosh'),on=c.checked,e=$('kosh-e'),iu=t=>{e.textContent=t};c.disabled=true;c.checked=!on;iu('');
 try{
  // 許可のお願いは、押したすぐあとでないと出せない
  if(on&&Notification.permission!=='granted'&&await Notification.requestPermission()!=='granted')return iu('お知らせが許可されていません。端末やブラウザの設定で、連絡板の通知を許可してください。');
  const w=await SW,mae=await w.pushManager.getSubscription();
  if(!on){if(mae){if((await q('k.osh',{on:false,e:mae.endpoint})).s!==200)return iu('切れませんでした。もういちど試してください。');if(shi('renraku.osh')==='0'){await mae.unsubscribe();shi('renraku.osh',null)}}shi('renraku.kosh',null);c.checked=false;return iu('お知らせを切りました。')}
  const k=await q('k.kagi');if(k.s!==200)return iu('入れられませんでした。もういちど試してください。');
  const s=mae||await w.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:Uint8Array.from(atob(k.pub.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))}),r=await koshOkuru(s);
  if(r.s!==200){if(!mae)await s.unsubscribe();return iu(r.s===410?'お知らせを受けられるのは10台までです。':'入れられませんでした。もういちど試してください。')}
  shi('renraku.kosh','1');if(!mae)shi('renraku.osh','0');c.checked=true;iu('入れました。友達や子どもが部屋を作ると、この端末に届きます。')
 }catch{iu('この端末では、お知らせを使えませんでした。')}finally{c.disabled=false;$('kosh-t').hidden=!c.checked;const r=await q('k.rooms');if(r.osh)koshMiru(r.osh)}};
let ireta;
const aiMiru=()=>{$('ai').hidden=mieru.ai===undefined;$('ai').textContent='合言葉：'+(mieru.ai||'まだ分かりません。次にだれかが合言葉で入ると、ここに出ます。すぐ見たいときは「合言葉を変える」で決め直してください。')};
const bgMiru=(n,h)=>{$('bg-n').textContent=n+' の入り直しの番号';$('bg-h').textContent=h.slice(0,4)+' '+h.slice(4);$('bg-c').onclick=()=>kopi($('bg-c'),h,'番号をコピー');$('bg-d').showModal()};
function detaMiru(ds=[]){$('deta-d').hidden=!ds.length;$('deta-h').textContent='出た人・削除した人（'+ds.length+'人）';$('deta').replaceChildren(...ds.map(m=>{const li=el('li'),d=el('div','',m.nick);d.append(el('div','usui-ji',hiji(m.at)+' に入った'));li.append(d,botan('戻す','usui',async()=>{const x=await q('k.modosu',{room,id:m.id});if(x.s===409)return alert('「'+m.nick+'」という名前の人が、今も入っています。\n\n今いるほうを使わないなら、先に「削除」してから戻してください。');if(x.s===410)return alert('部屋がいっぱいです（10人まで）。\n\n使っていない人を「削除」してから戻してください。');if(x.s!==200)return;await hiraku(room);await ichiran();bgMiru(m.nick,x.h)}));return li}))}
async function hiraku(id){const r=await q('k.view',{room:id});if(r.s!==200)return;room=id;mieru=r;$('heya').hidden=false;aiMiru();$('hn').textContent=r.name;$('sha').checked=r.sha;$('fil').checked=r.fil;$('na').checked=!!r.na;$('na').parentNode.hidden=r.na===undefined;$('na-e').textContent='';$('tsukuri').textContent=r.tsukuri?'作った人：'+r.tsukuri:'';$('pass-e').textContent='';$('hito-h').textContent='入っている人（'+r.members.length+'人）';jikanMiru(r);detaMiru(r.deta);if(ireta!==id){ireta=id;$('deta-d').open=false}$('link').value=MOTO+'#i='+r.inv;
 $('hito').replaceChildren(...(r.members.length?r.members.map(m=>{const li=el('li');const d=el('div','',m.nick+(m.oya?'（管理人）':'')),g=el('div','futatsu');d.append(el('div','usui-ji',hiji(m.at)+' に入った'+(m.dai>1?'・'+m.dai+'台で使用中':'')));li.append(d,g);g.append(botan('入り直しの番号','usui',async()=>{const x=await q('k.bango',{room,id:m.id});if(x.s===200)bgMiru(m.nick,x.h)}),botan('削除','kesu',async()=>{if(!confirm(m.nick+' を削除しますか？\n\nこの人の端末は、どれも使えなくなります。メッセージは残ります。\nまちがえたときは、下の「出た人・削除した人」から戻せます。\n\nもう入れたくない人のときは、このあと「リンクを作り直す」'+(mieru.na?'と「合言葉を変える」':'')+'も押してください。'))return;const x=await q('k.stop',{room,id:m.id});if(x.s===200){await hiraku(room);await ichiran()}}));return li}):[el('li','','まだだれもいません')]));kakikomi()}
// 送られたファイルを、切れはしからつないで保存する
const ABUNAI=/\.(exe|com|scr|bat|cmd|ps1|vbs|vbe|js|jse|wsf|hta|msi|msix|lnk|reg|jar|app|dmg|pkg|command|sh|apk|iso|xhtml|svg|html?)$/i;
const filE=m=>{const n=m.t.replace('【ファイル】','').split('\n')[0].replace(/[\/\\:*?"<>|]/g,'_').replace(/[. ]+$/,'')||'ファイル',h=room,b=botan('ファイルを保存','usui',async()=>{
 if(ABUNAI.test(n)&&!confirm('「'+n+'」は、開くと動く種類のファイルです。\n\n送った人に確かめてから開いてください。保存しますか？'))return;
 const u=[];for(let i=0;i<m.fil;i++){b.textContent='受け取っています… '+(i+1)+' / '+m.fil;const x=await q('k.ftoru',{room:h,id:m.id,i},45000);if(x.s!==200){b.textContent='受け取れませんでした。もういちど';return}u.push(Uint8Array.from(atob(x.d),c=>c.charCodeAt(0)))}
 const f=new File(u,n,{type:'application/octet-stream'}),l=URL.createObjectURL(f),a=el('a');a.href=l;a.download=n;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(l),60000);b.textContent='保存しました。もういちど保存'});return b};
function kakikomi(){const ms=mieru.ms.filter(m=>!$('komdake').checked||m.kom.length).reverse();
 $('kms').replaceChildren(...(ms.length?ms.map(m=>{const li=el('li'),d=el('div');d.append(el('div','u',m.n+'　'+hiji(m.at)),el('div','b',m.t));if(m.pic){const b=botan('写真を見る','usui',async()=>{const x=await q('k.pic',{room,id:m.id});if(x.s===200){const i=el('img','kpic');i.src='data:image/jpeg;base64,'+x.d;i.alt='写真';b.replaceWith(i)}});d.append(b)}if(m.fil)d.append(filE(m));if(m.gone)d.append(el('div','kom','本人が消した'));if(m.kom.length){d.append(el('div','kom','こまった：'+m.kom.join('、')+(m.mi?'':'（確認ずみ）')));if(m.mi)d.append(botan('確認した','usui',async()=>{const x=await q('k.kakunin',{room,id:m.id});if(x.s===200){await hiraku(room);await ichiran()}}))}
  li.append(d,botan('消す','kesu',async()=>{if(!confirm('このメッセージを消しますか？\n\n元に戻せません。記録が要るときは、先に画面の写真をとってください。'))return;const x=await q('k.del',{room,id:m.id});if(x.s===200){await hiraku(room);await ichiran()}}));return li}):[el('li','','ありません')]))}
for(const x of['sha','fil'])$(x).onchange=async()=>{const on=$(x).checked;$(x).disabled=true;const r=await q('k.'+x,{room,on});$(x).disabled=false;if(r.s!==200)$(x).checked=!on};
const NAE='合言葉は、8文字から40文字で入れてください。数字だけ、同じ文字だけ、部屋の名前と同じものは使えません。';
$('na').onchange=async()=>{const on=$('na').checked;$('na').checked=!on;$('na-e').textContent='';if(!on){const r=await q('k.nakiru',{room});if(r.s!==200)return;mieru.na=false;$('na').checked=false;$('na-e').textContent='切りました。もう入っている人は、そのまま使えます。これから入る人は、招待リンクと今の合言葉で入ります。';return}
 const pass=await kiku('この部屋の新しい合言葉（8文字以上）','リンクなしで入れるので、当てられにくい言葉にしてください。もう入っている人は、そのまま使えます。','',40,8);if(pass===null)return;const r=await q('k.pass',{room,pass,na:true});if(r.s===200){mieru.na=true;mieru.ai=pass.normalize('NFKC').trim();aiMiru();$('na').checked=true;$('na-e').textContent='できました。「'+mieru.name+'」と、新しい合言葉を伝えてください。連絡板のリンクを開いて「部屋の名前と合言葉で入る」を押すと入れます。'}else $('na-e').textContent=r.s===400?NAE:'変えられませんでした。'};
$('pass').onclick=async()=>{const pass=await kiku('新しい合言葉（'+(mieru.na?8:4)+'文字以上）','もう入っている人は、そのまま使えます。','',40,mieru.na?8:4);if(pass===null)return;const r=await q('k.pass',{room,pass});if(r.s===200){mieru.ai=pass.normalize('NFKC').trim();aiMiru()}$('pass-e').textContent=r.s===200?'合言葉を変えました。これから入る人には、新しい合言葉を伝えてください。':r.s===400?mieru.na?NAE:'合言葉は、4文字から40文字で入れてください。':'変えられませんでした。'};
// 使える時間。前の預かり所は時間を返さないので、そのときは出さない
for(let h=0;h<25;h++){if(h<24)$('ake').append(new Option(ji(h),h));if(h)$('shime').append(new Option(ji(h),h))}
const zutto=()=>{$('jikan-s').hidden=$('zutto').checked;$('jikan-e').textContent=''};
function jikanMiru(r){$('jikan').hidden=r.a===undefined;if(r.a===undefined)return;const z=r.a===0&&r.o===24;$('zutto').checked=z;$('ake').value=z?6:r.a;$('shime').value=z?22:r.o;zutto()}
$('zutto').onchange=zutto;$('ake').onchange=$('shime').onchange=()=>{$('jikan-e').textContent=''};
$('jikan-b').onclick=async()=>{const z=$('zutto').checked,a=z?0:+$('ake').value,o=z?24:+$('shime').value,e=$('jikan-e');
 if(a>=o){e.textContent='おわりは、はじまりより後の時間にしてください。';return}
 $('jikan-b').disabled=true;const r=await q('k.jikan',{room,a,o});$('jikan-b').disabled=false;
 e.textContent=r.s===200?'決めました。'+(a===0&&o===24?'1日中':ji(a)+'から'+ji(o)+'まで')+'使えます。':'決められませんでした。'};
$('komdake').onchange=kakikomi;
$('make').onsubmit=async e=>{e.preventDefault();const b=$('make').querySelector('button');b.disabled=true;const r=await q('k.make',{name:$('mname').value,pass:$('mpass').value});b.disabled=false;if(r.s===200){$('make').reset();$('tsukuru').open=false;await ichiran();await hiraku(r.room)}};
$('qr').onclick=()=>{$('qr-h').textContent='「'+mieru.name+'」に招待する';qrKaku($('qr-c'),$('link').value);$('qr-d').showModal()};
$('qr-t').onclick=()=>$('qr-d').close();
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('link').value);$('copy').textContent='コピーしました'}catch{$('link').focus();$('link').select();let ok=false;try{ok=document.execCommand('copy')}catch{}$('copy').textContent=ok?'コピーしました':'色の付いたリンクをコピーしてね'}setTimeout(()=>{$('copy').textContent='リンクをコピー'},2500)};
// コピーが止められている画面では、文字をえらんでコピーする
async function kopi(b,t,moto){let ok=true;try{await navigator.clipboard.writeText(t)}catch{const i=el('textarea');i.value=t;i.readOnly=true;(b.closest('dialog')||document.body).append(i);i.select();try{ok=document.execCommand('copy')}catch{ok=false}i.remove()}
 b.textContent=ok?'コピーしました':'長押しでコピーしてください';setTimeout(()=>{b.textContent=moto},2500)}
$('bg-t').onclick=()=>$('bg-d').close();
$('rename').onclick=async()=>{const name=await kiku('部屋の新しい名前（20文字まで）','',mieru.name);if(name===null)return;const r=await q('k.name',{room,name});if(r.s===400)$('kan-e').textContent='部屋の名前は、1文字から20文字までです。顔文字は、見た目より文字数が多いことがあります。';if(r.s===200){await hiraku(room);await ichiran()}};
$('relink').onclick=async()=>{if(!confirm('招待リンクを作り直しますか？\n\n前のリンクは使えなくなります。もう入っている人は、そのまま使えます。'))return;const r=await q('k.link',{room});if(r.s===200)await hiraku(room)};
$('delroom').onclick=async()=>{if(!confirm('「'+mieru.name+'」を消しますか？\n\nメッセージも全部消えて、元に戻せません。'))return;const r=await q('k.delroom',{room});if(r.s===200){$('heya').hidden=true;room='';await ichiran()}};
// 前に開いたタブなら、鍵を聞かずに開く
{const k=oboeta();if(k)akeru(k)}
