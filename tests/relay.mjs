// Explicitly run with npm run test:relay to create a disposable public test session.
import assert from 'node:assert/strict'
import {room} from '../src/network/room.js'
import {act,bot,deal} from '../src/classic/engine.js'
import {rules,presets} from '../src/classic/rules.js'
const program='mrgodory',session='test-'+crypto.randomUUID()
const clients=[],last=[],lobbies=[],messages=[]
const config=rules({...presets['실전 고스톱'],bonus:2,lightPrice:3,doublePrice:2,reveal:1,seconds:15})
let game
const timeout=setTimeout(()=>{throw Error('Timed out waiting for all clients')},75000)
const status=s=>{if(s!=='연결됨') console.log(s)}
const wait=async test=>{while(!test()) await new Promise(resolve=>setTimeout(resolve,30))}
try{
  let joined=1,ready=false
  const host=await room({program,session,onStatus:s=>{status(s);ready=s==='연결됨'},onSeats:n=>joined=n,
    onAction(i,{round,rev,value}){
      assert.equal(round,game.round)
      assert.equal(rev,game.rev)
      assert.ok(act(game,i,value))
    }})
  clients.push(host)
  await wait(()=>ready)
  for(let i=1;i<=4;i++){
    const client=await room({program,session,hostKey:host.host,onStatus:status,onSeats:()=>{},
      onChat:msg=>messages.push(msg.text),
      onView:(g,seat,r)=>{if(g) last[seat]=g;else lobbies[seat]=r}})
    clients.push(client)
    await wait(()=>joined===i+1)
  }
  console.log('5 clients joined')
  host.configure(config,5)
  await wait(()=>[1,2,3,4].every(i=>lobbies[i]?.lightPrice===3))
  for(const r of lobbies.slice(1)) assert.deepEqual(r,config)
  game=deal(1,0,5,undefined,config)
  for(;;){
    const rev=game.rev
    host.publish(game)
    await wait(()=>[1,2,3,4].every(i=>last[i]?.rev===rev))
    for(let i=1;i<=4;i++){
      assert.deepEqual(last[i].hand,game.hands[i])
      assert.deepEqual(last[i].balance,game.balance)
      assert.deepEqual(last[i].rules,config)
      assert.ok(!('deck' in last[i]) && !('hands' in last[i]))
    }
    if(game.result) break
    if(!messages.length && game.phase==='play'){
      await host.remark(1,game.sales[0].i,'잘 쳤다!')
      await wait(()=>messages.length===4)
    }
    const value=['collect','flip'].includes(game.phase)?game.phase:bot(game)
    if(!game.turn || value==='tick') assert.ok(act(game,game.turn,value))
    else{
      await clients[game.turn].play(last[game.turn],value)
      await wait(()=>game.rev>rev)
    }
  }
  console.log('All four guest views matched through revision',game.rev,game.result)
}finally{
  clearTimeout(timeout)
  clients.forEach(c=>c.close())
}
