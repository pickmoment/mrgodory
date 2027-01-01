import {month,label} from '../../cards/model.js'
import {motionEnabled} from '../../arcade/travel.js'
import {create,links,match,rearrange} from './connectEngine.js'

export const help=`<p>같은 월의 패 두 장을 골라 모두 걷으세요. 다른 패를 지나지 않고 직각으로 두 번까지 꺾어 연결할 수 있어요. 판 밖으로도 돌아갈 수 있습니다. 고른 패를 다시 누르면 선택을 취소합니다.</p>
  <p>광을 직접 맞추면 가까운 한 쌍도 걷습니다. 비광은 다음 선택까지 연결할 수 있는 패를 모두 표시합니다. 고도리는 최대 세 쌍을 더 걷고, 청단은 힌트 2회, 초단은 섞기 1회, 홍단은 10초를 줍니다. 느긋하게 즐길 때는 10초 대신 힌트 2회를 받습니다.</p>
  <p>시작 전에 시간 도전을 켤 수 있어요. 오늘의 도전은 시간제한이 없습니다. 막히면 자동으로 섞습니다. 틀리거나 도움을 쓰면 연속 기록이 끊깁니다. 100점에서 실수당 1점, 힌트당 3점, 직접 섞을 때마다 5점을 뺍니다. 시간이 다 되면 걷은 비율만큼만 점수를 받습니다.</p>`

export function mount({root,card,sound,finish,rng,daily,level,signal}){
  const g=create({level,daily,rng})
  const rows=g.cells.length/g.cols,total=g.cells.length/2
  root.innerHTML=`<div class="djc" style="--djc-cols:${g.cols};--djc-ratio:${g.cols/(rows*1.5)}">
    <div class="djc-stats">
      <span>남은 짝 <b data-pairs></b></span><span>연속 <b data-chain></b></span>
      ${daily?'':'<button data-clock aria-pressed="false"></button>'}
    </div>
    <div class="djc-frame"><div class="djc-table">
      ${g.cells.map((_,i)=>`<button data-slot="${i}"></button>`).join('')}
      <svg class="djc-lines" viewBox="0 0 ${g.cols} ${rows}" preserveAspectRatio="none" aria-hidden="true"></svg>
    </div></div>
    <div class="djc-note" role="status"></div>
    <div class="djc-tools"><button data-hint></button><button data-mix></button></div>
  </div>`
  const find=selector=>root.querySelector(selector)
  const slots=[...root.querySelectorAll('[data-slot]')]
  const note=find('.djc-note'),lines=find('.djc-lines'),clock=find('[data-clock]')
  const hint=find('[data-hint]'),mix=find('[data-mix]')
  let selected,started=false,busy=false,done=false,tick,delay,last

  function stop(){
    clearInterval(tick)
    clearTimeout(delay)
    done=true
  }
  signal.addEventListener('abort',stop,{once:true})
  function end(win){
    stop()
    const taken=g.won.length/2
    const score=Math.max(0,Math.round((100-g.penalty)*taken/total))
    finish({win,score,detail:`${win?'모두 걷었어요':'시간 종료'} · ${taken}/${total}쌍 · 최고 ${g.best}연속`})
  }
  function showClock(){
    if(!clock) return
    const sec=Math.ceil(g.seconds)
    clock.textContent=g.timed?`시간 도전 · ${sec}초`:started?'시간제한 없음':'시간 도전 켜기'
    clock.setAttribute('aria-pressed',g.timed)
    clock.disabled=started
    clock.classList.toggle('djc-urgent',g.timed && sec<=10)
  }
  function updateTime(){
    const now=performance.now()
    if(!document.hidden && !busy && !document.querySelector('dialog[open]')){
      const previous=Math.ceil(g.seconds)
      g.seconds=Math.max(0,g.seconds-(now-last)/1000)
      if(Math.ceil(g.seconds)!==previous) showClock()
      if(!g.seconds) end(false)
    }
    last=now
  }
  function draw(message,marked=[]){
    slots.forEach((slot,i)=>{
      const id=g.cells[i]
      if(slot.dataset.face!==String(id)){
        slot.dataset.face=id
        slot.disabled=id==null
        slot.innerHTML=slot.disabled?'':card(id)
        slot.setAttribute('aria-label',slot.disabled?'빈칸':`${Math.floor(i/g.cols)+1}행 ${i%g.cols+1}열 ${label(id)}`)
      }
      slot.setAttribute('aria-pressed',selected===i)
      slot.classList.toggle('djc-mark',marked.includes(i))
    })
    find('[data-pairs]').textContent=total-g.won.length/2+'쌍'
    find('[data-chain]').textContent=g.chain+'회'
    hint.textContent='힌트 · '+g.hints
    mix.textContent='섞기 · '+g.shuffles
    hint.disabled=!g.hints
    mix.disabled=!g.shuffles
    note.textContent=message
    showClock()
  }
  function trace(paths){
    // The exterior path occupies the narrow rail just outside the grid.
    const pos=(n,max)=>n<0?-.095:n>=max?max+.095:n+.5
    lines.innerHTML=paths.map(path=>{
      const points=path.map(([x,y])=>pos(x,g.cols)+','+pos(y,rows)).join(' ')
      return `<polyline vector-effect="non-scaling-stroke" points="${points}"/>`
    }).join('')
  }
  function choose(i){
    if(selected===i){
      selected=undefined
      return draw('선택을 취소했어요.')
    }
    if(selected==null){
      selected=i
      return draw(month(g.cells[i])+'월 짝을 찾아 주세요.')
    }
    const a=selected
    selected=undefined
    const result=match(g,a,i,rng)
    if(!result){
      sound('damage')
      return draw(month(g.cells[a])!==month(g.cells[i])?'서로 다른 월이에요.':'길이 막혔어요. 다른 짝을 찾아보세요.')
    }
    busy=true
    sound('heal',g.chain)
    trace(result.lines)
    const message=result.effects.join(' · ') || (g.chain>1?g.chain+'연속 성공!':'한 쌍을 걷었어요.')
    note.textContent=message
    delay=setTimeout(()=>{
      busy=false
      trace([])
      if(g.won.length===g.cells.length) return end(true)
      draw(message,result.rain?links(g).flatMap(({a,b})=>[a,b]):[])
      if(slots[i]===document.activeElement || document.activeElement===document.body){
        slots.find(b=>!b.disabled)?.focus({preventScroll:true})
      }
    },motionEnabled()?330:0)
  }

  root.addEventListener('click',event=>{
    const button=event.target.closest('button')
    if(done || busy || !button || button.disabled) return
    if(button===clock){
      g.timed=!g.timed
      return draw(g.timed?'첫 패나 도움 버튼을 누르면 시간이 흐릅니다.':'시간제한 없이 즐기세요.')
    }
    if(!started){
      started=true
      if(g.timed){
        last=performance.now()
        document.addEventListener('visibilitychange',()=>{last=performance.now()},{signal})
        tick=setInterval(updateTime,200)
      }
    }
    trace([])
    if(button===hint || button===mix){
      selected=undefined
      g.chain=0
      if(button===hint){
        g.hints--
        g.penalty+=3
        const {a,b,path}=links(g,1)[0]
        trace([path])
        return draw('빛나는 두 패를 연결하세요.',[a,b])
      }
      g.shuffles--
      g.penalty+=5
      rearrange(g,rng)
      return draw('남은 패를 모아 다시 섞었어요.')
    }
    choose(+button.dataset.slot)
  },{signal})
  draw('같은 월을 두 번 이내로 꺾어 연결하세요.')
  return stop
}
