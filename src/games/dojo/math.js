import {randomShuffle} from '../../cards/shuffle.js'
import {quiz,quizHelp} from './logicEngine.js'

export const help=`<p>패의 월을 숫자로 사용해 목표 수를 만드세요. 패와 연산 기호를 번갈아 누릅니다. 한 패는 한 번만 쓸 수 있어요.</p>
  <p>곱셈도 누른 순서대로 계산해요. 예를 들어 4 + 2 × 3을 누르면 (4 + 2) × 3 = 18입니다. 풀이 예시와 다른 식도 목표 수와 일치하면 정답이에요.</p>`+quizHelp

export function calculate(steps){
  let value=steps[0]
  for(let i=2;i<steps.length;i+=2){
    const op=steps[i-1],n=steps[i]
    value=op==='+'?value+n:op==='−'?value-n:value*n
  }
  return value
}

export function equation(level,rng){
  const months=randomShuffle(Array.from({length:12},(_,i)=>i+1),rng).slice(0,level===1?4:5)
  const cards=months.map(m=>(m-1)*4+Math.floor(rng()*4))
  const ops=['+','−','×'].slice(0,level),count=level===1?2:3
  const answers=[]
  function extend(steps){
    if(steps.length===count*2-1){
      const target=calculate(steps)
      if(target>0&&target<=99&&steps.includes(ops.at(-1))) answers.push({steps,target})
      return
    }
    for(const m of months){
      if(steps.includes(m)) continue
      if(!steps.length) extend([m])
      else for(const op of ops) extend([...steps,op,m])
    }
  }
  extend([])
  // Prefer targets that cannot be made with the previous level's operators.
  const sorted=[...months].sort((a,b)=>a-b)
  const minSum=sorted[0]+sorted[1]+sorted[2],maxSum=sorted.slice(-3).reduce((a,b)=>a+b)
  const harder=answers.filter(a=>level===2?a.target<minSum:level===3&&a.target>maxSum)
  const pool=harder.length?harder:answers
  return {months,cards,count,ops,...pool[Math.floor(rng()*pool.length)]}
}

const formula=steps=>steps.length<=3?steps.join(' '):`(${steps.slice(0,3).join(' ')}) ${steps.slice(3).join(' ')}`

export function mount(ctx){
  const {card,rng,level}=ctx
  quiz(ctx,()=>{
    const {months,cards,count,ops,steps:answer,target}=equation(level,rng)
    const steps=[]
    const ready=()=>steps.length===2*count-1
    const correct=()=>calculate(steps)===target
    return {
      ready,correct,
      act(key){
        if(key==='undo') steps.pop()
        else if(key==='clear') steps.length=0
        else if(key.startsWith('op')) steps.push(ops[+key.slice(2)])
        else steps.push(months[+key.slice(4)])
        return true
      },
      view(review){
        const needCard=steps.length%2===0
        const instruction=ready()?'식을 확인하고 정답 확인을 누르세요.':needCard?'계산에 쓸 패를 고르세요.':'다음 연산 기호를 고르세요.'
        return `<div class="djlTarget">목표 수 · 패 ${count}장 사용<strong>${target}</strong></div>
          <div class="djlSum" role="status">${steps.length?formula(steps)+(needCard?' □':''):'□　□'+(count===3?'　□':'')}
          ${review?` = <b>${calculate(steps)}</b>`:''}</div>
          ${review?`<div class="djlReview" role="status">${correct()?'<b>정답!</b> 목표 수를 만들었어요.':
            `<b class="djlWarn">아쉬워요!</b> 이렇게 풀 수 있어요.<br>${formula(answer)} = ${target}`}</div>`:
            `<p>${instruction}</p>`}
          <div class="djlRack">${cards.map((id,i)=>`<button data-key="pick${i}" aria-label="${months[i]}월"
            ${review||!needCard||steps.includes(months[i])?'disabled':''}>${card(id)}<b>${months[i]}</b></button>`).join('')}</div>
          ${review?'':`<div class="djlOps">${ops.map((op,i)=>`<button data-key="op${i}" ${needCard||ready()?'disabled':''}>${op}</button>`).join('')}</div>
            ${level===3?'<small>곱셈도 누른 순서대로 계산합니다.</small>':''}
            <div class="djlReset"><button data-key="undo" ${steps.length?'':'disabled'}>한 번 취소</button>
              <button data-key="clear" ${steps.length?'':'disabled'}>식 지우기</button></div>`}
        `
      }
    }
  })
}
