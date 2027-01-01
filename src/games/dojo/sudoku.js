import {randomShuffle} from '../../cards/shuffle.js'
import {controls} from './logicEngine.js'

export const help=`<p>빈칸을 고르고 아래 화투를 눌러 채우세요. 가로줄, 세로줄, 굵은 금색 선으로 나눈 구역마다 각 월이 한 번씩 들어갑니다.</p>
  <p>정답은 하나예요. 맞히면 다음 빈칸으로 이동합니다. 100점에서 실수 한 번에 5점, 한 칸 힌트에 15점씩 빠집니다. 0점이어도 끝까지 채우면 완성입니다.</p>`

const range=n=>Array.from({length:n},(_,i)=>i)
const row=(i,n)=>Math.floor(i/n)
const block=(i,n)=>Math.floor(row(i,n)/2)*2+Math.floor(i%n/(n/2))
const peers=(i,j,n)=>row(i,n)===row(j,n)||i%n===j%n||block(i,n)===block(j,n)

// Search the tightest cell first and stop once uniqueness is disproved.
export function solutions(grid,n){
  let next=-1,choices
  for(let i=0;i<grid.length;i++){
    if(grid[i]) continue
    let possible=(1<<n)-1
    for(let j=0;j<grid.length;j++){
      if(grid[j]&&peers(i,j,n)) possible&=~(1<<(grid[j]-1))
    }
    if(!possible) return 0
    const values=range(n).filter(x=>possible&(1<<x))
    if(!choices||values.length<choices.length){
      choices=values
      next=i
      if(values.length===1) break
    }
  }
  if(next===-1) return 1
  let count=0
  for(const x of choices){
    grid[next]=x+1
    count+=solutions(grid,n)
    grid[next]=0
    if(count>=2) return 2
  }
  return count
}

export function puzzle(level,rng,daily=false){
  const n=level===1?4:6
  const shuffled=length=>randomShuffle(range(length),rng)
  // Permute whole bands, then rows inside each band. Likewise for columns.
  const lines=size=>shuffled(n/size).flatMap(i=>shuffled(size).map(j=>i*size+j))
  const cols=lines(n/2),digits=shuffled(n)
  const answer=lines(2).flatMap(r=>cols.map(c=>digits[(r%2*n/2+Math.floor(r/2)+c)%n]+1))
  const cells=answer.slice()
  let left=daily?5:[0,8,14,22][level]
  for(const i of shuffled(cells.length)){
    cells[i]=0
    if(solutions(cells,n)!==1) cells[i]=answer[i]
    else if(!--left) break
  }
  const months=shuffled(12).slice(0,n).map(i=>i+1).sort((a,b)=>a-b)
  return {n,cells,months,answer}
}

export function mount({root,level,rng,daily,card,signal,sound,finish}){
  const {n,cells,months,answer}=puzzle(level,rng,daily)
  const initial=cells.slice()
  let current=cells.indexOf(0),mistakes=0,hints=0,message='',done=false
  const points=()=>Math.max(0,100-5*mistakes-15*hints)
  const art=months.map(m=>card((m-1)*4))
  function render(){
    const left=cells.filter(x=>!x).length
    root.innerHTML=`<div class="djLogic">
      <div class="djlStatus"><b>빈칸 ${left}개</b><span>실수 ${mistakes}회 · ${points()}점</span></div>
      <p>가로 · 세로 · 구역마다 같은 월은 한 번씩</p>
      <div class="djlGrid" style="--side:${n}">${cells.map((x,i)=>{
        const r=row(i,n),c=i%n
        const cls=[c===n/2?'djlCol':'',r>0&&r%2===0?'djlRow':'',initial[i]?'djlGiven':'',
          current!==-1&&peers(i,current,n)?'djlPeer':''].join(' ')
        return `<button data-key="cell${i}" class="${cls}" aria-label="${r+1}행 ${c+1}열 ${x?months[x-1]+'월':'빈칸'}" aria-pressed="${i===current}" ${x?'disabled':''}>
          ${x?`${art[x-1]}<b>${months[x-1]}</b>`:i===current?'?':''}</button>`
      }).join('')}</div>
      <p role="status" class="${message?'djlWarn':''}">${message||(left?'금색 칸에 놓을 패를 고르세요.':'모든 칸을 채웠어요!')}</p>
      ${left?`<div class="djlRack">${months.map((m,i)=>`<button data-key="pick${i}" aria-label="${m}월" ${cells.filter(x=>x===i+1).length===n?'disabled':''}>${art[i]}<b>${m}월</b></button>`).join('')}</div>
        <button data-key="hint">한 칸 힌트 · −15점</button>`:'<button class="gold" data-key="result">결과 보기</button>'}
    </div>`
  }
  controls(root,signal,key=>{
    if(done) return
    if(current===-1){
      if(key!=='result') return
      done=true
      return finish({score:points(),win:true,detail:`${n}×${n} 완성 · 실수 ${mistakes}회 · 힌트 ${hints}회`})
    }
    message=''
    if(key.startsWith('cell')){
      current=+key.slice(4)
      sound()
    }else if(key==='hint'||+key.slice(4)+1===answer[current]){
      if(key==='hint') hints++
      cells[current]=answer[current]
      current=cells.indexOf(0,current+1)
      if(current===-1) current=cells.indexOf(0)
      sound('heal')
    }else{
      mistakes++
      message=`${months[+key.slice(4)]}월은 이 칸에 맞지 않아요. 다시 골라보세요.`
      sound('damage')
    }
    render()
  })
  render()
}
