import test from 'node:test'
import assert from 'node:assert/strict'
import {gameIds,localDate,schedule,compareScore,saveRound,total,streakAt,rank,scoresFor} from '../src/games/dojo/progress.js'

const play=(state,date,id)=>saveRound(state,{id,date,daily:true,score:80,win:false})

test('매일 다섯 종목을 중복 없이 선정하며 같은 날짜에는 순서도 같다',()=>{
  const seen=new Set()
  for(let i=1;i<=31;i++){
    const date=localDate(new Date(2027,0,i,0,1))
    assert.equal(date,'2027-01-'+String(i).padStart(2,'0'))
    const day=schedule(date)
    assert.deepEqual(day,schedule(date))
    assert.equal(new Set(day).size,5)
    for(const id of day) seen.add(id)
  }
  assert.deepEqual(seen,new Set(gameIds))
})

test('완료한 판부터 재개하고 중복 결과를 제외한다. 자유 놀이는 도전에 영향을 주지 않는다',()=>{
  let state={}
  const date='2026-12-31',ids=schedule(date)
  saveRound(state,{date,id:'math',score:100,win:true})
  assert.deepEqual(scoresFor(state,date),[])
  ids.forEach((id,i)=>{
    assert.equal(play(state,date,id),i===4)
    state=JSON.parse(JSON.stringify(state))
    assert.equal(play(state,date,id),false)
    assert.equal(scoresFor(state,date).length,i+1)
    assert.equal(streakAt(state,date),i===4?1:0)
  })
  assert.equal(total(scoresFor(state,date)),400)
  assert.equal(state.points,500)
  assert.equal(rank(state),1)
  assert.equal(state.stats.math.wins,1)
  assert.equal(state.stats.math.best,100)
  assert.deepEqual(scoresFor(state,'2027-01-01'),[])
})

test('연말과 윤일을 넘어 연속 기록이 이어지고 하루를 건너뛰면 최장 기록만 남는다',()=>{
  const state={}
  for(const first of [new Date(2026,11,30),new Date(2028,1,27)]){
    assert.equal(streakAt(state,localDate(first)),0)
    for(let i=1;i<=7;i++){
      const date=localDate(first)
      for(const id of schedule(date)) play(state,date,id)
      assert.equal(state.streak,i)
      first.setDate(first.getDate()+1)
    }
  }
  for(const id of schedule('2028-03-12')) play(state,'2028-03-12',id)
  assert.equal(state.streak,1)
  assert.equal(state.bestStreak,7)
  for(const stats of Object.values(state.stats)) assert.ok(stats.recent.length<=7)
})

test('친구 비교는 오늘 날짜의 0~500점만 허용한다',()=>{
  const date='2027-01-01'
  const score=s=>compareScore(new URLSearchParams('dojo='+date+'&score='+s),date)
  assert.equal(score('0'),0)
  assert.equal(score('500'),500)
  for(const s of ['-1','501','1.5','','xyz','<div>']) assert.equal(score(s),null)
  assert.equal(compareScore(new URLSearchParams('dojo=2026-12-31&score=200'),date),null)
})
