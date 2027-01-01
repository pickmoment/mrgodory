import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,createRun,finalize,press,release,swipe} from '../src/games/rhythm/engine.js'

const note=(time,card=2,lane=0,kind='tap')=>({time,lane,kind,card})
const chart=(...notes)=>({notes,bpm:120,duration:(notes.at(-1)?.time??0)+2})
const tap=(run,lane,time)=>[...press(run,lane,time),...release(run,lane,time)]

test('화투 장단 · 같은 칸의 연속 패는 각각 따로 치며 가장 가까운 패를 판정한다',()=>{
  const source=chart(note(1,0),note(1.18,4),note(2,5,1))
  const held=createRun(source)
  press(held,0,1)
  assert.deepEqual(press(held,0,1.18),[])
  assert.equal(advance(held,1.33)[0].type,'miss')
  assert.deepEqual([held.hits,held.misses],[1,1])
  const run=createRun(source)
  assert.equal(press(run,0,1)[0].grade,'perfect')
  assert.deepEqual(press(run,0,1.18),[])
  assert.deepEqual(release(run,0,1.19),[])
  assert.equal(tap(run,0,1.25)[0].grade,'great')
  assert.equal(tap(run,1,1.9)[0].grade,'good')
  assert.deepEqual([run.score,run.combo,run.maxCombo,run.hits,run.misses],[210,3,3,3,0])
  assert.deepEqual([run.perfect,run.great,run.good],[1,1,1])
  assert.deepEqual(run.cards,[0,4,5])
  assert.ok(source.notes.every(note=>note.status===undefined))

  const closest=createRun(source)
  assert.equal(tap(closest,0,1.12)[0].note.time,1.18)
  assert.equal(advance(closest,1.141)[0].note.time,1)
})

test('화투 장단 · early and wrong-lane presses cannot claim cards or move the clock backward',()=>{
  const run=createRun(chart(note(1),note(2,3,1)))
  assert.deepEqual(press(run,2,10),[])
  assert.deepEqual(press(run,1,Infinity),[])
  const [stray]=tap(run,1,.85)
  assert.deepEqual([stray.type,stray.label,stray.note],['miss','헛손질!',null])
  assert.equal(run.misses,0)
  assert.deepEqual(advance(run,1.14),[])
  const [edge]=tap(run,0,1.14)
  assert.equal(edge.grade,'good')
  assert.deepEqual(press(run,1,1.13),[])
  assert.equal(advance(run,2.15)[0].type,'miss')
  assert.deepEqual(tap(run,1,2),[])
  assert.deepEqual([run.hits,run.misses,run.combo,run.maxCombo],[1,1,0,1])
})

test('화투 장단 · hold completion requires continuous input and supports a small tail-release grace',()=>{
  const run=createRun(chart(...[1,3,5].map((time,i)=>({...note(time,i,0,'hold'),duration:.5}))))
  assert.equal(press(run,0,1)[0].type,'hold')
  assert.equal(run.notes[0].status,'holding')
  assert.deepEqual(run.cards,[])
  assert.equal(advance(run,1.5)[0].type,'hit')
  assert.deepEqual(press(run,0,1.51),[])
  assert.deepEqual(release(run,0,1.6),[])

  press(run,0,3)
  assert.equal(release(run,0,3.42)[0].type,'hit')
  press(run,0,5)
  assert.equal(release(run,0,5.41)[0].type,'miss')
  assert.deepEqual(advance(run,6),[])
  assert.deepEqual(run.cards,[0,1])
  assert.deepEqual(run.notes.map(note=>note.status),['hit','hit','miss'])
})

test('화투 장단 · chords require overlapping lane presses and swipes consume only a live gesture',()=>{
  const run=createRun(chart(note(1,1,0,'both'),note(2,2,0,'both'),note(3,3,0,'both'),
    note(4,4,1,'swipe'),note(5,5,1,'swipe'),note(6,6,1,'swipe')))
  assert.equal(press(run,1,.95)[0].type,'partial')
  assert.equal(press(run,0,1.03)[0].grade,'great')
  release(run,0,1.04)
  release(run,1,1.04)
  press(run,0,2)
  assert.equal(release(run,0,2.01)[0].type,'miss')
  assert.equal(tap(run,1,2.03)[0].note,null)
  press(run,0,2.95)
  assert.equal(advance(run,3.051)[0].type,'miss')
  release(run,0,3.06)

  assert.deepEqual(swipe(run,1,4),[])
  assert.equal(press(run,1,4)[0].type,'partial')
  assert.deepEqual(swipe(run,0,4.01),[])
  assert.equal(swipe(run,1,4.24)[0].type,'hit')
  assert.deepEqual(swipe(run,1,4.24),[])
  release(run,1,4.25)
  press(run,1,5)
  assert.equal(swipe(run,1,5.241)[0].type,'miss')
  release(run,1,5.25)
  press(run,1,6)
  assert.equal(release(run,1,6.05)[0].type,'miss')
  assert.deepEqual(swipe(run,1,6.08),[])
  assert.deepEqual(run.cards,[1,4])
  assert.deepEqual([run.hits,run.misses],[2,4])
})

test('화투 장단 · four lanes support independent gestures and chords use their charted pair in either order',()=>{
  const run=createRun({...chart(note(1,1,2),note(2,2,3,'swipe'),
    {...note(3,3,2,'hold'),duration:.5},
    {...note(4,4,0,'both'),otherLane:3},
    {...note(5,5,1,'both'),otherLane:2}),lanes:4})
  assert.deepEqual(press(run,4,10),[])
  assert.deepEqual(press(run,2.5,10),[])
  assert.equal(tap(run,2,1)[0].lane,2)
  assert.equal(press(run,3,2)[0].type,'partial')
  assert.equal(swipe(run,3,2.15)[0].type,'hit')
  release(run,3,2.16)
  assert.equal(press(run,2,3)[0].type,'hold')
  assert.equal(release(run,2,3.5)[0].type,'hit')

  assert.equal(tap(run,1,3.97)[0].note,null)
  assert.equal(press(run,0,4)[0].type,'partial')
  assert.equal(tap(run,2,4.01)[0].note,null)
  assert.equal(press(run,3,4.02)[0].type,'hit')
  release(run,0,4.03)
  release(run,3,4.03)

  assert.equal(press(run,2,5)[0].type,'partial')
  assert.equal(tap(run,0,5.01)[0].note,null)
  assert.equal(press(run,1,5.02)[0].type,'hit')
  assert.deepEqual([run.hits,run.misses],[5,0])
  assert.deepEqual(run.cards,[1,2,3,4,5])
})

test('화투 장단 · 길게 누르는 동안 다른 칸의 패를 처리한 뒤에도 끝 판정을 유지한다',()=>{
  const run=createRun(chart(note(1),{...note(2,4,0,'hold'),duration:2},
    note(2.5,5,1),note(3,6,1,'swipe'),note(4.2,7)))
  tap(run,0,1)
  press(run,0,2)
  tap(run,1,2.5)
  press(run,1,3)
  swipe(run,1,3.1)
  release(run,1,3.15)
  advance(run,3.5)
  assert.equal(run.notes[1].status,'holding')
  release(run,0,3.96)
  tap(run,0,4.2)
  assert.deepEqual(run.cards,[2,5,6,4,7])
  assert.equal(run.hits,5)
  assert.equal(run.misses,0)
})

test('화투 장단 · delayed frames resolve chart misses and hold tails in chronological order',()=>{
  const run=createRun(chart({...note(1,0,0,'hold'),duration:1},note(1.5,1,1),note(2.1,2,1)))
  press(run,0,1)
  const events=advance(run,2.3)
  assert.deepEqual(events.map(({type,note})=>[type,note.card]),[['miss',1],['hit',0],['miss',2]])
  assert.deepEqual([run.combo,run.maxCombo,run.hits,run.misses],[0,1,1,2])
})

test('화투 장단 · actual ribbon and bird sets reward distinct cards once per run',()=>{
  for(const [ids,set] of [[[1,5,9],'홍단'],[[21,33,37],'청단'],[[13,17,25],'초단'],[[4,12,29],'고도리']]){
    const run=createRun(chart(...ids.concat(ids,2).map((id,i)=>note(i+1,id))))
    assert.equal(tap(run,0,1).length,1)
    assert.equal(tap(run,0,2).length,1)
    const [hit,bonus]=tap(run,0,3)
    assert.equal(hit.points,100)
    assert.equal(bonus.set,set)
    assert.equal(bonus.type,'bonus')
    const bird=set==='고도리'
    assert.equal(run.score,bird?800:300)
    assert.equal(run.feverUntil,bird?0:8)
    for(let i=4;i<=7;i++) assert.equal(tap(run,0,i)[0].points,bird?100:200)
    advance(run,8)
    assert.equal(run.multiplier,1)
    assert.deepEqual(run.sets,[set])
    assert.deepEqual(run.cards,ids.concat(2))
  }
})

test('화투 장단 · 삼광 covers one miss and 오광 takes priority while its fever lasts',()=>{
  const ids=[0,8,28,2,3,40,44,1,5,9]
  const run=createRun(chart(...ids.map((id,i)=>note(i+1,id))))
  tap(run,0,1)
  tap(run,0,2)
  assert.equal(tap(run,0,3)[1].set,'삼광')
  assert.equal(run.shield,1)
  assert.equal(advance(run,4.2)[0].protectedCombo,true)
  assert.deepEqual([run.combo,run.shield,run.misses],[3,0,1])
  assert.equal(advance(run,5.2)[0].protectedCombo,false)
  assert.equal(run.combo,0)
  tap(run,0,6)
  assert.equal(tap(run,0,7)[1].set,'오광')
  for(let i=8;i<=10;i++) assert.equal(tap(run,0,i)[0].points,500)
  assert.deepEqual([run.multiplier,run.feverUntil],[5,12])
  advance(run,12)
  assert.deepEqual([run.multiplier,run.feverUntil],[2,15])
  advance(run,15)
  assert.deepEqual([run.multiplier,run.feverUntil],[1,0])
  assert.deepEqual(run.sets,['삼광','오광','홍단'])
})

test('화투 장단 · 고는 80% 적중 시 2배, 실패 시 직전 점수 절반으로 한 번만 정산한다',()=>{
  const base=createRun(chart(note(1,1),note(2,5),note(3,9)))
  for(let i=1;i<=3;i++) tap(base,0,i)
  assert.deepEqual(finalize(base,0),{score:300,success:true})
  const source=chart(...[1,2,3,4,5].map(time=>note(time)))
  const encore=createRun(source,base)
  assert.deepEqual([encore.score,encore.hits,encore.combo,encore.multiplier],[300,0,0,1])
  assert.deepEqual([encore.cards,encore.sets],[[],[]])
  for(let i=1;i<=4;i++) tap(encore,0,i)
  assert.deepEqual(finalize(encore,1),{score:1400,success:true})
  assert.deepEqual(advance(encore,8),[])
  assert.deepEqual(finalize(encore,1),{score:1400,success:true})
  assert.deepEqual([encore.hits,encore.misses],[4,1])

  const failed=createRun(source,encore)
  for(let i=1;i<=3;i++) tap(failed,0,i)
  assert.deepEqual(finalize(failed,2),{score:700,success:false})
  assert.equal(failed.score,700)
  assert.equal(encore.score,1400)
})

test('화투 장단 · 한 프레임에 피가 바닥나면 이후 판정과 입력을 멈추고 남은 패를 실수로 세지 않는다',()=>{
  const source=chart(...Array.from({length:26},(_,i)=>note(i+1)))
  const run=createRun(source)
  for(let i=1;i<=21;i++) tap(run,0,i)
  assert.equal(run.life,5)
  advance(run,27)
  assert.equal(run.life,0)
  assert.deepEqual(finalize(run),{score:2100,success:false})
  const late=createRun(source)
  assert.equal(press(late,0,10).length,5)
  assert.equal(late.life,0)
  assert.deepEqual(tap(late,0,11),[])
  assert.deepEqual(advance(late,27),[])
  assert.deepEqual(finalize(late),{score:0,success:false})
  assert.deepEqual([late.hits,late.misses,late.notes[5].status],[0,5,'pending'])
})

test('화투 장단 · 빈칸은 피해 없이 콤보만 끊고 5콤보마다 피 한 장을 회복한다',()=>{
  const run=createRun(chart(...Array.from({length:14},(_,i)=>note(i+1))))
  tap(run,0,1)
  tap(run,1,2)
  assert.deepEqual([run.life,run.combo],[5,0])
  advance(run,4.2)
  assert.equal(run.life,2)
  for(let i=5;i<=14;i++){
    tap(run,0,i)
    assert.equal(run.life,2+Math.floor((i-4)/5))
  }
})

test('화투 장단 · 고도리는 피 두 장, 삼광은 한 번 방어, 오광은 전부 회복한다',()=>{
  const run=createRun(chart(...[2,2,2,2,4,12,29,0,8,28,2,2,2,40,44].map((id,i)=>note(i+1,id))))
  advance(run,4.2)
  assert.equal(run.life,1)
  for(let i=5;i<=7;i++) tap(run,0,i)
  assert.deepEqual([run.life,run.score],[3,800])
  for(let i=8;i<=10;i++) tap(run,0,i)
  tap(run,1,10.5)
  assert.deepEqual([run.life,run.shield],[4,1])
  advance(run,11.2)
  assert.deepEqual([run.life,run.shield],[4,0])
  advance(run,13.2)
  assert.equal(run.life,2)
  tap(run,0,14)
  tap(run,0,15)
  assert.deepEqual([run.life,run.multiplier],[5,5])
})

test('화투 장단 · 고마다 피 한 장씩 줄여 시작하며 3고 독박만 전액 몰수한다',()=>{
  const source=chart(...Array.from({length:10},(_,i)=>note(i+1)))
  let previous=null
  for(let go=0;go<=3;go++){
    const run=createRun(source,previous)
    assert.equal(run.life,5-go)
    if(go){
      const failed=createRun(source,previous)
      if(go===3) for(let i=1;i<=8;i++) tap(failed,0,i)
      advance(failed,12)
      assert.equal(failed.life,0)
      assert.deepEqual(finalize(failed),{score:go===3?0:previous.score/2,success:false})
    }
    for(let i=1;i<=10;i++) tap(run,0,i)
    assert.ok(finalize(run).success)
    previous=run
  }
  const off=createRun(source,null,false)
  advance(off,12)
  assert.deepEqual([off.life,off.misses],[null,10])
  assert.equal(createRun(source,off).life,null)
})
