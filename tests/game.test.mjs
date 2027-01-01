import test from 'node:test'
import assert from 'node:assert/strict'
import {score,label} from '../src/cards/model.js'
import {fieldMonth,placement,rewards} from '../src/classic/changes.js'
import {classicTransport} from '../src/classic/transport.js'
import {deal,act,view,bot,sale,nextDeal,tricks,automatic,funds,eliminated,matchOver,canLowerCup} from '../src/classic/engine.js'
import {faces,back,deckArt,bonusFace} from '../src/cards/art.js'
import {rules,fields,encode,decode,presets,presetName} from '../src/classic/rules.js'

test('기본 화투 48장과 뒷면의 그림 참조가 모두 유효하다',()=>{
  assert.equal(faces.length,48)
  assert.equal(new Set(faces).size,48)
  const svg=deckArt+faces.join('')+back
  assert.doesNotMatch(svg,/undefined|NaN/)
  const ids=[...svg.matchAll(/ id="([^"]+)"/g)].map(m=>m[1])
  const defined=new Set(ids)
  assert.equal(defined.size,ids.length)
  for(const [,ref] of svg.matchAll(/ href="#([^"]+)"/g)) assert.ok(defined.has(ref),ref)
  assert.equal(svg.match(/>光<\/text>/g).length,5)
})

test('월과 종류 표시는 독립적으로 바뀌고 국진과 보너스피의 현재 종류를 따른다',()=>{
  assert.equal(label(0),'1월 송학 광')
  assert.equal(label(0,null,{month:true,kind:false}),'1월 송학')
  assert.equal(label(0,null,{month:false,kind:true}),'광')
  assert.equal(label(0,null,{month:false,kind:false}),'')
  assert.equal(label(32,{cup:1},{kind:true}),'쌍피')
  assert.equal(label(49,{rules:{bonus:2}},{kind:true}),'삼피')
})

test('손패와 뒤집은 패의 짝은 내려놓기 직전 바닥을 기준으로 한 번씩만 판정한다',()=>{
  const g=deal()
  g.field=[4,5,12]
  g.hands[0]=[6,16]
  g.deck=[23,20]
  const step=value=>{
    const before=structuredClone(view(g,0))
    assert.ok(act(g,g.turn,value))
    return placement(before,view(g,0))
  }
  assert.deepEqual(step(6),{ids:[6],targets:[4,5],draw:false})
  assert.equal(step(4),null)
  assert.deepEqual(step('tick'),{ids:[20],targets:[],draw:true})
  assert.equal(step('tick'),null)
  g.hands[1]=[8]
  g.deck=[13]
  assert.deepEqual(step(8),{ids:[8],targets:[],draw:false})
  assert.deepEqual(step('tick'),{ids:[13],targets:[12],draw:true})
  assert.equal(placement(g,g),null)
})

test('바닥패를 먼저 고르면 손패와 바닥패 선택을 한 수로 처리한다',()=>{
  const g=deal()
  g.field=[0,1,8]
  g.hands[0]=[2,3,9]
  g.deck=[20,12]
  const before=structuredClone(g)
  assert.ok(act(g,0,{hand:3,field:0}))
  assert.equal(g.rev,1)
  assert.equal(g.phase,'flip')
  assert.deepEqual(g.choices,[])
  assert.deepEqual(g.take,[3,0])
  assert.deepEqual(g.hands[0],[2,9])
  assert.deepEqual(placement(before,g),{ids:[3],targets:[0],draw:false})
  assert.ok(act(g,0,'tick'))
  assert.ok(act(g,0,'tick'))
  assert.deepEqual(g.won[0],[3,0])
  assert.deepEqual(g.field,[1,8,12])
})

test('바닥패부터 골라도 뻑, 따닥, 뻑 먹기와 뒤집은 패 선택은 손패부터 낼 때와 같다',()=>{
  for(const [field,draw] of [[[1],2],[[1,2],3],[[1,2,3],8],[[1,8,9],10]]){
    const g=deal()
    g.hands[0]=[0,12]
    g.field=field
    g.deck=[16,draw]
    const normal=structuredClone(g)
    assert.ok(act(normal,0,0))
    if(normal.phase==='pick') assert.ok(act(normal,0,1))
    assert.ok(act(g,0,{hand:0,field:1}))
    assert.ok(act(g,0,'tick'))
    assert.ok(act(normal,0,'tick'))
    assert.deepEqual(g,{...normal,rev:g.rev})
  }
})

test('없는 패, 다른 달, 흔들기 제한에 어긋나는 바닥패 선택은 판을 바꾸지 않는다',()=>{
  const g=deal()
  g.hands[0]=[0,4,5,6]
  g.field=[1,8]
  const before=structuredClone(g)
  for(const value of [{hand:0,field:2},{hand:3,field:1},{hand:0,field:8},{hand:'shake2',field:1}]){
    assert.equal(act(g,0,value),false)
    assert.deepEqual(g,before)
  }
  assert.ok(act(g,0,'shake2'))
  const shaking=structuredClone(g)
  assert.equal(act(g,0,{hand:0,field:1}),false)
  assert.deepEqual(g,shaking)
})

test('피 뺏기 연출은 실제로 넘어온 패만 순서대로 표시하고, 점수 공개 규칙을 따른다',()=>{
  const g=deal()
  g.won=[[2,3,6,7,10,11,14,15],[22,25,26],[41,33]]
  Object.assign(g,{phase:'collect',field:[18,19,32],take:[18,19],steal:2})
  const before=structuredClone(view(g,0))
  assert.ok(act(g,0,'tick'))
  const after=structuredClone(view(g,0))
  const stolen=[{id:22,from:1},{id:41,from:2},{id:26,from:1}]
  assert.deepEqual(rewards(before,after),{to:0,stolen,add:5,total:5,combo:undefined,cards:[]})
  assert.equal(rewards(after,after),null)
  after.rules.display=1
  assert.deepEqual(rewards(before,after),{to:0,stolen})
  after.rules.display=2
  assert.equal(rewards(before,after),null)
})

test('상대에게 피가 없으면 뺏기 없이 완성한 족보만 보여 준다',()=>{
  const g=deal()
  g.won=[[4,12],[5],[32]]
  Object.assign(g,{phase:'collect',field:[29,31,8],take:[29,31],steal:1})
  const before=structuredClone(view(g,0))
  assert.ok(act(g,0,'tick'))
  assert.deepEqual(rewards(before,view(g,0)),{to:0,stolen:[],add:5,total:5,combo:'고도리',cards:[4,12,29]})
})

test('일반 쌍피는 그대로 걷고 상대에게서 온 보너스피는 뺏기로만 표시한다',()=>{
  const g=deal(1,0,3,undefined,{bonusDouble:1})
  Object.assign(g,{phase:'collect',field:[41,42,8],take:[41,42],won:[[],[48],[]],steal:1})
  const before=structuredClone(view(g,0))
  assert.ok(act(g,0,'tick'))
  assert.deepEqual(rewards(before,view(g,0)),{to:0,stolen:[{id:48,from:1}]})
})

test('폭탄 세 장은 한 번에 내고, 손패 없이 뒤집을 때는 낸 패가 없다',()=>{
  const g=deal()
  g.field=[3]
  g.hands[0]=[0,1,2]
  const before=structuredClone(g)
  assert.ok(act(g,0,'bomb1'))
  assert.deepEqual(placement(before,g),{ids:[0,1,2],targets:[3],draw:false})
  g.phase='play'
  const skip=structuredClone(g)
  assert.ok(act(g,0,'skip'))
  assert.equal(placement(skip,g),null)
})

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
  const g=deal(1,2,4,undefined,{startMoney:1000,pointValue:200})
  g.hands[1]=[0,41,47,2,3,5,6]
  assert.ok(act(g,3,'in'))
  assert.ok(act(g,0,'in'))
  assert.deepEqual(g.balance.map((_,i)=>funds(g,i).balance),[400,2200,1000,400])
  g.result={winner:-1}
  const next=nextDeal(g)
  assert.deepEqual(funds(next,1),{balance:2200,change:0,points:0,total:1200,refills:0,added:0})
  assert.equal(funds(next,3).balance,400)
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

test('직접 죽으면 광과 쌍피가 있어도 팔지 못하고 자동으로 빠진 사람만 대금을 받는다',()=>{
  const g=deal(1,4,5)
  const hands=[[0,[0,41,47,2,3,5,6]],[3,[8,28,16,17,18,21,22]]]
  for(const [seat,cards] of hands) for(const c of cards){
    const piles=[g.deck,g.field,...g.hands]
    const source=piles.find(p=>p.includes(c))
    const index=source.indexOf(c)
    const replace=g.hands[seat].findIndex(v=>!cards.includes(v))
    if(source!==g.hands[seat]) [source[index],g.hands[seat][replace]]=[g.hands[seat][replace],c]
  }
  assert.deepEqual(view(g,1).field,[])
  assert.ok(!act(g,1,'in'))
  assert.equal(bot(g),'in')
  assert.ok(act(g,0,'out'))
  assert.deepEqual(g.sales[0],{i:0,forced:false,price:0,sold:[],shown:[]})
  assert.ok(act(g,1,'in'))
  assert.ok(act(g,2,'in'))
  assert.deepEqual(g.players,[4,1,2])
  assert.equal(g.sales[1].forced,true)
  assert.equal(g.sales[1].price,2)
  assert.deepEqual(g.balance,[0,-2,-2,4,0])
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
  assert.equal(sale([32],rules(),true).price,0)
  assert.equal(sale([32],rules({cup:1}),true).price,1)
})

test('일반 피 두 장이면 손패와 뒤집은 패 모두 한 장만 자동으로 고른다',()=>{
  const g=deal()
  g.hands[0]=[0,12]
  g.field=[3,2,6,7]
  g.deck=[16,4]
  const before=structuredClone(view(g,0))
  assert.ok(act(g,0,0))
  assert.equal(g.phase,'flip')
  assert.deepEqual(g.choices,[])
  const flip=structuredClone(view(g,0))
  assert.deepEqual(placement(before,flip).targets,[3])
  assert.ok(act(g,0,'tick'))
  assert.equal(g.phase,'collect')
  assert.deepEqual(g.choices,[])
  assert.deepEqual(placement(flip,view(g,0)).targets,[6])
  assert.ok(act(g,0,'tick'))
  assert.deepEqual(g.field,[2,7])
  assert.deepEqual(g.won[0],[0,3,4,6])
})

test('직접 고른 일반 피는 그대로 가져가고 쌍피와 일반 피는 선택을 기다린다',()=>{
  const g=deal()
  g.hands[0]=[0,12]
  g.field=[2,3,41,42]
  g.deck=[16,40]
  assert.ok(act(g,0,{hand:0,field:3}))
  assert.deepEqual(g.take,[0,3])
  assert.ok(act(g,0,'tick'))
  assert.equal(g.phase,'pickDraw')
  assert.deepEqual(g.choices,[41,42])
  assert.ok(act(g,0,41))
  assert.ok(act(g,0,'tick'))
  assert.deepEqual(g.won[0],[0,3,40,41])
})

test('뻑, 쪽, 일반 피 자동 선택 후 따닥',()=>{
  for(const [floor,call] of [[[2],'뻑!'],[[],'쪽!'],[[2,3],'따닥!']]){
    const g=deal()
    g.field=[...floor,7]
    g.hands[0]=[0,6]
    g.deck=[12,1]
    act(g,0,0)
    if(floor.length===2){
      assert.equal(g.phase,'flip')
      assert.deepEqual(g.take,[0,2])
    }
    act(g,0,'tick')
    assert.equal(g.call,call)
    act(g,0,'tick')
    assert.equal(g.won[0].length,floor.length===1?0:floor.length+2)
  }
})

test('맞고는 두 사람에게 10장씩 나누고 바닥에 8장을 깔며 기본 7점부터 고를 선택한다',()=>{
  const g=deal(1,1,2)
  assert.deepEqual(g.players,[1,0])
  assert.equal(g.turn,1)
  assert.equal(g.phase,'play')
  assert.deepEqual(g.hands.map(h=>h.length),[10,10])
  assert.equal(g.field.length,8)
  assert.equal(g.deck.length,20)
  assert.deepEqual(g.thresholds,[7,7])
  assert.deepEqual(deal(1,0,2,undefined,{goal:5}).thresholds,[5,5])
  assert.equal(presetName(g.rules,2),'친구 고스톱')
  assert.throws(()=>deal(1,0,1))
  g.phase='collect'
  g.won[1]=[0,8,28]
  assert.ok(act(g,1,'tick'))
  assert.equal(g.turn,0)
  g.phase='collect'
  g.won[0]=[1,5,9,4,12,29]
  assert.ok(act(g,0,'tick'))
  assert.equal(g.phase,'decide')
  assert.ok(act(g,0,'stop'))
  assert.equal(g.result.rows.length,1)
  assert.deepEqual(g.balance,[8,-8])
  const next=nextDeal(g)
  assert.deepEqual(next.players,[0,1])
  assert.deepEqual(next.balance,g.balance)
  assert.equal(next.rules.goal,7)
})

test('맞고 첫뻑은 한 명이 지급하고 참가 제한은 파산할 때만 판을 끝낸다',()=>{
  const g=deal(1,0,2,undefined,{firstP:3,bankruptcy:2,startMoney:400})
  g.hands[0]=[0,3]
  g.field=[1]
  g.deck=[23,2]
  for(const v of [0,'tick']) assert.ok(act(g,0,v))
  assert.deepEqual(g.balance,[3,-3])
  assert.equal(g.call,'첫뻑! +3')
  g.result={winner:-1}
  assert.equal(matchOver(g),false)
  assert.equal(nextDeal(g).players.length,2)
  g.balance=[4,-4]
  assert.equal(matchOver(g),true)
  assert.throws(()=>nextDeal(g))
})

test('2~5명 자동 진행에서 패 보존, 정산, 비공개 정보 확인',()=>{
  for(let i=0;i<500;i++){
    const size=2+i%4,g=deal(1,Math.floor(i/4)%size,size)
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

test('이전 설정과 관계없이 자동으로 빠진 사람에게만 광팔이 단가와 선 부담을 적용한다',()=>{
  const r=rules({lightPrice:3,doublePrice:2,allPay:1,alone:0,reveal:1,forced:0,bottom:1})
  assert.equal(sale([41,47],r,true).price,0)
  assert.equal(sale([0,41,47],r,true).price,7)
  assert.equal(sale([0,41,47],r,false).price,0)
  const g=deal(1,0,4,undefined,r)
  const returned=[...g.hands[3]],deck=[...g.deck]
  act(g,1,'in')
  act(g,2,'in')
  const pay=sale(returned,r,true).price
  assert.deepEqual(g.sales[0].shown,returned)
  assert.deepEqual(g.deck,[...returned,...deck])
  assert.equal(g.balance[0],0-pay)
  assert.equal(g.balance[3],3*pay)
})

test('두 명이 직접 죽으면 남은 두 명이 자동 참가하고 대금 이동이 없다',()=>{
  const g=deal(1,0,5,undefined,{reveal:1})
  const returned=[...g.hands[1]]
  assert.ok(act(g,1,'out'))
  assert.ok(act(g,2,'out'))
  assert.deepEqual(g.players,[0,3,4])
  assert.deepEqual(g.sales[0].shown,returned)
  assert.ok(g.sales.every(s=>!s.forced && !s.sold.length && !s.price))
  assert.deepEqual(g.balance,[0,0,0,0,0])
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

test('보너스 쌍피와 삼피 36가지 조합의 장수, 점수, 연속 뒤집기와 규칙 공유',()=>{
  const codes=new Set()
  for(let d=0;d<=5;d++) for(let t=0;t<=5;t++){
    const g=deal(1,0,2,undefined,{bonusDouble:d,bonusTriple:t})
    const code=encode(g.rules)
    codes.add(code)
    assert.deepEqual(decode(code),g.rules)
    const extras=g.deck.filter(id=>id>=48)
    assert.equal(extras.length,d+t)
    assert.equal(new Set(extras).size,d+t)
    assert.ok(g.deck[0]<48)
    assert.equal(score(extras,g).pi,d*2+t*3)
    for(const id of extras) assert.match(bonusFace(id,g),id<48+d?/>쌍피</:/>삼피</)
    g.phase='flip'
    g.deck=[7,8,...extras]
    const before=structuredClone(view(g,1))
    assert.ok(act(g,0,'tick'))
    assert.equal(g.drawn,8)
    assert.deepEqual(g.won[0],extras.reverse())
    const after=structuredClone(view(g,1))
    assert.deepEqual(rewards(before,after)?.bonus,extras.length?extras:undefined)
    after.rules.display=1
    assert.deepEqual(rewards(before,after),extras.length?{to:0,stolen:[],bonus:extras}:null)
    after.rules.display=2
    assert.equal(rewards(before,after),null)
  }
  assert.equal(codes.size,36)
  assert.equal(rules({bonusDouble:6}).bonusDouble,0)
  assert.equal(rules({bonusTriple:-1}).bonusTriple,0)
})

test('첫뻑에는 이번에 뒤집은 보너스피만 묻고 상대가 먹을 때 함께 점수에 넣는다',()=>{
  const g=deal(1,0,3,undefined,{bonusDouble:2,bonusTriple:1,firstP:1})
  g.field=[1,8]
  g.hands[0]=[0,16]
  g.hands[1]=[3,20]
  g.deck=[24,28,2,50,49]
  g.won[0]=[48,41,6,7,10,11,14,15]
  g.won[1]=[18,19,22,23,26]
  assert.ok(act(g,0,0))
  const before=structuredClone(view(g,1))
  assert.ok(act(g,0,'tick'))
  const after=structuredClone(view(g,1))
  assert.deepEqual(after.won,before.won)
  assert.deepEqual(after.take,[])
  assert.deepEqual(after.field,[1,8,0,2,49,50])
  assert.deepEqual(placement(before,after),{ids:[2],targets:[1,0],draw:true,buried:[49,50]})
  assert.equal(rewards(before,after),null)
  assert.deepEqual(after.balance,[2,-1,-1])
  const guest=JSON.parse(JSON.stringify(classicTransport.view(g,1)))
  assert.ok(classicTransport.valid({number:1,seats:2,size:3,seat:1,game:guest}))
  assert.deepEqual(guest.field.map(c=>fieldMonth(guest,c)),[1,3,1,1,1,1])
  assert.ok(act(g,0,'tick'))
  assert.equal(g.turn,1)
  assert.ok(act(g,1,{hand:3,field:1}))
  assert.deepEqual(g.take,[1,0,2,3,49,50])
  assert.ok(act(g,1,'tick'))
  const collecting=structuredClone(view(g,1))
  assert.ok(act(g,1,'tick'))
  assert.deepEqual(g.field,[8,28])
  assert.deepEqual(g.buried,{})
  assert.deepEqual(g.won[1],[18,19,22,23,26,1,0,2,3,49,50,6])
  assert.equal(score(g.won[1],g).pi,13)
  assert.equal(g.phase,'decide')
  assert.deepEqual(rewards(collecting,view(g,1)).stolen,[{id:6,from:0}])
})

test('여러 달에 묻힌 보너스피는 뒤집어서 자뻑을 먹을 때도 해당 달만 걷는다',()=>{
  const g=deal(1,0,2,undefined,{bonusDouble:1,bonusTriple:1})
  g.field=[1,5]
  g.hands=[[0,8],[4,7]]
  g.deck=[16,12,3,6,49,2,48]
  for(const v of [0,'tick','tick',4,'tick','tick']) assert.ok(act(g,g.turn,v))
  assert.deepEqual(g.buried,{48:1,49:2})
  for(const v of [8,'tick','tick']) assert.ok(act(g,0,v))
  assert.deepEqual(g.won[0],[1,0,2,3,48])
  assert.deepEqual(g.field,[5,4,6,49,8])
  assert.deepEqual(g.buried,{49:2})
  for(const v of [7,'tick','tick']) assert.ok(act(g,1,v))
  assert.deepEqual(g.won[1],[5,4,6,7,49,2,3])
  assert.deepEqual(g.buried,{})
})

test('이전 보너스피 설정과 친구 방 코드를 같은 조합으로 읽는다',()=>{
  for(const [bonus,bonusDouble,bonusTriple] of [[0,0,0],[1,2,0],[2,1,1]]){
    const r=rules({bonusDouble,bonusTriple})
    assert.deepEqual(rules({bonus}),r)
    const old=encode(rules()).split('')
    old[8]=String(bonus)
    assert.deepEqual(decode(old.join('')),r)
    assert.equal(encode(r),old.join(''))
  }
  const g={rules:rules({bonusDouble:2})}
  assert.notEqual(bonusFace(48,g),bonusFace(49,g))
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

test('중간 변경은 국진을 열끗으로 보관하고 소유자 차례에 한 번만 내린다',()=>{
  const g=deal(1,0,3,undefined,{cup:3})
  g.field=[33,8]
  g.hands[0]=[32,5]
  g.deck=[9,20]
  assert.equal(sale([32],g.rules,true).price,0)
  assert.equal(act(g,0,'double'),false)
  for(const v of [32,'tick','tick']) assert.ok(act(g,0,v))
  assert.equal(g.phase,'play')
  assert.equal(g.turn,1)
  assert.equal(score(g.won[0],g).animal,1)
  assert.equal(act(g,1,'double'),false)
  assert.equal(act(g,0,'double'),false)
  g.turn=0
  const before=view(g,0)
  const pi=score(g.won[0],g).pi
  assert.equal(canLowerCup(before),true)
  assert.ok(act(g,0,'double'))
  assert.equal(g.rev,before.rev+1)
  assert.equal(g.phase,'play')
  assert.equal(g.turn,0)
  assert.deepEqual(g.hands[0],[5])
  assert.equal(score(g.won[0],g).animal,0)
  assert.equal(score(g.won[0],g).pi,pi+2)
  assert.equal(canLowerCup(view(g,0)),false)
  assert.equal(act(g,0,'animal'),false)
  assert.equal(act(g,0,'double'),false)
  assert.ok(act(g,0,5))
  g.result={winner:0}
  assert.equal(nextDeal(g).cup,0)
})

test('쌍피로 내려 기준 점수를 채우면 고·스톱을 선택하고 마지막 수에는 바로 정산한다',()=>{
  for(const last of [false,true]){
    const g=deal(1,0,3,undefined,{cup:3})
    g.phase='collect'
    g.hands[0]=last?[]:[4]
    g.won[0]=[32,2,3,6,7,10,11,14,15,18,19]
    g.take=[22]
    g.field=[22,5]
    assert.ok(act(g,0,'tick'))
    assert.equal(g.phase,'cup')
    assert.equal(bot(g),'double')
    assert.ok(act(g,0,'double'))
    assert.equal(g.phase,last?'end':'decide')
    if(!last) assert.ok(act(g,0,'stop'))
    assert.equal(g.result.base,4)
  }
})

test('열끗 유지 후 다시 선택할 수 있고 고·스톱 중 전환하면 점수를 다시 판정한다',()=>{
  const g=deal(1,0,3,undefined,{cup:3})
  g.phase='collect'
  g.won[0]=[32,2,3,6,7,10,11,14,15,18,19]
  assert.ok(act(g,0,'tick'))
  assert.equal(g.phase,'cup')
  assert.ok(act(g,0,'animal'))
  assert.equal(g.turn,1)
  g.turn=0
  assert.ok(canLowerCup(g))
  g.won[0]=[32,12,16,20,24,29,36,45]
  g.phase='decide'
  assert.equal(score(g.won[0],g).base,4)
  assert.ok(act(g,0,'double'))
  assert.equal(score(g.won[0],g).base,3)
  assert.equal(g.phase,'decide')
  assert.ok(act(g,0,'stop'))
  assert.equal(g.result.base,3)
})

test('고정 및 획득 시 선택 규칙에서는 나중에 국진을 내릴 수 없다',()=>{
  for(const cup of [0,1,2]){
    const g=deal(1,0,3,undefined,{cup})
    g.won[0]=[32]
    if(cup===2) g.cup=0
    assert.equal(canLowerCup(g),false)
    assert.equal(act(g,0,'double'),false)
  }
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
    const n=2+k%4,g=deal(1,Math.floor(k/4)%n,n,undefined,config)
    while(!g.result){
      assert.ok(act(g,g.turn,bot(g)))
      assert.ok(g.rev<120)
      const cards=[...g.deck,...g.field,...g.hands.flat(),...g.won.flat()]
      assert.equal(cards.length,48+(g.phase==='join'?0:config.bonusDouble+config.bonusTriple))
      assert.equal(new Set(cards).size,cards.length)
      assert.equal(g.balance.reduce((a,b)=>a+b),0)
    }
  }
})
