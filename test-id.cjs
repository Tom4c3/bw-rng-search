const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
global.importScripts=(...files)=>files.forEach(file=>vm.runInThisContext(fs.readFileSync(file,'utf8')))
require('./id-worker.js')
const mod=new WebAssembly.Module(fs.readFileSync('id.wasm'))
const wasm=new WebAssembly.Instance(mod).exports
for(const game of ['B','W','B2','W2']){
  const q={game,romLang:'ja',mac:'112233445566',vc:'82',vf:'06',gx:'06',list:['10F8'],lo:59,hi:59,from:1439,to:1439,min:0,max:10,tid:-1,sid:-1,bit:-1,pidXor:-1,begin:Date.UTC(2024,1,29)}
  let rows
  global.postMessage=m=>{rows=m.rows}
  const run=()=>onmessage({data:{module:mod,from:0,to:1,q}})
  run()
  assert.equal(rows.length,11)
  const target=rows[3]
  const seed=BigInt('0x'+target.seed)
  assert.equal(wasm.init(seed,game.length===1),target.offset)
  assert.equal(wasm.ids()>>>0,rows[0].sid*65536+rows[0].tid)
  q.tid=target.tid;q.sid=target.sid;q.pidXor=q.tid^q.sid;q.bit=q.pidXor&1
  run();assert.deepEqual(rows,[target])
  q.bit^=1;run();assert.equal(rows.length,0)
  q.bit=-1;q.pidXor^=8;run();assert.equal(rows.length,0)
  console.log(game,'OK')
}
