// Keep keyboard focus on the corresponding control when a puzzle redraws.
export function controls(root,signal,act){
  root.addEventListener('click',event=>{
    const button=event.target.closest('button[data-key]')
    if(!button||button.disabled) return
    const key=button.dataset.key
    act(key)
    if(!event.detail&&!signal.aborted){
      const next=root.querySelector(`[data-key="${key}"]:enabled`) || root.querySelector('button:enabled')
      next?.focus({preventScroll:true})
    }
  },{signal})
}

export function quiz({root,daily,level,signal,sound,finish},create){
  const total=daily?2:level+2
  let round=1,correct=0,question=create(round),review=false,done=false
  function render(){
    root.innerHTML=`<div class="djLogic">
      <div class="djlStatus"><b>문제 ${round} / ${total}</b><span>정답 ${correct}개</span></div>
      ${question.view(review)}
      ${review?`<button class="gold" data-key="next">${round===total?'결과 보기':'다음 문제'}</button>`:
        `<button class="gold" data-key="submit" ${question.ready()?'':'disabled'}>정답 확인</button>`}
    </div>`
  }
  controls(root,signal,key=>{
    if(done) return
    if(review){
      if(key!=='next') return
      if(round===total){
        done=true
        finish({score:Math.round(correct*100/total),win:correct*2>total,detail:`${total}문제 중 ${correct}문제 정답`})
        return
      }
      question=create(++round)
      review=false
    }else if(key==='submit'&&question.ready()){
      review=true
      const ok=question.correct()
      if(ok) correct++
      sound(ok?'heal':'damage')
    }else if(question.act(key)) sound()
    render()
  })
  render()
}

export const quizHelp='<p>정답 확인은 문제마다 한 번만 할 수 있어요. 정답 비율이 점수가 되며 절반보다 많이 맞히면 승리합니다.</p>'
