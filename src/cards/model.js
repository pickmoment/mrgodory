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
export const group = (id,g) => ['삼','쌍'].includes(kind(id,g))?'피':kind(id,g)
export const kindName = (id,g) => ({열:'열끗',쌍:'쌍피',삼:'삼피'}[kind(id,g)] || kind(id,g))
export function label(id,g,show={month:true,kind:true}){
  const name=id>=48?'보너스':month(id)+'월 '+flowers[month(id)-1]
  return [show.month&&name,show.kind&&kindName(id,g)].filter(Boolean).join(' ')
}
export const matches = (field,id) => field.filter(c=>month(c)===month(id))

export const bonusSets=[[5,'고도리',4,12,29],[3,'홍단',1,5,9],[3,'초단',13,17,25],[3,'청단',21,33,37]]
export function score(cards,g) {
  const n = t => cards.filter(c=>group(c,g)===t).length
  const light=n('광'), animal=n('열'), band=n('띠')
  const pi=n('피')+cards.reduce((sum,c)=>sum+({쌍:1,삼:2}[kind(c,g)]||0),0)
  const bonuses=bonusSets.filter(([, ,...ids])=>ids.every(id=>cards.includes(id)))
  const base = [0,0,0,cards.includes(44)?2:3,4,15][light] + Math.max(0,animal-4)
    + Math.max(0,band-4) + Math.max(0,pi-9) + bonuses.reduce((v,b)=>v+b[0],0)
  return {light,animal,band,pi,base,bonuses:bonuses.map(b=>b[1])}
}
