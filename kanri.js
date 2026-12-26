'use strict';
const API=location.hostname==='127.0.0.1'?'http://127.0.0.1:8798/':'https://renraku.nakama-no-shima.workers.dev/';
const MOTO=location.hostname==='127.0.0.1'?new URL('./',location.href).href:API;
const $=i=>document.getElementById(i),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e};
let key='',room='',mieru=null; // 鍵は画面を閉じると消える
const q=async(op,b={},ms=12000)=>{let r;try{const x=await fetch(API,{method:'POST',body:JSON.stringify({op,key,...b}),signal:AbortSignal.timeout(ms)});r={s:x.status,...await x.json()}}catch{r={s:0}}
 $('kan-e').textContent=r.s===200?'':{0:'つながりませんでした。',400:'入れた内容を確かめてください。',404:'見つかりませんでした。もう消えているかもしれません。',503:'預かり所の準備ができていないか、混み合っています。'}[r.s]||'できませんでした（'+r.s+'）。';return r};
const ji=h=>h===24?'夜12時':h<4?'夜中'+h+'時':h<12?'朝'+h+'時':h===12?'昼12時':h<18?'昼'+(h-12)+'時':'夜'+(h-12)+'時';
const botan=(x,c,f)=>{const b=el('button',c,x);b.type='button';b.onclick=async()=>{b.disabled=true;try{await f()}finally{b.disabled=false}};return b};
const hiji=t=>new Date(t).toLocaleString('ja-JP',{month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit'});

$('kagi-f').onsubmit=async e=>{e.preventDefault();key=$('key').value;const r=await q('k.rooms');
 if(r.s!==200){$('kagi-e').textContent=r.s===401?'鍵がちがいます。':$('kan-e').textContent;key='';return}
 $('key').value='';$('kagi-e').textContent='';$('kagi').hidden=true;$('kan').hidden=false;try{localStorage.setItem('renraku.kan','1')}catch{}heyas(r)};
// この端末で入っている部屋。連絡板の画面と同じ記録を使う
const HS='renraku.v2',yomu=()=>{try{const v=JSON.parse(localStorage.getItem(HS));return Array.isArray(v)?v.filter(h=>h&&typeof h.tok==='string'):[]}catch{return[]}};
// どの部屋にも入っていなければ、もどる先が無いので出さない
for(const b of document.querySelectorAll('.modoru')){b.hidden=!yomu().length;b.onclick=()=>{location.href='./'}}
async function hairu(id){
 let r=await q('k.hairu',{room:id,toks:yomu().map(h=>h.tok)});
 if(r.s===200&&!r.tok&&r.mae){if(!confirm('前に使った「'+r.mae+'」として入りますか？\n\n前に入っていた端末やアイコンからは、出ることになります。'))return;r=await q('k.hairu',{room:id,modoru:true})}
 else if(r.s===200&&!r.tok){const n=prompt('この部屋で使うニックネーム（10文字まで）\n合言葉はいりません。');if(n===null)return;r=await q('k.hairu',{room:id,n});
  const e={400:'ニックネームは、1文字から10文字で入れてください。',409:'そのニックネームは、もう使われています。前の自分に戻るときは、「見る」を押して、入っている人の「入り直しの番号」を使ってください。',410:'部屋がいっぱいです（10人まで）。'}[r.s];if(e)$('kan-e').textContent=e}
 if(!r.tok){if(r.s!==200)$('kan-e').scrollIntoView({block:'center'});return}
 const hs=yomu(),h=hs.find(h=>h.tok===r.tok)||{tok:r.tok,mita:0};h.i=r.i;
 try{localStorage.setItem(HS,JSON.stringify([h,...hs.filter(x=>x!==h)]))}catch{$('kan-e').textContent='この画面では記録を残せないので、入れません。';return}
 location.href='./'}
$('jibun').onclick=()=>hairu(room);
$('toji').onclick=()=>location.reload();
function heyas({rooms:rs,kodomo}){$('kodomo').parentNode.hidden=kodomo===undefined;$('kodomo').checked=!!kodomo;if(!rs.length)$('tsukuru').open=true;$('heyas').replaceChildren(...rs.map(r=>{const li=el('li'),d=el('div','',r.name+'（'+r.nin+'人）');if(r.kom)d.append(el('div','kom','こまった '+r.kom+'件'));if(r.tsukuri)d.append(el('div','usui-ji','作った人：'+r.tsukuri));const g=el('div','futatsu');li.append(d,g);g.append(botan('入る','',()=>hairu(r.id)),botan('見る','usui',async()=>{await hiraku(r.id);if(room===r.id)$('heya').scrollIntoView({behavior:'smooth',block:'start'})}));return li}))}
const ichiran=async()=>{const r=await q('k.rooms');if(r.s===200)heyas(r)};
$('kodomo').onchange=async()=>{const on=$('kodomo').checked;$('kodomo').disabled=true;const r=await q('k.kodomo',{on});$('kodomo').disabled=false;if(r.s!==200)$('kodomo').checked=!on};
async function hiraku(id){const r=await q('k.view',{room:id});if(r.s!==200)return;room=id;mieru=r;$('heya').hidden=false;$('hn').textContent=r.name;$('sha').checked=r.sha;$('fil').checked=r.fil;$('tsukuri').textContent=r.tsukuri?'作った人：'+r.tsukuri:'';$('pass-e').textContent='';$('hito-h').textContent='入っている人（'+r.members.length+'人）';jikanMiru(r);$('link').value=MOTO+'#i='+r.inv;
 $('hito').replaceChildren(...(r.members.length?r.members.map(m=>{const li=el('li');const d=el('div','',m.nick+(m.oya?'（管理者）':'')),g=el('div','futatsu');d.append(el('div','usui-ji',hiji(m.at)+' に入った'));li.append(d,g);g.append(botan('入り直しの番号','usui',async()=>{if(!confirm(m.nick+' の入り直しの番号を出しますか？\n\n記録が消えたり、端末を替えたりした人が、同じ名前で戻るための番号です。本人だけに伝えてください。'))return;const x=await q('k.bango',{room,id:m.id});if(x.s!==200)return;d.querySelector('.bg')?.remove();const b=el('div','bg');b.append(el('strong','',x.h.slice(0,4)+' '+x.h.slice(4)),el('div','usui-ji','24時間、1回だけ使えます。連絡板を開いて「もう入っている人」に入れてもらってください。番号で入ると、前の端末からは出ます。'));d.append(b)}),botan('参加を止める','usui',async()=>{if(!confirm(m.nick+' の参加を止めますか？\n\n入り直せないように、招待リンクも新しくなります。前のリンクは使えなくなります。'))return;const x=await q('k.stop',{room,id:m.id});if(x.s===200){await hiraku(room);await ichiran()}}));return li}):[el('li','','まだだれもいません')]));kakikomi()}
// 送られたファイルを、切れはしからつないで保存する
const ABUNAI=/\.(exe|com|scr|bat|cmd|ps1|vbs|vbe|js|jse|wsf|hta|msi|msix|lnk|reg|jar|app|dmg|pkg|command|sh|apk|iso|xhtml|svg|html?)$/i;
const filE=m=>{const n=m.t.replace('【ファイル】','').split('\n')[0].replace(/[\/\\:*?"<>|]/g,'_').replace(/[. ]+$/,'')||'ファイル',h=room,b=botan('ファイルを保存','usui',async()=>{
 if(ABUNAI.test(n)&&!confirm('「'+n+'」は、開くと動く種類のファイルです。\n\n送った人に確かめてから開いてください。保存しますか？'))return;
 const u=[];for(let i=0;i<m.fil;i++){b.textContent='受け取っています… '+(i+1)+' / '+m.fil;const x=await q('k.ftoru',{room:h,id:m.id,i},45000);if(x.s!==200){b.textContent='受け取れませんでした。もういちど';return}u.push(Uint8Array.from(atob(x.d),c=>c.charCodeAt(0)))}
 const f=new File(u,n,{type:'application/octet-stream'}),l=URL.createObjectURL(f),a=el('a');a.href=l;a.download=n;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(l),60000);b.textContent='保存しました。もういちど保存'});return b};
function kakikomi(){const ms=mieru.ms.filter(m=>!$('komdake').checked||m.kom.length).reverse();
 $('kms').replaceChildren(...(ms.length?ms.map(m=>{const li=el('li'),d=el('div');d.append(el('div','u',m.n+'　'+hiji(m.at)),el('div','b',m.t));if(m.pic){const b=botan('写真を見る','usui',async()=>{const x=await q('k.pic',{room,id:m.id});if(x.s===200){const i=el('img','kpic');i.src='data:image/jpeg;base64,'+x.d;i.alt='写真';b.replaceWith(i)}});d.append(b)}if(m.fil)d.append(filE(m));if(m.gone)d.append(el('div','kom','本人が消した'));if(m.kom.length){d.append(el('div','kom','こまった：'+m.kom.join('、')+(m.mi?'':'（確認ずみ）')));if(m.mi)d.append(botan('確認した','usui',async()=>{const x=await q('k.kakunin',{room,id:m.id});if(x.s===200){await hiraku(room);await ichiran()}}))}
  li.append(d,botan('消す','kesu',async()=>{if(!confirm('この書き込みを消しますか？\n\n元に戻せません。記録が要るときは、先に画面の写真をとってください。'))return;const x=await q('k.del',{room,id:m.id});if(x.s===200){await hiraku(room);await ichiran()}}));return li}):[el('li','','ありません')]))}
for(const x of['sha','fil'])$(x).onchange=async()=>{const on=$(x).checked;$(x).disabled=true;const r=await q('k.'+x,{room,on});$(x).disabled=false;if(r.s!==200)$(x).checked=!on};
$('pass').onclick=async()=>{const pass=prompt('新しい合言葉（4文字以上）\n\nもう入っている人は、そのまま使えます。');if(pass===null)return;const r=await q('k.pass',{room,pass});$('pass-e').textContent=r.s===200?'合言葉を変えました。これから入る人には、新しい合言葉を伝えてください。':r.s===400?'合言葉は、4文字から40文字で入れてください。':'変えられませんでした。'};
// 使える時間。前の預かり所は時間を返さないので、そのときは出さない
for(let h=0;h<25;h++){if(h<24)$('ake').append(new Option(ji(h),h));if(h)$('shime').append(new Option(ji(h),h))}
const zutto=()=>{$('jikan-s').hidden=$('zutto').checked;$('jikan-e').textContent=''};
function jikanMiru(r){$('jikan').hidden=r.a===undefined;if(r.a===undefined)return;const z=r.a===0&&r.o===24;$('zutto').checked=z;$('ake').value=z?6:r.a;$('shime').value=z?21:r.o;zutto()}
$('zutto').onchange=zutto;$('ake').onchange=$('shime').onchange=()=>{$('jikan-e').textContent=''};
$('jikan-b').onclick=async()=>{const z=$('zutto').checked,a=z?0:+$('ake').value,o=z?24:+$('shime').value,e=$('jikan-e');
 if(a>=o){e.textContent='おわりは、はじまりより後の時間にしてください。';return}
 $('jikan-b').disabled=true;const r=await q('k.jikan',{room,a,o});$('jikan-b').disabled=false;
 e.textContent=r.s===200?'決めました。'+(a===0&&o===24?'1日中':ji(a)+'から'+ji(o)+'まで')+'使えます。':'決められませんでした。'};
$('komdake').onchange=kakikomi;
$('make').onsubmit=async e=>{e.preventDefault();const b=$('make').querySelector('button');b.disabled=true;const r=await q('k.make',{name:$('mname').value,pass:$('mpass').value});b.disabled=false;if(r.s===200){$('make').reset();$('tsukuru').open=false;await ichiran();await hiraku(r.room)}};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('link').value);$('copy').textContent='コピーしました'}catch{$('link').focus();$('link').select();let ok=false;try{ok=document.execCommand('copy')}catch{}$('copy').textContent=ok?'コピーしました':'色の付いたリンクをコピーしてね'}setTimeout(()=>{$('copy').textContent='リンクをコピー'},2500)};
$('rename').onclick=async()=>{const name=prompt('部屋の新しい名前（20文字まで）',mieru.name);if(name===null)return;const r=await q('k.name',{room,name});if(r.s===400)$('kan-e').textContent='部屋の名前は、1文字から20文字までです。顔文字は、見た目より文字数が多いことがあります。';if(r.s===200){await hiraku(room);await ichiran()}};
$('relink').onclick=async()=>{if(!confirm('招待リンクを作り直しますか？\n\n前のリンクは使えなくなります。もう入っている人は、そのまま使えます。'))return;const r=await q('k.link',{room});if(r.s===200)await hiraku(room)};
$('delroom').onclick=async()=>{if(!confirm('「'+mieru.name+'」を消しますか？\n\n書き込みも全部消えて、元に戻せません。'))return;const r=await q('k.delroom',{room});if(r.s===200){$('heya').hidden=true;room='';await ichiran()}};
