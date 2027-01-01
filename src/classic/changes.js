import {matches,month,score,bonusSets} from '../cards/model.js'

// Buried bonuses share a pile for display, but never participate in matching.
export const fieldMonth=(g,id)=>id>=48?g.buried[id]:month(id)

// A bomb adds three cards in one strike. Picking amongst existing cards adds none.
export function placement(before,after){
  if(!before || before.round!==after.round || before.rev>=after.rev || before.turn!==after.turn) return null
  if(before.phase!=='play' && before.phase!=='flip') return null
  const added=after.field.filter(id=>!before.field.includes(id))
  const ids=added.filter(id=>id<48)
  if(!ids.length) return null
  const same=matches(before.field,ids[0])
  const targets=same.length===2 && after.take.includes(ids[0])?same.filter(c=>after.take.includes(c)):same
  const move={ids,targets,draw:before.phase==='flip'}
  if(added.length>ids.length) move.buried=added.filter(id=>id>=48)
  return move
}

// Compare ownership, not the steal counter. An opponent may have no pi left.
export function rewards(before,after){
  if(!before || before.round!==after.round || before.rev>=after.rev || after.rules.display===2) return null
  const to=before.turn
  const won=after.won[to]
  const gained=won.slice(before.won[to].length)
  const bonus=before.phase==='flip'?gained.filter(id=>id>=48):[]
  const stolen=[]
  if(before.phase==='collect'){
    for(const id of gained){
      const from=before.won.findIndex(pile=>pile.includes(id))
      if(from>=0 && from!==to) stolen.push({id,from})
    }
  }
  const reward={to,stolen}
  if(bonus.length) reward.bonus=bonus
  if(after.rules.display===0){
    const old=score(before.won[to],before),now=score(won,after)
    const add=now.base-old.base
    const combo=now.bonuses.find(name=>!old.bonuses.includes(name))
    if(add>0 || combo){
      const cards=combo?bonusSets.find(([,name])=>name===combo).slice(2):[]
      return {...reward,add,combo,cards,total:now.base}
    }
  }
  return stolen.length||bonus.length?reward:null
}
