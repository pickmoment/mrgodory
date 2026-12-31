import {room,playerName} from './room.js'
import {freshBoard,moveBoard,boardTransport} from './board.js'
import {openFriends,showInvite} from './friends.js'
import {record,journal,card,titles,avatar} from './journal.js'
import {mask} from './masks.js'
import {describeMove,motionEnabled,showMove} from './travel.js'

const $=id=>document.getElementById(id)
const modes={
  thief:['까치와 싹쓸이','2~4인 · 10분','장터에 패를 놓고 까치를 움직여 가장 많은 점수를 모으세요.'],
  seasons:['사계절 영토전','2~4인 · 20분','한 달에 두 장을 먼저 놓아 땅을 차지하고 한 계절을 독점하세요.'],
  moon:['달빛 아래 원정','2~4인 · 30분','열두 달을 누비며 패를 모으고 상대의 영토를 공략하세요.'],
  dungeon:['저승길 모험','1인 · 30분','적의 공격을 화투로 받아내며 저승의 열두 고개를 넘으세요.']
}
const colors=['#ff907c','#84c7ff','#94e5a1','#ffda77']
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const play=a=>'data-play="'+esc(JSON.stringify(a))+'"'
const art={
  thief:'<image href="magpie.svg" x="4" y="10" width="117" height="88"/>',
  seasons:`<path fill="#344025" d="M35 105Q98 72 117 6L115 34L89 72L119 59L92 80Z"/>
    <use href="#hwa-maple" transform="translate(95 49) scale(.75) rotate(25)"/>
    <use href="#hwa-ochre" transform="translate(93 78) scale(.63) rotate(80)"/>
    <use href="#hwa-sakura" transform="translate(59 63) scale(1.05)"/>
    <use href="#hwa-plum" transform="translate(74 82) scale(.83)"/>
    <use href="#hwa-sakura" transform="translate(40 80) scale(.68)"/>
    <use href="#hwa-maple" transform="translate(50 28) scale(.31) rotate(-60)"/>`,
  moon:`<g fill="#101c38" stroke="#101c38"><path d="M30 100V85H41V63H103V85H113V100Z"/>
    <path fill="#f4ba66" d="M48 66H97V82H48Z"/><path stroke-width="4" d="M55 65V85M65 65V85M79 65V85M89 65V85"/>
    <path d="M70 21h3v18l25 18q9 4 20-2Q104 73 72 64Q36 73 22 55Q37 61 44 57L70 39Z"/>
    <path fill="none" stroke="#8faad6" d="M23 54Q48 65 72 36Q94 64 119 54M37 61L52 62M95 61H106"/></g>`,
  dungeon:`<g stroke="#30152d" stroke-width="2.6" stroke-linejoin="round">
    <path fill="#ffd081" d="M53 48Q30 38 37 8Q48 29 64 29M90 47Q116 32 106 6Q95 25 81 29"/>
    <path fill="#bd493d" d="M38 43Q71 8 106 43L101 72L87 93L70 99L54 93L42 73Z"/>
    <path fill="#411f34" d="M42 41Q58 36 68 55L66 64L44 56M102 41Q85 36 75 55L77 64L100 56M46 70Q71 83 97 70L82 89H61Z"/>
    <path fill="#ffdb8a" d="M49 48L64 56Q51 62 49 48M94 48L79 56Q92 62 94 48M54 73L64 76L61 85ZM90 73L80 76L83 85Z"/>
    <path fill="#ef9565" d="M69 55L60 68L72 71L83 68L75 55"/><circle cx="72" cy="36" r="5" fill="#ffca66"/></g>`
}
function scene(id){
  return `<svg class="arcScene" viewBox="0 0 120 104" aria-hidden="true"><circle cx="72" cy="45" r="36" fill="#ffdf9d" opacity="${id==='moon'?1:.54}"/>
    <path fill="#ffedc5" opacity=".55" d="M0 43H42Q51 39 46 36H20Q16 30 23 29H65V27H24Q11 28 16 38H43L43 41H0Z"/>
    <path fill="#121827" opacity=".38" d="M0 97Q34 45 60 76Q78 48 120 44V104H0Z"/>${art[id]}
    <path fill="#101927" opacity=".6" d="M0 104Q70 95 120 83V104Z"/></svg>`
}
export function recordClassic(n,win,mine,points){
  record(n===2?'matgo':'gostop',{win,points:win?points:0,badge:mine.light===5})
}

const root=$('arcade'),dialog=$('arcadeDialog'),homeTitle=document.title
let id,mode,g,size,me,link,names,pictures,connected,status,timer,dispose,epoch=0,recorded,sound
let shown,flight
const pending=[],historyRows=[]
function resetMoves(){
  flight?.abort()
  flight=shown=null
  pending.length=historyRows.length=0
  clearTimeout(timer)
}
const key=()=> 'godory.board.v1.'+id
const hasSave=()=>localStorage.getItem(key())!==null
const name=i=>esc(names[i] || (i===me?'나':i===0?'방장':i<names.length?'친구 '+i:['','매화','단풍','난초'][i]))
const nickname=()=>playerName(localStorage.getItem('godory.name'))
const bot=i=>i>=names.length || g.replaced.includes(i)
function tiles(){
  $('gameTiles').innerHTML=Object.entries(modes).map(([k,[sub,info]])=>
    `<button class="arcTile ${k}" data-mode="${k}">${scene(k)}<span>${sub}</span><strong>${titles[k]}</strong><small>${info}</small></button>`).join('')
}
function modal(title,html,close=true){
  if(!link) clearTimeout(timer)
  dialog.innerHTML=`<h2 id="arcTitle">${title}${close?'<button data-cmd="close">닫기</button>':''}</h2>${html}`
  dialog.scrollTop=0
  if(!dialog.open) dialog.showModal()
}
function setup(){
  modal(titles[id],`<p>${modes[id][2]}</p>
    ${hasSave()?'<button class="arcWide gold" data-cmd="resume">저장한 혼자 놀이 이어서 하기</button>':''}
    <div class="arcSizes">${[2,3,4].map(n=>`<button data-size="${n}" aria-pressed="${size===n}">${n}인</button>`).join('')}</div>
    <button class="arcWide ${hasSave()?'':'gold'}" data-cmd="start">${hasSave()?'새 판 시작':'혼자 놀기'} · 컴퓨터 ${size-1}명</button>
    <button class="arcWide" data-cmd="room">친구와 치기</button>
    <details><summary>게임 방법</summary>${mode.help}</details>`)
}
function exit(){
  epoch++
  resetMoves()
  dispose?.()
  link?.close()
  link=dispose=g=null
  dialog.close()
  root.replaceChildren()
  root.hidden=true
  document.body.classList.remove('inArcade')
  if(new URLSearchParams(location.hash.slice(1)).has('board')) history.replaceState(null,'',location.pathname+location.search)
  document.title=homeTitle
  document.querySelector('[data-mode="'+id+'"]')?.focus({preventScroll:true})
}
function show(){
  resetMoves()
  dialog.close()
  document.body.classList.add('inArcade')
  root.hidden=false
  document.title=titles[id]+' · 미스터 고도리'
}
async function openMode(k,params){
  if(!Object.hasOwn(modes,k)) return
  const token=++epoch
  id=k
  size=2
  me=recorded=0
  names=[nickname()]
  pictures=[avatar]
  connected=false
  root.className=k
  try{
    const loaded=await import('./'+k+'.js')
    if(token!==epoch) return
    mode=loaded
    if(k==='dungeon'){
      show()
      root.innerHTML='<div id="dungeon"></div>'
      dispose=mode.mountDungeon($('dungeon'),{card,exit,sound,finish:result=>record('dungeon',result)})
    }else if(params){
      size=params.size??2
      if(![2,3,4].includes(size)) throw Error('초대 링크의 인원을 확인해 주세요.')
      await connect(params)
    }else setup()
  }catch(e){
    console.error(e)
    if(!root.hidden) exit()
    modal('게임을 열지 못했어요','<p>새로고침한 뒤 다시 시도해 주세요.</p>')
  }
}
function start(resume=false){
  if(resume){
    try{
      g=JSON.parse(localStorage.getItem(key()))
      if(![2,3,4].includes(g.hands.length)||g.over||!mode.validView(g)||!Array.isArray(g.replaced)) throw Error()
      size=g.hands.length
    }catch{
      g=null
      localStorage.removeItem(key())
      return modal('저장된 판을 열 수 없어요','<button data-cmd="start">새 판 시작</button>')
    }
  }else g=freshBoard(mode,size,(g?.round||0)+1,g?.replaced)
  show()
  root.scrollTop=0
  sync()
}
function sync(){
  if(link) link.publish(g)
  else if(g.over) localStorage.removeItem(key())
  else localStorage.setItem(key(),JSON.stringify(g))
  render()
}
function move(i,value){
  if(moveBoard(mode,g,i,value)){
    sound()
    sync()
  }
}
// Keep the host state current while playing every incoming revision in order.
function render(){
  clearTimeout(timer)
  if(g.over && recorded!==g.round){
    recorded=g.round
    const pts=mode.scores(g)
    if(!bot(me)) record(id,{win:pts[me]===Math.max(...pts),points:pts[me],badge:mode.badge(g,me)})
  }
  const next=structuredClone(g)
  if(flight){
    if(pending.at(-1)?.rev!==next.rev) pending.push(next)
    return
  }
  present(next)
}
async function present(next){
  const move=describeMove(id,mode,shown,next)
  if(move){
    if(motionEnabled()){
      const controller=flight=new AbortController()
      try{
        await showMove(root,move,{me,name,card,colors},controller.signal)
      }catch(error){
        if(!controller.signal.aborted) console.warn('이동 연출을 마치지 못했습니다.',error)
      }
      if(controller.signal.aborted) return
      flight=null
    }
    historyRows.unshift(move)
    if(dialog.open&&dialog.querySelector('.arHistory')) moveHistory()
  }
  const finished=next.over&&!shown?.over
  shown=next
  draw(next)
  if(finished) results()
  if(pending.length) present(pending.shift())
}
function moveHistory(){
  const rows=historyRows.map(m=>`<div class="arEntry">
    ${m.card!=null?card(m.card):'<span></span>'}
    <div><b style="color:${colors[m.seat]}">${name(m.seat)}</b> · ${m.text}
    ${m.path?'<strong>'+m.path.map(n=>(n+1)+'월').join(' → ')+'</strong>':''}
    ${m.result?'<span>'+m.result+'</span>':''}</div></div>`).join('')
  modal('진행 기록','<div class="arHistory">'+(rows||'<p>첫 수부터 이곳에 기록됩니다.</p>')+'</div>')
}
function draw(g){
  const points=mode.scores(g)
  const active=!g.over && me===g.turn && !bot(me) && (!link||connected)
  const ctx={me,name,card,colors,play,active}
  root.innerHTML=`<div class="arTop"><button data-cmd="${link?'lobby':'exit'}">${link?'친구 방':'‹ 시작 화면'}</button>
    <h2>${titles[id]}</h2><div><button data-cmd="history">기록</button> ${g.over?'<button data-cmd="results">결과 보기</button>':'<button data-cmd="help">게임 방법</button>'}</div></div>
    <div class="arSeats">${points.map((p,i)=>`<div style="--seat:${colors[i]}" ${g.turn===i&&!g.over?'aria-current="true"':''}>
    ${pictures[i]?mask(pictures[i]):''}<b>${name(i)}${me===i&&names[i]?' (나)':''}</b><span>${p}점</span></div>`).join('')}</div>
    <div class="arBoard"></div>`
  const area=root.querySelector('.arBoard')
  area.innerHTML=mode.render(g,ctx)
  mode.bind?.(area,g,ctx)
  if(!g.over) scheduleBot()
}
function scheduleBot(){
  clearTimeout(timer)
  if(!g||g.over||flight||pending.length||!bot(g.turn)) return
  if(link ? !link.hosting||!connected : dialog.open) return
  timer=setTimeout(()=>move(g.turn,mode.bot(g)),900)
}
function results(){
  const pts=mode.scores(g)
  const rank=pts.map((p,i)=>i).sort((a,b)=>pts[b]-pts[a])
  const winners=rank.filter(i=>pts[i]===pts[rank[0]])
  modal(winners.map(name).join(' · ')+(winners.length>1?' 공동 1위':' 승리'),rank.map(i=>
    `<p class="arRank"><b style="color:${colors[i]}">${name(i)}</b> <strong>${pts[i]}점</strong></p>`).join('')+
    '<p>다음 판은 '+name(g.round%size)+'부터 시작합니다.</p>'+
    (!link||link.hosting?'<button class="arcWide gold" data-cmd="start">한 판 더</button>':'<p>방장이 다음 판을 시작할 수 있어요.</p>')+
    '<button class="arcWide" data-cmd="exit">시작 화면으로</button>')
}

function lobby(){
  const host=link?.hosting
  const waiting=host&&!g&&connected
  modal(titles[id]+(g?' · 친구 방':' · 대기실'),`<p role="status">${esc(status)}${connected?' · '+names.length+' / '+size+'명 참여 중':''}</p>
    <div class="boardInvite"></div>
    <p>${names.map((n,i)=>name(i)+(i===0&&(n||host)?' (방장)':'')+(g?.replaced.includes(i)?' (컴퓨터)':'')).join(' · ')}</p>
    ${waiting?`<div class="arcSizes">${[2,3,4].map(n=>`<button data-capacity="${n}" aria-pressed="${size===n}" ${n<names.length?'disabled':''}>${n}인</button>`).join('')}</div>
    <button class="arcWide gold" data-cmd="start">게임 시작${size>names.length?' · 컴퓨터 '+(size-names.length)+'명':''}</button>`:''}
    ${!g&&connected&&!host?'<p>방장이 시작할 때까지 기다려 주세요.</p>':''}
    ${g&&host&&!g.over?names.map((_,i)=>i&&!bot(i)?`<button data-sub="${i}">${name(i)} 컴퓨터로 교체</button>`:'').join(''):''}
    <p class="roomInfo">코드와 링크는 친구에게만 공유하세요. 새로고침하면 자리를 잃어요.</p>
    <button class="arcWide" data-cmd="leave">방 나가기</button>`,!!g)
  if(waiting) showInvite(dialog.querySelector('.boardInvite'),link,id,size)
}
async function connect({session,hostKey,byCode}){
  const token=epoch
  const hosting=!hostKey&&!byCode
  names=hosting?[nickname()]:[]
  status='연결 중…'
  lobby()
  try{
    const client=await room({program:'mrgodory',session,hostKey,byCode,name:nickname(),avatar,size,board:boardTransport(id,mode),
      onStatus(text){
        if(epoch!==token) return
        status=text
        connected=text==='연결됨'
        if(!g||!connected) lobby()
        if(g) render()
      },
      onSeats(n,list,portraits){
        if(epoch!==token) return
        names=list
        pictures=portraits
        if(!g) lobby()
        else if(hosting) render()
      },
      onView(next,i,config,capacity){
        if(epoch!==token) return
        size=capacity
        me=i
        if(!next) return lobby()
        if(!g || g.round!==next.round) show()
        if(g&&g.rev!==next.rev) sound()
        g=next
        render()
      },
      onAction(i,{round,rev,value}){
        if(epoch===token && g && !bot(i) && round===g.round && rev===g.rev) move(i,value)
      }
    })
    if(token!==epoch) return client.close()
    link=client
    lobby()
  }catch(error){
    if(epoch!==token) return
    status=error.message
    lobby()
  }
}
async function click(e){
  const b=e.target.closest('button')
  if(!b||id==='dungeon') return
  const d=b.dataset
  if(d.size){size=+d.size;setup();return}
  if(d.capacity&&link?.hosting&&!g){
    size=+d.capacity
    link.configure(null,size)
    lobby()
    return
  }
  if(d.play){
    if(flight||!g||g.over||g.turn!==me||bot(me)||link&&!connected) return
    const value=JSON.parse(d.play)
    if(link&&!link.hosting) await link.play(g,value)
    else move(me,value)
    return
  }
  if(d.sub && link?.hosting && confirm(name(+d.sub)+' 자리를 컴퓨터에 맡길까요?')){
    g.replaced.push(+d.sub)
    g.rev++
    sync()
    lobby()
  }
  switch(d.cmd){
    case 'start':
      if(link&&(!link.hosting||!connected)) return
      if(!link&&!g&&hasSave()&&!confirm('저장한 판을 지우고 새로 시작할까요?')) return
      start()
      break
    case 'resume':start(true);break
    case 'help':modal(titles[id]+' 게임 방법',mode.help);break
    case 'history':moveHistory();break
    case 'room':openFriends(id,titles[id],size,session=>connect({session}));break
    case 'lobby':lobby();break
    case 'close':dialog.close();break
    case 'leave':
      if(g&&!g.over&&!confirm('진행 중인 친구 방에서 나갈까요?')) return
      exit()
      break
    case 'results':results();break
    case 'exit':exit();break
  }
}
export function joinBoard(game,session){
  return openMode(game,{session,byCode:true})
}
export function initArcade(params,effect){
  sound=effect
  journal()
  tiles()
  $('gameTiles').onclick=e=>{
    const k=e.target.closest('[data-mode]')?.dataset.mode
    if(k) openMode(k)
  }
  root.addEventListener('click',click)
  dialog.addEventListener('click',e=>{
    if(id==='dungeon'&&e.target.closest('[data-cmd=close]')) dialog.close()
    else click(e)
  })
  dialog.oncancel=e=>{if(!g && dialog.querySelector('[data-cmd="leave"]')){e.preventDefault();exit()}}
  dialog.onclose=()=>{if(!link) scheduleBot()}
  if(params.get('host')&&['thief','moon','seasons'].includes(params.get('board')))
    openMode(params.get('board'),{session:params.get('session'),hostKey:params.get('host'),size:Number(params.get('size'))})
}
