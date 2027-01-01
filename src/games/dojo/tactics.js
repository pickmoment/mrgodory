import {randomShuffle} from '../../cards/shuffle.js'
import {bonusSets,month,score} from '../../cards/model.js'
import {quiz,quizHelp} from './logicEngine.js'

export const help=`<p>위는 이미 모은 패입니다. 아래 각 칸에는 같은 월의 손패와 바닥패가 한 장씩 있어요. 한 칸을 고르면 두 패를 모두 가져옵니다. 정해진 만큼 골라 기본 점수를 가장 높이세요. 더미나 상대의 행동은 없습니다.</p>
  <p>광은 3장부터 3점(비광 포함 2점), 4장 4점, 5장 15점입니다. 열끗과 띠는 각각 5장부터 1점, 피는 10장부터 1점이며 이후 한 장마다 1점씩 늘어요. 쌍피는 피 두 장, 국진은 열끗입니다.</p>
  <p>고도리(2·4·8월 열끗)는 5점, 홍단(1·2·3월 띠), 초단(4·5·7월 띠), 청단(6·9·10월 띠)은 각각 3점을 더해요.</p>`+quizHelp

export function rankedMoves(owned,pairs,count){
  const moves=[]
  for(let i=0;i<pairs.length;i++){
    if(count===1) moves.push([i])
    else for(let j=i+1;j<pairs.length;j++) moves.push([i,j])
  }
  return moves.map(indices=>({indices,result:score([...owned,...indices.flatMap(i=>pairs[i])])}))
    .sort((a,b)=>b.result.base-a.result.base)
}

function deal(level,rng,set){
  const shuffle=xs=>randomShuffle(xs,rng)
  const pair=(m,required)=>{
    const cards=shuffle([0,1,2,3].map(i=>4*(m-1)+i).filter(id=>id!==required))
    return required==null?cards.slice(0,2):shuffle([required,cards[0]])
  }
  const [a,b,c]=shuffle(set.slice(2))
  const others=shuffle(Array.from({length:12},(_,i)=>i+1).filter(m=>![a,b,c].some(id=>month(id)===m)))
  const owned=[...pair(month(a),a),...pair(month(b),b)]
  const extra=[0,0,4,5][level]
  for(const m of others.splice(0,extra)) owned.push(...pair(m))
  const pairs=shuffle([pair(month(c),c),...others.slice(0,level+1).map(m=>pair(m))])
  return {owned:owned.sort((a,b)=>a-b),pairs}
}

export function scenario(level,rng,set){
  const count=level===3?2:1
  for(let attempt=0;attempt<40;attempt++){
    const {owned,pairs}=deal(level,rng,set)
    const [best,second]=rankedMoves(owned,pairs,count)
    if(best.result.base>second.result.base&&(level===1||second.result.base>score(owned).base)){
      return {owned,pairs,count,best}
    }
  }
  // A fixed endgame also works if the caller supplies a constant random source.
  const owned=[4,6,12,14,0,2,8,10,21,22,33,34]
  const pairs=[[29,30],[37,38],[18,19],[25,26],[42,43]].slice(0,level+2)
  return {owned,pairs,count,best:rankedMoves(owned,pairs,count)[0]}
}

function breakdown(result){
  const {base,light,band,animal,pi,bonuses}=result
  const parts=bonuses.map(name=>name+' '+bonusSets.find(set=>set[1]===name)[0]+'점')
  let rest=base-bonusSets.reduce((sum,[points,name])=>sum+(bonuses.includes(name)?points:0),0)
  for(const [name,n] of [['열끗',animal-4],['띠',band-4],['피',pi-9]]){
    if(n>0){parts.push(`${name} ${n}점`);rest-=n}
  }
  if(rest) parts.unshift(`${light}광 ${rest}점`)
  return parts.join(' + ')
}

export function mount(ctx){
  const {rng,card,level}=ctx
  const order=randomShuffle([...bonusSets],rng)
  quiz(ctx,round=>{
    const {owned,pairs,count,best}=scenario(level,rng,order[(round-1)%order.length])
    const before=score(owned)
    const selected=[]
    const ready=()=>selected.length===count
    const correct=()=>best.indices.every(i=>selected.includes(i))
    return {
      ready,correct,
      act(key){
        const i=+key.slice(4)
        if(selected.includes(i)) selected.splice(selected.indexOf(i),1)
        else if(count===1) selected[0]=i
        else if(!ready()) selected.push(i)
        else return false
        return true
      },
      view(review){
        const chosen=score([...owned,...selected.flatMap(i=>pairs[i])])
        const answer=best.indices.map(i=>month(pairs[i][0])+'월').join(' · ')
        return `<div class="djlOwned">
          <p><b>모은 패 · ${before.base}점</b> 광 ${before.light}　열끗 ${before.animal}　띠 ${before.band}　피 ${before.pi}</p>
          <div style="--cols:${owned.length>8?owned.length/2:owned.length}">${owned.map(id=>card(id)).join('')}</div>
        </div>
        <p role="status">최고점을 낼 ${count}쌍을 고르세요. <b>${selected.length} / ${count}</b></p>
        <div class="djlPairs">${pairs.map(([a,b],i)=>`<button data-key="pair${i}" aria-pressed="${selected.includes(i)}"
          ${review?'disabled':''} class="${review&&best.indices.includes(i)?'djlBest':''}">
          <b>${month(a)}월</b>${card(a)}${card(b)}</button>`).join('')}</div>
        ${review?`<div class="djlReview" role="status">
          ${correct()?'<b>정답!</b>':`<b class="djlWarn">내 선택 ${chosen.base}점</b> ·`}
          ${answer} 선택 시 <b>${best.result.base}점</b><br>${breakdown(best.result)}
        </div>`:'<small>같은 월의 위아래 두 장을 모두 가져옵니다.</small>'}`
      }
    }
  })
}
