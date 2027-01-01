import {view,handSize} from './engine.js'
import {encode,decode,rules,maxBonus} from './rules.js'

export const classicTransport={
  id:'classic',maxSize:5,
  code:(game,config)=>encode(game?.rules??config??rules()),
  view:(game,seat)=>({...view(game,seat),rules:undefined}),
  valid:safeView,
  settings:decode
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
    g.field.every(c=>c<48 || (Number.isInteger(g.buried?.[c]) && g.buried[c]>=1 && g.buried[c]<=12)) &&
    g.sales.length<=2 && g.sales.every(s=>Number.isInteger(s.i)&&s.i>=0&&s.i<n&&cards(s.sold)&&cards(s.shown)&&Number.isInteger(s.price)) &&
    g.balance.length===n && g.balance.every(Number.isSafeInteger) &&
    (!g.result || Number.isInteger(g.result.winner) && Number.isSafeInteger(g.result.points) &&
      g.result.rows.length<=2 && g.result.rows.every(row=>[row.i,row.payer,row.factor,g.result.base,g.result.goFactor].every(Number.isSafeInteger))) &&
    typeof g.call==='string' && /^[가-힣0-9! +]{0,80}$/.test(g.call) &&
    ['join','play','flip','collect','pick','pickDraw','decide','cup','end'].includes(g.phase)
}
