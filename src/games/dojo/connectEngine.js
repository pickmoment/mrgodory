import {month,kind,bonusSets} from '../../cards/model.js'
import {randomShuffle} from '../../cards/shuffle.js'

const range=n=>Array.from({length:n},(_,i)=>i)
const distance=([x,y],[u,v])=>Math.abs(x-u)+Math.abs(y-v)

// Every two-turn path has a vertical or horizontal middle segment.
// Include a one-cell border so the player can route around the outside.
export function route({cells,cols},a,b){
  if(a===b || cells[a]==null || cells[b]==null || month(cells[a])!==month(cells[b])) return
  const rows=cells.length/cols
  const start=[a%cols,Math.floor(a/cols)],end=[b%cols,Math.floor(b/cols)]
  const [x,y]=start,[u,v]=end
  const vacant=(i,j)=>i<0 || j<0 || i>=cols || j>=rows || cells[j*cols+i]==null
  function clear([i,j],[k,l]){
    const dx=Math.sign(k-i),dy=Math.sign(l-j)
    while(i!==k || j!==l){
      i+=dx
      j+=dy
      if((i!==u || j!==v) && !vacant(i,j)) return false
    }
    return true
  }
  if((x===u || y===v) && clear(start,end)) return [start,end]
  if(x!==u && y!==v){
    for(const turn of [[x,v],[u,y]]) if(clear(start,turn) && clear(turn,end)) return [start,turn,end]
  }
  let best,length=Infinity
  function check(p,q){
    const cost=distance(start,p)+distance(p,q)+distance(q,end)
    if(cost<length && clear(start,p) && clear(p,q) && clear(q,end)){
      best=[start,p,q,end]
      length=cost
    }
  }
  if(y!==v) for(let i=-1;i<=cols;i++) if(i!==x && i!==u) check([i,y],[i,v])
  if(x!==u) for(let j=-1;j<=rows;j++) if(j!==y && j!==v) check([x,j],[u,j])
  return best
}

export function links(g,limit=Infinity){
  const moves=[]
  for(let a=0;a<g.cells.length;a++){
    const id=g.cells[a]
    if(id==null) continue
    for(let b=a+1;b<g.cells.length;b++){
      if(g.cells[b]==null || month(g.cells[b])!==month(id)) continue
      const path=route(g,a,b)
      if(!path) continue
      moves.push({a,b,path})
      if(moves.length>=limit) return moves
    }
  }
  return moves
}

export function rearrange(g,rng){
  const deck=randomShuffle(g.cells.filter(c=>c!=null),rng)
  g.cells.fill(null)
  g.cells.splice(0,deck.length,...deck)
  // Force an adjacent pair only if the shuffled board is still blocked.
  if(deck.length && !links(g,1).length){
    const i=g.cells.findIndex((id,k)=>k>0 && month(id)===month(deck[0]))
    g.cells[i]=deck[1]
    g.cells[1]=deck[i]
  }
}

export function create({level,daily,rng}){
  const [cols,n,seconds]=daily?[4,12,0]:[[4,16,60],[6,36,120],[8,48,150]][level-1]
  const months=randomShuffle(range(12),rng)
  const cells=months.flatMap(m=>randomShuffle(range(4).map(i=>4*m+i),rng).slice(0,daily?2:4)).slice(0,n)
  const g={cells,cols,seconds,hints:3,shuffles:2,timed:false,won:[],chain:0,best:0,penalty:0}
  rearrange(g,rng)
  return g
}

export function match(g,a,b,rng){
  const path=route(g,a,b)
  if(!path){
    g.chain=0
    g.penalty++
    return
  }
  const lines=[],effects=[]
  const pair=[g.cells[a],g.cells[b]]
  const rain=pair.includes(44)
  let extra=pair.some(id=>kind(id)==='광' && id!==44)?1:0
  if(extra) effects.push('광')
  function take({a,b,path}){
    const cards=[g.cells[a],g.cells[b]]
    lines.push(path)
    g.cells[a]=g.cells[b]=null
    g.won.push(...cards)
    for(const [,name,...ids] of bonusSets){
      if(!ids.some(id=>cards.includes(id)) || !ids.every(id=>g.won.includes(id))) continue
      if(name==='고도리'){extra+=3;effects.push(name)}
      if(name==='홍단' && g.timed){g.seconds+=10;effects.push('홍단 +10초')}
      if(name==='청단' || name==='홍단' && !g.timed){g.hints+=2;effects.push(name+' 힌트 +2')}
      if(name==='초단'){g.shuffles++;effects.push('초단 섞기 +1')}
    }
  }
  take({a,b,path})
  while(extra>0){
    const moves=links(g)
    if(!moves.length) break
    const near=m=>Math.min(distance(path[0],m.path[0]),distance(path[0],m.path.at(-1)))
    take(moves.reduce((best,m)=>near(m)<near(best)?m:best))
    extra--
  }
  if(lines.length>1) effects.push('자동 '+(lines.length-1)+'쌍')
  g.best=Math.max(g.best,++g.chain)
  if(g.won.length<g.cells.length && !links(g,1).length){
    rearrange(g,rng)
    effects.push('막혀서 자동 섞기')
  }
  if(rain) effects.push('비광 · 연결할 패 표시')
  return {lines,effects,rain}
}
