import {W, word, initialSeed, step, offset, bcd} from './boot'
// Search one day of boot times. Return the next minute if the hit buffer fills.
// Each record stores the boot second and the raw seed. JS expands all advances.
export function scan(first:i32,last:i32,lo:i32,hi:i32,min:i32,max:i32,id:i32,sex:i32):i32{
  let count=0
  for(let k=first;k<last;k++){
    if(count>3000-60){store<i32>(8188,count);return k}
    let h=k/60
    let clock=((bcd(h)|(h>=12?64:0))<<24)|(bcd(k%60)<<16)
    for(let s=lo;s<=hi;s++){
      if(s==59){
        let next=(k+1)%1440
        store<i32>(W+36,((bcd(next/60)|(next>=720?64:0))<<24)|(bcd(next%60)<<16))
        if(k==1439)store<u32>(W+32,word(80))
      }else store<i32>(W+36,clock|(bcd(s+1)<<8))
      let seed=initialSeed(),x=offset(step(seed))
      for(let j=0;j<=max;j++){
        if(j>=min){
          let p=<i32>(x>>32)^65536
          if((((p&65535)^(p>>>16)^id)<8)&&(sex==0||(sex==1?(p&255)<31:(p&255)>=31))){
            store<i32>(8192+count*16,k*60+s)
            store<u64>(8200+count*16,seed)
            count++
            break
          }
        }
        x=step(x)
      }
    }
  }
  store<i32>(8188,count)
  return last
}
