import {label,month} from '../../cards/model.js'
import {relics,sets,stages} from './data.js'
import {relicArt} from './art.js'
import {active,attackBonus,describe,forecast,intent,progress,reversed,scales,targets} from './engine.js'

export function bossHint(s){
  const wait=(3-s.turn%3)%3
  switch(s.stage){
    case 1:case 5:return '피격 시 다음 턴 교환 금지'
    case 2:return '피격 시 손패 한 장 강제 교체'
    case 3:return '환영은 먹어도 족보에 등록되지 않음'
    case 4:return '피격 시 맹독 +2 · 매 턴 맹독 −1'
    case 6:return '직전 피해 '+s.lastHit+' · 공격 +'+attackBonus(s)
    case 7:return wait?'돌진까지 '+wait+'턴 · 공격 +7':'돌진 준비 · 이번 공격 +7'
    case 8:return attackBonus(s)?'분노 발동 · 공격 +4':'체력 '+Math.floor(s.enemyMax/2)+' 이하에서 공격 +4'
    case 9:return wait?'비늘까지 '+wait+'턴 · 피해 6 감소':'이번 턴 비늘 발동 · 피해 '+scales(s)+' 감소'
    case 11:return s.reborn?'불씨 소진 · 부활 불가':'부활 1회 남음 · 체력 25로 부활'
    case 10:return '공격으로 입힌 피해의 절반 흡수'
    case 12:{
      if(s.enemy>s.enemyMax*2/3) return '체력 '+Math.floor(s.enemyMax*2/3)+' 이하 시 첫 족보 봉인'
      const sealed=progress(s).find(([,count,need])=>count>=need)
      return (sealed?.[0]||'첫 족보')+' 봉인 · '+(reversed(s)?'한 달 뒤의 패로 대응':'체력 '+Math.floor(s.enemyMax/3)+' 이하에서 월 변경')
    }
    default:return stages[s.stage-1][2]
  }
}

export function choices(s){
  return s.hand.map((id,i)=>{
    const slots=targets(s,id)
    const options=(slots.length?slots:[undefined]).map(slot=>forecast(s,i,slot))
    return {slots,options}
  })
}

export function focusSets(s,hand,plan){
  const possible=new Set(hand.flatMap(h=>h.options.flatMap(p=>p.newSets)))
  const groups=active(s)
  const rank=([name,count,need])=>plan?.newSets.includes(name)?5:possible.has(name)?4:
    count===need-1?3:groups.includes(name)?2:count/need
  return progress(s).filter(([name,count,need])=>{
    if(possible.has(name)) return true
    if(name==='사광'&&count<3||name==='오광'&&count<4) return false
    return count>0&&(count<need||groups.includes(name))
  })
    .sort((a,b)=>rank(b)-rank(a)).slice(0,2).map(([name,count,need])=>{
      if(plan?.newSets.includes(name)) return name+' 완성!'
      if(possible.has(name)) return name+' '+count+'/'+need+' 완성 가능'
      if(groups.includes(name)) return name+' 발동 중'
      return name+' '+count+'/'+need
    })
}

export function missing(s,name){
  const set=sets.find(([n])=>name===n)
  return set?set[1].filter(id=>!s.book.includes(id)).map(id=>month(id)+'월').join(' · '):''
}

export function relicState(s,id){
  if(id===14&&s.revived) return '소진'
  if(s.phase!=='fight') return ''
  if(id===8&&s.mirror||id===11&&s.charm||[3,12].includes(id)&&s.turn>1) return '사용 완료'
  if([8,11,14].includes(id)) return '대기'
  return ''
}

export function outcome(s,p){
  if(p.enemy===0) return '격파 확정'
  if(p.uncertain) return '반격 미정'
  if(p.hp===0) return '사망 위험'
  if(p.triggers.has(11)) return '부적 · 체력 1'
  if(p.triggers.has(14)) return '부활 · 체력 '+p.hp
  if(p.hp<=s.max*.2&&p.hp<s.hp) return '체력 '+p.hp+' 남음'
  if(p.extra) return '추가 턴'
  if(p.player.hp>p.hp) return '받는 피해 '+(p.player.hp-p.hp)
  if(p.hp>s.hp) return '회복 +'+(p.hp-s.hp)
  if(p.reply.action<0) return '적 회복'
  if(p.reply.action===0) return '반격 없음'
  return '피해 없음'
}

export function actionText(s,i,slot,p){
  const n=intent(s,i)
  if(slot===i) return n<0?'회복 취소':n+' 취소'
  if(p?.enemy===0) return '격파'
  if(p?.player.foe.includes('행동 삭제')) return '삭제'
  if(p?.player.foe.includes('패 교체')) return '패 교체'
  if(i===0&&p){
    if(p.extra) return '행동 연기'
    if(n>0){
      const hit=p.reply.events.find(e=>e.text==='피해')
      return hit?'피해 '+(-hit.delta):p.reply.hero.includes('회피!')?'회피':'방어'
    }
  }
  if(n<0) return '회복 '+(-n)
  return (i>0&&[6,8].includes(s.stage)?'예상 ':'공격 ')+n
}

export function details(s,index,target,card=()=> ''){
  const p=forecast(s,index,target)
  if(!p) return '<h3>전투 기록</h3><p>'+s.log+'</p>'
  const effects=[...p.boosts,...p.player.hero,...p.player.foe.filter(t=>!t.startsWith('피해'))]
  const reply=p.reply?[...p.reply.hero,...p.reply.foe.map(t=>'적 '+t)].join(' · '):''
  return '<h3>사용할 패</h3>'+p.cards.map(id=>'<div class="dg-entry"><div class="dg-mini">'+card(id)+'</div><div><b>'+label(id)+'</b><p>'+describe(s,id)+'</p></div></div>').join('')+
    '<h3>내 행동</h3><p>'+p.damage+' 피해'+(p.hits>1?' · '+p.hits+'연타':'')+'</p>'+
    (effects.length?'<p>'+effects.join(' · ')+'</p>':'')+
    (p.triggers.size?'<h3>발동 유물</h3>'+Array.from(p.triggers,id=>'<div class="dg-entry">'+relicArt(id)+'<div><b>'+relics[id][0]+'</b><p>'+relics[id][1]+'</p></div></div>').join(''):'')+
    '<h3>적의 차례</h3><p>'+(p.uncertain?'교체된 적 패에 따라 반격이 달라집니다.':reply||outcome(s,p))+'</p>'
}
