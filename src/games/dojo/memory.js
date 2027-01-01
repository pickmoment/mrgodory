import {back} from '../../cards/art.js'
import {label,month} from '../../cards/model.js'
import {clock,flip,pairs,pairResult} from './memoryEngine.js'

export const help=`<p>두 장씩 뒤집어 같은 월의 패를 찾으세요. 그림이 달라도 왼쪽 위 월 숫자가 같으면 짝입니다. 다른 달이면 잠시 후 다시 뒤집힙니다.</p>
  <p>시간제한 없이 모든 짝을 찾으면 성공입니다. 전체 쌍 수의 1.5배 이내로 시도하면 100점이고, 그 뒤로는 시도 횟수에 반비례해 점수가 줄어듭니다.</p>`

export function mount({root,card,sound,finish,rng,level,signal}){
  const game=pairs(level,rng)
  const {cards,matched,open}=game
  const {wait,cancel}=clock(signal)
  const cols=level===3?5:4
  const start='두 장을 뒤집어 같은 월을 찾으세요.'
  root.innerHTML=`<div class="dm">
    <div class="dmStats"><span>찾은 짝 <b>0 / ${cards.length/2}</b></span><span>시도 <b>0번</b></span></div>
    <p class="dmTip" role="status">${start}</p>
    <div class="dmGrid dmPairs" style="--cols:${cols};--rows:${cards.length/cols}">
      ${cards.map((_,i)=>`<button data-flip="${i}" aria-label="${i+1}번 뒤집기"><span class="card arcCard">${back}</span></button>`).join('')}
    </div>
  </div>`
  const buttons=root.querySelectorAll('[data-flip]')
  const [count,tries]=root.querySelectorAll('.dmStats b')
  const tip=root.querySelector('.dmTip')
  root.addEventListener('click',event=>{
    const button=event.target.closest('[data-flip]')
    if(!button) return
    const i=+button.dataset.flip,first=open[0]
    const state=flip(game,i)
    if(!state) return
    button.innerHTML=card(cards[i])
    button.setAttribute('aria-label',(i+1)+'번 '+label(cards[i]))
    button.className='dmLit'
    if(state==='first'){
      sound()
      tip.textContent=month(cards[i])+'월 패를 한 장 더 찾으세요.'
      return
    }
    tries.textContent=game.attempts+'번'
    if(state==='miss'){
      sound('damage')
      tip.textContent=month(cards[first])+'월과 '+month(cards[i])+'월, 다른 달이에요.'
      wait(1000,()=>{
        for(const index of open){
          buttons[index].className=''
          buttons[index].setAttribute('aria-label',(index+1)+'번 뒤집기')
          buttons[index].innerHTML=`<span class="card arcCard">${back}</span>`
        }
        open.length=0
        tip.textContent=start
      })
      return
    }
    sound('heal')
    for(const index of [first,i]){
      buttons[index].className='dmMatched'
      buttons[index].disabled=true
    }
    tip.textContent=month(cards[i])+'월 짝 완성!'
    count.textContent=matched.size/2+' / '+cards.length/2
    if(state==='done') wait(600,()=>finish(pairResult(game)))
    else if(event.detail===0) root.querySelector('[data-flip]:enabled').focus()
  },{signal})
  return cancel
}
