importScripts('starter-core.js','id-core.js')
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
    for(let k=q.from;k<=q.to;){
      k=scan(k,q.to+1,q.lo,q.hi,q.min,q.max,bw,q.tid,q.sid,q.pidXor,q.bit)
      const count=data.getInt32(8188,true)
      for(let r=0;r<count;r++){
        const pos=8192+16*r,s=data.getBigUint64(pos+8,true)
        const time=day+data.getInt32(pos,true)*1000
        for(const f of idFrames(s,bw,q.min,q.max)){
          if(q.tid>=0&&q.tid!==f.tid||q.sid>=0&&q.sid!==f.sid)continue
          if(q.pidXor>=0&&(q.pidXor^f.tid^f.sid)>=8)continue
          if(q.bit>=0&&((f.tid^f.sid)&1)!==q.bit)continue
          rows.push({...f,time,timer,seed:hex(s,16)})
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
