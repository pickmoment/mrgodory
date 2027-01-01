import {createStage} from './stage.js'
import {createMusic} from './music.js'
import {advance,press,release,swipe} from './engine.js'
import {currentAudio} from '../../ui/audio.js'
import {vibrate} from '../../classic/effects.js'
import {keyboardInput} from './keys.js'

// The audio clock drives the judgement windows, the falling cards and the song.
// Muted games use a monotonic clock with the same pause and resume behavior.
export function perform(root,song,run,{go,difficulty,offset,complete,quit,retry,editing=false}){
  const chart=run.chart
  const controls=new AbortController()
  const {signal}=controls
  const audio=currentAudio()
  const music=createMusic(audio,song,chart)
  const clock=()=>audio?audio.currentTime:performance.now()/1000
  const stage=createStage(root,song,chart,run,{go,difficulty,pause})
  const down=new Map()
  let origin,frame,pausedAt=0,paused=true,timer,nextPulse=0
  const position=()=>clock()-origin-offset/1000

  function feedback(t,events,frameTick=false){
    if(run.life===0){
      destroy()
      complete()
      return
    }
    if(!frameTick && !events.length) return
    if(!paused && run.life===1 && t>=nextPulse){
      music.heartbeat()
      nextPulse=t+120/chart.bpm
    }
    const now=performance.now()
    let pulse=0
    for(const event of events){
      if(!['hit','hold','bonus'].includes(event.type)) continue
      music.impact(event,run.combo)
      const strength={perfect:15,great:9,good:5}[event.grade]??7
      pulse=Math.max(pulse,event.type==='bonus'?22:event.note.kind==='both'?strength+5:strength)
    }
    if(pulse) vibrate(pulse)
    stage.render(t,events,now)
  }
  function tick(){
    if(paused||signal.aborted) return
    const t=position()
    feedback(t,advance(run,t),true)
    if(signal.aborted) return
    if(t>=chart.duration){
      destroy()
      complete()
    }else frame=requestAnimationFrame(tick)
  }
  function start(){
    if(signal.aborted) return
    paused=false
    origin=clock()-pausedAt
    music.start(pausedAt)
    tick()
  }
  function clearInput(){
    for(const {lane} of down.values()){
      const t=pausedAt-offset/1000
      feedback(t,release(run,lane,t))
      if(signal.aborted) return
      delete stage.pads[lane].dataset.pressed
    }
    down.clear()
  }
  function pause(){
    if(paused||signal.aborted) return
    pausedAt=clock()-origin
    paused=true
    cancelAnimationFrame(frame)
    music.stop()
    clearInput()
    if(signal.aborted) return
    stage.pause(pausedAt-offset/1000)
    const dialog=document.createElement('dialog')
    dialog.className='rhDialog rhPause'
    dialog.innerHTML=`<h2>잠시 멈춤</h2><p>${song.title} · ${go?go+'고':'본곡'}</p>
      <button class="gold">계속 연주</button>
      <button>본곡부터 다시</button><button>${editing?'악보 편집으로':'곡 선택으로'}</button>
      ${go?'<small>다시 시작하거나 나가면 이번 점수는 저장되지 않아요.</small>':''}`
    root.append(dialog)
    const [resume,again,leave]=dialog.querySelectorAll('button')
    function countdown(){
      if(timer) return
      audio?.resume()
      let count=3
      dialog.innerHTML='<h2>3</h2>'
      timer=setInterval(()=>{
        if(document.hidden) return
        if(--count) dialog.firstChild.textContent=count
        else{
          clearInterval(timer)
          timer=null
          dialog.remove()
          start()
        }
      },500)
    }
    dialog.oncancel=e=>{e.preventDefault();countdown()}
    resume.onclick=countdown
    again.onclick=()=>{destroy();retry()}
    leave.onclick=()=>{destroy();quit()}
    dialog.showModal()
  }
  function begin(id,lane,y){
    if(paused||down.has(id)||run.pressed[lane]) return
    const t=position()
    down.set(id,{lane,y})
    stage.pads[lane].dataset.pressed='1'
    feedback(t,press(run,lane,t))
  }
  function end(id){
    const input=down.get(id)
    if(!input||signal.aborted) return
    const t=position()
    down.delete(id)
    delete stage.pads[input.lane].dataset.pressed
    feedback(t,release(run,input.lane,t))
  }
  function slide(id,y){
    const input=down.get(id)
    if(!input||signal.aborted||input.swiped||y-input.y<18) return
    input.swiped=true
    const t=position()
    feedback(t,swipe(run,input.lane,t))
  }
  stage.pads.forEach((pad,lane)=>{
    pad.addEventListener('pointerdown',e=>{
      if(e.button!==0||paused) return
      e.preventDefault()
      pad.setPointerCapture(e.pointerId)
      begin(e.pointerId,lane,e.clientY)
    },{signal})
    pad.addEventListener('pointermove',e=>slide(e.pointerId,e.clientY),{signal})
    pad.addEventListener('pointerup',e=>{slide(e.pointerId,e.clientY);end(e.pointerId)},{signal})
    for(const type of ['pointercancel','lostpointercapture']){
      pad.addEventListener(type,e=>end(e.pointerId),{signal})
    }
    pad.addEventListener('contextmenu',e=>e.preventDefault(),{signal})
  })
  document.addEventListener('keydown',e=>{
    if(paused||e.metaKey||e.altKey||e.ctrlKey) return
    const input=keyboardInput(chart.lanes,e.code)
    if(input===null) return
    e.preventDefault()
    if(e.repeat) return
    if(input==='pause') pause()
    else if(input==='swipe'){
      for(const [id] of down) if(typeof id==='string') slide(id,20)
    }else begin(e.code,input,0)
  },{signal})
  document.addEventListener('keyup',e=>end(e.code),{signal})
  document.addEventListener('visibilitychange',()=>{if(document.hidden) pause()},{signal})
  window.addEventListener('blur',pause,{signal})
  audio?.addEventListener('statechange',()=>{if(audio.state!=='running') pause()},{signal})
  function destroy(){
    controls.abort()
    clearInterval(timer)
    cancelAnimationFrame(frame)
    music.stop()
    root.querySelector('.rhPause')?.remove()
    stage.destroy()
  }
  start()
  return destroy
}
