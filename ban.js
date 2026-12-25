'use strict';
const API=location.hostname==='127.0.0.1'?'http://127.0.0.1:8798/':'https://renraku.nakama-no-shima.workers.dev/';
const $=i=>document.getElementById(i),KIROKU='renraku.v1';
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e};
let moku=null;
const yomu=()=>{try{return localStorage.getItem(KIROKU)}catch{return moku}};
const nokosu=v=>{moku=v;try{v?localStorage.setItem(KIROKU,v):localStorage.removeItem(KIROKU)}catch{}};
const q=async b=>{try{const r=await fetch(API,{method:'POST',body:JSON.stringify(b),signal:AbortSignal.timeout(12000)});return{s:r.status,...await r.json()}}catch{return{s:0}}};
const miseru=i=>{for(const x of['annai','hairu','ban'])$(x).hidden=x!==i};
const annai=(d,b,f)=>{$('annai-dai').textContent=d;$('annai-bun').textContent=b;$('annai-b').hidden=!f;$('annai-b').onclick=f||null;miseru('annai')};
const YORU=['今はお休みの時間です','使えるのは、朝6時から夜9時までです。'],TSU='つながりませんでした。ネットを確かめて、もういちど ためしてね。';
const shoutai=()=>(location.hash.match(/^#i=([0-9a-f]{32})$/)||[])[1];

let tok=yomu(),rev=0,tokei=0,ban=0,isogashi=false,osareta=Date.now();

async function hajime(){
 clearTimeout(tokei);const kai=++ban;rev=0;
 if(tok){$('ms').replaceChildren();return mawaru(kai)}
 const i=shoutai();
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
 else if(r.s===200){$('tsunagi').hidden=true;if(r.ms){$('ban-na').textContent=r.name;const hajimete=!rev;rev=r.rev;miseru('ban');kaku(r.ms,hajimete)}}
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
  r.push(li);return r}));
 if(!ms.length)o.append(el('li','kara','まだメッセージはありません'));
 o.scrollTop=shita?o.scrollHeight:ue;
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
 tok=null;nokosu(null);clearTimeout(tokei);ban++;$('ms').replaceChildren();$('t').value='';$('t').oninput();annai('部屋から出ました','また入るときは、招待リンクを開いてね。')};
for(const x of['pointerdown','keydown'])addEventListener(x,()=>{osareta=Date.now()});
document.addEventListener('visibilitychange',()=>{clearTimeout(tokei);if(!document.hidden&&tok){osareta=Date.now();mawaru(++ban)}});
addEventListener('hashchange',()=>{if(!tok)hajime()});
hajime();
