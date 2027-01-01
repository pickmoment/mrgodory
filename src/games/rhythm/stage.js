import {faces} from '../../cards/art.js'
import {laneKeys} from './keys.js'
import {cardBonus} from './engine.js'
import {motionEnabled} from '../../arcade/travel.js'

const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('')
const two=['홍','청'],four=['홍','주','녹','청']
const line=84 // Percentage of the playfield at which card centres cross the strike line.

// The document timeline and performance.now() share an origin. Schedule each
// transform once, so audio buffer boundaries don't quantize the falling motion.
export function songTimeline(){
  const playing=new Map()
  let origin
  function sync(time,now){
    const start=now-time*1000
    // Ignore ordinary audio clock jitter. Re-anchor after a pause or real drift.
    if(origin!=null && Math.abs(start-origin)<24) return
    origin=start
    for(const [animation,at] of playing) animation.startTime=origin+at
  }
  function play(node,frames,at,duration,iterations=1){
    const animation=node.animate(frames,{duration:duration*1000,iterations,fill:'both',easing:'linear'})
    playing.set(animation,at*1000)
    if(origin!=null) animation.startTime=origin+at*1000
    return animation
  }
  function stop(animation){
    if(playing.delete(animation)) animation.cancel()
  }
  function pause(time){
    origin=undefined
    for(const [animation,at] of playing){
      animation.pause()
      animation.currentTime=time*1000-at
    }
  }
  return {play,stop,sync,pause,destroy(){
    for(const animation of playing.keys()) animation.cancel()
    playing.clear()
  }}
}

// Pin the scene to the horizon. The lanterns and the moon have separate anchors
// so that both stay in frame on a phone, even when the roof line is cropped.
function night(){
  const lanterns=repeat(7,i=>{
    const y=46+98*Math.sin(i*Math.PI/7)
    return `<use href="#rsLamp" transform="translate(${i*104+22} ${y}) scale(${i%2?.65:.95})"/>`
  })
  return `<div class="rsNight" aria-hidden="true">
    <div class="rsMoon"></div>
    <svg class="rsValley" viewBox="0 0 1480 640" preserveAspectRatio="none">
      <defs>
        <linearGradient id="rsWater" x2="0" y2="1">
          <stop stop-color="#8d4970"/><stop offset=".28" stop-color="#403762"/><stop offset="1" stop-color="#0a1425"/>
        </linearGradient>
        <linearGradient id="rsTiles" x2="0" y2="1">
          <stop stop-color="#161b36"/><stop offset=".78" stop-color="#243354"/><stop offset="1" stop-color="#101632"/>
        </linearGradient>
        <g id="rsRoof">
          <path fill="#151934" d="M-114 1H114V12H-114zM-92 11H92V67H-92z"/>
          ${repeat(6,i=>`<path fill="#ee9262" d="M${-83+i*29} 20h21v35h-21z"/><path fill="none" stroke="#703243" stroke-width="2" d="M${-73+i*29} 20v35m-10-22h21"/>`)}
          <path fill="#963d47" stroke="#efad6e" stroke-width="2" d="M-128-4Q-105 21 0 15Q105 21 128-4Z"/>
          <path fill="url(#rsTiles)" stroke="#e2a366" stroke-width="2.5" d="M-147-26Q-101-12-58-54Q0-44 58-54Q101-12 147-26Q123 11 0 6Q-123 11-147-26Z"/>
          ${repeat(23,i=>`<path fill="none" stroke="#61627d" stroke-width="1.8" d="M${(i-11)*5} -45q${(i-11)*2} 29 ${(i-11)*6} ${49-(i-11)**2*.12}"/>`)}
          <path d="M-68-62Q-57-49 0-53Q57-49 68-62L53-45H-53Z" fill="#19213d"/>
        </g>
        <g id="rsVillage">
          <use href="#rsRoof" transform="translate(62 34) scale(.46)"/>
          <use href="#rsRoof" transform="translate(185 15) scale(.74)"/>
          <use href="#rsRoof" transform="translate(309 41) scale(.44)"/>
          <use href="#rsRoof" transform="translate(405 31) scale(.55)"/>
        </g>
      </defs>
      <path fill="#945173" d="M0 197L86 169L155 195L322 96L456 211L507 179L739 235L888 202L931 217L1181 113L1305 205L1415 170L1480 152V501H0Z"/>
      <path fill="#663f6b" d="M0 248L150 174L212 223L369 183L489 260L826 243L1064 206L1162 229L1330 142L1480 239V501H0Z"/>
      <path fill="none" stroke="#ffd289" opacity=".44" stroke-linecap="round" stroke-width="4" d="M234 136H457m-194-14h103m797 91h289m-260-13h176M28 235H190"/>
      <path fill="#352f57" d="M0 165Q39 149 93 201T167 247Q188 246 220 265T375 283L467 328L739 376L1044 319L1178 240L1208 257L1292 225L1425 276L1480 238V512H0Z"/>
      <path d="M0 250Q144 305 191 386L499 421L746 397L1037 420Q1259 303 1480 305V475H0Z" fill="#282644"/>
      <use href="#rsVillage" x="133" y="376"/><use href="#rsVillage" x="944" y="386"/>
      <use href="#rsRoof" transform="translate(200 352) scale(1.6)"/>
      <use href="#rsRoof" transform="translate(200 269) scale(1.22)"/>
      <use href="#rsRoof" transform="translate(1290 372) scale(1.23)"/>
      <path d="M0 444Q235 428 590 455H950Q1199 438 1480 445V490H0Z" fill="#181a36"/>
      <path d="M0 472H1480V640H0Z" fill="url(#rsWater)"/>
      <g stroke="#ffb476" opacity=".54" stroke-linecap="round" stroke-width="3">
        ${repeat(62,i=>`<path d="M${(i%2?1155:90)+i*97%230} ${480+i*31%105}h${8+(i*23)%47}"/>`)}
      </g>
      <path fill="#0d1227" d="M0 535Q148 569 197 625L380 640H0ZM1480 501L1356 552L1266 572L1189 640H1480Z"/>
    </svg>
    <svg class="rsLights" viewBox="0 0 1480 255" preserveAspectRatio="none">
      <defs>
        <radialGradient id="rsGlow"><stop stop-color="#fff8b2"/><stop offset="1" stop-color="#ff5d34" stop-opacity="0"/></radialGradient>
        <g id="rsLamp">
          <path d="M0 0V88" stroke="#371f32" stroke-width="3"/>
          <circle cy="51" r="75" fill="url(#rsGlow)" opacity=".7"/>
          <path d="M0 78V102" stroke="#fa7759" stroke-width="5"/>
          <rect x="-13" y="18" width="26" height="65" rx="3" fill="#24192a"/>
          <rect x="-23" y="23" rx="17" width="46" height="54" fill="#e74847" stroke="#ffb779" stroke-width="2"/>
          <ellipse cy="50" rx="23" ry="34" fill="url(#rsGlow)"/>
          <path d="M-22 35H22M-22 65H22M-10 23Q-22 49-10 78M10 23Q22 49 10 78" stroke="#b63737" opacity=".6" fill="none"/>
        </g>
        <g id="rsCord">
          <path d="M-10 32Q373 254 765 32" stroke="#170f25" stroke-width="4" fill="none"/>
          ${lanterns}
        </g>
      </defs>
      <use href="#rsCord"/><use href="#rsCord" transform="translate(1480) scale(-1 1)"/>
    </svg>
  </div>`
}

function pad(lanes,lane){
  const key=laneKeys[lanes.length][lane]+(lanes===four?'':[' · ←',' · →'][lane])
  return `<button type="button" class="rsPad rsLane${lane}" aria-label="${lanes[lane]} · ${key}">
    <span><b>${lanes[lane]}</b><kbd>${key}</kbd></span>
  </button>`
}

function board(song,chart,go,difficulty,maxLife){
  const goal=Math.ceil(chart.notes.length*.8)
  const lanes=chart.lanes===4?four:two
  return `<div class="rsStage${lanes===four?' rsFour':''}">${night()}
    <div class="rsShell">
      <div class="rsTop">
        <div class="rsCover">${faces[(song.month-1)*4]}</div>
        <div class="rsTitle">
          <strong></strong>
          <div>${go?go+'고 · ':''}${chart.custom?'내 악보':['초급','중급','고급'][difficulty]} · ${chart.bpm} BPM</div>
        </div>
        <div class="rsPoints"><strong>0</strong><div>${go?`성공 <b>0</b> / ${goal}`:'점수'}</div></div>
        <button type="button" class="rsPause" aria-label="일시 정지" title="일시 정지">
          <svg width="16" height="18" viewBox="0 0 16 18" aria-hidden="true"><path d="M3.5 1v16m9-16v16" stroke="currentColor" stroke-width="5"/></svg>
        </button>
      </div>
      <div class="rsProgress"><i></i></div>
      <div class="rsTray">
        ${maxLife?`<span class="rsLife" role="meter" aria-label="남은 피" aria-valuemin="0" aria-valuemax="${maxLife}">
          <b></b>${repeat(maxLife,i=>`<i aria-hidden="true">${faces[i*4+2]}</i>`)}
        </span>`:''}
        ${maxLife?'':'<span class="rsFan"></span>'}<span class="rsCount">모은 패 0</span><span class="rsSets"></span>
        <span class="rsShield"></span>
      </div>
      <div class="rsPlay">
        <div class="rsField" aria-hidden="true" style="--rsLine:${line}%">
          <div class="rsBeat"></div>
          <div class="rsStrike"></div>
          ${repeat(lanes.length,i=>`<div class="rsTarget rsLane${i}"><b>${lanes[i]}</b><span class="rsRing" hidden></span></div>`)}
          <div class="rsFall"></div>
          <div class="rsInfo">
            <div class="rsFever"></div>
            <div class="rsCombo"><strong></strong>콤보</div>
            <div class="rsJudge"></div>
          </div>
          <div class="rsStart"></div>
        </div>
        ${repeat(lanes.length,i=>pad(lanes,i))}
      </div>
    </div>
  </div>`
}

const badges={both:'동시',hold:'길게'}
function noteLanes(note){
  return note.kind==='both'?[note.lane,note.otherLane??1-note.lane]:[note.lane]
}

function falling(note,lanes,container,count){
  const element=document.createElement('div')
  element.className='rsNote rs'+note.kind
  if(lanes.length===2){
    element.style.setProperty('--rsFrom',(Math.min(...lanes)+.5)*100/count+'%')
    element.style.setProperty('--rsSpan',Math.abs(lanes[1]-lanes[0])*100/count+'%')
  }
  const artwork=faces[note.card]
  element.innerHTML=lanes.map(lane=>{
    const key=laneKeys[count][lane]
    const tag=note.kind==='swipe'?'↓<small>'+key+' + Space</small>':badges[note.kind]
    return `<div class="rsFace rsLane${lane}">
      ${note.kind==='hold'?'<i></i>':''}${artwork}${tag?`<b>${tag}</b>`:''}
    </div>`
  }).join('')
  container.append(element)
  return element
}

function setText(element,value){
  if(element.textContent!==String(value)) element.textContent=value
}

function markBonus(node,bonus){
  node.classList.toggle('rsUseful',!!bonus?.progress)
  node.classList.toggle('rsReward',!!bonus?.set)
  for(const face of node.querySelectorAll('.rsFace')){
    if(bonus?.set) face.dataset.reward=bonus.label
    else delete face.dataset.reward
  }
}

export function createStage(root,song,chart,run,{pause,go,difficulty}){
  root.innerHTML=board(song,chart,go,difficulty,run.maxLife)
  const stage=root.firstElementChild
  const find=selector=>stage.querySelector(selector)
  find('.rsTitle strong').textContent=chart.title??song.title
  const pauseButton=find('.rsPause')
  pauseButton.addEventListener('click',pause)
  const pads=[...stage.querySelectorAll('.rsPad')]
  const padEffects=Array(pads.length)
  const targets=[...stage.querySelectorAll('.rsTarget')]
  const rings=targets.map(target=>target.querySelector('.rsRing'))
  const animate=motionEnabled()
  const life=find('.rsLife'),slots=[...stage.querySelectorAll('.rsLife i')]
  let lastLife=run.maxLife,warning
  function showLife(initial=false){
    if(!life||(!initial&&run.life===lastLife)) return
    life.setAttribute('aria-valuenow',run.life)
    life.firstElementChild.textContent='피 '+run.life
    stage.classList.toggle('rsDanger',run.life<=2)
    stage.classList.toggle('rsCritical',run.life===1)
    slots.forEach((slot,i)=>{
      slot.classList.toggle('spent',i>=run.life)
      if(animate && i>=lastLife && i<run.life){
        slot.animate([
          {transform:'translate(20px,65px) rotate(28deg) scale(1.6)',opacity:0},
          {transform:'translateY(-4px) scale(1.2)',opacity:1,offset:.8},
          {transform:'none'}
        ],{duration:340,delay:(i-lastLife)*45,easing:'ease-out'})
      }
    })
    if(animate && run.life===1){
      warning=slots[0].animate([{opacity:1},{opacity:.45},{opacity:1}],{duration:900,iterations:Infinity})
    }else if(warning){
      warning.cancel()
      warning=null
    }
    if(run.life>lastLife){
      const plus=document.createElement('span')
      plus.className='rsHeal'
      plus.textContent='피 +'+(run.life-lastLife)
      life.querySelector('.rsHeal')?.remove()
      life.append(plus)
      plus.onanimationend=()=>plus.remove()
    }
    lastLife=run.life
  }
  showLife(true)
  const nextBeat=Array(pads.length),guides=Array(pads.length)
  const score=find('.rsPoints strong'),hits=find('.rsPoints b'),progress=find('.rsProgress i')
  const collection=find('.rsFan'),count=find('.rsCount'),sets=find('.rsSets'),shield=find('.rsShield')
  const fever=find('.rsFever'),combo=find('.rsCombo strong'),judge=find('.rsJudge'),start=find('.rsStart')
  const field=find('.rsFall'),grid=find('.rsBeat'),first=chart.custom?2.5:run.notes[0]?.time??2.5
  const travel=[1.7,1.36,1.22][difficulty]
  const speed=line/travel,beat=60/chart.bpm
  const timeline=songTimeline()
  const translate=y=>({transform:`translateY(${y}%)`})
  const fall=[translate(-.2*speed),translate(line+.3*speed)]
  grid.style.backgroundSize=`100% ${beat*speed}cqh`
  // The guide grid spans twice the field height. Start before the count-in.
  timeline.play(grid,[translate(0),translate(beat*speed/2)],first-Math.ceil((first+1)/beat)*beat,beat,Infinity)
  timeline.play(progress,[{transform:'scaleX(0)'},{transform:'scaleX(1)'}],0,chart.duration)
  const visible=new Map()
  let index=0,nCards=0,until=0,bonusUntil=0,lastScore

  // The nearest note owns its lane's guide. A second tap can take over the
  // instant the first one resolves, including on a dropped animation frame.
  function timingRings(time){
    const lead=Math.min(.72,beat*1.25)
    nextBeat.fill(null)
    for(const [note,item] of visible){
      const remaining=note.time-time
      if(remaining>lead) break
      if(note.status==='holding') continue
      for(const lane of item.lanes){
        if(note.status==='partial'&&note.pressLane===lane) continue
        nextBeat[lane]??=note
      }
    }
    rings.forEach((ring,i)=>{
      const note=nextBeat[i]
      if(guides[i]?.note!==note){
        timeline.stop(guides[i]?.animation)
        ring.hidden=!note
        const span=animate?(rings.length===4?.46:.64):0
        const animation=note && timeline.play(ring,[
          {transform:'scale('+(1+span)+')',opacity:.37},{transform:'scale(1)',opacity:.95}
        ],note.time-lead,lead)
        guides[i]={note,animation}
      }
      if(note) ring.classList.toggle('rsDue',Math.abs(note.time-time)<=.045)
    })
  }

  function impact(lane,grade){
    const target=targets[lane]
    const burst=document.createElement('i')
    burst.className='rsBurst '+grade
    if(animate){
      // Keep the handle so another hit never has to flush style via getAnimations().
      const prior=padEffects[lane]
      prior?.animation.cancel()
      if(prior?.grade===grade) prior.animation.play()
      else{
        const depth={perfect:.12,great:.075,good:.045}[grade]
        const animation=pads[lane].firstElementChild.animate([
          {scale:String(1-depth),filter:'brightness('+(1+depth*4)+')'},
          {scale:String(1+depth*.35),offset:.55},
          {scale:'1',filter:'brightness(1)'}
        ],{duration:155,easing:'ease-out'})
        padEffects[lane]={animation,grade}
      }
      const rays=grade==='perfect'?12:grade==='great'?6:0
      burst.innerHTML=repeat(rays,i=>`<em style="--angle:${i*360/rays}deg"></em>`)
    }else burst.classList.add('rsStill')
    target.querySelector('.rsBurst')?.remove()
    target.append(burst)
    burst.addEventListener('animationend',e=>{if(e.target===burst) burst.remove()})
  }

  function move(time){
    // Both notes and guide lines use the audio clock. Keep only the visible
    // bars mounted, also when a frame skips over many notes.
    while(index<run.notes.length && run.notes[index].time<=time+travel+.2){
      const note=run.notes[index++]
      if(note.status==='hit'||note.status==='miss') continue
      const lanes=noteLanes(note)
      const node=falling(note,lanes,field,pads.length)
      if(note.kind==='tap'&&[run.notes[index-2],run.notes[index]].some(other=>
        other?.lane===note.lane&&Math.abs(other.time-note.time)<travel*.21)){
        node.classList.add('rsClose')
      }
      if(note.kind==='hold') node.style.setProperty('--rsTail',note.duration*speed+'cqh')
      const animation=timeline.play(node,fall,note.time-travel-.2,travel+.5)
      visible.set(note,{node,animation,lanes,held:false})
      if(nCards===run.cards.length) markBonus(node,cardBonus(run.cards,note.card))
    }
    for(const [note,item] of visible){
      const {node}=item
      if(note.status==='hit' || note.status==='miss'){
        timeline.stop(item.animation)
        node.remove()
        visible.delete(note)
        continue
      }
      if(nCards!==run.cards.length) markBonus(node,cardBonus(run.cards,note.card))
      if(!item.held && note.status!=='pending'){
        item.held=true
        timeline.stop(item.animation)
        node.classList.add('rsHeld')
        if(note.kind==='hold'){
          const remaining=Math.max(0,note.time+note.duration-time)
          item.animation=timeline.play(node.querySelector('i'),[
            {transform:'scaleY('+remaining/note.duration+')'},{transform:'scaleY(0)'}
          ],time,remaining)
        }
      }
    }
    timingRings(time)
  }

  function feedback(time,events){
    for(const event of events){
      if(event.type==='bonus'){
        bonusUntil=time+1.4
        sets.textContent=event.label
        sets.classList.add('rsWin')
        continue
      }
      until=time+(event.type==='hold'?event.note.duration:.54)
      judge.dataset.grade=event.grade??event.type
      judge.textContent=event.protectedCombo?'삼광 보호':life&&event.type==='miss'&&event.note?'피 −1':event.label
      if(event.type!=='hit') continue
      noteLanes(event.note).forEach(i=>impact(i,event.grade))
      if(animate&&run.combo>0&&run.combo%10===0){
        combo.animate([{scale:'1.35',color:'#ffcc51'},{scale:'1'}],{duration:270,easing:'ease-out'})
      }
    }
    if(time>until) setText(judge,'')
    if(bonusUntil!==null && time>=bonusUntil){
      bonusUntil=null
      sets.classList.remove('rsWin')
      setText(sets,run.sets.join(' · ') || '두 원이 겹칠 때 치세요')
    }
  }

  function render(time,events,now){
    timeline.sync(time,now)
    move(time)
    feedback(time,events)
    showLife()
    const opening=first-time
    setText(start,opening>.2?Math.min(3,Math.ceil(opening/beat)):'')
    if(lastScore!==run.score){
      lastScore=run.score
      score.textContent=lastScore.toLocaleString('ko-KR')
    }
    if(hits) setText(hits,run.hits)
    setText(combo,run.combo||'')
    setText(shield,run.shield?'보호':'')
    const hot=run.multiplier>1
    stage.classList.toggle('rsHot',hot)
    setText(fever,hot?`피버 ×${run.multiplier} · ${Math.ceil(run.feverUntil-time)}초`:'')
    if(nCards!==run.cards.length){
      nCards=run.cards.length
      if(collection) collection.innerHTML=run.cards.slice(-4).map(id=>faces[id]).join('')
      count.textContent=`모은 패 ${nCards}`
    }
  }
  return {pads,render,pause:timeline.pause,destroy(){
    pauseButton.removeEventListener('click',pause)
    warning?.cancel()
    padEffects.forEach(effect=>effect.animation.cancel())
    timeline.destroy()
    visible.clear()
    stage.remove()
  }}
}
