'use strict'
const $=id=>document.getElementById(id)
const fields='game romLang vf vc gx mac timers'.split(' ')
try{
  const db=JSON.parse(localStorage.getItem('bw-profiles-13')||'{}')
  const items=(db.items||[]).filter(p=>['W2','B2','W','B'].includes(p.game))
  const defaults=fields.map(k=>$(k).value)
  items.forEach((p,i)=>$('profiles').add(new Option(p.nick,i,false,p.nick===db.active)))
  $('profiles').onchange=()=>{
    const p=items[$('profiles').value]
    fields.forEach((k,i)=>$(k).value=p?p[k]??defaults[i]:defaults[i])
  }
  $('profiles').onchange()
  fields.forEach(k=>$(k).oninput=()=>$('profiles').value='')
}catch{}
const now=new Date()
$('first').value=$('last').value=new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,10)
const minutes=id=>Math.floor($(id).valueAsNumber/60000)
const pad=x=>String(x).padStart(5,'0')
function query(){
  const q=Object.fromEntries(fields.map(k=>[k,$(k).value.trim()]))
  for(const k of ['min','max','lo','hi'])q[k]=+$(k).value
  for(const k of ['tid','sid'])q[k]=$(k).value===''?-1:+$(k).value
  const p=parseInt($('pid').value,16)
  q.pidXor=Number.isNaN(p)?-1:(p>>>16)^(p&65535)
  q.bit=q.pidXor>=0&&$('kind').selectedIndex?((p>>>31)^(p&1)):-1
  q.mac=q.mac.replace(/[:-]/g,'').toUpperCase()
  q.list=[...new Set(q.timers.toUpperCase().split(/[,、，\s]+/).filter(Boolean))]
  q.begin=$('first').valueAsNumber
  q.jobs=(1+($('last').valueAsNumber-q.begin)/86400000)*q.list.length
  q.from=minutes('from');q.to=minutes('to')
  return q
}
function estimate(){
  const q=query(),n=q.jobs*(q.to-q.from+1)*(q.hi-q.lo+1)
  $('estimate').textContent=q.jobs>0&&q.to>=q.from&&q.hi>=q.lo?'検索対象　'+n.toLocaleString()+'通り':'期間と時刻を確認してください。'
}
$('search').oninput=estimate
$('profiles').addEventListener('change',estimate)
estimate()
let results=[],page=0,active,workers=[],run=0
const headers=['ソフト選択日時','表ID','裏ID','いいえ','Timer0','初期Seed（ID調整）','自動消費','総消費','ROM']
const line=r=>[new Date(r.time).toISOString().slice(0,19).replace('T',' '),pad(r.tid),pad(r.sid),r.j,r.timer,r.seed,r.offset,r.offset+r.j,active.game]
for(const h of ['操作',...headers]){const th=document.createElement('th');th.textContent=h;$('head').append(th)}
function send(r,target){
  const p=Object.fromEntries(fields.map(k=>[k,active[k]]))
  Object.assign(p,{timers:r.timer,tid:pad(r.tid),sid:pad(r.sid)})
  try{
    sessionStorage.setItem('bw-id-'+target,JSON.stringify(p))
    location.assign(target+'.html#from-id')
  }catch{$('transfer').textContent='ブラウザの一時保存が使えません。IDを手入力してください。'}
}
function detail(r){
  const seed=BigInt('0x'+r.seed)
  const raw=BigInt.asUintN(64,(seed-0x269ec3n)*0xdedcedae9638806dn)
  $('title').textContent=pad(r.tid)+' / '+pad(r.sid)
  $('sub').textContent=line(r)[0]+'　Timer0 '+r.timer+'　「いいえ」'+r.j+'回 →「はい」　初期Seed（ID調整）'+r.seed+'　固定・御三家方式 '+hex(raw,16)
  $('fixed').onclick=()=>send(r,'index')
  $('starter').disabled=active.game.length===1
  $('starter').onclick=()=>send(r,'starter')
  $('around').replaceChildren()
  for(const f of idFrames(seed,active.game.length===1,Math.max(0,r.j-5),r.j+5)){
    const tr=$('around').insertRow()
    if(f.j===r.j)tr.className='hit'
    for(const x of [f.j,f.offset+f.j,pad(f.tid),pad(f.sid)])tr.insertCell().textContent=x
  }
  $('detail').showModal()
}
function render(){
  $('rows').replaceChildren()
  for(const r of results.slice(page*50,page*50+50)){
    const tr=$('rows').insertRow(),b=document.createElement('button')
    b.textContent='詳細・引継ぎ';b.className='link';b.onclick=()=>detail(r);tr.insertCell().append(b)
    for(const x of line(r))tr.insertCell().textContent=x
  }
  $('count').textContent='検索結果　'+results.length.toLocaleString()+'件'
  $('prev').disabled=!page;$('next').disabled=(page+1)*50>=results.length
  $('page').textContent=results.length?(page+1)+' / '+Math.ceil(results.length/50):''
  $('csv').disabled=!results.length
}
$('prev').onclick=()=>{page--;render()}
$('next').onclick=()=>{page++;render()}
function sort(){
  const key=[r=>r.j,r=>r.time,r=>r.tid,r=>r.sid][$('order').selectedIndex]
  results.sort((a,b)=>key(a)-key(b)||a.j-b.j||a.time-b.time)
  page=0;render()
}
$('order').onchange=sort
$('csv').onclick=()=>{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob(['\ufeff',[headers,...results.map(line)].map(x=>x.join(',')).join('\r\n')],{type:'text/csv'}))
  a.download='BW-IDs.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
function finish(msg){
  run++
  workers.forEach(w=>w.terminate());workers=[]
  $('go').disabled=$('inputs').disabled=false;$('stop').disabled=true
  $('status').textContent=msg;sort()
}
$('stop').onclick=()=>finish('中止しました。検索済みの結果を表示しています。')
$('search').onsubmit=async e=>{
  e.preventDefault()
  const q=query(),info=$('status')
  if(!/^[0-9A-F]{12}$/.test(q.mac)||![q.vc,q.vf,q.gx].every(v=>/^[0-9a-f]{1,2}$/i.test(v))||
    !q.list.length||!q.list.every(v=>/^[0-9A-F]{1,4}$/.test(v))){
    info.textContent='MACアドレスと本体パラメータを16進数で確認してください。';return
  }
  if(q.tid<0&&q.sid<0&&q.pidXor<0){info.textContent='表ID、裏ID、性格値のいずれかを入力してください。';return}
  if(q.tid>65535||q.sid>65535){info.textContent='表ID・裏IDは0〜65535の範囲です。';return}
  if(q.tid>=0&&q.sid>=0&&q.pidXor>=0&&((q.tid^q.sid^q.pidXor)>=8||(q.bit>=0&&((q.tid^q.sid)&1)!==q.bit))){
    info.textContent='この表ID・裏IDと指定した性格値の組み合わせでは、色違いになりません。';return
  }
  if($('last').value==='2099-12-31'&&q.to===1439&&q.hi===59){info.textContent='2099年末の最終秒は対象外です。終了時分か起動秒を変更してください。';return}
  if(q.to<q.from||q.jobs<=0||q.hi<q.lo||q.max<q.min){info.textContent='範囲の上限は下限以上にしてください。';return}
  const token=++run,startTime=performance.now()
  active=q;results=[];page=0;render()
  $('inputs').disabled=$('go').disabled=true;$('stop').disabled=false
  info.textContent='検索を準備中…';$('progress').style.width='0'
  let done=0
  const fail=()=>{if(token===run)finish('検索を開始できません。HTTPS または localhost から開いてください。')}
  try{
    const module=await WebAssembly.compile(await (await fetch('id.wasm')).arrayBuffer())
    if(token!==run)return
    const n=Math.min(6,Math.max(1,(navigator.hardwareConcurrency||4)-1),q.jobs)
    for(let i=0;i<n;i++){
      const w=new Worker('id-worker.js')
      workers.push(w)
      w.onerror=fail
      w.onmessage=({data})=>{
        if(token!==run)return
        done+=data.done
        for(const row of data.rows){
          results.push(row)
          if(results.length>=50000){finish('上限の5万件に到達しました。条件を絞って再検索してください。');return}
        }
        const pct=done/q.jobs,elapsed=(performance.now()-startTime)/1000
        $('progress').style.width=pct*100+'%'
        info.textContent=(pct*100).toFixed(1)+'%　残り約'+Math.ceil(elapsed*(1/pct-1))+'秒　候補 '+results.length+'件'
        if(done===q.jobs)finish('検索完了　'+elapsed.toFixed(1)+'秒')
      }
      w.postMessage({module,q,from:Math.floor(i*q.jobs/n),to:Math.floor((i+1)*q.jobs/n)})
    }
  }catch{fail()}
}
