import {test} from 'node:test'
import assert from 'node:assert/strict'
import {newRun,step,targets,forecast,exchangeLimit,intent,enemyHealth} from '../src/games/dungeon/engine.js'
import {screen,book} from '../src/games/dungeon/view.js'
import {relicArt,heroArt} from '../src/games/dungeon/art.js'
import {relics,heroes} from '../src/games/dungeon/data.js'
import {details} from '../src/games/dungeon/tactics.js'
import {battleFrames,frameDuration,highlight,playback} from '../src/games/dungeon/battleFx.js'
import {mountDungeon} from '../src/games/dungeon/index.js'

function fight(stage=1){
  const s=newRun(1)
  s.stage=stage
  s.offers=[2]
  step(s,'take',2)
  s.hand=[2,6,10,14,18]
  s.queue=[3,7,11]
  s.deck=Array.from({length:24},(_,i)=>i+24)
  return s
}
test('월이 맞는 패 두 장의 효과와 수집, 현재 또는 미래 행동 취소',()=>{
  const s=fight()
  assert.deepEqual(targets(s,2),[0])
  step(s,'play',0)
  assert.deepEqual(s.book,[2,3])
  assert.equal(s.enemy,s.enemyMax-16)
  assert.equal(s.hp,s.max)
  assert.equal(s.queue[0],7)
  assert.equal(s.hand.length,5)
  const other=fight()
  step(other,'play',1,1)
  assert.equal(other.queue[0],null)
  assert.equal(other.hp,other.max-5)
  assert.deepEqual(other.book,[6,7])
  step(other,'play',0)
  assert.equal(other.hp,other.max-5)
  assert.deepEqual(other.book,[6,7])
})
test('패 사용과 반격을 구분해 실제 회복, 방어, 피해와 사용한 적 패를 남긴다',()=>{
  const s=fight(4)
  s.hp=s.max-2
  s.hand[0]=36
  s.queue[0]=0
  const {player,reply}=step(s,'play',0)
  assert.equal(player.hp,s.max)
  assert.deepEqual(player.hero,['방어 +10','회복 +2'])
  assert.equal(reply.card,0)
  assert.equal(reply.action,13)
  assert.deepEqual(reply.hero,['방어 10','피해 −3','맹독 −2'])
  assert.equal(reply.hp,s.max-5)
  assert.equal(s.queue[0],7)
})
test('연타, 맞춰 먹은 패와 중독 피해를 순서대로 재생해도 합계가 일치한다',()=>{
  const s=fight(9)
  s.turn=3
  s.hand[0]=8
  s.queue=[9,7,11]
  s.venom=2
  s.book=[0,28]
  const {events,cards,reply}=step(s,'play',0,0)
  assert.deepEqual(cards,[8,9])
  assert.deepEqual(events.filter(e=>e.card===8).map(e=>e.delta),[-2,-7,-8,-7])
  assert.deepEqual(events.filter(e=>e.card===9).map(e=>e.text),['공격','화상 +3'])
  assert.deepEqual(events.slice(-2).map(e=>e.text),['중독','화상'])
  assert.equal(-events.reduce((n,e)=>n+e.delta,0),s.lastHit)
  assert.equal(reply.card,null)
})
test('적 회복은 내 공격 뒤의 실제 회복량을 표시하고 회피한 공격은 피해를 주지 않는다',()=>{
  const s=fight()
  s.hand[0]=24
  s.queue[0]=1
  s.turn=2
  const {player,reply}=step(s,'play',0)
  assert.deepEqual(player.foe,['피해 −12'])
  assert.equal(player.enemy,s.enemyMax-12)
  assert.deepEqual(reply.foe,['회복 +6'])
  assert.equal(reply.enemy,s.enemyMax-6)
  s.hand[0]=16
  assert.deepEqual(step(s,'play',0).reply.hero,['회피!'])
  assert.equal(s.hp,s.max)
})
test('현재 패 취소, 패 교체, 추가 턴과 격파 때 이미 사라진 적 패를 재생하지 않는다',()=>{
  const s=fight()
  assert.equal(step(s,'play',0).reply.card,null)
  s.hand[0]=45
  assert.equal(step(s,'play',0).reply,null)
  s.hand[0]=44
  const next=s.deck.at(-1)
  assert.equal(step(s,'play',0).reply.card,next)
  s.enemy=1
  assert.equal(step(s,'play',0).reply,null)
})
test('같은 달 후보를 선택하고 교환 한도와 유물 효과를 적용한다',()=>{
  const s=fight()
  s.queue=[0,3,11]
  assert.deepEqual(targets(s,2),[0,1])
  step(s,'play',0,1)
  assert.deepEqual(s.book,[2,3])
  assert.equal(s.hp,s.max-10)
  assert.equal(s.frozen,true)
  step(s,'swap',0)
  assert.equal(s.swaps,0)
  s.frozen=false
  step(s,'swap',0)
  step(s,'swap',0)
  assert.equal(s.swaps,1)
  s.relics.push(1)
  step(s,'swap',0)
  assert.equal(s.swaps,2)
})
test('3고 뒤 보상, 새 계절과 유물, 가게의 엽전',()=>{
  const s=fight()
  for(let i=1;i<=3;i++){
    s.enemy=1
    step(s,'play',0)
    assert.equal(s.phase,'reward')
    step(s,'go')
    assert.equal(s.go,i)
    if(s.stage===4) assert.deepEqual(s.book,[])
    if(s.phase==='treasure') step(s,'take',s.offers[0])
    step(s,'battle')
    assert.equal(s.phase,'fight')
    s.hand=[2,6,10,14,18];s.queue=[3,7,11]
  }
  s.enemy=1
  step(s,'play',0)
  const {coins,pot}=s
  step(s,'go')
  assert.equal(s.phase,'reward')
  step(s,'stop')
  assert.equal(s.coins,coins+pot*5)
  assert.equal(s.pot,0)
  assert.equal(s.go,0)
  if(s.phase==='treasure') step(s,'take',s.offers[0])
  step(s,'shop')
  const item=s.shop[0],cash=s.coins
  step(s,'buy',item)
  step(s,'buy',item)
  assert.equal(s.coins,cash-35)
  assert.ok(s.relics.includes(item))
})
test('구미호 환영, 불사조 부활, 저승사자 월 변경과 결말',()=>{
  const fox=fight(3)
  step(fox,'play',2,2)
  assert.deepEqual(fox.book,[])
  assert.equal(fox.queue[1],null)
  const bird=fight(11)
  bird.enemy=1
  step(bird,'play',0)
  assert.equal(bird.enemy,25)
  bird.enemy=1
  step(bird,'play',0)
  assert.equal(bird.phase,'reward')
  const boss=fight(12)
  boss.enemy=1
  assert.deepEqual(targets(boss,6),[0])
  step(boss,'play',1)
  assert.equal(boss.phase,'won')
  assert.equal(boss.wins,12)
})
test('연말 정산 뒤 다음 해에는 유물과 누적 기록을 유지하고 계절과 전투 상태를 초기화한다',()=>{
  const s=fight(12)
  Object.assign(s,{enemy:1,hp:8,go:3,pot:50,coins:80,flawless:false,spirit:9,book:[4,12],
    revived:true,poison:4,frozen:true,relics:[14,19],max:105})
  step(s,'play',1)
  assert.deepEqual([s.phase,s.wins,s.coins,s.pot,s.go,s.points],['won',12,530,0,0,1738])
  const html=screen(s,12,s,-1,-1,String,'')
  assert.match(html,/2년차 1월 도전/)
  assert.match(html,/체력 38 → 96/)
  step(s,'nextYear')
  assert.deepEqual([s.phase,s.year,s.stage,s.turn,s.hp,s.coins],['fight',2,1,1,105,15])
  assert.deepEqual([s.wins,s.points,s.relics,s.revived],[12,1738,[14,19],true])
  assert.deepEqual([s.book,s.spirit,s.poison,s.frozen],[[],null,0,false])
  assert.equal(new Set([...s.hand,...s.queue,...s.deck]).size,48)
  assert.equal(s.enemy,96)
  step(s,'nextYear')
  assert.equal(s.year,2)
  s.queue=[3,7,11];s.hand=[2,6,10,14,18]
  assert.equal(intent(s,0),9)
  const p=forecast(s,1,1)
  step(s,'play',1,1)
  assert.equal(s.hp,96)
  assert.deepEqual([p.hp,p.enemy],[s.hp,s.enemy])
  s.enemy=1
  step(s,'play',0)
  assert.equal(s.wins,13)
  assert.match(screen(null,13,s,-1,-1,String,''),/최고 기록　2년차 1월 격파/)
})
test('모든 유물을 모은 뒤 3고 스톱 보상과 산신령의 선물을 엽전으로 안내하고 지급한다',()=>{
  const s=fight(4)
  Object.assign(s,{year:2,enemy:1,go:3,relics:relics.map((_,i)=>i)})
  step(s,'play',0)
  const coins=s.coins+s.pot*5
  assert.match(screen(s,16,s,-1,-1,String,''),/추가 35냥/)
  step(s,'stop')
  assert.equal(s.coins,coins+35)
  s.event=2
  step(s,'event')
  assert.match(screen(s,16,s,-1,-1,String,''),/산신령이 10냥/)
  step(s,'chance')
  assert.equal(s.coins,coins+45)
})
test('여러 해를 완주해도 12월에서 1월로 이어지고 유물 소진 뒤에도 매달 진행된다',()=>{
  const s=fight(12)
  s.relics=relics.map((_,i)=>i)
  for(let year=2;year<=4;year++){
    s.enemy=1;s.hand[0]=24
    step(s,'play',0)
    assert.equal(s.wins,(year-1)*12)
    step(s,'nextYear')
    for(let month=1;month<=12;month++){
      assert.deepEqual([s.year,s.stage,s.phase],[year,month,'fight'])
      assert.ok(s.enemyMax>enemyHealth(month,year-1))
      if(month===12) break
      s.enemy=1;s.hand[0]=24;s.reborn=true
      step(s,'play',0)
      step(s,'stop')
      assert.equal(s.phase,'road')
      step(s,'battle')
    }
  }
})
test('서로 다른 인물과 선택으로 진행해도 실제 카드가 중복되지 않고 여정이 끝난다',()=>{
  for(let i=0;i<28;i++){
    let s=newRun(i%7)
    for(let k=0;k<600&&!['won','lost'].includes(s.phase);k++){
      s=JSON.parse(JSON.stringify(s))
      switch(s.phase){
        case 'start':case 'treasure':step(s,'take',s.offers[0]);break
        case 'reward':step(s,i%2&&s.go<3?'go':'stop');break
        case 'road':step(s,i%3?'event':'shop');break
        case 'event':step(s,s.coins<10?'battle':'chance');break
        case 'shop':case 'story':step(s,'battle');break
        case 'fight':{
          const cards=s.hand.concat(s.queue,s.deck).filter(x=>x!==null)
          assert.equal(cards.length,new Set(cards).size)
          assert.ok(cards.every(id=>id>=0&&id<48))
          const idx=s.hand.findIndex(id=>targets(s,id).includes(0))
          step(s,'play',Math.max(0,idx))
          assert.ok(s.hp>=0&&s.hp<=s.max)
          break
        }
        default:assert.fail(s.phase)
      }
    }
    assert.ok(['won','lost'].includes(s.phase))
  }
})
test('기본 수동 진행, 자동 속도 변경과 자동 해제 시 대기 중인 타이머 취소',async t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  const player=playback()
  let steps=0
  const tick=async ms=>{t.mock.timers.tick(ms);await Promise.resolve()}
  const wait=()=>player.wait(1200).then(()=>steps++)
  const first=wait()
  await tick(60000)
  assert.equal(steps,0)
  player.next()
  await first
  assert.equal(steps,1)
  wait()
  player.configure(true,2)
  await tick(599)
  assert.equal(steps,1)
  await tick(1)
  assert.equal(steps,2)
  wait()
  player.configure(false,2)
  await tick(60000)
  assert.equal(steps,2)
  player.configure(true,1)
  player.next()
  player.configure(false,1)
  wait()
  await tick(60000)
  assert.equal(steps,3)
  player.next()
  await tick(1)
  assert.equal(steps,4)
})
test('결정타와 격파는 실제 전투 승리에만 표시한다',()=>{
  for(const stage of [9,11]){
    const s=fight(stage)
    s.enemy=1
    const r=step(s,'play',0)
    const cues=battleFrames(r).map(frame=>highlight(frame,r)).filter(Boolean)
    assert.deepEqual(cues,stage===9?['finish','victory']:[])
  }
})
test('한 번에 홍단과 삼광을 완성하면 족보마다 한 단계씩 보여 준다',()=>{
  const s=fight()
  Object.assign(s,{hand:[9,6,16,41,21],queue:[8,7,11],book:[1,5,0,28]})
  const report=step(s,'play',0,0)
  const frames=battleFrames(report).filter(frame=>highlight(frame,report)==='set')
  assert.deepEqual(frames.map(f=>f.text),['홍단 완성!','삼광 완성!'])
  assert.deepEqual(frames[0].hp,frames[1].hp)
})
test('같은 달에 현재 행동 차단과 다음 광의 9연타를 미리 비교한다',()=>{
  const s=fight(9)
  Object.assign(s,{hand:[10,6,16,41,21],queue:[11,8,29],hp:14,enemy:80,turn:3,book:[0,28],relics:[0,8]})
  const saved=structuredClone(s)
  const safe=forecast(s,0,0),risk=forecast(s,0,1)
  assert.deepEqual([safe.damage,safe.hp,safe.enemy],[16,14,64])
  assert.deepEqual([risk.damage,risk.hp,risk.enemy,risk.hits],[71,1,9,9])
  assert.deepEqual(risk.newSets,['삼광'])
  assert.ok(risk.triggers.has(8))
  assert.match(details(s,0,1),/요술 거울/)
  const html=screen(s,9,null,0,1,String,'')
  for(const phrase of ['삼광 완성!','비늘 −6','9연타','나 14 → 1','71 피해 · 체력 1 남음','18 취소']) assert.ok(html.includes(phrase),phrase)
  assert.deepEqual(s,saved)
  const report=step(s,'play',0,1)
  assert.deepEqual(report.events,risk.events)
  assert.deepEqual(report.reply,risk.reply)
  const frames=battleFrames(report)
  assert.deepEqual([...new Set(frames.map(frame=>highlight(frame,report)).filter(Boolean))],['set','combo','echo'])
  assert.deepEqual([...new Set(frames.map(f=>f.phase))],['준비','내 패','먹은 패','적 행동','결과'])
  assert.equal(frames.find(f=>f.text==='요술 거울 재발동').hits,5)
  assert.deepEqual(frames.find(f=>f.text==='공격').mods,['비늘 −6','삼광 ×1.5','막걸리 +3'])
  assert.deepEqual(frames.at(-1).hp,{hero:1,foe:9})
  assert.equal(frames.at(-1).damage,71)
  const timings=frames.map((frame,i)=>frameDuration(frame,frames[i+1]))
  assert.ok(Math.min(...timings)>=440)
  assert.equal(timings[frames.findIndex(f=>f.text==='삼광 완성!')],1650)
  assert.equal(timings.at(-2),1500)
  assert.equal(timings.at(-1),1900)
})
test('중앙 연출은 부활 이전의 초과 피해를 빼고 실제 체력과 타수를 표시한다',()=>{
  const s=fight(11)
  s.enemy=2
  s.hand[0]=8
  s.queue=[9,7,11]
  const frames=battleFrames(step(s,'play',0,0))
  assert.equal(frames.at(-1).damage,2)
  assert.equal(frames.at(-1).hits,1)
  assert.equal(frames.at(-1).hp.foe,25)
  assert.equal(frames.at(-2).text,'부활')
})
test('패 교체가 있어도 미리보기는 난수와 덱을 쓰지 않으며 비광의 반격은 미정이다',t=>{
  const s=fight(2)
  s.deck=[]
  s.hand=[44,4,20,45,46]
  s.last=44
  const saved=structuredClone(s)
  t.mock.method(Math,'random',()=>assert.fail('미리보기 중 난수 사용'))
  for(const i of [0,2]){
    const p=forecast(s,i)
    assert.equal(p.uncertain,true)
    assert.equal(p.hp,null)
    assert.equal(p.enemy,null)
  }
  assert.match(screen(s,2,null,0,-1,String,''),/반격 미정/)
  assert.deepEqual(s,saved)
  s.enemy=1
  assert.equal(forecast(s,0).enemy,0)
  s.enemy=40;s.hero=6
  assert.equal(forecast(s,0).hp,s.hp)
})
test('12개 고개에서 모든 패의 확정 예측은 실제 판정과 일치한다',()=>{
  for(let stage=1;stage<=12;stage++) for(let id=0;id<48;id++){
    const s=fight(stage)
    const ids=Array.from({length:47},(_,i)=>(i+id+1)%48)
    s.queue=[ids[6],ids[0],ids[10]]
    s.hand=[id,...ids.slice(1,5)]
    s.deck=ids.filter(c=>!s.queue.includes(c)&&!s.hand.includes(c))
    Object.assign(s,{turn:3,hero:id%7,hp:1+id%14,enemy:1+id,poison:id%3,fire:id%4,go:id%4,
      relics:id%2?[3,7,8,9,11,14,15]:[5,6,10,16,17],book:[0,1,5,28],venom:1})
    const saved=structuredClone(s)
    const slots=targets(s,id)
    for(const slot of slots.length?slots:[undefined]){
      const p=forecast(s,0,slot)
      const next=structuredClone(s),r=step(next,'play',0,slot)
      assert.deepEqual(s,saved)
      if(p.uncertain) continue
      assert.deepEqual([p.hp,p.enemy],[next.hp,Math.max(0,next.enemy)])
      assert.deepEqual(p.reply,r.reply)
      assert.deepEqual(p.events,r.events)
      assert.deepEqual(p.triggers,r.triggers)
      const end=battleFrames(r).at(-1)
      assert.deepEqual(end.hp,{foe:p.enemy,hero:p.hp})
      assert.deepEqual([end.hits,end.damage],[p.hits,p.damage])
    }
  }
})
test('계절 변화 시 족보 한 장 또는 다음 계절의 능력만 남긴다',()=>{
  const s=fight(3)
  s.book=[0,28];s.enemy=1
  step(s,'play',0)
  step(s,'inherit')
  step(s,'keep',0)
  step(s,'keep',47)
  const saved=JSON.parse(JSON.stringify(s))
  step(saved,'go')
  assert.deepEqual(saved.book,[0])
  assert.equal(saved.spirit,null)
  step(s,'inherit')
  step(s,'stop')
  assert.deepEqual(s.book,[])
  assert.equal(s.spirit,3)
  assert.equal(exchangeLimit(s),2)
  s.turn=2
  assert.equal(exchangeLimit(s),1)
  s.stage=6;s.phase='reward'
  step(s,'stop')
  assert.equal(s.spirit,null)
})
test('두 유물 조합과 요괴 능력, 고 추가 피해와 무피해 보상',()=>{
  const s=fight(4)
  Object.assign(s,{hand:[8,1,16,41,21],relics:[8,9,6,17],hp:30,spirit:6,go:1,enemy:60})
  const p=forecast(s,0)
  assert.equal(p.player.hp,40)
  assert.equal(p.damage,40+8+2+6) // 광 두 번, 맞춰 먹은 피, 1고, 포효
  assert.ok(p.boosts.includes('봉황의 거울'))
  s.book=[0,28,40]
  assert.equal(forecast(s,0).player.hp,40)
  s.book=[]
  assert.ok(forecast(s,1).boosts.includes('불꽃 부채'))
  s.turn=3;s.spirit=9
  assert.ok(forecast(s,0).player.hero.includes('방어 +6'))
  const coins=s.coins
  s.enemy=1
  step(s,'play',0)
  assert.equal(s.coins,coins+5)
  const damaged=fight()
  step(damaged,'play',4)
  damaged.enemy=1;damaged.hp=damaged.max
  step(damaged,'play',0)
  assert.equal(damaged.coins,coins)
})
test('유물과 인물은 각각 고유한 그림을 쓰고 유물 선택과 도감에 같은 그림이 나온다',()=>{
  const art=relics.map((_,id)=>relicArt(id))
  assert.equal(new Set(art).size,relics.length)
  assert.equal(new Set(heroes.map((_,id)=>heroArt(id))).size,heroes.length)
  const s=newRun()
  const start=screen(s,0,null,-1,-1,String,'')
  for(const id of s.offers) assert.ok(start.includes(art[id]))
  const html=book(s,1)
  assert.match(html,/sheet:1" aria-pressed="true"/)
  for(const svg of art){
    assert.ok(!svg.includes('undefined'))
    assert.ok(html.includes(svg))
  }
})
test('족보와 유물에 수집 현황, 여의주, 봉인, 중복 피, 완성 조합과 소모 상태를 표시한다',()=>{
  const s=fight(12)
  Object.assign(s,{enemy:30,book:[1,5,9,4,12,41,47,2],relics:[16,8,9,14,18],revived:true,mirror:true})
  const saved=structuredClone(s)
  const html=book(s)
  for(const text of ['봉인','3장 수집','여의주','발동 중','매 턴 공격 16','5 / 10','11월 ×2','12월 ×2','조합 완성','사용 완료','소진','한 달 뒤의 패로 대응']){
    assert.ok(html.includes(text),text)
  }
  assert.match(html,/dg-tile dg-owned"><span class="card arcCard" data-id="4"/)
  assert.match(html,/dg-tile dg-wanted"><span class="card arcCard" data-id="29"/)
  assert.deepEqual(s,saved)
})
test('여정을 저장하고 이어서 한 번만 결과를 전송한다',()=>{
  const store=new Map()
  globalThis.localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}
  const key='godory.dungeon.v1',root={
    addEventListener(_,fn){this.click=cmd=>fn({target:{closest:()=>({dataset:{dg:cmd}})}})},
    removeEventListener(){},replaceChildren(){}
  }
  const results=[]
  const context={card:id=>String(id),sound:()=>{},finish:data=>results.push(data)}
  try{
    const dispose=mountDungeon(root,context)
    root.click('hero:0')
    assert.equal(JSON.parse(store.get(key)).phase,'start')
    dispose()
    const boss=fight(12)
    delete boss.flawless
    delete boss.year
    boss.enemy=1
    store.set(key,JSON.stringify(boss))
    const close=mountDungeon(root,context)
    root.click('resume')
    root.click('select:0')
    root.click('swap')
    const swapped=JSON.parse(store.get(key))
    root.click('select:0')
    assert.equal(root.innerHTML,screen(swapped,0,swapped,0,-1,context.card,''))
    root.click('select:1')
    root.click('play')
    assert.equal(results.length,1)
    assert.ok(results[0].win)
    assert.equal(JSON.parse(store.get(key)).phase,'won')
    assert.equal(store.get('godory.dungeon.meta.v1'),'12')
    close()
    const reopen=mountDungeon(root,context)
    root.click('resume')
    assert.equal(results.length,1)
    root.click('nextYear')
    const jan=JSON.parse(store.get(key))
    assert.deepEqual([jan.year,jan.stage,jan.enemy],[2,1,96])
    reopen()
    const again=mountDungeon(root,context)
    root.click('resume')
    assert.match(root.innerHTML,/2년차 · 1턴/)
    assert.equal(results.length,1)
    again()
    store.set(key,JSON.stringify({...boss,year:2,wins:23}))
    const end=mountDungeon(root,context)
    root.click('resume')
    root.click('select:1')
    root.click('play')
    root.click('restart')
    assert.equal(results.length,2)
    assert.equal(store.has(key),false)
    assert.equal(store.get('godory.dungeon.meta.v1'),'24')
    end()
  }finally{delete globalThis.localStorage}
})
