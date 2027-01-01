// Small, self-contained ink illustrations. Coordinates share a 64px square.
const ink='#28192c',gold='#ffc453',light='#fff1b5',ochre='#bf642b',red='#ef4943',wine='#a32642'
const jade='#43d8b4',teal='#207778',blue='#5294e5',snow='#fff9e5',plum='#5c446b'
const path=(d,fill='none',stroke=ink,width=2.5)=>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`
const paint=(d,color)=>path(d,color,'none')
const line=(d,color,width=2)=>path(d,'none',color,width)
const dot=(x,y,r,fill,stroke=ink,width=2)=>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`
const at=(x,y,a,k,shape)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})">${shape}</g>`
const shine=(x,y,k=1)=>at(x,y,0,k,paint('M0 -9Q1 -1 7 0Q1 1 0 9Q-1 1 -7 0Q-1 -1 0 -9',light))
const svg=body=>'<svg class="dg-art" viewBox="0 0 64 64" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+body+'</svg>'
const coin=dot(0,0,14,ochre)+dot(0,-2,13,gold)+dot(0,-2,10,'none',light)+path('M-4 -6H4V2H-4Z',plum,ochre)
const tassel=line('M0 0V8',gold,4)+path('M-3 7H3L6 20H-6Z',red)+line('M0 11V18',wine)
const chop=path('M-3 -27H3L1 26Q0 30 -1 26Z',gold)+line('M-1 -24V-8',light)+line('M-2 -15H2M-2 -12H2',wine)
const shoe=path('M0 -25C16 -26 13 -5 10 0S13 23 0 24S-10 8 -11 2S-16 -24 0 -25Z',gold)+
  path('M0 -20Q11 -20 6 0Q8 18 0 19Q-8 18 -6 0Q-12 -20 0 -20Z',ochre)+
  line('M-10 -10L9 3M10 -10L-9 3M-9 6L7 13M9 6L-7 13M-7 -16H7',light,3)
const riceCake=path('M-16 4Q-15 -12 0 -12T16 4C16 14 -16 14 -16 4Z','#e6ccce')+
  paint('M-14 1Q-12 -11 0 -11Q10 -11 12 0Q8 8 -14 4',snow)+line('M-6 -5L-3 -6M2 -4L5 -5','#edb28e')
const feather=path('M10 43Q6 19 36 9L32 17L57 5L53 27L44 30L50 31Q39 50 19 49Z',red)+
  paint('M14 39Q15 21 29 16L26 25L49 12L35 32L44 33Q35 43 17 45Z',gold)+
  dot(36,25,9,teal)+dot(36,25,5,jade)+dot(38,23,2,snow,'none')+
  line('M6 58L32 29',ink,6)+line('M6 58L32 29',light,3)
const fire=path('M16 45Q3 35 16 19L21 28Q32 21 27 3Q44 9 41 27L49 17Q61 33 47 45Z',red)+
  paint('M24 43Q15 38 23 30L27 34L34 18L39 34L45 29Q49 39 40 44Z',gold)+paint('M28 43L34 32L38 43Z',light)
const drawings=[
  // 막걸리
  path('M22 8H42L40 20Q65 38 47 55Q32 62 17 55Q-1 38 24 20Z','#ca9265')+
    paint('M25 14H36V23Q49 35 40 54Q15 57 13 41Q13 31 26 21Z',snow)+
    path('M19 7Q32 2 45 7L48 16L38 14L31 18L23 14L16 16Z',red)+
    line('M22 17Q32 19 42 17',gold,3)+path('M32 25L44 37L32 49L20 37Z',wine)+
    paint('M32 29L39 37L32 45L25 37Z',gold)+shine(50,27,.7),
  // 황금 젓가락
  at(25,32,35,1.12,chop)+at(38,34,43,1.06,chop)+shine(16,17)+shine(49,48,.65),
  // 복주머니
  path('M20 20L13 8L24 10L32 4L40 10L51 8L44 21C73 49 48 60 32 58C14 61 -7 48 20 20Z',wine)+
    paint('M20 22H38Q59 48 32 54Q5 54 12 36Z',red)+
    line('M19 19Q32 23 45 19',ink,7)+line('M19 19Q32 23 45 19',gold,4)+
    line('M14 37L19 30','#ffae81',3)+at(32,39,0,.8,coin)+at(47,20,-20,1,tassel),
  // 짚신
  at(21,30,19,.98,shoe)+at(43,34,25,1,shoe),
  // 찹쌀떡
  path('M4 41Q32 58 60 41Q58 58 32 58T4 41Z',teal)+
    path('M4 41Q30 27 60 41Q34 57 4 41Z',jade)+
    at(19,37,0,.95,riceCake)+at(43,38,0,.95,riceCake)+at(32,21,0,1.05,riceCake)+
    path('M30 12Q13 13 12 4Q26 1 30 12Z',jade),
  // 엽전 꾸러미
  line('M10 33Q-3 12 24 10T50 31',wine,6)+line('M10 33Q-3 12 24 10T50 31',red)+
    at(21,29,-20,1.2,coin)+at(43,30,27,1.2,coin)+at(31,44,10,1.15,coin)+shine(53,10),
  // 도깨비 부채
  path('M32 55L3 23Q32 -8 61 23Z',red)+path('M32 55L8 29Q32 8 56 29Z',teal)+
    paint('M22 20L27 26L32 19L37 26L42 20L40 30L32 38L24 30Z',gold)+
    line('M27 28L29 29M37 28L35 29',ink,3)+
    line('M32 54L5 23M32 54L59 23M32 54L17 24M32 54L47 24M32 54V37',gold,3)+dot(32,54,5,gold),
  // 호랑이 가죽
  path('M19 17L9 10L4 22L15 29L14 40L5 51L15 58L24 49Q32 55 40 49L49 58L59 51L50 40L49 29L60 22L55 10L44 17Q32 3 19 17Z','#ff9939')+
    paint('M23 18Q32 13 41 18L39 45Q32 52 25 45Z','#ffdb91')+
    paint('M26 12L32 24L38 12L32 10ZM14 24L29 29L15 31ZM50 24L35 29L49 31ZM14 34L27 38L14 41ZM50 34L37 38L50 41ZM28 51L32 41L36 51Z',ink),
  // 요술 거울
  at(33,30,32,1,path('M-4 8H4L5 32H-5Z',gold)+dot(0,-5,22,gold)+dot(0,-5,17,'#79cdee')+
    paint('M-16 -6L7 -20L13 -16L-14 1ZM-11 6L15 -12L16 -8L-6 9Z',snow)+dot(0,18,4,jade))+
    shine(15,16)+shine(51,41,.8),
  feather,
  // 달빛 옥패
  at(32,40,0,1,tassel)+line('M32 17C9 4 54 3 32 17',gold,4)+dot(32,30,20,teal)+
    dot(32,28,17,jade,light)+paint('M34 15A13 13 0 1 0 45 34A14 14 0 0 1 34 15',light)+shine(39,23,.65),
  // 부적
  at(32,32,16,1,path('M-16 -26H16V26H-16Z',gold)+path('M-13 -23H13V23H-13Z',light,ochre,1)+
    line('M-8 -16L-5 -12L0 -17L5 -12L8 -16M-8 -7H8L-6 4H6L-7 16M0 -10V18L9 12',wine,3)),
  // 도깨비 감투
  path('M11 31Q4 26 5 10Q12 19 25 17L40 17Q55 17 59 10Q59 25 53 31Z',light)+
    path('M9 43Q9 5 32 6Q55 5 55 43Z',plum)+path('M27 6Q20 22 22 41H42Q42 19 36 6Z','#886ba0')+
    path('M6 39Q32 31 58 39L60 51Q32 58 4 51Z',wine)+line('M8 47Q32 50 56 47',gold,3)+
    path('M32 30L43 42L32 54L21 42Z',gold)+dot(32,42,5,jade),
  // 도깨비 방망이
  at(32,32,42,1,path('M-4 -1H4L5 35H-5Z',ochre)+line('M-4 22L4 18M-4 29L4 25',gold,3)+
    path('M-12 -29Q0 -37 12 -29L9 10Q0 15 -9 10Z',wine)+
    path('M-11 -25L-19 -20L-11 -16ZM11 -25L19 -20L11 -16ZM-10 -9L-17 -5L-10 -1ZM10 -9L17 -5L10 -1Z',light)+
    line('M-10 -27H10M-9 7H9',gold,4)+dot(0,-16,4,gold)+dot(0,-3,4,gold)),
  // 저승 명부
  at(32,32,12,1,path('M-19 -23L19 -26V22L-19 26Z',snow)+path('M-20 -25L19 -28V18L-20 22Z',plum)+
    line('M-12 -25V21',ink)+line('M-20 -17H-9M-20 -6H-9M-20 5H-9M-20 16H-9',gold,3)+
    path('M-3 -20L11 -21V10L-3 11Z',light)+line('M1 -13H7M4 -16V-7M1 0L7 5M7 0L1 5',wine,2.5)),
  // 태극옥
  dot(32,32,26,gold)+dot(32,32,22,blue)+path('M10 32A22 22 0 0 1 54 32A11 11 0 0 0 32 32A11 11 0 0 1 10 32',red)+
    line('M17 23Q22 15 30 15',snow,3)+shine(51,48),
  // 여의주
  dot(32,33,23,teal)+dot(31,30,20,jade,'none')+paint('M13 34Q22 50 32 35T50 26Q44 48 19 45Z',teal)+
    line('M18 27Q20 19 29 17',snow,5)+shine(39,33,1.1)+shine(53,10,.85)+shine(10,48,.65),
  // 화로
  path('M14 44L11 57H20L24 44M50 44L53 57H44L40 44',gold)+fire+
    path('M8 34Q32 39 56 34L51 51Q32 57 13 51Z',plum)+path('M5 32Q32 36 59 32V38Q32 43 5 38Z',gold)+
    line('M22 45V48M32 45V49M42 45V48',red,3),
  // 새장
  dot(32,9,6,'none',gold,3)+path('M10 53V32C10 4 54 4 54 32V53Z',teal)+
    paint('M12 36L29 38Q29 23 40 30L47 34L41 35Q36 54 20 44Z',snow)+dot(36,33,1.5,ink,'none')+
    line('M12 51V30Q12 12 32 12Q52 12 52 30V51M23 51V29Q23 14 32 12Q43 14 43 29V51M10 26H54',gold,3)+
    path('M6 50H58L55 58H9Z',gold),
  // 인삼
  line('M32 25L27 10M31 20L42 9',jade,3)+path('M31 17Q12 22 9 10Q20 5 31 17M34 16Q45 3 56 12Q48 25 34 16Z',jade)+
    dot(30,8,5,red)+dot(38,10,4,red)+
    path('M26 22Q32 15 38 22L40 31L55 38L39 36L38 43L46 59L32 46L19 59L25 42L24 34L8 43L24 28Z',light)+
    line('M29 26H34M29 33H35M30 39H33',ochre),
]
export const relicArt=id=>svg(drawings[id])

const gat=path('M15 26L21 4H43L49 26Z',plum)+path('M2 25Q32 19 62 25L60 29Q32 33 4 29Z',ink,'#d4a471',1.5)
const hats=[
  gat+line('M20 17H44',jade,3),
  dot(32,9,7,ink)+path('M9 23L3 12L15 17Q32 12 52 18L54 26Q32 22 10 27Z',red)+line('M16 21L33 19',gold),
  path('M10 24L6 6L24 14L32 3L40 14L58 6L54 24Z',gold)+dot(32,17,6,red)+dot(12,24,4,jade)+dot(52,24,4,jade),
  path('M14 23Q4 15 10 3L24 17M50 23Q60 15 54 3L40 17',light)+line('M14 23L26 28M50 23L38 28',ink,4),
  path('M9 28Q8 3 33 5Q52 6 56 27L33 20Z',teal)+line('M18 15L33 12',jade),
  path('M7 50L9 22Q10 7 32 6Q58 6 57 33V52L48 48L45 24L31 16L17 25L15 52Z',ink)+dot(45,16,6,red)+dot(45,16,2,light),
  gat+line('M20 18H44',red,3)+dot(32,18,4,gold)
]
export function heroArt(i){
  const cloth=[blue,ochre,red,plum,teal,snow,ink][i]
  const face=['#ffd6a3','#f3b578','#ffcfaa','#f37959','#eab072','#d6ebfd','#b4c6d7'][i]
  const beard=i===1?path('M15 36L26 42L32 39L38 42L49 36L45 49L32 56L19 49Z',ink):''
  const veil=i===4?path('M12 36L32 33L52 36L41 51L32 55L22 51Z',teal):''
  return svg(path('M7 60Q8 46 32 45Q56 46 57 60Z',cloth)+line('M21 50L32 60L43 50',gold,4)+
    dot(32,29,22,ink)+path('M14 22Q32 10 50 22V36Q48 49 32 51Q16 49 14 36Z',face)+
    line('M22 31V34M42 31V34',ink,3.8)+line('M29 42H35',wine,2.3)+
    (i===3?path('M23 45L26 38L29 45M35 45L38 38L41 45',snow):'')+beard+veil+hats[i])
}
const soup=path('M5 32Q7 56 32 58Q57 56 59 32Z',teal)+
  path('M5 32C5 19 59 19 59 32S5 45 5 32Z',ochre,light,3)+
  line('M17 32L22 30M37 33L44 35M33 28L36 28',jade,4)+
  line('M21 19C26 13 15 12 22 6M32 16C37 11 26 9 33 3M43 19C48 13 37 12 44 6',snow,3)
const shop=path('M10 20H54V57H10Z',ochre)+path('M22 35H42V57H22Z',plum)+
  path('M4 21L12 8H52L60 21Q54 34 46 23Q38 34 32 23Q25 34 18 23Q8 34 4 21Z',red)+
  line('M23 10L19 21M41 10L45 21',light,5)+at(44,45,15,.98,coin)
const go=path('M7 6L34 32L7 58L28 58L56 32L28 6Z',red)+path('M12 15L31 32L12 49L3 49L21 32L3 15Z',gold)
const props={soup,shop,go,stop:drawings[5],tavern:drawings[0],bet:drawings[5],gift:drawings[2],burn:fire,
  poison:path('M23 5H41V12H38V22C66 38 52 59 32 59S-2 38 26 22V12H23Z','#d7b3fc')+
    paint('M14 37Q22 32 31 37T50 37C51 60 12 60 14 37','#7c3299')+dot(28,30,3,snow,'none')+dot(37,44,4,snow,'none'),
  ice:line('M32 6V58M9 19L55 45M9 45L55 19M24 10L32 18L40 10M24 54L32 46L40 54','#9deaff',6),
  dodge:path('M3 32Q32 -3 61 32Q32 67 3 32Z',snow)+dot(32,32,14,jade)+dot(32,32,7,ink)+dot(37,27,4,snow,'none')}
export const propArt=name=>svg(props[name])
