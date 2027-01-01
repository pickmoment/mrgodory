import test from 'node:test'
import assert from 'node:assert/strict'
import {daily,today,friendScore,bestOf,saveResult} from '../src/games/rhythm/progress.js'
import {songs,makeChart} from '../src/games/rhythm/music.js'
import {advance,createRun,press,release,swipe,finalize,cardBonus} from '../src/games/rhythm/engine.js'
import {keyboardInput} from '../src/games/rhythm/keys.js'

test('족보 표시는 실제로 모은 패를 따르며 중복 패와 평범한 피는 강조하지 않는다',()=>{
  assert.equal(cardBonus([],2),null)
  assert.equal(cardBonus([1,5],1),null)
  assert.deepEqual(cardBonus([1],9),{progress:true})
  for(const [cards,card,label] of [
    [[1,5],9,'홍단 ×2'],[[21,33],37,'청단 ×2'],[[13,17],25,'초단 ×2'],
    [[4,29],12,'고도리 +500'],[[0,8],44,'삼광 보호'],[[0,8,28,40],44,'오광 ×5']
  ]){
    assert.equal(cardBonus(cards,card).label,label)
    assert.equal(cardBonus([...cards,card],card),null)
  }
})

test('2칸은 F J, 4칸은 D F J K를 사용하고 두 방식 모두 스페이스바와 ↓로 쓸 수 있다',()=>{
  const codes=['KeyD','KeyF','KeyJ','KeyK','ArrowLeft','ArrowRight']
  assert.deepEqual(codes.map(code=>keyboardInput(2,code)),[null,0,1,null,0,1])
  assert.deepEqual(codes.map(code=>keyboardInput(4,code)),[0,1,2,3,null,null])
  for(const count of [2,4]){
    for(const code of ['Space','ArrowDown']) assert.equal(keyboardInput(count,code),'swipe')
    assert.equal(keyboardInput(count,'Escape'),'pause')
  }
})

test('자유 연주와 순회 기록은 난이도별로 합산하고 순회 성공만 다음 달을 연다',()=>{
  const state={cleared:0,best:{}}
  const result={mode:0,month:1,difficulty:0,score:6000,win:true}
  assert.equal(saveResult(state,result),true)
  assert.equal(state.cleared,0)
  assert.equal(saveResult(state,{...result,mode:1,score:5000,win:false}),false)
  assert.equal(state.cleared,0)
  saveResult(state,{...result,mode:1,month:2})
  assert.equal(state.cleared,0)
  for(let month=1;month<=12;month++){
    saveResult(state,{...result,mode:1,month,difficulty:1,score:7000})
    assert.equal(state.cleared,month)
  }
  assert.equal(bestOf(state,1,0),6000)
  assert.equal(bestOf(state,1,1),7000)
  assert.equal(bestOf(state,1,2),0)
  saveResult(state,{...result,lanes:4,score:8000})
  assert.equal(bestOf(state,1,0,2),6000)
  assert.equal(bestOf(state,1,0,4),8000)
})

test('오늘의 장단은 기기의 날짜별로 고정되고 같은 날의 유효한 점수만 비교한다',()=>{
  const date=today(new Date(2027,0,1,0,1))
  assert.equal(date,'2027-01-01')
  const tracks=Array.from({length:36},(_,i)=>JSON.stringify(daily(today(new Date(2027,0,1+i)))))
  assert.equal(new Set(tracks).size,36)
  const state={cleared:0,best:{}}
  const result={mode:2,date,...daily(date),score:1500,win:true}
  saveResult(state,result)
  saveResult(state,{...result,score:400})
  assert.deepEqual(state.day,{date,score:1500})
  assert.equal(state.cleared,0)
  const invite=new URLSearchParams({rhythm:date,score:1500})
  assert.equal(friendScore(invite,date),1500)
  assert.equal(friendScore(invite,'2027-01-02'),null)
  for(const score of ['','-2','1.2','NaN','123456789']){
    invite.set('score',score)
    assert.equal(friendScore(invite,date),null)
  }
})

test('모든 곡과 난이도에서 본곡부터 3고까지 실제 판정으로 전 패를 맞힐 수 있다',()=>{
  for(const lanes of [2,4]) for(const song of songs) for(let difficulty=0;difficulty<=2;difficulty++){
    let run
    for(let go=0;go<=3;go++){
      const chart=makeChart(song,difficulty,go,lanes)
      run=createRun(chart,run)
      for(const {time,lane,kind,duration,otherLane=1-lane} of chart.notes){
        press(run,lane,time)
        if(kind==='both'){
          press(run,otherLane,time)
          release(run,otherLane,time)
        }
        if(kind==='swipe') swipe(run,lane,time)
        release(run,lane,time+duration)
      }
      advance(run,chart.duration)
      assert.equal(finalize(run,go).success,true)
      assert.equal(run.perfect,chart.notes.length)
      assert.equal(run.maxCombo,run.perfect)
      if(!go) assert.equal(run.sets.length,6)
    }
  }
})
