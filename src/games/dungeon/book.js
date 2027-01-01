import {group,kind,label,month} from '../../cards/model.js'
import {mask} from '../../cards/masks.js'
import {card} from '../../ui/journal.js'
import {heroArt,relicArt} from './art.js'
import {heroes,stages,relics,spirits,pairs,sets} from './data.js'
import {active,describe,illusion,progress,range} from './engine.js'
import {actionText,bossHint,missing,relicState} from './tactics.js'

const lights=range(48).filter(id=>kind(id)==='광')
const badge=(text,cls='')=>'<small class="dg-badge '+cls+'">'+text+'</small>'
const row=(art,name,desc,tag='')=>'<div class="dg-entry">'+art+'<div><div class="dg-caption"><b>'+name+'</b>'+tag+'</div><p>'+desc+'</p></div></div>'
const number=(n,total)=>'<span class="dg-count">'+(n>total?n+'장 수집':n+' / '+total)+'</span>'

function collection(s){
  const groups=active(s),stats=progress(s)
  const status=([name,n,need])=>groups.includes(name)?badge('발동 중','dg-on'):
    n>=need?badge('봉인','dg-sealed'):badge((need-n)+'장 남음',n===need-1?'dg-near':'')
  function tile(id){
    const own=s.book.includes(id)
    const pi=kind(id)==='쌍'
    return '<div class="dg-tile '+(own?'dg-owned':'dg-wanted')+'">'+card(id)+
      '<span>'+(own?'<i aria-hidden="true">✓</i>':'')+month(id)+'월'+(pi?' ×2':'')+'</span></div>'
  }
  const rows=sets.map(([name,ids],i)=>{
    const [,n,need,effect]=stats[i]
    const left=missing(s,name)
    const hint=n>=need?'':need<ids.length?left+' 중 '+(need-n)+'장':left+' 필요'
    const power=name==='고도리'&&s.relics.includes(18)?'매 턴 공격 16 (새장 +10)':effect
    return '<article class="dg-entry dg-set"><div class="dg-tiles">'+ids.map(tile).join('')+'</div>'+
      '<div><div class="dg-caption"><b>'+name+'</b>'+number(n,need)+status(stats[i])+'</div>'+
      '<p>'+power+'</p>'+(hint?'<small>'+hint+'</small>':'')+'</div></article>'
  })
  const pi=stats.find(([name])=>name==='피')
  const collected=s.book.filter(id=>group(id)==='피')
  const glow=stats.filter(([name])=>name.endsWith('광'))
  const end=Math.ceil(s.stage/3)*3
  return '<div class="dg-caption"><b>'+ (end-2)+'~'+end+'월 · '+s.book.length+'장 수집</b>'+badge('발동 중 '+groups.length+'개','dg-on')+'</div>'+
    '<p class="dg-note">맞춰 먹은 패로 족보를 완성하면 이번 계절 동안 효과가 발동합니다. 체크는 수집, 흐린 그림은 미수집입니다.</p>'+
    (s.relics.includes(16)?'<div class="dg-reduction">'+relicArt(16)+'여의주 · 띠와 고도리는 3장 중 2장으로 완성</div>':'')+
    rows.join('')+
    '<article class="dg-entry dg-light"><div class="dg-caption"><b>광 수집</b>'+number(glow[0][1],lights.length)+'</div>'+
      '<div class="dg-tiles">'+lights.map(tile).join('')+'</div>'+
      glow.map(item=>'<div class="dg-caption"><b>'+item[0]+'</b><span>'+item[3]+'</span>'+status(item)+'</div>').join('')+
    '</article>'+
    '<article class="dg-entry dg-pi"><div class="dg-caption"><b>피</b>'+number(pi[1],pi[2])+status(pi)+'</div>'+
      '<div class="dg-ticks">'+range(pi[2]).map(i=>'<i class="'+(i<pi[1]?'dg-full':'')+'"></i>').join('')+'</div>'+
      '<p>피 10장부터 '+pi[3]+' · 쌍피는 두 장으로 계산</p>'+
      (collected.length?'<details><summary>모은 피 보기</summary><div class="dg-tiles">'+collected.map(tile).join('')+'</div></details>':'')+
    '</article>'
}

function inventory(s){
  const has=id=>s.relics.includes(id)
  function item(id){
    const [name,desc]=relics[id],state=relicState(s,id)
    const spent=state==='소진'||state==='사용 완료'
    const bonus=id===5&&has(id)?' 현재 +'+Math.floor(s.coins/30)+' 피해.':''
    const tag=state&&has(id)?badge(state,spent?'':'dg-on'):id<6?badge('일반'):id<12?badge('희귀','dg-rare'):badge('특별','dg-near')
    return row('<div class="dg-token'+(spent?' dg-spent':'')+'">'+relicArt(id)+'</div>',name,desc+bonus,tag)
  }
  const combos=pairs.map(([name,a,b,effect])=>{
    const complete=has(a)&&has(b)
    const parts=[a,b].map(id=>'<div class="'+(has(id)?'dg-owned':'dg-wanted')+'">'+relicArt(id)+
      '<span>'+(has(id)?'✓ ':'')+relics[id][0]+'</span></div>')
    return '<article class="dg-entry dg-combo"><div class="dg-caption"><b>'+name+'</b>'+
      (complete?badge('조합 완성','dg-on'):badge((has(a)||has(b)?1:2)+'개 필요'))+'</div>'+
      '<div class="dg-parts">'+parts.join('<strong>+</strong>')+'</div><p>'+effect+'</p></article>'
  })
  const rest=range(relics.length).filter(id=>!has(id))
  return '<div class="dg-caption"><b>보유 유물</b>'+number(s.relics.length,relics.length)+'</div>'+
    '<p class="dg-note">유물은 여정 내내 유지됩니다. 아래 두 조합은 재료를 모두 모으면 자동으로 발동합니다.</p>'+
    combos.join('')+'<h3>내 유물과 효과</h3>'+
    (s.relics.map(item).join('')||'<p>아직 유물이 없습니다. 첫 유물을 선택해 보세요.</p>')+
    (rest.length?'<details><summary>미보유 유물 '+rest.length+'개 보기</summary>'+rest.map(item).join('')+'</details>':'')
}

function party(s){
  const [name,,effect]=heroes[s.hero]
  const hero=row(heroArt(s.hero),name,effect,badge('체력 '+s.hp+' / '+s.max))
  const spirit=s.spirit?row(mask(s.spirit),...spirits[s.spirit],badge('계승','dg-on')):''
  if(s.phase!=='fight') return hero+spirit
  const [,foe,hint]=stages[s.stage-1]
  return hero+spirit+'<h3>적의 행동</h3>'+row(mask(s.stage),foe,hint,badge(s.turn+'턴'))+
    (bossHint(s)!==hint?'<p class="dg-note">'+bossHint(s)+'</p>':'')+
    s.queue.map((id,i)=>{
      const turn=['이번 턴','다음 턴','2턴 뒤'][i]
      if(id==null) return row('<div class="dg-empty">×</div>',turn,'이미 취소된 행동입니다.')
      return row('<div class="dg-mini">'+card(id)+'</div>',turn+' · '+label(id),
        '먹으면 '+describe(s,id)+(illusion(s,i)?' · 환영은 족보 제외':''),badge(actionText(s,i),'dg-sealed'))
    }).join('')
}

export function book(s,selected=0){
  const pages=[['족보',collection],['유물 '+s.relics.length,inventory],['인물 · 전투',party]]
  return '<nav class="dg-tabs" aria-label="정보 선택">'+pages.map(([name],i)=>
    '<button type="button" data-dg="sheet:'+i+'" aria-pressed="'+(selected===i)+'">'+name+'</button>').join('')+'</nav>'+
    pages.map(([name,body],i)=>'<section class="dg-sheet" tabindex="0" aria-label="'+name+'"'+(selected===i?'':' hidden')+'>'+body(s)+'</section>').join('')
}
