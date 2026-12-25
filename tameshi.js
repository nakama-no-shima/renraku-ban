const p=document.getElementById('kekka');
fetch('https://azukari.nakama-no-shima.workers.dev/',{method:'POST',body:'{}',signal:AbortSignal.timeout(10000)})
 .then(r=>{p.textContent=r.status===400?'② 預ける場所にも つながりました':'② 預ける場所の返事が いつもと違います（'+r.status+'）'})
 .catch(()=>{p.textContent='② 預ける場所には つながりませんでした'});
