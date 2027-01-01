import {kind,month,score} from '../../cards/model.js'
import {randomShuffle as shuffle} from '../../cards/shuffle.js'
import {heroes,relics,effects,sets,spirits,pairs} from './data.js'

const has=(s,i)=>s.relics.includes(i)
const pick=a=>a[Math.floor(Math.random()*a.length)]
export const range=n=>Array.from({length:n},(_,i)=>i)
const available=(s,rare)=>range(relics.length).filter(i=>!has(s,i)&&(!rare||i>=6))
export const rareLeft=s=>available(s,true).length>0
function opportunities(s,n,rare=false){
  return shuffle(available(s,rare)).slice(0,n)
}
function gain(s,id){
  if(id===undefined||has(s,id)) return
  s.relics.push(id)
  if(id===19){s.max+=20;heal(s,20)}
}
const heal=(s,n)=>{s.hp=Math.min(s.max,s.hp+n)}
export function newRun(hero=0){
  const hp=heroes[hero][1]
  return {hero,hp,max:hp,year:1,stage:1,phase:'start',relics:[],offers:shuffle(range(6)).slice(0,3),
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
export function difficulty(year){
  const cleared=year-1
  return {healthPercent:50*cleared,healthBonus:40*cleared,attack:4*cleared}
}
export function enemyHealth(stage,year,go=0){
  const boss=stage%3===0?22+stage*2:0
  const base=31+stage*6+stage*stage*.6+boss+(stage===12?80:0)
  const {healthPercent,healthBonus}=difficulty(year)
  return Math.round((base*(1+healthPercent/100)+healthBonus)*(go>=2?1.3:1))
}
function begin(s){
  const max=enemyHealth(s.stage,s.year,s.go)
  Object.assign(s,{phase:'fight',enemy:max,enemyMax:max,hand:[],queue:[],deck:shuffle(range(48)),
    turn:1,swaps:0,frozen:false,fire:0,venom:0,poison:0,evade:false,mirror:false,charm:false,
    reborn:false,last:null,lastHit:0,flawless:true,finisher:'',log:'손패를 골라 적의 행동을 막으세요.'})
  refill(s)
  if(s.hero===4){collect(s,[s.queue[0]]);s.queue[0]=null}
}
export function progress(s){
  const {pi,light}=score(s.book)
  return [...sets.map(([name,ids,effect])=>[name,ids.filter(id=>s.book.includes(id)).length,has(s,16)?2:3,effect]),
    ['피',pi,10,'공격마다 피해 +5'],['삼광',light,3,'공격 피해 1.5배'],['사광',light,4,'광 두 번 발동'],['오광',light,5,'매 턴 공격 50']]
}
export function active(s){
  const list=progress(s).filter(([,n,need])=>n>=need).map(([name])=>name)
  if(s.stage===12&&s.enemy<=s.enemyMax*2/3) list.shift()
  return list
}
export const reversed=s=>s.stage===12&&s.enemy<=s.enemyMax/3
const matchesMonth=(s,id,other)=>month(id)===(reversed(s)?month(other)%12+1:month(other))
export function targets(s,id){
  return [0,1,2].filter(i=>{
    const other=s.queue[i]
    return other!=null&&(matchesMonth(s,id,other)||
      (has(s,12)&&s.turn===1)||(has(s,15)&&kind(other)===kind(id)))
  })
}
export const illusion=(s,i)=>s.stage===3&&(s.turn+i)%3===0
export const scales=s=>s.stage===9&&s.turn%3===0?6:0
export function attackBonus(s,tick=s.turn){
  return s.stage===6?Math.floor(s.lastHit/4):s.stage===7&&tick%3===0?7:
    s.stage===8&&s.enemy<=s.enemyMax/2?4:0
}
export function intent(s,i){
  const id=s.queue[i]
  if(id===null) return 0
  const tick=s.turn+i
  if(kind(id)==='띠'&&tick%2===0) return -6
  const base=4+s.stage+difficulty(s.year).attack+({광:5,열:3,쌍:2}[kind(id)]||0)
  return Math.ceil((base+attackBonus(s,tick))*(s.go?1.2:1)*(has(s,7)?.8:1))
}
const red=id=>[1,5,9].includes(id)
const blue=id=>[21,33,37].includes(id)
const band=(s)=>(s.hero===2?2:1)*(has(s,6)?2:1)
const piPower=s=>5+(s.hero===1?3:0)+(has(s,0)?3:0)
const piTimes=(s,id)=>kind(id)==='피'?1:has(s,13)?4:2
export function describe(s,id){
  if(id===20&&s.last==null) return '공격 6'
  if(id===44&&s.hero===6) return '공격 12 · 행동 삭제'
  if(effects[id]) return effects[id]
  const b=band(s)
  if(kind(id)==='띠') return red(id)?'공격 '+4*b+' · 화상 '+3*b:blue(id)?'방어 '+8*b:id===46?'방어 '+4*b+' · 교체':'회복 '+4*b
  return '공격 '+piPower(s)+(kind(id)==='쌍'?' × '+piTimes(s,id):'')
}
function use(s,id,turn){
  const b=band(s)
  const guard=n=>{turn.guard+=n;turn.cue('hero','방어 +'+n)}
  const burn=n=>{s.fire+=n;turn.cue('foe','화상 +'+n)}
  const hit=(n,count=1)=>{
    const add=(turn.teams.includes('피')?5:0)+(has(s,5)?Math.floor(s.coins/30):0)
    const mult=(s.hero===5&&s.hp<=s.max/2?2:1)*(turn.teams.includes('삼광')?1.5:1)
    const mods=[]
    if(s.hero===5&&s.hp<=s.max/2) mods.push('저체력 ×2')
    if(turn.teams.includes('피')) mods.push('피 +5')
    if(turn.teams.includes('삼광')) mods.push('삼광 ×1.5')
    if(s.coins>=30&&turn.trigger(5)) mods.push('엽전 +'+Math.floor(s.coins/30))
    if(['피','쌍'].includes(kind(id))&&turn.trigger(0)) mods.push('막걸리 +3')
    if(kind(id)==='쌍'&&turn.trigger(13)) mods.push('방망이 4연타')
    for(const mod of mods) turn.boosts.add(mod)
    // Round cumulative damage so the individual hits always add to the original total.
    const total=i=>Math.round((n+add)*i*mult)
    for(let i=1;i<=count;i++) turn.hit(total(i)-total(i-1),'공격',mods)
    if(turn.teams.includes('홍단')) burn(2)
  }
  const swap=n=>{
    if(!turn.preview) for(let i=0;i<Math.min(n,s.hand.length);i++) s.hand[i]=draw(s)
    turn.cue('hero','손패 '+Math.min(n,s.hand.length)+'장 교체')
  }
  if(month(id)===8&&turn.trigger(10)) turn.extra=true
  if(kind(id)==='띠') turn.trigger(6)
  switch(id){
    case 0:turn.recover(15);break
    case 4:swap(2);break
    case 8:hit(5,4);break
    case 12:hit(6);s.venom+=3;turn.cue('foe','중독 +3');break
    case 16:s.evade=true;turn.cue('hero','회피 대기');break
    case 20:if(s.last!=null) use(s,s.last,turn);else hit(6);break
    case 24:hit(12);break
    case 28:hit(22);turn.pierce=true;break
    case 29:hit(4,3);break
    case 32:turn.recover(8);break
    case 36:guard(10);turn.recover(3);break
    case 40:hit(15);guard(15);break
    case 44:
      hit(12)
      if(s.queue.some(c=>c!=null)) turn.cue('foe',s.hero===6?'행동 삭제':'패 교체')
      for(let i=0;i<3;i++) if(s.queue[i]!=null){
        if(s.hero===6) s.queue[i]=null
        else if(turn.preview) turn.randomReply ||= i===0
        else s.queue[i]=draw(s)
      }
      break
    case 45:turn.extra=true;break
    default:
      if(red(id)){hit(4*b);burn(3*b+(turn.pair(1)?2:0))}
      else if(blue(id)) guard(8*b)
      else if(id===46){guard(4*b);swap(1)}
      else if(kind(id)==='띠') turn.recover(4*b)
      else hit(piPower(s),piTimes(s,id))
  }
  if(id!==20) s.last=id
}
export function exchangeLimit(s){return s.frozen?0:1+Number(has(s,1))+Number(s.spirit===3&&s.turn===1)}
function hurt(s,n){
  s.hp=Math.max(0,s.hp-n)
  if(s.hp===0){
    if(has(s,11)&&!s.charm){s.hp=1;s.charm=true}
    else if(has(s,14)&&!s.revived){s.hp=Math.ceil(s.max/2);s.revived=true}
    else s.phase='lost'
  }
}
function victory(s){
  s.wins=(s.year-1)*12+s.stage
  s.points+=s.wins*100+s.hp
  s.pot+=Math.round((16+s.stage*2)*(has(s,2)?1.3:1))
  if(s.flawless) s.coins+=5
  if(has(s,4)) heal(s,5)
  if(s.stage===12){
    s.coins+=cash(s);s.points+=s.coins;s.go=0;s.pot=0;s.phase='won'
  }else s.phase='reward'
}
function summarize(events,side){
  const items=events.filter(e=>e.side===side)
  if(side==='hero') return items.map(e=>e.text+(e.delta<0?' −'+(-e.delta):e.delta?' +'+e.delta:''))
  const damage=items.reduce((n,e)=>n-Math.min(0,e.delta),0)
  const labels=items.filter(e=>e.delta>=0).map(e=>e.text+(e.delta?' +'+e.delta:''))
  if(damage) labels.unshift('피해 −'+damage)
  return [...new Set(labels)]
}
// The forecast uses the actual turn resolver, stopping before any hidden draws.
export function forecast(s,index,target){
  if(s.phase!=='fight'||s.hand[index]==null) return
  const copy={...s,hand:s.hand.slice(),queue:s.queue.slice(),book:s.book.slice(),deck:[]}
  const report=play(copy,index,target,true)
  return {...report,hp:report.uncertain?null:copy.hp,enemy:report.uncertain?null:Math.max(0,copy.enemy)}
}
function play(s,index,target,preview=false){
  const id=s.hand[index]
  if(id==null) return
  const start={hero:s.hp,foe:s.enemy}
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
  const events=[],triggers=new Set()
  const turn={
    preview,randomReply:false,boosts:new Set(),
    pair(i){
      const [name,a,b]=pairs[i]
      if(!has(s,a)||!has(s,b)) return false
      this.boosts.add(name)
      this.trigger(a);this.trigger(b)
      return true
    },
    trigger(i){
      if(!has(s,i)) return false
      triggers.add(i)
      return true
    },
    teams,extra:false,damage:0,guard:(teams.includes('청단')?5:0)+(has(s,3)&&s.turn===1?10:0),
    cue(side,text,delta=0){events.push({card:this.card,side,text,delta})},
    hit(n,text,mods=[]){this.damage+=n;this.cue('foe',text,-n);events.at(-1).mods=mods},
    recover(n){
      const hp=s.hp
      heal(s,n)
      this.cue('hero',hp===s.hp?'체력 최대':'회복',s.hp-hp)
    }
  }
  if(s.turn===1) turn.trigger(3)
  if(s.spirit===9&&s.turn%3===0){turn.guard+=6;turn.boosts.add('비늘 방어 +6')}
  if(valid.length&&!matchesMonth(s,id,cards[1])){
    if(s.turn!==1||!turn.trigger(12)) turn.trigger(15)
  }
  if(newSets.some(name=>sets.some(([n,ids])=>n===name&&ids.some(c=>!s.book.includes(c))))) turn.trigger(16)
  if(valid.length) turn.cue('foe',fake?'환영 제거':'행동 취소')
  for(const setName of newSets) events.push({side:'hero',text:setName+' 완성!',setName,delta:0})
  if(turn.guard) turn.cue('hero','방어 +'+turn.guard)
  if(teams.includes('초단')) turn.recover(3)
  for(const card of cards){
    turn.card=card
    const extra=turn.extra
    use(s,card,turn)
    if(kind(card)==='광'){
      if(turn.trigger(9)) turn.recover(5)
      const mirror=!s.mirror&&turn.trigger(8)
      if(teams.includes('사광')||mirror){
        if(teams.includes('사광')) turn.boosts.add('사광 ×2')
        if(mirror&&turn.pair(0)) turn.recover(5)
        const startIndex=events.length
        s.mirror=true;use(s,card,turn)
        if(events[startIndex]) events[startIndex].repeat=mirror?'요술 거울':'사광'
      }
    }
    if(!extra&&turn.extra) turn.cue('hero','추가 턴')
  }
  turn.card=undefined
  if(valid.length&&s.go){
    turn.boosts.add(s.go+'고 +'+s.go*2)
    turn.hit(s.go*2,s.go+'고')
  }
  if(s.spirit===6&&s.turn===1){turn.boosts.add('포효 +6');turn.hit(6,'장산범의 포효')}
  if(teams.includes('고도리')) turn.hit(turn.trigger(18)?16:6,'고도리')
  if(teams.includes('오광')) turn.hit(50,'오광')
  const action=intent(s,0)
  const scale=turn.pierce?0:scales(s)
  let armor=scale
  for(const event of events){
    if(!armor||event.delta>=0) continue
    const blocked=Math.min(armor,-event.delta)
    event.mods=['비늘 −'+blocked,...event.mods]
    event.delta+=blocked
    armor-=blocked
    if(!event.delta) event.text='비늘 방어'
  }
  if(s.venom) turn.hit(s.venom,'중독')
  if(s.fire) turn.hit(s.fire+(turn.trigger(17)?4:0),'화상')
  if(scale>armor) turn.boosts.add('비늘 −'+(scale-armor))
  if(scales(s)&&turn.pierce) turn.boosts.add('비늘 관통')
  s.lastHit=turn.damage-(scale-armor)
  s.fire=Math.max(0,s.fire-1)
  s.enemy-=s.lastHit
  if(s.enemy<=0&&s.stage===11&&!s.reborn){s.enemy=25;s.reborn=true;turn.cue('foe','부활',25)}
  if(s.enemy<=0){
    const hp=s.hp
    victory(s)
    turn.trigger(2)
    if(s.hp>hp){turn.trigger(4);turn.cue('hero','승리 회복',s.hp-hp)}
  }
  // Capture both sides before retaliation. Net HP alone loses healing followed
  // by damage, and queue[0] can change when a card is matched or replaced.
  const player={
    hp:s.hp,enemy:Math.max(0,s.enemy),
    hero:summarize(events,'hero'),foe:summarize(events,'foe')
  }
  // Only count hits that actually land before knockout or resurrection.
  let remaining=start.foe,hits=0,damage=0
  for(const e of events) if(e.side==='foe'&&e.delta<0&&remaining>0){
    hits++;damage+=Math.min(remaining,-e.delta);remaining+=e.delta
  }
  const report={player,reply:null,events,cards,start,hits,damage,newSets,triggers,boosts:[...turn.boosts],
    slot:valid.length?target:null,
    extra:turn.extra,uncertain:turn.randomReply&&!turn.extra&&s.enemy>0}
  if(s.enemy<=0){
    s.finisher=[start.hero<=s.max*.1&&'기사회생!',hits>1&&hits+'연타',damage+' 피해',s.flawless&&'무피해 승리 +5냥'].filter(Boolean).join(' · ')
    return report
  }
  if(report.uncertain) return report
  s.frozen=false
  let loss=0
  if(!turn.extra){
    const card=s.queue[0],evaded=action>0&&s.evade
    const blocked=action>0&&!evaded?Math.min(action,turn.guard):0
    const charm=s.charm,revived=s.revived
    if(action<0) s.enemy=Math.min(s.enemyMax,s.enemy-action)
    if(action>0){
      if(!evaded) turn.trigger(7)
      loss=s.evade?0:Math.max(0,action-turn.guard)
      s.evade=false
      if(loss){
        if([1,5].includes(s.stage)) s.frozen=true
        if(s.stage===2&&s.hand.length&&!preview) s.hand[0]=draw(s)
        if(s.stage===4) s.poison+=2
        if(s.stage===10) s.enemy=Math.min(s.enemyMax,s.enemy+Math.floor(loss/2))
      }
    }
    const hit=loss,poison=s.poison
    loss+=poison+(s.go===3?2:0)
    s.poison=Math.max(0,s.poison-1)
    if(loss>0) s.flawless=false
    hurt(s,loss)
    const response=[]
    const add=(text,delta=0,side='hero')=>response.push({side,text,delta})
    if(evaded) add('회피!')
    if(blocked) add('방어 '+blocked)
    if(hit) add('피해',-hit)
    if(s.frozen) add('교환 불가')
    if(hit&&s.stage===2) add('손패 교체')
    if(s.enemy>player.enemy) add(action<0?'회복':'흡수',s.enemy-player.enemy,'foe')
    else if(action<0) add('체력 최대',0,'foe')
    if(poison) add('맹독',-poison)
    if(s.go===3) add('3고',-2)
    if(!charm&&s.charm){turn.trigger(11);add('부적 발동',1)}
    if(!revived&&s.revived){turn.trigger(14);add('부활',s.hp)}
    report.reply={card,action,hp:s.hp,enemy:s.enemy,events:response,
      hero:summarize(response,'hero'),foe:summarize(response,'foe')}
    s.queue.shift()
  }
  if(preview) return report
  const reply=report.reply
  s.log=[hits>1&&hits+'연타',damage&&'피해 '+damage,fake&&'환영 제거',
    ...player.foe.filter(t=>!t.startsWith('피해')&&t!=='환영 제거'),...player.hero,
    ...Array.from(triggers,i=>relics[i][0]),
    reply?.card!=null&&'적 '+month(reply.card)+'월 '+kind(reply.card),
    ...(reply?.foe||[]),reply?.hero.length&&'나에게 '+reply.hero.join(' · ')].filter(Boolean).join(' · ')
  s.turn++;s.swaps=0;refill(s)
  return report
}
export const cash=s=>s.pot*[1,2,3,5][s.go]
function advance(s,go){
  if(go){
    s.go++
    if(s.hero===3) s.coins+=15
  }else{
    s.coins+=cash(s)
    if(s.go===3){
      const reward=opportunities(s,1,true)[0]
      if(reward==null) s.coins+=35
      else gain(s,reward)
    }
    s.go=0;s.pot=0;heal(s,12)
  }
  if(spirits[s.stage]){
    s.book=s.book.includes(s.keep)?[s.keep]:[]
    s.spirit=s.keep==='spirit'?s.stage:null
    s.keep=null
  }
  s.stage++
  s.offers=opportunities(s,3,s.stage%3===1)
  s.phase=s.offers.length&&s.stage%3!==0?'treasure':'road'
  s.event=pick([0,1,2])
  s.shop=opportunities(s,2)
}
export function step(s,cmd,arg,target){
  switch(s.phase){
    case 'won':
      if(cmd==='nextYear'){
        Object.assign(s,{year:s.year+1,stage:1,hp:s.max,coins:15,book:[],keep:null,spirit:null})
        begin(s)
      }
      break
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
      }else if(cmd==='play') return play(s,arg,target)
      break
    case 'reward':
      if(spirits[s.stage]&&cmd==='inherit') s.keep=s.keep==='spirit'?null:'spirit'
      if(spirits[s.stage]&&cmd==='keep'&&s.book.includes(arg)) s.keep=s.keep===arg?null:arg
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
