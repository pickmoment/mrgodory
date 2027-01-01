import test from 'node:test'
import assert from 'node:assert/strict'
import {create,links,match,rearrange,route} from '../src/games/dojo/connectEngine.js'

const seeded=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32)
const game=(cells,cols=4)=>({...create({level:1,rng:seeded(15)}),cells,cols})
const inventory=g=>g.cells.filter(id=>id!=null).concat(g.won).sort((a,b)=>a-b)

test('화투 사천성 · 직선, 한 번, 두 번 꺾기와 판 바깥 길을 구분한다',()=>{
  const g=game([0,4,5,1, 8,null,null,9, null,null,2,3])
  assert.deepEqual(route(g,10,11),[[2,2],[3,2]])
  assert.deepEqual(route(g,7,4),[[3,1],[0,1]])
  assert.deepEqual(route(g,0,3),[[0,0],[0,-1],[3,-1],[3,0]])
  assert.deepEqual(route(g,0,2),undefined)
  assert.deepEqual(route(g,0,0),undefined)
  assert.deepEqual(route(g,0,6),undefined)
  assert.deepEqual(route(game([1,5,6,7, null,null,null,2]),0,7),[[0,0],[0,1],[3,1]])
  assert.deepEqual(route(game([1,null,6,7, 4,null,null,2]),0,7),[[0,0],[1,0],[1,1],[3,1]])
  assert.equal(route(game([4,8,12,16, 20,1,24,25, 17,13,2,9, 5,21,18,10]),5,10),undefined)
})

test('화투 사천성 · 막힌 판을 섞은 뒤에는 항상 한 쌍 이상 맞출 수 있다',()=>{
  const g=game([1,4,2,5],2)
  assert.equal(links(g).length,2)
  g.cells=[1,4,5,2]
  assert.equal(links(g).length,0)
  rearrange(g,()=>.999)
  assert.ok(links(g).length)
  assert.deepEqual(inventory(g),[1,2,4,5])
})

test('화투 사천성 · 잘못된 연결, 광과 비광, 족보 보상을 처리한다',()=>{
  const g=game([0,1,44,45,4,5,8,9])
  assert.equal(match(g,0,2),undefined)
  assert.equal(g.penalty,1)
  assert.equal(match(g,0,1).lines.length,2)
  assert.equal(match(g,2,3).rain,true)
  assert.equal(g.won.length,6)
  match(g,6,7)
  assert.equal(g.hints,5)
  assert.equal(g.best,3)
  for(const [set,field] of [[[1,5,9],'seconds'],[[21,33,37],'hints'],[[13,17,25],'shuffles']]){
    const h=game(set.flatMap(id=>[id,id+1]).concat([40,41]))
    h.timed=true
    const before=h[field]
    for(const i of [0,2,4]) match(h,i,i+1)
    assert.ok(h[field]>before)
  }
  const h=game([4,5,12,13,29,30,20,21,24,25,32,33])
  match(h,0,1)
  match(h,2,3)
  assert.equal(match(h,4,5).lines.length,4)
})

test('화투 사천성 · 모든 단계에서 같은 씨앗은 같은 판을 만들고 무작위로 진행해도 끝까지 풀린다',()=>{
  for(const level of [0,1,2,3]) for(let seed=1;seed<=40;seed++){
    const opts={daily:level===0,level},rng=seeded(seed)
    const g=create({...opts,rng}),deck=inventory(g)
    assert.deepEqual(g,create({...opts,rng:seeded(seed)}))
    assert.equal(new Set(deck).size,[12,16,36,48][level])
    while(g.won.length<deck.length){
      const moves=links(g)
      assert.ok(moves.length)
      assert.deepEqual(links(g,1),moves.slice(0,1))
      const {a,b}=moves[Math.floor(rng()*moves.length)]
      assert.ok(match(g,a,b,rng))
      assert.deepEqual(inventory(g),deck)
    }
  }
})
