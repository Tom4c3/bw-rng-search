importScripts('starter-core.js')
const bcd=x=>parseInt(String(x),16)
function dayWord(d){
  return bcd(d.getUTCFullYear()%100)<<24|bcd(d.getUTCMonth()+1)<<16|bcd(d.getUTCDate())<<8|d.getUTCDay()
}
onmessage=({data:{q,module,from,to}})=>{
  const {memory,scan}=new WebAssembly.Instance(module).exports
  const data=new DataView(memory.buffer),words=new Uint32Array(memory.buffer,4096,81)
  configure(q)
  view.setUint32(24,parseInt(q.mac.slice(8),16))
  view.setUint32(28,parseInt(q.mac.slice(0,8),16)^(parseInt(q.vf,16)<<24)^parseInt(q.gx,16))
  view.setUint16(48,0x2fff,true)
  words[13]=0x80000000
  words[15]=416
  let rows=[],done=0,last=performance.now()
  for(let i=from;i<to;i++){
    const day=q.begin+Math.floor(i/q.list.length)*86400000,timer=q.list[i%q.list.length]
    view.setUint16(20,parseInt(timer,16),true)
    for(let w=0;w<13;w++)words[w]=view.getUint32(w*4)
    words[8]=dayWord(new Date(day))
    words[80]=dayWord(new Date(day+86400000))
    for(let k=0;k<1440;){
      k=scan(k,1440,q.lo,q.hi,q.min,q.max,q.id,q.sex)
      const count=data.getInt32(8188,true)
      for(let r=0;r<count;r++){
        const pos=8192+16*r,s=data.getBigUint64(pos+8,true)
        const v=iv(Number(step(s)>>32n)).slice(2),sum=v.reduce((a,b)=>a+b)
        if(sum<q.sum||v.some((x,i)=>x<q.ivs[i])||v.filter(x=>x===31).length<q.v||v.filter(x=>x>=30).length<q.u)continue
        for(const f of frames(s,q.min,q.max,q.id)){
          if(!f.shiny||(q.sex&&f.sex!==q.sex)||(q.nats.length&&!q.nats.includes(f.n)))continue
          rows.push({...f,time:day+data.getInt32(pos,true)*1000,timer,v,sum,seed:hex(s,16)})
        }
      }
    }
    done++
    if(performance.now()-last>350||i===to-1){
      postMessage({rows,done})
      last=performance.now();rows=[];done=0
    }
  }
}
