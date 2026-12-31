// Only the host owns the draw pile. Clients need its length and public placements.
export function boardTransport(id,mode){
  return {
    id,
    view(g,seat){
      return {...g, deck:g.deck.map(()=>-1),hands:g.hands.map((hand,i)=>i===seat?hand:hand.map(()=>-1))}
    },
    valid({game:g,code,seats,seat,number,size},n=size){
      if(code!==id || size!==n || ![2,3,4].includes(n) || !Number.isSafeInteger(number) || !Number.isInteger(seats) || seats>n ||
        !Number.isInteger(seat) || seat<1 || seat>=seats) return false
      if(g===null) return true
      return Number.isSafeInteger(g.rev) && Number.isSafeInteger(g.round) && typeof g.over==='boolean' &&
        Array.isArray(g.replaced) && g.replaced.every(i=>Number.isInteger(i)&&i>0&&i<seats) &&
        g.hands?.length===n && mode.validView(g)
    }
  }
}
export function moveBoard(mode,g,seat,value){
  if(g.over || g.turn!==seat || !value || typeof value!=='object' || !mode.act(g,value)) return false
  g.rev++
  return true
}
export function freshBoard(mode,size,round=1,replaced=[]){
  return {...mode.create(size),turn:(round-1)%size,rev:0,round,replaced}
}
