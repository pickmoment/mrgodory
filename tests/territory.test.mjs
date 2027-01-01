import test from 'node:test'
import assert from 'node:assert/strict'
import {owner} from '../src/games/seasons/engine.js'
import * as seasons from '../src/games/seasons/index.js'
import {steps,preview} from '../src/games/moon/engine.js'
import * as moon from '../src/games/moon/index.js'
import {boardTransport,freshBoard,moveBoard} from '../src/arcade/board.js'
import {describeMove} from '../src/arcade/travel.js'
import {month} from '../src/cards/model.js'

const context={
  name:i=>'참가자 '+(i+1),colors:['coral','skyblue','mintcream','gold'],
  play:a=>'data-play='+JSON.stringify(a),card:id=>`<span>${id}</span>`
}

test('월하대전 · 양방향 예측이 원래 판을 바꾸지 않고 실제 이동과 일치한다',()=>{
  const g=freshBoard(moon,3)
  while(!g.over){
    const before=structuredClone(g)
    for(const dir of [-1,1]){
      const action={id:g.hands[g.turn][0],dir}
      const expected=structuredClone(before)
      assert.ok(moon.act(expected,action))
      const {next}=preview(g,action)
      assert.deepEqual(next,expected)
      assert.deepEqual(g,before)
    }
    assert.ok(moon.act(g,moon.bot(g)))
  }
})

test('월하대전 · 놓은 띠를 곧바로 회수하는 경로와 반대 경로의 점수를 구분한다',()=>{
  const g=freshBoard(moon,2)
  g.pos[0]=11
  g.hands[0]=[5,8,10]
  const before=structuredClone(g)
  const html=moon.render(g,{...context,me:0,active:true})
  assert.deepEqual(g,before)
  assert.equal(html.match(/data-mn-card=/g).length,3)
  assert.equal(html.match(/data-play=/g).length,2)
  assert.match(html,/data-mn-to="9" data-dir="-1" data-gain="1"/)
  assert.match(html,/data-mn-to="1" data-dir="1" data-gain="7"/)
  assert.match(html,/낸 패 포함 2장 2점 · 점령 3점 · 보급 2점/)
  assert.ok(moveBoard(moon,g,0,{id:5,dir:1}))
  const move=describeMove('moon',moon,before,g)
  assert.deepEqual(move.loot,[7,5])
  assert.match(move.result,/낸 패 포함 2장 획득 · 점령 · 보급 \+2 · \+7점/)
  assert.doesNotMatch(moon.render(g,{...context,me:0,active:false}),/data-play=/)
})

test('월하대전 · 방패 방어와 상대에게서 광을 가져오는 침공을 구분한다',()=>{
  for(const shield of [false,true]){
    const g=freshBoard(moon,2)
    g.hands[0]=[2]
    g.piles[11]=[]
    g.owners[11]=1
    g.won[1]=[47,44]
    g.shields[11]=shield
    const before=structuredClone(g)
    const html=moon.render(g,{...context,me:0,active:true})
    assert.match(html,shield?/방패 방어/:/침공 · 1장 2점/)
    assert.ok(moveBoard(moon,g,0,{id:2,dir:-1}))
    const move=describeMove('moon',moon,before,g)
    assert.equal(move.rival,shield?undefined:1)
    assert.deepEqual(move.loot,shield?[]:[44])
    assert.match(move.result,shield?/방패 방어/:/침공 · 1장 획득 · \+2점/)
  }
})

test('월하대전 · 모든 출발 월에서 양방향으로 1~4칸을 빠짐없이 이동한다',()=>{
  const wire=boardTransport('moon',moon)
  for(let from=0;from<12;from++) for(const id of [2,1,4,0]) for(const dir of [-1,1]){
    const g=freshBoard(moon,2)
    g.pos[0]=from
    g.hands[0]=[id]
    const old=structuredClone(g)
    assert.ok(moveBoard(moon,g,0,{id,dir}))
    const move=describeMove('moon',moon,old,g)
    assert.deepEqual(move.path,Array.from({length:steps(id)+1},(_,i)=>(from+dir*i+12)%12))
    assert.equal(move.path.at(-1),g.pos[0])
    assert.deepEqual(move.loot,g.won[0])
    assert.deepEqual(describeMove('moon',moon,wire.view(old,1),wire.view(g,1)),move)
    assert.equal(describeMove('moon',moon,g,g),null)
    assert.equal(describeMove('moon',moon,g,freshBoard(moon,2,2)),null)
  }
})

test('사계쟁패 · 공개 패의 이동을 구분하고 더미에서 가져온 패는 공개하지 않는다',()=>{
  const wire=boardTransport('seasons',seasons)
  for(const blind of [false,true]){
    const g=freshBoard(seasons,2)
    const before=structuredClone(g)
    assert.ok(moveBoard(seasons,g,0,{place:g.hands[0][0]}))
    const place=describeMove('seasons',seasons,before,g)
    assert.equal(place.tile,month(place.card)-1)
    const draft=structuredClone(g)
    assert.ok(moveBoard(seasons,g,0,{draw:blind?-1:g.market[0]}))
    const move=describeMove('seasons',seasons,wire.view(draft,1),wire.view(g,1))
    assert.equal(move.draw,true)
    assert.equal(move.card,blind?undefined:draft.market[0])
  }
})

test('사계쟁패 두 장 우선, 삼자 동점 시 선점자, 광과 계절별 점수',()=>{
  const g=seasons.create(3)
  assert.equal(owner([0,2]),-1)
  assert.equal(owner([2,0,1]),2)
  assert.equal(owner([1,2,2]),2)
  assert.equal(owner([2,1,2]),2)
  for(const m of [0,1,2,3,4,5,6,9]) g.land[m]=[0,0]
  g.land[11]=[2,1,0]
  assert.deepEqual(seasons.scores(g),[8*3+2+7+7+5,0,4])
  assert.equal(seasons.badge(g,0),true)
  assert.equal(seasons.badge(g,1),false)
})

test('사계쟁패 공개·비공개 뽑기, 뽑기 전후의 잘못된 명령은 무시',()=>{
  const g=seasons.create(2)
  const first=g.hands[0][0],open=g.market[0],top=g.deck.at(-1)
  assert.equal(seasons.act(g,{draw:open}),false)
  assert.equal(seasons.act(g,{place:100}),false)
  assert.ok(seasons.act(g,{place:first}))
  assert.equal(g.turn,0)
  assert.equal(g.draft,true)
  assert.deepEqual(g.land[month(first)-1],[0])
  assert.equal(seasons.act(g,{draw:first}),false)
  assert.equal(seasons.act(g,{place:g.hands[0][0]}),false)
  assert.ok(seasons.act(g,{draw:open}))
  assert.equal(g.turn,1)
  assert.equal(g.market[0],top)
  assert.ok(g.hands[0].includes(open))
  const hidden=g.deck.at(-1)
  assert.ok(seasons.act(g,{place:g.hands[1][0]}))
  assert.ok(seasons.act(g,{draw:-1}))
  assert.equal(g.market[0],top)
  assert.ok(g.hands[1].includes(hidden))
})

test('월하대전 양방향 이동, 낸 패를 직접 수확해 봄 영토 점령',()=>{
  assert.deepEqual([2,41,1,4,0].map(steps),[1,1,2,3,4])
  const g=moon.create(2)
  g.pos[0]=8
  g.hands[0]=[0,4]
  const before=structuredClone(g)
  for(const a of [null,{id:1,dir:1},{id:0,dir:2},{id:'0',dir:-1}]){
    assert.equal(moon.act(g,a),false)
    assert.deepEqual(g,before)
  }
  assert.ok(moon.act(g,{id:0,dir:1}))
  assert.equal(g.pos[0],0)
  assert.deepEqual(g.won[0],[3,0])
  assert.equal(g.owners[0],0)
  assert.deepEqual(moon.scores(g),[8,0])
  g.hands[1]=[1]
  g.pos[1]=1
  assert.ok(moon.act(g,{id:1,dir:-1}))
  assert.equal(g.pos[1],11)
  assert.deepEqual(g.piles[0],[1])
})

test('월하대전 방패는 한 번만 막고 침공 시 광 우선, 2대2면 원래 주인이 수비',()=>{
  const g=moon.create(2)
  g.won=[[45],[47,44,46]]
  g.owners[11]=1
  g.shields[11]=true
  g.piles[11]=[]
  g.hands[0]=[2,6,10]
  const invade=id=>{
    g.pos[0]=0
    g.turn=0
    assert.ok(moon.act(g,{id,dir:-1}))
  }
  invade(2)
  assert.equal(g.last.raid,'blocked')
  assert.equal(g.shields[11],false)
  assert.equal(moon.badge(g,0),false)
  invade(6)
  assert.deepEqual(g.won[0],[45,44])
  assert.equal(g.owners[11],1)
  assert.equal(moon.badge(g,0),true)
  invade(10)
  assert.equal(g.owners[11],0)
  assert.equal(g.shields[11],true)
})

test('월하대전 여름의 인접 보너스와 가을의 수확 보너스',()=>{
  const g=moon.create(4)
  g.pos=[4,4,2,7]
  g.hands[0]=[14]
  assert.ok(moon.act(g,{id:14,dir:-1}))
  assert.equal(g.stock[0],4)
  g.pos[1]=5
  g.hands[1]=[26]
  assert.ok(moon.act(g,{id:26,dir:1}))
  assert.equal(g.stock[1],2)
})

for(const [id,mode] of Object.entries({seasons,moon})){
  const transport=boardTransport(id,mode)
  for(const n of [2,3,4]) test(`${id} ${n}인 완주, 패 보존, 손님 화면, 봇의 비공개 패 미사용`,()=>{
    for(let round=0;round<6;round++){
      const g=mode.create(n)
      let turns=0
      do{
        const v=transport.view(g,g.turn)
        assert.ok(mode.validView(v))
        assert.ok(mode.validView(g))
        assert.deepEqual(mode.bot(g),mode.bot(v))
        if(round===0){
          const html=mode.render(v,{...context,active:true,me:g.turn})
          assert.match(html,/data-play=/)
          assert.doesNotMatch(html,/undefined|NaN/)
        }
        assert.ok(mode.act(g,mode.bot(v)))
        assert.ok(++turns<=66)
        const played=g.hands.flat().concat(g.deck)
        if(id==='moon'){
          const all=played.concat(g.piles.flat(),g.won.flat())
          assert.equal(all.length,48)
          assert.equal(new Set(all).size,48)
          g.owners.forEach((p,m)=>{
            if(p!==-1) assert.ok(g.won[p].filter(c=>month(c)===m+1).length>=2)
          })
        }else{
          assert.equal(played.length+g.market.length+g.land.flat().length,36)
        }
      }while(!g.over)
      assert.ok(mode.validView(g))
      assert.ok(g.hands.every(h=>h.length===0))
      assert.equal(mode.act(g,{place:0}),false)
      assert.ok(mode.scores(g).every(Number.isSafeInteger))
      if(id==='seasons') assert.ok(g.land.every(t=>t.length===3&&owner(t)>=0))
    }
  })
  test(id+' 잘못된 손님 화면 거부',()=>{
    const g=mode.create(3)
    assert.equal(mode.validView(null),false)
    assert.equal(mode.validView({...g,turn:4}),false)
    assert.equal(mode.validView({...g,hands:[[0,1,2],['<bad>'],[]]}),false)
    const bad=id==='moon'?{piles:Array(12).fill([1,2,3,4,5])}:{market:[80]}
    assert.equal(mode.validView({...g,...bad}),false)
  })
}
