const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto')
global.importScripts=f=>require('node:vm').runInThisContext(fs.readFileSync(f,'utf8'))
require('./starter-worker.js')
const mod=new WebAssembly.Module(fs.readFileSync('starter.wasm'))
const q={game:'W2',romLang:'ja',mac:'112233445566',vc:'82',vf:'06',gx:'06',list:['10F8'],lo:59,hi:59,min:0,max:10,sex:0,ivs:[],nats:[],begin:Date.UTC(2024,1,29)}
const input=Buffer.from('fca80902f59a0302d0f91f0224fa1f0224fa1f02f8108200000055661722334224030105000000000000000000000000ff2f0000','hex')
const raw=crypto.createHash('sha1').update(input).digest().readBigUInt64LE()
const pid=parseInt(frames(raw,3,3,0)[0].pid,16)
q.id=(pid>>>16)^(pid&65535)
let rows=[]
global.postMessage=m=>rows.push(...m.rows)
onmessage({data:{q,module:mod,from:0,to:1}})
assert(rows.some(r=>r.time===q.begin+86399000&&r.seed===hex(raw,16)&&r.j===3))
console.log('Leap day rollover OK')
