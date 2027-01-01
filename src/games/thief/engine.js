import {month,kind,score} from '../../cards/model.js'
import {randomShuffle} from '../../cards/shuffle.js'

export const steps=id=>({광:4,열:3,띠:2}[kind(id)]||1)
export const stall=id=>month(id)-1
export const target=(g,id,dir)=>(g.at+dir*steps(id)+12)%12
const value=id=>({광:3,열:2}[kind(id)]||1)
export const total=cards=>cards.reduce((sum,id)=>sum+value(id),0)

export function prizes(cards){
  const {light,bonuses}=score(cards)
  const awards=bonuses.map(name=>[name,name==='고도리'?7:5])
  if(light>=3) awards.push(['삼광',5])
  const counts=new Uint8Array(12)
  for(const id of cards) counts[stall(id)]++
  for(let m=0;m<12;m++) if(counts[m]===3) awards.push([(m+1)+'월 독점',4])
  return awards
}

export const points=cards=>total(cards)+prizes(cards).reduce((sum,[,p])=>sum+p,0)
export const scores=g=>g.won.map(points)
export const badge=(g,seat)=>g.best[seat]>=7

export function create(n){
  if(![2,3,4].includes(n)) throw RangeError('광도둑은 2~4인 게임입니다.')
  // The fourth print of each month stays on the board, including December's double pi.
  const deck=Array.from({length:48},(_,i)=>i).filter(i=>i%4!==3)
  randomShuffle(deck)
  const stalls=Array.from({length:12},()=>[])
  for(const id of deck.splice(0,6)) stalls[stall(id)].push(id)
  return {turn:0,at:11,hands:Array.from({length:n},()=>deck.splice(0,3)),deck,stalls,
    won:Array.from({length:n},()=>[]),best:Array(n).fill(0),bag:[],go:0,last:null,over:false}
}

function bank(g){
  const i=g.turn
  g.best[i]=Math.max(g.best[i],g.bag.length)
  g.won[i].push(...g.bag)
  g.last.bank=g.bag.length
  g.bag=[]
  g.go=0
  g.over=g.hands.every(h=>!h.length)
  if(!g.over){
    do { g.turn=(g.turn+1)%g.hands.length } while(!g.hands[g.turn].length)
  }
}

export function act(g,action){
  if(g.over||!action) return false
  const {type,id,dir}=action
  const pending=g.bag.length>0
  if(type==='stop' && pending){
    bank(g)
    return true
  }
  const hand=g.hands[g.turn]
  if(!hand.includes(id)) return false
  if(pending ? type!=='go' : (type!=='move'||![-1,1].includes(dir))) return false
  const direction=pending?(Math.random()<.5?-1:1):dir
  if(pending) g.go++
  hand.splice(hand.indexOf(id),1)
  if(g.deck.length) hand.push(g.deck.pop())
  g.stalls[stall(id)].push(id)
  g.at=target(g,id,direction)
  const pile=g.stalls[g.at]
  g.last={seat:g.turn,id,dir:direction,count:pile.length,lost:0,bank:0,go:g.go}
  if(!pile.length){
    g.last.lost=g.bag.length
    pile.push(...g.bag)
    g.bag=[]
  }else g.bag.push(...pile.splice(0))
  if(!g.bag.length||!hand.length||g.go===2) bank(g)
  return true
}

// Compare both landings with banking now. Only use visible cards and our hand.
function baseline(g){
  const won=g.won[g.turn],banked=points(won)
  const cards=g.bag.length?[...won,...g.bag]:won
  return {cards,banked,before:g.bag.length?points(cards):banked}
}
export function preview(g,id,dir,base=baseline(g)){
  const at=target(g,id,dir)
  const cards=[...g.stalls[at],...(at===stall(id)?[id]:[])]
  const add=(cards.length?points([...base.cards,...cards]):base.banked)-base.before
  return {at,cards,add}
}
export function choices(g){
  const base=baseline(g)
  return g.hands[g.turn].flatMap(id=>{
    const routes=[-1,1].map(dir=>preview(g,id,dir,base))
    if(g.bag.length) return [{action:{type:'go',id},gain:(routes[0].add+routes[1].add)/2}]
    return routes.map(({at,add},idx)=>{
      // An exposed valuable card adjacent to the landing is an easy gift.
      const distance=Math.abs(at-stall(id))
      const risk=distance===0?0:value(id)*([1,11].includes(distance) ? .64 : .24)
      return {action:{type:'move',id,dir:idx?1:-1},gain:add-risk}
    })
  }).sort((a,b)=>b.gain-a.gain)
}
export function bot(g){
  const best=choices(g)[0]
  if(!best) return null
  if(g.bag.length && best.gain<=0) return {type:'stop'}
  return best.action
}

export function validView(g){
  const n=g?.hands?.length
  const int=(v,limit)=>Number.isInteger(v)&&v>=0&&v<=limit
  const card=id=>int(id,47)&&id%4!==3
  const seen=new Set()
  let size=0
  function pile(v,hidden=false,max=36){
    if(!Array.isArray(v)||v.length>max) return false
    size+=v.length
    for(const id of v){
      if(hidden && id===-1) continue
      if(!card(id)||seen.has(id)) return false
      seen.add(id)
    }
    return true
  }
  const list=(v,len,check)=>Array.isArray(v)&&v.length===len&&v.every(x=>check(x))
  if(![2,3,4].includes(n)||!int(g.turn,n-1)||!int(g.at,11)||!int(g.go,1)||
    !list(g.hands,n,h=>pile(h,true,3))||!pile(g.deck,true)||!list(g.won,n,pile)||
    !list(g.stalls,12,pile)||!list(g.best,n,x=>int(x,36))||!pile(g.bag)||size!==36||
    g.over!==g.hands.every(h=>!h.length)||(!g.over&&!g.hands[g.turn].length)) return false
  const l=g.last
  if(!l) return l===null&&!g.bag.length&&!g.go
  return int(l.seat,n-1)&&card(l.id)&&[-1,1].includes(l.dir)&&
    int(l.count,36)&&int(l.lost,36)&&int(l.bank,36)&&int(l.go,2)
}
