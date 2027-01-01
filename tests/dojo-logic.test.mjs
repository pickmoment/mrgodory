import test from 'node:test'
import assert from 'node:assert/strict'
import {score,month,bonusSets} from '../src/cards/model.js'
import {randomShuffle} from '../src/cards/shuffle.js'
import * as sudoku from '../src/games/dojo/sudoku.js'
import * as math from '../src/games/dojo/math.js'
import * as tactics from '../src/games/dojo/tactics.js'

function seeded(state){
  return ()=>((state=Math.imul(1664525,state)+1013904223)>>>0)/4294967296
}
const unique=xs=>assert.equal(new Set(xs).size,xs.length)

test('화투 스도쿠 · 행, 열, 구역의 월은 중복되지 않고 해가 유일하다',()=>{
  for(const level of [1,2,3]){
    const rng=seeded(level)
    for(let i=0;i<36;i++){
      const {n,cells,months,answer}=sudoku.puzzle(level,rng)
      unique(months)
      assert.equal(sudoku.solutions(cells,n),1)
      assert.ok(cells.every((x,i)=>!x||x===answer[i]))
      assert.ok(cells.includes(0))
      for(let j=0;j<n;j++){
        unique(answer.slice(j*n,(j+1)*n))
        unique(answer.filter((_,k)=>k%n===j))
        unique(answer.filter((_,k)=>Math.floor(k/(2*n))===Math.floor(j/2)&&Math.floor((k%n)/(n/2))===j%2))
      }
    }
  }
  assert.equal(sudoku.solutions(Array(16).fill(0),4),2)
})

test('화투 계산왕 · 서로 다른 월을 한 번씩 써서 목표 수에 도달한다',()=>{
  assert.equal(math.calculate([4,'+',2,'×',3]),18)
  for(const level of [1,2,3]){
    const rng=seeded(level)
    for(let i=0;i<100;i++){
      const {cards,months,count,ops,steps,target}=math.equation(level,rng)
      unique(months)
      assert.deepEqual(cards.map(month),months)
      assert.equal(steps.length,count*2-1)
      unique(steps.filter((_,i)=>!(i%2)))
      assert.ok(steps.every((v,i)=>(i%2?ops:months).includes(v)))
      assert.ok(target>=1&&target<=99)
      assert.equal(math.calculate(steps),target)
    }
  }
})

test('고도리 한 수 · 원본 48장으로 구성되며 한 가지 선택만 최고점이다',()=>{
  for(const level of [1,2,3]){
    const rng=seeded(level)
    for(let i=0;i<100;i++){
      const {owned,pairs,count,best}=tactics.scenario(level,i?rng:()=>0,bonusSets[i%4])
      unique([...owned,...pairs.flat()])
      unique(pairs.map(([a])=>month(a)))
      assert.ok(pairs.every(([a,b])=>month(a)===month(b)))
      const moves=tactics.rankedMoves(owned,pairs,count)
      assert.equal(moves.length,count===1?pairs.length:pairs.length*(pairs.length-1)/2)
      assert.deepEqual(best,moves[0])
      assert.ok(best.result.base>moves[1].result.base)
      assert.deepEqual(best.result,score(owned.concat(best.indices.flatMap(i=>pairs[i]))))
    }
  }
})

function daily(game){
  const events=new EventTarget()
  const results=[]
  const signal=new AbortController().signal
  game.mount({card:String,root:events,signal,level:1,daily:true,sound:()=>{},finish:r=>results.push(r),rng:seeded(1)})
  function click(key){
    events.closest=()=>({dataset:{key}})
    events.dispatchEvent(Object.assign(new Event('click'),{detail:1}))
  }
  return {results,click}
}

test('오늘의 도전 · 동일한 시드의 해법으로 풀면 세 게임 모두 100점을 한 번만 기록한다',()=>{
  const s=daily(sudoku)
  const {cells,answer}=sudoku.puzzle(1,seeded(1),true)
  cells.forEach((x,i)=>{if(!x) s.click('pick'+(answer[i]-1))})
  s.click('result')
  s.click('result')
  const m=daily(math),mr=seeded(1)
  const t=daily(tactics),tr=seeded(1),order=randomShuffle([...bonusSets],tr)
  for(let round=0;round<2;round++){
    const {steps,months,ops}=math.equation(1,mr)
    steps.forEach((x,i)=>m.click(i%2?'op'+ops.indexOf(x):'pick'+months.indexOf(x)))
    const {best}=tactics.scenario(1,tr,order[round])
    t.click('pair'+best.indices[0])
    for(const game of [m,t]){
      game.click('submit')
      game.click('submit')
      game.click('next')
    }
  }
  for(const {results} of [s,m,t]){
    assert.equal(results.length,1)
    assert.equal(results[0].score,100)
    assert.equal(results[0].win,true)
  }
})

test('힌트와 실수는 감점되고 오답을 제출한 뒤에는 정답으로 바꿀 수 없다',()=>{
  const s=daily(sudoku)
  const {cells,answer}=sudoku.puzzle(1,seeded(1),true)
  const first=cells.indexOf(0)
  const wrong=answer.find(x=>x!==answer[first]&&cells.filter(y=>y===x).length<4)
  s.click('pick'+(wrong-1))
  s.click('hint')
  cells.forEach((x,i)=>{if(!x&&i!==first) s.click('pick'+(answer[i]-1))})
  s.click('result')
  assert.equal(s.results[0].score,80)
  const t=daily(tactics),tr=seeded(1),order=randomShuffle([...bonusSets],tr)
  for(let round=0;round<2;round++){
    const {best}=tactics.scenario(1,tr,order[round])
    t.click('pair'+(best.indices[0]+1)%3)
    t.click('submit')
    t.click('pair'+best.indices[0])
    t.click('next')
  }
  assert.equal(t.results[0].score,0)
  assert.equal(t.results[0].win,false)
})
