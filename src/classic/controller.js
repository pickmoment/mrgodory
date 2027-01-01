import {score,month,label,matches,group,kindName} from '../cards/model.js'
import {fieldMonth,placement,rewards} from './changes.js'
import {act,bot,deal,view,tricks,nextDeal,automatic,funds,eliminated,matchOver,canLowerCup,plainPiPair} from './engine.js'
import {faces,back,deckArt,bonusFace} from '../cards/art.js'
import {room,playerName} from '../network/room.js'
import {openFriends,showInvite} from '../network/friends.js'
import {avatar,recordClassic} from '../ui/journal.js'
import {mask} from '../cards/masks.js'
import {presetName,saleText,won,moneySummary,encode} from './rules.js'
import {preferences,savePreferences,settings,resizeRules,showLabels} from './settings.js'
import {effects,turnChime,flyCards,flyPi,clearPi,rewardPlan,vibrate,clearEffects} from './effects.js'
import {bindGestures} from './gestures.js'
import {currentAudio,cardSound} from '../ui/audio.js'
import {signed,signedWon,showDetails,settlement} from './panels.js'

const $=id=>document.getElementById(id)
const table=$('table')
document.body.insertAdjacentHTML('afterbegin',deckArt)
const pageTitle=document.title
const atHome=()=>document.body.classList.contains('atHome')
let pausedAt=0
let camera=localStorage.getItem('godory.camera')==='1'
const motion=()=>$('intensity').value!=='0' && !matchMedia('(prefers-reduced-motion: reduce)').matches
let game,state,seat=0,link=null,seats=1,playing=false,connected=false,timer
let roomAttempt=null
let substitutes=[],roomConfig={...preferences},manualOrder=[],bubbleTimer,lastOrder=''
const visible=()=>state.rules.display===0||state.result
const chatAllowed=()=>playing && connected && state.rules.advice && state.counts.length>3 && state.phase!=='join'
let myName=playerName(localStorage.getItem('godory.name')),roomNames=[],roomPictures=[]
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
  if(!atHome()) render(false)
}
function myBalance(){
  const {balance,change,added}=funds(state,seat)
  const note=added?' · 리필 '+added+'회':state.result?' ('+signedWon(change)+')':''
  return `<span class="wallet">잔액 ${won(balance)}${note}</span>`
}
const isBot=i=>i>=(playing?seats:1) || state.substitutes?.includes(i)
const interactive=()=>state.turn===seat && (!playing || connected && !isBot(seat))

const visibleLabel=id=>label(id,state,showLabels)
const captionLabel=id=>`<span data-caption="${id}">${visibleLabel(id)}</span>`
document.addEventListener('change',e=>{
  if(!e.target.matches('[data-label]')) return
  for(const el of document.querySelectorAll('.card[data-id]')) el.title=visibleLabel(+el.dataset.id)
  for(const el of document.querySelectorAll('[data-caption]')) el.textContent=visibleLabel(+el.dataset.caption)
})
const card=(id,cls='',action='')=>{
  const tag=action?'button':'span'
  const title=visibleLabel(id)
  const type=kindName(id,state)
  const stamp=`<small aria-hidden="true"><span>${id>=48?'福':month(id)}</span><b data-kind="${type}">${type}</b></small>`
  return `<${tag} class="card ${cls}" data-id="${id}" ${action} title="${title}" aria-label="${label(id,state)}">${faces[id]??bonusFace(id,state)}${stamp}</${tag}>`
}
function collected(ids,expanded=false){
  return ['광','열','띠','피'].map(t=>{
    const cards=ids.filter(c=>group(c,state)===t)
    return cards.length?`<span class="pile ${expanded?'expanded':''}">${cards.map(c=>card(c)).join('')}</span>`:''
  }).join('')
}
function stats(s){
  if(!s) return ''
  return `<span class="stats">광 <b>${s.light}</b>　열 <b>${s.animal}</b>　띠 <b>${s.band}</b>　피 <b>${s.pi}</b></span>`
}
const showTurn=()=>!state.result && (!playing || connected)
function turnOrder(){
  if(!showTurn()) return ''
  const {turn,players,phase}=state
  const index=players.indexOf(turn)
  const order=phase==='join'?[turn]:players.slice(index).concat(players.slice(0,index))
  return order.map((i,k)=>{
    const label=phase==='join'?'참가 선택 중':k===0?'지금':k===1?'다음':''
    const name=i===seat?(isBot(i)?'컴퓨터 대행':'나'):htmlName(i)
    return `<button data-detail="${i}" title="${htmlName(i)} 현황 보기" ${k===0?'aria-current="step"':''}>${label?`<small>${label} </small>`:''}<bdi>${name}</bdi></button>`
  }).join('<i aria-hidden="true">→</i>')
}
function player(i){
  const mine=i===seat, active=state.turn===i && showTurn()
  const picture=mine?avatar:playing?roomPictures[i]:0
  const s=visible()?score(state.won[i],state):null
  return `<div class="player ${mine?'mine':''} ${active?'active':''}" id="p${i}">
    <button class="profile" data-detail="${i}" aria-label="${htmlName(i)} 획득패 보기${mine?' 및 이름 설정, 잔액 '+won(funds(state,i).balance):''}">
      <span class="portrait">${picture?mask(picture):faces[[0,4,36,16,20][i]]}</span>
      <span class="name">${i===state.players[0]?'<i>선</i> ':''}<bdi>${htmlName(i)}</bdi>${isBot(i)?'<small>컴퓨터</small>':''}</span>
      ${s?'<strong>'+s.base+'점</strong>':''}${state.go[i]?`<em>${state.go[i]}고</em>`:''}
      ${stats(s)}${mine?myBalance():''}
    </button>
    ${mine?'':`<div class="hidden-hand">${Array.from({length:state.counts[i]},()=>'<span class="card">'+back+'</span>').join('')}</div>`}
    <div class="loot">${state.rules.display===2&&!state.result?'':collected(state.won[i])}</div>
  </div>`
}
function instruction(overview=false){
  if(!interactive() || state.result || automatic(state)) return ''
  switch(state.phase){
    case 'join': return '이번 판 칠까요?'
    case 'decide': return '고, 스톱?'
    case 'cup': return state.rules.cup===3?'국진 내릴까요?':'국진을 어디에 쓸까요?'
    case 'pick':
    case 'pickDraw': return '가져갈 패를 고르세요'
    case 'flip': return '더미를 눌러 뒤집으세요'
    case 'collect': return '패를 아래로 쓸어 담으세요'
    case 'play':
      if(state.shaking) return Number(state.shaking)+'월 패 한 장을 내세요'
      if(!state.hand.length) return '더미만 뒤집으세요'
      if(overview && camera) return '손패나 바닥패를 확대하세요'
      if(state.rules.hint===0 && state.field.some(c=>matchingHand(c).length)) return '손패나 바닥패를 고르세요'
      return '손패 한 장을 내세요'
  }
}
function message(){
  const {turn,call,phase,result}=state
  if(result) return result.winner<0?'나가리':htmlName(result.winner)+(result.total?' 총통':' 승리')+' · '+result.points+'점'
  if(playing && !connected) return '연결 확인 중'
  if(isBot(seat) && turn===seat) return '컴퓨터가 대신 진행 중'
  if(phase==='join' || state.choices.length) return htmlName(turn)+' 선택 중'
  if(phase==='decide') return htmlName(turn)+' 고민 중'
  if(phase==='cup') return htmlName(turn)+' 국진 선택 중'
  if(phase==='collect') return htmlName(turn)+' · '+(call || (state.take.length?'패 걷는 중':'가져갈 패 없음'))
  if(phase==='flip') return htmlName(turn)+' · '+(call||'더미 뒤집는 중')
  if(state.shaking) return htmlName(turn)+' · '+call+' 한 장 내기'
  return (call?call+'　':'')+htmlName(turn)+' 차례'
}
function orderedHand(){
  return state.rules.sort?manualOrder.filter(c=>state.hand.includes(c)):state.hand
}
function matchingHand(id){
  if(!interactive() || state.phase!=='play' || (state.shaking && state.shaking!==month(id))) return []
  return matches(orderedHand(),id)
}
function field(piles){
  const {choices,drawn,take}=state
  return [...piles.values()].map(({group,buried},j)=>{
    const bonus=buried.length?`<span class="buried">
      ${buried.map(c=>card(c,take.includes(c)?'taking':'')).join('')}
      <b>보너스 ×${buried.length}</b></span>`:''
    const picking=interactive() && choices.includes(group[0])
    const playable=matchingHand(group[0]).length>0
    const lit=playable && state.rules.hint===0
    return `<div class="family ${picking?'picking':''}" style="--tilt:${[-6,4,-3,6,-4,3][j%6]}deg">
      ${group.map(c=>card(c,lit?'match':(take.includes(c)?'taking ':'')+(c===drawn?'drawn':''),
      playable?'data-field="'+c+'"':picking && choices.includes(c)?'data-play="'+c+'"':'')).join('')}${bonus}</div>`
  }).join('')
}
// The close-up uses only cards already visible on the table.
function broadcast(){
  if(!camera || !showTurn()) return null
  const {phase,choices,played,drawn,field,take,turn}=state
  const current=drawn??played
  let cards,caption
  if(choices.length && !interactive()){
    cards=[current,...choices]
    caption='바닥패 선택 중'
  }else if(phase==='flip'){
    cards=take.length?take:played===undefined?[]:[played]
    caption=played===undefined?(take.length?'폭탄':'더미 뒤집기'):captionLabel(played)
  }else if(phase==='collect'){
    // A miss or a ppuk still needs to show the card just turned over.
    cards=take.includes(drawn)?take:[...take,...field.filter(c=>fieldMonth(state,c)===month(drawn))]
    caption=captionLabel(drawn)
  }else if(phase==='cup' && turn!==seat && state.rules.display!==2){
    cards=[32]
    caption='국진 선택 중'
  }else return null
  return {cards,current,caption}
}
function closeUp({cards,current,caption}){
  const row=cards.map(c=>card(c,(state.take.includes(c)?'taking ':'')+(c===current?'featured':''))).join('')
  const deck=!cards.length && !(interactive() && state.rules.flip)?`<span class="card">${back}</span>`:''
  const step=state.drawn===undefined?'낸 패':'뒤집은 패'
  return `<div id="field" class="broadcast" data-step="${step}" style="--count:${Math.max(1,cards.length)}">
    <div class="shot">${row||deck}</div>
    <div class="caption"><bdi>${htmlName(state.turn)}</bdi><span>${caption}</span></div>
  </div>`
}
let cancelFlight,decisionTimer
function render(animate=true,leaveZoom=false,move=null,flights=[]){
  clearPi()
  cancelFlight?.()
  cancelFlight=null
  gestures.cancel()
  const wasLive=!!table.querySelector('.broadcast')
  const liveShot=broadcast()
  table.classList.toggle('camera',camera)
  $('focusOpen').setAttribute('aria-pressed',String(camera))
  $('focusOpen').title=camera?'자동 카메라 끄기':'자동 카메라 켜기'
  const moving=animate && motion()
  const old=new Map()
  if(moving) for(const el of table.querySelectorAll('[data-id]')) old.set(+el.dataset.id,el.getBoundingClientRect())
  if($('pair').open && (leaveZoom || !interactive())){
    if(moving) for(const el of $('pairCards').children) old.set(+el.dataset.id,el.getBoundingClientRect())
    $('pair').close()
  }
  if(leaveZoom && $('focusView').open){
    if(moving) for(const el of focusCards.querySelectorAll('button[data-id]')) old.set(+el.dataset.id,el.getBoundingClientRect())
    $('focusView').close()
  }
  const origin=moving && table.querySelector('#p'+state.turn+' .hidden-hand .card:last-child')?.getBoundingClientRect()
  const oldDeck=moving && table.querySelector('.deck')?.getBoundingClientRect()
  const {hand,choices,phase,round,field:floor,drawn,result}=state
  const canPlay=interactive() && phase==='play'
  const guide=instruction(true)
  const decision=guide && ['join','pick','pickDraw','cup','decide'].includes(phase)
  const badge=decision?'선택 필요':'내 차례'
  const piles=new Map()
  for(const id of floor){
    const m=fieldMonth(state,id)
    if(!piles.has(m)) piles.set(m,{group:[],buried:[]})
    const pile=piles.get(m)
    if(id>=48) pile.buried.push(id)
    else pile.group.push(id)
  }
  const groups=piles.size+(guide && choices.length?1:0)
  const deciding=interactive() && phase==='decide'
  const size=state.counts.length
  const sequence=turnOrder()
  if(lastOrder!==sequence){
    $('turnOrder').innerHTML=sequence
    lastOrder=sequence
  }
  if($('detail').open && $('detail').dataset.player!==undefined) details(+$('detail').dataset.player,guide)
  table.classList.toggle('duel',size===2)
  $('mode').textContent=(size===2?'맞고':size+'인')+' '+(playing?'친구':'연습')+' · '+round+'판'
  $('mode').title='판 규칙 · '+presetName(state.rules,size)
  const joining=phase==='join'
  const over=matchOver(state)
  const out=eliminated(state,seat)
  const sitting=state.players.includes(seat)
  const bottom=sitting||joining?seat:state.players[0]
  const first=state.players.indexOf(bottom)
  const others=joining?state.counts.map((_,i)=>(seat+i+1)%state.counts.length).slice(0,-1).filter(i=>!eliminated(state,i))
    :state.players.slice(first+1).concat(state.players.slice(0,first))
  const r=state.rules
  const payers=r.allPay?3:2
  const manualFlip=interactive() && phase==='flip' && r.flip
  const manualCollect=interactive() && phase==='collect' && !automatic(state)
  const extra=canPlay?tricks(state,hand):[]
  if(interactive() && canLowerCup(state)) extra.push({value:'double',text:'국진 쌍피로 내리기'})
  const arranged=orderedHand()
  const tools=extra.map(o=>`<button data-play="${o.value}">${o.text}</button>`).join('')
  const hint=c=>!joining && r.hint===0 && piles.has(month(c))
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
      ${liveShot?closeUp(liveShot):`<div id="field" class="${groups>8?'dense':groups>6?'busy':''}">${field(piles)}</div>`}
      <div id="stock">${manualFlip?'<button class="card deck manual" aria-label="더미 뒤집기" data-play="flip">'+back+'</button>':'<div class="card deck">'+(state.left?back:'')+'</div>'}<b>${state.left}장</b></div>`}
    </section>
    <div class="prompt ${tools?'special':''} ${guide?'action':''} ${decision?'decision':''}">
    <span class="notice">${guide?`<strong>${badge}</strong>${guide}`:over?'게임 종료':message()}<b id="clock"></b></span>
    <div class="actions">${tools}
    ${interactive()&&phase==='cup'?`<button data-play="animal">${r.cup===3?'열끗 유지':'열끗'}</button><button class="gold" data-play="double">${r.cup===3?'쌍피로 내리기':'쌍피'}</button>`:''}
    ${manualCollect?'<button class="gold" data-play="collect">걷기</button>':''}
    ${result?`<button id="settle">${over?'최종 순위':'정산'}</button>`:''}
    ${joining && interactive()?'<button data-play="out">죽기</button><button class="gold" data-play="in">치기</button>':''}
    ${deciding?'<button class="red" data-play="go">고!</button><button class="gold" data-play="stop">스톱</button>':''}
    ${result && (!playing||link?.hosting)?`<button class="gold" id="again">${over?'새 게임':'다음 판'}</button>`:''}
    </div>
    </div>
    ${player(bottom)}
    <section id="hand" class="${canPlay?'ready':''}">${out||(!sitting&&!joining)?`<button data-detail="${seat}">${out?'파산으로 관전 중':'이번 판은 관전 중'}${visible()?' · 내 누적 '+signed(state.balance[seat])+'점':''}${myBalance()}</button>`:arranged.map(c=>card(c,(hint(c)||state.shaking===month(c)&&canPlay)?'match':'',canUse(c)?'data-play="'+c+'"':'')).join('')}</section>`
  table.classList.toggle('manualCollect',!!manualCollect)
  if(camera && !result){
    for(const area of table.querySelectorAll('#hand,#field:not(.broadcast),.loot')){
      if(!area.querySelector('.card') || area.querySelector('button')) continue
      area.tabIndex=0
      area.setAttribute('role','button')
      const name=area.id==='field'?'바닥패':area.id==='hand'?'내 손패':displayName(+area.closest('.player').querySelector('.profile').dataset.detail)+' 먹은 패'
      area.setAttribute('aria-label',name+' 크게 보기')
    }
  }
  if($('focusView').open) renderFocus()
  const announcement=guide?badge+' · '+guide:showTurn()?$('turnOrder').textContent:table.querySelector('.notice').textContent
  const live=$('turnNotice')
  if(live.textContent!==announcement){
    live.textContent=announcement
    document.title=guide?badge+' · '+pageTitle:pageTitle
    if(guide){
      if(!move && (decision || phase==='play')) turnChime(currentAudio(),decision)
      if($('intensity').value!=='0' && !matchMedia('(prefers-reduced-motion: reduce)').matches)
        table.querySelector('.notice').animate([{scale:'.94'},{scale:'1.04'},{scale:'1'}],{duration:390})
    }
  }
  refreshClock()
  if(!moving) return
  if(wasLive && !liveShot){
    table.querySelector('#field')?.animate([{scale:'1.18',opacity:.35},{scale:'1',opacity:1}],{duration:300,easing:'ease-out'})
  }
  const deck=table.querySelector('.deck')?.getBoundingClientRect()
  if(!deck) return
  if(move){
    const origins=move.ids.map(id=>move.draw?oldDeck||deck:old.get(id)||origin||deck)
    cancelFlight=flyCards(move,origins,card,move.contact)
  }
  for(const flight of flights) flyPi(flight,old,oldDeck||deck,card,displayName,state,currentAudio())
  for(const el of table.querySelectorAll('[data-id]')){
    const id=+el.dataset.id
    if(move?.ids.includes(id) || flights.some(f=>f.cards.some(c=>c.id===id))) continue
    if(wasLive && !old.has(id) && id!==drawn && el.closest('#field')) continue
    const before=old.get(id) || (id===drawn?deck:origin||deck)
    const after=el.getBoundingClientRect()
    if(before.width===0 || after.width===0) continue
    const dx=before.x-after.x+(before.width-after.width)/2,dy=before.y-after.y+(before.height-after.height)/2
    if(Math.abs(dx)+Math.abs(dy)<2 && Math.abs(before.width-after.width)<2) continue
    const flip=!old.has(id) && id===drawn
    el.animate([{transform:`translate(${dx}px,${dy}px) rotate(${dx>0?10:-9}deg) rotateY(${flip?95:0}deg) scale(${before.width/after.width})`,zIndex:30},
       {transform:'none',zIndex:30}],{duration:flip?325:camera?305:235,easing:'cubic-bezier(.24,.72,.45,1)'})
  }
}
function refreshClock(){
  if(atHome() || !$('clock')) return
  const seconds=state.deadline?Math.min(state.rules.seconds,Math.max(0,Math.ceil((state.deadline-Date.now())/1000))):null
  const clock=$('clock'),text=seconds===null?'':seconds+'초'
  if(clock.textContent!==text){
    clock.textContent=text
    clock.classList.toggle('urgent',seconds!==null && seconds<=5)
  }
  const focusClock=$('focusView').open && $('focusStatus').querySelector('b')
  if(focusClock && focusClock.textContent!==text) focusClock.textContent=text
  if($('pair').open && $('pairClock').textContent!==text) $('pairClock').textContent=text
}
setInterval(refreshClock,300)
function schedule(hold=0){
  clearTimeout(timer)
  if(atHome() || !game || game.result || playing&&(!link.hosting||!connected)) return
  if(!automatic(game) && !isBot(game.turn)){
    if(game.deadline) timer=setTimeout(()=>move(game.turn,bot(game)),Math.max(0,game.deadline-Date.now()))
    return
  }
  const delay=game.phase==='flip'?570:game.phase==='collect'?(game.call?1230:740):game.phase==='play'?1000:850
  timer=setTimeout(()=>move(game.turn,bot(game)),Math.max(delay,hold))
}
function update(next){
  const previous=state
  state=next
  const dealt=!previous || previous.round!==state.round || (!state.rev && previous.rev)
  if(dealt){
    manualOrder=[...state.hand]
    $('history').replaceChildren()
    $('talk').close()
    $('focusView').close()
    $('detail').close()
    $('bubble').hidden=true
  }
  const changed=dealt || previous.rev!==state.rev
  if(changed && state.result && (dealt || !previous.result) && state.players.includes(seat) && !state.substitutes?.includes(seat)){
    const mine=score(state.won[seat],state)
    recordClassic(state.counts.length, state.result.winner===seat, mine, state.result.points)
  }
  const move=dealt?null:placement(previous,state)
  const reward=dealt?null:rewards(previous,state)
  const plan=rewardPlan(state,previous,reward,move)
  const {hold}=plan
  if(changed) clearTimeout(decisionTimer)
  const contact=(interrupted=false)=>{
    if(move){
      const paired=move.targets.length>0
      cardSound(currentAudio(),paired)
      if(interrupted) return
      if(state.turn===seat) vibrate(paired?19:8)
      if(state.choices.length && interactive()) turnChime(currentAudio(),true)
    }
    if(changed){
      if(hold && camera && interactive()) decisionTimer=setTimeout(focusDecision,hold-(plan.contact||0))
      else focusDecision()
    }
    effects(state,previous,seat,displayName,currentAudio(),dealt,reward,plan)
  }
  // Keep an inspection open during other players' moves, until the next local action.
  const leaveZoom=changed && (previous?.turn===seat || interactive() || state.result)
  render(!dealt,leaveZoom,move && {...move,contact,delay:plan.strikeDelay},plan.flights)
  if(!cancelFlight) contact()
  if(dealt){
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
      table.querySelectorAll('#hand .card,#field .card').forEach((el,i)=>el.animate([
        {opacity:0,transform:'translate(40px,-50px) rotate(16deg)'},{opacity:1,transform:'none'}
      ],{duration:230,delay:i*42,fill:'backwards'}))
  }
  return hold
}
function sync(){
  game.substitutes=[...substitutes]
  const timed=game.rules.seconds && !game.result && !automatic(game) && game.turn<(playing?seats:1) && !substitutes.includes(game.turn)
  game.deadline=timed?Date.now()+game.rules.seconds*1000:0
  const hold=update(structuredClone(view(game,seat)))
  if(timed && hold){
    game.deadline+=hold
    state.deadline=game.deadline
  }
  if(playing) link.publish(game)
  schedule(hold)
}
function move(i,value){
  if(act(game,i,value)) sync()
}
function start(again=false){
  clearTimeout(timer)
  showTable()
  seat=0
  const {size,rules}=playing?roomConfig:preferences
  if(!again) state=null
  game=again?nextDeal(game):deal(1,size<=3?0:size-1,size,undefined,rules)
  sync()
}
function play(value){
  if(!interactive()) return
  if(playing && !link.hosting) link.play(state,value)
  else move(seat,value)
}
function chooseField(id){
  const hand=matchingHand(id)
  if(!hand.length) return
  if(hand.length===1 || plainPiPair(hand,state)) return play({hand:hand[0],field:id})
  $('pairTarget').innerHTML=card(id)+'<span>선택한 바닥패 '+captionLabel(id)+'</span>'
  $('pairCards').innerHTML=hand.map(c=>card(c,'','data-play="'+c+'"')).join('')
  $('pairCards').onclick=e=>{
    const button=e.target.closest('button[data-play]')
    if(button) play({hand:+button.dataset.play,field:id})
  }
  $('pair').showModal()
  refreshClock()
}
let focusView='hand',focusPlayer
const focusCards=$('focusCards')
function fitCards(){
  const n=focusCards.childElementCount
  if(!n) return
  const style=getComputedStyle(focusCards)
  const gap=parseFloat(style.gap)
  // clientWidth rounds fractional viewport pixels up, which can wrap a whole card.
  const availableWidth=focusCards.clientWidth-2*parseFloat(style.paddingInlineStart)-1
  const availableHeight=focusCards.clientHeight-2*parseFloat(style.paddingBlockStart)-5
  let width=0
  for(let cols=1;cols<=n;cols++){
    const rows=Math.ceil(n/cols)
    const w=(availableWidth+gap)/cols-gap
    const h=(availableHeight+gap)/rows-gap
    width=Math.max(width,Math.min(w,h*63/99))
  }
  focusCards.style.setProperty('--cw',Math.max(62,Math.floor(width))+'px')
}
new ResizeObserver(fitCards).observe(focusCards)
function renderFocus(){
  const {field,players,won,phase,rules,result,choices}=state
  const view=focusView==='field' && interactive() && choices.length?'pick':focusView
  const guide=instruction()
  for(const button of $('focusTabs').children)
    button.setAttribute('aria-pressed',button.dataset.view===focusView)
  const others=players.filter(i=>i!==seat)
  if(!others.includes(focusPlayer)) focusPlayer=others[0]
  const opponent=view==='others'
  const i=opponent?focusPlayer:seat
  const choosing=opponent && phase!=='join'
  $('focusPlayers').innerHTML=choosing?others.map(p=>
    `<button data-player="${p}" aria-pressed="${p===i}"><bdi>${htmlName(p)}</bdi></button>`).join(''):''
  let cards=[],empty='아직 먹은 패가 없어요.'
  if(view==='hand'){
    cards=orderedHand()
    empty='남은 손패가 없어요.'
  }else if(view==='field'){
    cards=[...field].sort((a,b)=>fieldMonth(state,a)-fieldMonth(state,b)||a-b)
    empty=phase==='join'?'참가자가 정해지면 바닥패가 공개됩니다.':'바닥에 패가 없어요.'
  }else if(view==='pick'){
    cards=state.choices
  }else if(view==='cup'){
    cards=[32]
  }else if(phase==='join'){
    empty='아직 참가자를 정하고 있어요.'
  }else if(rules.display===2 && !result){
    empty='이 판의 규칙에 따라 종료 후 공개됩니다.'
  }else if(!players.includes(i)){
    empty='이번 판은 관전 중입니다.'
  }else{
    cards=['광','열','띠','피'].flatMap(t=>won[i].filter(c=>group(c,state)===t))
  }
  const titles={hand:'내 손패',field:'바닥패',pick:'바닥패 선택',cup:'국진 선택'}
  $('focusTitle').textContent=titles[view]||((i===seat?'내':displayName(i))+' 먹은 패')
  if(cards.length){
    focusCards.innerHTML=cards.map(c=>{
      // Reuse the board's legal moves, including shaking and manual sorting.
      const source=(view==='pick'||view==='field'||view==='hand')?
        table.querySelector((view==='hand'?'#hand':'#field')+' [data-id="'+c+'"]'):null
      const playable=source?.hasAttribute('data-field')
      const canPlay=source?.hasAttribute('data-play')
      const lit=source?.classList.contains('match')
      const inactive=view==='hand' && phase==='play' && guide && !canPlay
      const style=lit?'lit':inactive?'inactive':playable && rules.hint===1?'holdHint':''
      return card(c,style,playable?'data-field="'+c+'"':canPlay?'data-play="'+c+'"':'')
    }).join('')
  }else focusCards.textContent=empty
  const loot=view==='mine'||opponent
  const points=loot && visible()?score(won[i],state):null
  $('focusNote').innerHTML=points?`<strong>${points.base}점</strong> ${points.bonuses.join(' · ')} ${stats(points)}`:cards.length?cards.length+'장':''
  const status=$('focusStatus')
  status.classList.toggle('required',!!guide)
  const info=table.querySelector('.notice').firstChild.textContent
  status.querySelector('span').textContent=guide?'내 차례 · '+guide:info
  const actions=$('focusActions')
  actions.replaceChildren()
  if(guide && (phase!=='play' || view==='hand')){
    for(const button of table.querySelectorAll('.actions button')){
      const copy=button.cloneNode(true)
      copy.removeAttribute('id')
      copy.onclick=()=>button.click()
      actions.append(copy)
    }
  }
  if(guide && phase==='play' && view!=='hand'){
    actions.innerHTML='<button id="focusBack">손패 보기</button>'
    $('focusBack').onclick=()=>selectFocus('hand')
  }else if(guide && choices.length && view!=='pick'){
    actions.innerHTML='<button id="focusBack">바닥패 선택</button>'
    $('focusBack').onclick=()=>selectFocus('field')
  }
  fitCards()
}
$('autoFocus').checked=camera
$('autoFocus').onchange=$('focusOpen').onclick=()=>{
  camera=!camera
  $('autoFocus').checked=camera
  localStorage.setItem('godory.camera',camera?'1':'0')
  if(atHome()) return
  render(false)
  focusDecision()
}
function focusDecision(){
  if(!camera || !interactive() || state.result || document.querySelector('dialog[open]')) return
  if(state.choices.length) openFocus('field')
  else if(state.phase==='cup') openFocus('cup')
  else if(state.phase==='decide') openFocus('mine',table.querySelector('.mine .loot'))
  else if(state.shaking) openFocus('hand')
}
function openFocus(view,source){
  if(!$('focusView').open) $('focusView').showModal()
  selectFocus(view)
  refreshClock()
  if(!motion()) return
  const area=source||table.querySelector(view==='hand'?'#hand':'#field')
  const box=area?.getBoundingClientRect()
  const x=box?box.left+box.width/2-innerWidth/2:0
  const y=box?box.top+box.height/2-innerHeight/2:0
  focusCards.animate([{transform:`translate(${x}px,${y}px) scale(.35)`,opacity:.4},{transform:'none',opacity:1}],
    {duration:270,easing:'cubic-bezier(.24,.72,.45,1)'})
}
focusCards.onclick=e=>{
  const floor=e.target.closest('button[data-field]')
  if(floor) return chooseField(+floor.dataset.field)
  const button=e.target.closest('button[data-play]')
  if(button) play(+button.dataset.play)
}
function selectFocus(view){
  focusView=view
  focusCards.scrollTop=0
  renderFocus()
}
$('focusTabs').onclick=e=>{
  if(e.target.dataset.view) selectFocus(e.target.dataset.view)
}
$('focusPlayers').onclick=e=>{
  const player=e.target.closest('[data-player]')
  if(!player) return
  focusPlayer=+player.dataset.player
  focusCards.scrollTop=0
  renderFocus()
}
$('turnOrder').onclick=e=>{
  const button=e.target.closest('[data-detail]')
  if(button) details(+button.dataset.detail)
}
function details(i,guide=instruction()){
  showDetails(i,guide,{state,seat,displayName,visible,showTurn,collected,stats})
}
const gestures=bindGestures(table,{
  rules:()=>state.rules,card,captionLabel,play,
  onOrder:order=>{manualOrder=order},
  redraw:()=>render(false)
})
table.onclick=e=>{
  if(gestures.suppressClick(e)) return
  if(camera && !state.result){
    const hand=e.target.closest('#hand')
    if(hand && hand.querySelector('.card')) return openFocus('hand',hand)
    const floor=e.target.closest('#field:not(.broadcast)')
    if(floor && !state.choices.length) return openFocus('field',floor)
    const pile=e.target.closest('.loot')
    if(pile && pile.childElementCount){
      focusPlayer=+pile.closest('.player').querySelector('.profile').dataset.detail
      return openFocus(focusPlayer===seat?'mine':'others',pile)
    }
  }
  const loot=e.target.closest('.loot .card')
  if(loot) return details(+loot.closest('.player').querySelector('.profile').dataset.detail)
  const target=e.target.closest('button')
  if(!target) return
  if(target.hasAttribute('data-field')) return chooseField(+target.dataset.field)
  if(target.id==='again') start(!matchOver(state))
  if(target.id==='settle') settlement(state,seat,htmlName,message())
  if(target.id==='chat' && chatAllowed()) $('talk').showModal()
  if(target.dataset.play) play(isNaN(target.dataset.play)?target.dataset.play:+target.dataset.play)
  if(target.dataset.detail) details(+target.dataset.detail)
}
table.onkeydown=e=>{
  if(e.target.matches('[role="button"]') && (e.key==='Enter'||e.key===' ')){
    e.preventDefault()
    e.target.click()
  }
}
function showRules(inRoom,active=playing){
  const current=active?{size:state.counts.length,rules:state.rules}:inRoom?roomConfig:preferences
  settings(current,{room:inRoom,min:inRoom?Math.max(2,seats):2,
    locked:active || inRoom&&!!link&&!link.hosting,
    apply:config=>{
      if(inRoom){
        const size=Math.max(config.size,seats)
        roomConfig={size,rules:resizeRules(config.rules,config.size,size)}
        link?.configure(roomConfig.rules,roomConfig.size)
        showSeats(seats)
      }else{
        roomConfig={...config}
      }
      refreshHome()
    }
  })
}
for(const button of document.querySelectorAll('[data-help]')) button.onclick=()=>$('help').showModal()
for(const button of document.querySelectorAll('[data-options]')){
  button.insertAdjacentHTML('afterbegin','<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M10 2h4l.7 2.6 2.2 1.3 2.6-.7 2 3.6-1.9 1.9v2.6l1.9 1.9-2 3.6-2.6-.7-2.2 1.3L14 22h-4l-.7-2.6-2.2-1.3-2.6.7-2-3.6 1.9-1.9v-2.6L2.5 8.8l2-3.6 2.6.7 2.2-1.3Z"/><circle cx="12" cy="12" r="3.5"/></svg>')
  button.onclick=()=>$('options').showModal()
}
$('mode').onclick=()=>showRules(playing,true)
$('setupRules').onclick=()=>showRules(false)
$('roomRules').onclick=()=>showRules(true)
$('fan').innerHTML=[28,8,0,40,20].map((id,i)=>
  `<span class="card" style="--n:${i-2};z-index:${3-Math.abs(i-2)}">${faces[id]}</span>`).join('')
function refreshHome(){
  const waiting=!!roomAttempt
  $('joinRoom').hidden=waiting
  $('moreGames').hidden=waiting
  $('homeSetup').hidden=waiting
  $('resume').hidden=waiting||!game
  $('invite').textContent=waiting?'친구 방으로':'친구와 치기'
  $('startNote').textContent=waiting?'친구 방을 나가면 연습할 수 있어요.':game?'새 게임을 시작하면 이전 연습 기록이 초기화돼요.':'빈자리는 컴퓨터가 채워요.'
  $('practice').textContent=game?'새 연습판 시작':'혼자 연습하기'
  for(const button of $('sizes').children) button.setAttribute('aria-pressed',String(+button.dataset.size===preferences.size))
  const name=presetName(preferences.rules,preferences.size)
  $('setupRules').querySelector('span').textContent=(name==='친구 고스톱'?'기본 규칙':name)+' · '+preferences.rules.goal+'점부터 고'
}
export function showHome(){
  clearTimeout(timer)
  clearTimeout(decisionTimer)
  cancelFlight?.()
  cancelFlight=null
  clearEffects()
  if(!atHome()) pausedAt=Date.now()
  document.body.classList.add('atHome')
  document.title=pageTitle
  $('turnNotice').textContent=''
  refreshHome()
}
function showTable(){
  clearEffects()
  document.body.classList.remove('atHome')
  $('menu').textContent=playing?'친구 방':'시작 화면'
  for(const dialog of document.querySelectorAll('dialog[open]')) dialog.close()
}
$('sizes').onclick=e=>{
  const button=e.target.closest('[data-size]')
  if(!button) return
  const size=+button.dataset.size
  savePreferences({size,rules:resizeRules(preferences.rules,preferences.size,size)})
  roomConfig={...preferences}
  refreshHome()
}
$('practice').onclick=()=>start()
$('resume').onclick=()=>{
  if(!game) return
  if(game.deadline){
    game.deadline+=Date.now()-pausedAt
    state.deadline=game.deadline
  }
  showTable()
  render(false)
  schedule()
  focusDecision()
}
$('menu').onclick=()=>playing?openLobby():showHome()
$('invite').onclick=()=>{
  if(roomAttempt) return openLobby()
  const {size}=preferences
  openFriends('classic',size===2?'맞고':'고스톱',size,session=>enter('mrgodory',session))
}
function openLobby(){
  showSeats(seats)
  $('lobby').showModal()
}
function showSeats(n,names=roomNames){
  seats=n
  roomNames=names
  $('members').textContent=names.map((name,i)=>role(i)+(name?' '+name:'')).join(' · ')
  $('lobbyTitle').textContent=connected?(roomConfig.size===2?'맞고':'고스톱')+(playing?' · 친구 방':' · 대기실'):'친구 방'
  $('seats').textContent=connected?n+' / '+roomConfig.size+'명 참여 중'+(playing||link?.hosting?'':' · 방장의 시작을 기다려 주세요.'):''
  $('roomRules').hidden=$('roomMoney').hidden=$('members').hidden=!connected
  $('begin').hidden=!link?.hosting||playing
  $('invitation').hidden=!connected||playing
  $('roomRules').textContent=(roomConfig.size===2?'2인 맞고':roomConfig.size+'인')+' · '+presetName(roomConfig.rules,roomConfig.size)+(playing||link&&!link.hosting?' · 규칙 보기':' · 규칙 설정')
  $('roomMoney').textContent=moneySummary(roomConfig.rules)
  $('begin').textContent='게임 시작'+(roomConfig.size>n?' · 컴퓨터 '+(roomConfig.size-n)+'명':'')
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
export async function enter(program,session,hostKey,byCode=false){
  const attempt=roomAttempt={}
  $('invitation').replaceChildren()
  $('network').textContent='연결 중…'
  refreshHome()
  openLobby()
  try{
    const client=await room({program,session,hostKey,byCode,name:myName,avatar,config:roomConfig.rules,size:roomConfig.size,onChat:displayRemark,
      onStatus(text){
        if(roomAttempt!==attempt) return
        $('network').textContent=text
        connected=text==='연결됨'
        if(playing) $('menu').textContent=connected?'친구 방':'연결 확인'
        showSeats(seats)
        if(playing){render(false);schedule()}
      },
      onSeats(n,names,pictures){
        if(roomAttempt!==attempt) return
        roomPictures=pictures
        showSeats(n,names)
        if(playing && link?.hosting) render(false)
      },
      onAction(i,{round,rev,value}){
        if(roomAttempt!==attempt) return
        if(playing && !isBot(i) && typeof value?.text==='string'){
          displayRemark({seat:i,round,text:value.text})
          return
        }
        if(playing && !isBot(i) && game.round===round && game.rev===rev && value!=='tick') move(i,value)
      },
      onView(next,i,config,size){
        if(roomAttempt!==attempt) return
        const changed=!next && (size!==roomConfig.size || encode(config)!==encode(roomConfig.rules))
        roomConfig={size,rules:config}
        showSeats(seats)
        if(!next){
          if(changed && $('settings').open) showRules(true)
          return
        }
        clearTimeout(timer)
        if(!playing){
          state=null
          playing=true
          showTable()
        }
        seat=i
        game=null
        update(next)
      }
    })
    if(roomAttempt!==attempt) return client.close()
    link=client
    client.rename(myName)
    if(client.hosting){
      showInvite($('invitation'),client)
      showSeats(1,[myName])
    }
  }catch(e){if(roomAttempt===attempt) $('network').textContent=e.message}
}
$('begin').onclick=()=>{
  if(!connected||!link?.hosting) return
  playing=true
  $('lobby').close()
  start()
}
$('leave').onclick=()=>{
  if(playing){
    state=game=null
    $('table').replaceChildren()
    $('turnOrder').replaceChildren()
    lastOrder=''
    $('bubble').hidden=true
  }
  link?.close()
  link=null
  playing=connected=false
  substitutes=[]
  roomConfig={...preferences}
  seats=1
  roomNames=[]
  roomPictures=[]
  roomAttempt=null
  $('invitation').replaceChildren()
  $('lobby').close()
  history.replaceState(null,'',location.pathname+location.search)
  showHome()
}
