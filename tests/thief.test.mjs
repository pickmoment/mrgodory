import test from 'node:test'
import assert from 'node:assert/strict'
import * as thief from '../src/games/thief/index.js'
import {describeMove} from '../src/arcade/travel.js'
import {moveBoard} from '../src/arcade/board.js'

const move=(id,dir=1)=>({type:'move',id,dir})
const go=id=>({type:'go',id})
const stop={type:'stop'}
const fixture=()=>({
  ...thief.create(2),at:8,hands:[[0,1,2],[4]],deck:[],stalls:Array.from({length:12},()=>[])
})
const inventory=g=>[...g.hands.flat(),...g.deck,...g.stalls.flat(),...g.bag,...g.won.flat()].sort((a,b)=>a-b)
const all=Array.from({length:48},(_,i)=>i).filter(id=>id%4!==3)

test('광도둑 · 고의 실제 이동 방향을 따라가고 스톱과 재접속에서는 반복 이동하지 않는다',()=>{
  for(const decision of [go(1),stop]){
    const g={...fixture(),rev:0,round:1}
    const start=structuredClone(g)
    moveBoard(thief,g,0,move(0))
    const first=describeMove('thief',thief,start,g)
    assert.deepEqual(first.path,[8,9,10,11,0])
    assert.deepEqual(first.loot,[0])
    const before=structuredClone(g)
    moveBoard(thief,g,0,decision)
    const next=describeMove('thief',thief,before,g)
    if(decision===stop){
      assert.equal(next.stop,true)
      assert.equal(next.path,undefined)
    }else{
      assert.deepEqual(next.path,g.last.dir===1?[0,1,2]:[0,11,10])
      assert.match(next.result,/반납/)
    }
    assert.equal(describeMove('thief',thief,start,g),null)
    assert.equal(describeMove('thief',thief,null,g),null)
  }
})
const view=(g,me)=>({...g,hands:g.hands.map((h,i)=>i===me?h:h.map(()=>-1)),deck:g.deck.map(()=>-1)})

test('광도둑 · 월마다 바닥패 한 장은 제외하고 36장 중 6장으로 장터를 시작한다',()=>{
  for(const n of [2,3,4]){
    const g=thief.create(n)
    assert.deepEqual(inventory(g),all)
    assert.equal(g.at,11)
    assert.equal(g.stalls.flat().length,6)
    assert.ok(g.stalls.every((pile,i)=>pile.every(c=>Math.floor(c/4)===i)))
    assert.deepEqual(g.hands.map(h=>h.length),Array(n).fill(3))
    assert.equal(g.deck.length,30-3*n)
  }
  assert.throws(()=>thief.create(5),RangeError)
})

test('광도둑 · 이동 전 놓은 패도 먹을 수 있고 스톱을 해야 점수에 반영된다',()=>{
  const g=fixture()
  assert.ok(thief.act(g,move(0)))
  assert.equal(g.at,0)
  assert.deepEqual(g.bag,[0])
  assert.deepEqual(thief.scores(g),[0,0])
  assert.ok(thief.act(g,stop))
  assert.deepEqual(thief.scores(g),[3,0])
  assert.equal(g.turn,1)
})

test('광도둑 · 고에서 빈칸에 가면 전부 반납하고 다음 사람에게 넘어간다',()=>{
  const g=fixture()
  thief.act(g,move(0))
  assert.ok(thief.act(g,go(1)))
  assert.ok([2,10].includes(g.at))
  assert.deepEqual(g.stalls[g.at],[0])
  assert.equal(g.last.lost,1)
  assert.equal(g.turn,1)
  assert.equal(g.go,0)
  assert.equal(g.best[0],0)
})

test('광도둑 · 2고 성공 시 자동 정산, 같은 차례에 7장 이상이면 업적 달성',()=>{
  const g=fixture()
  g.hands[0].push(5)
  g.stalls[0]=[8,12,16,20]
  for(const i of [2,10,3,1,9,11]) g.stalls[i].push(i*4+2)
  thief.act(g,move(0))
  thief.act(g,go(1))
  assert.equal(g.go,1)
  assert.ok(thief.act(g,go(2)))
  assert.deepEqual(g.hands[0],[5])
  assert.equal(g.turn,1)
  assert.equal(g.best[0],7)
  assert.equal(thief.badge(g,0),true)
  assert.equal(g.last.bank,7)
})

test('광도둑 · 한 달 독점과 광, 새, 띠 족보를 기본 점수에 더한다',()=>{
  assert.deepEqual(thief.scores({won:[[0,8,28,4,12,29,1,5,9,13,17,25,21,33,37,2],[41]]}),[56,1])
})

test('광도둑 · 차례에 맞지 않는 동작과 잘못된 패를 거부한다',()=>{
  const g=fixture()
  for(const attempts of [[stop,go(0),move(4),move(0,2),move('0'),null],[move(1),go(0),go(4)]]){
    const before=structuredClone(g)
    for(const a of attempts) assert.equal(thief.act(g,a),false)
    assert.deepEqual(g,before)
    thief.act(g,move(0))
  }
  const bad=thief.create(3)
  bad.hands[1][0]=bad.hands[0][0]
  assert.equal(thief.validView(bad),false)
  assert.equal(thief.validView({...bad,hands:{length:3}}),false)
})

test('광도둑 · 2~4인 컴퓨터 완주, 진행 중 패 수와 친구 화면 검증',()=>{
  for(const n of [2,3,4]) for(let round=0;round<15;round++){
    const g=thief.create(n)
    let count=0
    while(!g.over){
      assert.ok(thief.validView(g))
      assert.deepEqual(inventory(g),all)
      const guest=view(g,1)
      assert.ok(thief.validView(guest))
      if(round===0){
        const html=thief.render(guest,{me:1,active:g.turn===1,card:id=>'ID'+id,name:i=>'P'+i,play:JSON.stringify})
        assert.doesNotMatch(html,/undefined|NaN|ID-1/)
      }
      assert.ok(thief.act(g,thief.bot(g)))
      assert.ok(++count<=60)
    }
    assert.ok(thief.validView(g))
    assert.deepEqual(inventory(g),all)
    assert.equal(g.bag.length,0)
    assert.equal(thief.act(g,stop),false)
  }
})
