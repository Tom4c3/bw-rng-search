const fs=require('node:fs'),assert=require('node:assert/strict')
const source=fs.readFileSync('index.html','utf8').split('<script id="engine" type="text/plain">')[1].split('</script>')[0]
async function run(q,fast){
  const rows=[]
  let done=0
  const fn=new Function('WebAssembly','postMessage','let onmessage;'+source+';return {onmessage,accelerator}')
  const w=fn(fast?WebAssembly:null,m=>{
    if(m.error)throw Error(m.error)
    rows.push(...m.rows);done=m.done
  })
  if(fast)assert(w.accelerator(q))
  const now=performance.now()
  await w.onmessage({data:q})
  if(!q.direct)assert.equal(done,q.dates.length*q.timers.length*q.keys.length*(q.to-q.from+1))
  return [rows,Math.round(performance.now()-now)]
}
const base={romLang:'ja',mac:'112233445566',tid:12345,sid:54321,vc:'82',vf:'06',gx:'06',timers:['10F8','10FA'],keys:[{mask:0,label:'none'},{mask:3,label:'AB'}],dates:['2024-02-29','2025-12-31'],lo:[0,0,0,0,0,0],hi:[31,31,31,31,31,31],sum:0,from:86360,to:86399,min:1,max:8,natures:[],lead:-1}
async function check(q){
  const [a,t]=await run(q,false),[b,u]=await run(q,true)
  assert.equal(b.length,a.length)
  assert.deepEqual(b,a)
  console.log(q.game,q.color,a.length,t,u)
  return a.length
}
;(async()=>{
 for(const game of ['W','B','W2','B2']){
   await check({...base,game,color:'any'})
   await check({...base,game,color:'normal',only:true,lead:10,lo:[10,0,1,0,5,0],hi:[31,31,30,22,29,31],sum:99,natures:[10,13]})
   await check({...base,game,color:'locked',romLang:'fr',min:998,max:999})
   assert(await check({...base,game,color:'all',min:0,max:300,from:86000}))
 }
 for(const color of ['d','s'])await check({...base,game:'W2',color,from:85000,max:100})
 await check({...base,game:'W2',color:'all',dates:['2026-06-01'],keys:base.keys.slice(0,1),timers:['10FA'],min:0,max:9,from:0,to:86399})
})().catch(e=>{console.error(e);process.exitCode=1})
