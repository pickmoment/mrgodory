import {mask} from '../../cards/masks.js'
import {label,month} from '../../cards/model.js'
import {chant,clock,roundResult} from './memoryEngine.js'

export const help=`<p>도깨비가 금빛으로 표시한 패를 순서대로 누르세요. 같은 패가 연달아 나올 수도 있습니다. 한 문제를 마칠 때마다 주문이 한 번씩 늘어납니다.</p>
  <p>세 문제 중 두 문제 이상 성공하면 승리합니다. 성공한 비율에서 ‘다시 보기’ 한 번에 5점씩 뺍니다. 다시 보기는 문제마다 처음 입력하기 전에 한 번만 쓸 수 있어요.</p>`

export function mount({root,card,sound,finish,rng,level,signal}){
  const {wait,cancel}=clock(signal)
  const {cards,order}=chant(level,rng)
  let turn=0,correct=0,replays=0,replayed,sequence,step,phase
  root.innerHTML=`<div class="dm">
    <div class="dmStats"></div>
    <div class="dmActor">${mask(7)}<p class="dmTip" role="status"></p></div>
    <div class="dmBeats" aria-hidden="true"></div>
    <div class="dmGrid dmSpell" style="--cols:${cards.length/2};--rows:2">
      ${cards.map(id=>`<button data-chant="${id}" aria-label="${label(id)}" disabled>${card(id)}</button>`).join('')}
    </div>
    <div class="dmControls"></div>
  </div>`
  const tip=root.querySelector('.dmTip')
  const beats=root.querySelector('.dmBeats')
  const controls=root.querySelector('.dmControls')
  const buttons=root.querySelectorAll('[data-chant]')
  function light(id,state='dmLit'){
    for(const button of buttons){
      button.className=+button.dataset.chant===id?state:''
      button.disabled=phase!=='answer'
    }
  }
  function stats(){
    root.querySelector('.dmStats').innerHTML=`<span>문제 <b>${turn} / 3</b></span><span>성공 <b>${correct}개</b></span>`
  }
  function next(){
    if(turn===3) return finish(roundResult(correct,replays))
    turn++
    stats()
    phase='ready'
    light()
    replayed=false
    sequence=order.slice(0,level+turn+1)
    beats.innerHTML=sequence.map((_,i)=>`<b>${i+1}</b>`).join('')
    tip.textContent=`${sequence.length}번 빛나는 순서를 기억하세요.`
    controls.innerHTML='<button class="gold" data-spell="start">주문 보기</button>'
  }
  function show(){
    if(step===sequence.length){
      phase='answer'
      step=0
      light()
      for(const beat of beats.children) beat.className=''
      tip.textContent=sequence.length+'번, 순서대로 누르세요.'
      controls.innerHTML=replayed?'':'<button data-spell="replay">다시 보기 (−5점)</button>'
      if(document.activeElement===document.body) buttons[0].focus({preventScroll:true})
      return
    }
    const id=sequence[step]
    tip.textContent=`${step+1}번째 · ${month(id)}월`
    light(id)
    beats.children[step++].className='dmLit'
    sound()
    wait(700,()=>{
      light()
      wait(300,show)
    })
  }
  function answer(id){
    cancel()
    controls.replaceChildren()
    const ok=id===sequence[step]
    beats.children[step].className=ok?'dmRight':'dmWrong'
    step++
    if(ok && step<sequence.length){
      sound()
      light(id,'dmRight')
      tip.textContent=`좋아요! ${sequence.length-step}번 남았어요.`
      wait(300,()=>light())
      return
    }
    phase='review'
    light(id,ok?'dmRight':'dmWrong')
    sound(ok?'heal':'damage')
    if(ok) correct++
    stats()
    tip.textContent=ok?'주문을 완성했어요!':`${step}번째는 ${month(sequence[step-1])}월이에요.`
    controls.innerHTML=`<p>정답 · ${sequence.map(id=>month(id)+'월').join(' → ')}</p>
      <button class="gold" data-spell="next">${turn===3?'결과 보기':'다음 문제'}</button>`
    controls.querySelector('button').focus({preventScroll:true})
  }
  root.addEventListener('click',event=>{
    const button=event.target.closest('button')
    if(!button) return
    const {spell,chant}=button.dataset
    if(phase==='answer' && chant!=null) answer(+chant)
    else if(phase==='review' && spell==='next'){
      next()
      if(event.detail===0) controls.querySelector('button')?.focus()
    }else if((phase==='ready' && spell==='start') || (phase==='answer' && !step && !replayed && spell==='replay')){
      if(spell==='replay'){
        replayed=true
        replays++
      }
      phase='show'
      step=0
      light()
      tip.textContent='도깨비의 주문을 잘 보세요.'
      controls.replaceChildren()
      wait(600,show)
    }
  },{signal})
  next()
  return cancel
}
