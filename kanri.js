'use strict';
const API=location.hostname==='127.0.0.1'?'http://127.0.0.1:8798/':'https://renraku.nakama-no-shima.workers.dev/';
const $=i=>document.getElementById(i),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e};
let key='',room='',mieru=null; // 鍵は画面を閉じると消える
const q=async(op,b={},ms=12000)=>{let r;try{const x=await fetch(API,{method:'POST',body:JSON.stringify({op,key,...b}),signal:AbortSignal.timeout(ms)});r={s:x.status,...await x.json()}}catch{r={s:0}}
 $('kan-e').textContent=r.s===200?'':{0:'つながりませんでした。',400:'入れた内容を確かめてください。',404:'見つかりませんでした。もう消えているかもしれません。',503:'預かり所の準備ができていないか、混み合っています。'}[r.s]||'できませんでした（'+r.s+'）。';return r};
const ji=h=>h===24?'夜12時':h<4?'夜中'+h+'時':h<12?'朝'+h+'時':h===12?'昼12時':h<18?'昼'+(h-12)+'時':'夜'+(h-12)+'時';
const botan=(x,c,f)=>{const b=el('button',c,x);b.type='button';b.onclick=async()=>{b.disabled=true;try{await f()}finally{b.disabled=false}};return b};
const hiji=t=>new Date(t).toLocaleString('ja-JP',{month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit'});

$('kagi-f').onsubmit=async e=>{e.preventDefault();key=$('key').value;const r=await q('k.rooms');
 if(r.s!==200){$('kagi-e').textContent=r.s===401?'鍵がちがいます。':$('kan-e').textContent;key='';return}
 $('key').value='';$('kagi-e').textContent='';$('kagi').hidden=true;$('kan').hidden=false;heyas(r.rooms);if(location.hash==='#tsukuru')$('mname').focus()};
for(const b of document.querySelectorAll('.modoru'))b.onclick=()=>{location.href='./'};
$('jibun').onclick=()=>{location.href=$('link').value};
$('toji').onclick=()=>location.reload();
function heyas(rs){$('tsukuru').open=!rs.length||location.hash==='#tsukuru';$('heyas').replaceChildren(...rs.map(r=>{const li=el('li'),d=el('div','',r.name+'（'+r.nin+'人）');if(r.kom)d.append(el('div','kom','こまった '+r.kom+'件'));li.append(d,botan('見る','usui',async()=>{await hiraku(r.id);if(room===r.id)$('heya').scrollIntoView({behavior:'smooth',block:'start'})}));return li}))}
const ichiran=async()=>{const r=await q('k.rooms');if(r.s===200)heyas(r.rooms)};
async function hiraku(id){const r=await q('k.view',{room:id});if(r.s!==200)return;room=id;mieru=r;$('heya').hidden=false;$('hn').textContent=r.name;$('sha').checked=r.sha;jikanMiru(r);$('link').value=new URL('./#i='+r.inv,location.href).href;
 $('hito').replaceChildren(...(r.members.length?r.members.map(m=>{const li=el('li');li.append(el('div','',m.nick),botan('参加を止める','usui',async()=>{if(!confirm(m.nick+' の参加を止めますか？\n\n入り直せないように、招待リンクも新しくなります。前のリンクは使えなくなります。'))return;const x=await q('k.stop',{room,id:m.id});if(x.s===200){await hiraku(room);await ichiran()}}));return li}):[el('li','','まだだれもいません')]));kakikomi()}
// 送られたファイルを、切れはしからつないで保存する
const ABUNAI=/\.(exe|com|scr|bat|cmd|ps1|vbs|vbe|js|jse|wsf|hta|msi|msix|lnk|reg|jar|app|dmg|pkg|command|sh|apk|iso|xhtml|svg|html?)$/i;
const filE=m=>{const n=m.t.replace('【ファイル】','').split('\n')[0].replace(/[\/\\:*?"<>|]/g,'_').replace(/[. ]+$/,'')||'ファイル',h=room,b=botan('ファイルを保存','usui',async()=>{
 if(ABUNAI.test(n)&&!confirm('「'+n+'」は、開くと動く種類のファイルです。\n\n送った人に確かめてから開いてください。保存しますか？'))return;
 const u=[];for(let i=0;i<m.fil;i++){b.textContent='受け取っています… '+(i+1)+' / '+m.fil;const x=await q('k.ftoru',{room:h,id:m.id,i},45000);if(x.s!==200){b.textContent='受け取れませんでした。もういちど';return}u.push(Uint8Array.from(atob(x.d),c=>c.charCodeAt(0)))}
 const f=new File(u,n,{type:'application/octet-stream'}),l=URL.createObjectURL(f),a=el('a');a.href=l;a.download=n;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(l),60000);b.textContent='保存しました。もういちど保存'});return b};
function kakikomi(){const ms=mieru.ms.filter(m=>!$('komdake').checked||m.kom.length).reverse();
 $('kms').replaceChildren(...(ms.length?ms.map(m=>{const li=el('li'),d=el('div');d.append(el('div','u',m.n+'　'+hiji(m.at)),el('div','b',m.t));if(m.pic){const b=botan('写真を見る','usui',async()=>{const x=await q('k.pic',{room,id:m.id});if(x.s===200){const i=el('img','kpic');i.src='data:image/jpeg;base64,'+x.d;i.alt='写真';b.replaceWith(i)}});d.append(b)}if(m.fil)d.append(filE(m));if(m.gone)d.append(el('div','kom','本人が消した'));if(m.kom.length)d.append(el('div','kom','こまった：'+m.kom.join('、')));
  li.append(d,botan('消す','kesu',async()=>{if(!confirm('この書き込みを消しますか？\n\n元に戻せません。記録が要るときは、先に画面の写真をとってください。'))return;const x=await q('k.del',{room,id:m.id});if(x.s===200){await hiraku(room);await ichiran()}}));return li}):[el('li','','ありません')]))}
$('sha').onchange=async()=>{const on=$('sha').checked;$('sha').disabled=true;const r=await q('k.sha',{room,on});$('sha').disabled=false;if(r.s!==200)$('sha').checked=!on};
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
$('make').onsubmit=async e=>{e.preventDefault();const b=$('make').querySelector('button');b.disabled=true;const r=await q('k.make',{name:$('mname').value,pass:$('mpass').value});b.disabled=false;if(r.s===200){$('make').reset();history.replaceState(null,'',location.pathname);await ichiran();await hiraku(r.room)}};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('link').value);$('copy').textContent='コピーしました'}catch{$('link').focus();$('link').select();let ok=false;try{ok=document.execCommand('copy')}catch{}$('copy').textContent=ok?'コピーしました':'色の付いたリンクをコピーしてね'}setTimeout(()=>{$('copy').textContent='リンクをコピー'},2500)};
$('rename').onclick=async()=>{const name=prompt('部屋の新しい名前（20文字まで）',mieru.name);if(name===null)return;const r=await q('k.name',{room,name});if(r.s===400)$('kan-e').textContent='部屋の名前は、1文字から20文字までです。顔文字は、見た目より文字数が多いことがあります。';if(r.s===200){await hiraku(room);await ichiran()}};
$('relink').onclick=async()=>{if(!confirm('招待リンクを作り直しますか？\n\n前のリンクは使えなくなります。もう入っている人は、そのまま使えます。'))return;const r=await q('k.link',{room});if(r.s===200)await hiraku(room)};
$('delroom').onclick=async()=>{if(!confirm('「'+mieru.name+'」を消しますか？\n\n書き込みも全部消えて、元に戻せません。'))return;const r=await q('k.delroom',{room});if(r.s===200){$('heya').hidden=true;room='';await ichiran()}};
