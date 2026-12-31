import {label} from '../../cards/model.js'
import {mask} from '../../cards/masks.js'
import {heroes,stages,relics} from './data.js'
import {range,progress,active,reversed,targets,illusion,intent,describe,exchangeLimit,cash} from './engine.js'

function handEffect(s,id){
  if(id===4) return '2장 교체'
  if(id===16) return '회피'
  if(id===20&&s.last!=null) return '직전 패<br>복사'
  return describe(s,id).replace(' × ','×').replace('적 패 교체','적패 교체').replace(' · ','<br>')
}

const landscape='<svg class="dg-scene" viewBox="0 0 1200 500" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><circle cx="830" cy="98" r="82" fill="#ffe7ba"/><circle cx="830" cy="98" r="97" fill="none" stroke="#ffe7ba" opacity=".42"/><path fill="#533655" d="M0 132L160 205L197 176L347 262L475 154L513 171L632 104L658 143L792 162L979 100L1006 119L1080 56L1200 96V500H0"/><path fill="#392642" d="M0 88L93 163L175 128L316 250L458 192L516 266L586 231L704 196L798 240L957 135L1028 212L1200 103V500H0"/><path fill="#241a31" d="M0 148L150 220L250 195L398 283L478 261L701 303L835 244L885 261L1077 162L1200 237V500H0"/><path fill="#181424" d="M0 237L260 278L398 352L666 381L854 335L1086 245L1200 274V500H0"/><path stroke="#291830" stroke-width="4" fill="none" d="M783 61q16 0 21 10q6-15 19-16M813 88q9-3 15 5q3-8 12-10M746 91q13-3 19 6q5-8 12-10"/></svg>'
const events=[
  ['수상한 주막','달큰한 냄새가 난다. 60% 확률로 체력 25를 회복하고, 실패하면 6을 잃는다.','술 마시기'],
  ['도깨비의 내기','판돈은 10냥. 60% 확률로 45냥을 돌려받는다.','내기하기'],
  ['산신령의 선물','산신령이 두 손을 내민다. 60% 확률로 희귀 유물을, 그 외에는 10냥을 얻는다.','선물 받기']
]
export const button=(cmd,text,cls='',disabled=false)=>'<button type="button" class="'+cls+'" data-dg="'+cmd+'"'+(disabled?' disabled':'')+'>'+text+'</button>'
const hpBar=(n,total)=>'<div class="dg-meter"><span style="width:'+Math.max(0,n/total*100)+'%"></span></div>'
const journey=n=>'<div class="dg-path" aria-label="'+n+'월">'+range(12).map(i=>'<span class="'+(i+1===n?'dg-now':i+1<n?'dg-done':'')+'">'+(i+1)+'</span>').join('')+'</div>'
const status=s=>'<div class="dg-info"><b>'+heroes[s.hero][0]+'</b> <span>♥ '+s.hp+' / '+s.max+'</span><strong>'+s.coins+'냥</strong>'+button('book','족보 · 유물 '+s.relics.length)+'</div>'
const entries=ids=>ids.map(i=>'<p><b>'+relics[i][0]+'</b>　'+relics[i][1]+'</p>').join('')||'<p>아직 가진 유물이 없습니다.</p>'
const prize=(id,shop,s)=>button((shop?'buy:':'take:')+id,'<small>'+(shop?'35냥':id<6?'일반':id<12?'희귀':'특별')+'</small><b>'+relics[id][0]+'</b><span>'+relics[id][1]+'</span>','dg-prize',shop&&s.coins<35)
const page=(title,caption,body)=>'<div class="dg-page"><h2>'+title+'</h2><p>'+caption+'</p>'+body+'</div>'
const battle=button('battle','다음 전투로','dg-gold')
function welcome(best,saved){
  return '<div class="dg-cover">'+mask(12)+'<div><small>저승으로 가는 열두 고개</small><h2>화투 던전</h2><p>열두 달의 요괴를 물리치고 빼앗긴 수명을 되찾으세요.</p></div></div>'+
    (saved?'<div class="dg-resume">'+button('resume',saved.stage+'월 · '+heroes[saved.hero][0]+' 이어서 하기','dg-gold')+button('discard','여정 포기')+'</div>':'')+
    '<div class="dg-title"><b>떠날 인물 선택</b><small>최고 기록　'+best+' / 12 고개</small></div><div class="dg-heroes">'+heroes.map(([name,hp,desc,level],i)=>
      button('hero:'+i,'<b>'+name+'</b><small>♥ '+hp+'</small><span>'+(best<level?level+'월 보스 처치 후 해금':desc)+'</span>','dg-hero',best<level||!!saved)).join('')+'</div>'
}
function interlude(s){
  const [place,enemy]=stages[s.stage-1]
  const phase=s.phase
  if(phase==='lost'||phase==='won'){
    const won=phase==='won'
    return page(won?'이승으로 돌아오다':'여정이 끝났습니다',won?'저승사자가 약속대로 그대의 이름을 명부에서 지웠다.':place+'에서 발걸음을 멈췄다.',
      mask(s.stage)+'<h3>'+s.wins+'개 고개 돌파 · '+s.points+'점</h3><p>다음 여정에서도 해금한 인물을 선택할 수 있습니다.</p>'+button('restart','다시 도전','dg-gold')+button('exit','게임 목록'))
  }
  if(phase==='start'||phase==='treasure') return page(phase==='start'?'시작 유물 선택':'승리의 선물','이번 여정에 함께할 유물 한 가지를 고르세요.',
    '<div class="dg-prizes">'+s.offers.map(id=>prize(id,false,s)).join('')+'</div>')
  if(phase==='reward'){
    const risk=['다음 적 공격력 +20%','다음 적 공격력 +20% · 체력 +30%','적 공격력 +20% · 체력 +30% · 매 턴 피해 2'][s.go]
    return page(enemy+' 격파',s.pot+'냥 × '+[1,2,3,5][s.go]+'배 = '+cash(s)+'냥'+(s.stage%3===0?' · 다음 계절에 족보 초기화':'')+' · '+enemy+' 프로필 사용 가능',
      '<div class="dg-prizes">'+button('stop','<b>스톱</b><span>'+cash(s)+'냥 확정 · 체력 12 회복'+(s.go===3?' · 희귀 유물':'')+'</span>','dg-prize dg-stop')+
      (risk?button('go','<b>'+(s.go+1)+'고</b><span>다음 승리까지 정산 보류 · 누적 '+[2,3,5][s.go]+'배</span><span>'+risk+'</span>','dg-prize'):'')+'</div>')
  }
  if(phase==='shop') return page('저승 장터','보유 엽전 '+s.coins+'냥 · 가진 만큼 여러 번 구매할 수 있습니다.',
    '<div class="dg-prizes">'+s.shop.map(id=>prize(id,true,s)).join('')+button('rice','<small>15냥</small><b>국밥</b><span>체력 20 회복</span>','dg-prize',s.hp===s.max||s.coins<15)+'</div>'+battle)
  if(phase==='event'){
    const [name,desc,action]=events[s.event]
    return page(name,desc,button('chance',action,'dg-gold',s.event===1&&s.coins<10)+button('battle','지나치기'))
  }
  if(phase==='story') return page(events[s.event][0],s.log,battle)
  return page(s.stage+'월 · '+place,enemy+'의 기척이 느껴진다. 전투 전에 한 곳에 들를 수 있다.',
    mask(s.stage)+'<div class="dg-choices">'+button('shop','저승 장터')+button('event',events[s.event][0])+battle+'</div>')
}
function fight(s,id,target,card){
  const [place,enemy,skill]=stages[s.stage-1]
  const hand=s.hand[id],legal=hand==null?[]:targets(s,hand)
  const slot=legal.includes(target)?target:legal[0]
  const warning=reversed(s)?'한 달 뒤의 패로 대응하세요.':s.stage===12&&s.enemy<=s.enemyMax*2/3?'첫 족보 하나가 봉인됐습니다.':skill
  const statuses=[s.frozen&&'교환 불가',s.evade&&'회피 대기',s.poison&&'내 맹독 '+s.poison,
    s.fire&&'적 화상 '+s.fire,s.venom&&'적 중독 '+s.venom,s.go===3&&'매 턴 피해 2'].filter(Boolean)
  const summary=hand==null?'손패를 골라 사용하거나 교환하세요.':describe(s,hand)+
    (slot==null?'': ' ＋ '+describe(s,s.queue[slot]))
  return '<div class="dg-fight"><div class="dg-foe">'+mask(s.stage)+'<div><small>'+s.stage+'월 · '+place+(s.go?'　'+s.go+'고':'')+'　'+s.turn+'턴</small>'+
    '<div class="dg-title"><h2>'+enemy+'</h2><b>'+s.enemy+' / '+s.enemyMax+'</b></div>'+hpBar(s.enemy,s.enemyMax)+'<p>'+warning+'</p></div></div>'+
    '<div class="dg-line">'+s.queue.map((other,i)=>{
      const caption=['이번 턴','다음 턴','2턴 뒤'][i]
      const action=intent(s,i)
      return button('aim:'+i,'<small>'+caption+'</small>'+(other==null?'<span class="dg-blank">취소</span><b>안전</b>':
        '<span class="dg-face">'+card(other)+'</span><b>'+(illusion(s,i)?'환영 ':'')+(action<0?'회복 '+(-action):'공격 '+action)+'</b>'),
        'dg-target'+(slot===i?' dg-chosen':''),!legal.includes(i))
    }).join('')+'</div>'+
    '<div class="dg-log" aria-live="polite">'+s.log+(statuses.length?'<br><small>'+statuses.join(' · ')+'</small>':'')+'</div>'+status(s)+hpBar(s.hp,s.max)+
    '<div class="dg-hand">'+s.hand.map((item,i)=>
      button('select:'+i,'<span class="dg-face">'+card(item)+'</span><small>'+handEffect(s,item)+'</small>',
      'dg-picked'+(i===id?' dg-chosen':targets(s,item).length?' dg-match':''))).join('')+'</div>'+
    '<p class="dg-preview">'+summary+'</p><div class="dg-actions">'+button('swap','교환 '+Math.max(0,exchangeLimit(s)-s.swaps),'',hand==null||s.swaps>=exchangeLimit(s))+
      button('play',slot==null?'패 사용':'맞춰서 먹기','dg-gold',hand==null)+'</div></div>'
}
export function book(s){
  const groups=active(s)
  return '<h3>'+heroes[s.hero][0]+'</h3><p>'+heroes[s.hero][2]+'</p><h3>이번 계절의 족보</h3>'+
    progress(s).map(([name,count,need,effect])=>'<p><b>'+name+' '+count+'/'+need+'</b>　'+effect+(groups.includes(name)?' · 발동 중':count>=need?' · 봉인':'')+'</p>').join('')+
    '<h3>여정의 유물</h3>'+entries(s.relics)+(s.phase==='fight'?'<h3>적의 행동</h3>'+s.queue.map((id,i)=>id==null?'':'<p>'+(i+1)+'번째 · '+label(id)+' · 먹으면 '+describe(s,id)+'</p>').join(''):'')
}
export const guide='<h3>손패를 고르고 사용하세요</h3><p>위쪽은 적의 세 턴입니다. 왼쪽 행동부터 실행합니다. 금빛 테두리는 적과 월이 맞는 손패입니다. 맞는 적 패가 여럿이면 원하는 대상을 누르세요.</p>'+
  '<p>월이 맞으면 해당 행동을 취소하고 두 패의 능력을 함께 씁니다. 맞지 않아도 내 패의 능력은 발동합니다. 매 턴 한 번 무료로 손패를 바꿀 수 있습니다. 방어는 이번 턴만 유지됩니다.</p>'+
  '<h3>족보와 유물</h3><p>맞춰 먹은 패는 계절마다 한 장씩만 등록합니다. 족보는 세 달마다 초기화되고 유물은 여정 끝까지 남습니다. ‘족보 · 유물’에서 효과를 확인하세요.</p>'+
  '<h3>고 또는 스톱</h3><p>스톱은 보상을 받고 다음 달로 갑니다. 고를 외치면 강해진 적을 상대로 다음 전투까지 엽전을 걸고 최대 5배를 받습니다. 3고 성공 시 희귀 유물도 얻습니다.</p>'+
  '<h3>여정 저장</h3><p>매 행동 후 이 기기에 자동 저장합니다. 3·6·9·12월 보스를 처음 쓰러뜨리면 새 인물이 열립니다. 사망하거나 12월을 넘으면 여정이 끝납니다.</p>'


export function screen(state,best,saved,selected,target,card,warning){
  const body=!state?welcome(best,saved):journey(state.stage)+(state.phase==='fight'?fight(state,selected,target,card):status(state)+interlude(state))
  return '<div class="dg">'+landscape+'<div class="dg-wrap"><div class="dg-top">'+button('exit','‹ 게임 목록')+'<b>화투 던전</b>'+button('help','게임 방법')+'</div>'+
    (warning?'<p>'+warning+'</p>':'')+body+'</div><dialog class="dg-dialog"></dialog></div>'
}
