import {makePlayer,playStroke} from './instruments.js'
import {laneKeys} from './keys.js'
import {kind} from '../../cards/model.js'

// Eight measures per tune. Each digit is a pentatonic scale degree, dots extend
// it by an eighth. The bass line and drum strokes follow the same grid.
const bright=[0,2,4,7,9],open=[0,2,5,7,9],dark=[0,3,5,7,10]
const tunes=[
  ['송학의 아침',92,'대금 산조',62,open,'flute','string',.59,'D..kD.k.','00342030',
    '0.2.3..2 1..02... 3.5.6.53 2...1... 2.35..65 3..21.0. 1.2.31.. 0.......'],
  ['매화 한 송이',100,'가야금 소품',60,bright,'string','bell',.5,'D.k..kt.','02314030',
    '3...21.2 4.32..1. 2.4.56.5 3..21... 4.3.2..1 0..12.3. 5.43.21. 0.......'],
  ['벚꽃 흩날리던 날',114,'봄날 팝',65,bright,'bell','flute',.5,'D.kD..k.','04230310',
    '5..46.5. 4.2.0.12 2.4..65. 3...2.34 5.7.654. 3..45.3. 1.23..21 0.......'],
  ['흑싸리 골목',106,'엇박 스윙',58,dark,'reed','string',.62,'D..k.Dkt','02032430',
    '0..30.2. 3..5.42. 0..10.3. 2.13..1. 2..42.3. 4.65..43 3..21..3 0.......'],
  ['난초의 춤',120,'굿거리 퓨전',63,open,'flute','reed',.6,'D.tkD..k','03024230',
    '2.1.02.3 5..35.6. 5..23.2. 1.20..1. 4.5.67.5 2..32.0. 3.2.1..2 0.......'],
  ['모란 야시장',116,'가야금 펑크',59,dark,'string','reed',.5,'D.k.DDk.','00234020',
    '0.030.32 0..34..5 2.25.32. 3..13.4. 4.45.65. 0..20.3. 2.32.1.3 0.......'],
  ['멧돼지 대소동',132,'풍물 놀이',60,open,'reed','bell',.56,'Dkk.D.tk','03032230',
    '0.002.23 3..56.53 0.003.32 3..21.23 2.25.675 2.32.10. 3.53.213 0.......'],
  ['달빛 아래 한판',86,'달밤 발라드',64,dark,'flute','bell',.5,'D...k..t','04213020',
    '5...34.5 4...2... 2.3.4..2 1...0... 3..56.7. 5.32..1. 2...1.02 0.......'],
  ['국화주 한잔',98,'한량 스윙',57,bright,'reed','flute',.62,'D.tk.Dk.','00234310',
    '2..42..1 0..20.1. 2..43..2 3.5..32. 4..65..3 3..21.0. 1.23..12 0.......'],
  ['단풍난장',136,'사물놀이 댄스',62,dark,'string','reed',.5,'DtkDDtk.','04032430',
    '0.23.530 4.4.534. 0.23.575 3.3.213. 2.35.765 4.54.32. 3.53.210 0.......'],
  ['봉황의 비상',126,'태평소 행진곡',65,open,'reed','flute',.5,'D.k.D.kk','02340230',
    '0.0.23.5 2..32.35 3.3.56.7 6..54.3. 5.67..87 2.35..32 3..23.65 5.......'],
  ['비광의 밤',108,'장단 로파이',61,dark,'bell','string',.57,'D.kt..kD','03214030',
    '0..10..3 3.21.03. 2.42..13 1..20... 4.65..43 0..32..1 3.21..02 0.......']
]
export const songs=tunes.map(([title,bpm,genre],i)=>({month:i+1,title,bpm,genre}))

const leadIn=2.5
function arrangement(song,bpm){
  const [,,,key,scale,lead,reply,swing,drums,bass,theme]=tunes[song.month-1]
  const beat=60/bpm,encore=bpm>song.bpm
  const bars=encore?Math.round(13/(4*beat)):8*Math.round(72/(32*beat))
  const phrases=theme.split(' ')
  const time=(bar,slot)=>leadIn+(bar*4+Math.floor(slot/2)+slot%2*swing)*beat
  return {key,scale,lead,reply,drums,bass,phrases,bars,beat,time,encore}
}

// Include the end boundary so holds and bar loops use the same swing as the song.
export function beatGrid(song){
  const {time,bars}=arrangement(song,song.bpm)
  return Array.from({length:bars*8+1},(_,i)=>time(Math.floor(i/8),i%8))
}

export function dealer(song,go=0){
  // Coprime strides visit every card. Ordinary taps fill the gaps left by
  // the fixed gesture cards so every difficulty can earn all the bonuses.
  const stride=[5,7,11,13,17,19,23][song.month%7]
  const tap=Array.from({length:48},(_,i)=>((song.month-1)*4+go+i*stride)%48)
  const piles={tap,swipe:[44],
    both:tap.filter(id=>kind(id)==='광' && id!==44),
    hold:tap.filter(id=>kind(id)==='열')}
  const seen=new Set()
  return gesture=>{
    const pile=piles[gesture]
    const index=pile.findIndex(id=>!seen.has(id))
    const [card]=pile.splice(index<0?0:index,1)
    pile.push(card)
    seen.add(card)
    return card
  }
}

// Keep each original hand's rhythm, then distribute it between D/F or J/K.
// Keep closely spaced taps by the same hand on the same key.
function assignFingers(notes,seed){
  const fingers=[0,1,0,1,1,0,1,0]
  const cursor=[seed,seed+3]
  let chord=seed
  for(const [i,note] of notes.entries()){
    if(note.kind==='both'){
      note.lane=chord%2
      note.otherLane=2+Math.floor(chord/2)%2
      chord++
    }else if(note.kind==='tap' && notes[i-1]?.kind==='tap' &&
      note.time-notes[i-1].time<.5 && Math.floor(notes[i-1].lane/2)===note.lane){
      note.lane=notes[i-1].lane
    }else{
      const hand=note.lane
      note.lane=hand*2+fingers[cursor[hand]%fingers.length]
      cursor[hand]++
    }
  }
}

export function makeChart(song,difficulty,go=0,lanes=2){
  const bpm=Math.round(song.bpm*(1+go*.07))
  const {bars,phrases,beat,time}=arrangement(song,bpm)
  const notes=[],deal=dealer(song,go)
  for(let bar=0;bar<bars;bar++){
    const phrase=phrases[bar%8]
    const pattern=Array(8).fill(null)
    for(let slot=0;slot<8;slot+=2){
      const pickup=phrase[slot]!=='.' && slot===2+(bar%2)*4
      if(difficulty || slot%4===0 || pickup) pattern[slot]='tap'
      if(difficulty===2 && (phrase[slot+1]!=='.' || slot%4===2)) pattern[slot+1]='tap'
      if(difficulty===1 && slot===4 && phrase[slot+1]!=='.') pattern[slot+1]='tap'
    }
    if(difficulty){
      switch(bar%6){
        case 0:
        case 4:
          pattern[1]=null
          pattern[2]=pattern[3]='tap'
          break
        case 1:
          pattern.fill(null,0,6)
          pattern[0]='hold'
          break
        case 2:
        case 3:
          if(bar%6===2 || difficulty===2){
            pattern.fill(null,2,7)
            pattern[4]=bar%6===2?'both':'swipe'
          }
          break
      }
    }
    if(bar===bars-1){
      pattern.fill(null)
      pattern[0]='tap'
    }
    for(const [slot,kind] of pattern.entries()){
      if(!kind) continue
      const at=time(bar,slot),last=notes.at(-1)
      // Exchange hands each phrase, keeping the paired eighth notes together.
      let lane=(bar+Math.floor(bar/8)+song.month+go+Math.floor(slot/2))%2
      if(!difficulty && slot===4 && !pattern[2]) lane=1-lane
      if(difficulty && (bar%6===0||bar%6===4) && slot===3) lane=last.lane
      else if(last && at-last.time<.33) lane=1-last.lane
      notes.push({time:at,lane,kind,duration:kind==='hold'?2*beat:0,card:deal(kind)})
    }
  }
  if(lanes===4) assignFingers(notes,song.month+go)
  return {notes,duration:time(bars,0),bpm,lanes}
}

export function createMusic(audio,song,chart){
  if(!audio) return {start(){},stop(){},impact(){},heartbeat(){}}
  const {key,scale,lead,reply,drums,bass,phrases,bars,beat,time,encore}=arrangement(song,chart.bpm)
  const pitch=degree=>2**((key-60+scale[degree%5])/12+Math.floor(degree/5))
  const events=[]
  function play(at,voice,volume,rate=1,length=1.5){
    events.push({at,voice,volume,rate,length})
  }
  for(let i=3;i>0;i--) play(leadIn-i*beat,'t',.145,i===1?1.5:1)
  for(let bar=0;bar<bars;bar++){
    const section=Math.floor(bar/8),last=bar===bars-1
    const answer=bar%8>=4
    const sparse=!encore && section===1
    const full=encore || bar>=bars-8
    const theme=last?'0.......':phrases[bar%8]
    const root=last?0:Number(bass[bar%8])
    const at=slot=>time(bar,slot)
    const solo=answer!==sparse?reply:lead
    if(bar%8===0 || last) play(at(0),'gong',.075)
    play(at(0),'bass',.135,pitch(root),beat*2)
    if(!last && !sparse) play(at(4),'bass',.09,pitch(root+3),beat*2)
    for(let slot=0;slot<8;slot++){
      if(last && slot>0) break
      if(theme[slot]!=='.'){
        let end=slot+1
        while(theme[end]==='.') end++
        // The quiet second pass trades voices and answers the opening
        // melody down a fifth. Bring back the full theme in octaves.
        const degree=Number(theme[slot])
        const length=at(end)-at(slot)
        const frequency=pitch(degree)
        play(at(slot),solo,.115,sparse && answer?frequency*2/3:frequency,length)
        if(section>=2 && !full && length>=beat){
          play(at(slot)+beat/2,'bell',.045,pitch(degree+2)/2,length-beat/2)
        }
        if(full && slot%4===0) play(at(slot),'string',.055,pitch(degree)/2,length)
      }
      const stroke=drums[slot]
      if(stroke!=='.' && (!sparse || slot%2===0)) play(at(slot),stroke,stroke==='D'?.155:.095)
      if(full && slot%2===1) play(at(slot),'shaker',.045)
      if(!last && bar%4===3 && slot>=5) play(at(slot),'k',.08,1+(slot-5)*.15)
      if(!sparse && !last && slot%4===3) play(at(slot),'string',.047,pitch(root+slot%3)/2,beat)
    }
  }
  // Use the charted keys regardless of which hand finished a chord.
  const keys=laneKeys[chart.lanes]
  function noteKeys(note){
    return note.kind==='both'?[keys[note.lane],keys[note.otherLane??1-note.lane]]:[keys[note.lane]]
  }
  const tickPitch=chart.lanes===4?[.8,.92,1.04,1.16]:[.85,1.1]
  for(const note of chart.notes){
    play(note.time,'t',.058,tickPitch[note.lane])
    if(chart.preview) playStroke(noteKeys(note),.85,(...args)=>play(note.time,...args))
    if(note.kind==='hold') play(note.time,'flute',.05,pitch(0)/2,note.duration)
    if(note.kind==='both') play(note.time,'gong',.06,1.5)
    if(note.kind==='swipe') play(note.time,'shaker',.075,.55)
  }
  const {start,stop,strike}=makePlayer(audio,events.sort((a,b)=>a.at-b.at))
  function impact(event,combo){
    if(event.type==='bonus'){
      const now=audio.currentTime
      for(const [index,degree] of [3,5,8].entries()) strike('bell',.1,pitch(degree),.33,now+index*.055)
      return
    }
    const weight={perfect:1,great:.72,good:.46}[event.grade]??.62
    const now=audio.currentTime
    playStroke(noteKeys(event.note),weight,(...args)=>strike(...args,now))
    if(event.grade==='perfect') strike('D',.09,1,.12,now)
    if(event.type==='hit'&&combo>0&&combo%10===0){
      strike('bell',.13,pitch(5+Math.min(5,combo/10-1)),.25)
    }
  }
  function heartbeat(){
    strike('D',.22,.72,.16)
    strike('D',.14,.6,.18,audio.currentTime+.16)
  }
  return {start,stop,impact,heartbeat}
}
