import {score} from '../cards/model.js'
import {funds,matchOver,eliminated} from './engine.js'
import {won,moneySummary} from './rules.js'

const $=id=>document.getElementById(id)
export const signed=n=>(n>0?'+':'')+n
export const signedWon=n=>(n>0?'+':'')+won(n)

let detailContent=''
export function showDetails(i,guide,{state,seat,displayName,visible,showTurn,collected,stats}){
  const s=visible()?score(state.won[i],state):null
  const sold=state.sales.find(item=>item.i===i)
  const payers=state.rules.allPay?3:2
  const cards=state.rules.display===2&&!state.result?'종료 후 공개합니다.':collected(state.won[i],true)||'아직 가져온 패가 없어요.'
  const shown=state.shown[i]
  const cash=funds(state,i)
  const panel=$('detail')
  if(!panel.open){
    detailContent=''
    panel.dataset.player=i
    panel.innerHTML=`<form method="dialog"><h2><span></span><button>닫기</button></h2><strong id="detailTurn"></strong></form>
      ${i===seat?'<button class="editName">내 이름 설정</button>':''}<div id="detailBody"></div>`
  }
  panel.querySelector('h2 span').textContent=displayName(i)+(visible()?' · '+s.base+'점':'')
  $('detailTurn').textContent=guide?'내 차례 · '+guide:showTurn()?displayName(state.turn)+(state.phase==='join'?' 참가 선택 중':' 차례'):''
  const body=`<p>${sold||eliminated(state,i)?'관전 중':'손패 '+state.counts[i]+'장'}${state.go[i]?' · '+state.go[i]+'고':''}${state.shakes[i]?' · 흔들기 '+state.shakes[i]+'회':''}</p>
    ${state.rules.cup===3 && state.won[i].includes(32) && (i===seat || state.rules.display!==2 || state.result)?
      `<p>국진 · ${state.cup===1?'쌍피로 내렸습니다.':state.result?'열끗':'열끗으로 보관 중입니다. 내 차례에 한 번만 쌍피로 내릴 수 있습니다.'}</p>`:''}
    <p><strong>잔액 ${won(cash.balance)}</strong> · 이번 판 ${signedWon(cash.change)}
      <br>누적 손익 ${signedWon(cash.total)}${visible()?' ('+signed(state.balance[i])+'점)':''}
      ${cash.refills?`<br>누적 리필 ${cash.refills}회 · ${won(cash.refills*state.rules.startMoney)}`:''}</p>
    ${sold?`<p>${!sold.forced?'죽기를 선택해 광팔이 없이 관전합니다.':sold.price?
      `자동으로 빠짐 · 광팔이 ${sold.price}점 × ${payers}명 = +${sold.price*payers}점`:'자동으로 빠졌지만 판매할 패가 없습니다.'}</p>
      ${sold.shown.length?`<p>${state.rules.reveal?'손패 전체':'판매패'}</p>${collected(sold.shown,true)}`:''}`:
    `<p>${stats(s)}</p><h3>${visible()?s.bonuses.join(' · '):''}</h3>
    ${cards}${shown.length?'<p>공개한 패</p>'+collected(shown,true):''}`}
    <p>${moneySummary(state.rules)}</p>`
  if(detailContent!==body){
    $('detailBody').innerHTML=body
    detailContent=body
  }
  if(!panel.open) panel.showModal()
}
export function settlement(g,seat,htmlName,message){
  delete $('detail').dataset.player
  const r=g.result
  const over=matchOver(g)
  const order=g.balance.map((_,i)=>i)
  if(over) order.sort((a,b)=>g.balance[b]-g.balance[a])
  const notices=[]
  for(const i of order){
    const cash=funds(g,i)
    if(cash.added) notices.push(`${htmlName(i)} · 리필 ${cash.added}회 (+${won(cash.added*g.rules.startMoney)})`)
    if(cash.balance<=0 && !eliminated(g,i)) notices.push(htmlName(i)+' · 파산'+(over?'':g.rules.bankruptcy===2?' → 다음 판부터 관전':' → 계속 진행'))
  }
  if(over) notices.push(g.rules.bankruptcy===2 && g.counts.length>2?'참가자가 3명 미만이라 게임이 끝났습니다.':'파산자가 나와 게임이 끝났습니다.')
  const factors=[]
  if(g.carry>1) factors.push('나가리 ×'+g.carry)
  if(r.goFactor>1) factors.push('고 ×'+r.goFactor)
  if(g.shakes[r.winner]) factors.push('흔들기 ×'+2**g.shakes[r.winner])
  if(r.winner>=0 && g.rules.animals && score(g.won[r.winner],g).animal>=7) factors.push('멍따 ×2')
  if(g.rules.cap) factors.push('최대 '+g.rules.cap+'배')
  $('detail').innerHTML=`<form method="dialog"><h2>${over?'최종 순위':'이번 판 정산'}<button>닫기</button></h2></form>
    <h3>${message}</h3><p>${moneySummary(g.rules)}</p>
    ${notices.length?`<p class="bankruptcyNotice">${notices.join('<br>')}</p>`:''}
    <table class="balances">
      <thead><tr><th>이름</th><th>이번 판</th><th>잔액</th></tr></thead>
      <tbody>${order.map(i=>{
        const value=g.balance[i]
        const rank=over?1+g.balance.filter(v=>v>value).length:0
        const cash=funds(g,i)
        return `<tr class="${i===seat?'self':''}">
          <th scope="row">${over?rank+'위 ':''}${htmlName(i)}<small>${eliminated(g,i)?'관전 · ':''}누적 ${signed(value)}점</small></th>
          <td class="${cash.change>0?'gain':cash.change<0?'loss':''}">${signedWon(cash.change)}<small>${signed(cash.points)}점</small></td>
          <td>${won(cash.balance)}<small>누적 ${signedWon(cash.total)}</small>${cash.refills?`<small>총 리필 ${cash.refills}회</small>`:''}</td>
        </tr>`
      }).join('')}</tbody>
    </table>
    <p>광팔이와 첫뻑을 포함한 금액입니다.</p>
    ${r.rows.length?'<h3>승자에게 지급한 금액</h3>':''}<p>${factors.join(' · ')}</p>
    ${r.rows.map(row=>`<p>${htmlName(row.payer)} → ${htmlName(r.winner)}　
      ${r.base}점 × ${row.factor} = ${r.base*row.factor}점 · ${won(r.base*row.factor*g.rules.pointValue)}
      ${row.pi?'피박 ':''}${row.light?'광박 ':''}${row.i!==row.payer?'고박 대납':''}</p>`).join('')}`
  $('detail').showModal()
}
