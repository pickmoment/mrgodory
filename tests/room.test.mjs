import test from 'node:test'
import assert from 'node:assert/strict'
import {setTimeout as sleep} from 'node:timers/promises'
import {room,playerName,createRoomCode,roomGame} from '../src/network/room.js'
import {act,deal} from '../src/classic/engine.js'
import {rules} from '../src/classic/rules.js'
import {boardTransport,freshBoard,moveBoard} from '../src/arcade/board.js'
import * as thief from '../src/games/thief/engine.js'
import * as seasons from '../src/games/seasons/engine.js'
import * as moon from '../src/games/moon/engine.js'

test('이름의 앞뒤 공백과 제어 문자를 정리하고 8자까지 허용한다',()=>{
  assert.equal(playerName('  고도리    친구\u202e  '),'고도리 친구')
  assert.equal(playerName('🍀'.repeat(8)),'🍀'.repeat(8))
  for(const value of ['123456789','   ',null,{}]) assert.equal(playerName(value),'')
})

function localRoom(t,options={}){
  const sockets=new Set(),state={},wire=[],clients=[],names=[],pictures=[],views=[],configs=[]
  const status=[],sizes=[],seats=[]
  const original=globalThis.WebSocket
  t.after(()=>{
    for(const client of clients) client.close()
    globalThis.WebSocket=original
  })
  // Keep the actual room clients and replace only the relay transport.
  globalThis.WebSocket=class {
    readyState=1
    constructor(){
      sockets.add(this)
      queueMicrotask(()=>this.receive({type:'session.ready',state}))
    }
    receive(message){this.onmessage({data:JSON.stringify(message)})}
    send(raw){
      wire.push(raw)
      const m=JSON.parse(raw)
      if(m.type==='state.set'){
        state[m.key]=m.value
        m.type='state.changed'
      }
      for(const socket of sockets) if(socket!==this) socket.receive(m)
    }
    close(){sockets.delete(this)}
  }
  async function waitFor(predicate){
    for(let i=0;i<500;i++){
      if(predicate()) return
      await sleep(5)
    }
    assert.fail('친구 방 동기화 시간 초과')
  }
  async function join(name,onAction,avatar=0,entry={}){
    const i=clients.length
    clients.push(await room({program:'mrgodory',session:'local',hostKey:entry.byCode?undefined:clients[0]?.host,name,avatar,...options,...entry,
      onAction,onStatus:text=>status[i]=text,onSeats:(_,list,art)=>{names[i]=list;pictures[i]=art},onView:(g,seat,config,size)=>{
        views[i]=g
        configs[i]=config
        sizes[i]=size
        seats[i]=seat
      }}))
  }
  const byCode=(name,options)=>join(name,undefined,0,{byCode:true,...options})
  return {join,byCode,waitFor,clients,names,pictures,views,configs,state,wire,status,sizes,seats}
}

test('여섯 자리 방 코드로 참여할 게임을 찾는다',()=>{
  for(const game of ['classic','thief','seasons','moon']){
    const code=createRoomCode(game)
    assert.match(code,/^[A-HJ-NP-Z2-9]{6}$/)
    assert.equal(roomGame(code),game)
  }
  for(const code of ['','X12345','G1234','M123456','T!2345',null]) assert.equal(roomGame(code),undefined)
})

test('없는 코드로 참여하면 방이 생성되지 않는다',async t=>{
  const {byCode,waitFor,status,clients,state,wire}=localRoom(t,{session:createRoomCode()})
  await byCode('손님')
  await waitFor(()=>status[0])
  assert.match(status[0],/찾을 수 없어요/)
  assert.equal(clients[0].hosting,false)
  assert.equal(state.godory,undefined)
  assert.deepEqual(wire,[])
})

test('같은 코드로 기존 방을 덮어쓰거나 다른 방장 키가 담긴 링크로 참여할 수 없다',async t=>{
  const {join,waitFor,clients,state,status,wire}=localRoom(t,{session:createRoomCode()})
  await join('먼저 만든 방장')
  await waitFor(()=>state.godory)
  await join('다른 방장',undefined,0,{hostKey:null})
  await waitFor(()=>status[1])
  assert.match(status[1],/사용 중/)
  await join('손님',undefined,0,{hostKey:clients[1].host})
  await waitFor(()=>status[2])
  assert.match(status[2],/찾을 수 없어요/)
  assert.equal(state.godory.host,clients[0].host)
  assert.equal(wire.length,1)
})

test('코드 참여, 정원 제한, 대기실 퇴장과 방 닫기',async t=>{
  const {join,byCode,waitFor,clients,names,status,state,wire,seats}=localRoom(t,{session:createRoomCode(),size:3})
  await join('방장')
  await waitFor(()=>state.godory)
  await byCode('별이')
  await waitFor(()=>names[1]?.[1]==='별이')
  assert.equal(clients[1].host,clients[0].host)
  await join('단비')
  await waitFor(()=>names[2]?.[2]==='단비')
  await byCode('초과')
  await waitFor(()=>status[3])
  assert.match(status[3],/빈자리/)
  clients[1].close()
  await waitFor(()=>seats[2]===1)
  assert.deepEqual(names[2],['방장','단비'])
  await byCode('하늘')
  await waitFor(()=>names[4]?.[2]==='하늘')
  assert.doesNotMatch(wire.join(''),/별이|단비|하늘/)
  clients[0].close()
  await waitFor(()=>status[2].includes('닫았어요')&&status[4].includes('닫았어요'))
})

test('보드게임 코드로 정원을 동기화하고 시작한 판에 추가 입장을 막는다',async t=>{
  const {join,byCode,waitFor,clients,sizes,views,state,status}=localRoom(t,{
    session:createRoomCode('moon'),board:boardTransport('moon',moon),size:4
  })
  await join('방장')
  await waitFor(()=>state.godory)
  await byCode('손님',{size:2})
  await waitFor(()=>sizes[1]===4)
  clients[0].configure(null,3)
  await waitFor(()=>sizes[1]===3)
  clients[0].publish(freshBoard(moon,3))
  await waitFor(()=>views[1])
  assert.equal(views[1].hands.length,3)
  await byCode('늦은 손님')
  await waitFor(()=>status[2])
  assert.match(status[2],/이미 게임/)
})

test('친구 방에서 이름이 없어도 요괴 프로필을 공유하고 이름 변경 뒤에도 유지한다',async t=>{
  const {join,waitFor,clients,names,pictures,state}=localRoom(t)
  await join('',undefined,12)
  await waitFor(()=>state.godory)
  await join('',undefined,3)
  await waitFor(()=>pictures[1]?.[1]===3)
  await clients[1].rename('구미호')
  await waitFor(()=>names[1]?.[1]==='구미호')
  assert.deepEqual(pictures,[[12,3],[12,3]])
})

for(const [id,mode] of Object.entries({thief,seasons,moon})){
  test(id+' 친구 방 4인 완주, 손패 보호 및 재대결',async t=>{
    const board=boardTransport(id,mode)
    const {join,waitFor,clients,views,names,state,wire}=localRoom(t,{size:4,board})
    let g=freshBoard(mode,4)
    await join('방장',(seat,{value,round,rev})=>{
      if(g.round===round && g.rev===rev && moveBoard(mode,g,seat,value)) clients[0].publish(g)
    })
    await waitFor(()=>state.godory)
    for(let i=1;i<4;i++){
      await join('친구'+i)
      await waitFor(()=>names[i]?.[i]==='친구'+i)
    }
    clients[0].publish(g)
    const synced=()=>[1,2,3].every(i=>views[i]?.round===g.round && views[i].rev===g.rev)
    await waitFor(synced)
    while(!g.over){
      assert.ok(g.rev<100)
      for(const i of [1,2,3]){
        assert.deepEqual(views[i].hands[i],g.hands[i])
        assert.ok(views[i].deck.every(c=>c===-1))
        assert.ok(views[i].hands.every((h,j)=>i===j || h.every(c=>c===-1)))
      }
      const p=g.turn,rev=g.rev,action=mode.bot(p?views[p]:g)
      assert.equal(moveBoard(mode,g,(p+1)%4,action),false)
      if(p) await clients[p].play(views[p],action)
      else{
        assert.ok(moveBoard(mode,g,p,action))
        clients[0].publish(g)
      }
      await waitFor(()=>g.rev===rev+1 && synced())
    }
    for(const v of views.slice(1)) assert.deepEqual(mode.scores(v),mode.scores(g))
    g=freshBoard(mode,4,2)
    clients[0].publish(g)
    await waitFor(synced)
    assert.equal(views[1].turn,1)
    assert.ok(wire.every(msg=>Buffer.byteLength(msg)<=16384))
  })
}

test('맞고 친구 방에서 손패 10장과 손님의 첫 수를 공유한다',async t=>{
  const {join,waitFor,clients,views,configs,state}=localRoom(t)
  const game=deal(1,1,2)
  await join('방장',(seat,{value})=>{
    if(act(game,seat,value)) clients[0].publish(game)
  })
  await waitFor(()=>state.godory)
  clients[0].configure(game.rules,2)
  await join('손님')
  await waitFor(()=>configs[1]?.goal===7)
  clients[0].publish(game)
  await waitFor(()=>views[1])
  assert.deepEqual(views[1].counts,[10,10])
  assert.deepEqual(views[1].hand,game.hands[1])
  assert.equal(views[1].field.length,8)
  assert.ok(!('hands' in views[1]))
  await clients[1].play(views[1],views[1].hand[0])
  await waitFor(()=>views[1].rev===1)
  assert.deepEqual(views[1].counts,[10,9])
})

test('손님이 먼저 고른 바닥패와 손패가 한 수로 공유된다',async t=>{
  const {join,waitFor,clients,views,configs,state}=localRoom(t)
  const game=deal(1,1,2,undefined,{bonusDouble:5,bonusTriple:5})
  game.hands[1]=[0,1,5]
  game.field=[2,3,4]
  await join('방장',(seat,{value})=>{
    if(act(game,seat,value)) clients[0].publish(game)
  })
  await waitFor(()=>state.godory)
  clients[0].configure(game.rules,2)
  await join('손님')
  await waitFor(()=>configs[1]?.goal===7)
  clients[0].publish(game)
  await waitFor(()=>views[1])
  await clients[1].play(views[1],{hand:0,field:3})
  await waitFor(()=>views[1].rev===1)
  assert.equal(views[1].phase,'flip')
  assert.deepEqual(views[1].take,[0,3])
  assert.deepEqual(views[1].hand,[1,5])
  game.deck=[6,8,57,48]
  assert.ok(act(game,1,'tick'))
  clients[0].publish(game)
  await waitFor(()=>views[1].rev===2)
  assert.deepEqual(views[1].won[1],[48,57])
  assert.deepEqual(views[1].rules,game.rules)
})

test('친구 방에서 입장, 이름 변경과 초기화가 판 진행과 별개로 공유된다',async t=>{
  const {join,waitFor,clients,names,views,configs,state,wire}=localRoom(t)
  await join('달토끼')
  await waitFor(()=>state.godory)
  await join('별이')
  await waitFor(()=>names[1]?.[1]==='별이')
  await join('')
  await waitFor(()=>names[2]?.length===3)
  for(const list of names) assert.deepEqual(list,['달토끼','별이',''])
  await clients[0].rename('해님')
  await waitFor(()=>names[2][0]==='해님')
  const custom=rules({startMoney:30000,pointValue:300,bankruptcy:1,cup:3})
  clients[0].configure(custom,5)
  await waitFor(()=>configs[1]?.pointValue===300 && configs[2]?.pointValue===300)
  assert.deepEqual(configs[1],custom)
  const game=deal(1,0,5,undefined,custom)
  clients[0].publish(game)
  await waitFor(()=>views[1] && views[2])
  assert.deepEqual(views[2].rules,custom)
  const before=structuredClone(views)
  await clients[1].rename('단비')
  await waitFor(()=>names.every(list=>list[1]==='단비'))
  await clients[1].rename('')
  await waitFor(()=>names.every(list=>list[1]===''))
  assert.deepEqual(views,before)
  assert.ok(act(game,1,'out'))
  assert.ok(act(game,2,'in'))
  assert.ok(act(game,3,'in'))
  clients[0].publish(game)
  await waitFor(()=>views[1].phase==='play' && views[2].phase==='play')
  for(const g of views.slice(1)){
    assert.deepEqual(g.sales,game.sales)
    assert.deepEqual(g.balance,game.balance)
    assert.equal(g.balance[1],0)
    assert.deepEqual(g.sales[0].shown,[])
    assert.equal(g.sales[1].forced,true)
  }
  game.won[0]=[32]
  assert.ok(act(game,0,'double'))
  clients[0].publish(game)
  await waitFor(()=>views[1].cup===1 && views[2].cup===1)
  assert.equal(views[2].turn,0)
  assert.equal(views[2].rules.cup,3)
  assert.doesNotMatch(wire.join(''),/달토끼|별이|해님|단비/)
})
