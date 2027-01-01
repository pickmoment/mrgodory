import {currentAudio,soundEnabled,toggleSound} from '../../ui/audio.js'
import {songs,makeChart,createMusic} from './music.js'
import {createRun,finalize} from './engine.js'
import {perform} from './performance.js'
import {storageKey,loadProgress,today,daily,saveResult} from './progress.js'
import {menu,help,result} from './view.js'
import {mountEditor} from './editor.js'
import {makePlayer,playStroke} from './instruments.js'

const offsetKey='godory.rhythm.offset'
export function mountRhythm(host,{exit,finish,invite}){
  const root=document.createElement('div')
  root.className='rhythmRoot'
  host.replaceChildren(root)
  const state=loadProgress()
  let lanes=state.lanes
  let mode=invite?2:0,song=songs[0],difficulty=0,date=today()
  let offset=Math.max(-250,Math.min(250,Number(localStorage.getItem(offsetKey))||0))
  let chart,preview,previewTimer,dispose,run,go,won,fullCombo,banked,record,editor
  let freeSong=song,chosenLevel=difficulty

  function stopPreview(){
    preview?.stop()
    preview=null
    clearTimeout(previewTimer)
    const button=root.querySelector('[data-act=preview]')
    if(button) button.textContent='▷ 미리 듣기'
  }
  function select(tab){
    mode=tab
    if(mode===2){
      date=today()
      const track=daily(date)
      song=songs[track.month-1]
      difficulty=track.difficulty
      lanes=2
    }else{
      lanes=state.lanes
      difficulty=chosenLevel
      song=mode===1?songs[Math.min(state.cleared,11)]:freeSong
    }
    draw(true)
  }
  function draw(reveal=false){
    stopPreview()
    run=null
    chart=makeChart(song,difficulty,0,lanes)
    const top=root.querySelector('.rhList')?.scrollTop||0
    const focused=document.activeElement?.dataset
    root.innerHTML=menu({mode,song,difficulty,date,invite,state,chart,audioOn:soundEnabled()})
    const list=root.querySelector('.rhList')
    if(list){
      if(reveal){
        const row=list.querySelector('[aria-pressed=true]')
        list.scrollTop=row.offsetTop-(list.clientHeight-row.offsetHeight)/2
      }else list.scrollTop=top
    }
    for(const key of ['tab','track','level','lanes']){
      if(focused?.[key]) root.querySelector(`[data-${key}="${focused[key]}"]`)?.focus({preventScroll:true})
    }
  }
  function listen(){
    if(preview) return stopPreview()
    if(!soundEnabled()) toggleSound()
    root.querySelector('[data-act=sound]').textContent='소리 켜짐'
    preview=createMusic(currentAudio(),song,{...chart,preview:true})
    preview.start(2.5)
    root.querySelector('[data-act=preview]').textContent='■ 듣기 중지'
    previewTimer=setTimeout(stopPreview,12000)
  }
  function play(n=0){
    stopPreview()
    if(!n){
      if(mode===2&&date!==today()) return select(2)
      record=banked=false
    }
    go=n
    chart=makeChart(song,difficulty,go,lanes)
    run=createRun(chart,go?run:null)
    dispose=perform(root,song,run,{go,difficulty,offset,
      quit:()=>{dispose=null;draw(true)},retry:()=>play(),complete})
  }
  function complete(){
    dispose=null
    const {success}=finalize(run,go)
    if(!go){
      won=run.hits*5>=run.notes.length*4
      fullCombo=run.maxCombo===run.notes.length
    }
    if(!won||!success||go===3) bank()
    else showResult()
  }
  function bank(){
    if(banked) return
    banked=true
    record=saveResult(state,{mode,date,month:song.month,difficulty,lanes,score:run.score,win:won})
    localStorage.setItem(storageKey,JSON.stringify(state))
    finish({points:run.score,win:won,badge:fullCombo,tour:state.cleared===12,encore:go===3&&run.result.success})
    showResult()
  }
  function showResult(){
    root.innerHTML=result({mode,song,difficulty,go,run,banked,record,invite,date,won,cleared:state.cleared})
  }
  async function share(){
    const score=run?run.score:state.day.score
    const box=root.querySelector('.rhCopied')
    const link=location.origin+location.pathname+'#rhythm='+date+'&score='+score
    try{
      await navigator.clipboard.writeText(link)
      box.textContent='기록 링크를 복사했어요.'
    }catch{
      box.innerHTML='<input aria-label="기록 링크" readonly>'
      box.firstChild.value=link
      box.firstChild.select()
    }
  }
  function guide(){
    stopPreview()
    root.insertAdjacentHTML('beforeend',help(offset))
    const box=root.querySelector('dialog')
    const input=box.querySelector('input')
    input.oninput=()=>{
      offset=Number(input.value)
      box.querySelector('output').textContent=offset+' ms'
      localStorage.setItem(offsetKey,offset)
    }
    let player
    const buttons=Array.from(box.querySelectorAll('[data-pad]'))
    const hint=box.querySelector('.rhSoundHint')
    if(!soundEnabled()) hint.textContent='곡 선택에서 소리를 켜면 악기 소리를 들을 수 있어요.'
    function audition(button){
      const audio=currentAudio()
      if(!audio) return
      player??=makePlayer(audio,[])
      playStroke([button.dataset.pad],1,player.strike)
      button.classList.add('ringing')
      clearTimeout(button.flashTimer)
      button.flashTimer=setTimeout(()=>button.classList.remove('ringing'),160)
    }
    for(const button of buttons) button.onclick=()=>audition(button)
    box.onkeydown=e=>{
      if(e.altKey||e.ctrlKey||e.metaKey||e.repeat) return
      const button=buttons.find(b=>e.code==='Key'+b.dataset.pad)
      if(button){
        e.preventDefault()
        audition(button)
      }
    }
    box.onclose=()=>{
      player?.stop()
      for(const button of buttons) clearTimeout(button.flashTimer)
      box.remove()
    }
    box.showModal()
  }
  root.onclick=e=>{
    if(editor) return
    const button=e.target.closest('button')
    if(!button||button.disabled) return
    const d=button.dataset
    if(d.act==='editor'){
      stopPreview()
      editor=mountEditor(root,{song,lanes,difficulty,offset,exit:()=>{
        editor()
        editor=null
        draw(true)
      }})
      return
    }
    if(d.tab) return select(+d.tab)
    if(d.lanes&&mode!==2){
      state.lanes=lanes=+d.lanes
      localStorage.setItem(storageKey,JSON.stringify(state))
      return draw()
    }
    if(d.track){
      song=songs[d.track-1]
      if(!mode) freeSong=song
      return draw()
    }
    if(d.level){
      chosenLevel=difficulty=+d.level
      return draw()
    }
    switch(d.act){
      case 'home':return exit()
      case 'help':return guide()
      case 'close':return button.closest('dialog').close()
      case 'reset':{
        const input=root.querySelector('dialog input')
        input.value=0
        return input.oninput()
      }
      case 'sound':toggleSound();return draw()
      case 'preview':return listen()
      case 'start':
      case 'retry':return play()
      case 'go':return play(go+1)
      case 'stop':return bank()
      case 'menu':return mode===2?select(2):draw(true)
      case 'next':song=songs[song.month];return draw(true)
      case 'share':return share()
    }
  }
  function onVisibility(){
    if(document.hidden) stopPreview()
    else if(!editor&&!run&&mode===2&&today()!==date) select(2)
  }
  document.addEventListener('visibilitychange',onVisibility)
  select(mode)
  return ()=>{
    stopPreview()
    editor?.()
    dispose?.()
    document.removeEventListener('visibilitychange',onVisibility)
    root.remove()
  }
}
