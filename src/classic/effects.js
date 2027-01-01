import {cardSound,currentAudio} from '../ui/audio.js'
import {score,kindName} from '../cards/model.js'
import {faces,back} from '../cards/art.js'

// Short impacts stay at the card. Big calls use the space above the playing area.
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const canvas=document.createElement('canvas')
canvas.id='sparks'
canvas.setAttribute('aria-hidden','true')
const ctx=canvas.getContext('2d')
const banner=document.createElement('div')
banner.id='burst'
banner.setAttribute('aria-hidden','true')
document.body.append(canvas,banner)
let frame,hide,pendingReward,bannerUntil=0,level=Number(localStorage.getItem('godory.fx')??2)
const palette=['#fff4b5','#ffbb29','#f85332','#fff9eb','#ffc654','#f36d49']
const choice=document.getElementById('intensity')
choice.value=level
const preview=document.getElementById('previewFx')
preview.disabled=!level
preview.onclick=()=>{
  document.getElementById('options').close()
  celebrate('고도리!','효과 미리보기 · +5점',3,currentAudio(),false,[4,12,29])
}
// Keep the previous vibration behavior on first use, then remember it independently.
const vibrationKey='godory.vibration'
const celebrationPattern=[28,38,55]
let vibration=localStorage.getItem(vibrationKey)??(level===2?'normal':'off')
const supported=typeof navigator.vibrate==='function'
const panel=document.querySelector('.vibrationSettings')
export function vibrate(pattern){
  if(!supported || reduce.matches || vibration==='off') return
  if(vibration==='normal') return navigator.vibrate(pattern)
  const pulse=ms=>Math.round(ms*.55)
  return navigator.vibrate(Array.isArray(pattern)?pattern.map((ms,i)=>i%2?ms:pulse(ms)):pulse(pattern))
}
panel.innerHTML=`<label>진동<select><option value="off">끄기</option><option value="short">짧게</option><option value="normal">기본</option></select></label>
  <button type="button">진동 테스트</button><small role="status"></small>`
const vibrationChoice=panel.querySelector('select')
vibrationChoice.value=vibration
vibrationChoice.disabled=!supported
function syncVibration(){
  panel.querySelector('button').disabled=!supported || reduce.matches || vibration==='off'
  panel.querySelector('small').textContent=!supported?'이 브라우저는 진동을 지원하지 않아요.':
    reduce.matches?'기기의 동작 줄이기 설정으로 진동이 꺼져 있어요.':''
}
vibrationChoice.onchange=()=>{
  vibration=vibrationChoice.value
  localStorage.setItem(vibrationKey,vibration)
  if(supported && vibration==='off') navigator.vibrate(0)
  syncVibration()
}
panel.querySelector('button').onclick=()=>{
  if(vibrate(celebrationPattern)===false) panel.querySelector('small').textContent='이 기기에서 진동을 실행할 수 없어요.'
}
syncVibration()
reduce.addEventListener('change',syncVibration)
choice.onchange=()=>{
  localStorage.setItem(vibrationKey,vibration)
  level=Number(choice.value)
  preview.disabled=!level
  localStorage.setItem('godory.fx',level)
  clearEffects()
}
export function clearEffects(){
  cancelAnimationFrame(frame)
  clearTimeout(hide)
  clearTimeout(pendingReward)
  bannerUntil=0
  clearPi()
  banner.replaceChildren()
  ctx.clearRect(0,0,innerWidth,innerHeight)
}
function shower(x,y,power,blue=false){
  if(level<1||reduce.matches) return
  const ratio=Math.min(devicePixelRatio,2)
  const width=Math.floor(innerWidth*ratio),height=Math.floor(innerHeight*ratio)
  if(canvas.width!==width) canvas.width=width
  if(canvas.height!==height) canvas.height=height
  ctx.setTransform(ratio,0,0,ratio,0,0)
  const chips=[]
  const large=power===3
  const speed=Math.min(1.15,innerWidth/580)*(.55+power*.21)
  const count=[7,30,72,148][power]*level/2
  for(let i=0;i<count;i++){
    const angle=Math.random()*Math.PI*2
    const v=(120+Math.random()*450)*speed
    const paper=large&&i%2
    const delay=power>=2 && level===2 && i%3===0?.29:0
    chips.push({x:paper?(i%4===1?.14:.86)*innerWidth:x,y:paper?innerHeight*.64:y,
      u:paper?(Math.random()-.5)*600:v*Math.cos(angle),
      v:paper?-Math.random()*460-460:v*Math.sin(angle)-power*80,
      r:Math.random()*8,spin:(Math.random()-.5)*17,delay,life:(.29+Math.random()*.32)*(1+power*.6),
      size:(Math.random()*4+2)*(power?1:.55),paper,star:i%4===0,
      color:blue?['#bfdeff','#69bbef','#e0faff'][i%3]:palette[i%palette.length]})
  }
  cancelAnimationFrame(frame)
  const start=performance.now()
  function draw(t){
    const time=Math.max(0,t-start)/1000
    ctx.clearRect(0,0,innerWidth,innerHeight)
    if(time<.27){
      ctx.strokeStyle=blue?'#c6e9ff':'#ffdb7c'
      ctx.globalAlpha=.8*(1-time/.27)
      ctx.lineWidth=(1-time/.27)*4
      ctx.beginPath()
      ctx.arc(x,y,12+(1-(1-time/.27)**3)*(power?88:34),0,Math.PI*2)
      ctx.stroke()
    }
    let live=false
    for(const part of chips){
      const age=time-part.delay
      if(age>=part.life) continue
      live=true
      if(age<0) continue
      const d=(1-Math.exp(-1.8*age))/1.8
      const px=part.x+part.u*d,py=part.y+part.v*(part.paper?age:d)+age*age*(part.paper?595:410)
      ctx.save()
      ctx.translate(px,py)
      ctx.rotate(part.r+age*part.spin)
      ctx.globalAlpha=Math.min(1,(part.life-age)*4)
      ctx.fillStyle=part.color
      const a=part.size
      if(part.star){
        ctx.beginPath()
        for(let j=0;j<8;j++){
          const w=j%2?a*.43:a*1.95
          ctx.lineTo(w*Math.cos(j*Math.PI/4),w*Math.sin(j*Math.PI/4))
        }
        ctx.fill()
      }else ctx.fillRect(-a,-a,a*1.1*(part.paper?Math.cos(time*17):1),a*2.6)
      ctx.restore()
    }
    if(live) frame=requestAnimationFrame(draw)
  }
  frame=requestAnimationFrame(draw)
}
export function turnChime(audio,decision){
  chime(audio,1,false,decision?[988,740]:[659,880])
}

const center=rect=>({x:rect.left+rect.width/2,y:rect.top+rect.height/2})
const strikeDuration=move=>(move.draw?280:400)*(level===1?.78:1)
function rotation(el){
  const transform=getComputedStyle(el).transform
  if(transform==='none') return 0
  const matrix=new DOMMatrixReadOnly(transform)
  return Math.atan2(matrix.b,matrix.a)*180/Math.PI
}
// Fly above the board in viewport coordinates so rotated families and camera
// close-ups don't clip the card or bend its path. The real slots keep their size.
export function flyCards(move,origins,card,onContact){
  const field=document.getElementById('field')
  const find=id=>field?.querySelector(`[data-id="${id}"]`)
  const slots=move.ids.map(find)
  if(slots.some(el=>!el)) return null
  const targets=move.targets.map(find).filter(Boolean)
  const tilt=rotation(slots[0].parentElement)
  const rects=targets.map(el=>el.getBoundingClientRect())
  const target=rects.length?{
    x:rects.reduce((s,r)=>s+center(r).x,0)/rects.length,
    y:rects.reduce((s,r)=>s+center(r).y,0)/rects.length
  }:null
  const width=Math.min(innerWidth*.36,innerHeight*.235,232)*(level===1?.8:1)
  const duration=strikeDuration(move)
  const flights=move.ids.map((id,i)=>{
    const slot=slots[i]
    const rect=slot.getBoundingClientRect()
    const start=origins[i],from=center(start)
    const end=rect.width?center(rect):target
    const hit=target||end
    const spread=i-(move.ids.length-1)/2
    const direction=from.x<innerWidth/2?1:-1
    const peakX=innerWidth/2+spread*width*.36,peakY=innerHeight*(move.draw?.42:.37)
    const size=rect.width?slot.offsetWidth:targets[0].offsetWidth
    const landingScale=(targets[0]?.offsetWidth||size)/width
    const restAngle=tilt+rotation(slot)
    const hitAngle=target?tilt+rotation(targets[0])+spread*5:restAngle
    const layer=document.createElement('div')
    layer.className='strike'
    layer.setAttribute('aria-hidden','true')
    layer.style.setProperty('--cw',width+'px')
    layer.innerHTML=card(id)
    document.body.append(layer)
    slot.style.visibility='hidden'
    function pose(x,y,scale,tilt,roll,turn,shadow){
      return {
        transform:`translate3d(${x}px,${y}px,0) perspective(760px) rotateZ(${roll}deg) rotateX(${tilt}deg) rotateY(${turn}deg) scale(${scale})`,
        filter:`drop-shadow(0 ${shadow}px ${shadow*.68}px #00140f99)`
      }
    }
    const contact=pose(hit.x+spread*5,hit.y,landingScale,0,hitAngle,0,2)
    const arc=layer.animate([
      {...pose(from.x,from.y,Math.min(start.width/width,1),-12,-10*direction,move.draw?89:0,6),opacity:move.delay?0:1,easing:'cubic-bezier(.16,.74,.3,1)'},
      {...pose(peakX,peakY,1,9,spread*12+5*direction,-7*direction,35),opacity:1,offset:.5,easing:'ease-out'},
      {...pose(peakX,peakY-5,1.025,2,spread*12-2*direction,0,38),offset:.63,easing:'cubic-bezier(.48,.02,.85,.35)'},
      contact
    ],{duration,delay:move.delay||0,fill:'both'})
    return {slot,layer,arc,settle(){
      const rest=pose(end.x,end.y,size/width,0,restAngle,0,2)
      const recoil=pose(hit.x+spread*5,hit.y-4,landingScale*1.04,-6,hitAngle,0,5)
      layer.animate([contact,{...recoil,offset:.23},rest],{duration:130,easing:'ease-out',fill:'forwards'}).onfinish=()=>{
        slot.style.visibility=''
        layer.remove()
      }
    },hit}
  })
  const lead=flights[0]
  lead.arc.onfinish=()=>{
    lead.arc.onfinish=null
    for(const flight of flights) flight.settle()
    if(target){
      for(const el of targets) el.animate([{scale:1},{scale:.94,offset:.25},{scale:1}],{duration:140})
      shower(lead.hit.x,lead.hit.y,0)
    }
    onContact()
  }
  return ()=>{
    // A quick manual flip can replace the board before the card has landed.
    if(lead.arc.onfinish) onContact(true)
    lead.arc.onfinish=null
    for(const {layer,slot} of flights){
      for(const anim of layer.getAnimations()) anim.cancel()
      layer.remove()
      slot.style.visibility=''
    }
  }
}
const piFlights=new Map()
let finishBonus
export function clearPi(){
  finishBonus?.()
  finishBonus=null
  for(const [layer,slot] of piFlights){
    if(slot) slot.style.visibility=''
    for(const effect of layer.getAnimations()) effect.cancel()
    layer.remove()
  }
  piFlights.clear()
}
const piDuration=()=>level===2?1050:760
// The game resolves the whole draw at once. Reveal only what has landed so far.
function bonusProgress(g,to,pending,buried){
  const pile=g.won[to]
  const shown=score(buried?pile:pile.slice(0,pile.length-pending),g)
  const profile=document.querySelector('#p'+to+' .profile')
  const pi=profile?.querySelector('.stats b:last-child')
  const points=profile?.querySelector('strong')
  const stock=document.querySelector('#stock > b')
  if(pi) pi.textContent=shown.pi
  if(points) points.textContent=shown.base+'점'
  if(stock) stock.textContent=(g.left+pending+1)+'장'
}
// The old pile has already been laid out again. Use its saved card positions
// and keep the receiving slots in the layout until the travelling cards land.
export function flyPi({cards,to,delay,pending,buried},old,deck,card,nameOf,g,audio){
  const pile=document.querySelector(buried?'#field':'#p'+to+' .loot')
  const centerBox=document.querySelector('.center').getBoundingClientRect()
  const duration=piDuration()
  const senders=[...new Set(cards.map(s=>s.from).filter(i=>i!==undefined))]
  const stealing=senders.length>0
  if(!stealing&&!finishBonus){
    const notice=document.querySelector('#table .notice')?.firstChild
    const original=notice?.nodeType===Node.TEXT_NODE?notice.textContent:null
    if(original) notice.textContent=nameOf(to)+' · 더미 뒤집는 중'
    const stock=document.querySelector('#stock > b')
    const top=document.querySelector('#stock .deck:empty')
    if(top) top.innerHTML=back
    bonusProgress(g,to,pending,buried)
    finishBonus=()=>{
      bonusProgress(g,to,0)
      if(stock) stock.textContent=g.left+'장'
      if(original) notice.textContent=original
      top?.replaceChildren()
      finishBonus=null
    }
  }
  const width=stealing?Math.min(innerWidth*.175,innerHeight*.12,104):Math.min(innerWidth*.27,innerHeight*.17,152)
  const gap=Math.min(width*1.08,(innerWidth-width*1.25)/Math.max(1,cards.length-1))
  const caption=document.createElement('div')
  caption.className='piCall'
  caption.setAttribute('role','status')
  const kind=cards.length===1?kindName(cards[0].id,g):'피'
  const title=document.createElement('b')
  title.textContent=stealing?kind+' '+cards.length+'장 뺏기!':'보너스 '+kind+(buried?'!':' 획득!')
  const route=document.createElement('span')
  route.textContent=buried?'더미 → 뻑패':(stealing?senders.map(nameOf).join(' · '):'더미')+' → '+nameOf(to)
  caption.append(title,route)
  document.body.append(caption)
  const labelY=Math.min(centerBox.top+centerBox.height*.44+width*.93,centerBox.bottom-caption.offsetHeight-6)
  const midY=labelY-width*.93
  caption.style.top=labelY+'px'
  piFlights.set(caption,null)
  caption.animate([{opacity:0,visibility:'hidden',scale:.75},{opacity:1,visibility:'visible',scale:1.1,offset:.18},{scale:1,opacity:1,offset:.28},
    {scale:1,opacity:1,offset:.86},{opacity:0,scale:.95}],{duration,delay,fill:'both'}).onfinish=()=>{
    caption.remove()
    if(piFlights.delete(caption)&&pending===1) finishBonus?.()
  }
  for(const from of senders){
    document.querySelector('#p'+from+' .profile')?.animate([
      {boxShadow:'0 0 0 0 #ff5129'},{boxShadow:'0 0 18px 4px #ff5129',offset:.28},{boxShadow:'none'}
    ],{duration:duration*.52,delay})
  }
  cards.forEach(({id},i)=>{
    const slot=pile?.querySelector('[data-id="'+id+'"]')
    const start=stealing?old.get(id):deck,end=slot?.getBoundingClientRect()
    if(!start?.width || !end?.width) return
    const layer=document.createElement('div')
    layer.className='strike piFlight'
    layer.setAttribute('aria-hidden','true')
    layer.style.setProperty('--cw',width+'px')
    layer.innerHTML=card(id)
    if(!stealing){
      layer.classList.add('bonusFlip')
      layer.insertAdjacentHTML('beforeend','<span class="card bonusBack">'+back+'</span>')
    }
    document.body.append(layer)
    slot.style.visibility='hidden'
    piFlights.set(layer,slot)
    const spread=i-(cards.length-1)/2
    const x=innerWidth/2+spread*gap,y=midY+Math.abs(spread)*5
    const pose=(p,s,angle,flip=0)=>`translate3d(${p.x}px,${p.y}px,0) rotate(${angle}deg) scale(${s}) rotateY(${flip}deg)`
    const arc=layer.animate([
      {transform:pose(center(start),start.width/width,0,stealing?0:180),opacity:stealing?1:0,easing:'cubic-bezier(.2,.72,.3,1)'},
      ...(stealing?[]:[{transform:pose(center(start),start.width/width,-4,180),opacity:1,offset:.08,easing:'ease-in-out'}]),
      {transform:pose({x,y},1,spread*6-4),opacity:1,offset:.4,easing:'ease-out'},
      {transform:pose({x,y:y-6},1.05,spread*5+2),offset:.62,easing:'cubic-bezier(.55,0,.8,.55)'},
      {transform:pose(center(end),end.width/width,0)}
    ],{duration:duration*.8,delay:delay+duration*.16*i/cards.length,fill:'both'})
    arc.onfinish=()=>{
      if(!piFlights.delete(layer)) return
      layer.remove()
      slot.style.visibility=''
      if(!stealing) bonusProgress(g,to,pending-1,buried)
      slot.animate([{scale:1.38,boxShadow:'0 0 22px 6px #ffce33'},{scale:1,boxShadow:'none'}],{duration:340})
      if(i===cards.length-1){
        cardSound(audio,true)
        vibrate(18)
        const point=center(end)
        shower(point.x,point.y,1)
      }
    }
  })
}
function chime(audio,power,blue,cue){
  if(!level||!audio||audio.state!=='running') return
  const tones=cue || (blue?[185,117]:[[680],[523,784],[523,659,784,1047],[392,523,659,784,1047,1319,1568]][power])
  tones.forEach((hz,i)=>{
    const t=audio.currentTime+(cue ? .32+i*.13 : i*(blue?.11:.068))
    const osc=audio.createOscillator(),amp=audio.createGain()
    osc.type=blue?'triangle':'sine'
    osc.frequency.setValueAtTime(hz,t)
    osc.frequency.exponentialRampToValueAtTime(hz*(blue?.47:1.02),t+.16)
    amp.gain.setValueAtTime(.001,t)
    amp.gain.exponentialRampToValueAtTime((power?.078:.029)*level/2,t+.008)
    amp.gain.exponentialRampToValueAtTime(.001,t+.16+power*.064)
    osc.connect(amp).connect(audio.destination)
    osc.start(t)
    osc.stop(t+.4)
  })
}
const burstDuration=power=>[0,1100,1680,2550][power]*(level===2?1:.82)
export function celebrate(title,sub,power,audio,blue=false,cards=[]){
  const large=power===3
  if(power>=2) vibrate(large?celebrationPattern:24)
  if(!level) return
  const board=document.querySelector('.atHome #fan, .center')
  const rect=board.getBoundingClientRect()
  const y=rect.y+rect.height*.48
  shower(innerWidth/2,y,power,blue)
  chime(audio,power,blue)
  if(!reduce.matches && level===2 && power>=2){
    board.animate([{translate:'0 0'},{translate:'-4px 4px'},{translate:'4px -2px'},{translate:'-2px 1px'},{translate:'0 0'}],{duration:175})
  }
  banner.className=(blue?'cold ':'')+(large?'grand ':'')+(level===2&&!reduce.matches&&power>=2?'radiant':'')
  banner.style.top=(large?y:rect.y+rect.height*.2)+'px'
  const strong=document.createElement('strong'),small=document.createElement('small')
  strong.textContent=title
  small.textContent=sub
  banner.replaceChildren(strong,small)
  if(cards.length && level===2 && !reduce.matches){
    const fan=document.createElement('div')
    fan.className='prize'
    fan.innerHTML=cards.map(id=>'<span class="card">'+faces[id]+'</span>').join('')
    banner.prepend(fan)
    Array.from(fan.children).forEach((el,i)=>{
      el.animate([{opacity:0,translate:'0 60%',scale:.5},{opacity:1,translate:'0 -8%',scale:1.1,offset:.7},
        {opacity:1,translate:'0 0',scale:1}],{duration:330,delay:130+i*90,fill:'backwards'})
    })
  }
  const duration=burstDuration(power)
  bannerUntil=performance.now()+duration
  banner.getAnimations().forEach(anim=>anim.cancel())
  banner.animate(reduce.matches?[{opacity:1},{opacity:0}]:[
    {opacity:0,transform:'scale(1.65) rotate(-12deg)'},
    {opacity:1,transform:'scale(.92) rotate(-6deg)',offset:.12},
    {opacity:1,transform:'scale(1.08) rotate(-4deg)',offset:.22},
    {opacity:1,transform:'scale(1) rotate(-4deg)',offset:.34},
    {opacity:1,transform:'scale(1.03) rotate(-4deg)',offset:.81},
    {opacity:0,transform:'translateY(-35px) scale(1.1) rotate(-4deg)'}
  ],{duration,fill:'forwards'})
  clearTimeout(hide)
  hide=setTimeout(()=>banner.replaceChildren(),duration)
}
let trailing=false
function callDetails(g,previous){
  if(!g.call || g.call===previous.call) return null
  const last=g.call.trim().split('!').filter(s=>s.trim()&&!s.trim().startsWith('+')).pop()?.trim()
  const blue=['뻑','첫뻑'].includes(last)
  const power=/폭탄|싹쓸이|따닥|[3-7]고/.test(g.call)?2:1
  const subtitle=g.call.includes('+')?' · '+g.call.split('!').at(-1):''
  return {title:(last||g.call)+'!',subtitle,power,blue}
}
function showCall(call,name,audio){
  celebrate(call.title,name+call.subtitle,call.power,audio,call.blue)
}
// One timeline drives the card animations, announcements, bot and decision timers.
export function rewardPlan(g,previous,reward,move){
  const flights=[]
  const buried=move?.buried
  if(!level || (!reward && !buried)) return {flights,hold:0}
  const points=reward?.combo?burstDuration(3):reward?.add?burstDuration(2):0
  const {to=previous.turn,bonus=buried,stolen=[]}=reward??{}
  if(reduce.matches || (!bonus && !stolen.length)) return {flights,hold:points}
  const remaining=Math.max(0,bannerUntil-performance.now())
  // Bonus cards come off the deck before the replacement card strikes the field.
  let strikeDelay=0
  if(bonus){
    strikeDelay=remaining
    for(const [i,id] of bonus.entries()){
      flights.push({to,cards:[{id}],buried:!!buried,pending:bonus.length-i,delay:strikeDelay})
      strikeDelay+=piDuration()
    }
  }
  const contact=move?strikeDelay+strikeDuration(move):0
  const call=callDetails(g,previous)
  // A sweep is discovered at collection. Earlier calls may still be on screen.
  const first=bonus && ['쌍피!','삼피!'].includes(call?.title)?null:call
  let announceAfter=first?burstDuration(first.power):130
  if(stolen.length){
    const delay=first?announceAfter:Math.max(remaining,announceAfter)
    flights.push({to,cards:stolen,delay})
    announceAfter=delay+piDuration()
  }
  return {flights,first,strikeDelay,contact,announceAfter,hold:contact+announceAfter+points}
}
export function effects(g,previous,seat,nameOf,audio,dealt,reward,plan){
  if(dealt){clearEffects();trailing=false}
  if(!dealt&&g.rev===previous.rev) return
  clearTimeout(pendingReward)
  if(plan.flights.length){
    if(plan.first) showCall(plan.first,nameOf(previous.turn),audio)
    if(g.result || reward?.add || reward?.combo)
      pendingReward=setTimeout(()=>announce(g,previous,seat,nameOf,audio,dealt,reward),plan.announceAfter)
    return
  }
  announce(g,previous,seat,nameOf,audio,dealt,reward)
}
function announce(g,previous,seat,nameOf,audio,dealt,reward){
  if(g.result){
    const {winner,total,rows}=g.result
    if(winner<0) return celebrate('나가리',g.rules.draw?'다음 판 배수 적용':'한 판 더!',1,audio,true)
    const win=seat===winner
    const gain=rows.reduce((s,row)=>s+row.factor*g.result.base,0)
    const title=total?'총통!':win?(trailing?'역전승!':'승리!'):nameOf(winner)+' 승리!'
    return celebrate(title,'+'+gain+'점  ·  '+(total?'총통 승리':rows.some(r=>r.pi||r.light)?'박 터졌다!':'스톱!'),win||total?3:2,audio)
  }
  if(dealt) return
  if(g.rules.display===0 && !trailing && g.players.includes(seat)){
    const me=score(g.won[seat],g).base
    trailing=g.players.some(i=>score(g.won[i],g).base>me)
  }
  const t=previous.turn
  if(reward?.add || reward?.combo){
    const {add,combo,total}=reward
    const points=document.querySelector('#p'+t+' .profile strong')
    const color=points?.closest('.active')?'#a22208':'#fff89f'
    if(level && !reduce.matches) points?.animate([
      {scale:1},{scale:1.48,color,textShadow:'0 0 14px #ffbf21',offset:.26},
      {scale:1.15,color,offset:.6},{scale:1}
    ],{duration:880})
    const gain='+'+add+'점'
    return celebrate(combo?combo+'!':gain,nameOf(t)+' · '+(combo?gain+' · ':'')+'총 '+total+'점',combo?3:2,audio,false,reward.cards)
  }
  const call=callDetails(g,previous)
  if(call) return showCall(call,nameOf(t),audio)
  const sold=g.sales.find(s=>s.i===seat&&!previous.sales.some(p=>p.i===seat))
  if(sold?.price) return celebrate('광팔이!','+'+sold.price*(g.rules.allPay?3:2)+'점',2,audio)
}
