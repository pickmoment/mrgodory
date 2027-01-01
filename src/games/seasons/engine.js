import {month,kind} from '../../cards/model.js'
import {dealTerritory,holdings,premium,isCard,isInt,listOf,validBase} from '../../arcade/territory.js'

export function create(n){
  const g=dealTerritory(n)
  return {...g,market:g.deck.splice(-4),land:Array.from({length:12},()=>[]),draft:false,last:null}
}

export function validView(g){
  if(!validBase(g)) return false
  const seat=i=>isInt(i,0,g.hands.length-1)
  return listOf(g.market,4,isCard)&&listOf(g.land,12,t=>listOf(t,3,seat))&&g.land.length===12&&
    typeof g.draft==='boolean'&&(!g.last||(seat(g.last.player)&&isCard(g.last.id)))
}

// A third different token settles a three-way tie in favour of the pioneer.
export function owner(tokens){
  return tokens.find((p,i)=>tokens.indexOf(p)!==i)??(tokens.length===3?tokens[0]:-1)
}
export const price=m=>kind(m*4)==='광'?4:3
export function scores(g){
  const owners=g.land.map(owner)
  return g.hands.map((_,p)=>premium(holdings(owners,p))+owners.reduce((v,i,m)=>v+(i===p?price(m):0),0))
}
export function badge(g,p){
  return holdings(g.land.map(owner),p).filter(n=>n===3).length>=2
}
export function act(g,a){
  if(g.over||!a) return false
  const hand=g.hands[g.turn]
  if(g.draft){
    if(a.draw===-1&&g.deck.length) hand.push(g.deck.pop())
    else {
      const i=g.market.indexOf(a.draw)
      if(i<0) return false
      hand.push(g.market[i])
      if(g.deck.length) g.market[i]=g.deck.pop()
      else g.market.splice(i,1)
    }
    g.draft=false
  }else{
    const i=hand.indexOf(a.place)
    if(i<0||!isCard(a.place)) return false
    g.land[month(a.place)-1].push(g.turn)
    hand.splice(i,1)
    g.last={player:g.turn,id:a.place}
    if(g.deck.length||g.market.length){
      g.draft=true
      return true
    }
  }
  g.over=g.hands.every(h=>!h.length)
  if(!g.over) do {g.turn=(g.turn+1)%g.hands.length} while(!g.hands[g.turn].length)
  return true
}

// Look at public tokens and our own hand only. Value both claiming a region
// and preventing another player from completing a season.
export function bot(g){
  const hand=g.hands[g.turn],owners=g.land.map(owner)
  function value(id){
    const m=month(id)-1,tokens=g.land[m]
    if(owners[m]!==-1) return 0
    const first=tokens[0],claimed=owner([...tokens,g.turn])
    if(claimed!==-1&&claimed!==g.turn) return -1
    const strength=p=>{
      const c=holdings(owners,p)
      const before=premium(c)
      c[Math.floor(m/3)]++
      return price(m)+premium(c)-before
    }
    const pair=hand.some(c=>month(c)===m+1&&(g.draft||c!==id))
    return strength(g.turn)*(claimed===g.turn?2:pair?1.4:1)+
      (first!=null&&first!==g.turn?strength(first)*.55:0)
  }
  const options=g.draft?g.market:hand
  let best,highest=-Infinity
  for(const card of options){
    const score=value(card)
    if(score>highest){best=card;highest=score}
  }
  return g.draft?{draw:g.deck.length&&highest<3?-1:best}:{place:best}
}
