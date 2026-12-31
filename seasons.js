import {month,label,kind,flowers} from './game.js'

export const help=`
<p>계절마다 땅을 모아 가장 높은 점수를 얻으세요. 한 달에 피 한 장을 깔고 남은 36장으로 시작합니다.</p>
<h3>놓고, 가져오기</h3>
<p>손패를 누르면 그 달에 내 표식이 놓입니다. 이어서 공개된 패 한 장을 고르거나 뒤집힌 더미에서 한 장 뽑으세요. 더미가 비면 공개 패만 가져갑니다. 모두 소진하면 손패만 냅니다.</p>
<h3>땅의 주인</h3>
<p>같은 달에 내 표식이 두 개면 점령합니다. 세 사람이 하나씩 놓으면 가장 먼저 놓은 사람이 차지합니다. 이미 점령된 달에도 마지막 한 장을 놓을 수 있습니다.</p>
<h3>점수</h3>
<p>한 달당 3점, 광이 있는 1·3·8·11·12월은 4점입니다. 한 계절에서 두 달을 차지하면 2점, 세 달을 독점하면 대신 7점을 더 받습니다. 네 계절에 모두 땅이 있으면 5점을 더합니다. 마지막 손패까지 내면 끝납니다.</p>`

export const seasonNames=['봄','여름','가을','겨울']
export function dealTerritory(n){
  const deck=Array.from({length:48},(_,i)=>i).filter(id=>id%4!==3)
  const random=crypto.getRandomValues(new Uint32Array(deck.length))
  for(let i=deck.length-1;i>0;i--){
    const j=random[i]%(i+1)
    ;[deck[i],deck[j]]=[deck[j],deck[i]]
  }
  return {turn:0,over:false,hands:Array.from({length:n},()=>deck.splice(-3)),deck}
}

export function create(n){
  const g=dealTerritory(n)
  return {...g,market:g.deck.splice(-4),land:Array.from({length:12},()=>[]),draft:false,last:null}
}

export const isInt=(n,low,high)=>Number.isInteger(n)&&n>=low&&n<=high
export const listOf=(v,max,f)=>Array.isArray(v)&&v.length<=max&&v.every(f)
export const isCard=id=>isInt(id,0,47)
export function validBase(g){
  const handCard=id=>id===-1||isCard(id)
  return g!=null&&listOf(g.hands,4,h=>listOf(h,3,handCard))&&g.hands.length>=2&&
    listOf(g.deck,30,handCard)&&isInt(g.turn,0,g.hands.length-1)&&typeof g.over==='boolean'
}
export function validView(g){
  if(!validBase(g)) return false
  const seat=i=>isInt(i,0,g.hands.length-1)
  return listOf(g.market,4,isCard)&&listOf(g.land,12,t=>listOf(t,3,seat))&&g.land.length===12&&
    typeof g.draft==='boolean'&&(!g.last||(seat(g.last.player)&&isCard(g.last.id)))
}

// A third different token settles a three-way tie in favour of the pioneer.
export function owner(tokens){
  return tokens.find((p,i)=>tokens.indexOf(p)!==i)??(tokens.length===3?tokens[0]:-1)
}
export function holdings(owners,p){
  const counts=[0,0,0,0]
  owners.forEach((i,m)=>{if(i===p) counts[Math.floor(m/3)]++})
  return counts
}
export const premium=c=>c.reduce((v,n)=>v+[0,0,2,7][n],0)+(c.every(Boolean)?5:0)
const price=m=>kind(m*4)==='광'?4:3
export function scores(g){
  const owners=g.land.map(owner)
  return g.hands.map((_,p)=>premium(holdings(owners,p))+owners.reduce((v,i,m)=>v+(i===p?price(m):0),0))
}
export function badge(g,p){
  return holdings(g.land.map(owner),p).filter(n=>n===3).length>=2
}
export function act(g,a){
  if(g.over||!a) return false
  const hand=g.hands[g.turn]
  if(g.draft){
    if(a.draw===-1&&g.deck.length) hand.push(g.deck.pop())
    else {
      const i=g.market.indexOf(a.draw)
      if(i<0) return false
      hand.push(g.market[i])
      if(g.deck.length) g.market[i]=g.deck.pop()
      else g.market.splice(i,1)
    }
    g.draft=false
  }else{
    const i=hand.indexOf(a.place)
    if(i<0||!isCard(a.place)) return false
    g.land[month(a.place)-1].push(g.turn)
    hand.splice(i,1)
    g.last={player:g.turn,id:a.place}
    if(g.deck.length||g.market.length){
      g.draft=true
      return true
    }
  }
  g.over=g.hands.every(h=>!h.length)
  if(!g.over) do {g.turn=(g.turn+1)%g.hands.length} while(!g.hands[g.turn].length)
  return true
}

// Look at public tokens and our own hand only. Value both claiming a region
// and preventing another player from completing a season.
export function bot(g){
  const hand=g.hands[g.turn],owners=g.land.map(owner)
  function value(id){
    const m=month(id)-1,tokens=g.land[m]
    if(owners[m]!==-1) return 0
    const first=tokens[0],claimed=owner([...tokens,g.turn])
    if(claimed!==-1&&claimed!==g.turn) return -1
    const strength=p=>{
      const c=holdings(owners,p)
      const before=premium(c)
      c[Math.floor(m/3)]++
      return price(m)+premium(c)-before
    }
    const pair=hand.some(c=>month(c)===m+1&&(g.draft||c!==id))
    return strength(g.turn)*(claimed===g.turn?2:pair?1.4:1)+
      (first!=null&&first!==g.turn?strength(first)*.55:0)
  }
  const options=g.draft?g.market:hand
  const best=options.reduce((b,c)=>value(c)>value(b)?c:b)
  return g.draft?{draw:g.deck.length&&value(best)<3?-1:best}:{place:best}
}

// A miniature folding screen behind the twelve months.
function panel(s){
  const sprig=[['#f29499','#fbd7c2'],['#2a9983','#c6eaac'],['#c64222','#ffb536'],['#89a6b6','#fffcf0']][s]
  const buds=[[24,13,6],[44,18,8],[55,34,5],[70,11,6],[11,30,8],[92,17,6],[80,32,4]]
  return `<svg class="ss-landscape" viewBox="0 0 440 160" preserveAspectRatio="none" aria-hidden="true">
    <circle cx="363" cy="45" r="32" fill="#fff5c8" opacity=".82"/>
    <path d="M0 78L54 38 128 89 225 55 237 57 277 40 305 42 335 23 386 62 420 45 440 65V160H0Z" fill="#273f51" opacity=".15"/>
    <path d="M0 97L36 84 68 96 105 80 143 97 178 93 243 121 345 75 363 80 428 36 440 46V160H0Z" fill="#193a38" opacity=".26"/>
    <path d="M0 118Q62 149 126 129T276 128T440 107V160H0Z" fill="#1d3529" opacity=".38"/>
    <path d="M0 8L39 23 81 17 105 21M44 23L68 40" fill="none" stroke="#342c2c" stroke-width="3"/>
    ${buds.map(([x,y,r],k)=>`<g transform="translate(${x} ${y})" fill="${sprig[k%2]}">${[0,72,144,216,288].map(a=>`<ellipse rx="${r*.55}" ry="${r*.8}" cy="-${r*.68}" transform="rotate(${a})"/>`).join('')}<circle r="2.5" fill="#ffe290"/></g>`).join('')}
    <path d="M304 27q7 -2 10 4q5 -6 12 -5M332 18q5 -1 7 3q3 -5 8 -4" stroke="#352f30" fill="none" stroke-width="2"/>
  </svg>`
}
export function render(g,ctx){
  const {me,name,colors,card,play,active}=ctx
  const owners=g.land.map(owner),own=holdings(owners,me)
  const tile=m=>{
    const seat=owners[m],last=g.last&&month(g.last.id)===m+1
    const token=i=>{
      const p=g.land[m][i]
      return p==null?'<i></i>':`<i style="background:${colors[p]}" title="${name(p)}">${p+1}</i>`
    }
    const current=seat!==-1?name(seat):g.land[m].length?'경합':'빈 땅'
    return `<div class="ss-lot ${last?'ss-last':''} ${seat!==-1?'ss-held':''}" style="--owner:${colors[seat]||'#ffffff35'}">
      <div class="ss-scene"><span>${card(m*4+3)}</span><b>${m+1}월</b>${price(m)===4?'<u>光</u>':''}</div>
      <div class="ss-tokens">${[0,1,2].map(token).join('')}</div>
      <div class="ss-owner" title="${current}">${current}</div>
    </div>`
  }
  const zone=(title,items,draft)=>{
    const enabled=active&&!g.over&&draft===g.draft
    return `<div class="ss-zone ${enabled?'ss-ready':''}"><div class="ss-title">${title}</div>
      <div class="ss-row">${items.map(id=>`<button ${enabled?play(draft?{draw:id}:{place:id}):'disabled'} aria-label="${label(id)} ${draft?'가져오기':'놓기'}">${card(id)}
        <span>${flowers[month(id)-1]}</span></button>`).join('')||'<small>남은 패 없음</small>'}
      ${draft&&g.deck.length?`<button class="ss-back" ${enabled?play({draw:-1}):'disabled'}>더미<br>${g.deck.length}장</button>`:''}</div></div>`
  }
  const last=g.last
  return `<div class="ss-game">
    <div class="ss-status" role="status"><strong>${g.over?'영토 결정 완료':active?g.draft?'가져올 패를 고르세요':'놓을 손패를 고르세요':name(g.turn)+' 차례'}</strong>
      <span>${last?name(last.player)+' · '+label(last.id)+' 배치':'두 표식을 모으면 한 달을 차지해요'}</span></div>
    <div class="ss-field">${seasonNames.map((s,i)=>`<div class="ss-pane">${panel(i)}
      <div class="ss-head"><b>${s}</b><span>내 땅 ${own[i]}/3${own[i]>=2?' · +'+(own[i]===2?2:7)+'점':''}</span></div>
      <div class="ss-lots">${[0,1,2].map(m=>tile(i*3+m)).join('')}</div></div>`).join('')}</div>
    ${g.over?'':`<div class="ss-tray">${zone('내 손패',g.hands[me].filter(isCard),false)}${zone('공개 패',g.market,true)}</div>`}
    <div class="ss-note">한 달 3점 · 光 4점 &nbsp; | &nbsp; 두 달 +2 · 독점 +7 · 사계 +5</div>
  </div>`
}
