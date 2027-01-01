function idFrames(seed,bw,min,max){
  let x=seed,offset=0
  function roll(){
    offset++
    x=step(x)
    return Number((x>>32n)*101n>>32n)
  }
  for(const extra of (bw?[0,0,3]:[2,4,5])){
    for(const row of [[100],[50,100],[30,100],[25,30,100],[20,25,33,100]]){
      for(const limit of row)if(roll()<=limit)break
    }
    for(let i=0;i<extra;i++)roll()
  }
  const rows=[]
  for(let j=0;j<=max;j++,x=step(x)){
    if(j<min)continue
    const v=Number(((x>>32n)*0xffffffffn)>>32n)
    rows.push({j,offset,tid:v&65535,sid:v>>>16})
  }
  return rows
}
