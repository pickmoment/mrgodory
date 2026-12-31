const $=id=>document.getElementById(id)
let audio,muted=localStorage.getItem('mute')==='1'
export const currentAudio=()=>muted?null:audio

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
$('audioOn').onchange=$('sound').onclick=()=>{
  muted=!muted
  localStorage.setItem('mute',muted?'1':'0')
  soundIcon()
  unlock()
  if(!muted) cardSound(audio,true)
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
