import {month,label,kind} from '../cards/model.js'
import {back} from '../cards/art.js'

// Consecutive public views contain everything needed to replay a move, even
// when the mover is a guest or a bot. Never roll the direction a second time.
export function describeMove(id,mode,prev,next){
  if(!prev || prev.round!==next.round || next.rev!==prev.rev+1 || !next.last) return null
  const seat=prev.turn, last=next.last
  const delta=mode.scores(next)[seat]-mode.scores(prev)[seat]
  const points=delta?' · '+(delta>0?'+':'')+delta+'점':''
  if(id==='seasons'){
    if(prev.draft){
      if(next.draft) return null
      const card=prev.market.find(c=>!next.market.includes(c))
      return {seat,card,draw:true,text:card==null?'더미에서 뽑기':label(card)+' 가져오기'}
    }
    const tile=month(last.id)-1
    if(next.land[tile].length===prev.land[tile].length) return null
    const owner=mode.owner(next.land[tile])
    const claim=owner!==-1&&mode.owner(prev.land[tile])!==owner
    return {seat,card:last.id,tile,text:label(last.id)+' 배치',result:(claim?(owner===seat?'점령':'상대 점령'):'표식 추가')+points}
  }
  const thief=id==='thief'
  const from=thief?prev.at:prev.pos[seat], to=thief?next.at:next.pos[seat]
  if(from===to){
    if(thief && prev.bag.length && !next.bag.length) return {seat,stop:true,text:'스톱 · '+last.bank+'장 확보'+points}
    return null
  }
  const clockwise=(to-from+12)%12
  const dir=clockwise<6?1:-1, count=Math.min(clockwise,12-clockwise)
  if(count>4 || (thief?last.seat:last.p)!==seat) return null
  const path=Array.from({length:count+1},(_,i)=>(from+dir*i+12)%12)
  const direction=(dir===1?'↻ 시계':'↺ 반시계')+' '+count+'칸'
  const text=(thief&&last.go?last.go+'고 · ':'')+label(last.id)+' · '+direction
  const result=thief?
    last.lost?last.lost+'장 반납':last.bank?last.bank+'장 확보':last.count?last.count+'장 발견':'빈칸':
    [last.raid==='taken'?'침공':last.raid==='blocked'?'방패 방어':'',
      last.count?(month(last.id)===to+1?'낸 패 포함 ':'')+last.count+'장 획득':last.raid==='none'?'빈칸':'',
      last.claim?'점령':'',last.bonus?'보급 +'+last.bonus:'',next.shields[to]?'방패 충전':''].filter(Boolean).join(' · ')
  const loot=thief?(last.lost?[]:[...next.won[seat],...next.bag].slice(prev.won[seat].length+prev.bag.length)):
    next.won[seat].slice(prev.won[seat].length)
  const tile=month(last.id)-1
  const pile=thief?prev.stalls[tile]:prev.piles[tile]
  return {seat,card:last.id,tile,placed:pile.length+1,light:[...pile,last.id].some(c=>kind(c)==='광'),
    ...(!thief && last.raid==='taken'?{rival:prev.owners[to]}:{}),
    path,direction,text,loot,result:result+points}
}

export function motionEnabled(){
  return !document.hidden && document.getElementById('intensity')?.value!=='0' &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches && !!Element.prototype.animate
}

// Position within the scrollable play area so the flight stays attached to the board.
export async function flyCard(root,html,from,to,duration=390){
  if(!from||!to) return
  const rect=root.getBoundingClientRect()
  const point=el=>{
    const r=el.getBoundingClientRect()
    return [r.x+r.width/2-rect.x+root.scrollLeft,r.y+r.height/2-rect.y+root.scrollTop]
  }
  const start=point(from),end=point(to)
  const print=document.createElement('span')
  print.className='arFlight'
  print.innerHTML=html
  root.append(print)
  const frame=(x,y,scale,angle)=>({transform:`translate(${x}px,${y}px) translate(-50%,-50%) scale(${scale}) rotate(${angle}deg)`})
  try{
    await print.animate([frame(...start,.8,-6),frame((start[0]+end[0])/2,(start[1]+end[1])/2-26,1.14,6),
      frame(...end,.74,0)],{duration,easing:'ease-in-out'}).finished
  }finally{print.remove()}
}

const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
export async function showMove(root,move,ctx,signal){
  const {card,name,colors,me}=ctx
  const {seat,tile,path}=move
  const area=root.querySelector('.arBoard')
  const dial=area.querySelector('.th-dial,.mn-orbit')
  const slots=area.querySelectorAll('.th-slot,.mn-tile,.ss-lot')
  const player=root.querySelector('.arSeats').children[seat]
  const hand=area.querySelector('.ss-zone')
  const face=move.card==null?'<span class="card arcCard">'+back+'</span>':card(move.card)
  const own=seat===me
  const source=area.querySelector(`.th-pick [data-id="${move.card}"],.mn-face [data-id="${move.card}"],.ss-zone:first-child [data-id="${move.card}"]`)
  const status=area.querySelector('.th-hint strong,.mn-prompt,.ss-status strong')
  const notice=area.querySelector('.th-story>span,.mn-log,.ss-status span')
  area.inert=true
  area.classList.add('arMoving')
  area.querySelector('.mn-inspect')?.setAttribute('hidden','')
  area.querySelector('dialog[open]')?.close()
  if(notice) notice.innerHTML=name(seat)+' · '+move.text
  if(status) status.textContent=move.stop?'보따리 확보':move.draw?'손패 보충':(tile+1)+'월에 패를 놓습니다'
  if(move.stop){
    await wait(390)
    return
  }
  if(move.draw){
    const from=area.querySelector(move.card==null?'.ss-back':`.ss-zone:last-child [data-id="${move.card}"]`)
    await flyCard(root,face,from,own?hand:player)
    return
  }
  const target=slots[tile]
  const focus=dial||target
  const bounds=focus.getBoundingClientRect()
  if(bounds.top<0||bounds.bottom>innerHeight) focus.scrollIntoView({block:'nearest'})
  if(own&&source) source.style.opacity='.22'
  target.classList.add('arDrop')
  await flyCard(root,face,own?source:player,target)
  if(signal.aborted) return
  if(!path){
    await wait(210)
    return
  }
  target.classList.remove('arDrop')
  const thief=dial.classList.contains('th-dial')
  if(thief){
    target.querySelector('.th-prints').innerHTML=face
    target.classList.add('th-stock')
    const count=target.querySelector(':scope > b')||target.appendChild(document.createElement('b'))
    count.textContent=move.placed
    slots[path[0]].classList.remove('th-here')
  }else{
    target.querySelector('.mn-stack').innerHTML=face
    const counter=target.querySelector('.mn-count')
    counter.classList.toggle('mn-light',move.light)
    counter.textContent=(move.light?'光 ':'')+move.placed+'장'
    const pawn=[...slots[path[0]].querySelectorAll('.mn-pawn')].find(el=>Number(el.textContent)===seat+1)
    if(pawn) pawn.style.visibility='hidden'
  }
  const sign=document.createElement('div')
  sign.className='arTrip'
  sign.setAttribute('role','status')
  sign.innerHTML=`<b style="color:${colors[seat]}">${name(seat)} · ${label(move.card)}</b><strong>${move.direction}</strong><span></span>`
  const rider=document.createElement('div')
  rider.className='arRider'
  rider.style.setProperty('--pawn',colors[seat])
  rider.innerHTML=thief?'<img src="./assets/magpie.svg" alt="까치">':String(seat+1)
  dial.append(sign,rider)
  const point=m=>({left:slots[m].style.left,top:slots[m].style.top})
  const progress=sign.querySelector('span')
  const stops=path.map(m=>(m+1)+'월')
  status.textContent=stops.join(' → ')
  Object.assign(rider.style,point(path[0]))
  progress.textContent=stops[0]+' → '+stops.at(-1)
  slots[path[0]].classList.add('arVisited')
  await wait(225)
  for(let i=1;i<path.length;i++){
    if(signal.aborted) return
    const start=point(path[i-1]),end=point(path[i])
    const step=rider.animate([start,{scale:'1.24',offset:.48},end],{duration:260,easing:'ease-in-out'})
    await step.finished
    if(signal.aborted) return
    Object.assign(rider.style,end)
    slots[path[i]].classList.add('arVisited')
    progress.textContent=stops[i]+' · '+i+' / '+(path.length-1)+'칸'
    if(i<path.length-1) await wait(100)
  }
  if(signal.aborted) return
  sign.querySelector('strong').textContent=stops.at(-1)+' 도착'
  progress.textContent=move.result
  rider.classList.add('arLanded')
  const destination=slots[path.at(-1)]
  if(!thief){
    destination.querySelector('.mn-stack').replaceChildren()
    const counter=destination.querySelector('.mn-count')
    counter.classList.remove('mn-light')
    counter.textContent='0장'
  }
  const collected=move.loot.slice(0,4)
  await Promise.all([wait(!thief&&move.result.length>20?1100:680),...collected.map(async (c,i)=>{
    await wait(125+i*52)
    // A raid appends the opponent's card after the cards picked up from the board.
    const from=move.rival!=null&&i===collected.length-1?root.querySelector('.arSeats').children[move.rival]:destination
    if(!signal.aborted) await flyCard(root,card(c),from,player,360)
  })])
}
