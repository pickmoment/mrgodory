import test from 'node:test'
import assert from 'node:assert/strict'
import {kind,month} from '../src/cards/model.js'
import {songs,makeChart,createMusic} from '../src/games/rhythm/music.js'
import {makePlayer,warmSamples} from '../src/games/rhythm/instruments.js'

test('열두 달의 모든 난이도에서 완주하면 48장을 전부 모을 수 있다',()=>{
  assert.deepEqual(songs.map(song=>song.month),Array.from({length:12},(_,i)=>i+1))
  assert.equal(new Set(songs.map(song=>song.title)).size,12)
  for(const song of songs){
    let count=0
    for(const difficulty of [0,1,2]){
      const chart=makeChart(song,difficulty)
      assert.equal(chart.lanes,2)
      assert.deepEqual(chart,makeChart(song,difficulty,0,2))
      assert.ok(chart.duration>=60 && chart.duration<=90)
      assert.equal(chart.bpm,song.bpm)
      assert.equal(month(chart.notes[0].card),song.month)
      assert.equal(new Set(chart.notes.map(note=>note.card)).size,48)
      assert.ok(chart.notes.length>count)
      count=chart.notes.length
    }
  }
})

for(const lanes of [2,4]) test(lanes+'레인에서 고를 해도 연속 패, 길게, 동시, 쓸기 판정 간격을 지킨다',()=>{
  for(const song of songs) for(const difficulty of [0,1,2]){
    let previousBpm=0
    for(const go of [0,1,2,3]){
      const chart=makeChart(song,difficulty,go,lanes)
      assert.equal(chart.lanes,lanes)
      assert.deepEqual(chart,makeChart(song,difficulty,go,lanes))
      const {notes,bpm,duration}=chart
      assert.equal(new Set(notes.map(n=>n.lane)).size,lanes)
      if(lanes===4){
        const rhythm=n=>[n.time,n.kind,n.duration,n.card]
        assert.deepEqual(notes.map(rhythm),makeChart(song,difficulty,go).notes.map(rhythm))
        if(!go && difficulty){
          const pairs=notes.filter(n=>n.kind==='both').map(n=>n.lane*4+n.otherLane)
          assert.equal(new Set(pairs).size,4)
        }
      }
      assert.ok(bpm>previousBpm)
      previousBpm=bpm
      if(go) assert.ok(duration>=12 && duration<=20)
      assert.equal(notes[0].time,2.5)
      const gestures=['tap','hold','both','swipe'].slice(0,[1,3,4][difficulty])
      assert.deepEqual(new Set(notes.map(n=>n.kind)),new Set(gestures))
      if(difficulty){
        assert.equal(notes[1].kind,'tap')
        assert.equal(notes[2].kind,'tap')
        assert.equal(notes[1].lane,notes[2].lane)
        assert.notEqual(notes[1].card,notes[2].card)
      }
      const free=[0,0]
      for(const [index,note] of notes.entries()){
        const {time,lane,duration:length,card}=note
        assert.ok(Number.isInteger(lane) && lane>=0 && lane<lanes)
        if(note.kind==='both' && lanes===4){
          assert.ok(lane<2)
          assert.ok(note.otherLane===2 || note.otherLane===3)
        }else assert.equal(note.otherLane,undefined)
        assert.ok(Number.isInteger(card) && card>=0 && card<48)
        assert.ok(time+length<duration)
        if(index) assert.ok(time-notes[index-1].time>=.16)
        if(note.kind==='swipe') assert.equal(card,44)
        if(note.kind==='both') assert.equal(kind(card),'광')
        if(note.kind==='hold'){
          assert.equal(kind(card),'열')
          assert.ok(length>.7)
        }else assert.equal(length,0)
        const primaryHand=Math.floor(lane/(lanes/2))
        for(const hand of note.kind==='both'?[0,1]:[primaryHand]){
          assert.ok(time>=free[hand])
          const consecutive=note.kind==='tap'&&notes[index+1]?.kind==='tap'&&notes[index+1].lane===lane
          const gap=consecutive?.18:({swipe:.38,both:.38}[note.kind]??.3)
          free[hand]=time+length+gap
        }
      }
    }
  }
})

function mockAudio(){
  const strikes=[]
  const audio={
    currentTime:10,
    createBuffer(channels,length,rate){
      const data=new Float32Array(length)
      return {duration:length/rate,getChannelData:()=>data}
    },
    createGain(){
      return {gain:{setValueAtTime(){},linearRampToValueAtTime(){}},connect(){}}
    },
    createBufferSource(){
      return {
        playbackRate:{},connect:gain=>gain,
        start(at,offset){strikes.push({source:this,at,offset})},
        stop(at){this.end=at??audio.currentTime}
      }
    }
  }
  return {audio,strikes}
}

test('유휴 시간에 분할 합성한 음원은 즉시 합성한 음원과 같고 모든 곡에서 재사용된다',()=>{
  const {audio,strikes}=mockAudio()
  const queue=[]
  const scheduler={requestIdleCallback(fn){queue.push(fn)}}
  assert.equal(warmSamples(null,scheduler),undefined)
  warmSamples(audio,scheduler)
  let slices=0
  while(queue.length){
    assert.ok(++slices<200)
    queue.shift()({timeRemaining:()=>0})
  }
  assert.ok(slices>20)
  assert.equal(warmSamples(audio,scheduler),undefined)
  audio.createBuffer=()=>assert.fail('연주 중 중복 합성')
  for(const song of songs) createMusic(audio,song,makeChart(song,2,0,4))
  const cold=mockAudio()
  for(const [context,events] of [[audio,strikes],[cold.audio,cold.strikes]]){
    const player=makePlayer(context,[])
    for(const voice of ['buk','chae','kkwaenggwari','bell']) player.strike(voice,1,1,.5)
    assert.equal(events.length,4)
    player.stop()
  }
  for(const [i,{source}] of strikes.entries()){
    assert.deepEqual(source.buffer.getChannelData(0),cold.strikes[i].source.buffer.getChannelData(0))
  }
})

test('유휴 콜백이 없는 환경에서 준비를 취소한 직후에도 완전한 음원이 재생된다',()=>{
  const {audio,strikes}=mockAudio()
  let task
  const cancel=warmSamples(audio,{
    setTimeout(fn){task=fn;return 9},
    clearTimeout(id){assert.equal(id,9);task=null}
  })
  task({timeRemaining:()=>0})
  cancel()
  assert.equal(task,null)
  makePlayer(audio,[]).strike('buk',1,1,.5)
  assert.ok(strikes[0].source.buffer.getChannelData(0).slice(4096).some(value=>value!==0))
})

test('F와 J의 장구 소리는 두 모드에서 같고 동시 치기는 두 악기에 타격음 하나를 겹친다',()=>{
  const {audio,strikes}=mockAudio()
  const song=songs[0]
  const four=createMusic(audio,song,makeChart(song,0,0,4))
  const two=createMusic(audio,song,makeChart(song,0))
  const instruments=makePlayer(audio,[])
  function buffers(){
    return strikes.splice(0).map(({source})=>{
      assert.equal(source.playbackRate.value,1)
      return source.buffer
    })
  }
  for(const name of ['snap','buk','gung','chae','kkwaenggwari']) instruments.strike(name,1,1,.5)
  const [card,buk,gung,chae,metal]=buffers()
  assert.equal(new Set([buk,gung,chae,metal]).size,4)
  function hit(player,lane,otherLane,kind='tap'){
    player.impact({type:'hit',grade:'great',lane,note:{lane,otherLane,kind}},1)
    return buffers()
  }
  for(const [lane,voice] of [buk,gung,chae,metal].entries()){
    const sound=hit(four,lane)
    assert.equal(sound.length,2)
    assert.equal(sound[0],card)
    assert.equal(sound[1],voice)
    const samples=voice.getChannelData(0)
    assert.ok(samples.every(Number.isFinite)&&samples.some(x=>Math.abs(x)>.1))
  }
  assert.equal(hit(two,0)[1],gung)
  assert.equal(hit(two,1)[1],chae)
  assert.deepEqual(hit(two,1,undefined,'both'),[card,chae,gung])
  assert.deepEqual(hit(four,0,3,'both'),[card,buk,metal])
  assert.deepEqual(hit(four,1,undefined,'hold'),[card,gung])
  assert.deepEqual(hit(four,2,undefined,'swipe'),[card,chae])
  const preview=createMusic(audio,song,{...makeChart(song,0,0,4),preview:true,
    notes:[{kind:'both',time:2.5,lane:0,otherLane:3}]})
  preview.start(2.5)
  preview.stop()
  const played=strikes.map(s=>s.source.buffer)
  assert.ok(played.includes(buk)&&played.includes(metal)&&played.includes(card))
  assert.ok(!played.includes(gung)&&!played.includes(chae))
})

test('미리 듣기나 이어 듣기는 해당 시점부터 재생하고 정지 시 예약한 소리도 끊는다',()=>{
  const {audio,strikes}=mockAudio()
  for(const song of songs){
    const chart=makeChart(song,2)
    const player=createMusic(audio,song,chart)
    const event={type:'hit',note:chart.notes[0],lane:chart.notes[0].lane}
    player.impact({...event,grade:'good'},1)
    assert.equal(strikes.length,2)
    player.impact({...event,grade:'perfect'},10)
    assert.equal(strikes.length,6)
    player.impact({type:'bonus'},10)
    assert.equal(strikes.length,9)
    assert.ok(strikes.every(({source})=>Number.isFinite(source.playbackRate.value)))
    player.stop()
    assert.ok(strikes.every(({source})=>source.end===10))
    strikes.length=0
    player.start(2.5)
    player.stop()
    assert.ok(strikes.some(({at,offset})=>at===10 && offset===0))
    assert.ok(strikes.every(({source})=>source.end===10))
    strikes.length=0
    player.start(2.625)
    player.stop()
    assert.ok(strikes.some(({source,offset})=>offset>0 && source.buffer.getChannelData(0).some(x=>x>.01)))
    strikes.length=0
  }
})
