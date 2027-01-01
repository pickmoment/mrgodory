import {group,kind,label} from '../../cards/model.js'
import {motionEnabled} from '../../arcade/travel.js'
import {progress} from './engine.js'
import {sets} from './data.js'
import {mask} from '../../cards/masks.js'
import {heroArt,propArt,relicArt} from './art.js'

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

function accent(stage,art,cue,hits,strong){
  const finish=cue==='finish',win=cue==='victory'
  if(cue==='combo'||finish){
    const punch=finish?1.48:1.12+Math.min(10,hits)*.02
    const kick=strong?(finish?9:4):2
    stage.querySelector('.dg-number').animate([{scale:punch,rotate:'-6deg'},{scale:.96,rotate:'2deg',offset:.65},
      {scale:1,rotate:'0deg'}],{duration:finish?370:240,easing:'ease-out'})
    stage.querySelector('.dg-act').animate([{translate:'0'},{translate:kick+'px -2px'},
      {translate:-kick+'px 2px'},{translate:'0'}],{duration:180})
    if(!finish) return
  }
  if(cue==='echo') art.animate([{rotate:'0deg'},{rotate:'-10deg',scale:1.13},{rotate:'0deg',scale:1}],{duration:420})
  const shower=document.createElement('div')
  shower.className='dg-shower'
  shower.setAttribute('aria-hidden','true')
  stage.querySelector('.dg-reel').prepend(shower)
  const count=strong?22:10
  for(let i=0;i<count;i++){
    const chip=document.createElement('i')
    const angle=i*2*Math.PI/count,dx=Math.cos(angle),dy=Math.sin(angle)
    chip.className=win?'dg-coin':'dg-glint'
    shower.append(chip)
    const point=(x,y,spin)=>'translate('+x+'px,'+y+'px) rotate('+spin+'deg)'
    const distance=strong?150:100
    chip.animate([{transform:point(dx*40,dy*40,0),opacity:0},
      {transform:point(dx*95,dy*85,70),offset:.3,opacity:1},
      {transform:point(dx*distance,dy*distance+(win?105:22),260),opacity:0}],
      {duration:win?850:550,delay:i%5*37,easing:'ease-out',fill:'both'})
  }
  setTimeout(()=>shower.remove(),1050)
}

async function breakMask(area,mask,speed){
  const box=area.getBoundingClientRect(),rect=mask.getBoundingClientRect()
  const crack='49% 0,57% 37%,42% 51%,56% 65%,45% 100%'
  const pieces=[-1,1].map(dir=>{
    const piece=mask.cloneNode(true)
    Object.assign(piece.style,{position:'absolute',animation:'none',left:rect.left-box.left+'px',
      top:rect.top-box.top+'px',clipPath:'polygon('+crack+','+(dir<0?'0 100%,0 0':'100% 100%,100% 0')+')'})
    area.append(piece)
    return piece
  })
  mask.style.opacity=0
  try{
    await Promise.all(pieces.map((el,i)=>{
      const d=i?1:-1
      return el.animate([{filter:'brightness(2.3)'},{transform:'translate('+d*8+'px,-5px)',offset:.3},
        {transform:'translate('+d*24+'px,30px) rotate('+d*30+'deg)',opacity:0}],{duration:440*speed}).finished
    }))
  }finally{pieces.forEach(el=>el.remove())}
}

// Play only resolved effects. The live state already points at the next turn.
export function battleFrames(report){
  const {start,events,cards,reply,slot}=report
  const hp={...start},frames=[]
  let hits=0,damage=0,used=false
  function push(phase,event,card){
    const {side,delta,text}=event
    const before=hp[side]
    if(side==='foe'&&before===0&&delta<=0) return
    hp[side]=Math.max(0,before+delta)
    const change=hp[side]-before
    if(side==='foe'&&change<0){hits++;damage-=change}
    frames.push({phase,side,text,card,change,before,hp:{...hp},hits,damage,mods:event.mods,setName:event.setName})
  }
  for(const e of events){
    const captured=e.card!=null&&e.card===cards[1]
    if(e.card!=null) used=true
    const phase=captured?'먹은 패':e.card!=null?'내 패':used?'추가 효과':'준비'
    if(e.repeat&&hp.foe>0) push(phase,{side:'hero',text:e.repeat+' 재발동',delta:0},e.card)
    push(phase,e,e.card)
  }
  if(reply){
    const phase=reply.card==null?'턴 종료':'적 행동'
    for(const e of reply.events){
      const passive=e.text==='맹독'||e.text==='3고'
      push(phase,e,passive?null:reply.card)
    }
  }
  const result=hp.foe===0?'격파!':hp.hero===0?'패배':report.extra?'추가 턴':
    reply?.card==null?(slot===0?'반격 차단':'적 행동 없음'):'턴 종료'
  frames.push({phase:'결과',text:result,hp,hits,damage})
  return frames
}

export function highlight(frame,report){
  if(frame.phase==='결과') return frame.hp.foe===0?'victory':''
  if(frame.setName) return 'set'
  if(frame.text.endsWith('재발동')) return 'echo'
  if(frame.side!=='foe'||frame.change>=0) return ''
  if(frame.hp.foe===0&&report.player.enemy===0) return 'finish'
  return frame.hits>=3?'combo':''
}

function setFan(s,name,card){
  const ids=sets.find(([n])=>n===name)?.[1]
  const cards=s.book.filter(id=>ids?ids.includes(id):name==='피'?group(id)==='피':kind(id)==='광').slice(-5)
  return '<div class="dg-fan">'+cards.map((id,i)=>{
    const offset=i-(cards.length-1)/2
    return '<div style="--angle:'+offset*14+'deg;--order:'+i+'">'+card(id)+'</div>'
  }).join('')+'</div>'
}

function illustration(frame,report,s,card){
  const {phase,text}=frame
  if(phase==='결과') return frame.hp.foe===0?mask(s.stage):heroArt(s.hero)
  if(frame.setName) return setFan(s,frame.setName,card)
  if(text==='행동 취소'||text==='환영 제거'){
    return '<div class="dg-pair">'+report.cards.map(c=>card(c)).join('')+'</div>'
  }
  if(text==='요술 거울 재발동') return relicArt(8)
  if(text==='부적 발동') return relicArt(11)
  if(text==='부활') return frame.side==='hero'?relicArt(14):mask(s.stage)
  if(frame.card!=null) return card(frame.card)
  if(text==='화상') return propArt('burn')
  if(text==='중독'||text==='맹독') return propArt('poison')
  if(text.endsWith('고')) return propArt('go')
  if(text==='승리 회복') return relicArt(4)
  return heroArt(s.hero)
}

function effectTitle(frame,report,enemyName){
  const {phase,text,card,hits,change,side}=frame
  if(phase==='결과') return frame.hp.foe===0?enemyName+' 격파!':text
  if(highlight(frame,report)==='finish') return '결정타!'
  if(text==='행동 취소'||text==='환영 제거'){
    return ['이번 턴','다음 턴','2턴 뒤'][report.slot]+' 취소'
  }
  if(text==='공격'&&change<0) return hits>1?hits+'연타!':'공격'
  if(text==='피해') return enemyName+'의 반격'
  if(text==='회복'&&side==='foe') return '적 회복'
  if(card!=null&&text==='추가 턴') return '추가 턴 획득'
  return text
}

function cause(frame,enemyName){
  if(frame.phase==='결과') return '이번 턴 합계'
  if(frame.text==='환영 제거') return '환영 제거 · 족보 제외'
  if(frame.text==='행동 취소') return '맞춰 먹기'
  if(frame.setName) return '이번 계절의 족보'
  if(frame.text.endsWith('재발동')) return '광 한 번 더'
  if(frame.card!=null) return label(frame.card)
  return frame.side==='hero'?'내 상태':enemyName
}

function extraInfo(frame,report,s){
  if(frame.phase==='결과') return frame.hp.hero>0&&frame.hp.hero<=s.max*.1&&frame.hp.foe>0?'체력 위험 · '+frame.hp.hero+' 남음':''
  if(frame.text==='맹독') return '내 맹독 피해'
  if(frame.text==='3고'&&frame.side==='hero') return '3고 추가 피해'
  if(frame.phase==='적 행동') return report.reply.action<0?'적의 회복 패':'적 공격 '+report.reply.action
  if(frame.text==='행동 취소'||frame.text==='환영 제거') return label(report.cards[0])+' ＋ '+label(report.cards[1])
  if(frame.setName) return progress(s).find(([name])=>name===frame.setName)[3]
  if(frame.text.endsWith('재발동')) return label(frame.card)
  if(frame.text==='화상'&&report.triggers.has(17)) return '화로 · 화상 +4'
  if(frame.text==='고도리'&&report.triggers.has(18)) return '새장 · 고도리 +10'
  return frame.mods?.slice(0,3).join(' · ')||''
}

const speedKey='godory.dungeon.playback'
const autoKey='godory.dungeon.auto'
const rates=[.5,.75,1,1.5,2]
export function frameDuration(frame,next){
  if(frame.phase==='결과') return 1900
  if(frame.setName||frame.text.endsWith('재발동')||frame.text==='부활') return 1650
  if(frame.phase==='적 행동') return 1500
  if(frame.change<0&&next?.change<0&&next.card===frame.card&&next.phase===frame.phase&&frame.text===next.text){
    return frame.hits===1?800:440
  }
  return 1250
}

function stageDialog(board,phases){
  const stage=document.createElement('dialog')
  stage.className='dg-cinema'
  stage.setAttribute('aria-label','전투 진행')
  stage.innerHTML='<div class="dg-reel"><div class="dg-steps">'+phases.map(phase=>'<span>'+phase+'</span>').join('')+'</div>'+
    '<div class="dg-act"><div class="dg-illustration"></div><div class="dg-impact" aria-live="polite" aria-atomic="true">'+
      '<div class="dg-cause"></div><div class="dg-effect"></div><div class="dg-number"></div><div class="dg-health"></div>'+
    '</div></div><div class="dg-source"></div><div class="dg-score"></div>'+
    '<div class="dg-position"><span></span><div class="dg-progress"><i></i></div><span></span></div></div>'+
    '<div class="dg-controls"><button type="button" class="dg-auto" aria-pressed="false">자동 넘김</button>'+
    '<select aria-label="자동 넘김 속도">'+
    rates.map(n=>'<option value="'+n+'">'+n+'배</option>').join('')+'</select>'+
    '<button type="button" class="dg-skip">건너뛰기</button><button type="button" autofocus class="dg-next dg-gold">다음 ›</button></div>'
  board.closest('.dg').append(stage)
  stage.showModal()
  return stage
}

// Manual steps are not tied to an animation's lifetime. Only auto mode arms a timer.
export function playback(auto=false,rate=1){
  let resolveStep,timer,duration
  const next=()=>{
    clearTimeout(timer)
    resolveStep?.()
    resolveStep=null
  }
  const configure=(enabled,speed)=>{
    auto=enabled
    rate=speed
    clearTimeout(timer)
    if(auto&&resolveStep) timer=setTimeout(next,duration/rate)
  }
  const wait=ms=>new Promise(resolve=>{
    duration=ms
    resolveStep=resolve
    configure(auto,rate)
  })
  return {next,wait,configure}
}

export async function showBattle(board,s,report,card,sound,enemyName){
  const frames=battleFrames(report)
  const phases=[...new Set(frames.map(f=>f.phase))]
  const stage=stageDialog(board,phases)
  const find=cls=>stage.querySelector('.dg-'+cls)
  const art=find('illustration'),impact=find('impact'),health=find('health')
  const autoButton=find('auto'),advance=find('next'),skip=find('skip')
  const speed=stage.querySelector('select'),position=find('position')
  let rate=1,auto=false,stop=false,previousArt=''
  try{
    const saved=Number(localStorage.getItem(speedKey))
    if(rates.includes(saved)) rate=saved
    auto=localStorage.getItem(autoKey)==='1'
  }catch{}
  const strong=document.getElementById('intensity')?.value==='2'
  const controls=playback(auto,rate)
  function sync(){
    autoButton.setAttribute('aria-pressed',String(auto))
    speed.value=String(rate)
    speed.disabled=!auto
    position.lastElementChild.textContent=auto?'자동 진행 중':'화면을 눌러 진행'
    controls.configure(auto,rate)
  }
  sync()
  speed.onchange=()=>{
    rate=Number(speed.value)
    sync()
    try{localStorage.setItem(speedKey,String(rate))}catch{}
  }
  autoButton.onclick=()=>{
    auto=!auto
    sync()
    try{localStorage.setItem(autoKey,auto?'1':'0')}catch{}
  }
  const leave=()=>{
    stop=true
    controls.next()
  }
  find('reel').onclick=controls.next
  advance.onclick=controls.next
  skip.onclick=leave
  stage.oncancel=e=>{e.preventDefault();leave()}
  stage.onclose=leave
  const live=()=>!stop&&board.isConnected&&motionEnabled()
  const hpText=(side,n)=> (side==='hero'?'나 ':enemyName+' ')+n
  try{
    for(const [i,frame] of frames.entries()){
      if(!live()) return
      const {phase,side,hp,change,hits,damage,text}=frame
      const summary=phase==='결과'
      find('reel').querySelector('.dg-shower')?.remove()
      const cue=highlight(frame,report)
      const knocked=hp.foe===0||hp.hero===0
      const chain=change<0&&side==='foe'
      const special=cue&&cue!=='combo'||chain&&hits>=5
      const type=change<0?'damage':change>0?'heal':'skill'
      stage.className='dg-cinema dg-'+type+(special?' dg-special':'')+(phase==='적 행동'?' dg-retaliate':'')
      stage.dataset.cue=cue
      position.firstElementChild.textContent=(i+1)+' / '+frames.length
      position.querySelector('i').style.width=(i+1)/frames.length*100+'%'
      for(const step of find('steps').children) step.classList.toggle('dg-current',step.textContent===phase)
      const html=illustration(frame,report,s,card)
      const changed=previousArt!==html||frames[i-1]?.phase!==phase
      if(changed){
        art.innerHTML=html
        previousArt=html
        const source=phase==='내 패'?board.querySelector('.dg-hand .dg-chosen .dg-face'):
          phase==='먹은 패'?board.querySelector('.dg-target.dg-chosen .dg-face'):
          phase==='적 행동'?board.querySelector('.dg-target .dg-face'):null
        const a=art.getBoundingClientRect(),b=source?.getBoundingClientRect()
        const x=b?b.left+b.width/2-a.left-a.width/2:0,y=b?b.top+b.height/2-a.top-a.height/2:12
        art.animate([{transform:'translate('+x+'px,'+y+'px) scale(.45) rotate(-12deg)',opacity:.35},
          {transform:'scale(1.07) rotate(3deg)',offset:.72},{transform:'none'}],{duration:245,easing:'ease-out'})
      }
      find('cause').textContent=cause(frame,enemyName)
      find('effect').textContent=effectTitle(frame,report,enemyName)
      find('number').textContent=change?(change>0?'+':'−')+Math.abs(change):''
      find('source').textContent=extraInfo(frame,report,s)
      const score=find('score')
      score.innerHTML=(hits>1?'<b>'+hits+'연타</b>':'')+'누적 피해 <strong>'+damage+'</strong>'
      if(chain) score.animate([{scale:1},{scale:1+Math.min(.16,hits*.025),offset:.35},{scale:1}],{duration:270})
      if(summary){
        health.textContent=hpText('foe',report.start.foe)+' → '+hp.foe+'\n'+hpText('hero',report.start.hero)+' → '+hp.hero
      }else{
        const max=side==='hero'?s.max:s.enemyMax
        health.textContent=hpText(side,frame.before)+(change?' → '+hp[side]:'')
        const bar=document.createElement('div')
        bar.className='dg-meter'
        const fill=document.createElement('span')
        fill.style.width=hp[side]/max*100+'%'
        if(side==='hero') fill.style.background='#76d8aa'
        bar.append(fill);health.append(bar)
        if(change){
          fill.animate([{width:frame.before/max*100+'%'},{width:fill.style.width}],{duration:160})
          const target=side==='hero'?board.querySelector('.dg-info span'):board.querySelector('.dg-title b')
          target.textContent=(side==='hero'?'♥ ':'')+hp[side]+' / '+max
          board.querySelector(side==='hero'?':scope > .dg-meter span':'.dg-foe .dg-meter span').style.width=fill.style.width
        }
      }
      if(!summary||knocked){
        sound(type,chain?hits:special?6:1,cue)
        burst(art,type,strong||special)
      }
      if(cue) accent(stage,art,cue,hits,strong)
      if(summary&&hp.foe===0&&s.stage%3===0){
        breakMask(art,art.querySelector('.dg-mask'),1/rate).then(()=>{
          if(stage.isConnected) art.innerHTML=heroArt(s.hero)
        })
      }
      advance.textContent=summary?'완료 ✓':'다음 ›'
      impact.animate([{transform:'scale(.89)',opacity:.6},{transform:'scale(1.065)',offset:.48},
        {transform:'scale(1)',opacity:1}],{duration:210})
      await controls.wait(frameDuration(frame,frames[i+1]))
    }
  }finally{
    stage.close()
    stage.remove()
  }
}
