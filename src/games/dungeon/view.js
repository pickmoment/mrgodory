import {label} from '../../cards/model.js'
import {mask} from '../../cards/masks.js'
import {heroes,stages,relics,spirits,pairs} from './data.js'
import {range,illusion,describe,exchangeLimit,cash,difficulty,enemyHealth,rareLeft} from './engine.js'
import {actionText,bossHint,choices,focusSets,outcome,relicState} from './tactics.js'
import {heroArt,propArt,relicArt} from './art.js'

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
function hpBar(n,total,after){
  const change=after==null||after===n?'':'<i class="'+(after>n?'dg-gain':'dg-loss')+'" style="left:'+
    Math.min(n,after)/total*100+'%;width:'+Math.abs(after-n)/total*100+'%"></i>'
  return '<div class="dg-meter"><span style="width:'+n/total*100+'%"></span>'+change+'</div>'
}
const journey=n=>'<div class="dg-path" aria-label="'+n+'월">'+range(12).map(i=>'<span class="'+(i+1===n?'dg-now':i+1<n?'dg-done':'')+'">'+(i+1)+'</span>').join('')+'</div>'
const status=s=>'<div class="dg-info"><b>'+heroes[s.hero][0]+'</b> <span>♥ '+s.hp+' / '+s.max+'</span><strong>'+s.coins+'냥</strong>'+button('book','족보 · 유물 '+s.relics.length)+'</div>'
const eventArt=i=>propArt(['tavern','bet','gift'][i])
function prize(id,shop,s){
  const pair=pairs.find(([,a,b])=>a===id&&s.relics.includes(b)||b===id&&s.relics.includes(a))
  const bonus=pair?'<small>◆ '+pair[0]+' 완성 · '+pair[3]+'</small>':''
  return button((shop?'buy:':'take:')+id,relicArt(id)+'<small>'+(shop?'35냥':id<6?'일반':id<12?'희귀':'특별')+'</small><b>'+relics[id][0]+'</b><span>'+relics[id][1]+'</span>'+bonus,'dg-prize dg-item',shop&&s.coins<35)
}
const page=(title,caption,body)=>'<div class="dg-page"><h2>'+title+'</h2><p>'+caption+'</p>'+body+'</div>'
const battle=button('battle','다음 전투로','dg-gold')
function welcome(best,saved){
  const record=best?Math.ceil(best/12)+'년차 '+((best-1)%12+1)+'월 격파':'도전 전'
  const resume=saved&&(saved.phase==='won'?saved.year+'년차 완주 · 결과 보기':
    saved.year+'년차 '+saved.stage+'월 · '+heroes[saved.hero][0]+' 이어서 하기')
  return '<div class="dg-cover">'+mask(12)+'<div><small>저승으로 가는 열두 고개</small><h2>화투 던전</h2><p>저승사자를 물리치고, 해마다 강해지는 요괴에 도전하세요.</p></div></div>'+
    (saved?'<div class="dg-resume">'+button('resume',resume,'dg-gold')+button('discard','여정 포기')+'</div>':'')+
    '<div class="dg-title"><b>떠날 인물 선택</b><small>최고 기록　'+record+'</small></div><div class="dg-heroes">'+heroes.map(([name,hp,desc,level],i)=>
      button('hero:'+i,heroArt(i)+'<b>'+name+'</b><small>♥ '+hp+'</small><span>'+(best<level?level+'월 보스 처치 후 해금':desc)+'</span>','dg-hero',best<level||!!saved)).join('')+'</div>'
}
function inherit(s,card){
  if(!spirits[s.stage]) return ''
  const [name,desc]=spirits[s.stage]
  const chosen=s.keep==='spirit'?name:s.book.includes(s.keep)?label(s.keep):'선택 안 함'
  return '<section class="dg-inherit"><h3>다음 계절에 가져갈 보상</h3><p>요괴 능력 또는 족보 한 장을 고르세요. 나머지 족보는 초기화됩니다.</p>'+
    button('inherit',mask(s.stage)+'<b>'+name+'</b>　'+desc,s.keep==='spirit'?'dg-chosen':'')+
    '<div>'+s.book.map(id=>button('keep:'+id,card(id),id===s.keep?'dg-chosen':'')).join('')+'</div>'+
    '<small>선택한 보상 · '+chosen+'</small></section>'
}
function yearEnd(s){
  const next=s.year+1
  const {healthPercent,healthBonus,attack}=difficulty(next)
  return '<div class="dg-page dg-year-end">'+
    '<small>저승사자 격파 · '+s.coins+'냥 정산 완료</small><h2>'+s.year+'년차 완주!</h2>'+
    '<h3>누적 '+s.wins+'고개 · '+s.points.toLocaleString('ko-KR')+'점</h3>'+
    '<p>'+s.finisher+'</p>'+
    '<section>'+mask(1)+'<div><b>'+next+'년차 1월 · 눈귀신</b>'+
    '<strong>체력 '+enemyHealth(1,s.year)+' → '+enemyHealth(1,next)+'</strong>'+
    '<small>첫해 대비 기본 공격 +'+attack+'<br>체력 +'+healthPercent+'% 적용 후 +'+healthBonus+'</small></div></section>'+
    '<p>체력 전부 회복 · 유물 '+s.relics.length+'개와 점수 유지<br>족보·계승 초기화 · 15냥으로 출발</p>'+
    button('nextYear',next+'년차 1월 도전 ›','dg-gold')+button('restart','여정 마치기')+'</div>'
}
function interlude(s,card){
  const [place,enemy]=stages[s.stage-1]
  const phase=s.phase
  if(phase==='won') return yearEnd(s)
  if(phase==='lost'){
    return page('여정이 끝났습니다',s.year+'년차 '+s.stage+'월 · '+place+'에서 발걸음을 멈췄다.',
      mask(s.stage)+'<h3>누적 '+s.wins+'고개 · '+s.points+'점</h3><p>다음 여정에서도 해금한 인물을 선택할 수 있습니다.</p>'+button('restart','다시 도전','dg-gold')+button('exit','게임 목록'))
  }
  if(phase==='start'||phase==='treasure') return page(phase==='start'?'시작 유물 선택':'승리의 선물','이번 여정에 함께할 유물 한 가지를 고르세요.',
    '<div class="dg-prizes">'+s.offers.map(id=>prize(id,false,s)).join('')+'</div>')
  if(phase==='reward'){
    const risk=['다음 적 공격력 +20%','다음 적 공격력 +20% · 체력 +30%','적 공격력 +20% · 체력 +30% · 매 턴 피해 2'][s.go]
    return page(enemy+' 격파',(s.finisher?'<b>'+s.finisher+'</b><br>':'')+s.pot+'냥 × '+[1,2,3,5][s.go]+'배 = '+cash(s)+'냥 · '+enemy+' 프로필 사용 가능',
      inherit(s,card)+'<div class="dg-prizes">'+button('stop',propArt('stop')+'<b>스톱</b><span>'+cash(s)+'냥 확정 · 체력 12 회복'+(s.go===3?(rareLeft(s)?' · 희귀 유물':' · 추가 35냥'):'')+'</span>','dg-prize dg-stop')+
      (risk?button('go',propArt('go')+'<b>'+(s.go+1)+'고</b><span>맞춰 먹으면 피해 +'+(s.go+1)*2+' · 다음 승리까지 정산 보류 · 누적 '+[2,3,5][s.go]+'배</span><span>'+risk+'</span>','dg-prize'):'')+'</div>')
  }
  if(phase==='shop') return page('저승 장터','보유 엽전 '+s.coins+'냥 · 가진 만큼 여러 번 구매할 수 있습니다.',
    '<div class="dg-prizes">'+s.shop.map(id=>prize(id,true,s)).join('')+button('rice',propArt('soup')+'<small>15냥</small><b>국밥</b><span>체력 20 회복</span>','dg-prize dg-item',s.hp===s.max||s.coins<15)+'</div>'+battle)
  if(phase==='event'){
    const [name,desc,action]=events[s.event]
    const offer=s.event===2&&!rareLeft(s)?'희귀 유물을 모두 모았습니다. 산신령이 10냥을 건넵니다.':desc
    return page(eventArt(s.event)+name,offer,button('chance',action,'dg-gold',s.event===1&&s.coins<10)+button('battle','지나치기'))
  }
  if(phase==='story') return page(eventArt(s.event)+events[s.event][0],s.log,battle)
  return page(s.stage+'월 · '+place,enemy+'의 기척이 느껴진다. 전투 전에 한 곳에 들를 수 있다.',
    mask(s.stage)+'<div class="dg-choices">'+button('shop',propArt('shop')+'저승 장터')+button('event',eventArt(s.event)+events[s.event][0])+battle+'</div>')
}
function strategy(s,hand,p){
  const focus=focusSets(s,hand,p)
  const ready=p?Array.from(p.triggers):s.relics.filter(i=>relicState(s,i)==='대기')
  const short=ready.slice(0,2).map(i=>relicArt(i)+relics[i][0]).join(' ')+(ready.length>2?' 외 '+(ready.length-2):'')
  return '<div class="dg-log">'+
    '<b>'+(focus.join('　')||'월을 맞춰 족보를 모으세요')+'</b>'+
    (short?button('book:1',short+(p?' 발동':' 대기'),'dg-relic'):'')+'</div>'
}
function timeline(s,legal,slot,p,card){
  return '<div class="dg-line">'+s.queue.map((other,i)=>{
    const fake=other!=null&&illusion(s,i)
    const caption=['이번 턴','다음 턴','2턴 뒤'][i]
    const text=actionText(s,i,slot,p)
    const cls=['dg-target',slot===i?'dg-chosen':'',fake?'dg-fake':'',
      text.startsWith('피해')?'dg-incoming':''].join(' ')
    return button('aim:'+i,'<small>'+caption+(fake?' · 환영':'')+'</small>'+
      (other==null?'<span class="dg-blank">취소</span><b>빈 칸</b>':
        '<span class="dg-face">'+card(other)+'</span><b>'+text+'</b>'),cls,!legal.includes(i))
  }).join('')+'</div>'
}
function handButton(s,item,i,id,choice,card){
  const kill=choice.options.some(p=>p.enemy===0)
  const complete=choice.options.some(p=>p.newSets.length)
  const tag=kill?'격파':complete?'족보':''
  const cls=i===id?' dg-chosen':choice.slots.length?' dg-match':''
  return button('select:'+i,'<span class="dg-face">'+card(item)+
    (tag?'<b class="dg-mark">'+tag+'</b>':'')+'</span><small>'+handEffect(s,item)+'</small>','dg-picked'+cls)
}
function preview(s,p){
  if(!p) return button('details','<span>'+s.log+'</span><small>전투 기록 〉</small>','dg-preview dg-record')
  const line=[p.hits>1&&p.hits+'연타',...p.boosts,
    p.player.foe.some(t=>t.startsWith('부활'))&&'적 부활',p.player.foe.includes('환영 제거')&&'족보 제외',
    p.reply?.foe[0],p.extra&&p.enemy!==0&&'추가 턴'].filter(Boolean)
  const summary=line.join(' · ')||p.cards.map(id=>describe(s,id)).join(' ＋ ')
  const hp=p.uncertain?'<b>적 패 교체 · 반격 미정</b>':
    '<strong>적 '+s.enemy+' → '+p.enemy+'</strong><em class="'+(p.hp<s.hp?'dg-risk':'')+'">나 '+s.hp+' → '+p.hp+'</em>'
  return button('details','<span>'+summary+'</span><span>'+hp+'</span><small>상세 〉</small>','dg-preview')
}
function fight(s,id,target,card,hand=choices(s)){
  const enemy=stages[s.stage-1][1]
  const legal=hand[id]?.slots??[]
  const pos=Math.max(0,legal.indexOf(target)),slot=legal[pos],p=hand[id]?.options[pos]
  const statuses=[s.spirit&&mask(s.spirit)+spirits[s.spirit][0],s.frozen&&propArt('ice')+'교환 불가',s.evade&&propArt('dodge')+'회피 대기',
    s.poison&&propArt('poison')+'내 맹독 '+s.poison,s.fire&&propArt('burn')+'적 화상 '+s.fire,
    s.venom&&propArt('poison')+'적 중독 '+s.venom,s.go===3&&propArt('go')+'매 턴 피해 2'].filter(Boolean)
  const danger=p&&!p.uncertain&&(p.hp===0||p.hp<=s.max*.2&&p.hp<s.hp)
  const use=p?(p.damage?p.damage+' 피해 · ':'')+outcome(s,p):'패 사용'
  const alert=[7,9].includes(s.stage)&&s.turn%3===0||s.stage===8&&s.enemy<=s.enemyMax/2
  return '<div class="dg-fight"><div class="dg-foe">'+mask(s.stage)+'<div>'+
    '<div class="dg-title"><h2>'+enemy+'</h2><b>'+s.enemy+' / '+s.enemyMax+'</b></div>'+hpBar(s.enemy,s.enemyMax,p?.enemy)+
    '<p class="'+(alert?'dg-alert':'')+'">'+bossHint(s)+'</p></div></div>'+
    timeline(s,legal,slot,p,card)+strategy(s,hand,p)+status(s)+hpBar(s.hp,s.max,p?.hp)+
    (statuses.length?'<div class="dg-status">'+statuses.map(t=>'<span>'+t+'</span>').join('')+'</div>':'')+
    '<div class="dg-hand">'+s.hand.map((item,i)=>handButton(s,item,i,id,hand[i],card)).join('')+'</div>'+
    '<div aria-live="polite" aria-atomic="true">'+preview(s,p)+'<div class="dg-actions">'+
    button('swap','교환 '+Math.max(0,exchangeLimit(s)-s.swaps),'',!p||s.swaps>=exchangeLimit(s))+
    button('play',use,'dg-gold'+(danger?' dg-danger':p?.enemy===0?' dg-lethal':''),!p)+'</div></div></div>'
}
export {book} from './book.js'
export const guide='<h3>손패를 고르고 사용하세요</h3><p>위쪽은 적의 세 턴입니다. 왼쪽 행동부터 실행합니다. 금빛 테두리는 적과 월이 맞는 손패입니다. 맞는 적 패가 여럿이면 원하는 대상을 누르세요.</p>'+
  '<p>‘격파’와 ‘족보’는 가능한 대상 중 하나로 적을 쓰러뜨리거나 족보를 완성할 수 있다는 뜻입니다. 점선 테두리의 적 패를 눌러 결과를 비교하세요.</p>'+
  '<p>체력 바의 빗금은 이번 선택으로 달라질 체력입니다. 아래 예상 결과를 누르면 발동 유물과 반격까지 볼 수 있습니다. 적 패가 무작위로 바뀌면 반격은 미정입니다.</p>'+
  '<p>패를 낸 뒤 중앙 화면이나 ‘다음’을 누를 때마다 한 단계씩 진행합니다. ‘자동 넘김’을 켜면 0.5~2배 속도로 재생됩니다. 다시 끄면 현재 단계에서 멈춥니다. ‘건너뛰기’는 남은 연출을 생략합니다.</p>'+
  '<p>월이 맞으면 해당 행동을 취소하고 두 패의 능력을 함께 씁니다. 맞지 않아도 내 패의 능력은 발동합니다. 매 턴 한 번 무료로 손패를 바꿀 수 있습니다. 방어는 이번 턴만 유지됩니다.</p>'+
  '<h3>족보와 유물</h3><p>맞춰 먹은 패는 계절마다 한 장씩만 등록합니다. 족보는 세 달마다 초기화되고 유물은 여정 끝까지 남습니다. ‘족보 · 유물’에서 효과를 확인하세요.</p>'+
  '<p>3·6·9월을 넘을 때 다음 계절에 사용할 요괴 능력이나 족보 한 장을 선택할 수 있습니다. 선택한 패는 새 계절의 족보에 등록됩니다.</p>'+
  '<h3>고 또는 스톱</h3><p>피해 없이 승리하면 5냥을 즉시 받습니다. 스톱은 보상을 받고 다음 달로 갑니다. 고를 외치면 적이 강해지고 맞춰 먹을 때마다 고 횟수당 추가 피해 2를 줍니다. 다음 전투까지 엽전을 걸고 최대 5배를 받습니다. 3고 성공 후 스톱하면 희귀 유물을 얻고, 이미 모두 모았다면 35냥을 더 받습니다.</p>'+
  '<h3>12월 이후</h3><p>저승사자를 물리치면 그해 승리가 기록되고 보유 엽전이 점수에 더해집니다. 여정을 마치거나 같은 인물과 유물로 다음 해 1월에 도전하세요. 누적 점수는 유지하고 체력을 전부 회복합니다. 족보와 계승 능력은 비우고 15냥으로 출발합니다. 사용한 저승 명부는 돌아오지 않습니다.</p>'+
  '<p>한 해를 넘길 때마다 적의 기본 공격이 4, 체력이 첫해 기본값의 50%와 40만큼 늘어납니다. 전적은 해마다 한 판씩 기록됩니다.</p>'+
  '<h3>여정 저장</h3><p>매 행동 후 이 기기에 자동 저장합니다. 3·6·9·12월 보스를 처음 쓰러뜨리면 새 인물이 열립니다. 사망하거나 완주 후 여정을 마치면 저장이 종료됩니다.</p>'


function heading(s){
  if(s?.phase!=='fight') return '<b>'+(s?s.year+'년차 · '+s.stage+'월':'화투 던전')+'</b>'
  return '<div class="dg-location" aria-label="화투 던전"><b>'+s.stage+'월 · '+stages[s.stage-1][0]+'</b>'+
    '<small>'+s.year+'년차 · '+s.turn+'턴'+(s.go?' · '+s.go+'고':'')+'</small></div>'
}

export function screen(state,best,saved,selected,target,card,warning,forecasts){
  const body=!state?welcome(best,saved):journey(state.stage)+(state.phase==='fight'?fight(state,selected,target,card,forecasts):status(state)+interlude(state,card))
  return '<div class="dg">'+landscape+'<div class="dg-wrap"><div class="dg-top">'+button('exit','‹ 게임 목록')+heading(state)+button('help','게임 방법')+'</div>'+
    (warning?'<p>'+warning+'</p>':'')+body+'</div><dialog class="dg-dialog"></dialog></div>'
}
