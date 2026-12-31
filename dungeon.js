import {mask} from './masks.js'
import {kind,label,month,score} from './game.js'
import {flyCard,motionEnabled} from './travel.js'

const SAVE='godory.dungeon.v1', META='godory.dungeon.meta.v1'
const heroes=[
  ['선비',60,'손패를 6장씩 들고 다닙니다.',0],
  ['나무꾼',85,'피 한 타마다 피해가 3 늘어납니다.',0],
  ['무당',58,'띠의 회복과 방어, 피해가 두 배입니다.',0],
  ['도깨비',70,'고를 외칠 때마다 15냥을 바로 얻습니다.',3],
  ['의적',55,'전투 시작 때 적의 첫 패를 훔칩니다.',6],
  ['처녀귀신',48,'체력이 절반 이하면 공격이 두 배입니다.',9],
  ['저승사자',66,'비광을 쓰면 적의 행동을 모두 지웁니다.',12]
]
const stages=[
  ['설송림','눈귀신','공격을 맞으면 다음 턴에 교환을 못 합니다.'],
  ['매화고개','도깨비불','공격을 맞으면 손패 한 장이 바뀝니다.'],
  ['벚꽃무덤','구미호','흐릿한 환영은 먹어도 족보에 남지 않습니다.'],
  ['흑싸리숲','두견귀','공격을 맞으면 맹독이 쌓입니다. 매 턴 맹독이 1 줄어듭니다.'],
  ['창포다리','물귀신','공격을 맞으면 다음 턴에 교환을 못 합니다.'],
  ['모란궁','장산범','공격할 때 직전 내 피해의 ¼을 더합니다.'],
  ['멧돼지골','산도깨비','세 턴마다 강하게 돌진합니다.'],
  ['만월산','달토끼','체력이 절반 이하면 공격이 4 강해집니다.'],
  ['국화주막','이무기','매 세 번째 턴에 비늘이 돋아 피해를 6 줄입니다.'],
  ['단풍계곡','사슴 귀신','공격으로 입힌 피해의 절반을 흡수합니다.'],
  ['오동폐찰','불사조','한 번 쓰러져도 체력 25로 부활합니다.'],
  ['황천길','저승사자','체력 ⅔부터 족보 봉인, ⅓부터 한 달 뒤의 패로만 대응합니다.']
]
const relics=[
  ['막걸리','피로 주는 피해가 한 타당 3 증가합니다.'],
  ['황금 젓가락','매 턴 패를 한 장 더 바꿀 수 있습니다.'],
  ['복주머니','전투로 얻는 엽전이 30% 늘어납니다.'],
  ['짚신','전투의 첫 턴에 방어 10을 얻습니다.'],
  ['찹쌀떡','전투에서 이기면 체력 5를 회복합니다.'],
  ['엽전 꾸러미','지닌 엽전 30냥마다 피해가 1 증가합니다.'],
  ['도깨비 부채','띠의 효과가 두 배입니다.'],
  ['호랑이 가죽','받는 공격 피해가 20% 줄어듭니다.'],
  ['요술 거울','매 전투 처음 사용하는 광이 두 번 발동합니다.'],
  ['봉황의 깃털','광을 쓸 때마다 체력 5를 회복합니다.'],
  ['달빛 옥패','8월 패를 쓰면 적의 차례를 한 번 미룹니다.'],
  ['부적','매 전투 한 번, 치명적인 피해를 체력 1로 버팁니다.'],
  ['도깨비 감투','매 전투 첫 패는 모든 달과 맞습니다.'],
  ['도깨비 방망이','쌍피로 네 번 공격합니다.'],
  ['저승 명부','여정 중 한 번, 체력 절반으로 부활합니다.'],
  ['태극옥','종류가 같은 패끼리도 맞출 수 있습니다.'],
  ['여의주','고도리와 띠 족보의 필요 장수가 1 줄어듭니다.'],
  ['화로','화상 피해가 매 턴 4 증가합니다.'],
  ['새장','고도리가 턴마다 추가로 피해 10을 줍니다.'],
  ['인삼','최대 체력이 20 늘어나고 체력 20을 회복합니다.']
]
const effects={
  0:'회복 15',4:'손패 2장 교체',8:'공격 5 × 4',12:'공격 6 · 독 3',16:'공격 회피',
  20:'직전 패 복사',24:'공격 12',28:'참격 22',29:'공격 4 × 3',32:'회복 8',
  36:'방어 10 · 회복 3',40:'공격 15 · 방어 15',44:'공격 12 · 적 패 교체',45:'추가 턴'
}
const sets=[
  ['홍단',[1,5,9],'공격하면 화상 2'],['청단',[21,33,37],'매 턴 방어 5'],
  ['초단',[13,17,25],'매 턴 회복 3'],['고도리',[4,12,29],'매 턴 공격 6']
]
const has=(s,i)=>s.relics.includes(i)
const pick=a=>a[Math.floor(Math.random()*a.length)]
const range=n=>Array.from({length:n},(_,i)=>i)
function shuffle(a){
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[a[i],a[j]]=[a[j],a[i]]
  }
  return a
}
function opportunities(s,n,rare=false){
  return shuffle(range(relics.length).filter(i=>!has(s,i)&&(!rare||i>=6))).slice(0,n)
}
function gain(s,id){
  if(id===undefined||has(s,id)) return
  s.relics.push(id)
  if(id===19){s.max+=20;heal(s,20)}
}
const heal=(s,n)=>{s.hp=Math.min(s.max,s.hp+n)}
export function newRun(hero=0){
  const hp=heroes[hero][1]
  return {hero,hp,max:hp,stage:1,phase:'start',relics:[],offers:shuffle(range(6)).slice(0,3),
    go:0,coins:15,pot:0,book:[],revived:false,points:0,wins:0}
}
function draw(s){
  // Recycle discarded cards only. Cards in the hand and timeline stay put.
  if(!s.deck.length) s.deck=shuffle(range(48).filter(id=>!s.hand.includes(id)&&!s.queue.includes(id)))
  return s.deck.pop()
}
function refill(s){
  while(s.hand.length<(s.hero===0?6:5)) s.hand.push(draw(s))
  while(s.queue.length<3) s.queue.push(draw(s))
}
function collect(s,ids){
  for(const id of ids) if(!s.book.includes(id)) s.book.push(id)
}
function begin(s){
  const boss=s.stage%3===0?22+s.stage*2:0
  const max=Math.round((31+s.stage*6+s.stage*s.stage*.6+boss+(s.stage===12?80:0))*(s.go>=2?1.3:1))
  Object.assign(s,{phase:'fight',enemy:max,enemyMax:max,hand:[],queue:[],deck:shuffle(range(48)),
    turn:1,swaps:0,frozen:false,fire:0,venom:0,poison:0,evade:false,mirror:false,charm:false,
    reborn:false,last:null,lastHit:0,log:'손패를 골라 적의 행동을 막으세요.'})
  refill(s)
  if(s.hero===4){collect(s,[s.queue[0]]);s.queue[0]=null}
}
function progress(s){
  const {pi,light}=score(s.book)
  return [...sets.map(([name,ids,effect])=>[name,ids.filter(id=>s.book.includes(id)).length,has(s,16)?2:3,effect]),
    ['피',pi,10,'공격마다 피해 +5'],['삼광',light,3,'공격 피해 1.5배'],['사광',light,4,'광 두 번 발동'],['오광',light,5,'매 턴 공격 50']]
}
function active(s){
  const list=progress(s).filter(([,n,need])=>n>=need).map(([name])=>name)
  if(s.stage===12&&s.enemy<=s.enemyMax*2/3) list.shift()
  return list
}
const reversed=s=>s.stage===12&&s.enemy<=s.enemyMax/3
export function targets(s,id){
  return [0,1,2].filter(i=>{
    const other=s.queue[i]
    return other!=null&&(month(id)===(reversed(s)?month(other)%12+1:month(other))||
      (has(s,12)&&s.turn===1)||(has(s,15)&&kind(other)===kind(id)))
  })
}
const illusion=(s,i)=>s.stage===3&&(s.turn+i)%3===0
function intent(s,i){
  const id=s.queue[i]
  if(id===null) return 0
  const tick=s.turn+i
  if(kind(id)==='띠'&&tick%2===0) return -6
  const base=4+s.stage+({광:5,열:3,쌍:2}[kind(id)]||0)
  const bonus=s.stage===6?Math.floor(s.lastHit/4):s.stage===7&&tick%3===0?7:
    s.stage===8&&s.enemy<=s.enemyMax/2?4:0
  return Math.ceil((base+bonus)*(s.go?1.2:1)*(has(s,7)?.8:1))
}
const red=id=>[1,5,9].includes(id)
const blue=id=>[21,33,37].includes(id)
const band=(s)=>(s.hero===2?2:1)*(has(s,6)?2:1)
const piPower=s=>5+(s.hero===1?3:0)+(has(s,0)?3:0)
const piTimes=(s,id)=>kind(id)==='피'?1:has(s,13)?4:2
function describe(s,id){
  if(id===44&&s.hero===6) return '공격 12 · 행동 삭제'
  if(effects[id]) return effects[id]
  const b=band(s)
  if(kind(id)==='띠') return red(id)?'공격 '+4*b+' · 화상':blue(id)?'방어 '+8*b:id===46?'방어 '+4*b+' · 교체':'회복 '+4*b
  return '공격 '+piPower(s)+(kind(id)==='쌍'?' × '+piTimes(s,id):'')
}
function use(s,id,turn){
  const b=band(s)
  const hit=(n,count=1)=>{
    const add=(turn.teams.includes('피')?5:0)+(has(s,5)?Math.floor(s.coins/30):0)
    const mult=(s.hero===5&&s.hp<=s.max/2?2:1)*(turn.teams.includes('삼광')?1.5:1)
    turn.damage+=Math.round((n+add)*count*mult)
    if(turn.teams.includes('홍단')) s.fire+=2
  }
  const swap=n=>{for(let i=0;i<Math.min(n,s.hand.length);i++) s.hand[i]=draw(s)}
  if(has(s,10)&&month(id)===8) turn.extra=true
  switch(id){
    case 0:heal(s,15);break
    case 4:swap(2);break
    case 8:hit(5,4);break
    case 12:hit(6);s.venom+=3;break
    case 16:s.evade=true;break
    case 20:if(s.last!=null) use(s,s.last,turn);else hit(6);break
    case 24:hit(12);break
    case 28:hit(22);turn.pierce=true;break
    case 29:hit(4,3);break
    case 32:heal(s,8);break
    case 36:turn.guard+=10;heal(s,3);break
    case 40:hit(15);turn.guard+=15;break
    case 44:
      hit(12)
      for(let i=0;i<3;i++) if(s.queue[i]!=null) s.queue[i]=s.hero===6?null:draw(s)
      break
    case 45:turn.extra=true;break
    default:
      if(red(id)){hit(4*b);s.fire+=3*b}
      else if(blue(id)) turn.guard+=8*b
      else if(id===46){turn.guard+=4*b;swap(1)}
      else if(kind(id)==='띠') heal(s,4*b)
      else hit(piPower(s),piTimes(s,id))
  }
  if(id!==20) s.last=id
}
function exchangeLimit(s){return s.frozen?0:1+Number(has(s,1))}
function hurt(s,n){
  s.hp=Math.max(0,s.hp-n)
  if(s.hp===0){
    if(has(s,11)&&!s.charm){s.hp=1;s.charm=true}
    else if(has(s,14)&&!s.revived){s.hp=Math.ceil(s.max/2);s.revived=true}
    else s.phase='lost'
  }
}
function victory(s){
  s.wins=s.stage
  s.points+=s.stage*100+s.hp
  s.pot+=Math.round((16+s.stage*2)*(has(s,2)?1.3:1))
  if(has(s,4)) heal(s,5)
  if(s.stage===12){
    s.coins+=cash(s);s.points+=s.coins;s.phase='won'
  }else s.phase='reward'
}
function play(s,index,target){
  const id=s.hand[index]
  if(id==null) return
  const valid=targets(s,id)
  if(valid.length&&!valid.includes(target)) target=valid[0]
  const cards=s.hand.splice(index,1)
  const old=active(s)
  const fake=valid.length&&illusion(s,target)
  if(valid.length){
    cards.push(s.queue[target]);s.queue[target]=null
    if(!fake) collect(s,cards)
  }
  const teams=active(s),newSets=teams.filter(t=>!old.includes(t))
  const turn={teams,extra:false,damage:0,guard:(teams.includes('청단')?5:0)+(has(s,3)&&s.turn===1?10:0)}
  if(teams.includes('초단')) heal(s,3)
  for(const card of cards){
    use(s,card,turn)
    if(kind(card)==='광'){
      if(has(s,9)) heal(s,5)
      if(teams.includes('사광')||(has(s,8)&&!s.mirror)){s.mirror=true;use(s,card,turn)}
    }
  }
  if(teams.includes('고도리')) turn.damage+=has(s,18)?16:6
  if(teams.includes('오광')) turn.damage+=50
  const action=intent(s,0)
  const scale=s.stage===9&&s.turn%3===0&&!turn.pierce?6:0
  s.lastHit=Math.max(0,turn.damage-scale)+s.venom+s.fire+(has(s,17)&&s.fire?4:0)
  s.fire=Math.max(0,s.fire-1)
  s.enemy-=s.lastHit
  if(s.enemy<=0&&s.stage===11&&!s.reborn){s.enemy=25;s.reborn=true}
  if(s.enemy<=0){victory(s);return}
  s.frozen=false
  let loss=0
  if(!turn.extra){
    if(action<0) s.enemy=Math.min(s.enemyMax,s.enemy-action)
    if(action>0){
      loss=s.evade?0:Math.max(0,action-turn.guard)
      s.evade=false
      if(loss){
        if([1,5].includes(s.stage)) s.frozen=true
        if(s.stage===2&&s.hand.length) s.hand[0]=draw(s)
        if(s.stage===4) s.poison+=2
        if(s.stage===10) s.enemy=Math.min(s.enemyMax,s.enemy+Math.floor(loss/2))
      }
    }
    loss+=s.poison+(s.go===3?2:0)
    s.poison=Math.max(0,s.poison-1)
    hurt(s,loss)
    s.queue.shift()
  }
  s.log=[newSets.length?newSets.join(' · ')+' 완성!':fake?'환영 제거':valid.length?'맞춤 성공':'', '피해 '+s.lastHit,
    turn.extra?'추가 턴':loss?'체력 −'+loss:action<0?'적 회복 6':'피해 없음'].filter(Boolean).join(' · ')
  s.turn++;s.swaps=0;refill(s)
}
const cash=s=>s.pot*[1,2,3,5][s.go]
function advance(s,go){
  if(go){
    s.go++
    if(s.hero===3) s.coins+=15
  }else{
    s.coins+=cash(s)
    if(s.go===3) gain(s,opportunities(s,1,true)[0])
    s.go=0;s.pot=0;heal(s,12)
  }
  if(s.stage%3===0) s.book=[]
  s.stage++
  s.offers=opportunities(s,3,s.stage%3===1)
  s.phase=s.offers.length&&s.stage%3!==0?'treasure':'road'
  s.event=pick([0,1,2])
  s.shop=opportunities(s,2)
}
export function step(s,cmd,arg,target){
  switch(s.phase){
    case 'start':
    case 'treasure':
      if(cmd==='take'&&s.offers.includes(arg)){
        gain(s,arg)
        if(s.phase==='start') begin(s)
        else {s.shop=opportunities(s,2);s.phase='road'}
      }
      break
    case 'fight':
      if(cmd==='swap'&&s.hand[arg]!=null&&s.swaps<exchangeLimit(s)){
        s.hand[arg]=draw(s);s.swaps++;s.log='패를 새로 받았습니다.'
      }else if(cmd==='play') play(s,arg,target)
      break
    case 'reward':
      if(cmd==='stop'||(cmd==='go'&&s.go<3)) advance(s,cmd==='go')
      break
    case 'road':
      if(cmd==='shop'||cmd==='event') s.phase=cmd
      if(cmd==='battle') begin(s)
      break
    case 'shop':
      if(cmd==='buy'&&s.shop.includes(arg)&&s.coins>=35){
        s.coins-=35;gain(s,arg);s.shop=s.shop.filter(id=>id!==arg)
      }
      if(cmd==='rice'&&s.coins>=15&&s.hp<s.max){s.coins-=15;heal(s,20)}
      if(cmd==='battle') begin(s)
      break
    case 'event':
      if(cmd==='chance'&&s.event===1&&s.coins<10) return
      if(cmd==='chance'){
        const lucky=Math.random()<.6
        if(s.event===0){if(lucky) heal(s,25);else hurt(s,6);s.log=lucky?'산삼주였다. 체력 25 회복':'독주였다. 체력 6 감소'}
        if(s.event===1){s.coins-=10;if(lucky) s.coins+=45;s.log=lucky?'내기 승리! 45냥을 받았다.':'도깨비가 판돈을 챙겼다.'}
        if(s.event===2){
          const gift=opportunities(s,1,true)[0]
          if(lucky&&gift!=null){gain(s,gift);s.log='산신령의 선물 · '+relics[gift][0]}
          else {s.coins+=10;s.log='산신령이 10냥을 건넸다.'}
        }
        if(s.phase!=='lost') s.phase='story'
      }
      if(cmd==='battle') begin(s)
      break
    case 'story':if(cmd==='battle') begin(s)
  }
}

const landscape='<svg class="dg-scene" viewBox="0 0 1200 500" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><circle cx="830" cy="98" r="82" fill="#ffe7ba"/><circle cx="830" cy="98" r="97" fill="none" stroke="#ffe7ba" opacity=".42"/><path fill="#533655" d="M0 132L160 205L197 176L347 262L475 154L513 171L632 104L658 143L792 162L979 100L1006 119L1080 56L1200 96V500H0"/><path fill="#392642" d="M0 88L93 163L175 128L316 250L458 192L516 266L586 231L704 196L798 240L957 135L1028 212L1200 103V500H0"/><path fill="#241a31" d="M0 148L150 220L250 195L398 283L478 261L701 303L835 244L885 261L1077 162L1200 237V500H0"/><path fill="#181424" d="M0 237L260 278L398 352L666 381L854 335L1086 245L1200 274V500H0"/><path stroke="#291830" stroke-width="4" fill="none" d="M783 61q16 0 21 10q6-15 19-16M813 88q9-3 15 5q3-8 12-10M746 91q13-3 19 6q5-8 12-10"/></svg>'
const events=[
  ['수상한 주막','달큰한 냄새가 난다. 60% 확률로 체력 25를 회복하고, 실패하면 6을 잃는다.','술 마시기'],
  ['도깨비의 내기','판돈은 10냥. 60% 확률로 45냥을 돌려받는다.','내기하기'],
  ['산신령의 선물','산신령이 두 손을 내민다. 60% 확률로 희귀 유물을, 그 외에는 10냥을 얻는다.','선물 받기']
]
const button=(cmd,text,cls='',disabled=false)=>'<button type="button" class="'+cls+'" data-dg="'+cmd+'"'+(disabled?' disabled':'')+'>'+text+'</button>'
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
  const summary=hand==null?'패를 고르면 효과를 확인할 수 있습니다.':label(hand)+' · '+describe(s,hand)+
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
      button('select:'+i,'<span class="dg-face">'+card(item)+'</span><small>'+month(item)+'월 '+kind(item)+'</small>',
      'dg-picked'+(i===id?' dg-chosen':targets(s,item).length?' dg-match':''))).join('')+'</div>'+
    '<p class="dg-preview">'+summary+'</p><div class="dg-actions">'+button('swap','교환 '+Math.max(0,exchangeLimit(s)-s.swaps),'',hand==null||s.swaps>=exchangeLimit(s))+
      button('play',slot==null?'패 사용':'맞춰서 먹기','dg-gold',hand==null)+'</div></div>'
}
function book(s){
  const groups=active(s)
  return '<h3>'+heroes[s.hero][0]+'</h3><p>'+heroes[s.hero][2]+'</p><h3>이번 계절의 족보</h3>'+
    progress(s).map(([name,count,need,effect])=>'<p><b>'+name+' '+count+'/'+need+'</b>　'+effect+(groups.includes(name)?' · 발동 중':count>=need?' · 봉인':'')+'</p>').join('')+
    '<h3>여정의 유물</h3>'+entries(s.relics)+(s.phase==='fight'?'<h3>적의 행동</h3>'+s.queue.map((id,i)=>id==null?'':'<p>'+(i+1)+'번째 · '+label(id)+' · 먹으면 '+describe(s,id)+'</p>').join(''):'')
}
const guide='<h3>손패를 고르고 사용하세요</h3><p>위쪽은 적의 세 턴입니다. 왼쪽 행동부터 실행합니다. 금빛 테두리는 적과 월이 맞는 손패입니다. 맞는 적 패가 여럿이면 원하는 대상을 누르세요.</p>'+
  '<p>월이 맞으면 해당 행동을 취소하고 두 패의 능력을 함께 씁니다. 맞지 않아도 내 패의 능력은 발동합니다. 매 턴 한 번 무료로 손패를 바꿀 수 있습니다. 방어는 이번 턴만 유지됩니다.</p>'+
  '<h3>족보와 유물</h3><p>맞춰 먹은 패는 계절마다 한 장씩만 등록합니다. 족보는 세 달마다 초기화되고 유물은 여정 끝까지 남습니다. ‘족보 · 유물’에서 효과를 확인하세요.</p>'+
  '<h3>고 또는 스톱</h3><p>스톱은 보상을 받고 다음 달로 갑니다. 고를 외치면 강해진 적을 상대로 다음 전투까지 엽전을 걸고 최대 5배를 받습니다. 3고 성공 시 희귀 유물도 얻습니다.</p>'+
  '<h3>여정 저장</h3><p>매 행동 후 이 기기에 자동 저장합니다. 3·6·9·12월 보스를 처음 쓰러뜨리면 새 인물이 열립니다. 사망하거나 12월을 넘으면 여정이 끝납니다.</p>'
export function mountDungeon(root,{card,exit,finish,sound}){
  let saved=null,best=0,state=null,selected=-1,target=-1,warning=''
  try {
    const data=JSON.parse(localStorage.getItem(SAVE))
    if(data&&heroes[data.hero]&&stages[data.stage-1]&&Array.isArray(data.relics)) saved=data
    best=Number(localStorage.getItem(META))||0
  }catch{warning='이 기기의 저장 기록을 읽을 수 없습니다.'}
  function store(){
    try {
      if(saved) localStorage.setItem(SAVE,JSON.stringify(saved))
      else localStorage.removeItem(SAVE)
      localStorage.setItem(META,String(best))
    }catch{warning='저장할 수 없습니다. 창을 닫으면 여정이 사라집니다.'}
  }
  function render(reset=false){
    const body=!state?welcome(best,saved):journey(state.stage)+(state.phase==='fight'?fight(state,selected,target,card):status(state)+interlude(state))
    root.innerHTML='<div class="dg">'+landscape+'<div class="dg-wrap"><div class="dg-top">'+button('exit','‹ 게임 목록')+'<b>화투 던전</b>'+button('help','게임 방법')+'</div>'+
      (warning?'<p>'+warning+'</p>':'')+body+'</div><dialog class="dg-dialog"></dialog></div>'
    if(reset) root.scrollTop=0
  }
  function dialog(title,content){
    const d=root.querySelector('.dg-dialog')
    d.innerHTML='<h2>'+title+button('close','닫기')+'</h2>'+content
    d.showModal()
  }
  async function onClick(e){
    const el=e.target.closest('[data-dg]')
    if(!el||el.disabled) return
    const [cmd,value]=el.dataset.dg.split(':'),arg=Number(value)
    if(cmd==='exit'){exit();return}
    if(cmd==='help') return dialog('게임 방법',guide)
    if(cmd==='book') return dialog('족보와 유물',book(state))
    if(cmd==='close') return root.querySelector('.dg-dialog').close()
    if(cmd==='discard') return dialog('여정을 포기할까요?','<p>진행 중인 여정과 유물이 사라집니다. 해금한 인물은 남습니다.</p>'+button('erase','여정 포기','dg-gold'))
    if(cmd==='select'){selected=arg;target=-1;render();return}
    if(cmd==='aim'){target=arg;render();return}
    const prev=state?.phase
    const animate=prev==='fight' && (cmd==='play'||cmd==='swap') && root.querySelector && motionEnabled()
    let shift=0,former
    if(animate){
      const board=root.querySelector('.dg-fight')
      if(board.inert) return
      const pick=board.querySelector('.dg-hand .dg-chosen .dg-face')
      const line=board.querySelectorAll('.dg-target')
      const enemy=board.querySelector('.dg-target.dg-chosen .dg-face')
      const to=cmd==='swap'?el:enemy||board.querySelector('.dg-mask')
      former=state.queue.slice()
      shift=line[1].offsetLeft-line[0].offsetLeft
      board.inert=true
      pick.style.opacity='.22'
      board.querySelector('.dg-log').textContent=cmd==='swap'?'손패 교환':enemy?'적의 행동을 막습니다':'패 사용 · '+describe(state,state.hand[selected])
      try{
        await flyCard(root,card(state.hand[selected]),pick,to,330)
        if(enemy&&cmd==='play'&&board.isConnected){
          await enemy.animate([{filter:'brightness(1.9)'},{scale:.5,opacity:0}],{duration:200,fill:'forwards'}).finished
        }
      }catch(error){
        if(board.isConnected) console.warn('패 이동을 마치지 못했습니다.',error)
      }
      if(!board.isConnected) return
    }
    if(cmd==='resume') state=saved
    else if(cmd==='restart'||cmd==='erase') state=null
    else if(cmd==='hero') state=newRun(arg)
    else if(state){
      step(state,cmd,cmd==='play'||cmd==='swap'?selected:arg,target)
      if(cmd==='play'||cmd==='swap') sound()
    }
    selected=target=-1
    const over=state?.phase==='won'||state?.phase==='lost'
    saved=over?null:state
    best=Math.max(best,state?.wins||0)
    store()
    render(prev!==state?.phase)
    if(animate && state.phase==='fight'){
      if(cmd==='play'){
        root.querySelectorAll('.dg-target').forEach((slot,i)=>{
          const id=state.queue[i]
          if(id==null||id===former[i]) return
          const slide=former[i+1]===id
          slot.querySelector('.dg-face').animate([{translate:slide?shift+'px 0':'0 -18px',opacity:slide?1:0},
            {translate:'0 0',opacity:1}],{duration:310,easing:'ease-out'})
        })
      }
      if(cmd==='swap'||!state.lastHit) return
      const foe=root.querySelector('.dg-foe')
      foe.animate([{transform:'translateX(0)'},{transform:'translateX(5px)',filter:'brightness(1.6)'},{transform:'translateX(-3px)'},{transform:'none'}],{duration:250})
      const number=document.createElement('strong')
      number.className='dg-strike'
      number.textContent='−'+state.lastHit
      foe.append(number)
      number.animate([{opacity:1,transform:'scale(.8)'},{opacity:1,transform:'translateY(-6px) scale(1.1)'},{opacity:0,transform:'translateY(-25px)'}],{duration:650}).onfinish=()=>number.remove()
    }
    if(over) finish({win:state.phase==='won',points:state.points})
  }
  root.addEventListener('click',onClick)
  render(true)
  return ()=>{root.removeEventListener('click',onClick);root.replaceChildren()}
}
