// Short, original mono samples, synthesized once per AudioContext. Web Audio
// transposes each strike and handles its timing independently of animation.
const samples=new WeakMap()
const rate=24000
const {sin,exp,PI}=Math
// The hit sounds are separate from the quieter backing percussion. Drumheads
// relax after the first impact, while the brass keeps several beating modes.
const cycle=2*PI
export const pads={
  D:{name:'북',voice:'buk',gain:.36},
  F:{name:'장구 궁편',voice:'gung',gain:.31},
  J:{name:'장구 채편',voice:'chae',gain:.28},
  K:{name:'꽹과리',voice:'kkwaenggwari',gain:.18}
}

// Chords share one card snap. Scale the two drum voices to leave headroom.
export function playStroke(keys,weight,emit){
  emit('snap',.32*weight,1,.09)
  for(const key of keys){
    const {voice,gain}=pads[key]
    emit(voice,gain*weight*(keys.length===2?.72:1),1,.55)
  }
}

const voices={
  // Reference pitch C4, with the bass two octaves below it.
  string:[1.6,(t,x,n)=>exp(-4*t)*(.68*sin(x+.55*exp(-28*t))
    +exp(-7*t)*(.34*sin(2.005*x)+.23*sin(3.012*x)))+.16*n*exp(-120*t)],
  bass:[1.6,(t,x)=>exp(-2.7*t)*(.7*sin(x/4)+.24*sin(x/2)+.1*sin(.75*x))],
  bell:[1.8,(t,x)=>.68*sin(x)*exp(-3*t)+.3*sin(2.01*x)*exp(-5*t)+.17*sin(3.9*x)*exp(-9*t)],
  flute:[1.8,(t,x,n)=>{
    const y=x+.31*sin(33*t)-1.6*exp(-26*t)
    return (1-exp(-70*t))*exp(-1.7*t)*(.8*sin(y)+.16*sin(2*y)+.06*n)
  }],
  reed:[1.8,(t,x)=>{
    const y=x+.5*sin(37*t)
    return (1-exp(-100*t))*exp(-2*t)*(.57*sin(y)+.22*sin(2*y)+.18*sin(3*y)+.12*sin(4*y))
  }],
  gong:[2,(t,x)=>exp(-2.8*t)*(.4*sin(.54*x)+.25*sin(.55*x)+.25*sin(1.48*x)+.15*sin(2.29*x))],
  // A falling drumhead pitch, a brighter rim and a short wooden tick.
  D:[.45,(t,x,n)=>exp(-13*t)*sin(450*t-17*exp(-38*t))+.23*n*exp(-132*t)],
  k:[.22,(t,x,n)=>.7*exp(-32*t)*sin(1360*t-6*exp(-55*t))+.42*n*exp(-36*t)],
  t:[.09,(t,x,n)=>exp(-63*t)*(.65*sin(3.1*x)+.28*sin(5.2*x)+.22*n)],
  buk:[.52,(t,x,n)=>{
    const phase=cycle*84*t-6*exp(-42*t)
    return .78*exp(-9*t)*sin(phase)+.33*exp(-17*t)*sin(1.93*phase)
      +.19*exp(-27*t)*sin(3.15*phase)+.18*exp(-95*t)*n
  }],
  gung:[.42,(t,x,n)=>{
    const phase=cycle*158*t-3.6*exp(-55*t)
    return .69*exp(-13*t)*sin(phase)+.43*exp(-20*t)*sin(1.58*phase)
      +.24*exp(-36*t)*sin(2.41*phase)+.26*exp(-112*t)*n
  }],
  chae:[.2,(t,x,n)=>{
    const phase=cycle*338*t-1.9*exp(-110*t)
    return exp(-31*t)*(.62*sin(phase)+.39*sin(1.73*phase))
      +exp(-82*t)*(.37*sin(4.4*phase)+.44*n)
  }],
  kkwaenggwari:[.55,(t,x,n)=>{
    const phase=cycle*861*t
    return exp(-9*t)*(.39*sin(phase)+.31*sin(1.009*phase)+.32*sin(1.627*phase))
      +exp(-16*t)*(.28*sin(2.38*phase)+.24*sin(3.26*phase)+.18*sin(4.81*phase))
      +.36*exp(-60*t)*n
  }],
  // A stiff card hits on its edge, then snaps flat a few milliseconds later.
  snap:[.1,(t,x,n)=>n*(.78*exp(-130*t)+(t>.008?.42*exp(-95*(t-.008)):0))
    +.42*exp(-65*t)*sin(x*3.2-10*exp(-200*t))],
  shaker:[.12,(t,x,n)=>n*exp(-39*t)]
}

function sampleBank(audio){
  if(!samples.has(audio)) samples.set(audio,{})
  return samples.get(audio)
}

// Advance the same waveform and noise sequence whether generated in idle
// slices or synchronously when the player starts before warm-up completes.
function sampleBuilder(audio,voice){
  const [duration,wave]=voices[voice]
  const buffer=audio.createBuffer(1,rate*duration,rate)
  const data=buffer.getChannelData(0)
  let seed=23,i=0
  return (size=data.length)=>{
    const end=Math.min(data.length,i+size)
    for(;i<end;i++){
      const t=i/rate
      seed=seed*16807%2147483647
      data[i]=wave(t,t*2*PI*261.626,seed/1073741824-1)*Math.min(1,t*650,(duration-t)*60)
    }
    return i===data.length?buffer:null
  }
}

const hitVoices=[...Object.values(pads).map(pad=>pad.voice),'snap','D','bell']
const allVoices=[...new Set([...hitVoices,...Object.keys(voices)])]

export function warmSamples(audio,scheduler=globalThis){
  if(!audio) return
  const bank=sampleBank(audio)
  const pending=allVoices.filter(voice=>!bank[voice])
  if(!pending.length) return
  const idle=typeof scheduler.requestIdleCallback==='function'
  let timer,build
  function schedule(){
    timer=idle?scheduler.requestIdleCallback(work,{timeout:150}):scheduler.setTimeout(work,16)
  }
  function work(deadline){
    const until=performance.now()+4
    do{
      const voice=pending[0]
      // Playback or an audition may have completed this buffer in the meantime.
      if(!bank[voice]){
        build??=sampleBuilder(audio,voice)
        const buffer=build(4096)
        if(!buffer) continue
        bank[voice]=buffer
      }
      pending.shift()
      build=null
      if(!pending.length) return
    }while(performance.now()<until && (!deadline||deadline.timeRemaining()>1))
    schedule()
  }
  schedule()
  return ()=>idle?scheduler.cancelIdleCallback(timer):scheduler.clearTimeout(timer)
}

export function makePlayer(audio,events){
  const bank=sampleBank(audio)
  for(const voice of hitVoices) bank[voice]??=sampleBuilder(audio,voice)()
  for(const {voice} of events) bank[voice]??=sampleBuilder(audio,voice)()
  const active=new Set()
  let timer,cursor,origin,loopStart,loopEnd
  function strike(voice,volume,rate,length,begin=audio.currentTime){
    const start=Math.max(audio.currentTime,begin)
    const end=begin+Math.min(length,bank[voice].duration/rate)
    if(start>=end) return
    const source=audio.createBufferSource(),amp=audio.createGain()
    source.buffer=bank[voice]
    source.playbackRate.value=rate
    amp.gain.value=volume
    amp.gain.setValueAtTime(volume,Math.max(start,end-.035))
    amp.gain.linearRampToValueAtTime(0,end)
    source.connect(amp).connect(audio.destination)
    active.add(source)
    source.onended=()=>active.delete(source)
    source.start(start,(start-begin)*rate)
    source.stop(end)
  }
  function schedule(){
    const now=audio.currentTime
    while(true){
      if(loopEnd!=null && (cursor===events.length||events[cursor].at>=loopEnd)){
        if(origin+loopEnd>=now+.4) break
        origin+=loopEnd-loopStart
        cursor=events.findIndex(e=>e.at>=loopStart)
        if(cursor<0) cursor=events.length
      }
      if(cursor>=events.length||origin+events[cursor].at>=now+.4) break
      const {at,voice,volume,rate,length}=events[cursor++]
      strike(voice,volume,rate,loopEnd==null?length:Math.min(length,loopEnd-at),origin+at)
    }
    if(cursor===events.length&&loopEnd==null) clearInterval(timer)
  }
  function stop(){
    clearInterval(timer)
    for(const source of active) source.stop()
    active.clear()
  }
  function start(positionSeconds=0,loop){
    stop()
    origin=audio.currentTime-positionSeconds
    loopStart=loop?.start
    loopEnd=loop?.end
    if(loop&&!(loopEnd>loopStart)) throw new Error('반복 구간이 올바르지 않습니다.')
    cursor=loop?events.findIndex(e=>e.at>=loopStart):0
    if(cursor<0) cursor=events.length
    timer=setInterval(schedule,90)
    schedule()
  }
  return {start,stop,strike}
}
