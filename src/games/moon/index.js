import {month,label,flowers} from '../../cards/model.js'
import {seasonNames,isCard,holdings} from '../../arcade/territory.js'
import {perimeterPosition} from '../../arcade/board.js'
import {steps,ofMonth,light,ability,preview} from './engine.js'
export {create,act,bot,scores,badge,validView} from './engine.js'

export const help=`
<p>각자 말을 움직여 열두 달을 차지하세요. 원의 숫자 말은 플레이어 순서, 칸의 테두리는 땅 주인의 색입니다. 칸을 누르면 그 달의 패와 주인을 확인할 수 있습니다.</p>
<h3>한 번에 한 장</h3>
<p>각 달에 피 한 장씩 놓고 시작합니다. 손패를 누르면 그 패를 놓을 달과 양쪽 이동 경로가 보입니다. 노란색은 반시계, 파란색은 시계 방향입니다. 아래에서 방향을 누르면 패를 먼저 놓고 내 말을 움직입니다. 패를 놓은 달에 도착하면 방금 낸 패도 가져옵니다.</p>
<p>피·쌍피 1칸, 띠 2칸, 열끗 3칸, 광 4칸입니다. 칸의 숫자는 현재 바닥패 수이고, 방향 버튼은 이동 후 얻을 패와 점수를 보여줍니다.</p>
<h3>점령과 침공</h3>
<p>도착한 칸의 패를 전부 얻습니다. 한 달의 패를 두 장 이상 모으면 그 달을 점령합니다. 적의 땅에 도착하면 그 달의 패 한 장을 더 빼앗습니다. 광부터 가져가며, 주인이 한 장만 남기면 땅을 잃습니다. 2대2 동점이면 기존 주인이 지킵니다.</p>
<h3>거점의 힘</h3>
<p>도착한 땅을 점령하거나 자기 땅에 돌아올 때마다 능력이 발동합니다. 봄은 보급 2점, 여름은 같은 칸과 양옆의 적 말 하나당 2점, 가을은 보유한 그 달의 패 한 장당 1점입니다. 겨울은 방패 하나를 충전해 다음 침공에서 패 한 장을 지킵니다. 방패는 쌓이지 않습니다.</p>
<h3>승리</h3>
<p>패 한 장은 1점, 광은 2점입니다. 영토 한 달당 3점, 같은 계절의 두 달은 추가 2점, 세 달 독점은 대신 추가 7점입니다. 네 계절에 모두 땅이 있으면 5점을 더합니다. 거점에서 얻은 보급 점수는 땅을 잃어도 남습니다. 마지막 손패를 내면 끝납니다.</p>`

const palace=`<svg class="mn-palace" viewBox="0 0 360 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
    <radialGradient id="mn-sun"><stop offset=".4" stop-color="#ffe3a9" stop-opacity=".94"/><stop offset="1" stop-color="#ffc37f" stop-opacity="0"/></radialGradient>
    <linearGradient id="mn-sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#152437"/><stop offset=".58" stop-color="#56759c"/><stop offset="1" stop-color="#000e25"/></linearGradient>
  </defs>
  <g>
    <path fill="url(#mn-sky)" d="M0 0H360V360H0Z"/>
    <circle cx="183" cy="135" r="118" fill="url(#mn-sun)"/>
    <circle cx="183" cy="135" r="56" fill="#fff1c1"/>
    <path fill="#b4cce4" opacity=".55" d="M4 92L117 93L151 96H87L68 100H0M209 113L299 110L278 105H360V122H270L295 116Z"/>
    <path fill="#6c8499" d="M5 122L54 148L93 126L139 157L159 152L220 177L257 142L284 148L334 114L363 174V290H0"/>
    <path fill="#305073" d="M0 158L57 176L100 156L179 193L226 185L299 139L361 174V260H0"/>
    <path fill="#1b3552" d="M0 143L119 192L174 222L275 178L323 187L360 174V260H0"/>
    <g fill="#142338" stroke="#142338" stroke-linecap="round"><path d="M143 171Q162 175 180 150Q197 175 217 171L211 177H149Z"/>
      <path d="M135 184Q152 188 166 173H194Q209 188 225 184L218 190H142Z"/>
      <path d="M150 190H211V214H150Z"/>
      <path stroke-width="2" d="M180 139V155M172 147Q181 151 188 147"/>
      <path stroke-width="4" d="M145 210H216M141 214H220M134 217H227"/>
    </g>
    ${[156,166,176,186,196,206].map(x=>`<rect x="${x-2}" y="193" width="5" height="12" fill="#fec477"/>`).join('')}
    <path fill="#101e34" d="M0 186Q97 207 122 207L189 219L225 211L259 214L339 161L360 172V363H0Z"/>
    <path d="M93 129q6 0 10 6q4 -7 13 -8M112 117q5 0 7 4q5 -5 10 -5M97 113q3 0 5 3q3 -4 6 -4" stroke="#19324d" fill="none" stroke-width="2"/>
    ${Array.from({length:32},(_,i)=>`<circle cx="${63+i*83%231}" cy="${34+i*37%90}" r="${i%3===0?1:0.5}" fill="#fff6bf"/>`).join('')}
  </g>
</svg>`

const shield='<svg class="mn-shield" viewBox="0 0 14 16" aria-label="방패"><path d="M7 1L13 4V9Q12 13 7 15Q2 13 1 9V4Z" stroke="#eeffff" stroke-width="1" fill="#189abe"/></svg>'
const piece=(p,colors)=>`<i class="mn-pawn" style="--pawn:${colors[p]}">${p+1}</i>`
function tile(g,ctx,m){
  const {colors,name,me}=ctx
  const owner=g.owners[m],pile=g.piles[m],bright=pile.some(light)
  const pawns=g.pos.map((v,i)=>v===m?piece(i,colors):'').join('')
  const title=`${m+1}월 · 바닥 ${pile.length}장 · ${owner!==-1?name(owner)+' 점령':'미점령'}${g.shields[m]?' · 방패':''}`
  return `<button type="button" data-mn-month="${m}" aria-label="${title}" title="${title}"
      class="mn-tile ${g.pos[me]===m?'mn-mine':''} ${g.last?.to===m?'mn-arrived':''} ${owner!==-1?'mn-owned':''}"
      style="${perimeterPosition(m)};--territory:${colors[owner]||'#e6daa54d'}">
      <span class="mn-riders">${pawns}</span>
      <span class="mn-stack" aria-hidden="true">${pile.length?ctx.card(pile.at(-1)):''}</span>
      <span class="mn-caption"><b>${m+1}월${g.shields[m]?shield:''}</b>
        <span class="mn-count ${bright?'mn-light':''}">${bright?'光 ':''}${pile.length}장</span></span>
      <span class="mn-drop">+1장</span><span class="mn-goal"></span>
      <span class="mn-marks">${g.won.flatMap((cards,i)=>ofMonth(cards,m).map(()=>`<i style="background:${colors[i]}"></i>`)).join('')}</span>
    </button>`
}
function latest(g,ctx){
  const last=g.last
  if(!last) return '패를 놓은 달에 도착하면 방금 낸 패도 얻어요.'
  const {p,id,to,count,bonus,raid,claim}=last
  const action=raid==='blocked'?'방패로 방어':raid==='taken'?'침공 성공':''
  const from=(to-last.dir*steps(id)+12)%12
  const route=last.dir===1||last.dir===-1?`${from+1}월 ${last.dir===1?'↻':'↺'} ${to+1}월 (${steps(id)}칸)`:`${to+1}월`
  return [ctx.name(p),month(id)+'월에 놓기',route,count+'장 획득',action,claim?'점령':'',bonus?'보급 +'+bonus:'',g.shields[to]?'방패 충전':''].filter(Boolean).join(' · ')
}
function routes(g,ctx,id){
  return [-1,1].map(dir=>{
    const action={id,dir}
    const {next,delta,to}=preview(g,action)
    const {count,raid,claim,bonus}=next.last
    const gain=delta[ctx.me]
    const cards=next.won[ctx.me].slice(g.won[ctx.me].length)
    const cardPoints=count+cards.filter(light).length
    const extra=gain-cardPoints-(claim?3:0)-bonus
    const detail=[
      raid==='blocked'?'방패 방어':raid==='taken'?'침공':'',
      count?(month(id)===to+1?'낸 패 포함 ':'')+count+'장 '+cardPoints+'점':raid==='none'?'빈칸':'',
      claim?'점령 3점':'',bonus?'보급 '+bonus+'점':'',extra?'영토 조합 '+extra+'점':'',
      next.shields[to]?'방패 충전':''
    ].filter(Boolean).join(' · ')
    const direction=dir===1?'↻ 시계':'↺ 반시계'
    return `<button ${ctx.play(action)} data-mn-to="${to}" data-dir="${dir}" data-gain="${gain}"
        aria-label="${label(id)} 놓기, ${direction} 방향 ${to+1}월로 이동, +${gain}점, ${detail}">
      <span>${direction}</span><b>${to+1}월 <em>+${gain}점</em></b><small>${detail}</small>
    </button>`
  }).join('')
}
export function render(g,ctx){
  const {name,active,me,colors}=ctx
  const counts=holdings(g.owners,me)
  const where=g.pos[me]
  const hand=g.hands[me].filter(isCard)
  return `<div class="mn-game arArena">
    <div class="arDial"><div class="mn-orbit">${palace}
      <div class="mn-center"><strong>${g.over?'대전 종료':active?'내 차례':name(g.turn)+' 차례'}</strong>
        <span>${piece(me,colors)} 내 말 · ${where+1}월</span>
      </div>
      <div class="mn-path" aria-hidden="true"></div>
      ${g.piles.map((_,m)=>tile(g,ctx,m)).join('')}
      <div class="mn-inspect" hidden></div>
    </div></div>
    <div class="mn-console">
      <div class="mn-supply"><strong>내 영토 ${counts.reduce((a,b)=>a+b,0)}곳</strong><span>수집 ${g.won[me].length}장 · 보급 ${g.stock[me]}점</span></div>
      <div class="mn-seasons">${counts.map((n,i)=>`<div ${n?'class="mn-ruled"':''}><b>${seasonNames[i]} ${n}/3</b><small>${ability[i]}</small></div>`).join('')}</div>
      <div class="mn-log" role="status">${latest(g,ctx)}</div>
      ${g.over?'':`<div class="mn-prompt">${active?'손패를 고르고 방향을 누르세요':'상대가 이동할 차례입니다'} <small>더미 ${g.deck.length}장</small></div>
      <div class="mn-hand">${hand.map((id,i)=>`<button class="mn-option" data-mn-card="${id}"
        aria-label="${label(id)}, ${steps(id)}칸 미리보기" ${active?`aria-pressed="${i===0}"`:'disabled'}>
        <span class="mn-face">${ctx.card(id)}</span>
        <span class="mn-steps">${month(id)}월 · ${steps(id)}칸</span></button>`).join('')}</div>
      <div class="mn-pick" aria-live="polite">${active&&hand.length?routes(g,ctx,hand[0]):''}</div>`}
      <div class="mn-hint">달을 눌러 영토 확인 · 같은 달 두 장으로 점령</div>
    </div>
  </div>`
}
export function bind(root,g,ctx){
  const info=root.querySelector('.mn-inspect')
  const tiles=[...root.querySelectorAll('[data-mn-month]')]
  info.onclick=()=>{info.hidden=true}
  tiles.forEach((el,m)=>{
    el.onclick=()=>{
      if(!info.hidden&&info.dataset.month===String(m)){info.hidden=true;return}
      const owner=g.owners[m]
      info.dataset.month=m
      info.innerHTML=`<button aria-label="영토 정보 닫기">×</button>
        <b>${m+1}월 ${flowers[m]}</b>
        <small>${owner===-1?'미점령':ctx.name(owner)+' 점령'} · ${ability[Math.floor(m/3)]}</small>
        <div class="mn-reveal">${[0,1,2,3].map(offset=>{
          const id=m*4+offset
          const p=g.won.findIndex(h=>h.includes(id))
          return p===-1&&!g.piles[m].includes(id)?'':`<div>${ctx.card(id)}${p===-1?'바닥':piece(p,ctx.colors)}</div>`
        }).join('')||'공개된 패 없음'}</div>`
      info.hidden=false
    }
  })
  if(!ctx.active||g.over) return
  const picks=root.querySelector('.mn-pick')
  const hand=root.querySelectorAll('[data-mn-card]')
  if(!hand.length) return
  const path=root.querySelector('.mn-path')
  const from=g.pos[ctx.me]
  function select(id,update=true){
    info.hidden=true
    for(const button of hand) button.setAttribute('aria-pressed',Number(button.dataset.mnCard)===id)
    if(update) picks.innerHTML=routes(g,ctx,id)
    root.querySelector('.mn-center').innerHTML=`<strong>${month(id)}월에 패 놓기</strong>
      <span>${piece(ctx.me,ctx.colors)} ${from+1}월에서 ${steps(id)}칸 이동</span>`
    path.replaceChildren()
    tiles.forEach((tile,m)=>{
      tile.classList.toggle('mn-place',m===month(id)-1)
      tile.classList.remove('mn-target')
      tile.removeAttribute('data-dir')
      tile.querySelector('.mn-goal').textContent=''
    })
    for(const button of picks.children){
      const {mnTo,gain}=button.dataset
      const dir=Number(button.dataset.dir)
      const dest=tiles[mnTo]
      dest.dataset.dir=dir
      dest.querySelector('.mn-goal').textContent=(dir===1?'↻':'↺')+' +'+gain+'점'
      button.onmouseenter=button.onfocus=()=>dest.classList.add('mn-target')
      button.onmouseleave=button.onblur=()=>dest.classList.remove('mn-target')
      // Use the actual perimeter coordinates so turns and the 12 → 1 wrap line up.
      for(let i=0;i<steps(id);i++){
        const start=(from+dir*i+12)%12,end=(start+dir+12)%12
        const a=tiles[start].style,b=tiles[end].style
        const dx=parseFloat(b.left)-parseFloat(a.left),dy=parseFloat(b.top)-parseFloat(a.top)
        const arrow=document.createElement('i')
        arrow.dataset.dir=dir
        const x=parseFloat(a.left)+dx/2
        // Keep the vertical arrows clear of the pawns perched above each tile.
        const crowded=dy&&g.pos.includes(dy>0?end:start)
        arrow.style.left=(crowded?x+(x<50?-6:6):x)+'%'
        arrow.style.top=parseFloat(a.top)+dy/2+'%'
        arrow.style.rotate=Math.atan2(dy,dx)+'rad'
        path.append(arrow)
      }
    }
  }
  for(const button of hand) button.onclick=()=>select(+button.dataset.mnCard)
  select(+hand[0].dataset.mnCard,false)
}
