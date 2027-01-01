import {W, initialSeed, step, offset, bcd} from './boot'

// Reject impossible shiny frames before paying for MT19937 initialization.
// Bit 31 depends on the final PID correction, so leave it to appendRows.
function possible(seed:u64, bw:bool, min:i32, max:i32, id:i32):bool {
  let x=offset(step(seed),bw)
  for(let j=0;j<=max;j++){
    x=step(x)
    const p=<u32>(x>>32)
    if(j>=min && ((p^(p>>16)^1^id)&0x7fff)<8)return true
  }
  return false
}

// Only the first 6 (BW) or 8 (BW2) MT outputs are needed.
// Keep the first nine state words and temper the remaining words as they arrive.
function matches(seed:u64,bw:bool,sum:i32):bool{
  let x=<u32>(step(seed)>>32)
  const first=bw?397:399
  store<u32>(5000,x)
  for(let i=1;i<first+6;i++){
    x=1812433253*(x^(x>>30))+i
    if(i<9)store<u32>(5000+4*i,x)
    if(i<first)continue
    const addr=5000+4*(i-397)
    const b=(load<u32>(addr)&0x80000000)|(load<u32>(addr+4)&0x7fffffff)
    let v=x^(b>>1)^((b&1)?0x9908b0df:0)
    v^=v>>11
    v^=(v<<7)&0x9d2c5680
    v^=(v<<15)&0xefc60000
    v^=v>>18
    const iv=<i32>(v>>27)
    if(iv<load<u8>(5100+i-first)||iv>load<u8>(5106+i-first))return false
    sum-=iv
  }
  return sum<=0
}

// Caller supplies at most 256 consecutive boot seconds and the next date word.
export function filter(start:i32,end:i32,bw:bool,min:i32,max:i32,id:i32,sum:i32,next:u32):i32{
  let count=0
  for(let t=start;t<end;t++){
    if(t==86399)store<u32>(W+32,next)
    const s=(t+1)%86400,h=s/3600
    store<i32>(W+36,((bcd(h)|(h>=12?64:0))<<24)|(bcd(s/60%60)<<16)|(bcd(s%60)<<8))
    const seed=initialSeed()
    if(id>=0&&!possible(seed,bw,min,max,id))continue
    if(!matches(seed,bw,sum))continue
    store<i32>(8192+16*count,t)
    store<u64>(8200+16*count,seed)
    count++
  }
  return count
}
