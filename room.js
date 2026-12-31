import {view,handSize} from './game.js'
import {encode,decode,rules,maxBonus} from './rules.js'

const bytes = s => Uint8Array.from(atob(s),c=>c.charCodeAt(0))
const base64 = b => btoa(String.fromCharCode(...new Uint8Array(b)))
const info = {name:'ECDH',namedCurve:'P-256'}
const valid = s => typeof s==='string' && /^[A-Za-z0-9_-]{1,64}$/.test(s)
const isKey = s => typeof s==='string' && /^[A-Za-z0-9+/]{87}=$/.test(s)
const encoder=new TextEncoder()
const decoder=new TextDecoder()

// The prefix routes code-only invitations to the right game before connecting.
const prefixes={G:'classic',T:'thief',S:'seasons',M:'moon'}
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export function createRoomCode(game='classic'){
  const prefix=Object.keys(prefixes).find(key=>prefixes[key]===game)
  if(!prefix) throw Error('친구 방을 지원하지 않는 게임입니다.')
  return prefix+Array.from(crypto.getRandomValues(new Uint8Array(5)),n=>alphabet[n%32]).join('')
}
export function roomGame(code){
  return typeof code==='string' && /^[A-Z0-9]{6}$/.test(code) ? prefixes[code[0]] : undefined
}

export function playerName(value){
  if(typeof value!=='string') return ''
  const name=value.normalize().replace(/[\p{Cc}\p{Bidi_Control}\u200B]/gu,'').trim().replace(/\s+/g,' ')
  return [...name].length<=8?name:''
}

// Only game identifiers and short Korean calls are allowed in received views.
function safeView(data){
  if(!Number.isSafeInteger(data.number) || !Number.isInteger(data.seats) || data.seats<2 || data.seats>5 ||
    !Number.isInteger(data.size) || data.size<data.seats || data.size>5 ||
    !Number.isInteger(data.seat) || data.seat<1 || data.seat>=data.seats) return false
  const g=data.game
  if(g===null) return true
  const list=(v,max,n)=>Array.isArray(v) && v.length<=n && v.every(c=>Number.isInteger(c)&&c>=0&&c<=max)
  const deckSize=48+2*maxBonus
  const cards=v=>list(v,deckSize-1,deckSize)
  const n=g.counts.length
  const limit=handSize(n)
  return n>=data.seats && list(g.counts,limit,5) && list(g.players,n-1,Math.min(n,3)) &&
    list(g.waiting,n-1,4) && list(g.substitutes??[],n-1,4) && list(g.go,limit,n) &&
    Number.isInteger(g.turn) && g.turn>=0 && g.turn<n && Number.isInteger(g.left) &&
    Number.isSafeInteger(g.carry) && Number.isSafeInteger(g.deadline??0) &&
    list(g.shakes,limit,n) && list(g.skips,limit,n) && g.shown.length===n && g.shown.every(cards) &&
    g.opening.length===n && g.opening.every(Number.isSafeInteger) &&
    (g.refills===undefined || (g.refills.length===n && list(g.refills,Number.MAX_SAFE_INTEGER,n))) &&
    [g.field,g.hand,g.take,g.choices].every(cards) && g.won.length===n && g.won.every(cards) &&
    g.sales.length<=2 && g.sales.every(s=>Number.isInteger(s.i)&&s.i>=0&&s.i<n&&cards(s.sold)&&cards(s.shown)&&Number.isInteger(s.price)) &&
    g.balance.length===n && g.balance.every(Number.isSafeInteger) &&
    (!g.result || Number.isInteger(g.result.winner) && Number.isSafeInteger(g.result.points) &&
      g.result.rows.length<=2 && g.result.rows.every(row=>[row.i,row.payer,row.factor,g.result.base,g.result.goFactor].every(Number.isSafeInteger))) &&
    typeof g.call==='string' && /^[가-힣0-9! +]{0,80}$/.test(g.call) &&
    ['join','play','flip','collect','pick','pickDraw','decide','cup','end'].includes(g.phase)
}

// Each tab keeps its private key in memory. The invitation pins the host public key.
async function identity(){
  const keys=await crypto.subtle.generateKey(info,false,['deriveKey'])
  const pub=base64(await crypto.subtle.exportKey('raw',keys.publicKey))
  async function pair(peer){
    if(!isKey(peer)) throw Error('초대 링크의 공개 키가 올바르지 않습니다.')
    const other=await crypto.subtle.importKey('raw',bytes(peer),info,false,[])
    const key=await crypto.subtle.deriveKey({name:'ECDH',public:other},keys.privateKey,
      {name:'AES-GCM',length:256},false,['encrypt','decrypt'])
    return {
      async seal(value){
        const iv=crypto.getRandomValues(new Uint8Array(12))
        const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,encoder.encode(JSON.stringify(value)))
        return [base64(iv),base64(data)]
      },
      async open([iv,cipher]){
        const data=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(iv)},key,bytes(cipher))
        return JSON.parse(decoder.decode(data))
      }
    }
  }
  return {pub,pair}
}

const portrait=v=>Number.isInteger(v)&&v>=1&&v<=12?v:0
export async function room({program,session,hostKey,byCode=false,name='',avatar=0,onStatus,onSeats,onAction,onView,onChat,config=rules(),size=5,board}){
  if(!valid(program)||!valid(session)) throw Error('ID에는 영문, 숫자, 밑줄, 붙임표만 1~64자까지 사용할 수 있어요.')
  if(byCode && roomGame(session)!==(board?.id??'classic')) throw Error('방 코드 6자리를 확인해 주세요.')
  if(!crypto.subtle) throw Error('HTTPS 또는 localhost에서 접속해주세요.')
  const me=await identity()
  const hosting=!hostKey&&!byCode
  let host=hosting?me.pub:hostKey
  let channel,leavePayload,joinTimer
  async function pairHost(key){
    channel=await me.pair(key)
    host=key
    leavePayload=await channel.seal({type:'leave'})
  }
  if(hostKey) await pairHost(hostKey)
  const peers=[]
  let myName=playerName(name),announced=false,currentGame=null
  const names=[myName]
  const portraits=[portrait(avatar)]
  const rosterChanged=()=>onSeats(names.length,[...names],[...portraits])
  let socket,stopped=false,ready=false,retries=0,timer,latest,sequence=0,seen=0
  let incoming=Promise.resolve(),outgoing=Promise.resolve()
  function send(message){
    if(stopped || !ready || socket.readyState!==1) return false
    const data=JSON.stringify(message)
    if(encoder.encode(data).length>16384) throw Error('메시지가 너무 큽니다.')
    socket.send(data)
    return true
  }
  function event(name,data){return send({type:'event',name,data})}
  function setName(i,value,picture){
    const next=playerName(value)
    if(names[i]===next && portraits[i]===portrait(picture)) return
    names[i]=next
    portraits[i]=portrait(picture)
    rosterChanged()
    publish(currentGame)
  }
  async function rename(value){
    myName=playerName(value)
    if(hosting) return setName(0,myName,avatar)
    if(!ready || !announced) return
    const payload=await channel.seal({type:'name',name:myName,avatar})
    event('name',{pub:me.pub,payload})
  }
  function publish(game){
    if(!hosting) return
    currentGame=game
    const number=++sequence
    const seats=peers.length+1
    const capacity=game?.hands.length??size
    const code=board?board.id:encode(game?.rules??config)
    const tasks=peers.map(({box,pub},i)=>({box,pub,data:{
      type:'view',number,seats,seat:i+1,names:[...names],portraits:[...portraits],code,size:capacity,
      game:game?(board?board.view(game,i+1):{...view(game,i+1),rules:undefined}):null
    }}))
    outgoing=outgoing.then(async()=>{
      const players=await Promise.all(tasks.map(async t=>[t.pub,await t.box.seal(t.data)]))
      latest={type:'state.set',key:'godory',value:{host,players,size:capacity,started:!!game}}
      send(latest)
    }).catch(()=>onStatus('판을 전달하지 못했습니다.'))
  }
  function fail(message){
    onStatus(message)
    stop()
  }
  async function receive(value){
    if(!value || value.host!==host || !Array.isArray(value.players)) return
    if(value.closed) return fail('방장이 방을 닫았어요.')
    const mine=value.players.find(p=>Array.isArray(p) && p[0]===me.pub)
    if(!mine){
      if(value.started) return fail('이미 게임이 시작된 방입니다.')
      if(value.players.length>=(value.size??(board?size:5))-1) return fail('빈자리가 없는 방입니다.')
      event('join',me.pub)
      return
    }
    const data=await channel.open(mine[1])
    if(stopped || data.type!=='view'||data.number<seen) return
    if(board ? !board.valid(data) : !safeView(data)) return
    const settings=board?null:decode(data.code)
    if(data.game&&!board) data.game.rules=settings
    seen=data.number
    clearTimeout(joinTimer)
    if(!announced) onStatus('연결됨')
    const roster=Array.from({length:data.seats},(_,i)=>playerName(data.names?.[i]))
    const pictures=roster.map((_,i)=>portrait(data.portraits?.[i]))
    onSeats(data.seats,roster,pictures)
    onView(data.game,data.seat,settings,data.size)
    if(!announced){
      announced=true
      if(roster[data.seat]!==myName||pictures[data.seat]!==avatar) await rename(myName)
    }
  }
  async function handle(m){
    if(m.type==='session.ready'){
      ready=true
      announced=false
      const snap=m.state.godory
      if(hosting){
        if(snap && snap.host!==host) return fail('이미 사용 중인 방 코드예요. 방을 다시 만들어 주세요.')
        if(latest) send(latest)
        else publish(null)
        onStatus('연결됨')
      }else{
        // Only a typed code discovers the host. Links and reconnects pin the original key.
        if(!isKey(snap?.host) || (host && snap.host!==host))
          return fail('방장을 찾을 수 없어요. 방 코드나 초대 링크를 확인해 주세요.')
        if(!host){
          try{await pairHost(snap.host)}
          catch{return fail('방 정보를 확인할 수 없어요. 방 코드를 확인해 주세요.')}
        }
        if(stopped) return
        joinTimer=setTimeout(()=>fail('방장이 응답하지 않아요. 새 초대를 요청해 주세요.'),10000)
        await receive(snap)
      }
    }else if(m.type==='error') onStatus('릴레이 오류 · '+m.code)
    else if(!hosting && m.type==='state.changed' && m.key==='godory') await receive(m.value)
    else if(!hosting && m.type==='event' && m.name==='remark'){
      const mine=m.data?.find(p=>p[0]===me.pub)
      if(!mine) return
      const msg=await channel.open(mine[1])
      if(msg.type==='remark') onChat?.(msg)
    }else if(hosting && m.type==='event'){
      if(m.name==='join' && !currentGame && peers.length<size-1 && isKey(m.data) && m.data!==host && !peers.some(p=>p.pub===m.data)){
        const box=await me.pair(m.data)
        if(stopped || currentGame || peers.length>=size-1) return
        peers.push({pub:m.data,box})
        names.push('')
        portraits.push(0)
        rosterChanged()
        publish(null)
      }else if(m.name==='name' || m.name==='leave' || (m.name==='action' && currentGame)){
        const index=peers.findIndex(p=>p.pub===m.data?.pub)
        if(index<0) return
        const data=await peers[index].box.open(m.data.payload)
        if(stopped) return
        if(data.type==='leave' && m.name==='leave' && !currentGame){
          peers.splice(index,1)
          names.splice(index+1,1)
          portraits.splice(index+1,1)
          rosterChanged()
          publish(null)
        }
        if(data.type==='name' && m.name==='name') setName(index+1,data.name,data.avatar)
        if(data.type==='action' && m.name==='action') onAction(index+1,data)
      }
    }
  }
  function connect(){
    const current=socket=new WebSocket('wss://myrelay.moongux.workers.dev/ws/'+program+'/'+session)
    const timeout=setTimeout(()=>current.close(),12000)
    current.onmessage=({data})=>{
      clearTimeout(timeout)
      incoming=incoming.then(()=>{
        if(!stopped && current===socket) return handle(JSON.parse(data))
      }).catch(()=>console.warn('잘못된 릴레이 메시지를 무시했습니다.'))
    }
    current.onclose=({code})=>{
      clearTimeout(timeout)
      clearTimeout(joinTimer)
      if(stopped) return
      ready=false
      if(code===4001 || retries>=4){
        onStatus(code===4001?'관리자가 방을 닫았습니다.':'연결 실패 · 프로그램 등록과 세션 정책을 확인하세요.')
        return
      }
      onStatus('재연결 중 · '+(retries+1)+'/4')
      timer=setTimeout(connect,800*2**(retries++)+Math.random()*500)
    }
  }
  function stop(){
    stopped=true
    clearTimeout(timer)
    clearTimeout(joinTimer)
    socket?.close()
  }
  function close(){
    if(hosting && latest) send({type:'state.set',key:'godory',value:{host,players:[],closed:true}})
    else if(leavePayload) event('leave',{pub:me.pub,payload:leavePayload})
    stop()
  }
  connect()
  return {hosting,close,publish,get host(){return host},session,rename,
    configure(next,n){
      if(!hosting||currentGame||!Number.isInteger(n)||n<Math.max(2,names.length)||n>(board?4:5)) return
      config=next
      size=n
      publish(null)
    },
    async remark(round,seat,text){
      if(!hosting||!currentGame) return
      const data=await Promise.all(peers.map(async p=>[p.pub,await p.box.seal({type:'remark',round,seat,text})]))
      event('remark',data)
    },
    async play(game,value){
    const payload=await channel.seal({type:'action',round:game.round,rev:game.rev,value})
    if(!event('action',{pub:me.pub,payload})) onStatus('연결을 확인한 뒤 다시 시도해주세요.')
  }}
}
