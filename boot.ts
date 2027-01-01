// AssemblyScript. One 52-byte DS boot message, padded to a single SHA-1 block.
// The host supplies 16 big-endian words as native u32 at byte 4096.
export const W:usize=4096
@inline export function word(i:i32):u32{return load<u32>(W+i*4)}
export function initialSeed():u64{
  let a:u32=0x67452301,b:u32=0xefcdab89,c:u32=0x98badcfe,d:u32=0x10325476,e:u32=0xc3d2e1f0
  for(let i=16;i<80;i++)
    store<u32>(W+i*4,rotl<u32>(word(i-3)^word(i-8)^word(i-14)^word(i-16),1))
  for(let i=0;i<80;i++){
    let f:u32
    if(i<20)f=((b&c)|(~b&d))+0x5a827999
    else if(i<40)f=(b^c^d)+0x6ed9eba1
    else if(i<60)f=((b&c)|(b&d)|(c&d))+0x8f1bbcdc
    else f=(b^c^d)+0xca62c1d6
    let t=rotl<u32>(a,5)+f+e+word(i)
    e=d;d=c;c=rotl<u32>(b,30);b=a;a=t
  }
  return (<u64>bswap<u32>(b+0xefcdab89)<<32)|bswap<u32>(a+0x67452301)
}
@inline export function step(x:u64):u64{return x*0x5d588b656c078965+0x269ec3}
let state:u64=0
@inline function roll(m:u64=101):i32{
  state=step(state)
  return <i32>(((state>>32)*m)>>32)
}
export function offset(x:u64,bw:bool=false):u64{
  state=x
  for(let i=0;i<5;i++){
    state=step(state)
    if(roll()>50)state=step(state)
    if(roll()>30)state=step(state)
    if(roll()>25&&roll()>30)state=step(state)
    if(roll()>20&&roll()>25&&roll()>33)state=step(state)
    if(!bw && i==0)state=step(step(step(state)))
  }
  if(bw)return step(state)
  while(true){
    let a=roll(15),b=roll(15),c=roll(15)
    if(a!=b&&b!=c&&a!=c)return step(state)
  }
}
@inline export function bcd(i:i32):i32{return i/10*16+i%10}
