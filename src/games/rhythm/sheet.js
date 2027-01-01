import {songs,beatGrid,makeChart,dealer} from './music.js'

export const libraryKey='godory.rhythm.sheets.v1'
export function readLibrary(){
  const list=JSON.parse(localStorage.getItem(libraryKey)||'[]')
  if(!Array.isArray(list)) throw new Error('저장한 악보 목록을 읽을 수 없어요.')
  return list.map(validateSheet)
}

export const escapeTitle=value=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export const maxBytes=65536
export const covers=(note,lane)=>note.lane===lane||note.otherLane===lane
const end=note=>note.step+(note.length||0)
const invalid=message=>{throw new Error(message)}

export function newSheet(song,lanes,level){
  const notes=[]
  if(level!=null){
    const steps=beatGrid(song)
    for(const {kind,time,lane,otherLane} of makeChart(song,level,0,lanes).notes){
      const step=steps.indexOf(time)
      const note={step,lane,kind}
      if(kind==='hold') note.length=4
      if(kind==='both'){
        const second=otherLane??1-lane
        note.lane=Math.min(lane,second)
        note.otherLane=Math.max(lane,second)
      }
      notes.push(note)
    }
  }
  return {version:1,month:song.month,lanes,title:song.title+' 변주',notes}
}

// One playable gesture per subdivision. A held key stays occupied through its tail.
export function validateSheet(raw){
  const bad='화투 장단 악보 형식을 확인해 주세요.'
  if(raw?.version!==1||!Number.isInteger(raw.month)||raw.month<1||raw.month>12||
    ![2,4].includes(raw.lanes)||typeof raw.title!=='string'||!raw.title.trim()||
    raw.title.length>32||!Array.isArray(raw.notes)) invalid(bad)
  const {month,lanes}=raw
  const count=beatGrid(songs[month-1]).length-1
  if(raw.notes.length>count) invalid(bad)
  const busy=Array(lanes).fill(-1)
  const validLane=i=>Number.isInteger(i)&&i>=0&&i<lanes
  const notes=[]
  for(const item of raw.notes){
    const {step,lane,kind,otherLane,length}=item??{}
    if(!Number.isInteger(step)||step<0||step>=count||!validLane(lane)||
      !['tap','hold','swipe','both'].includes(kind)) invalid(bad)
    if(step<=(notes.at(-1)?.step??-1)) invalid('같은 박자에 놓을 두 패는 동시 치기로 묶어 주세요.')
    const note={step,lane,kind}
    if(kind==='hold'){
      if(![2,4,8].includes(length)) invalid(bad)
      if(step+length>count) invalid('곡 끝을 넘어요. 더 짧은 길이를 고르세요.')
      note.length=length
    }
    if(kind==='both'){
      if(!validLane(otherLane)||otherLane<=lane) invalid(bad)
      note.otherLane=otherLane
    }
    for(const key of kind==='both'?[lane,otherLane]:[lane]){
      if(step<=busy[key]) invalid('길게 누르는 구간과 겹쳐요. 다른 칸을 선택하세요.')
      busy[key]=end(note)
    }
    notes.push(note)
  }
  return {version:1,title:raw.title.trim(),month,lanes,notes}
}

export function readSheet(text){
  if(text.length>maxBytes) invalid('악보 파일이 너무 큽니다.')
  let raw
  try{raw=JSON.parse(text)}catch{invalid('읽을 수 없는 악보 파일입니다.')}
  return validateSheet(raw)
}

export function editCell(sheet,step,lane,tool){
  const old=sheet.notes.find(n=>n.step===step)
  const notes=sheet.notes.filter(n=>n!==old)
  const selected=old&&covers(old,lane)
  let next
  if(tool==='erase'){
    if(!selected){
      const tail=notes.find(n=>n.lane===lane&&n.step<step&&end(n)>=step)
      if(!tail) return sheet
      notes.splice(notes.indexOf(tail),1)
    }
  }else if(tool==='tap'&&old&&!selected){
    if(old.kind!=='tap') invalid('두 칸을 함께 치려면 먼저 일반 패 하나를 놓으세요.')
    next={step,lane:Math.min(old.lane,lane),otherLane:Math.max(old.lane,lane),kind:'both'}
  }else if(tool==='tap'&&old?.kind==='both'){
    next={step,lane:lane===old.lane?old.otherLane:old.lane,kind:'tap'}
  }else{
    const length=Number(tool)||0
    const kind=length?'hold':tool
    if(old&&!selected) invalid('이 박자의 패를 먼저 지우세요.')
    if(!selected||old.kind!==kind||(old.length||0)!==length){
      next={step,lane,kind}
      if(length) next.length=length
    }
  }
  if(next) notes.push(next)
  return validateSheet({...sheet,notes:notes.sort((a,b)=>a.step-b.step)})
}

export function sheetChart(sheet){
  const song=songs[sheet.month-1],grid=beatGrid(song),deal=dealer(song)
  const notes=sheet.notes.map(({step,lane,kind,otherLane,length})=>({
    lane,kind,otherLane,time:grid[step],card:deal(kind),
    duration:length?grid[step+length]-grid[step]:0
  }))
  return {lanes:sheet.lanes,bpm:song.bpm,duration:grid.at(-1),notes,custom:true,title:sheet.title}
}
