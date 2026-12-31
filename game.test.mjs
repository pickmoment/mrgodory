import test from 'node:test'
import assert from 'node:assert/strict'
import {score,deal,act,view,bot,sale,nextDeal,tricks,automatic,funds,eliminated,matchOver} from './game.js'
import {rules,fields,encode,decode,presets,presetName} from './rules.js'

test('시작 금액과 점당 금액은 프리셋과 별도로 저장하고 공유한다',()=>{
  assert.equal(rules().startMoney,10000)
  assert.equal(rules().pointValue,100)
  const custom=rules({startMoney:50000,pointValue:500})
  assert.deepEqual(decode(encode(custom)),custom)
  assert.equal(presetName(custom),'친구 고스톱')
  assert.deepEqual(rules({startMoney:-1,pointValue:0.5}),rules())
  assert.throws(()=>decode(encode(rules())+'.1000.0'))
})

test('광팔이와 나가리 후 잔액을 이월하고 다음 판 손익만 따로 계산한다',()=>{
  const g=deal(1,0,4,undefined,{startMoney:1000,pointValue:200})
  g.hands[1]=[0,41,47,2,3,5,6]
  assert.ok(act(g,1,'out'))
  assert.deepEqual(g.balance.map((_,i)=>funds(g,i).balance),[1000,2200,400,400])
  g.result={winner:-1}
  const next=nextDeal(g)
  assert.deepEqual(funds(next,1),{balance:2200,change:0,points:0,total:1200,refills:0,added:0})
  assert.equal(funds(next,2).balance,400)
  assert.equal(funds(deal(1,0,4,undefined,g.rules),1).balance,1000)
})

test('파산 규칙 공유와 0원 경계, 계속 진행과 게임 종료',()=>{
  for(const bankruptcy of [0,1,2,3]){
    const config=rules({startMoney:300,pointValue:100,bankruptcy})
    assert.deepEqual(decode(encode(config)),config)
    const g=deal(1,0,3,undefined,config)
    g.balance=[6,-3,-3]
    assert.equal(matchOver(g),false)
    assert.equal(funds(g,1).balance,0)
    g.result={winner:-1}
    assert.equal(matchOver(g),bankruptcy>=2)
    if(bankruptcy>=2) assert.throws(()=>nextDeal(g),/파산/)
    else assert.equal(funds(nextDeal(g),1).balance,bankruptcy===1?300:0)
  }
  assert.equal(rules({bankruptcy:9}).bankruptcy,0)
  assert.ok(rules({startMoney:0,bankruptcy:1}).startMoney>0)
})

test('정산 후에만 필요한 만큼 리필하고 이월해도 손익은 그대로다',()=>{
  const g=deal(1,0,3,undefined,{startMoney:500,pointValue:100,bankruptcy:1})
  g.balance=[20,-16,-4]
  assert.equal(funds(g,1).balance,-1100)
  g.result={winner:0}
  const expected={balance:400,total:-1600,points:-16,change:-1600,refills:3,added:3}
  assert.deepEqual(funds(g,1),expected)
  assert.deepEqual(funds(view(g,1),1),expected)
  const next=nextDeal(g)
  assert.deepEqual(funds(next,1),{...expected,change:0,points:0,added:0})
  next.balance=[24,-20,-4]
  next.result={winner:0}
  assert.equal(funds(next,1).added,1)
  assert.equal(funds(next,1).balance,500)
  assert.equal(funds(next,1).refills,4)
  assert.equal(next.balance.reduce((sum,_,i)=>sum+funds(next,i).total,0),0)
})

test('참가 제한은 좌석을 유지하고 선과 광팔이, 손패 배분에서 파산자를 제외한다',()=>{
  const g=deal(1,0,5,undefined,{startMoney:100,bankruptcy:2,rotate:1})
  g.balance=[1,-1,0,0,0]
  g.result={winner:0}
  const next=nextDeal(g)
  assert.deepEqual(next.players,[2])
  assert.deepEqual(next.waiting,[3,4,0])
  assert.equal(eliminated(view(next,1),1),true)
  assert.deepEqual(view(next,1).hand,[])
  assert.equal(act(next,1,'in'),false)
  assert.ok(act(next,3,'out'))
  assert.deepEqual(next.sales.map(s=>s.i),[3])
  assert.equal(next.deck.length,21)
  next.balance=[2,-1,-1,0,0]
  next.result={winner:0}
  const last=nextDeal(next)
  assert.deepEqual(last.players,[3,4,0])
  assert.equal(last.phase,'play')
  assert.deepEqual(last.hands.map(h=>h.length),[7,0,0,7,7])
  while(!last.result) assert.ok(act(last,last.turn,bot(last)))
  assert.deepEqual(last.balance.slice(1,3),[-1,-1])
  last.balance=[3,-1,-1,-1,0]
  assert.equal(matchOver(last),true)
})

test('광, 쌍피 둘 다 팔고 선은 내지 않는다',()=>{
  const g=deal(1,4,5)
  const cards=[0,41,47,2,3,5,6]
  for(const c of cards){
    const piles=[g.deck,g.field,...g.hands]
    const source=piles.find(p=>p.includes(c))
    const index=source.indexOf(c)
    const replace=g.hands[0].findIndex(v=>!cards.includes(v))
    if(source!==g.hands[0]) [source[index],g.hands[0][replace]]=[g.hands[0][replace],c]
  }
  assert.deepEqual(view(g,1).field,[])
  assert.ok(!act(g,1,'in'))
  assert.ok(act(g,0,'out'))
  assert.ok(act(g,1,'in'))
  assert.ok(act(g,2,'in'))
  assert.deepEqual(g.players,[4,1,2])
  assert.equal(g.sales[0].price,3)
  assert.equal(g.balance[4],0)
  assert.equal(g.balance[0],6)
  const owed=3+g.sales[1].price
  assert.deepEqual(g.balance.slice(1,3),[-owed,-owed])
  assert.equal(g.deck.length,21)
  assert.equal(g.hands[0].length,0)
  assert.equal(g.hands[3].length,0)
  assert.equal(g.turn,4)
})

test('광 점수와 단, 고도리, 쌍피',()=>{
  assert.equal(score([0,8,44]).base,2)
  assert.equal(score([0,8,28,40,44]).base,15)
  assert.equal(score([4,12,29]).base,5)
  assert.equal(score([1,5,9]).base,3)
  assert.equal(score([2,3,6,7,10,11,41,47]).base,1)
  assert.equal(sale([32],rules()).price,0)
})

test('뻑, 쪽, 따닥 및 바닥 선택',()=>{
  for(const [floor,call] of [[[2],'뻑!'],[[],'쪽!'],[[2,3],'따닥!']]){
    const g=deal()
    g.field=[...floor,7]
    g.hands[0]=[0,6]
    g.deck=[12,1]
    act(g,0,0)
    if(floor.length===2){
      assert.ok(!act(g,0,7))
      assert.ok(act(g,0,2))
    }
    act(g,0,'tick')
    assert.equal(g.call,call)
    act(g,0,'tick')
    assert.equal(g.won[0].length,floor.length===1?0:floor.length+2)
  }
})

test('3~5명 자동 진행에서 패 보존, 정산, 비공개 정보 확인',()=>{
  for(let i=0;i<500;i++){
    const size=3+i%3,g=deal(1,i%size,size)
    while(!g.result){
      assert.ok(act(g,g.turn,bot(g)))
      assert.ok(g.rev<=130)
      const all=[...g.deck,...g.hands.flat(),...g.won.flat(),...g.field]
      assert.equal(all.length,48)
      assert.equal(new Set(all).size,48)
      assert.equal(g.balance.reduce((a,b)=>a+b),0)
      const display=view(g,0)
      assert.ok(!('deck' in display) && !('hands' in display))
    }
  }
})

test('프리셋, 선택지 전체 직렬화와 배포 규칙 고정',()=>{
  for(const r of Object.values(presets)) assert.deepEqual(decode(encode(r)),r)
  for(const [key,,,opts] of fields) for(const v of Object.keys(opts)){
    const original=rules({[key]:+v})
    assert.equal(original[key],+v)
    assert.deepEqual(decode(encode(original)),original)
  }
  assert.throws(()=>decode('invalid'))
})

test('광팔이 단가, 공개 범위와 선 부담',()=>{
  const r=rules({lightPrice:3,doublePrice:2,allPay:1,alone:0,reveal:1,forced:0,bottom:1})
  assert.equal(sale([41,47],r).price,0)
  assert.equal(sale([0,41,47],r).price,7)
  assert.equal(sale([0,41,47],r,true).price,0)
  const g=deal(1,0,4,undefined,r)
  const returned=[...g.hands[1]],deck=[...g.deck]
  act(g,1,'out')
  const pay=sale(returned,r).price
  assert.deepEqual(g.sales[0].shown,returned)
  assert.deepEqual(g.deck,[...returned,...deck])
  assert.equal(g.balance[0],0-pay)
  assert.equal(g.balance[1],3*pay)
})

test('흔들기, 폭탄과 추가 뒤집기',()=>{
  const g=deal(1,0,3,undefined,{shake:2,bomb:2,flip:1,collect:1})
  g.hands[0]=[0,1,2,4,5,6,10]
  g.field=[7,21]
  g.deck=[9,12,16,13]
  assert.equal(tricks(g,g.hands[0]).length,2)
  assert.ok(act(g,0,'shake1'))
  assert.ok(!act(g,0,4))
  assert.ok(act(g,0,0))
  assert.equal(automatic(g),false)
  assert.ok(act(g,0,'flip'))
  assert.ok(act(g,0,'collect'))
  g.turn=0
  assert.ok(act(g,0,'bomb2'))
  assert.equal(g.shakes[0],2)
  assert.equal(g.skips[0],2)
  assert.ok(act(g,0,'flip'))
  assert.equal(automatic(g),false)
  assert.ok(act(g,0,'collect'))
  assert.ok([4,5,6,7].every(c=>g.won[0].includes(c)))
  g.turn=0
  assert.ok(act(g,0,'skip'))
  assert.equal(g.skips[0],1)
})

test('국진 선택과 연속 보너스',()=>{
  const g=deal(1,0,3,undefined,{cup:2,bonus:2})
  g.field=[33]
  g.hands[0]=[32,5]
  g.deck=[9,20,48,49]
  act(g,0,32)
  act(g,0,'tick')
  assert.equal(g.drawn,20)
  act(g,0,'tick')
  assert.equal(g.phase,'cup')
  act(g,0,'double')
  assert.equal(score(g.won[0],g).pi,7)
  assert.equal(score(g.won[0],g).animal,0)
})

test('첫뻑 보상과 자뻑 먹기',()=>{
  const g=deal(1,0,3,undefined,{firstP:3,selfP:2})
  g.hands[0]=[0,3,10]
  g.field=[1,9]
  g.won[1]=[6,7]
  g.deck=[23,24,2]
  for(const v of [0,'tick','tick']) act(g,0,v)
  assert.deepEqual(g.balance,[6,-3,-3])
  assert.equal(funds(g,0).change,600)
  g.turn=0
  for(const v of [3,'tick','tick']) act(g,0,v)
  assert.equal(g.won[1].length,0)
  assert.equal(g.won[0].length,6)
})

test('광박·피박 중첩, 고박 대납과 배수 상한',()=>{
  const g=deal(1,0,3,undefined,{cap:16,goTable:1})
  g.phase='decide'
  g.won[0]=[0,8,28,2,3,6,7,10,11,14,15,18,19]
  g.won[1]=[42]
  g.won[2]=[40]
  g.lastGo=2
  g.go[0]=4
  g.carry=2
  act(g,0,'stop')
  assert.equal(g.result.goFactor,3)
  assert.deepEqual(g.result.rows.map(r=>r.factor),[16,6])
  assert.equal(g.result.base,3+1+2) // 삼광, 피 10장, 1고와 2고
  assert.deepEqual(g.balance,[132,0,-132])
  assert.deepEqual(g.balance.map((_,i)=>funds(g,i).balance),[23200,10000,-3200])
})

test('연속 나가리, 선 순환과 다음 판 규칙 보존',()=>{
  let g=deal(1,0,4,undefined,{stack:1,rotate:1})
  for(let i=0;i<2;i++){
    g.result={winner:-1}
    g=nextDeal(g)
    assert.equal(g.carry,2**(i+1))
    assert.equal(g.players[0],i+1)
  }
})

test('무작위 규칙으로 1000판 완주 및 48장과 보너스피 보존',()=>{
  for(let k=0;k<1000;k++){
    const config={}
    for(const [key,,,values] of fields){
      const keys=Object.keys(values)
      config[key]=+keys[Math.floor(Math.random()*keys.length)]
    }
    const n=3+k%3,g=deal(1,k%n,n,undefined,config)
    while(!g.result){
      assert.ok(act(g,g.turn,bot(g)))
      assert.ok(g.rev<120)
      const cards=[...g.deck,...g.field,...g.hands.flat(),...g.won.flat()]
      assert.equal(cards.length,config.bonus && g.phase!=='join'?50:48)
      assert.equal(new Set(cards).size,cards.length)
      assert.equal(g.balance.reduce((a,b)=>a+b),0)
    }
  }
})
