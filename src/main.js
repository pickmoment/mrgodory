import {showHome,enter} from './classic/controller.js'
import {initArcade,joinBoard} from './arcade/controller.js'
import {initFriends} from './network/friends.js'
import {vibrate} from './classic/effects.js'
import {currentAudio,cardSound,dungeonCue} from './ui/audio.js'

initFriends((game,code)=>{
  if(game==='classic') enter('mrgodory',code,null,true)
  else joinBoard(game,code)
})
showHome()
const params=new URLSearchParams(location.hash.slice(1))
initArcade(params,(type,chain=1,cue)=>{
  cardSound(currentAudio(),type!=='damage',type==='heal'?1.4:1+Math.min(6,chain-1)*.12)
  if(cue) dungeonCue(currentAudio(),cue,chain)
  vibrate(cue==='finish'?[35,28,55]:cue==='set'?[16,24,24]:type==='damage'?18:10)
})
if(params.get('host')&&!params.has('board')){
  enter(params.get('program'),params.get('session'),params.get('host'))
}
if('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js')
