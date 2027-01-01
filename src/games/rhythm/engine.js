import {bonusSets,kind} from '../../cards/model.js'

const timing={perfect:.045,great:.090,good:.140,both:.100,swipe:.240,holdRelease:.080}
const grades={perfect:[100,'찰지다!'],great:[70,'좋다!'],good:[40,'얼쑤!']}
const feverDuration=5
const godoriPoints=500
const epsilon=1e-9

export const lifeLimit=go=>5-go

export function createRun(chart,previousRun=null,survival=previousRun?previousRun.life!==null:!chart.custom){
  const previousScore=previousRun?.score??0
  const go=previousRun?previousRun.go+1:0
  const maxLife=survival?lifeLimit(go):null
  const lanes=chart.lanes===4?4:2
  return {
    go,maxLife,life:maxLife,
    chart,notes:chart.notes.map(note=>({...note,status:'pending'})),cursor:0,
    previousScore,score:previousScore,combo:0,maxCombo:0,hits:0,misses:0,
    perfect:0,great:0,good:0,feverUntil:0,multiplier:1,shield:0,cards:[],sets:[],
    ribbonUntil:-Infinity,lightUntil:-Infinity,time:-Infinity,pressed:Array(lanes).fill(false),result:null
  }
}

function multiplierAt(run,time){
  if(time<run.lightUntil) return 5
  if(time<run.ribbonUntil) return 2
  return 1
}

function updateFever(run,time){
  run.multiplier=multiplierAt(run,time)
  run.feverUntil=run.multiplier===5?run.lightUntil:run.multiplier===2?run.ribbonUntil:0
}

function event(type,label,note,lane,time){
  return {type,label,note,lane,time}
}

function miss(run,events,note,lane,time){
  if(note){
    note.status='miss'
    run.misses++
  }
  // A stray press breaks the combo. Charge only the actual missed card.
  const protectedCombo=run.shield>0 && (run.life===null?run.combo>0:!!note)
  if(protectedCombo) run.shield--
  else{
    run.combo=0
    if(note && run.life!==null) run.life--
  }
  events.push({...event('miss','헛손질!',note,lane,time),protectedCombo})
}

function recover(run,amount){
  if(run.life!==null) run.life=Math.min(run.maxLife,run.life+amount)
}

// Preview and settlement must agree even when an earlier card was missed.
export function cardBonus(cards,card){
  if(cards.includes(card)) return null
  if(kind(card)==='광'){
    const count=cards.filter(id=>kind(id)==='광').length
    if(count===2) return {set:'삼광',label:'삼광 보호'}
    if(count===4) return {set:'오광',label:'오광 ×5'}
    return {progress:true}
  }
  for(const [,set,...ids] of bonusSets){
    if(!ids.includes(card)) continue
    if(!ids.every(id=>id===card||cards.includes(id))) return {progress:true}
    return set==='고도리'?{set,label:`고도리 +${godoriPoints}`,points:godoriPoints}:{set,label:set+' ×2'}
  }
  return null
}

function collect(run,events,note,lane,time){
  const {card}=note
  if(!Number.isInteger(card) || card<0 || card>=48 || run.cards.includes(card)) return
  const bonus=cardBonus(run.cards,card)
  run.cards.push(card)
  if(!bonus?.set) return
  const {set,label,points=0}=bonus
  if(set==='삼광') run.shield=1
  else if(set==='오광'){
    run.lightUntil=time+feverDuration
    recover(run,run.maxLife)
  }else if(set==='고도리') recover(run,2)
  else run.ribbonUntil=time+feverDuration
  run.sets.push(set)
  run.score+=points
  events.push({...event('bonus',label,note,lane,time),set,points})
}

function hit(run,events,note,lane,time,offset){
  const grade=offset<=timing.perfect+epsilon?'perfect':offset<=timing.great+epsilon?'great':'good'
  const [base,label]=grades[grade]
  const points=base*multiplierAt(run,time)
  note.status='hit'
  run[grade]++
  run.hits++
  run.combo++
  if(run.combo%5===0) recover(run,1)
  run.maxCombo=Math.max(run.maxCombo,run.combo)
  run.score+=points
  events.push({...event('hit',label,note,lane,time),grade,points})
  collect(run,events,note,lane,time)
  updateFever(run,time)
}

const holdEnd=note=>note.time+note.duration
const lateEnd=note=>note.time+timing.good

function deadline(note){
  if(note.status==='holding') return holdEnd(note)
  if(note.status==='pending') return lateEnd(note)
  if(note.kind==='both') return Math.min(lateEnd(note),note.pressTime+timing.both)
  return note.pressTime+timing.swipe
}

const active=note=>note.status==='holding' || note.status==='partial'
const unresolved=note=>note.status==='pending' || active(note)
const canAdvance=(run,time)=>!run.result && run.life!==0 && Number.isFinite(time) && time>=run.time
const validInput=(run,lane,time)=>Number.isInteger(lane) && lane>=0 && lane<run.pressed.length && canAdvance(run,time)

export function advance(run,time){
  const events=[]
  if(!canAdvance(run,time)) return events
  run.time=time
  // Only discard a resolved prefix. A long hold may outlast several later taps.
  while(run.cursor<run.notes.length && !unresolved(run.notes[run.cursor])) run.cursor++
  const due=[]
  for(let i=run.cursor;i<run.notes.length;i++){
    const note=run.notes[i]
    if(note.time>time+timing.good+epsilon) break
    if(!unresolved(note)) continue
    const end=deadline(note)
    if(note.status==='holding'?time>=end-epsilon:time>end+epsilon) due.push({note,end})
  }

  // A frame can span several deadlines. Apply combo and fever effects in song order.
  if(due.length>1) due.sort((a,b)=>a.end-b.end)
  for(const {note,end} of due){
    if(note.status==='holding') hit(run,events,note,note.lane,end,note.offset)
    else miss(run,events,note,note.pressLane??note.lane,end)
    if(run.life===0) break
  }
  updateFever(run,time)
  return events
}

export function press(run,lane,time){
  if(!validInput(run,lane,time)) return []
  const events=advance(run,time)
  if(run.life===0||run.pressed[lane]) return events
  run.pressed[lane]=true

  // Each press can claim at most one start. Overlapping timing windows use the closest beat.
  let best=null,offset=Infinity
  for(let i=run.cursor;i<run.notes.length;i++){
    const note=run.notes[i]
    if(note.time>time+timing.good+epsilon) break
    const otherLane=note.otherLane??(run.pressed.length===2?1-note.lane:-1)
    const matches=note.lane===lane || (note.kind==='both' && otherLane===lane)
    if(!matches) continue
    const fresh=note.status==='pending'
    const second=note.status==='partial' && note.kind==='both' && note.pressLane!==lane
      && run.pressed[note.pressLane]
    if(!fresh && !second) continue
    const gap=Math.abs(note.time-time)
    if(gap<=timing.good+epsilon && gap<offset-epsilon){
      best=note
      offset=gap
    }
  }
  if(!best){
    miss(run,events,null,lane,time)
  }else if(best.status==='partial'){
    hit(run,events,best,lane,time,Math.max(offset,best.offset))
  }else if(best.kind==='tap'){
    hit(run,events,best,lane,time,offset)
  }else{
    best.pressTime=time
    best.pressLane=lane
    best.offset=offset
    best.status=best.kind==='hold'?'holding':'partial'
    const label=best.kind==='hold'?'누르고 있기':best.kind==='both'?'양손':'아래로 쓸기'
    events.push(event(best.kind==='hold'?'hold':'partial',label,best,lane,time))
  }
  return events
}

function activeInLane(run,lane){
  for(let i=run.cursor;i<run.notes.length;i++){
    const note=run.notes[i]
    if(note.time>run.time+timing.good+epsilon) break
    if(active(note) && note.pressLane===lane) return note
  }
}

export function release(run,lane,time){
  if(!validInput(run,lane,time)) return []
  const events=advance(run,time)
  if(run.life===0||!run.pressed[lane]) return events
  run.pressed[lane]=false
  const note=activeInLane(run,lane)
  if(!note) return events
  if(note.status==='holding' && time>=holdEnd(note)-timing.holdRelease-epsilon){
    hit(run,events,note,lane,time,note.offset)
  }else{
    miss(run,events,note,lane,time)
  }
  return events
}

export function swipe(run,lane,time){
  if(!validInput(run,lane,time)) return []
  const events=advance(run,time)
  if(run.life===0||!run.pressed[lane]) return events
  const note=activeInLane(run,lane)
  if(note?.kind==='swipe') hit(run,events,note,lane,time,note.offset)
  return events
}

export function finalize(run,go=run.go){
  if(run.result) return run.result
  for(const note of run.notes){
    if(run.life===0) break
    if(unresolved(note)) miss(run,[],note,note.lane,run.time)
  }
  const success=run.life!==0 && run.notes.length>0 && run.hits*5>=run.notes.length*4
  if(go!==0){
    const failedScore=go===3 && run.life===0?0:Math.floor(run.previousScore/2)
    run.score=success?run.score*2:failedScore
  }
  run.result={score:run.score,success}
  return run.result
}
