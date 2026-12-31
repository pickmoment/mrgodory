import {shuffle} from '../cards/shuffle.js'

export const seasonNames=['봄','여름','가을','겨울']
export function dealTerritory(n){
  const deck=Array.from({length:48},(_,i)=>i).filter(id=>id%4!==3)
  shuffle(deck)
  return {turn:0,over:false,hands:Array.from({length:n},()=>deck.splice(-3)),deck}
}

export const isInt=(n,low,high)=>Number.isInteger(n)&&n>=low&&n<=high
export const listOf=(v,max,f)=>Array.isArray(v)&&v.length<=max&&v.every(f)
export const isCard=id=>isInt(id,0,47)
export function validBase(g){
  const handCard=id=>id===-1||isCard(id)
  return g!=null&&listOf(g.hands,4,h=>listOf(h,3,handCard))&&g.hands.length>=2&&
    listOf(g.deck,30,handCard)&&isInt(g.turn,0,g.hands.length-1)&&typeof g.over==='boolean'
}

export function holdings(owners,p){
  const counts=[0,0,0,0]
  owners.forEach((i,m)=>{if(i===p) counts[Math.floor(m/3)]++})
  return counts
}
export const premium=c=>c.reduce((v,n)=>v+[0,0,2,7][n],0)+(c.every(Boolean)?5:0)
