import test from 'node:test'
import assert from 'node:assert/strict'
import {songs,beatGrid,makeChart} from '../src/games/rhythm/music.js'
import {editCell,newSheet,sheetChart,readSheet,validateSheet} from '../src/games/rhythm/sheet.js'
import {advance,createRun,press,release,swipe,finalize} from '../src/games/rhythm/engine.js'
import {menu,result} from '../src/games/rhythm/view.js'
import {makePlayer} from '../src/games/rhythm/instruments.js'

test('내 악보는 자유 연주에서 저장한 칸과 패로 생존을 선택하고 편집기에서는 제한 없이 연습한다',()=>{
  const song=songs[1]
  const sheet={...newSheet(song,4,1),title:'연습 <4칸> & 변주'}
  const sheets=[newSheet(songs[0],2),sheet]
  const chart=sheetChart(sheet)
  const state={survival:true,best:{}}
  const props={mode:0,song,chart,difficulty:0,sheets,saved:1,state}
  const html=menu(props)
  assert.match(html,/내 악보 2/)
  assert.match(html,/data-sheet="1" aria-pressed="true"/)
  assert.match(html,/연습 &lt;4칸&gt; &amp; 변주/)
  assert.doesNotMatch(html,/<\/button>\s*,\s*<button|data-level=|data-lanes=/)
  assert.match(menu({...props,saved:0,chart:sheetChart(sheets[0])}),/data-act="start" disabled/)
  assert.doesNotMatch(menu({...props,mode:1,chart:makeChart(song,0)}),/data-sheet=|data-act="survival"/)
  const play=createRun(chart,null,true)
  advance(play,chart.duration)
  assert.deepEqual([play.life,play.misses],[0,5])
  const practice=createRun(chart)
  advance(practice,chart.duration)
  assert.equal(practice.misses,chart.notes.length)
  finalize(practice)
  const end={song,run:practice,go:0,won:false,banked:true}
  assert.match(result({...end,mode:0}),/곡 선택/)
  assert.match(result({...end,mode:3}),/악보 편집/)
})

test('마디 반복은 앞뒤 마디를 제외하고 다음 반복의 첫 박을 정확히 예약한다',()=>{
  const times=[]
  const audio={
    currentTime:20,
    createBuffer(channels,size,rate){
      return {duration:size/rate,getChannelData:()=>new Float32Array(size)}
    },
    createGain(){return {gain:{setValueAtTime(){},linearRampToValueAtTime(){}},connect(){}}},
    createBufferSource(){
      return {connect:gain=>gain,playbackRate:{},start(time){times.push(time)},stop(){}}
    }
  }
  const player=makePlayer(audio,[1.9,2,2.5,3.8,4].map(at=>({at,voice:'snap',volume:.1,rate:1,length:.08})))
  player.start(3.75,{start:2,end:4})
  player.stop()
  assert.deepEqual(times,[20.05,20.25])
})

test('기본 악보 72종을 복사해도 엇박, 길이, 패와 판정이 유지된다',()=>{
  for(const song of songs) for(const lanes of [2,4]) for(const level of [0,1,2]){
    const source=makeChart(song,level,0,lanes)
    const sheet=newSheet(song,lanes,level)
    const copy=readSheet(JSON.stringify(sheet))
    const chart=sheetChart(copy)
    assert.equal(chart.notes.length,source.notes.length)
    assert.equal(chart.duration,source.duration)
    const run=createRun(chart)
    chart.notes.forEach((note,i)=>{
      const {time,lane,kind,duration,otherLane,card}=note
      const old=source.notes[i]
      assert.deepEqual([time,kind,card],[old.time,old.kind,old.card])
      assert.ok(Math.abs(duration-old.duration)<1e-8)
      press(run,lane,time)
      if(kind==='both'){
        press(run,otherLane,time)
        release(run,otherLane,time)
      }
      if(kind==='swipe') swipe(run,lane,time)
      release(run,lane,time+duration)
    })
    advance(run,chart.duration)
    assert.equal(run.perfect,source.notes.length)
  }
})

test('한 박자에 일반 패 두 장을 찍으면 동시 치기가 되고 한쪽을 다시 누르면 한 장만 남는다',()=>{
  const empty=newSheet(songs[0],4)
  const one=editCell(empty,3,3,'tap')
  const pair=editCell(one,3,1,'tap')
  assert.deepEqual(pair.notes,[{kind:'both',step:3,lane:1,otherLane:3}])
  assert.throws(()=>editCell(pair,3,2,'tap'))
  assert.deepEqual(editCell(pair,3,1,'tap'),one)
  assert.deepEqual(editCell(one,3,3,'tap'),empty)
  assert.deepEqual(editCell(pair,3,3,'erase'),empty)
  assert.deepEqual(empty.notes,[])
})

test('마디를 넘는 길게 누르기는 같은 칸의 겹침을 막고 다른 칸은 허용한다',()=>{
  const song=songs[0],grid=beatGrid(song)
  const held=editCell(newSheet(song,2),7,0,'4')
  const both=editCell(held,8,1,'swipe')
  assert.equal(sheetChart(both).notes[0].duration,grid[11]-grid[7])
  assert.throws(()=>editCell(held,11,0,'tap'),/겹쳐요/)
  assert.throws(()=>editCell(both,grid.length-3,1,'8'),/곡 끝/)
  assert.equal(editCell(both,10,0,'erase').notes[0].kind,'swipe')
  assert.equal(editCell(held,12,0,'tap').notes.length,2)
})

test('악보 파일을 읽을 때 정의된 곡과 박자, 칸, 동작만 허용한다',()=>{
  const base=newSheet(songs[2],2)
  for(const input of ['','{}','null','x'.repeat(70000)]) assert.throws(()=>readSheet(input))
  for(const change of [{month:13},{month:1.2},{version:2},{lanes:3},{title:' '},{title:'x'.repeat(33)}]){
    assert.throws(()=>validateSheet({...base,...change}))
  }
  const note={kind:'tap',lane:0,step:0}
  for(const invalid of [{step:-1},{step:2.5},{step:999},{lane:2},{kind:'bad'},{kind:'both',otherLane:0},{kind:'hold',length:3}]){
    assert.throws(()=>validateSheet({...base,notes:[{...note,...invalid}]}))
  }
  assert.throws(()=>validateSheet({...base,notes:[note,note]}))
  assert.deepEqual(validateSheet({...base,other:123,notes:[{...note,time:15}]}),{...base,notes:[note]})
})
