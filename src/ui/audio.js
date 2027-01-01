const $=id=>document.getElementById(id)
let audio,muted=localStorage.getItem('mute')==='1'
export const currentAudio=()=>muted?null:audio

export const soundEnabled=()=>!muted
const soundIcon=()=>{
  $('audioOn').checked=!muted
  $('sound').innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="1.8" fill="none"><path d="M3 9h4l5-4v14l-5-4H3Z"/><path d="'+(muted?'M16 9l6 6m0-6-6 6':'M15 8q4 4 0 8M18 5q7 7 0 14')+'"/></svg>'
  $('sound').title=muted?'소리 켜기':'소리 끄기'
  $('sound').setAttribute('aria-label',$('sound').title)
}
soundIcon()
function unlock(){
  if(muted || !window.AudioContext) return
  audio??=new AudioContext()
  if(audio.state==='suspended') audio.resume()
}
document.addEventListener('pointerdown',unlock)
document.addEventListener('keydown',unlock)
export function toggleSound(){
  muted=!muted
  localStorage.setItem('mute',muted?'1':'0')
  soundIcon()
  unlock()
  if(!muted) cardSound(audio,true)
}
$('audioOn').onchange=$('sound').onclick=toggleSound

// Short pentatonic accents sit above the card impact.
export function dungeonCue(audio,cue,hits){
  if(!audio||audio.state!=='running') return
  const notes=[392,440,523,587,659,784,880,1046,1175]
  const phrase={
    set:[523,659,784,1046],echo:[880,659,880],
    combo:[notes[Math.min(hits-3,notes.length-1)]],
    finish:[147,98,73],victory:[392,523,659,784,1046]
  }[cue]
  if(!phrase) return
  const low=cue==='finish'
  phrase.forEach((hz,i)=>{
    const start=audio.currentTime+i*(low?.035:.07)
    const oscillator=audio.createOscillator(),amp=audio.createGain()
    oscillator.type=low?'triangle':'sine'
    oscillator.frequency.setValueAtTime(hz,start)
    if(low) oscillator.frequency.exponentialRampToValueAtTime(hz/2,start+.22)
    amp.gain.setValueAtTime(0,start)
    amp.gain.linearRampToValueAtTime(low?.14:.072,start+.008)
    amp.gain.exponentialRampToValueAtTime(.0001,start+.35)
    oscillator.connect(amp).connect(audio.destination)
    oscillator.start(start)
    oscillator.stop(start+.36)
  })
}

// A sharp edge click over a brief hollow knock, or a single damped tap on felt.
export function cardSound(audio,matched,pitch=1){
  if(!audio || audio.state!=='running') return
  const start=audio.currentTime
  const layers=matched?[[6900,.027,.72,0],[2900,.044,.51,.009]]:[[850,.078,.65,0]]
  for(const [hz,length,volume,delay] of layers){
    const buffer=audio.createBuffer(1,Math.floor(audio.sampleRate*length),audio.sampleRate)
    const data=buffer.getChannelData(0)
    for(let i=0;i<data.length;i++) data[i]=(Math.random()*2-1)*(1-i/data.length)**3
    const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain()
    src.buffer=buffer
    filter.type='lowpass'
    filter.frequency.value=hz
    gain.gain.value=volume
    src.connect(filter).connect(gain).connect(audio.destination)
    src.start(start+delay)
  }
  const tone=audio.createOscillator(),amp=audio.createGain()
  const end=start+(matched?.065:.105)
  tone.type=matched?'triangle':'sine'
  tone.frequency.setValueAtTime((matched?1560:285)*pitch,start)
  tone.frequency.exponentialRampToValueAtTime((matched?730:115)*pitch,end)
  amp.gain.setValueAtTime(0,start)
  amp.gain.linearRampToValueAtTime(matched?.19:.24,start+.002)
  amp.gain.exponentialRampToValueAtTime(.0001,end)
  tone.connect(amp).connect(audio.destination)
  tone.start(start)
  tone.stop(end)
}
