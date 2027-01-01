import {label,month} from '../../cards/model.js'
import {clock,roundResult,theft} from './memoryEngine.js'

export const help=`<p>‘패 보기’를 누르고 위쪽에 펼쳐진 패를 기억하세요. 시간이 다 되면 까치가 패를 가져갑니다. 빈칸에 있던 패를 아래 보기에서 모두 고르세요.</p>
  <p>선택한 패를 다시 누르면 취소할 수 있습니다. 한 문제에서 사라진 패를 모두 맞혀야 정답입니다. 세 문제 중 두 문제 이상 맞히면 성공이며, 맞힌 비율이 점수가 됩니다.</p>`

export function mount({root,card,sound,finish,rng,level,signal}){
  const {wait,cancel}=clock(signal)
  const selected=new Set()
  let turn=0,correct=0,puzzle,seconds,phase
  root.innerHTML=`<div class="dm">
    <div class="dmStats"></div>
    <div class="dmActor"><img src="./assets/magpie.svg" alt=""><p class="dmTip" role="status"></p></div>
    <div class="dmGrid dmNest" style="--cols:${level===1?4:3};--rows:${level}"></div>
    <div class="dmControls"></div>
  </div>`
  const tip=root.querySelector('.dmTip')
  const board=root.querySelector('.dmNest')
  const controls=root.querySelector('.dmControls')
  function stats(){
    root.querySelector('.dmStats').innerHTML=`<span>문제 <b>${turn} / 3</b></span><span>정답 <b>${correct}개</b></span>`
  }
  function next(){
    if(turn===3) return finish(roundResult(correct))
    turn++
    stats()
    phase='ready'
    puzzle=theft(level,rng)
    seconds=puzzle.seconds
    selected.clear()
    tip.textContent=`${seconds}초 동안 ${puzzle.cards.length}장을 기억하세요.`
    board.innerHTML=puzzle.cards.map(()=>'<span class="dmBlank" aria-hidden="true">?</span>').join('')
    controls.innerHTML=`<p>까치가 ${level}장을 가져갑니다.</p><button class="gold" data-theft="start">패 보기</button>`
  }
  function count(){
    if(!seconds) return steal()
    tip.textContent=`패를 기억하세요. 남은 시간 ${seconds}초`
    controls.querySelector('progress').value=seconds--
    wait(1000,count)
  }
  function steal(){
    phase='choose'
    cancel()
    sound()
    const {cards,missing,choices}=puzzle
    tip.textContent=`사라진 ${level}장을 아래에서 고르세요.`
    board.innerHTML=cards.map(id=>missing.includes(id)?'<span class="dmBlank">?</span>':card(id)).join('')
    controls.innerHTML=`<div class="dmGrid dmChoices" style="--cols:${choices.length}">
      ${choices.map(id=>`<button data-theft="${id}" aria-pressed="false" aria-label="${label(id)}">${card(id)}</button>`).join('')}
      </div><button class="gold" data-theft="check" disabled>정답 확인 · 0/${level}</button>`
  }
  function check(){
    phase='review'
    const {cards,missing}=puzzle
    const ok=missing.every(id=>selected.has(id))
    if(ok) correct++
    stats()
    sound(ok?'heal':'damage')
    tip.textContent=ok?'정답입니다! 까치에게서 되찾았어요.':'까치가 가져간 패는 '+missing.map(id=>month(id)+'월').join(', ')+'이에요.'
    board.innerHTML=cards.map(id=>missing.includes(id)?`<div class="dmLit">${card(id)}</div>`:card(id)).join('')
    controls.querySelectorAll('[aria-pressed]').forEach(button=>{
      const id=+button.dataset.theft
      button.disabled=true
      button.className=missing.includes(id)?'dmRight':selected.has(id)?'dmWrong':''
    })
    controls.querySelector('[data-theft="check"]').outerHTML=`<button class="gold" data-theft="next">${turn===3?'결과 보기':'다음 문제'}</button>`
  }
  root.addEventListener('click',event=>{
    const button=event.target.closest('[data-theft]')
    if(!button) return
    const action=button.dataset.theft
    if(phase==='ready' && action==='start'){
      phase='show'
      board.innerHTML=puzzle.cards.map(id=>card(id)).join('')
      controls.innerHTML=`<progress max="${seconds}" aria-label="남은 시간"></progress><button data-theft="skip">다 외웠어요</button>`
      count()
    }else if(phase==='show' && action==='skip') steal()
    else if(phase==='choose' && action==='check' && selected.size===level) check()
    else if(phase==='review' && action==='next') next()
    else if(phase==='choose' && puzzle.choices.includes(+action)){
      const id=+action
      if(selected.has(id)) selected.delete(id)
      else if(selected.size<level) selected.add(id)
      else {
        tip.textContent='선택한 패를 다시 누르면 취소됩니다.'
        return
      }
      sound()
      button.setAttribute('aria-pressed',String(selected.has(id)))
      const checkButton=controls.querySelector('[data-theft="check"]')
      checkButton.disabled=selected.size!==level
      checkButton.textContent=`정답 확인 · ${selected.size}/${level}`
    }
    if(event.detail===0 && !button.isConnected) controls.querySelector('button:enabled')?.focus()
  },{signal})
  next()
  return cancel
}
