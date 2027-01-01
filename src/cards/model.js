export const month = id => Math.floor(id/4)+1
export const flowers = '송학 매화 벚꽃 흑싸리 난초 모란 홍싸리 공산 국화 단풍 오동 비'.split(' ')
const kinds = ['광띠피피','열띠피피','광띠피피','열띠피피','열띠피피','열띠피피',
  '열띠피피','광열피피','열띠피피','열띠피피','광쌍피피','광열띠쌍']
export function kind(id,g){
  if(id>=48){
    const doubles=g?.rules?.bonusDouble??(g?.rules?.bonus===2?1:2)
    return id-48<doubles?'쌍':'삼'
  }
  return id===32 && g?.cup===1?'쌍':kinds[month(id)-1][id%4]
}
export function group(id,g){
  const type=kind(id,g)
  return type==='삼'||type==='쌍'?'피':type
}
const names={열:'열끗',쌍:'쌍피',삼:'삼피'}
export function kindName(id,g){
  const type=kind(id,g)
  return names[type]||type
}
export function label(id,g,show={month:true,kind:true}){
  const name=id>=48?'보너스':month(id)+'월 '+flowers[month(id)-1]
  return [show.month&&name,show.kind&&kindName(id,g)].filter(Boolean).join(' ')
}
export const matches = (field,id) => field.filter(c=>month(c)===month(id))

export const bonusSets=[[5,'고도리',4,12,29],[3,'홍단',1,5,9],[3,'초단',13,17,25],[3,'청단',21,33,37]]
export function score(cards,g) {
  let light=0,animal=0,band=0,pi=0
  for(const id of cards){
    switch(kind(id,g)){
      case '광': light++; break
      case '열': animal++; break
      case '띠': band++; break
      case '피': pi++; break
      case '쌍': pi+=2; break
      case '삼': pi+=3; break
    }
  }
  let base = [0,0,0,cards.includes(44)?2:3,4,15][light] + Math.max(0,animal-4)
    + Math.max(0,band-4) + Math.max(0,pi-9)
  const bonuses=[]
  for(const [points,name,a,b,c] of bonusSets){
    if(cards.includes(a) && cards.includes(b) && cards.includes(c)){
      base+=points
      bonuses.push(name)
    }
  }
  return {light,animal,band,pi,base,bonuses}
}
