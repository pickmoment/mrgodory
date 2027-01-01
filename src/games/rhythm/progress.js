export const storageKey='godory.rhythm.v1'
export const levels=['초급','중급','고급']
export const modes=['자유 연주','열두 달 순회','오늘의 장단']

export function loadProgress(){
  let data
  try{data=JSON.parse(localStorage.getItem(storageKey))}catch{}
  return {
    survival:data?.survival!==false,
    lanes:data?.lanes===4?4:2,
    cleared:Number.isInteger(data?.cleared)&&data.cleared>=0&&data.cleared<=12?data.cleared:0,
    best:data?.best&&typeof data.best==='object'&&!Array.isArray(data.best)?data.best:{},
    day:data?.day
  }
}

export function today(now=new Date()){
  const two=n=>String(n).padStart(2,'0')
  return `${now.getFullYear()}-${two(now.getMonth()+1)}-${two(now.getDate())}`
}

export function daily(date){
  const day=Math.floor(Date.parse(date)/86400000)
  return {month:day%12+1,difficulty:(day+Math.floor(day/12))%3}
}

export function friendScore(invite,date){
  if(invite?.get('rhythm')!==date) return null
  const score=invite.get('score')
  return /^\d{1,8}$/.test(score)?Number(score):null
}

const bestKey=(month,difficulty,lanes)=>month+'-'+difficulty+(lanes===4?'-4':'')
export const bestOf=(state,month,difficulty,lanes=2)=>Number(state.best[bestKey(month,difficulty,lanes)])||0
export function saveResult(state,{mode,date,month,difficulty,lanes=2,score,win}){
  if(mode===1&&win&&month===state.cleared+1&&month<=12) state.cleared++
  const previous=bestOf(state,month,difficulty,lanes)
  state.best[bestKey(month,difficulty,lanes)]=Math.max(previous,score)
  if(mode===2&&(!state.day||state.day.date<=date)){
    const best=state.day?.date===date?Number(state.day.score)||0:0
    state.day={date,score:Math.max(score,best)}
  }
  return score>previous
}
