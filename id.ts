import {W,word,initialSeed,step,bcd} from './boot'

// Fresh game only. The ID draw is included in the displayed offset.
let x:u64=0
let draws:i32=0
@inline function draw():i32{
  x=step(x)
  draws++
  return <i32>(((x>>32)*101)>>32)
}
function table():void{
  draw()
  if(draw()>50)draw()
  if(draw()>30)draw()
  if(draw()>25&&draw()>30)draw()
  if(draw()>20&&draw()>25&&draw()>33)draw()
}
export function init(seed:u64,bw:bool):i32{
  x=seed;draws=0
  table()
  if(!bw){draw();draw()}
  table()
  if(!bw){draw();draw();draw();draw()}
  table()
  if(!bw){draw();draw()}
  draw();draw();draw()
  return draws
}
export function ids():u32{return <u32>(((x>>32)*0xffffffff)>>32)}
// Scan complete minutes. Record the matching seeds and expand them in JS.
export function scan(first:i32,last:i32,lo:i32,hi:i32,min:i32,max:i32,bw:bool,tid:i32,sid:i32,pidXor:i32,bit:i32):i32{
  let count=0
  for(let k=first;k<last;k++){
    if(count>2940){store<i32>(8188,count);return k}
    for(let s=lo;s<=hi;s++){
      const t=(k*60+s+1)%86400,h=t/3600
      if(t==0)store<u32>(W+32,word(80))
      store<i32>(W+36,((bcd(h)|(h>=12?64:0))<<24)|(bcd(t/60%60)<<16)|(bcd(t%60)<<8))
      const seed=step(initialSeed())
      init(seed,bw)
      for(let j=0;j<=max;j++){
        const v=ids(),a=<i32>(v&65535),b=<i32>(v>>16)
        if(j>=min&&(tid<0||a==tid)&&(sid<0||b==sid)&&(pidXor<0||(pidXor^a^b)<8)&&(bit<0||((a^b)&1)==bit)){
          store<i32>(8192+16*count,k*60+s)
          store<u64>(8200+16*count,seed)
          count++
          break
        }
        x=step(x)
      }
    }
  }
  store<i32>(8188,count)
  return last
}
