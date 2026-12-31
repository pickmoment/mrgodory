import {label} from '../../cards/model.js'
import {motionEnabled} from '../../arcade/travel.js'

// Animate the resolved turn without drawing cards or replaying the game rules.
async function throwCard(root,html,source,target,enemy,speed){
  const box=root.getBoundingClientRect()
  const point=el=>{
    const r=el.getBoundingClientRect()
    return [r.left+r.width/2-box.left+root.scrollLeft,r.top+r.height/2-box.top+root.scrollTop]
  }
  const [x,y]=point(source),[tx,ty]=point(target)
  const midX=box.width/2,midY=(y+ty)/2-22
  const layer=document.createElement('span')
  layer.className='arFlight dg-throw'+(enemy?' dg-hostile':'')
  layer.setAttribute('aria-hidden','true')
  layer.innerHTML=html
  root.append(layer)
  const dir=x<midX?1:-1
  const pose=(left,top,scale,roll,tilt)=>({
    transform:`translate3d(${left}px,${top}px,0) translate(-50%,-50%) perspective(700px) rotateZ(${dir*roll}deg) rotateY(${dir*tilt}deg) scale(${scale})`
  })
  try{
    await layer.animate([
      {...pose(x,y,source.offsetWidth/layer.offsetWidth,-7,55),easing:'cubic-bezier(.12,.78,.23,1)'},
      {...pose(midX,midY,1.12,8,-8),offset:.4},
      {...pose(midX,midY-6,1.16,2,0),offset:.61,easing:'cubic-bezier(.6,0,.88,.4)'},
      pose(tx,ty,.54,-17,36)
    ],{duration:455*speed,easing:'linear'}).finished
  }finally{layer.remove()}
}

function burst(area,type,strong){
  const fx=document.createElement('span')
  fx.className='dg-burst dg-'+type
  fx.setAttribute('aria-hidden','true')
  area.append(fx)
  const ring=document.createElement('i')
  fx.append(ring)
  ring.animate([{scale:.25,opacity:1},{scale:1.3,opacity:0}],{duration:330,fill:'forwards'})
  const n=strong?14:7
  for(let i=0;i<n;i++){
    const spark=document.createElement('i')
    const a=i*Math.PI*2/n,d=28+(i*19%46)
    fx.append(spark)
    spark.animate([
      {transform:'rotate('+a+'rad) translateX(8px)',opacity:1},
      {transform:'rotate('+a+'rad) translateX('+d+'px) scale(.2)',opacity:0}
    ],{duration:280+i%4*34,easing:'ease-out',fill:'forwards'})
  }
  if(type==='damage'){
    const cut=document.createElement('em')
    fx.append(cut)
    cut.animate([{scale:'0 1'},{scale:'1 1.4',offset:.25},{scale:'1.3 0',opacity:0}],{duration:225,fill:'forwards'})
  }
  setTimeout(()=>fx.remove(),420)
}

export async function showBattle(root,board,s,report,card,sound,enemyName){
  const {cards,events,reply}=report
  const hp={...report.start}
  const areas={hero:board.querySelector('.dg-info'),foe:board.querySelector('.dg-foe')}
  const target=side=>side==='hero'?areas.hero:areas.foe.querySelector('.dg-mask')
  const log=board.querySelector('.dg-log')
  const match=board.querySelector('.dg-target.dg-chosen .dg-face')
  const strong=document.getElementById('intensity').value==='2'
  const speed=strong?1:.78
  const live=()=>board.isConnected&&motionEnabled()
  let combo=0
  async function impact(event,rapid){
    const {side,text,delta}=event
    const area=areas[side],hero=side==='hero'
    const type=delta<0?'damage':delta>0?'heal':'skill'
    const max=hero?s.max:s.enemyMax
    const was=hp[side]
    hp[side]=Math.max(0,Math.min(max,was+delta))
    const actual=hp[side]-was
    if(actual){
      const title=hero?area.querySelector('span'):area.querySelector('.dg-title b')
      title.textContent=(hero?'♥ ':'')+hp[side]+' / '+max
      const meter=hero?board.querySelector(':scope > .dg-meter span'):area.querySelector('.dg-meter span')
      meter.style.width=hp[side]/max*100+'%'
    }
    if(!hero&&delta<0) combo++
    const chain=!hero&&delta<0&&combo>1
    const knockout=delta<0&&hp[side]===0
    const tag=document.createElement('span')
    tag.className='dg-effects dg-'+type+(knockout?' dg-finish':'')
    const title=document.createElement('b')
    title.textContent=(chain?combo+'연타 · ':'')+text
    tag.append(title)
    if(actual){
      const num=document.createElement('strong')
      num.textContent=(actual>0?'+':'−')+Math.abs(actual)
      tag.append(num)
    }
    area.append(tag)
    sound(type,chain?combo:1)
    burst(area,type,strong)
    if(delta<0){
      const kick=strong?(knockout?9:5):2
      area.animate([{translate:'0'},{translate:kick+'px -2px',filter:'brightness(1.48)',offset:.16},
        {translate:-kick+'px 1px',offset:.44},{translate:'2px 0'},{translate:'0'}],{duration:190})
    }
    const duration=(knockout?670:rapid?245:delta?500:470)*speed
    try{
      await tag.animate([{opacity:0,scale:.5},{opacity:1,scale:1.19,offset:.14},
        {opacity:1,scale:1,offset:.3},{opacity:1,translate:'0 -4px',offset:.78},
        {opacity:0,translate:'0 -17px'}],{duration}).finished
    }finally{tag.remove()}
  }
  const action=async (id,source,to,who)=>{
    log.textContent=who+' · '+label(id)
    source.style.opacity='.2'
    await throwCard(root,card(id),source,to,who===enemyName,speed)
  }
  const pick=board.querySelector('.dg-hand .dg-chosen .dg-face')
  await action(cards[0],pick,match||target(events[0]?.side),'내 패')
  if(!live()) return
  if(match){
    sound('match')
    match.style.opacity='.35'
    await match.animate([{scale:1.28,filter:'brightness(2)'},{scale:1}],{duration:145*speed}).finished
  }
  let captured=false
  for(const [i,event] of events.entries()){
    if(!live()) return
    if(match&&!captured&&event.card===cards[1]){
      captured=true
      await action(cards[1],match,target(event.side),'맞춰 먹은 패')
      if(!live()) return
    }
    if(!hp.foe&&event.side==='foe'&&event.delta<=0) continue
    const rapid=event.delta<0&&events[i+1]?.delta<0&&events[i+1].text===event.text
    await impact(event,rapid)
  }
  if(!live()||!reply) return
  if(reply.card!=null){
    const slot=board.querySelector('.dg-target'),face=slot.querySelector('.dg-face')
    const healing=reply.action<0
    const effect=(healing?'회복 ':'공격 ')+Math.abs(reply.action)
    face.innerHTML=card(reply.card)
    slot.querySelector('b').textContent=effect
    log.textContent=enemyName+' · '+effect
    await face.animate([{scale:1},{scale:1.22,filter:'brightness(1.45)'},{scale:1.1}],{duration:220*speed}).finished
    if(!live()) return
    await action(reply.card,face,target(healing?'foe':'hero'),enemyName)
  }else log.textContent='적의 행동이 취소됐습니다.'
  for(const event of reply.events){
    if(!live()) return
    await impact(event,false)
  }
}
