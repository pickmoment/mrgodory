import test from 'node:test'
import assert from 'node:assert/strict'
import {songTimeline} from '../src/games/rhythm/stage.js'

const node={
  animate(frames,options){
    return {options,pause(){this.paused=true},cancel(){this.cancelled=true}}
  }
}

test('화투 장단 · 오디오 시계의 작은 흔들림은 무시하고 큰 오차는 패와 박자선에 함께 보정한다',()=>{
  const timeline=songTimeline()
  const grid=timeline.play(node,[],-1,.5,Infinity)
  timeline.sync(-.25,1000)
  const card=timeline.play(node,[],1,1.5)
  assert.equal(grid.startTime,250)
  assert.equal(card.startTime,2250)
  assert.equal(card.options.duration,1500)
  assert.equal(card.options.easing,'linear')
  for(const jitter of [-8,3,9,-4,0]) timeline.sync(1.5+jitter/1000,2750)
  assert.equal(card.startTime,2250)
  assert.equal(grid.startTime,250)
  timeline.sync(1.75,3050)
  assert.equal(card.startTime,2300)
  assert.equal(grid.startTime,300)
  timeline.destroy()
  assert.ok(card.cancelled && grid.cancelled)
})

test('화투 장단 · 재개할 때 패와 길게 누르는 꼬리의 위치를 유지하고 끝난 연출은 제외한다',()=>{
  const timeline=songTimeline()
  timeline.sync(0,1000)
  const done=timeline.play(node,[],0,1)
  const card=timeline.play(node,[],1.5,1.7)
  const tail=timeline.play(node,[],2,1)
  timeline.stop(done)
  timeline.pause(2.25)
  assert.ok(done.cancelled && !done.paused)
  assert.ok(card.paused && tail.paused)
  assert.equal(card.currentTime,750)
  assert.equal(tail.currentTime,250)
  timeline.sync(2.25,15000)
  assert.equal(15000-card.startTime,750)
  assert.equal(15000-tail.startTime,250)
  assert.equal(done.startTime,1000)
})
