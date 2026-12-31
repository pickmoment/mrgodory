import {act,bot,deal,view,score,month,label,matches,group,tricks,nextDeal,automatic,kind,funds,eliminated,matchOver,canLowerCup} from './game.js'
import {faces,back} from './art.js'
import {room,playerName} from './room.js'
import {presetName,saleText,won,moneySummary,encode} from './rules.js'
import {preferences,settings} from './settings.js'
import {effects,celebrate} from './effects.js'

const $=id=>document.getElementById(id)
const table=$('table')
let game,state,seat=0,link=null,seats=1,playing=false,connected=false,timer
let substitutes=[],roomConfig={...preferences},manualOrder=[],bubbleTimer
const visible=()=>state.rules.display===0||state.result
const chatAllowed=()=>playing && connected && state.rules.advice && state.counts.length>3 && state.phase!=='join'
function bonusFace(id){
  const triple=kind(id,state)==='삼'
  return `<svg viewBox="0 0 63 99" aria-hidden="true"><rect width="63" height="99" fill="#f9e7ba"/><circle cx="31.5" cy="49" r="27" fill="${triple?'#233f88':'#b72921'}"/><text x="31.5" y="56" font-size="21" font-weight="bold" text-anchor="middle" fill="#ffe9ac">${triple?'삼':'쌍'}피</text></svg>`
}
let audio,muted=localStorage.getItem('mute')==='1'
let myName=playerName(localStorage.getItem('godory.name')),roomNames=[]
const botNames=['','매화','단풍','난초','모란']
const role=i=>i===0?'방장':'손님 '+i
const displayName=i=>i===seat?myName||'나':playing&&i<seats?roomNames[i]||role(i):botNames[i]
// Table templates use names in both text and double-quoted attributes.
const htmlName=i=>displayName(i).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
function refreshName(){
  for(const el of document.querySelectorAll('.editName b')) el.textContent=myName||'나'
}
refreshName()
document.addEventListener('click',e=>{
  if(!e.target.closest('.editName')) return
  $('nickname').value=myName
  $('nickname').setCustomValidity('')
  $('profile').showModal()
  $('nickname').select()
})
$('nickname').oninput=()=>$('nickname').setCustomValidity('')
$('rename').onsubmit=e=>{
  e.preventDefault()
  const input=$('nickname')
  const name=playerName(input.value)
  if(input.value.trim() && !name){
    input.setCustomValidity('표시할 이름을 1~8자로 입력해 주세요.')
    input.reportValidity()
    return
  }
  myName=name
  localStorage.setItem('godory.name',myName)
  link?.rename(myName)
  refreshName()
  $('profile').close()
  if($('detail').open && $('detail').querySelector('.editName')) details(seat)
  render(false)
}
const signed=n=>(n>0?'+':'')+n
const signedWon=n=>(n>0?'+':'')+won(n)
function myBalance(){
  const {balance,change,added}=funds(state,seat)
  const note=added?' · 리필 '+added+'회':state.result?' ('+signedWon(change)+')':''
  return `<span class="wallet">잔액 ${won(balance)}${note}</span>`
}
const isBot=i=>i>=(playing?seats:1) || state.substitutes?.includes(i)
const interactive=()=>state.turn===seat && (!playing || connected && !isBot(seat))
const soundIcon=()=>{
  $('sound').innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="1.8" fill="none"><path d="M3 9h4l5-4v14l-5-4H3Z"/><path d="'+(muted?'M16 9l6 6m0-6-6 6':'M15 8q4 4 0 8M18 5q7 7 0 14')+'"/></svg>'
  $('sound').title=muted?'소리 켜기':'소리 끄기'
  $('sound').setAttribute('aria-label',$('sound').title)
}
soundIcon()
function unlock(){
  if(muted || !window.AudioContext) return
  audio??=new AudioContext()
  if(audio.state==='suspended') audio.resume()
}
document.addEventListener('pointerdown',unlock)
document.addEventListener('keydown',unlock)
function slap(flip=false){
  if(!audio || muted) return
  for(const [freq,length,vol,delay] of [[flip?4600:2400,.043,.65,0],[flip?950:420,.09,.85,.009]]){
    const buf=audio.createBuffer(1,Math.floor(audio.sampleRate*length),audio.sampleRate)
    const samples=buf.getChannelData(0)
    for(let i=0;i<samples.length;i++) samples[i]=(Math.random()*2-1)*(1-i/samples.length)**4
    const src=audio.createBufferSource(), filter=audio.createBiquadFilter(), gain=audio.createGain()
    src.buffer=buf
    filter.type='lowpass'
    filter.frequency.value=freq
    gain.gain.value=vol
    src.connect(filter).connect(gain).connect(audio.destination)
    src.start(audio.currentTime+delay)
  }
}
$('sound').onclick=()=>{
  muted=!muted
  localStorage.setItem('mute',muted?'1':'0')
  soundIcon()
  unlock()
  slap()
}
$('previewFx').onclick=()=>{
  $('help').close()
  celebrate('고도리!','효과 미리보기 · +5점',3,muted?null:audio)
}

const card=(id,cls='',action='')=>{
  const tag=action?'button':'span'
  const title=label(id,state)
  return `<${tag} class="card ${cls}" data-id="${id}" ${action} title="${title}" aria-label="${title}">${faces[id]??bonusFace(id)}<small>${id>=48?"福":month(id)}</small></${tag}>`
}
function collected(ids,expanded=false){
  return ['광','열','띠','피'].map(t=>{
    const cards=ids.filter(c=>group(c,state)===t)
    return cards.length?`<span class="pile ${expanded?'expanded':''}">${cards.map(c=>card(c)).join('')}</span>`:''
  }).join('')
}
function stats(i){
  if(!visible()) return ''
  const s=score(state.won[i],state)
  return `<span class="stats">광 <b>${s.light}</b>　열 <b>${s.animal}</b>　띠 <b>${s.band}</b>　피 <b>${s.pi}</b></span>`
}
function player(i){
  const mine=i===seat, active=state.turn===i && !state.result
  const s=score(state.won[i],state)
  return `<div class="player ${mine?'mine':''} ${active?'active':''}" id="p${i}">
    <button class="profile" data-detail="${i}" aria-label="${htmlName(i)} 획득패 보기${mine?' 및 이름 설정, 잔액 '+won(funds(state,i).balance):''}">
      <span class="portrait">${faces[[0,4,36,16,20][i]]}</span>
      <span class="name">${i===state.players[0]?'<i>선</i> ':''}<bdi>${htmlName(i)}</bdi>${isBot(i)?'<small>컴퓨터</small>':''}</span>
      ${visible()?'<strong>'+s.base+'점</strong>':''}${state.go[i]?`<em>${state.go[i]}고</em>`:''}
      ${stats(i)}${mine?myBalance():''}
    </button>
    ${mine?'':`<div class="hidden-hand">${Array.from({length:state.counts[i]},()=>'<span class="card">'+back+'</span>').join('')}</div>`}
    <div class="loot">${state.rules.display===2&&!state.result?'':collected(state.won[i])}</div>
  </div>`
}
function message(){
  const {turn,call,phase,result}=state
  if(result) return result.winner<0?'나가리':htmlName(result.winner)+(result.total?' 총통':' 승리')+' · '+result.points+'점'
  if(playing && !connected) return '연결 확인 중'
  if(phase==='join') return interactive()?'이번 판 치실래요?':htmlName(turn)+' 선택 중'
  if(phase==='decide') return turn===seat?'고, 스톱?':htmlName(turn)+' 고민 중'
  if(phase==='cup') return interactive()?(state.rules.cup===3?'국진을 내릴까요?':'국진 선택'):htmlName(turn)+' 국진 선택 중'
  if(phase==='collect' && interactive() && !automatic(state)) return call||'패를 내 쪽으로 쓸어주세요'
  if(phase==='flip' && interactive() && !automatic(state)) return call||'더미를 눌러주세요'
  if(phase==='collect') return call || (state.take.length?'패를 걷습니다':'아쉽네요')
  if(phase==='flip') return call||'더미를 뒤집습니다'
  if(state.shaking) return call+' 한 장 내기'
  if(state.choices.length) return turn===seat?'가져올 패를 고르세요':htmlName(turn)+' 선택 중'
  return (call?call+'　':'')+(turn===seat?'내 차례':htmlName(turn)+' 차례')
}
function field(){
  const {field,choices,played,drawn,take}=state
  const months=[...new Set(field.map(month))]
  return months.map((m,j)=>{
    const group=field.filter(c=>month(c)===m)
    return `<div class="family ${group.length===2 && !group.includes(played) && !group.includes(drawn)?'pair':''}" style="--tilt:${[-6,4,-3,6,-4,3][j%6]}deg">
      ${group.map((c,k)=>card(c,(choices.includes(c)?'choice ':'')+(take.includes(c)?'taking ':'')+(c===drawn?'drawn':''),
      interactive() && choices.includes(c)?'data-play="'+c+'"':'')).join('')}</div>`
  }).join('')
}
function render(animate=true){
  const old=new Map([...table.querySelectorAll('[data-id]')].map(el=>[+el.dataset.id,el.getBoundingClientRect()]))
  const origin=table.querySelector('#p'+state.turn+' .hidden-hand')?.getBoundingClientRect()
  const {turn,hand,choices,phase,round,field:floor,drawn,result}=state
  const canPlay=interactive() && phase==='play'
  const groups=new Set(floor.map(month)).size
  const deciding=interactive() && phase==='decide'
  $('mode').textContent=state.counts.length+'인 '+(playing?'친구':'연습')+' · '+round+'판'
  $('mode').title='판 규칙 · '+presetName(state.rules)
  const joining=phase==='join'
  const over=matchOver(state)
  const out=eliminated(state,seat)
  const sitting=state.players.includes(seat)
  const bottom=sitting||joining?seat:state.players[0]
  const others=joining?state.counts.map((_,i)=>(seat+i+1)%state.counts.length).slice(0,-1).filter(i=>!eliminated(state,i))
    :[1,2].map(n=>state.players[(state.players.indexOf(bottom)+n)%3])
  const r=state.rules
  const payers=r.allPay?3:2
  const manualFlip=interactive() && phase==='flip' && r.flip
  const manualCollect=interactive() && phase==='collect' && !automatic(state)
  const extra=canPlay?tricks(state,hand):[]
  if(interactive() && canLowerCup(state)) extra.push({value:'double',text:'국진 쌍피로 내리기'})
  const arranged=r.sort?manualOrder.filter(c=>hand.includes(c)):hand
  const tools=extra.map(o=>`<button data-play="${o.value}">${o.text}</button>`).join('')
  const hint=c=>!joining && r.hint===0 && matches(floor,c).length
  const canUse=c=>canPlay&&(!state.shaking||state.shaking===month(c))
  const order=Array.from({length:state.counts.length},(_,i)=>(state.players[0]+i)%state.counts.length)
  const roster=order.map(i=>{
    const sold=state.sales.find(s=>s.i===i)
    const status=eliminated(state,i)?'파산 관전':sold?'죽음':state.players[0]===i?'선':state.players.includes(i)?'참가':state.turn===i?'선택 중':'대기'
    return `<span class="${state.turn===i?'now':''}"><bdi>${htmlName(i)}</bdi><b>${status}</b></span>`
  }).join('')
  const sales=state.sales.map(s=>`<button data-detail="${s.i}"><bdi>${htmlName(s.i)}</bdi> · ${!s.forced?'죽음':s.price?'광팔이 +'+s.price*payers:'자동 빠짐'}</button>`).join('')
  table.innerHTML=`
    <section class="others ${joining?'opening':''}">${others.map(player).join('')}</section>
    <section class="center">
      ${joining?`<div class="join"><h2>참가 선택</h2>
        <div class="unturned">${Array.from({length:6},(_,i)=>`<span class="card" style="rotate:${[-9,5,-3,7,-6,3][i]}deg">${back}</span>`).join('')}</div>
        <div class="roster">${roster}</div><p>자동으로 빠진 사람만 광팔이를 합니다.<br>${saleText(r)}</p></div>`:`
      <div class="sales">${sales}${state.carry>1?'<b>×'+state.carry+'</b>':''}${chatAllowed()?'<button id="chat">한마디</button>':''}</div>
      <div id="field" class="${groups>8?'dense':groups>6?'busy':''}">${field()}</div>
      <div id="stock">${manualFlip?'<button class="card deck manual" aria-label="더미 뒤집기" data-play="flip">'+back+'</button>':'<div class="card deck">'+(state.left?back:'')+'</div>'}<b>${state.left}장</b></div>`}
    </section>
    <div class="prompt ${tools?'special':''}"><span role="status">${over?'게임 종료':message()}<b id="clock"></b></span>
    ${tools}
    ${interactive()&&phase==='cup'?`<button data-play="animal">${r.cup===3?'열끗 유지':'열끗'}</button><button class="gold" data-play="double">${r.cup===3?'쌍피로 내리기':'쌍피'}</button>`:''}
    ${manualCollect?'<button class="gold" data-play="collect">걷기</button>':''}
    ${result?`<button id="settle">${over?'최종 순위':'정산'}</button>`:''}
    ${joining && interactive()?'<button data-play="out">죽기</button><button class="gold" data-play="in">치기</button>':''}
    ${deciding?'<button class="red" data-play="go">고!</button><button class="gold" data-play="stop">스톱</button>':''}
    ${result && (!playing||link?.hosting)?`<button class="gold" id="again">${over?'새 게임':'다음 판'}</button>`:''}
    </div>
    ${player(bottom)}
    <section id="hand" class="${canPlay?'ready':''}">${out||(!sitting&&!joining)?`<button data-detail="${seat}">${out?'파산으로 관전 중':'이번 판은 관전 중'}${visible()?' · 내 누적 '+signed(state.balance[seat])+'점':''}${myBalance()}</button>`:arranged.map(c=>card(c,(hint(c)||state.shaking===month(c)&&canPlay)?'match':'',canUse(c)?'data-play="'+c+'"':'')).join('')}</section>`
  table.classList.toggle('manualCollect',!!manualCollect)
  refreshClock()
  if(!animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const deck=table.querySelector('.deck')?.getBoundingClientRect()
  if(!deck) return
  for(const el of table.querySelectorAll('[data-id]')){
    const id=+el.dataset.id
    const before=old.get(id) || (id===drawn?deck:origin||deck)
    const after=el.getBoundingClientRect()
    if(before.width===0 || after.width===0) continue
    const dx=before.x-after.x+(before.width-after.width)/2,dy=before.y-after.y+(before.height-after.height)/2
    if(Math.abs(dx)+Math.abs(dy)<2) continue
    const flip=!old.has(id) && id===drawn
    el.animate([{transform:`translate(${dx}px,${dy}px) rotate(${dx>0?10:-9}deg) rotateY(${flip?95:0}deg) scale(${before.width/after.width})`,zIndex:30},
       {transform:'none',zIndex:30}],{duration:flip?325:235,easing:'cubic-bezier(.24,.72,.45,1)'})
  }
}
function refreshClock(){
  if(!$('clock')) return
  $('clock').textContent=state.deadline?' · '+Math.max(0,Math.ceil((state.deadline-Date.now())/1000))+'초':''
}
setInterval(refreshClock,300)
function schedule(){
  clearTimeout(timer)
  if(!game || game.result || playing&&(!link.hosting||!connected)) return
  if(!automatic(game) && !isBot(game.turn)){
    if(game.deadline) timer=setTimeout(()=>move(game.turn,bot(game)),Math.max(0,game.deadline-Date.now()))
    return
  }
  const delay=game.phase==='flip'?570:game.phase==='collect'?(game.call?1230:740):game.phase==='play'?1000:850
  timer=setTimeout(()=>move(game.turn,bot(game)),delay)
}
function update(next){
  const previous=state
  state=next
  const dealt=!previous || previous.round!==state.round || (!state.rev && previous.rev)
  if(dealt){
    manualOrder=[...state.hand]
    $('history').replaceChildren()
    $('talk').close()
    $('detail').close()
    $('bubble').hidden=true
  }
  render(!dealt)
  effects(state,previous,seat,displayName,muted?null:audio,dealt)
  if(dealt){
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
      table.querySelectorAll('#hand .card,#field .card').forEach((el,i)=>el.animate([
        {opacity:0,transform:'translate(40px,-50px) rotate(16deg)'},{opacity:1,transform:'none'}
      ],{duration:230,delay:i*42,fill:'backwards'}))
  }else if(previous.rev!==state.rev){
    if(state.phase==='flip'||state.phase==='pick') {
      setTimeout(()=>slap(),175)
      if(state.turn===seat && $('intensity').value==='2' && !matchMedia('(prefers-reduced-motion: reduce)').matches) navigator.vibrate?.(14)
    }else if(state.drawn!==undefined) setTimeout(()=>slap(true),165)
    else if(previous.take.length) slap(true)
  }
}
function sync(){
  game.substitutes=[...substitutes]
  const timed=game.rules.seconds && !game.result && !automatic(game) && game.turn<(playing?seats:1) && !substitutes.includes(game.turn)
  game.deadline=timed?Date.now()+game.rules.seconds*1000:0
  update(structuredClone(view(game,seat)))
  if(playing) link.publish(game)
  schedule()
}
function move(i,value){
  if(act(game,i,value)) sync()
}
function start(again=false){
  clearTimeout(timer)
  seat=0
  const {size,rules}=playing?roomConfig:preferences
  if(!again) state=null
  game=again?nextDeal(game):deal(1,size===3?0:size-1,size,undefined,rules)
  sync()
}
function play(value){
  if(!interactive()) return
  if(playing && !link.hosting) link.play(state,value)
  else move(seat,value)
}
function details(i){
  const s=score(state.won[i],state)
  const sold=state.sales.find(item=>item.i===i)
  const payers=state.rules.allPay?3:2
  const cards=state.rules.display===2&&!state.result?'종료 후 공개합니다.':collected(state.won[i],true)||'아직 가져온 패가 없어요.'
  const shown=state.shown[i]
  const cash=funds(state,i)
  $('detail').innerHTML=`<form method="dialog"><h2>${htmlName(i)} ${visible()?'· '+s.base+'점':''}<button>닫기</button></h2></form>
    ${i===seat?'<button class="editName">내 이름 설정</button>':''}
    ${state.rules.cup===3 && state.won[i].includes(32) && (i===seat || state.rules.display!==2 || state.result)?
      `<p>국진 · ${state.cup===1?'쌍피로 내렸습니다.':state.result?'열끗':'열끗으로 보관 중입니다. 내 차례에 한 번만 쌍피로 내릴 수 있습니다.'}</p>`:''}
    <p>${moneySummary(state.rules)}<br><strong>잔액 ${won(cash.balance)}</strong> · 이번 판 ${signedWon(cash.change)}
      <br>누적 손익 ${signedWon(cash.total)}${visible()?' ('+signed(state.balance[i])+'점)':''}
      ${cash.refills?`<br>누적 리필 ${cash.refills}회 · ${won(cash.refills*state.rules.startMoney)}`:''}</p>
    ${sold?`<p>${!sold.forced?'죽기를 선택해 광팔이 없이 관전합니다.':sold.price?
      `자동으로 빠짐 · 광팔이 ${sold.price}점 × ${payers}명 = +${sold.price*payers}점`:'자동으로 빠졌지만 판매할 패가 없습니다.'}</p>
      ${sold.shown.length?`<p>${state.rules.reveal?'손패 전체':'판매패'}</p>${collected(sold.shown,true)}`:''}`:
    `<p>${stats(i)}</p><h3>${visible()?s.bonuses.join(' · '):''}</h3>
    ${cards}${shown.length?'<p>공개한 패</p>'+collected(shown,true):''}`}`
  $('detail').showModal()
}
function settlement(){
  const g=state,r=g.result
  const over=matchOver(g)
  const order=g.balance.map((_,i)=>i)
  if(over) order.sort((a,b)=>g.balance[b]-g.balance[a])
  const notices=[]
  for(const i of order){
    const cash=funds(g,i)
    if(cash.added) notices.push(`${htmlName(i)} · 리필 ${cash.added}회 (+${won(cash.added*g.rules.startMoney)})`)
    if(cash.balance<=0 && !eliminated(g,i)) notices.push(htmlName(i)+' · 파산'+(over?'':g.rules.bankruptcy===2?' → 다음 판부터 관전':' → 계속 진행'))
  }
  if(over) notices.push(g.rules.bankruptcy===2?'참가자가 3명 미만이라 게임이 끝났습니다.':'파산자가 나와 게임이 끝났습니다.')
  const factors=[]
  if(g.carry>1) factors.push('나가리 ×'+g.carry)
  if(r.goFactor>1) factors.push('고 ×'+r.goFactor)
  if(g.shakes[r.winner]) factors.push('흔들기 ×'+2**g.shakes[r.winner])
  if(r.winner>=0 && g.rules.animals && score(g.won[r.winner],g).animal>=7) factors.push('멍따 ×2')
  if(g.rules.cap) factors.push('최대 '+g.rules.cap+'배')
  $('detail').innerHTML=`<form method="dialog"><h2>${over?'최종 순위':'이번 판 정산'}<button>닫기</button></h2></form>
    <h3>${message()}</h3><p>${moneySummary(g.rules)}</p>
    ${notices.length?`<p class="bankruptcyNotice">${notices.join('<br>')}</p>`:''}
    <table class="balances">
      <thead><tr><th>이름</th><th>이번 판</th><th>잔액</th></tr></thead>
      <tbody>${order.map(i=>{
        const value=g.balance[i]
        const rank=over?1+g.balance.filter(v=>v>value).length:0
        const cash=funds(g,i)
        return `<tr class="${i===seat?'self':''}">
          <th scope="row">${over?rank+'위 ':''}${htmlName(i)}<small>${eliminated(g,i)?'관전 · ':''}누적 ${signed(value)}점</small></th>
          <td class="${cash.change>0?'gain':cash.change<0?'loss':''}">${signedWon(cash.change)}<small>${signed(cash.points)}점</small></td>
          <td>${won(cash.balance)}<small>누적 ${signedWon(cash.total)}</small>${cash.refills?`<small>총 리필 ${cash.refills}회</small>`:''}</td>
        </tr>`
      }).join('')}</tbody>
    </table>
    <p>광팔이와 첫뻑을 포함한 금액입니다.</p>
    ${r.rows.length?'<h3>승자에게 지급한 금액</h3>':''}<p>${factors.join(' · ')}</p>
    ${r.rows.map(row=>`<p>${htmlName(row.payer)} → ${htmlName(r.winner)}　
      ${r.base}점 × ${row.factor} = ${r.base*row.factor}점 · ${won(r.base*row.factor*g.rules.pointValue)}
      ${row.pi?'피박 ':''}${row.light?'광박 ':''}${row.i!==row.payer?'고박 대납':''}</p>`).join('')}`
  $('detail').showModal()
}
table.onclick=e=>{
  const target=e.target.closest('button')
  if(!target) return
  if(target.id==='again') start(!matchOver(state))
  if(target.id==='settle') settlement()
  if(target.id==='chat' && chatAllowed()) $('talk').showModal()
  if(target.dataset.play) play(isNaN(target.dataset.play)?target.dataset.play:+target.dataset.play)
  if(target.dataset.detail) details(+target.dataset.detail)
}
let drag
table.onpointerdown=e=>{
  const el=e.target.closest('#hand .card,.manualCollect #field .taking')
  if(!el||drag) return
  el.setPointerCapture(e.pointerId)
  const id=+el.dataset.id
  const sweep=!!el.closest('#field')
  drag={x:e.clientX,y:e.clientY,el,id,sweep}
  if(!sweep && state.rules.hint===1){
    for(const node of table.querySelectorAll('#field .card')){
      if(month(+node.dataset.id)===month(id)){
        el.classList.add('pressed')
        node.classList.add('pressed')
      }
    }
  }
}
table.onpointermove=e=>{
  if(!drag) return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(drag.sweep){
    for(const card of table.querySelectorAll('.taking')) card.style.translate='0 '+Math.max(0,dy)+'px'
  }else if(Math.abs(dx)+Math.abs(dy)>6 && (state.rules.sort||drag.el.dataset.play)){
    drag.el.style.transform=`translate(${dx}px,${dy}px) rotate(${dx/15}deg)`
    drag.el.style.zIndex=10
  }
}
table.onpointercancel=()=>{
  if(drag){
    drag.el.style.transform=''
    drag.el.style.zIndex=''
  }
  table.querySelectorAll('.pressed,.taking').forEach(el=>{el.classList.remove('pressed');el.style.translate=''})
  drag=null
}
table.onpointerup=e=>{
  if(!drag) return
  const {el,x,y,id,sweep}=drag
  table.onpointercancel()
  if(!el.isConnected) return
  const dx=e.clientX-x,dy=e.clientY-y
  if(sweep){
    if(dy>24) play('collect')
  }else if(state.rules.sort && Math.abs(dx)>18 && Math.abs(dx)>Math.abs(dy)){
    const cards=[...table.querySelectorAll('#hand .card')]
    const current=cards.map(c=>+c.dataset.id)
    const target=cards.reduce((nearest,c)=>{
      const box=c.getBoundingClientRect()
      const dist=Math.abs(box.left+box.width/2-e.clientX)
      return dist<nearest.dist?{dist,id:+c.dataset.id}:nearest
    },{dist:Infinity})
    const index=current.indexOf(target.id)
    current.splice(current.indexOf(id),1)
    current.splice(index,0,id)
    manualOrder=current
    render(false)
  }else if(-dy>36 && el.dataset.play) play(id)
  else if(Math.hypot(dx,dy)>15) render(false)
}
function showRules(inRoom){
  const active=inRoom&&playing
  const current=active?{size:state.counts.length,rules:state.rules}:inRoom?roomConfig:preferences
  settings(current,{room:inRoom,min:inRoom?Math.max(3,seats):3,
    locked:inRoom&&(active||!!link&&!link.hosting),
    apply:config=>{
      if(inRoom){
        roomConfig={...config,size:Math.max(config.size,seats)}
        link?.configure(roomConfig.rules,roomConfig.size)
        showSeats(seats)
      }else{
        if(!link) roomConfig={...config}
        start()
      }
    }
  })
}
$('rules').onclick=()=>$('help').showModal()
$('mode').onclick=()=>showRules(!!link)
$('openRules').onclick=()=>{$('help').close();showRules(!!link)}
$('roomRules').onclick=()=>showRules(true)
$('invite').onclick=()=>{
  if(!link) $('create').elements.session.value=crypto.randomUUID()
  showSeats(seats)
  $('lobby').showModal()
}
function showSeats(n,names=roomNames){
  seats=n
  roomNames=names
  $('members').textContent=names.map((name,i)=>role(i)+(name?' '+name:'')).join(' · ')
  $('seats').textContent=n+' / 5명'+(playing?' · 진행 중':link?.hosting?'':' · 방장이 시작할 때까지 기다려주세요.')
  if(roomConfig.size<n){
    roomConfig.size=n
    if(link?.hosting && !playing) link.configure(roomConfig.rules,n)
  }
  $('roomRules').textContent=roomConfig.size+'인 · '+presetName(roomConfig.rules)+(playing||link&&!link.hosting?' · 규칙 보기':' · 규칙 설정')
  $('roomMoney').textContent=moneySummary(roomConfig.rules)
  $('begin').textContent='시작 · 컴퓨터 '+(roomConfig.size-n)+'명'
  $('begin').disabled=!connected
  $('replace').hidden=!playing || !link?.hosting || seats===1
  if(!$('replace').hidden){
    $('replacements').innerHTML=Array.from({length:n-1},(_,j)=>j+1).filter(i=>!substitutes.includes(i)).map(i=>
      `<button data-replace="${i}">${role(i)}${roomNames[i]?' · '+htmlName(i):''} 교체</button>`).join(' ')
    $('replace').hidden=!$('replacements').childElementCount
  }
}
$('replacements').onclick=e=>{
  const i=+e.target.dataset.replace
  if(!playing || !link?.hosting || !(i>0 && i<seats) || substitutes.includes(i)) return
  if(!confirm(role(i)+(roomNames[i]?' ('+displayName(i)+')':'')+'의 자리를 남은 모든 판에서 컴퓨터가 맡을까요?')) return
  substitutes.push(i)
  game.rev++
  sync()
  showSeats(seats)
}
function displayRemark({seat:i,round,text}){
  if(!chatAllowed() || round!==state.round || !Number.isInteger(i)||i<0||i>=seats||
     typeof text!=='string'||!text.trim()||text.length>60) return
  const row=document.createElement('p')
  row.textContent=displayName(i)+'　'+text
  $('history').append(row)
  if($('history').childElementCount>30) $('history').firstChild.remove()
  $('history').scrollTop=$('history').scrollHeight
  $('bubble').textContent=row.textContent
  $('bubble').hidden=false
  clearTimeout(bubbleTimer)
  bubbleTimer=setTimeout(()=>$('bubble').hidden=true,3200)
  if(link.hosting) link.remark(round,i,text)
}
function sendRemark(text){
  if(!chatAllowed()) return
  if(link.hosting) displayRemark({seat,round:state.round,text})
  else link.play(state,{text})
  $('remark').value=''
}
$('say').onsubmit=e=>{e.preventDefault();sendRemark($('remark').value.trim())}
$('reactions').onclick=e=>{
  if(e.target.matches('button')){sendRemark(e.target.textContent);$('talk').close()}
}
async function enter(program,session,hostKey){
  $('create').hidden=true
  $('connected').hidden=false
  $('share').hidden=true
  $('network').textContent='연결 중…'
  $('seats').textContent=''
  try{
    const client=await room({program,session,hostKey,name:myName,config:roomConfig.rules,size:roomConfig.size,onChat:displayRemark,
      onStatus(text){
        $('network').textContent=text
        connected=text==='연결됨'
        $('invite').textContent=connected?'친구 방':'연결 확인'
        showSeats(seats)
        if(playing){render(false);schedule()}
      },
      onSeats(n,names){
        showSeats(n,names)
        if(playing && link?.hosting) render(false)
      },
      onAction(i,{round,rev,value}){
        if(playing && !isBot(i) && typeof value?.text==='string'){
          displayRemark({seat:i,round,text:value.text})
          return
        }
        if(playing && !isBot(i) && game.round===round && game.rev===rev && value!=='tick') move(i,value)
      },
      onView(next,i,config,size){
        const changed=!next && (size!==roomConfig.size || encode(config)!==encode(roomConfig.rules))
        roomConfig={size,rules:config}
        showSeats(seats)
        if(!next){
          if(changed && $('settings').open) showRules(true)
          return
        }
        clearTimeout(timer)
        if(!playing){
          $('settings').close()
          $('lobby').close()
          state=null
        }
        playing=true
        seat=i
        game=null
        update(next)
      }
    })
    link=client
    client.rename(myName)
    if(client.hosting){
      $('link').value=location.href.split('#')[0]+'#'+new URLSearchParams({program,session,host:client.host})
      $('share').hidden=false
      showSeats(1,[myName])
    }
  }catch(e){$('network').textContent=e.message}
}
$('create').onsubmit=e=>{
  e.preventDefault()
  const data=new FormData(e.target)
  enter(data.get('program'),data.get('session'))
}
$('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText($('link').value);$('copy').textContent='복사했어요'}
  catch{$('link').select()}
}
$('begin').onclick=()=>{
  if(!connected) return
  playing=true
  $('share').hidden=true
  $('lobby').close()
  start()
}
$('leave').onclick=()=>{
  link?.close()
  link=null
  playing=connected=false
  substitutes=[]
  roomConfig={...preferences}
  seats=1
  roomNames=[]
  $('invite').textContent='친구와 치기'
  $('create').hidden=false
  $('connected').hidden=true
  $('copy').textContent='링크 복사'
  $('lobby').close()
  history.replaceState(null,'',location.pathname+location.search)
  start()
}
start()
const params=new URLSearchParams(location.hash.slice(1))
if(params.get('host')){
  $('lobby').showModal()
  enter(params.get('program'),params.get('session'),params.get('host'))
}
if('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js')
