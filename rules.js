// The order is also the compact wire format for MyRelay.
const toggle={0:'끄기',1:'켜기'}
export const sections=[
  ['광팔이와 참가',[
    ['lightPrice','광 한 장',1,{1:'1점',2:'2점',3:'3점'}],
    ['doublePrice','쌍피 한 장',1,{0:'판매 불가',1:'1점',2:'2점'}],
    ['alone','쌍피만 판매',1,toggle],
    ['allPay','판매 대금 부담',0,{0:'선 제외 2명',1:'참가자 3명'}],
    ['forced','자동으로 빠져도 판매',1,toggle],
    ['reveal','빠진 손패 공개',0,{0:'판매패만',1:'손패 전체'}],
    ['bottom','빠진 패 처리',0,{0:'다시 섞기',1:'더미 아래'}]
  ]],
  ['패와 특수 규칙',[
    ['cup','국진 · 9월 술잔',2,{0:'열끗',1:'쌍피',2:'먹은 사람 선택'}],
    ['bonus','보너스피',0,{0:'없음',1:'쌍피 두 장',2:'쌍피와 삼피'}],
    ['shake','흔들기',1,{0:'없음',1:'한 번',2:'여러 번'}],
    ['bomb','폭탄',1,{0:'없음',1:'허용',2:'흔들기 배수도 적용'}],
    ['four','총통',0,{0:'다시 나누기',1:'즉시 승리 · 10점',2:'계속 진행'}],
    ['firstP','첫뻑 보상',0,{0:'없음',1:'각 1점',3:'각 3점'}],
    ['selfP','자뻑 먹기',2,{1:'피 한 장',2:'피 두 장'}],
    ['kiss','쪽으로 피 뺏기',1,toggle],
    ['doubleHit','따닥으로 피 뺏기',1,toggle],
    ['sweep','싹쓸이로 피 뺏기',1,toggle],
    ['last','마지막 수 피 뺏기',0,toggle]
  ]],
  ['점수와 배수',[
    ['goal','고 가능 점수',3,{3:'3점',5:'5점',7:'7점'}],
    ['piBak','피박',5,{0:'없음',5:'5장 이하',6:'6장 이하'}],
    ['zeroBak','피가 0장일 때',0,{0:'피박 면제',1:'피박 적용'}],
    ['lightBak','광박',1,toggle],
    ['animals','멍따 · 열끗 7장',1,toggle],
    ['goBak','고박 · 마지막 고 독박',1,toggle],
    ['goTable','3고부터 배수',0,{0:'2 · 4 · 8 · 16배',1:'2 · 3 · 4 · 5배'}],
    ['draw','나가리',1,{0:'그대로',1:'다음 판 2배'}],
    ['stack','연속 나가리',0,{0:'최대 2배',1:'매번 2배 누적'}],
    ['cap','최대 배수',0,{0:'제한 없음',16:'16배',32:'32배'}],
    ['rotate','다음 판 선',0,{0:'승자',1:'시계 방향 순환'}]
  ]],
  ['손맛과 진행',[
    ['flip','더미 뒤집기',0,{0:'자동',1:'직접 터치'}],
    ['collect','패 걷기',0,{0:'자동',1:'직접 쓸어 담기'}],
    ['sort','손패 정렬',0,{0:'월별 자동',1:'직접 옮기기'}],
    ['hint','맞는 패 표시',0,{0:'항상',1:'누르는 동안',2:'끄기'}],
    ['display','점수 표시',0,{0:'실시간',1:'획득패만',2:'종료 후 공개'}],
    ['seconds','선택 시간',0,{0:'제한 없음',15:'15초',30:'30초'}],
    ['ai','컴퓨터 성향',1,{0:'공격형',1:'안정형',2:'무작위'}],
    ['advice','쉬는 사람 훈수',1,toggle]
  ]]
]
export const fields=sections.flatMap(([,items])=>items)
const defaults=Object.fromEntries(fields.map(([key,,v])=>[key,v]))
export const presets={
  '친구 고스톱':defaults,
  '가족 고스톱':{...defaults,piBak:0,lightBak:0,animals:0,goBak:0,draw:0,shake:0,bomb:0,cup:0,cap:16},
  '실전 고스톱':{...defaults,shake:2,bomb:2,firstP:1,stack:1,flip:1,collect:1,sort:1,hint:2,display:1,ai:0}
}
export function rules(input={}){
  return Object.freeze(Object.fromEntries(fields.map(([key,,fallback,values])=>{
    const v=input?.[key]
    return [key,Number.isInteger(v)&&Object.hasOwn(values,v)?v:fallback]
  })))
}
export function encode(input){
  return fields.map(([k])=>input[k].toString(36)).join('')
}
export function decode(code){
  if(typeof code!=='string'||code.length!==fields.length) throw Error('판 규칙 버전을 확인하세요.')
  const r=rules(Object.fromEntries(fields.map(([k],i)=>[k,parseInt(code[i],36)])))
  if(encode(r)!==code) throw Error('잘못된 판 규칙입니다.')
  return r
}
export const presetName=r=>Object.keys(presets).find(k=>encode(presets[k])===encode(r))||'우리 집 규칙'
export function saleText(r){
  const pi=r.doublePrice?' · 쌍피 '+r.doublePrice+'점'+(r.alone?'':'(광 필수)'):' · 쌍피 판매 불가'
  return '광 '+r.lightPrice+'점'+pi+'　'+(r.allPay?'세 명':'선 제외 두 명')+'이 각각 지급'
}
