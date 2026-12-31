import {rules,defaultGoal} from './rules.js'

export const month = id => Math.floor(id/4)+1
export const flowers = '송학 매화 벚꽃 흑싸리 난초 모란 홍싸리 공산 국화 단풍 오동 비'.split(' ')
const kinds = ['광띠피피','열띠피피','광띠피피','열띠피피','열띠피피','열띠피피',
  '열띠피피','광열피피','열띠피피','열띠피피','광쌍피피','광열띠쌍']
export function kind(id,g){
  if(id>=48){
    const doubles=g?.rules?.bonusDouble??(g?.rules?.bonus===2?1:2)
    return id-48<doubles?'쌍':'삼'
  }
  return id===32 && g?.cup===1?'쌍':kinds[month(id)-1][id%4]
}
export const group = (id,g) => ['삼','쌍'].includes(kind(id,g))?'피':kind(id,g)
export const kindName = (id,g) => ({열:'열끗',쌍:'쌍피',삼:'삼피'}[kind(id,g)] || kind(id,g))
export function label(id,g,show={month:true,kind:true}){
  const name=id>=48?'보너스':month(id)+'월 '+flowers[month(id)-1]
  return [show.month&&name,show.kind&&kindName(id,g)].filter(Boolean).join(' ')
}
export const matches = (field,id) => field.filter(c=>month(c)===month(id))
// A bomb adds three cards in one strike. Picking amongst existing cards adds none.
export function placement(before,after){
  if(!before || before.round!==after.round || before.rev>=after.rev || before.turn!==after.turn) return null
  if(before.phase!=='play' && before.phase!=='flip') return null
  const ids=after.field.filter(id=>!before.field.includes(id))
  if(!ids.length) return null
  const same=matches(before.field,ids[0])
  const targets=same.length===2 && after.phase==='flip'?same.filter(c=>after.take.includes(c)):same
  return {ids,targets,draw:before.phase==='flip'}
}
const bonusSets=[[5,'고도리',4,12,29],[3,'홍단',1,5,9],[3,'초단',13,17,25],[3,'청단',21,33,37]]
export function score(cards,g) {
  const n = t => cards.filter(c=>group(c,g)===t).length
  const light=n('광'), animal=n('열'), band=n('띠')
  const pi=n('피')+cards.reduce((sum,c)=>sum+({쌍:1,삼:2}[kind(c,g)]||0),0)
  const bonuses=bonusSets.filter(([, ,...ids])=>ids.every(id=>cards.includes(id)))
  const base = [0,0,0,cards.includes(44)?2:3,4,15][light] + Math.max(0,animal-4)
    + Math.max(0,band-4) + Math.max(0,pi-9) + bonuses.reduce((v,b)=>v+b[0],0)
  return {light,animal,band,pi,base,bonuses:bonuses.map(b=>b[1])}
}
// Compare ownership, not the steal counter. An opponent may have no pi left.
export function rewards(before,after){
  if(!before || before.round!==after.round || before.rev>=after.rev) return null
  const to=before.turn
  const won=after.won[to]
  const stolen=[]
  if(before.phase==='collect' && after.rules.display!==2){
    for(const id of won.slice(before.won[to].length)){
      const from=before.won.findIndex(pile=>pile.includes(id))
      if(from>=0 && from!==to) stolen.push({id,from})
    }
  }
  if(after.rules.display===0){
    const old=score(before.won[to],before),now=score(won,after)
    const add=now.base-old.base
    const combo=now.bonuses.find(name=>!old.bonuses.includes(name))
    if(add>0 || combo){
      const cards=combo?bonusSets.find(([,name])=>name===combo).slice(2):[]
      return {to,stolen,add,combo,cards,total:now.base}
    }
  }
  return stolen.length?{to,stolen}:null
}
function shuffle(deck){
  const random=crypto.getRandomValues(new Uint32Array(deck.length))
  for(let i=deck.length-1;i>0;i--){
    const j=random[i]%(i+1)
    ;[deck[i],deck[j]]=[deck[j],deck[i]]
  }
  return deck
}
const four=cards=>cards.some(c=>matches(cards,c).length===4)
const broke=(r,points)=>r.startMoney+points*r.pointValue<=0
const requiredPlayers=size=>Math.min(3,size)
export const handSize=size=>size===2?10:7
export const eliminated=(g,i)=>g.rules.bankruptcy===2 && broke(g.rules,g.opening[i])
export function matchOver(g){
  if(!g.result) return false
  const r=g.rules
  if(r.bankruptcy===3) return g.balance.some(points=>broke(r,points))
  return r.bankruptcy===2 && g.balance.filter(points=>!broke(r,points)).length<requiredPlayers(g.balance.length)
}
export function deal(round=1,first=0,size=3,balance=Array(size).fill(0),config={},carry=1,refills=Array(size).fill(0)) {
  if(!Number.isInteger(size)||size<2||size>5) throw Error('2~5인만 가능합니다.')
  const r=rules({goal:defaultGoal(size),...config})
  const deck=shuffle(Array.from({length:48},(_,i)=>i))
  // Keep seat numbers stable for spectators, the relay and cumulative scores.
  const seats=Array.from({length:size},(_,i)=>i)
  const order=seats.map(i=>(first+i)%size).filter(i=>r.bankruptcy!==2 || !broke(r,balance[i]))
  if(order.length<requiredPlayers(size)) throw Error('참가할 수 있는 사람이 '+requiredPlayers(size)+'명 미만입니다.')
  const joining=order.length>3
  const hands=seats.map(i=>{
    if(!order.includes(i)) return []
    const h=deck.splice(0,handSize(size))
    return r.sort?h:h.sort((a,b)=>a-b)
  })
  const field=deck.splice(0,size===2?8:6)
  if(!r.four && [field,...hands].some(four)) return deal(round,first,size,balance,r,carry,refills)
  const zeros=()=>seats.map(()=>0)
  const g={round,rev:0,turn:joining?order[1]:order[0],deck,field,hands,won:seats.map(()=>[]),go:zeros(),
    players:joining?[order[0]]:order,waiting:joining?order.slice(1):[],sales:[],balance:[...balance],refills:[...refills],
    thresholds:seats.map(()=>r.goal),phase:joining?'join':'play',choices:[],take:[],call:'',result:null,
    rules:r,carry,cup:r.cup===3?0:r.cup,shakes:zeros(),shown:seats.map(()=>[]),skips:zeros(),turns:zeros(),
    ppuk:{},steal:0,lastGo:-1,opening:[...balance]}
  if(!joining) begin(g)
  return g
}
export function nextDeal(g){
  if(matchOver(g)) throw Error('파산 규칙에 따라 게임이 끝났습니다.')
  const first=g.players[0],size=g.hands.length
  const leader=g.rules.rotate?(first+1)%size:g.result.winner<0?first:g.result.winner
  const carry=g.result.winner<0 && g.rules.draw?(g.rules.stack?g.carry*2:2):1
  const refills=g.balance.map((_,i)=>funds(g,i).refills)
  return deal(g.round+1,leader,size,g.balance,g.rules,Math.min(carry,g.rules.cap||Number.MAX_SAFE_INTEGER),refills)
}
// All transfers already update the point balances, including sales and first ppuk.
export function funds(g,i){
  const {startMoney,pointValue}=g.rules
  const points=g.balance[i]-g.opening[i]
  const total=g.balance[i]*pointValue
  // Only carry prior refills in state. Reopening settlement must never credit a player twice.
  const previous=g.refills?.[i]??0
  const before=startMoney*(1+previous)+total
  const added=g.result && g.rules.bankruptcy===1 && before<=0?Math.floor(-before/startMoney)+1:0
  return {points,change:points*pointValue,total,balance:before+added*startMoney,refills:previous+added,added}
}
export function sale(cards,r,forced=false){
  const light=cards.some(c=>kind(c)==='광')
  const sold=forced?cards.filter(c=>kind(c)==='광' ||
    ((kind(c)==='쌍'||(c===32&&r.cup===1)) && r.doublePrice && (r.alone||light))):[]
  const price=sold.reduce((n,c)=>n+(kind(c)==='광'?r.lightPrice:r.doublePrice),0)
  return {sold,price,forced,shown:r.reveal?[...cards]:sold}
}
function chooseSeat(g,value){
  function sitOut(i,forced){
    g.sales.push({i,...sale(g.hands[i],g.rules,forced)})
    g.deck.unshift(...g.hands[i])
    g.hands[i]=[]
  }
  const i=g.waiting.shift()
  if(value==='in') g.players.push(i)
  else sitOut(i,false)
  if(g.players.length===3) g.waiting.splice(0).forEach(p=>sitOut(p,true))
  else if(g.players.length+g.waiting.length===3) g.players.push(...g.waiting.splice(0))
  if(g.waiting.length) g.turn=g.waiting[0]
  else begin(g)
}
function pay(g,from,to,amount){
  g.balance[from]-=amount
  g.balance[to]+=amount
}
function begin(g){
  for(const {i,price} of g.sales){
    if(!price) continue
    for(const p of g.players.slice(g.rules.allPay?0:1)) pay(g,p,i,price)
  }
  if(!g.rules.bottom && g.sales.length) shuffle(g.deck)
  // A bonus always has a normal replacement card below it.
  const count=g.rules.bonusDouble+g.rules.bonusTriple
  for(let id=48;id<48+count;id++){
    const pos=1+crypto.getRandomValues(new Uint32Array(1))[0]%g.deck.length
    g.deck.splice(pos,0,id)
  }
  g.phase='play'
  g.turn=g.players[0]
  if(g.rules.four===1){
    const winner=g.players.find(i=>four(g.hands[i]))??(four(g.field)?g.turn:null)
    if(winner!==null){
      g.shown[winner]=g.hands[winner].filter(c=>matches(g.hands[winner],c).length===4)
      finish(g,winner,true)
    }
  }
}
function call(g,text){g.call+=(g.call?' ':'')+text}
function stage(g,id,isDraw,target) {
  const same=matches(g.field,id)
  g.field.push(id)
  g.choices=[]
  if(isDraw && g.played!==undefined && month(g.played)===month(id)){
    const all=matches(g.field,id)
    if(all.length===3){
      g.take=[]
      g.ppuk[month(id)]=g.turn
      const reward=!g.turns[g.turn]?g.rules.firstP:0
      if(reward) for(const i of g.players) if(i!==g.turn) pay(g,i,g.turn,reward)
      call(g,reward?'첫뻑! +'+reward*(g.players.length-1):'뻑!')
    }else{
      g.take=all
      g.steal+=all.length===2?g.rules.kiss:g.rules.doubleHit
      call(g,all.length===2?'쪽!':'따닥!')
    }
  }else if(same.length===2 && target!==undefined){
    g.take.push(id,target)
  }else if(same.length===2){
    g.choices=same
    g.phase=isDraw?'pickDraw':'pick'
    return
  }else if(same.length){
    g.take.push(...same,id)
    if(same.length===3){
      const own=g.ppuk[month(id)]===g.turn
      g.steal+=own?g.rules.selfP:1
      call(g,own?'자뻑 먹기!':'뻑 먹기!')
    }
  }
  g.phase=isDraw?'collect':'flip'
}
function finish(g,winner,total=false) {
  const r=g.rules,s=score(g.won[winner],g),gos=g.go[winner]
  const base=total?10:s.base+Math.min(gos,2)
  const goFactor=gos<3?1:r.goTable?gos-1:2**(gos-2)
  const common=goFactor*g.carry*2**g.shakes[winner]*(r.animals&&s.animal>=7?2:1)
  const limit=r.cap||Infinity
  const liable=r.goBak && g.lastGo!==winner?g.lastGo:-1
  const rows=[]
  for(const i of g.players){
    if(i===winner) continue
    const other=score(g.won[i],g)
    const pi=!!(r.piBak && s.pi>=10 && other.pi<=r.piBak && (other.pi||r.zeroBak))
    const light=!!(r.lightBak && s.light>=3 && !other.light)
    const factor=Math.min(limit,common*(pi?2:1)*(light?2:1))
    const payer=liable<0?i:liable
    pay(g,payer,winner,base*factor)
    rows.push({i,payer,pi,light,factor})
  }
  g.result={winner,points:base*Math.min(limit,common),base,total,rows,goFactor}
  g.phase='end'
}
function next(g) {
  if(!g.deck.length){
    g.result={winner:-1,points:0,rows:[]}
    g.phase='end'
  }else{
    g.turn=g.players[(g.players.indexOf(g.turn)+1)%g.players.length]
    g.phase='play'
  }
}
function checkScore(g){
  const t=g.turn
  if(score(g.won[t],g).base>=g.thresholds[t]){
    if(!g.hands[t].length&&!g.skips[t]) finish(g,t)
    else g.phase='decide'
  }else next(g)
}
function holdsCup(g){
  return g.rules.cup===3 && g.cup===0 && g.won[g.turn].includes(32)
}
export function canLowerCup(g){
  return (g.phase==='play' || g.phase==='decide') && !g.shaking && holdsCup(g)
}
function cupChoiceNeeded(g){
  const t=g.turn
  if(g.cup===2) return g.won[t].includes(32)
  if(!holdsCup(g)) return false
  // Offer a last chance before automatic settlement or passing up a winning score.
  if(!g.hands[t].length && !g.skips[t]) return true
  return score(g.won[t],g).base<g.thresholds[t] && score(g.won[t],{...g,cup:1}).base>=g.thresholds[t]
}
function collect(g) {
  const t=g.turn
  g.field=g.field.filter(c=>!g.take.includes(c))
  if(!g.field.length && (g.deck.length||g.rules.last)){
    g.steal+=g.rules.sweep
    call(g,'싹쓸이!')
  }
  const steal=g.deck.length||g.rules.last?g.steal:0
  for(let i=0;i<steal;i++){
    g.won.forEach((pile,p)=>{
      if(p===t) return
      for(const type of ['피','쌍','삼']){
        const index=pile.findIndex(c=>kind(c,g)===type)
        if(index>=0){g.take.push(...pile.splice(index,1));break}
      }
    })
  }
  g.steal=0
  g.turns[t]++
  g.won[t].push(...g.take)
  g.take=[]
  delete g.played
  delete g.drawn
  if(cupChoiceNeeded(g)) g.phase='cup'
  else checkScore(g)
}

// A bomb spends three cards now and leaves two opportunities to draw without playing.
export function tricks(g,hand){
  const r=g.rules,i=g.turn,out=[]
  if(g.phase!=='play'||g.shaking) return out
  for(const m of new Set(hand.map(month))){
    const cards=hand.filter(c=>month(c)===m)
    if(cards.length!==3) continue
    const count=matches(g.field,cards[0]).length
    if(r.bomb && count===1) out.push({value:'bomb'+m,text:m+'월 폭탄',cards})
    if(r.shake && (!g.shakes[i]||r.shake===2) && !count)
      out.push({value:'shake'+m,text:m+'월 흔들기',cards})
  }
  if(g.skips[i]) out.push({value:'skip',text:'더미만 뒤집기 ×'+g.skips[i]})
  return out
}
function playCard(g,i,value){
  const hand=g.hands[i]
  // A field-first play commits both choices in one turn revision.
  let target
  if(value && typeof value==='object'){
    target=value.field
    value=value.hand
    if(!hand.includes(value) || !g.field.includes(target) || month(value)!==month(target)) return false
  }
  if(hand.includes(value)){
    if(g.shaking && month(value)!==g.shaking) return false
    if(!g.shaking) g.call=''
    delete g.shaking
    hand.splice(hand.indexOf(value),1)
    g.played=value
    stage(g,value,false,target)
    return true
  }
  const option=tricks(g,hand).find(t=>t.value===value)
  if(!option) return false
  g.call=''
  if(value==='skip'){
    g.skips[i]--
    g.phase='flip'
  }else if(value.startsWith('shake')){
    g.shaking=month(option.cards[0])
    g.shown[i].push(...option.cards)
    g.shakes[i]++
    call(g,g.shaking+'월 흔들기!')
  }else{
    g.hands[i]=hand.filter(c=>!option.cards.includes(c))
    g.take.push(...option.cards,...matches(g.field,option.cards[0]))
    g.field.push(...option.cards)
    g.skips[i]+=2
    g.steal++
    if(g.rules.bomb===2) g.shakes[i]++
    g.phase='flip'
    call(g,'폭탄!')
  }
  return true
}
export function automatic(g){
  return g.phase==='flip'?!g.rules.flip:g.phase==='collect' && (!g.rules.collect||!g.take.length)
}
export function act(g,player,value) {
  if(player!==g.turn) return false
  if(value==='double' && canLowerCup(g)){
    g.cup=1
    g.call='국진 쌍피!'
    // Before playing, keep the turn intact. Recheck an existing go/stop choice immediately.
    if(g.phase==='decide') checkScore(g)
    g.rev++
    return true
  }
  switch(g.phase){
    case 'join':
      if(!['in','out'].includes(value)) return false
      chooseSeat(g,value)
      break
    case 'play':
      if(!playCard(g,player,value)) return false
      break
    case 'pick':
    case 'pickDraw': {
      if(!g.choices.includes(value)) return false
      const drawn=g.phase==='pickDraw'
      g.take.push(drawn?g.drawn:g.played,value)
      g.choices=[]
      g.phase=drawn?'collect':'flip'
      break
    }
    case 'flip':
      if(value!=='tick' && !(value==='flip' && g.rules.flip)) return false
      g.drawn=g.deck.pop()
      while(g.drawn>=48){
        g.won[player].push(g.drawn)
        call(g,kind(g.drawn,g)==='삼'?'삼피!':'쌍피!')
        g.drawn=g.deck.pop()
      }
      stage(g,g.drawn,true)
      break
    case 'collect':
      if(value!=='tick' && !(value==='collect' && g.rules.collect)) return false
      collect(g)
      break
    case 'cup':
      if(!['animal','double'].includes(value)) return false
      g.cup=Number(value==='double')
      if(g.rules.cup===3 && g.cup===1) call(g,'국진 쌍피!')
      checkScore(g)
      break
    case 'decide':
      if(value==='stop') finish(g,player)
      else if(value==='go'){
        g.lastGo=player
        g.go[player]++
        g.thresholds[player]=score(g.won[player],g).base+1
        g.call=g.go[player]+'고!'
        next(g)
      }else return false
      break
    default: return false
  }
  g.rev++
  return true
}
export function bot(g) {
  const i=g.turn,hand=g.hands[i],ai=g.rules.ai
  const choose=arr=>arr[Math.floor(Math.random()*arr.length)]
  if(g.phase==='join'){
    if(ai===2) return choose(['in','out'])
    const weak=hand.filter(c=>kind(c,g)==='피').length>=4 && !hand.some(c=>kind(c,g)==='광')
    return ai===1 && weak?'out':'in'
  }
  if(canLowerCup(g) && score(g.won[i],{...g,cup:1}).base>score(g.won[i],g).base) return 'double'
  if(g.phase==='decide'){
    if(ai===2) return choose(['stop','go'])
    return ai===1 || g.go[i]>=3 || hand.length+g.skips[i]<=1?'stop':'go'
  }
  if(g.phase==='cup'){
    if(ai===2) return choose(['animal','double'])
    return score(g.won[i],{...g,cup:1}).base>=score(g.won[i],{...g,cup:0}).base?'double':'animal'
  }
  if(['flip','collect'].includes(g.phase)) return 'tick'
  const cards=g.choices.length?g.choices:hand.filter(c=>!g.shaking||month(c)===g.shaking)
  const options=tricks(g,hand)
  if(ai===2) return choose([...cards,...options.map(o=>o.value)])
  const special=options.find(o=>o.value.startsWith('bomb')||ai===0&&o.value.startsWith('shake'))
  if(special) return special.value
  if(!cards.length) return 'skip'
  const weight=c=>({광:5,열:3,띠:2,쌍:2,피:1}[kind(c,g)])
  const value=c=>{
    const same=matches(g.field,c)
    return g.choices.length?weight(c):same.length?10+weight(c)+Math.max(...same.map(weight)):-weight(c)
  }
  if(g.skips[i] && !g.choices.length && !g.shaking && !cards.some(c=>value(c)>0)) return 'skip'
  return cards.reduce((a,b)=>value(a)>=value(b)?a:b)
}
export function view(g,seat) {
  const {hands,deck,thresholds,ppuk,turns,steal,lastGo,...publicState}=g
  return {...publicState,field:g.phase==='join'?[]:g.field,counts:hands.map(h=>h.length),left:deck.length,hand:hands[seat]}
}
