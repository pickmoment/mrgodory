import {randomShuffle} from '../../cards/shuffle.js'

export const games={
  connect:['화투 사천성','공간 지각','두 번 꺾어 짝 잇기'],
  magpie:['까치가 훔친 패','관찰력','사라진 패 찾기'],
  tactics:['고도리 한 수','전략','최고점 조합 찾기'],
  memory:['기억의 화투','기억력','같은 월 뒤집기'],
  math:['화투 계산왕','암산','목표 숫자 만들기'],
  spell:['도깨비의 주문','순서 기억','순서대로 따라 누르기'],
  sudoku:['화투 스도쿠','논리','빈칸에 월 채우기']
}
export const gameIds=Object.keys(games)
export const ranks=['입문','초수','중수','고수','달인','신선']
export const thresholds=[0,300,1000,2500,5000,10000]

export function localDate(date=new Date()){
  const pad=n=>String(n).padStart(2,'0')
  return date.getFullYear()+'-'+pad(date.getMonth()+1)+'-'+pad(date.getDate())
}
export function streakAt(state,date){
  const delta=Date.parse(date)-Date.parse(state.last)
  return delta===0||delta===86400000?state.streak:0
}

// Separate streams keep later puzzles identical regardless of earlier moves.
export function seeded(key){
  let seed=1
  for(const char of key) seed=(seed*31+char.charCodeAt(0))%2147483647
  if(!seed) seed=1
  return ()=>((seed=seed*48271%2147483647)-1)/2147483646
}
export const schedule=date=>randomShuffle([...gameIds],seeded(date+':dojo')).slice(0,5)
export const scoresFor=(state,date)=>state.day?.date===date?state.day.scores:[]
export const total=scores=>scores.reduce((sum,n)=>sum+n,0)
export const rank=state=>thresholds.filter(t=>(state.points||0)>=t).length-1
export function saveRound(state,{id,date,daily,score,win}){
  if(daily&&schedule(date)[scoresFor(state,date).length]!==id) return false
  state.stats??={}
  const stat=state.stats[id]??={count:0,wins:0,best:0,recent:[]}
  stat.count++
  if(win) stat.wins++
  stat.best=Math.max(stat.best,score)
  stat.recent=[...stat.recent.slice(-6),score]
  state.points=(state.points||0)+score
  if(!daily) return false
  if(state.day?.date!==date) state.day={date,scores:[]}
  const scores=state.day.scores
  scores.push(score)
  if(scores.length!==5) return false
  state.streak=streakAt(state,date)+1
  state.last=date
  state.bestStreak=Math.max(state.bestStreak||0,state.streak)
  return true
}
export function compareScore(params,date){
  if(params?.get('dojo')!==date) return null
  const score=params.get('score')
  return /^\d{1,3}$/.test(score)&&Number(score)<=500?Number(score):null
}
