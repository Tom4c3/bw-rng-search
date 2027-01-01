'use strict'
const $=id=>document.getElementById(id)
const names='がんばりや さみしがり ゆうかん いじっぱり やんちゃ ずぶとい すなお のんき わんぱく のうてんき おくびょう せっかち まじめ ようき むじゃき ひかえめ おっとり れいせい てれや うっかりや おだやか おとなしい なまいき しんちょう きまぐれ'.split(' ')
const fields='game romLang vf vc gx mac tid sid timers'.split(' ')
try{
  const db=JSON.parse(localStorage.getItem('bw-profiles-13')||'{}')
  const items=(db.items||[]).filter(p=>['W2','B2'].includes(p.game))
  const defaults=fields.map(k=>$(k).value)
  items.forEach((p,i)=>$('profiles').add(new Option(p.nick,i,false,p.nick===db.active)))
  $('profiles').onchange=()=>{
    const p=items[$('profiles').value]
    fields.forEach((k,i)=>$(k).value=p?p[k]??defaults[i]:defaults[i])
  }
  $('profiles').onchange()
  fields.forEach(k=>$(k).oninput=()=>$('profiles').value='')
}catch{}
function number(parent,key,label,value,min,max){
  const el=document.createElement('label'),input=document.createElement('input')
  Object.assign(input,{type:'number',id:key,value,min,max,required:true})
  if(min===2000)input.className='year'
  el.append(label,input);$(parent).append(el)
}
const year=Math.min(2099,Math.max(2000,new Date().getFullYear()))
number('dates','first','開始年',year,2000,2099)
number('dates','last','終了年',year,2000,2099)
number('dates','lo','起動秒の下限',0,0,59)
number('dates','hi','上限',59,0,59)
Array.from('HABCDS',(s,i)=>number('ivFields','iv'+i,s,0,0,31))
number('counts','sum','個体値合計の下限',120,0,186)
number('counts','v','V数以上',0,0,6)
number('counts','u','U以上の数',0,0,6)
names.forEach((name,i)=>{
  const label=document.createElement('label'),el=document.createElement('input')
  el.type='checkbox';el.value=i
  label.append(el,name);$('nats').append(label)
})
const selected=()=>Array.from($('nats').querySelectorAll(':checked'),el=>+el.value)
$('nats').onchange=()=>$('nature').textContent='性格　'+(selected().map(i=>names[i]).join('、')||'指定なし')
$('resetN').onclick=()=>{for(const el of $('nats').querySelectorAll('input'))el.checked=false;$('nats').onchange()}
function query(){
  const q=Object.fromEntries(fields.map(k=>[k,$(k).value.trim()]))
  for(const k of ['min','max','lo','hi','sex','sum','v','u'])q[k]=+$(k).value
  q.mac=q.mac.replace(/[:-]/g,'').toUpperCase()
  q.list=[...new Set(q.timers.toUpperCase().split(/[,、，\s]+/).filter(Boolean))]
  q.id=+q.tid^+q.sid
  q.begin=Date.UTC(+$('first').value,0,1)
  q.jobs=(Date.UTC(+$('last').value+1,0,1)-q.begin)/86400000*q.list.length
  q.ivs=Array.from({length:6},(_,i)=>+$('iv'+i).value)
  q.nats=selected();q.species=$('species').selectedIndex
  return q
}
$('search').oninput=()=>{
  const q=query()
  $('estimate').textContent=q.jobs>0&&q.hi>=q.lo?'検索対象　'+(q.jobs*1440*(q.hi-q.lo+1)).toLocaleString()+'件':'期間と秒の範囲を確認してください。'
}
$('search').oninput()
const traits=[
 'たべるのがだいすき ひるねをよくする いねむりがおおい ものをよくちらかす のんびりするのがすき',
 'ちからがじまん あばれることがすき ちょっとおこりっぽい ケンカをするのがすき ちのけがおおい',
 'からだがじょうぶ うたれづよい ねばりづよい しんぼうづよい がまんづよい',
 'かけっこがすき ものおとにびんかん おっちょこちょい すこしおちょうしもの にげるのがはやい',
 'こうきしんがつよい イタズラがすき ぬけめがない かんがえごとがおおい とてもきちょうめん',
 'きがつよい ちょっぴりみえっぱり まけずぎらい まけんきがつよい ちょっぴりごうじょう'
].map(t=>t.split(' '))
function trait(v,pid){
  const high=Math.max(...v)
  for(let i=0;i<6;i++){
    const k=(parseInt(pid,16)+i)%6
    if(v[[0,1,2,5,3,4][k]]===high)return traits[k][high%5]
  }
}
function stats(r){
  const base=[[45,45,55,45,55,63],[65,63,45,45,45,45],[55,55,45,63,45,45]][active.species]
  return base.map((x,i)=>{
    let t=Math.floor((2*x+r.v[i])/20)
    if(!i)return t+15
    const k=[1,2,5,3,4].indexOf(i)
    return Math.floor((t+5)*(10+Number(k===Math.floor(r.n/5))-Number(k===r.n%5))/10)
  }).join('-')
}
let results=[],page=0,active,workers=[],run=0
const headers=['ソフト選択日時','消費','性格','性別','H-A-B-C-D-S','合計','初期Seed','Timer0','性格値（PID）','Lv.5 実数値','個性','御三家','ROM']
const line=r=>[new Date(r.time).toISOString().slice(0,19).replace('T',' '),r.j,names[r.n],r.sex===1?'♀':'♂',r.v.join('-'),r.sum,r.seed,r.timer,r.pid,stats(r),trait(r.v,r.pid),$('species').options[active.species].text,active.game]
for(const h of headers){const th=document.createElement('th');th.textContent=h;$('head').append(th)}
function detail(r){
  $('title').textContent=r.seed
  $('sub').textContent=line(r)[0]+'　'+r.v.join('-')+'　Lv.5　'+stats(r)
  $('around').replaceChildren()
  for(const f of frames(BigInt('0x'+r.seed),Math.max(0,r.j-6),r.j+6,active.id)){
    const tr=$('around').insertRow()
    if(f.j===r.j)tr.className='hit'
    for(const x of [f.j,f.shiny?'★':'−',names[f.n],f.sex===1?'♀':'♂',f.pid,trait(r.v,f.pid)])tr.insertCell().textContent=x
  }
  $('detail').showModal()
}
function render(){
  $('rows').replaceChildren()
  for(const r of results.slice(page*50,page*50+50)){
    const tr=$('rows').insertRow()
    line(r).forEach((x,i)=>{
      const cell=tr.insertCell()
      if(i!==6){cell.textContent=x;return}
      const b=document.createElement('button')
      b.textContent=x;b.className='link';b.onclick=()=>detail(r);cell.append(b)
    })
  }
  $('count').textContent='検索結果　'+results.length.toLocaleString()+'件'
  $('prev').disabled=!page;$('next').disabled=(page+1)*50>=results.length
  $('page').textContent=results.length?(page+1)+' / '+Math.ceil(results.length/50):''
  $('csv').disabled=!results.length
}
$('prev').onclick=()=>{page--;render()}
$('next').onclick=()=>{page++;render()}
function sort(){
  const key=[r=>-r.sum,r=>r.j,r=>-r.v[5],r=>r.time][$('order').selectedIndex]
  results.sort((a,b)=>key(a)-key(b)||a.j-b.j||b.sum-a.sum||a.time-b.time)
  page=0;render()
}
$('order').onchange=sort
$('csv').onclick=()=>{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob(['\ufeff',[headers,...results.map(line)].map(x=>x.join(',')).join('\r\n')],{type:'text/csv'}))
  a.download='BW2-starters.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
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
  if(q.jobs<=0||q.hi<q.lo||q.max<q.min){info.textContent='範囲の上限は下限以上にしてください。';return}
  const token=++run,startTime=performance.now()
  active=q;results=[];page=0;render()
  $('inputs').disabled=$('go').disabled=true;$('stop').disabled=false
  info.textContent='検索を準備中…';$('progress').style.width='0'
  let done=0
  const fail=()=>{if(token===run)finish('検索を開始できません。HTTPS または localhost から開いてください。')}
  try{
    const module=await WebAssembly.compile(await (await fetch('starter.wasm')).arrayBuffer())
    if(token!==run)return
    const n=Math.min(6,Math.max(1,(navigator.hardwareConcurrency||4)-1),q.jobs)
    for(let i=0;i<n;i++){
      const w=new Worker('starter-worker.js')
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
