import {createRoomCode,roomGame} from './room.js'

const $=id=>document.getElementById(id)
const dialog=$('friends'),input=$('roomCode')

export function initFriends(onJoin){
  $('joinRoom').onclick=()=>openFriends()
  input.oninput=()=>{
    input.value=input.value.toUpperCase().replace(/[^A-Z0-9]/g,'')
    const valid=roomGame(input.value)
    $('joinCode').querySelector('button').disabled=!valid
    $('codeHint').textContent=input.value.length===6&&!valid?'미스터 고도리 방 코드인지 확인해 주세요.':
      '코드를 아는 누구나 들어올 수 있어요. 친구에게만 공유하세요.'
  }
  $('joinCode').onsubmit=e=>{
    e.preventDefault()
    const game=roomGame(input.value)
    if(!game) return
    dialog.close()
    $('arcadeDialog').close()
    onJoin(game,input.value)
  }
}

export function openFriends(game,title,size,create){
  $('friendsTitle').textContent=game?title+' · 친구와 치기':'코드로 참여'
  $('create').hidden=!game
  $('manualRoom').hidden=game!=='classic'
  $('manualRoom').open=false
  $('friendsNote').textContent=game?size+'인 방을 만들어요. 방장이 시작하면 빈자리는 컴퓨터가 채워요.':''
  const host=session=>{
    dialog.close()
    create(session)
  }
  $('makeRoom').onclick=()=>host(createRoomCode(game))
  const manual=$('manualRoom').querySelector('form')
  manual.reset()
  manual.onsubmit=e=>{
    e.preventDefault()
    host(manual.elements.session.value)
  }
  input.value=''
  input.oninput()
  dialog.showModal()
  if(!game) input.focus()
}

async function drawQR(canvas,url){
  try{
    const {QrCode}=await import('../vendor/qrcodegen.js')
    const qr=QrCode.encodeText(url,QrCode.Ecc.MEDIUM)
    const ctx=canvas.getContext('2d')
    canvas.width=canvas.height=(qr.size+8)*5
    ctx.fillStyle='white'
    ctx.fillRect(0,0,canvas.width,canvas.height)
    ctx.fillStyle='#071e17'
    for(let y=0;y<qr.size;y++) for(let x=0;x<qr.size;x++)
      if(qr.getModule(x,y)) ctx.fillRect((x+4)*5,(y+4)*5,5,5)
  }catch{canvas.hidden=true}
}

export function showInvite(container,{session,host},board,size){
  const params=board?{board,size,session,host}:{program:'mrgodory',session,host}
  const url=location.href.split('#')[0]+'#'+new URLSearchParams(params)
  const panel=$('invitePanel').content.firstElementChild.cloneNode(true)
  const field=panel.querySelector('input'),copy=panel.querySelector('.copyLink'),share=panel.querySelector('.shareLink')
  const hasCode=roomGame(session)===(board||'classic')
  panel.querySelector('span').textContent=hasCode?'방 코드':'친구 초대'
  panel.querySelector('strong').textContent=hasCode?session:''
  field.value=url
  copy.onclick=async()=>{
    try{
      await navigator.clipboard.writeText(url)
      copy.textContent='복사했어요'
    }catch{
      field.hidden=false
      field.select()
    }
  }
  share.hidden=typeof navigator.share!=='function'
  share.onclick=()=>navigator.share({title:'미스터 고도리',url}).catch(()=>{})
  drawQR(panel.querySelector('canvas'),url)
  container.replaceChildren(panel)
}
