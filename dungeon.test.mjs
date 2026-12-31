import {test} from 'node:test'
import assert from 'node:assert/strict'
import {newRun,step,targets,mountDungeon} from './dungeon.js'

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
