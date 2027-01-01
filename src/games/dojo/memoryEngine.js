import {randomShuffle} from '../../cards/shuffle.js'
import {month} from '../../cards/model.js'

const months=rng=>randomShuffle(Array.from({length:12},(_,i)=>4*i),rng)

export function pairs(level,rng){
  const cards=months(rng).slice(0,[4,6,10][level-1])
    .flatMap(base=>randomShuffle([base,base+1,base+2,base+3],rng).slice(0,2))
  randomShuffle(cards,rng)
  if(cards.every((id,i)=>i%2 || month(id)===month(cards[i+1]))){
    // Avoid a trivial sweep when the shuffle happens to leave every pair together.
    const last=cards.length-1
    ;[cards[1],cards[last]]=[cards[last],cards[1]]
  }
  return {cards,open:[],matched:new Set(),attempts:0}
}

export function flip(game,i){
  const {cards,open,matched}=game
  if(open.length===2 || cards[i]==null || matched.has(i) || open.includes(i)) return
  open.push(i)
  if(open.length===1) return 'first'
  game.attempts++
  if(month(cards[open[0]])!==month(cards[open[1]])) return 'miss'
  open.forEach(index=>matched.add(index))
  open.length=0
  return matched.size===cards.length?'done':'pair'
}

export function pairResult({cards,attempts}){
  const target=cards.length/2
  const score=Math.min(100,Math.round(150*target/attempts))
  return {score,win:true,detail:`${attempts}번 만에 ${target}쌍 완성 · 실수 ${attempts-target}번`}
}

// Pick decoys from months absent from the board, so even similar 피 are unambiguous.
export function theft(level,rng){
  const deck=months(rng).map(base=>base+Math.floor(rng()*4))
  const cards=deck.splice(0,[4,6,9][level-1])
  const missing=randomShuffle(cards.slice(),rng).slice(0,level)
  const choices=randomShuffle([...missing,...deck.slice(0,3)],rng)
  return {cards,missing,choices,seconds:7-level}
}

export function chant(level,rng){
  const cards=months(rng).slice(0,2+level*2).map(base=>base+Math.floor(rng()*2))
  const order=[]
  while(order.length<level+4){
    const choices=order.length>=2 && order.at(-1)===order.at(-2)?cards.filter(id=>id!==order.at(-1)):cards
    order.push(choices[Math.floor(rng()*choices.length)])
  }
  return {cards,order}
}

export function roundResult(correct,replays=0){
  const score=Math.round(correct*100/3)-replays*5
  const detail='3문제 중 '+correct+'문제 성공'+(replays?' · 다시 보기 '+replays+'번':'')
  return {score:Math.max(0,score),win:correct>=2,detail}
}

// Stop advancing short reveals while the player reads help or leaves the tab.
export function clock(signal){
  let timer
  function cancel(){ clearTimeout(timer) }
  function wait(ms,callback){
    cancel()
    const tick=()=>{
      if(signal.aborted) return
      if(!document.hidden && !document.querySelector('dialog[open]')) ms-=100
      if(ms<=0) callback()
      else timer=setTimeout(tick,100)
    }
    timer=setTimeout(tick,100)
  }
  signal.addEventListener('abort',cancel,{once:true})
  return {wait,cancel}
}
