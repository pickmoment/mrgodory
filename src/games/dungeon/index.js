import {flyCard,motionEnabled} from '../../arcade/travel.js'
import {showBattle} from './battleFx.js'
import {heroes,stages} from './data.js'
import {newRun,step} from './engine.js'
import {screen,button,guide,book} from './view.js'
import {choices,details} from './tactics.js'

const SAVE='godory.dungeon.v1', META='godory.dungeon.meta.v1'

export function mountDungeon(root,{card,exit,finish,sound}){
  let saved=null,best=0,state=null,selected=-1,target=-1,warning=''
  try {
    const data=JSON.parse(localStorage.getItem(SAVE))
    if(data&&heroes[data.hero]&&stages[data.stage-1]&&Array.isArray(data.relics)){
      if(!Number.isSafeInteger(data.year)||data.year<1) data.year=1
      if(data.phase==='fight') data.flawless??=data.turn===1
      saved=data
    }
    best=Number(localStorage.getItem(META))||0
  }catch{warning='이 기기의 저장 기록을 읽을 수 없습니다.'}
  function store(){
    try {
      if(saved) localStorage.setItem(SAVE,JSON.stringify(saved))
      else localStorage.removeItem(SAVE)
      localStorage.setItem(META,String(best))
    }catch{warning='저장할 수 없습니다. 창을 닫으면 여정이 사라집니다.'}
  }
  // Selecting another card or target leaves all turn forecasts unchanged.
  let forecasts
  function render(reset=false){
    if(state?.phase==='fight') forecasts??=choices(state)
    root.innerHTML=screen(state,best,saved,selected,target,card,warning,forecasts)
    if(reset) root.scrollTop=0
  }
  function dialog(title,content){
    const d=root.querySelector('.dg-dialog')
    d.innerHTML='<h2>'+title+button('close','닫기')+'</h2>'+content
    d.setAttribute('aria-label',title)
    d.scrollTop=0
    d.showModal()
  }
  async function onClick(e){
    const el=e.target.closest('[data-dg]')
    if(!el||el.disabled) return
    const [cmd,value]=el.dataset.dg.split(':'),arg=Number(value)
    if(cmd==='exit'){exit();return}
    if(cmd==='help') return dialog('게임 방법',guide)
    if(cmd==='book') return dialog('족보와 유물',book(state,arg===1?1:0))
    if(cmd==='sheet'){
      const d=root.querySelector('.dg-dialog')
      d.querySelectorAll('.dg-tabs button').forEach((tab,i)=>tab.setAttribute('aria-pressed',String(i===arg)))
      d.querySelectorAll('.dg-sheet').forEach((panel,i)=>{panel.hidden=i!==arg})
      return
    }
    if(cmd==='details') return dialog(selected<0?'지난 행동':'예상 결과',details(state,selected,target,card))
    if(cmd==='close') return root.querySelector('.dg-dialog').close()
    if(cmd==='discard') return dialog('여정을 포기할까요?','<p>진행 중인 여정과 유물이 사라집니다. 해금한 인물은 남습니다.</p>'+button('erase','여정 포기','dg-gold'))
    if(cmd==='select'){selected=arg;target=-1;render();return}
    if(cmd==='aim'){target=arg;render();return}
    const prev=state?.phase
    const animate=prev==='fight' && (cmd==='play'||cmd==='swap') && root.querySelector && motionEnabled()
    const board=animate&&root.querySelector('.dg-fight')
    if(board?.inert) return
    const former=board&&state.queue.slice(),played=board&&state.hand[selected]
    let shift=0,report
    if(cmd==='resume') state=saved
    else if(cmd==='restart'||cmd==='erase') state=null
    else if(cmd==='hero') state=newRun(arg)
    else if(state){
      report=step(state,cmd,cmd==='play'||cmd==='swap'?selected:arg,target)
      if(cmd==='swap'||(cmd==='play'&&!board)) sound()
    }
    forecasts=undefined
    selected=target=-1
    const over=state?.phase==='won'||state?.phase==='lost'
    saved=state?.phase==='lost'?null:state
    best=Math.max(best,state?.wins||0)
    store()
    // Each year counts once. Reopening the December choice is not a new win.
    if(over&&prev!==state.phase&&cmd!=='resume') finish({win:state.phase==='won',points:state.points})
    if(board){
      const pick=board.querySelector('.dg-hand .dg-chosen .dg-face')
      const line=board.querySelectorAll('.dg-target')
      shift=line[1].offsetLeft-line[0].offsetLeft
      board.inert=true
      pick.style.opacity='.22'
      try{
        if(cmd==='swap'){
          board.querySelector('.dg-log').textContent='손패 교환'
          await flyCard(root,card(played),pick,el,330)
        }else await showBattle(board,state,report,card,sound,stages[state.stage-1][1])
      }catch(error){
        if(board.isConnected) console.warn('패 이동을 마치지 못했습니다.',error)
      }
      if(!board.isConnected) return
    }
    render(prev!==state?.phase)
    if(board && state.phase==='fight' && cmd==='play'){
      root.querySelectorAll('.dg-target').forEach((slot,i)=>{
        const id=state.queue[i]
        if(id==null||id===former[i]) return
        const slide=former[i+1]===id
        slot.querySelector('.dg-face').animate([{translate:slide?shift+'px 0':'0 -18px',opacity:slide?1:0},
          {translate:'0 0',opacity:1}],{duration:310,easing:'ease-out'})
      })
    }
  }
  root.addEventListener('click',onClick)
  render(true)
  return ()=>{
    root.removeEventListener('click',onClick)
    root.querySelector?.('.dg-cinema')?.close()
    root.replaceChildren()
  }
}
