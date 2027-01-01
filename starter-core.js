const buf=new Uint8Array(52), view=new DataView(buf.buffer)
let bw
function configure(q){
bw=q.game.length===1
// DS / DS Lite address data: https://github.com/Admiral-Fish/PokeFinder/blob/master/Core/Gen5/Nazos.cpp
const addresses={
 en: {
  B: [0x022160b0],
  W: [0x022160d0],
  B2: [0x02200010, 0x0209aee8, 0x02039de9],
  W2: [0x02200050, 0x0209af28, 0x02039e15]
 },
 ja: {
  B: [0x02215f10],
  W: [0x02215f30],
  B2: [0x021ff9b0, 0x0209a8dc, 0x02039ac9],
  W2: [0x021ff9d0, 0x0209a8fc, 0x02039af5]
 },
 de: {
  B: [0x02215ff0],
  W: [0x02216010],
  B2: [0x021fff50, 0x0209ae28, 0x02039d69],
  W2: [0x021fff70, 0x0209ae48, 0x02039d95]
 },
 es: {
  B: [0x02216070],
  W: [0x02216070],
  B2: [0x021fffd0, 0x0209aea8, 0x02039db9],
  W2: [0x021ffff0, 0x0209aec8, 0x02039de5]
 },
 fr: {
  B: [0x02216030],
  W: [0x02216050],
  B2: [0x02200030, 0x0209af08, 0x02039df9],
  W2: [0x02200050, 0x0209af28, 0x02039e25]
 },
 it: {
  B: [0x02215fb0],
  W: [0x02215fd0],
  B2: [0x021fff10, 0x0209ade8, 0x02039d69],
  W2: [0x021fff50, 0x0209ae28, 0x02039d95]
 },
 ko: {
  B: [0x022167b0],
  W: [0x022167b0],
  B2: [0x02200750, 0x0209b60c, 0x0203a4d5],
  W2: [0x02200770, 0x0209b62c, 0x0203a501]
 }
}
const [base,first,second]=addresses[q.romLang??'ja'][q.game]
const offsets=bw?[base,base+252,base+252,base+328,base+328]:[first,second,base,base+84,base+84]
offsets.forEach((v,i)=>view.setUint32(i*4,v,true))
buf[22]=parseInt(q.vc,16)
}
const step=x=>BigInt.asUintN(64,x*0x5d588b656c078965n+0x269ec3n)
let a=new Uint32Array(415)
function iv(x,n=8){
a[0]=x;for(let i=1;i<397+n;i++)a[i]=Math.imul(1812433253,a[i-1]^(a[i-1]>>>30))+i
let r=[]
for(let i=0;i<n;i++){let b=(a[i]&0x80000000)|(a[i+1]&0x7fffffff),v=a[i+397]^(b>>>1)^((b&1)?0x9908b0df:0)
v^=v>>>11;v^=(v<<7)&0x9d2c5680;v^=(v<<15)&0xefc60000;v^=v>>>18;r.push(v>>>27)}
return r}
function start(s){
let x=step(s)
function roll(m=101){x=step(x);return Math.floor(Number(x>>32n)*m/2**32)}
for(let i=0;i<5;i++){
for(let row of [[100],[50,100],[30,100],[25,30,100],[20,25,33,100]])for(let t of row)if(roll()<=t)break
if(!bw&&!i){roll();roll();roll()}
}
if(!bw)while(new Set([roll(15),roll(15),roll(15)]).size<3){}
return step(x)
}

const hex=(x,n)=>x.toString(16).toUpperCase().padStart(n,'0')
function frames(seed,min,max,id){
  let x=start(seed),out=[]
  for(let j=0;j<=max;j++,x=step(x)){
    if(j<min)continue
    const pid=(Number(x>>32n)^65536)>>>0
    out.push({j,pid:hex(pid,8),sex:(pid&255)<31?1:2,n:Number((step(x)>>32n)*25n>>32n),
      shiny:((pid&65535)^(pid>>>16)^id)<8})
  }
  return out
}
