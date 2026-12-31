import {month,kind,label,flowers} from './game.js'
import {seasonNames,dealTerritory,holdings,premium,isCard,isInt,listOf,validBase} from './seasons.js'

export const help=`
<p>각자 말을 움직여 열두 달을 차지하세요. 원의 숫자 말은 플레이어 순서, 칸의 테두리는 땅 주인의 색입니다. 칸을 누르면 그 달의 패와 주인을 확인할 수 있습니다.</p>
<h3>한 번에 한 장</h3>
<p>각 달에 피 한 장씩 놓고 시작합니다. 손패 밑의 왼쪽(반시계)이나 오른쪽(시계) 버튼을 누르면 그 패를 해당 월에 내려놓고 내 말을 움직입니다. 피·쌍피 1칸, 띠 2칸, 열끗 3칸, 광 4칸입니다. 버튼은 도착할 달과 내 점수 변화를 보여줍니다.</p>
<h3>점령과 침공</h3>
<p>도착한 칸의 패를 전부 얻습니다. 한 달의 패를 두 장 이상 모으면 그 달을 점령합니다. 적의 땅에 도착하면 그 달의 패 한 장을 더 빼앗습니다. 광부터 가져가며, 주인이 한 장만 남기면 땅을 잃습니다. 2대2 동점이면 기존 주인이 지킵니다.</p>
<h3>거점의 힘</h3>
<p>도착한 땅을 점령하거나 자기 땅에 돌아올 때마다 능력이 발동합니다. 봄은 보급 2점, 여름은 같은 칸과 양옆의 적 말 하나당 2점, 가을은 보유한 그 달의 패 한 장당 1점입니다. 겨울은 방패 하나를 충전해 다음 침공에서 패 한 장을 지킵니다. 방패는 쌓이지 않습니다.</p>
<h3>승리</h3>
<p>패 한 장은 1점, 광은 2점입니다. 영토 한 달당 3점, 같은 계절의 두 달은 추가 2점, 세 달 독점은 대신 추가 7점입니다. 네 계절에 모두 땅이 있으면 5점을 더합니다. 거점에서 얻은 보급 점수는 땅을 잃어도 남습니다. 마지막 손패를 내면 끝납니다.</p>`

export function create(n){
  return {
    ...dealTerritory(n),pos:Array.from({length:n},(_,i)=>Math.floor(i*12/n)),
    piles:Array.from({length:12},(_,m)=>[m*4+3]),won:Array.from({length:n},()=>[]),
    owners:Array(12).fill(-1),shields:Array(12).fill(false),
    raids:Array(n).fill(0),stock:Array(n).fill(0),last:null
  }
}
export const steps=id=>({피:1,쌍:1,띠:2,열:3,광:4}[kind(id)])
const location=(g,id,dir)=>(12+g.pos[g.turn]+dir*steps(id))%12
const ofMonth=(cards,m)=>cards.filter(c=>month(c)===m+1)
const light=id=>kind(id)==='광'
const ability=['보급 +2','근처 적마다 +2','내 패마다 +1','방패 충전']
const distance=(a,b)=>Math.min(Math.abs(a-b),12-Math.abs(a-b))

export function scores(g){
  return g.won.map((cards,i)=>{
    const c=holdings(g.owners,i)
    return cards.length+cards.filter(light).length+3*c.reduce((a,b)=>a+b,0)+premium(c)+g.stock[i]
  })
}
export const badge=(g,p)=>g.raids[p]>0
export function validView(g){
  if(!validBase(g)) return false
  const n=g.hands.length,seat=p=>isInt(p,0,n-1),m=v=>isInt(v,0,11),cards=h=>listOf(h,48,isCard)
  const exact=(list,size,fn)=>listOf(list,size,fn)&&list.length===size
  const v=g.last
  return exact(g.piles,12,p=>listOf(p,4,isCard))&&exact(g.won,n,cards)&&
    exact(g.pos,n,m)&&exact(g.owners,12,i=>i===-1||seat(i))&&
    exact(g.shields,12,x=>typeof x==='boolean')&&
    exact(g.raids,n,x=>isInt(x,0,36))&&exact(g.stock,n,x=>isInt(x,0,216))&&
    (v===null||(seat(v.p)&&isCard(v.id)&&m(v.to)&&[undefined,1,-1].includes(v.dir)&&isInt(v.count,0,4)&&isInt(v.bonus,0,6)&&
      ['taken','blocked','none'].includes(v.raid)&&typeof v.claim==='boolean'))
}

export function act(g,a){
  if(g.over||!isCard(a?.id)||![1,-1].includes(a.dir)) return false
  const p=g.turn,hand=g.hands[p],index=hand.indexOf(a.id)
  if(index<0) return false
  const to=location(g,a.id,a.dir),old=g.owners[to],season=Math.floor(to/3)
  g.piles[month(a.id)-1].push(...hand.splice(index,1))
  g.pos[p]=to
  const loot=g.piles[to].splice(0)
  let raid='none',bonus=0
  if(old!==-1&&old!==p){
    if(g.shields[to]){
      raid='blocked'
      g.shields[to]=false
    }else{
      const rival=g.won[old],targets=ofMonth(rival,to)
      const stolen=targets.find(light)??targets[0]
      loot.push(...rival.splice(rival.indexOf(stolen),1))
      g.raids[p]++
      raid='taken'
      if(targets.length===2) g.owners[to]=-1
    }
  }
  g.won[p].push(...loot)
  const count=ofMonth(g.won[p],to).length
  if(count>=2&&g.owners[to]===-1) g.owners[to]=p
  if(g.owners[to]===p){
    if(season===0) bonus=2
    if(season===1) bonus=2*g.pos.filter((m,i)=>i!==p&&distance(m,to)<=1).length
    if(season===2) bonus=count
    if(season===3) g.shields[to]=true
    g.stock[p]+=bonus
  }
  g.last={p,to,dir:a.dir,id:a.id,count:loot.length,bonus,raid,claim:old!==p&&g.owners[to]===p}
  if(g.deck.length) hand.push(g.deck.pop())
  g.over=g.hands.every(h=>!h.length)
  if(!g.over) g.turn=(p+1)%g.hands.length
  return true
}

// Neither the preview nor the computer looks at the next draw.
function preview(g,action){
  const next=structuredClone(g),before=scores(g)
  act(next,action)
  const delta=scores(next).map((s,i)=>s-before[i])
  return {next,delta,to:next.last.to}
}
export function bot(g){
  const p=g.turn
  let best=-Infinity,choice
  for(const id of g.hands[p]) for(const dir of [-1,1]){
    const action={id,dir}
    const {next,delta,to}=preview(g,action)
    const rivalLoss=delta.reduce((sum,d,i)=>i===p?sum:sum-d,0)
    const follow=g.hands[p].filter(card=>card!==id).flatMap(card=>[-1,1].map(d=>{
      const m=(to+12+steps(card)*d)%12
      return next.piles[m].length+(next.owners[m]!==-1&&next.owners[m]!==p?2:0)
    }))
    const danger=next.pos.some((m,i)=>i!==p&&distance(m,to)<=2&&m!==to)
    const v=delta[p]+rivalLoss/(g.hands.length-1)+Math.max(0,...follow)*.35+
      (next.shields[to] ? .6 : 0)-(danger&&next.owners[to]===p ? .45 : 0)
    if(v>best){best=v;choice=action}
  }
  return choice
}

const palace=`<svg class="mn-palace" viewBox="0 0 360 360" aria-hidden="true">
  <defs>
    <radialGradient id="mn-sun"><stop offset=".4" stop-color="#ffe3a9" stop-opacity=".94"/><stop offset="1" stop-color="#ffc37f" stop-opacity="0"/></radialGradient>
    <linearGradient id="mn-sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#152437"/><stop offset=".58" stop-color="#56759c"/><stop offset="1" stop-color="#000e25"/></linearGradient>
    <clipPath id="mn-disc"><circle cx="180" cy="180" r="177"/></clipPath>
  </defs>
  <g clip-path="url(#mn-disc)">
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
    <circle cx="180" cy="180" r="146" stroke="#ffdeb3" stroke-dasharray="2 9.4668" fill="none" stroke-width="1.25" opacity=".8"/>
    <circle cx="180" cy="180" r="121" stroke="#f8c177" opacity=".48" fill="none"/>
  </g>
</svg>`

const shield='<svg class="mn-shield" viewBox="0 0 14 16" aria-label="방패"><path d="M7 1L13 4V9Q12 13 7 15Q2 13 1 9V4Z" stroke="#eeffff" stroke-width="1" fill="#189abe"/></svg>'
const piece=(p,colors)=>`<i class="mn-pawn" style="--pawn:${colors[p]}">${p+1}</i>`
function tile(g,ctx,m){
  const angle=m*Math.PI/6
  const {colors,name,me}=ctx
  const owner=g.owners[m],pile=g.piles[m],bright=pile.some(light)
  const x=50+41*Math.sin(angle),y=50-41*Math.cos(angle)
  const pawns=g.pos.map((v,i)=>v===m?piece(i,colors):'').join('')
  const title=`${m+1}월 · 바닥 ${pile.length}장 · ${owner!==-1?name(owner)+' 점령':'미점령'}`
  return `<button type="button" data-mn-month="${m}" aria-label="${title}" title="${title}"
      class="mn-tile ${g.pos[me]===m?'mn-mine':''} ${g.last?.to===m?'mn-arrived':''}"
      style="left:${x}%;top:${y}%;--territory:${colors[owner]||'#e6daa54d'}">
      <span class="mn-riders">${pawns}</span>
      <b>${m+1}월${g.shields[m]?shield:''}</b>
      <span class="mn-count ${bright?'mn-light':''}">${bright?'光 ':''}${pile.length}장</span>
      <span class="mn-marks">${g.won.flatMap((cards,i)=>ofMonth(cards,m).map(()=>`<i style="background:${colors[i]}"></i>`)).join('')}</span>
    </button>`
}
function latest(g,ctx){
  const last=g.last
  if(!last) return '손패 아래 화살표를 누르면 내 말이 움직여요.'
  const {p,id,to,count,bonus,raid,claim}=last
  const action=raid==='blocked'?'방패로 방어':raid==='taken'?'침공 성공':''
  const from=(to-last.dir*steps(id)+12)%12
  const route=last.dir===1||last.dir===-1?`${from+1}월 ${last.dir===1?'↻':'↺'} ${to+1}월 (${steps(id)}칸)`:`${to+1}월`
  return [ctx.name(p),route,count+'장 획득',action,claim?'점령':'',bonus?'보급 +'+bonus:''].filter(Boolean).join(' · ')
}
function choices(g,ctx){
  const {active,me,card,play}=ctx
  return g.hands[me].filter(isCard).map(id=>{
    const option=dir=>{
      const action={id,dir}
      const {delta,to}=preview(g,action)
      const target=(to+1)+'월'
      return `<button ${play(action)} data-mn-to="${to}" aria-label="${label(id)} ${dir===1?'시계':'반시계'} 방향 ${target}로 이동, ${delta[me]}점 획득">
        <b>${dir===-1?'↶ ':''}${target}${dir===1?' ↷':''}</b><small>+${delta[me]}점</small>
      </button>`
    }
    return `<div class="mn-option"><div class="mn-face">${card(id)}</div>
      <div class="mn-steps">${month(id)}월 · ${steps(id)}칸</div>
      ${active?`<div class="mn-pick">${option(-1)}${option(1)}</div>`:''}</div>`
  }).join('')
}
export function render(g,ctx){
  const {name,active,me,colors}=ctx
  const counts=holdings(g.owners,me)
  const where=g.pos[me]
  return `<div class="mn-game">
    <div class="mn-orbit">${palace}
      <div class="mn-center"><strong>${g.over?'대전 종료':active?'내 차례':name(g.turn)+' 차례'}</strong>
        <span>${piece(me,colors)} 내 말 · ${where+1}월</span>
      </div>
      ${g.piles.map((_,m)=>tile(g,ctx,m)).join('')}
      <div class="mn-inspect" hidden></div>
    </div>
    <div class="mn-console">
      <div class="mn-supply"><strong>내 영토 ${counts.reduce((a,b)=>a+b,0)}곳</strong><span>수집 ${g.won[me].length}장 · 보급 ${g.stock[me]}점</span></div>
      <div class="mn-seasons">${counts.map((n,i)=>`<div ${n?'class="mn-ruled"':''}><b>${seasonNames[i]} ${n}/3</b><small>${ability[i]}</small></div>`).join('')}</div>
      <div class="mn-log" role="status">${latest(g,ctx)}</div>
      ${g.over?'':`<div class="mn-prompt">${active?'이동할 달을 고르세요':'상대가 이동할 차례입니다'} <small>더미 ${g.deck.length}장</small></div>
      <div class="mn-hand">${choices(g,ctx)}</div>`}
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
  for(const el of root.querySelectorAll('[data-mn-to]')){
    const dest=tiles[+el.dataset.mnTo]
    el.onmouseenter=el.onfocus=()=>dest.classList.add('mn-target')
    el.onmouseleave=el.onblur=()=>dest.classList.remove('mn-target')
  }
}
