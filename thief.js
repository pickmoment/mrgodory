import {month,kind,label,score} from './game.js'

const steps=id=>({광:4,열:3,띠:2}[kind(id)]||1)
const stall=id=>month(id)-1
const target=(g,id,dir)=>(g.at+dir*steps(id)+12)%12
const value=id=>({광:3,열:2}[kind(id)]||1)
const total=cards=>cards.reduce((sum,id)=>sum+value(id),0)

function prizes(cards){
  const {light,bonuses}=score(cards)
  const awards=bonuses.map(name=>[name,name==='고도리'?7:5])
  if(light>=3) awards.push(['삼광',5])
  for(let m=1;m<=12;m++) if(cards.filter(c=>month(c)===m).length===3) awards.push([m+'월 독점',4])
  return awards
}

const points=cards=>total(cards)+prizes(cards).reduce((sum,[,p])=>sum+p,0)
export const scores=g=>g.won.map(points)
export const badge=(g,seat)=>g.best[seat]>=7

export function create(n){
  if(![2,3,4].includes(n)) throw RangeError('광도둑은 2~4인 게임입니다.')
  // The fourth print of each month stays on the wheel, including December's double pi.
  const deck=Array.from({length:48},(_,i)=>i).filter(i=>i%4!==3)
  for(let i=deck.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[deck[i],deck[j]]=[deck[j],deck[i]]
  }
  const stalls=Array.from({length:12},()=>[])
  for(const id of deck.splice(0,6)) stalls[stall(id)].push(id)
  return {turn:0,at:11,hands:Array.from({length:n},()=>deck.splice(0,3)),deck,stalls,
    won:Array.from({length:n},()=>[]),best:Array(n).fill(0),bag:[],go:0,last:null,over:false}
}

function bank(g){
  const i=g.turn
  g.best[i]=Math.max(g.best[i],g.bag.length)
  g.won[i].push(...g.bag)
  g.last.bank=g.bag.length
  g.bag=[]
  g.go=0
  g.over=g.hands.every(h=>!h.length)
  if(!g.over){
    do { g.turn=(g.turn+1)%g.hands.length } while(!g.hands[g.turn].length)
  }
}

export function act(g,action){
  if(g.over||!action) return false
  const {type,id,dir}=action
  const pending=g.bag.length>0
  if(type==='stop' && pending){
    bank(g)
    return true
  }
  const hand=g.hands[g.turn]
  if(!hand.includes(id)) return false
  if(pending ? type!=='go' : (type!=='move'||![-1,1].includes(dir))) return false
  const direction=pending?(Math.random()<.5?-1:1):dir
  if(pending) g.go++
  hand.splice(hand.indexOf(id),1)
  if(g.deck.length) hand.push(g.deck.pop())
  g.stalls[stall(id)].push(id)
  g.at=target(g,id,direction)
  const pile=g.stalls[g.at]
  g.last={seat:g.turn,id,dir:direction,count:pile.length,lost:0,bank:0,go:g.go}
  if(!pile.length){
    g.last.lost=g.bag.length
    pile.push(...g.bag)
    g.bag=[]
  }else g.bag.push(...pile.splice(0))
  if(!g.bag.length||!hand.length||g.go===2) bank(g)
  return true
}

// Compare both landings with banking now. Only use visible cards and our hand.
function preview(g,id,dir){
  const at=target(g,id,dir)
  const cards=[...g.stalls[at],...(at===stall(id)?[id]:[])]
  const won=g.won[g.turn]
  const before=points([...won,...g.bag])
  const add=cards.length?points([...won,...g.bag,...cards])-before:points(won)-before
  return {at,cards,add}
}
function choices(g){
  return g.hands[g.turn].flatMap(id=>{
    const routes=[-1,1].map(dir=>preview(g,id,dir))
    if(g.bag.length) return [{action:{type:'go',id},gain:(routes[0].add+routes[1].add)/2}]
    return routes.map(({at,add},idx)=>{
      // An exposed valuable card adjacent to the landing is an easy gift.
      const distance=Math.abs(at-stall(id))
      const risk=distance===0?0:value(id)*([1,11].includes(distance) ? .64 : .24)
      return {action:{type:'move',id,dir:idx?1:-1},gain:add-risk}
    })
  }).sort((a,b)=>b.gain-a.gain)
}
export function bot(g){
  const best=choices(g)[0]
  if(!best) return null
  if(g.bag.length && best.gain<=0) return {type:'stop'}
  return best.action
}

export function validView(g){
  const n=g?.hands?.length
  const int=(v,limit)=>Number.isInteger(v)&&v>=0&&v<=limit
  const card=id=>int(id,47)&&id%4!==3
  const seen=new Set()
  let size=0
  function pile(v,hidden=false,max=36){
    if(!Array.isArray(v)||v.length>max) return false
    size+=v.length
    for(const id of v){
      if(hidden && id===-1) continue
      if(!card(id)||seen.has(id)) return false
      seen.add(id)
    }
    return true
  }
  const list=(v,len,check)=>Array.isArray(v)&&v.length===len&&v.every(x=>check(x))
  if(![2,3,4].includes(n)||!int(g.turn,n-1)||!int(g.at,11)||!int(g.go,1)||
    !list(g.hands,n,h=>pile(h,true,3))||!pile(g.deck,true)||!list(g.won,n,pile)||
    !list(g.stalls,12,pile)||!list(g.best,n,x=>int(x,36))||!pile(g.bag)||size!==36||
    g.over!==g.hands.every(h=>!h.length)||(!g.over&&!g.hands[g.turn].length)) return false
  const l=g.last
  if(!l) return l===null&&!g.bag.length&&!g.go
  return int(l.seat,n-1)&&card(l.id)&&[-1,1].includes(l.dir)&&
    int(l.count,36)&&int(l.lost,36)&&int(l.bank,36)&&int(l.go,2)
}

export const help=`<h3>까치가 도착한 달의 패를 모두 가져가세요.</h3>
<p>한 명씩 돌아가며 공용 까치를 움직입니다. 12월에서 출발해요. 각 달에 깔린 바닥패 1장은 움직이지 않습니다. 처음에 장터에 6장을 올리고 손패를 3장씩 받습니다.</p>
<h3>손패를 고르고 이동 방향을 눌러요</h3>
<p>선택한 패를 그 패의 달에 먼저 내려놓습니다. 피·쌍피는 1칸, 띠는 2칸, 열끗은 3칸, 광은 4칸 이동합니다. 도착한 칸에 방금 낸 패가 있다면 그것도 챙깁니다. 낼 때마다 더미에서 한 장을 채웁니다. 달을 누르면 그 칸의 패를 볼 수 있어요.</p>
<h3>더 갈까요, 멈출까요?</h3>
<p><b>스톱</b>은 이번 차례의 패를 모두 챙깁니다. <b>고</b>는 손패 한 장을 더 내고 반반 확률로 시계 또는 반시계 방향으로 이동합니다. 빈칸에 도착하면 이번 차례에 모은 패를 그곳에 모두 두고 차례가 끝납니다. 2고 성공 또는 마지막 손패로 획득 시 자동으로 챙깁니다.</p>
<h3>누가 이기나요?</h3>
<p>모든 손패가 떨어지면 끝입니다. 피·쌍피·띠 1점, 열끗 2점, 광 3점입니다. 광 3장 이상은 5점, 고도리 7점, 홍단·청단·초단은 각 5점, 같은 달 3장 독점은 달마다 4점을 더합니다. 가장 높은 점수가 승리합니다.</p>`

function history(g,ctx){
  const l=g.last
  if(!l) return '까치는 12월에서 출발합니다'
  const result=l.lost?`${l.go}고 실패 · ${l.lost}장 반납`:
    l.bank?`${l.go?l.go+'고 · ':''}${l.bank}장 확보`:
    l.count?`${l.count}장 발견`:'빈칸'
  return `<bdi>${ctx.name(l.seat)}</bdi> ${l.dir>0?'↻':'↺'} ${steps(l.id)}칸 · ${result}`
}

const landscape=`<svg aria-hidden="true" viewBox="0 0 320 320" class="th-land">
  <circle cx="160" cy="160" r="156" fill="none" stroke="#f1bb6b" stroke-width="4" stroke-dasharray="1 5"/>
  <circle cx="160" cy="160" r="100" fill="#e78b47" stroke="#f4c574" stroke-width="7"/>
  <circle cx="160" cy="160" r="96" fill="#faac54" stroke="#964626" stroke-width="2"/>
  <circle cx="162" cy="140" r="65" fill="#ffe9aa"/>
  <path d="M76 130h42q8-1 8-6t-8-6h-3q10-12-3-14q-10-1-11 8q-13-7-16 6H71m134-8h20q-2-10 6-11q11-2 13 11h4q10 4 1 9h-44" fill="#fff2ca"/>
  <path d="M65 160L95 146 125 167 164 165 206 149 220 156 254 145Q266 229 167 256Q79 248 65 160" fill="#d57237"/>
  <path d="M68 183L115 163 143 175 159 199 190 183 207 189 255 168Q248 252 160 256Q90 254 68 183" fill="#a44629"/>
  <path d="M70 188L92 180 105 195 144 196 181 205 226 173 250 191Q222 256 160 256Q90 250 70 188" fill="#733025"/>
  <g fill="#452424">
    <path d="M80 178h23v23H80zM77 173q11 0 15-9 3 9 17 9l-7 6H82zM87 162h10v10H87zM89 153l3-7 3 7q3 6 10 5l-8 5h-9l-9-5q8 2 10-5"/>
    <path d="M229 177h10v18h-10zM218 173q12 0 16-10 4 10 15 10l-7 6h-17z"/>
  </g>
  <circle cx="160" cy="160" r="96" fill="none" stroke="#773021" stroke-width="2"/>
</svg>`

function board(g,ctx){
  const months=g.stalls.map((pile,idx)=>{
    const angle=(idx+1)*Math.PI/6
    const left=50+40.7*Math.sin(angle), top=50-40.7*Math.cos(angle)
    const here=g.at===idx
    const text=(idx+1)+'월 · '+(pile.length?pile.map(id=>label(id)).join(', '):'빈칸')
    return `<button type="button" class="th-slot${pile.length?' th-stock':''}${here?' th-here':''}"
      style="left:${left}%;top:${top}%" data-th-month="${idx}" aria-label="${here?'까치 위치 · ':''}${text}">
      <span class="th-prints">${ctx.card(pile.at(-1)??(idx*4+3))}</span>
      <span class="th-month">${idx+1}월</span>
      ${pile.length?`<b>${pile.length}</b>`:''}
      <span class="th-target"></span>
    </button>`
  }).join('')
  return `<div class="th-dial">
    ${landscape}
    <img class="th-bird" src="./magpie.svg" alt="">
    <div class="th-plaque"><strong>까치 · ${g.at+1}월</strong><small>더미 ${g.deck.length}장</small></div>
    ${months}
  </div>`
}

function directions(g,id,ctx){
  if(!ctx.active||g.over) return ''
  const go=g.bag.length>0
  const buttons=[-1,1].map(dir=>{
    const {at,cards,add}=preview(g,id,dir)
    const caption=cards.length?`${cards.length}장 · +${add}점`:go?'전부 반납':'빈칸'
    const content=`<span>${dir===1?'↻ 시계':'↺ 반시계'} · ${at+1}월</span><strong>${caption}</strong>`
    const style=`class="th-route${cards.length?' th-profit':''}"`
    return go?`<div ${style}>${content}</div>`:
      `<button ${style} ${ctx.play({type:'move',id,dir})}>${content}</button>`
  }).join('')
  if(!go) return buttons
  const gain=points([...g.won[g.turn],...g.bag])-points(g.won[g.turn])
  return `<div class="th-odds">${buttons}</div>
    <button class="th-stop" ${ctx.play({type:'stop'})}>스톱 · +${gain}점 확보</button>
    <button class="th-go" ${ctx.play({type:'go',id})}>${g.go+1}고 · 무작위 이동</button>`
}

export function render(g,ctx){
  const {me,active,card,name}=ctx
  const playing=active&&!g.over
  const id=playing?choices(g)[0].action.id:null
  const hand=g.hands[me].map(c=>`<button class="th-pick" data-th-card="${c}"
    aria-label="${label(c)}, ${steps(c)}칸" aria-pressed="${c===id}" ${playing?'':'disabled'}>
    ${card(c)}<b>${month(c)}월 · ${steps(c)}칸</b>
  </button>`).join('')
  const prompt=g.over?'장터가 문을 닫았습니다':!playing?`<bdi>${name(g.turn)}</bdi> 차례`:
    g.bag.length?'멈출까요, 더 갈까요?':'손패를 고르고 방향을 누르세요'
  const sack=g.bag.length?`<button class="th-bag" data-th-bag>보따리 ${g.bag.length}장</button>`:''
  return `<div class="th-game">
    ${board(g,ctx)}
    <div class="th-console">
      <div class="th-story"><span>${history(g,ctx)}</span><button data-th-won>획득패 보기</button></div>
      <div class="th-hint"><strong>${prompt}</strong>${sack}</div>
      <div class="th-hand">${hand||'<span>손패를 모두 냈습니다.</span>'}</div>
      <div class="th-actions">${directions(g,id,ctx)}</div>
      <div class="th-note">${g.bag.length?'고를 하면 같은 확률로 양쪽 중 한 곳에 갑니다. 빈칸이면 이번 보따리를 잃어요.':'달을 누르면 쌓인 패를 볼 수 있어요. 숫자는 패의 장수입니다.'}</div>
    </div>
    <dialog class="th-info"></dialog>
  </div>`
}

export function bind(root,g,ctx){
  const el=root.querySelector('.th-game')
  const months=el.querySelectorAll('[data-th-month]')
  const cards=el.querySelectorAll('[data-th-card]')
  const panel=el.querySelector('.th-info')
  const prints=ids=>ids.length?`<div class="th-list">${ids.map(id=>`<span>${ctx.card(id)}${month(id)}월</span>`).join('')}</div>`:'<p>아직 패가 없습니다.</p>'
  function show(title,body){
    panel.innerHTML=`<form method="dialog"><h2>${title}<button>닫기</button></h2></form>${body}`
    panel.showModal()
    panel.scrollTop=0
  }
  el.querySelector('[data-th-won]').onclick=()=>show('획득패',g.won.map((won,i)=>
    `<h3 style="color:${ctx.colors[i]}"><bdi>${ctx.name(i)}</bdi> · ${points(won)}점</h3>
     <p>기본 ${total(won)}점${prizes(won).map(([title,p])=>' · '+title+' +'+p).join('')}</p>${prints(won)}`
  ).join(''))
  const bag=el.querySelector('[data-th-bag]')
  if(bag) bag.onclick=()=>show('이번 보따리',prints(g.bag))
  months.forEach((btn,i)=>{
    btn.onclick=()=>show(i+1+'월 장터',prints(g.stalls[i]))
  })
  const l=g.last
  if(l && (!l.bank || l.go===2 || !g.hands[l.seat].length) && months[0]?.animate &&
    document.getElementById('intensity')?.value!=='0' && !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches){
    const distance=steps(l.id)
    for(let i=1;i<=distance;i++){
      const idx=(g.at-l.dir*(distance-i)+12)%12
      months[idx].animate([{scale:1,filter:'none'},{scale:1.11,filter:'brightness(1.45)'},{scale:1,filter:'none'}],
        {duration:i===distance?330:205,delay:(i-1)*90})
    }
  }
  function select(id,update=true){
    for(const btn of cards) btn.setAttribute('aria-pressed',Number(btn.dataset.thCard)===id)
    for(const btn of months){
      const at=Number(btn.dataset.thMonth), flag=btn.querySelector('.th-target')
      btn.classList.toggle('th-drop',at===stall(id))
      const dir=at===target(g,id,-1)?'↺':at===target(g,id,1)?'↻':''
      btn.classList.toggle('th-destination',!!dir)
      flag.textContent=dir
    }
    if(update) el.querySelector('.th-actions').innerHTML=directions(g,id,ctx)
  }
  if(ctx.active&&!g.over){
    for(const btn of cards) btn.onclick=()=>select(Number(btn.dataset.thCard))
    select(Number(el.querySelector('.th-pick[aria-pressed=true]').dataset.thCard),false)
  }
}
