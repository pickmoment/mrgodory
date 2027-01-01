import test from 'node:test'
import assert from 'node:assert/strict'
import {month} from '../src/cards/model.js'
import {seeded} from '../src/games/dojo/progress.js'
import {pairs,flip,pairResult,chant,theft,roundResult} from '../src/games/dojo/memoryEngine.js'

test('기억의 화투는 달마다 두 장씩이고 모든 짝을 찾으면 끝난다',()=>{
  for(const level of [1,2,3]){
    const game=pairs(level,seeded('pairs'))
    const {cards,matched}=game
    assert.equal(cards.length,[8,12,20][level-1])
    assert.equal(new Set(cards).size,cards.length)
    const groups=Object.values(Object.groupBy(cards.keys(),i=>month(cards[i])))
    for(const [index,group] of groups.entries()){
      assert.equal(group.length,2)
      const [a,b]=group
      assert.equal(flip(game,a),'first')
      assert.equal(flip(game,a),undefined)
      assert.equal(flip(game,b),index===groups.length-1?'done':'pair')
      assert.equal(flip(game,b),undefined)
    }
    assert.equal(matched.size,cards.length)
    assert.equal(game.attempts,groups.length)
    assert.equal(pairResult(game).score,100)
  }
})

test('월별 짝을 만든 뒤 판 전체를 섞고 모든 짝이 붙은 배치를 방지한다',()=>{
  for(const level of [1,2,3]){
    const rng=seeded('판 섞기'),positions=new Set()
    for(let n=0;n<60;n++){
      const {cards}=pairs(level,n?rng:()=>.9999)
      positions.add(cards.findIndex((id,i)=>i>0 && month(id)===month(cards[0])))
      assert.ok(cards.some((id,i)=>i%2===0 && month(id)!==month(cards[i+1])))
    }
    assert.ok(positions.size>=5)
  }
})

test('다른 월 두 장을 확인하는 중에는 세 번째 패를 뒤집을 수 없다',()=>{
  const game=pairs(1,seeded('miss'))
  const other=game.cards.findIndex(id=>month(id)!==month(game.cards[0]))
  flip(game,0)
  assert.equal(flip(game,other),'miss')
  assert.equal(flip(game,game.cards.findIndex((_,i)=>i!==0 && i!==other)),undefined)
  assert.deepEqual(game.open,[0,other])
  assert.equal(game.matched.size,0)
  assert.equal(game.attempts,1)
  assert.equal(pairResult({...game,attempts:8}).score,75)
})

test('까치의 보기 중 원래 판에 있던 월은 사라진 패뿐이다',()=>{
  const rng=seeded('magpie')
  for(const level of [1,2,3]){
    for(let n=0;n<100;n++){
      const {cards,missing,choices}=theft(level,rng)
      assert.equal(missing.length,level)
      assert.equal(cards.length,[4,6,9][level-1])
      assert.equal(new Set(cards.map(month)).size,cards.length)
      assert.equal(new Set(choices.map(month)).size,level+3)
      const found=choices.filter(id=>cards.map(month).includes(month(id)))
      assert.deepEqual(new Set(found),new Set(missing))
    }
  }
})

test('도깨비의 주문은 같은 씨앗으로 재현되며 모든 순서가 보기에 있다',()=>{
  for(const level of [1,2,3]){
    for(const draw of [pairs,theft,chant]){
      assert.deepEqual(draw(level,seeded('도장')),draw(level,seeded('도장')))
    }
    const {cards,order}=chant(level,seeded('spell'))
    assert.equal(order.length,level+4)
    assert.equal(new Set(cards.map(month)).size,cards.length)
    assert.ok(order.every(id=>cards.includes(id)))
  }
  assert.equal(roundResult(3).score,100)
  assert.equal(roundResult(2,1).score,62)
  assert.equal(roundResult(2).win,true)
  assert.equal(roundResult(1).win,false)
  assert.equal(roundResult(0,3).score,0)
})
