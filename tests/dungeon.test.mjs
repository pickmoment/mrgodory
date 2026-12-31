import {test} from 'node:test'
import assert from 'node:assert/strict'
import {newRun,step,targets} from '../src/games/dungeon/engine.js'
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
    boss.enemy=1
    store.set(key,JSON.stringify(boss))
    const close=mountDungeon(root,context)
    root.click('resume')
    root.click('select:1')
    root.click('play')
    assert.equal(results.length,1)
    assert.ok(results[0].win)
    assert.equal(store.has(key),false)
    assert.equal(store.get('godory.dungeon.meta.v1'),'12')
    close()
  }finally{delete globalThis.localStorage}
})
