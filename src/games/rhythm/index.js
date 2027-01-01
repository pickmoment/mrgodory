import {currentAudio,soundEnabled,toggleSound} from '../../ui/audio.js'
import {songs,makeChart,createMusic} from './music.js'
import {createRun,finalize} from './engine.js'
import {perform} from './performance.js'
import {storageKey,loadProgress,today,daily,saveResult} from './progress.js'
import {menu,updateSelection,help,result} from './view.js'
import {mountEditor} from './editor.js'
import {libraryKey,readLibrary,sheetChart} from './sheet.js'
import {makePlayer,playStroke,warmSamples} from './instruments.js'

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
  let sheets=[],saved=-1,libraryDirty=true
  const selectedSheet=()=>mode===0?sheets[saved]:null
  let cancelWarmup
  function prepareSound(){
    if(!document.hidden) cancelWarmup??=warmSamples(currentAudio())
  }
  function stopWarmup(){
    cancelWarmup?.()
    cancelWarmup=null
  }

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
  function draw(reveal=false,button=null){
    stopPreview()
    prepareSound()
    run=null
    if(mode===0&&libraryDirty){
      try{sheets=readLibrary()}catch{sheets=[]}
      libraryDirty=false
      if(!sheets[saved]) saved=-1
      button=null
    }
    const sheet=selectedSheet()
    if(mode===0) song=sheet?songs[sheet.month-1]:freeSong
    chart=sheet?sheetChart(sheet):makeChart(song,difficulty,0,lanes)
    const props={mode,song,difficulty,date,invite,state,chart,sheets,saved,audioOn:soundEnabled()}
    if(button) return updateSelection(root,button,props)
    const top=root.querySelector('.rhList')?.scrollTop||0
    const focused=document.activeElement?.dataset
    root.innerHTML=menu(props)
    const list=root.querySelector('.rhList')
    if(list){
      if(reveal){
        const row=list.querySelector('[aria-pressed=true]')
        list.scrollTop=row.offsetTop-(list.clientHeight-row.offsetHeight)/2
      }else list.scrollTop=top
    }
    for(const key of ['tab','track','level','lanes','sheet']){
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
    stopWarmup()
    if(!n){
      if(mode===2&&date!==today()) return select(2)
      record=banked=false
    }
    go=n
    const sheet=selectedSheet()
    if(!sheet) chart=makeChart(song,difficulty,go,lanes)
    run=createRun(chart,go?run:null,mode!==0||state.survival)
    dispose=perform(root,song,run,{go,difficulty:sheet?1:difficulty,offset,
      quit:()=>{dispose=null;draw(true)},retry:()=>play(),complete})
  }
  function complete(){
    dispose=null
    const {success}=finalize(run)
    if(!go){
      won=success
      fullCombo=run.maxCombo===run.notes.length
    }
    if(run.chart.custom){
      banked=true
      showResult()
    }else if(!won||!success||go===3) bank()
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
      if(libraryDirty&&mode===0&&root.isConnected) draw(true)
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
      stopWarmup()
      const sheet=selectedSheet()
      editor=mountEditor(root,{song,lanes,difficulty,offset,sheet,saved:sheet?saved:-1,exit:index=>{
        editor()
        editor=null
        libraryDirty=true
        if(mode===0) saved=index
        select(mode)
      }})
      return
    }
    if(d.tab){
      if(+d.tab!==mode) select(+d.tab)
      return
    }
    if(d.sheet!=null && mode===0){
      saved=+d.sheet
      return draw(false,button)
    }
    if(d.lanes&&mode!==2){
      state.lanes=lanes=+d.lanes
      localStorage.setItem(storageKey,JSON.stringify(state))
      return draw(false,button)
    }
    if(d.track){
      song=songs[d.track-1]
      if(!mode) freeSong=song
      return draw(false,button)
    }
    if(d.level){
      chosenLevel=difficulty=+d.level
      return draw(false,button)
    }
    switch(d.act){
      case 'originals':
        if(saved<0) return
        saved=-1
        return draw(true)
      case 'sheets':
        if(saved>=0) return
        saved=Math.max(0,sheets.findIndex(item=>item.notes.length))
        return select(0)
      case 'home':return exit()
      case 'help':return guide()
      case 'close':return button.closest('dialog').close()
      case 'reset':{
        const input=root.querySelector('dialog input')
        input.value=0
        return input.oninput()
      }
      case 'sound':
        stopPreview()
        toggleSound()
        if(soundEnabled()) prepareSound()
        else stopWarmup()
        button.textContent='소리 '+(soundEnabled()?'켜짐':'꺼짐')
        return
      case 'survival':
        if(mode!==0) return
        state.survival=!state.survival
        localStorage.setItem(storageKey,JSON.stringify(state))
        stopPreview()
        button.setAttribute('aria-pressed',state.survival)
        button.textContent='생존 '+(state.survival?'켜짐':'꺼짐')
        return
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
    if(document.hidden){
      stopPreview()
      stopWarmup()
    }else if(!editor&&!run){
      prepareSound()
      if(mode===2&&today()!==date) select(2)
    }
  }
  function onStorage(event){
    if(event.key!==libraryKey&&event.key!==null) return
    libraryDirty=true
    if(mode===0&&!editor&&!run&&!root.querySelector('dialog')) draw(true)
  }
  window.addEventListener('storage',onStorage)
  document.addEventListener('visibilitychange',onVisibility)
  select(mode)
  return ()=>{
    stopPreview()
    stopWarmup()
    editor?.()
    dispose?.()
    window.removeEventListener('storage',onStorage)
    document.removeEventListener('visibilitychange',onVisibility)
    root.remove()
  }
}
