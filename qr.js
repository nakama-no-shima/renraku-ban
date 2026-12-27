'use strict';
// 招待リンクをQRコードにする。端末の中だけで作り、外には送らない（8型・誤り訂正M・152バイトまで）
function qrMasu(s){
 const u=new TextEncoder().encode(s),N=49;if(u.length>152)throw Error('長すぎます');
 // 中身：種類4ビット、長さ8ビット、文字、うめ草
 let b='0100'+u.length.toString(2).padStart(8,'0');for(const x of u)b+=x.toString(2).padStart(8,'0');b+='0000';
 const d=b.match(/.{8}/g).map(x=>parseInt(x,2));for(let i=0;d.length<154;i++)d.push(i%2?17:236);
 // 誤り訂正
 const ex=[],lg=[];for(let i=0,x=1;i<255;i++){ex[i]=x;lg[x]=i;x=x<<1^(x>127?285:0)}
 const kake=(a,c)=>a&&c?ex[(lg[a]+lg[c])%255]:0;
 let g=[1];for(let i=0;i<22;i++){const n=[...g,0];g.forEach((x,j)=>{n[j+1]^=kake(x,ex[i])});g=n}
 const D=[],E=[];let k=0;
 for(const n of[38,38,39,39]){const x=d.slice(k,k+=n),r=[...x,...Array(22).fill(0)];for(let i=0;i<n;i++){const c=r[i];g.forEach((y,j)=>{r[i+j]^=kake(y,c)})}D.push(x);E.push(r.slice(n))}
 const o=[];for(let i=0;i<39;i++)for(const x of D)if(i<x.length)o.push(x[i]);for(let i=0;i<22;i++)for(const x of E)o.push(x[i]);
 // 決まった模様
 const m=Array.from({length:N},()=>Array(N).fill(null)),oku=(y,x,v)=>{if(y>=0&&x>=0&&y<N&&x<N)m[y][x]=v?1:0};
 for(const[Y,X]of[[3,3],[3,N-4],[N-4,3]])for(let y=-4;y<5;y++)for(let x=-4;x<5;x++){const r=Math.max(Math.abs(y),Math.abs(x));oku(Y+y,X+x,r!==2&&r!==4)}
 for(let i=8;i<N-8;i++){oku(6,i,i%2===0);oku(i,6,i%2===0)}
 for(const Y of[6,24,42])for(const X of[6,24,42])if(m[Y][X]===null||(Y===6&&X===24)||(Y===24&&X===6))for(let y=-2;y<3;y++)for(let x=-2;x<3;x++)oku(Y+y,X+x,Math.max(Math.abs(y),Math.abs(x))!==1);
 for(let i=0;i<18;i++){const v=0x85bc>>i&1,y=i/3|0,x=i%3+N-11;oku(y,x,v);oku(x,y,v)}
 // 形の印（訂正M・模様0）
 const F=0x5412,f=i=>F>>i&1;
 for(let i=0;i<6;i++)oku(i,8,f(i));oku(7,8,f(6));oku(8,8,f(7));oku(8,7,f(8));for(let i=9;i<15;i++)oku(8,14-i,f(i));
 for(let i=0;i<8;i++)oku(8,N-1-i,f(i));for(let i=8;i<15;i++)oku(N-15+i,8,f(i));oku(N-8,8,1);
 // 中身を右下から、ジグザグに置く
 let p=0,ue=true;for(let X=N-1;X>0;X-=2){if(X===6)X--;for(let i=0;i<N;i++){const y=ue?N-1-i:i;for(const x of[X,X-1])if(m[y][x]===null){m[y][x]=((o[p>>3]>>(7-(p&7))&1)||0)^((y+x)%2===0?1:0);p++}}ue=!ue}
 return m;
}
function qrKaku(c,s){
 const m=qrMasu(s),K=8,F=4;c.width=c.height=(m.length+F*2)*K;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.fillStyle='#000';
 m.forEach((r,i)=>r.forEach((v,j)=>{if(v)x.fillRect((j+F)*K,(i+F)*K,K,K)}));
}
