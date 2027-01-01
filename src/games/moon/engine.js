import {month,kind} from '../../cards/model.js'
import {dealTerritory,holdings,premium,isCard,isInt,listOf,validBase} from '../../arcade/territory.js'

export function create(n){
  return {
    ...dealTerritory(n),pos:Array.from({length:n},(_,i)=>Math.floor(i*12/n)),
    piles:Array.from({length:12},(_,m)=>[m*4+3]),won:Array.from({length:n},()=>[]),
    owners:Array(12).fill(-1),shields:Array(12).fill(false),
    raids:Array(n).fill(0),stock:Array(n).fill(0),last:null
  }
}
export const steps=id=>({피:1,쌍:1,띠:2,열:3,광:4}[kind(id)])
const location=(g,id,dir)=>(12+g.pos[g.turn]+dir*steps(id))%12
export const ofMonth=(cards,m)=>cards.filter(c=>month(c)===m+1)
export const light=id=>kind(id)==='광'
export const ability=['보급 +2','근처 적마다 +2','내 패마다 +1','방패 충전']
const distance=(a,b)=>Math.min(Math.abs(a-b),12-Math.abs(a-b))

export function scores(g){
  return g.won.map((cards,i)=>{
    const c=holdings(g.owners,i)
    return cards.length+cards.filter(light).length+3*c.reduce((a,b)=>a+b,0)+premium(c)+g.stock[i]
  })
}
export const badge=(g,p)=>g.raids[p]>0
export function validView(g){
  if(!validBase(g)) return false
  const n=g.hands.length,seat=p=>isInt(p,0,n-1),m=v=>isInt(v,0,11),cards=h=>listOf(h,48,isCard)
  const exact=(list,size,fn)=>listOf(list,size,fn)&&list.length===size
  const v=g.last
  return exact(g.piles,12,p=>listOf(p,4,isCard))&&exact(g.won,n,cards)&&
    exact(g.pos,n,m)&&exact(g.owners,12,i=>i===-1||seat(i))&&
    exact(g.shields,12,x=>typeof x==='boolean')&&
    exact(g.raids,n,x=>isInt(x,0,36))&&exact(g.stock,n,x=>isInt(x,0,216))&&
    (v===null||(seat(v.p)&&isCard(v.id)&&m(v.to)&&[undefined,1,-1].includes(v.dir)&&isInt(v.count,0,4)&&isInt(v.bonus,0,6)&&
      ['taken','blocked','none'].includes(v.raid)&&typeof v.claim==='boolean'))
}

export function act(g,a){
  if(g.over||!isCard(a?.id)||![1,-1].includes(a.dir)) return false
  const p=g.turn,hand=g.hands[p],index=hand.indexOf(a.id)
  if(index<0) return false
  const to=location(g,a.id,a.dir),old=g.owners[to],season=Math.floor(to/3)
  g.piles[month(a.id)-1].push(...hand.splice(index,1))
  g.pos[p]=to
  const loot=g.piles[to].splice(0)
  let raid='none',bonus=0
  if(old!==-1&&old!==p){
    if(g.shields[to]){
      raid='blocked'
      g.shields[to]=false
    }else{
      const rival=g.won[old],targets=ofMonth(rival,to)
      const stolen=targets.find(light)??targets[0]
      loot.push(...rival.splice(rival.indexOf(stolen),1))
      g.raids[p]++
      raid='taken'
      if(targets.length===2) g.owners[to]=-1
    }
  }
  g.won[p].push(...loot)
  const count=ofMonth(g.won[p],to).length
  if(count>=2&&g.owners[to]===-1) g.owners[to]=p
  if(g.owners[to]===p){
    if(season===0) bonus=2
    if(season===1) bonus=2*g.pos.filter((m,i)=>i!==p&&distance(m,to)<=1).length
    if(season===2) bonus=count
    if(season===3) g.shields[to]=true
    g.stock[p]+=bonus
  }
  g.last={p,to,dir:a.dir,id:a.id,count:loot.length,bonus,raid,claim:old!==p&&g.owners[to]===p}
  if(g.deck.length) hand.push(g.deck.pop())
  g.over=g.hands.every(h=>!h.length)
  if(!g.over) g.turn=(p+1)%g.hands.length
  return true
}

// Neither the preview nor the computer looks at the next draw.
export function preview(g,action,before=scores(g)){
  // Copy the board arrays touched by act. Room metadata is not part of a move.
  const next={...g,hands:g.hands.map(h=>h.slice()),deck:g.deck.slice(),
    piles:g.piles.map(p=>p.slice()),won:g.won.map(w=>w.slice()),
    owners:g.owners.slice(),shields:g.shields.slice(),pos:g.pos.slice(),
    stock:g.stock.slice(),raids:g.raids.slice()}
  act(next,action)
  const delta=scores(next).map((s,i)=>s-before[i])
  return {next,delta,to:next.last.to}
}
export function bot(g){
  const p=g.turn,before=scores(g)
  let best=-Infinity,choice
  for(const id of g.hands[p]) for(const dir of [-1,1]){
    const action={id,dir}
    const {next,delta,to}=preview(g,action,before)
    const rivalLoss=delta.reduce((sum,d,i)=>i===p?sum:sum-d,0)
    let follow=0
    for(const card of g.hands[p]){
      if(card===id) continue
      for(const d of [-1,1]){
        const m=(to+12+steps(card)*d)%12
        follow=Math.max(follow,next.piles[m].length+(next.owners[m]!==-1&&next.owners[m]!==p?2:0))
      }
    }
    const danger=next.pos.some((m,i)=>i!==p&&distance(m,to)<=2&&m!==to)
    const v=delta[p]+rivalLoss/(g.hands.length-1)+follow*.35+
      (next.shields[to] ? .6 : 0)-(danger&&next.owners[to]===p ? .45 : 0)
    if(v>best){best=v;choice=action}
  }
  return choice
}
