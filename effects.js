import {score} from './game.js'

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
let frame,hide,level=Number(localStorage.getItem('godory.fx')??2)
const palette=['#fff4b5','#ffbb29','#f85332','#fff9eb','#ffc654','#f36d49']
const choice=document.getElementById('intensity')
choice.value=level
choice.onchange=()=>{
  level=Number(choice.value)
  localStorage.setItem('godory.fx',level)
  clear()
}
function clear(){
  cancelAnimationFrame(frame)
  clearTimeout(hide)
  banner.replaceChildren()
  ctx.clearRect(0,0,innerWidth,innerHeight)
}
function shower(x,y,power,blue=false){
  if(level<1||reduce.matches) return
  const ratio=Math.min(devicePixelRatio,2)
  canvas.width=innerWidth*ratio
  canvas.height=innerHeight*ratio
  ctx.scale(ratio,ratio)
  const chips=[]
  const large=power===3
  const speed=Math.min(1.15,innerWidth/580)*(.55+power*.21)
  const count=[7,23,50,116][power]*level/2
  for(let i=0;i<count;i++){
    const angle=Math.random()*Math.PI*2
    const v=(120+Math.random()*450)*speed
    const paper=large&&i%2
    chips.push({x:paper?(i%4===1?.14:.86)*innerWidth:x,y:paper?innerHeight*.64:y,
      u:paper?(Math.random()-.5)*600:v*Math.cos(angle),
      v:paper?-Math.random()*460-460:v*Math.sin(angle)-power*80,
      r:Math.random()*8,spin:(Math.random()-.5)*17,age:0,life:(.26+Math.random()*.28)*(1+power*.55),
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
      if(time>=part.life) continue
      live=true
      const d=(1-Math.exp(-1.8*time))/1.8
      const px=part.x+part.u*d,py=part.y+part.v*(part.paper?time:d)+time*time*(part.paper?595:410)
      ctx.save()
      ctx.translate(px,py)
      ctx.rotate(part.r+time*part.spin)
      ctx.globalAlpha=Math.min(1,(part.life-time)*4)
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
export function celebrate(title,sub,power,audio,blue=false){
  if(!level) return
  const board=document.querySelector('.center')
  const rect=board.getBoundingClientRect()
  const y=rect.y+rect.height*.48
  shower(innerWidth/2,y,power,blue)
  chime(audio,power,blue)
  const large=power===3
  if(!reduce.matches && level===2 && power>=2){
    board.animate([{translate:'0 0'},{translate:'-4px 4px'},{translate:'4px -2px'},{translate:'-2px 1px'},{translate:'0 0'}],{duration:175})
    navigator.vibrate?.(large?[28,38,55]:24)
  }
  banner.className=(blue?'cold ':'')+(large?'grand ':'')+(level===2&&!reduce.matches&&power>=2?'radiant':'')
  banner.style.top=(large?y:rect.y+rect.height*.2)+'px'
  const strong=document.createElement('strong'),small=document.createElement('small')
  strong.textContent=title
  small.textContent=sub
  banner.replaceChildren(strong,small)
  const duration=(large?1900:power===2?1120:800)*(level===2?1:.8)
  banner.getAnimations().forEach(anim=>anim.cancel())
  banner.animate(reduce.matches?[{opacity:1},{opacity:0}]:[
    {opacity:0,transform:'scale(1.65) rotate(-12deg)'},
    {opacity:1,transform:'scale(.92) rotate(-6deg)',offset:.12},
    {opacity:1,transform:'scale(1.04) rotate(-4deg)',offset:.22},
    {opacity:1,transform:'scale(1) rotate(-4deg)',offset:.73},
    {opacity:0,transform:'translateY(-35px) scale(1.1) rotate(-4deg)'}
  ],{duration,fill:'forwards'})
  clearTimeout(hide)
  hide=setTimeout(()=>banner.replaceChildren(),duration)
}
let trailing=false
export function effects(g,previous,seat,nameOf,audio,dealt){
  if(dealt){clear();trailing=false}
  if(!level||(!dealt&&g.rev===previous.rev)) return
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
  const mine=t===seat
  const old=score(previous.won[t],previous),now=score(g.won[t],g)
  const add=now.base-old.base
  const combo=now.bonuses.find(name=>!old.bonuses.includes(name))
  if(g.rules.display===0 && (combo||add>0)){
    return celebrate(combo?combo+'!':'+'+add+'점',nameOf(t)+' · '+now.base+'점',combo?3:1,audio)
  }
  if(g.call && g.call!==previous.call){
    const last=g.call.trim().split('!').filter(s=>s.trim()&&!s.trim().startsWith('+')).pop()?.trim()
    const blue=['뻑','첫뻑'].includes(last)
    const big=/폭탄|싹쓸이|따닥|[3-7]고/.test(g.call)
    const subtitle=g.call.includes('+')?' · '+g.call.split('!').at(-1):''
    return celebrate((last||g.call)+'!',nameOf(t)+subtitle,big?2:1,audio,blue)
  }
  const sold=g.sales.find(s=>s.i===seat&&!previous.sales.some(p=>p.i===seat))
  if(sold?.price) return celebrate('광팔이!','+'+sold.price*(g.rules.allPay?3:2)+'점',2,audio)
  const id=g.drawn??g.played
  if(id!==undefined && id!==(previous.drawn??previous.played) && g.take.includes(id)){
    const rect=document.querySelector('#field [data-id="'+id+'"]')?.getBoundingClientRect()
    if(rect) setTimeout(()=>{
      if(document.querySelector('#field [data-id="'+id+'"]')){
        shower(rect.x+rect.width/2,rect.y+rect.height/2,0)
        if(mine) chime(audio,0,false)
      }
    },210)
  }
}
