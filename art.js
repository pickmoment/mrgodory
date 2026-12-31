import {month,kind} from './game.js'

// Original line art on a 126 × 198 print grid. Keep the top corners free for the game labels.
const K='#101011',W='#fffbed',R='#e3241b',D='#991c16',B='#203998',G='#387e42',Y='#ffbe1b',O='#ea671d'
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const path=(d,c=K,w=0,edge=K)=>'<path d="'+d+'" fill="'+c+'"'+(w?' stroke="'+edge+'" stroke-width="'+w+'"':'')+'/>'
const line=(d,w=1,c=K)=>path(d,'none',w,c)
const dot=(x,y,r,c=K,w=0,edge=K)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"'+(w?' stroke="'+edge+'" stroke-width="'+w+'"':'')+'/>'
const at=(x,y,s,a,art)=>'<g transform="translate('+x+' '+y+') rotate('+a+') scale('+s+')">'+art+'</g>'
const ring=(n,art)=>repeat(n,i=>at(0,0,1,i*360/n,art))
const symbol=(id,art)=>'<g id="hwa-'+id+'">'+art+'</g>'
const use=(id,x=0,y=0,s=1,a=0)=>at(x,y,s,a,'<use href="#hwa-'+id+'"/>')
const scatter=(id,points)=>points.map(pt=>use(id,...pt)).join('')
const text=(x,y,size,c,t)=>'<text x="'+x+'" y="'+y+'" font-family="Batang,serif" font-weight="900" font-size="'+size+'" fill="'+c+'" text-anchor="middle">'+t+'</text>'
const eye=(x,y)=>dot(x,y,3.3,W,1)+dot(x+.6,y,1.9)+dot(x+1,y-.8,.55,W)
const parts=[]
const define=(name,art)=>parts.push(symbol(name,art))

// January. Fan-shaped pine boughs and a red-crowned crane.
define('pine',repeat(13,i=>at(0,0,1,i*14-84,
  path('M0 3Q-13 -16 -7 -32L-3 -30L-1 -39L3 -33L7 -35Q11 -15 0 3')))
  +repeat(25,i=>at(0,0,1,i*7-84,line('M0 -5L0 -'+(25+i%3*3),1,i%2?W:Y)))+dot(0,0,9))
function pine(k){
  return path('M-5 96L23 112L70 96L131 62V211H-5')
    +scatter('pine',[[4,105+k*6,1.12,-4],[112,86+k*8,1.42,12],[68,141,1.32,-8],[4,174,1.4,12],[121,189,1.3,9],[63,218,1.4]])
}
const crane=dot(91,44,22,R)
  +line('M40 119L28 177M57 120L49 171',4)+line('M40 119L28 177M57 120L49 171',1,Y)
  +path('M-6 80Q9 93 45 87L82 104Q63 137 21 129L1 145L6 129L-6 134Z',W,2.3)
  +path('M-6 82Q13 92 37 88Q57 84 76 102Q43 94 23 109L-5 133Z')
  +line('M1 89L22 95M0 96L19 99M1 104L16 103M31 94Q51 87 66 98',1.4,W)
  +path('M64 107C86 86 68 72 47 68Q23 63 30 44C34 30 58 32 57 46Q56 51 47 51C43 58 76 63 85 78Q102 99 72 117',W,2.2)
  +path('M35 42L2 52L35 48Q42 54 49 47L52 40L36 40Q24 61 53 68C66 72 79 83 81 94C81 76 61 70 49 64Q37 58 39 48')
  +path('M31 43Q39 28 53 38L47 42Z',R,1)+eye(39,45)
  +line('M20 116Q51 98 69 109M25 121Q54 105 64 113M38 122L51 117',1.4)

// February. Round plum flowers on bare, angular branches.
define('plum',ring(5,path('M0 1C-18 -9 -9 -23 0 -20C10 -23 16 -8 0 1',R,1.5))
  +dot(0,0,9,R)+ring(10,line('M0 -2L0 -10',1,W)+dot(0,-10,1.5,W))+dot(0,0,3,Y,1))
define('bud',dot(0,0,6,R,1.4)+path('M-6 0L-1 3L4 0L3 6L-2 9Z'))
function plum(k){
  return path('M-4 202V168L53 113L60 79L75 72L70 111L134 60V78L79 125L50 135L21 173L10 203M53 117L24 79L29 61L0 41L-4 28L37 60L35 78L65 111M35 152L82 149L102 120L143 125L105 130L90 157L55 161L62 198L50 201')
    +line('M8 182L43 139L60 129M66 110L63 89M84 119L111 92M61 155L84 154',1.5,W)
    +line('M29 81L-5 89M65 89L87 61L86 14M107 123L132 101M87 147L109 167L123 166',3)
    +scatter('plum',[[6,75,.82],[46,103,.92,21],[109,102,1.1],[62,159,1.12,14],[101,188,.87],[7,133,.72]])
    +scatter('bud',[[26,47],[86,25],[82,117],[92,135],[22,174],[119,166]])
    +(k===0?'':scatter('plum',[[72,53,1],[111,17,.92],[21,12,.76],[34,198,1]]))
}
const warbler=path('M35 69L22 84M44 67L39 89',K,2)
  +path('M43 53L-8 57L-1 68L33 65Q60 80 78 60Q95 53 91 37Q78 16 57 34Z','#86a934',2)
  +path('M35 63Q69 66 78 44L89 43Q85 73 55 72Z',Y)
  +path('M64 42C44 35 28 49 10 60L27 61L23 66C39 64 62 61 64 42Z',G,1.6)
  +line('M26 58L49 46M34 60L55 48M46 58L58 51',1.4,Y)
  +path('M89 37L106 39L89 44Z')+dot(79,37,5,W,1)+dot(80,37,2.7)+dot(81,36,.8,W)

// March. Notched cherry petals and the striped viewing curtain.
define('sakura',ring(5,path('M0 3Q-16 -10 -7 -22L0 -18L6 -23Q17 -10 0 3',W,1.4))
  +ring(5,path('M0 0Q-7 -9 -4 -16L0 -12L4 -16Q6 -8 0 0','#ffaba6'))
  +ring(10,line('M0 0V-9',1,D)+dot(0,-9,1.36,R))+dot(0,0,3,R))
function cherry(k){
  const branches=path('M-2 0H131V46L104 38L80 72L55 77L21 114L0 118M-6 166L75 72L113 48L135 50L96 78L64 121L30 134L3 192Z')
    +scatter('sakura',[[8,19,1.04],[47,14,1.05,12],[90,9,.95,35],[126,37,1.2],[72,49,1.14],[29,56,.98],[1,88,1],[49,93,.87],[91,93,1.05,20],[25,128,.93]])
  if(k) return branches+path('M5 201L8 166L46 147L52 114L67 135L104 106L141 112L133 159L74 162L21 207')
    +scatter('sakura',[[70,137,1.15],[115,141,1],[15,178,1.2,15],[68,185,.83],[126,195,.88]])
  return branches+path('M-5 95Q56 124 131 87V206H-5',R,2)
    +path('M-5 121Q55 145 131 111V175Q69 194 -5 184Z',Y,2)
    +repeat(6,i=>path('M'+(i*24-7)+' '+(127-i*i*.58)+'l10 2 3 54 -11 0Z',i%2?R:K))
    +path('M-4 109Q30 151 70 111Q83 140 132 105V132Q94 159 69 126Q30 162 -4 125Z',R,2)
    +line('M0 112Q30 153 69 114Q89 144 128 111',3,W)
    +line('M0 182Q61 193 128 172',4)
}

// April. Hanging racemes and a cuckoo flying below a crescent moon.
define('vine',path('M0 -10Q-3 45 0 103Q5 55 0 -10')
  +repeat(8,j=>at(j%2?3:-3,j*12,1-j*.055,j%2?23:-23,
    path('M0 -7C-17 -1 -14 14 -3 10L1 17Q9 10 8 1Z')+line('M-6 3Q-2 2 -2 10',1.4,B))))
function wisteria(k){
  return path('M-2 -3H130V27Q49 1 -3 50')
    +scatter('vine',[[3,36,1.6],[29,10,1.12],[49,-2,.82],[67,-3,.68],[82,0,k?1.15:.65],[104,7,k?1.42:.48],[125,16,1.7]])
    +(k?scatter('vine',[[48,63,.72],[96,60,.8]]):'')
}
const cuckoo=path('M96 54A25 25 0 1 0 112 97Q75 96 96 54',R)
  +path('M41 120Q76 109 77 70L82 91L94 79L85 101L102 90Q90 118 62 128',K,1)
  +path('M38 126L8 136L24 143L13 152L47 144Q57 158 84 140L105 135L119 140L104 128Q93 111 74 121Z',W,2)
  +path('M19 143Q58 114 86 119L97 118L105 130L82 125L62 134L28 148M51 134Q18 120 3 89L24 102L19 89L33 100L28 86L42 96Q65 94 71 128')
  +line('M18 103L49 125M31 105L56 121M44 101L59 114',1.4,W)+eye(94,125)
  +repeat(5,i=>at(57+i*6,137-i*.8,1,-20,path('M0 0L3 2L1 7Z')))

// May. Irises and a jointed plank bridge over water.
define('iris',path('M0 0C-34 -39 -46 3 -30 5L-18 10Q-14 1 -3 4Q-23 22 1 29Q23 26 6 4L21 9L33 4Q37 -21 12 -14Z',R,2)
  +path('M0 4Q-22 -7 -9 -30L2 -24L13 -29Q23 -3 0 4',R,1.8)
  +path('M-1 0L-9 -19L0 -12L8 -20L4 -1L15 1L5 5L1 19L-3 5L-17 -3Z',Y,1)
  +line('M-24 -7L-13 1M17 -7L25 1M-7 10L-5 19M2 -17L1 -6'))
function iris(k){
  const water=path('M0 137Q68 113 128 145V202H0',B)
    +repeat(8,i=>line('M0 '+(145+i*8)+'q33 -13 63 -3t65 1',2,W))
  const blades=repeat(16,i=>at(i*9-4,206,.65+(i%5)*.12,i%2?6:-9,
    path('M-6 2Q-17 -62 -1 -132Q-5 -40 8 0',i%3?K:G,1)+line('M-3 0L-5 -83',1,W)))
  const bridge=path('M10 108L9 64L19 64L20 110M93 85V20H105V81M44 103V55H55V103',Y,2)
    +path('M-4 42L65 65L130 16V45L70 93L-4 70Z',Y,3)
    +path('M-4 57L66 78L129 29V46L70 94L-4 71Z',K)
    +line('M-1 64L66 84L128 38',2,Y)+line('M19 51L19 63M37 56V68M57 62L57 75M80 56L81 68M101 40V52')
  return water+blades+(k===0?bridge:'')+scatter('iris',[[10,112,.86,-10],[87,125,.94,14],[45,153,.88],[122,85,.68]])
    +(k===0?'':scatter('iris',[[87,52+.8*k,.91,-8],[29,49,.68,9]]))
}

// June. Peonies in full flower, with a pair of butterflies.
define('leaf',path('M0 0Q-21 -13 -14 -33L-7 -29L-4 -47L4 -36L12 -39Q21 -17 0 0',G,1.6)
  +line('M0 0L-4 -39M-2 -21L-12 -30M-2 -14L10 -31M-1 -11L-9 -19',1.3))
const peonyLayer=path('M-9 1Q-27 -10 -20 -22Q-25 -31 -14 -31Q-7 -44 2 -35C7 -40 20 -35 18 -27Q26 -22 18 -13Q17 -3 -9 1',R,1.8)
  +line('M-14 -24Q-4 -23 -4 -13M-9 -29Q-1 -31 6 -23M6 -13Q16 -18 13 -25',1.3,W)
define('peony',ring(5,peonyLayer)+at(0,0,.63,32,ring(4,peonyLayer))
  +ring(8,line('M0 0V-13',1.6,Y)+dot(0,-12,2.3,Y,1))+dot(0,0,5,Y,1.2))
define('butterfly',[-1,1].map(s=>'<g transform="scale('+s+' 1)">'
  +path('M1 2C9 -37 42 -31 31 -8L18 1C39 10 25 30 7 15L2 9Z',Y,3)
  +path('M2 0Q16 -5 21 -23L32 -22L21 -5L27 -8L13 1L23 14L12 17L9 8Z')
  +dot(17,9,5,B,1)+dot(17,9,2,W)+line('M0 -8L7 -26',1.5)+dot(7,-26,1.5)+'</g>').join('')
  +path('M0 21Q-7 5 -3 -10H3Q6 11 0 21')+dot(0,-9,4))
function peony(k){
  return scatter('leaf',[[35,142,1.5,-47],[41,137,1.6,8],[85,121,1.7,21],[111,144,1.3,63],[77,169,1.7,149],[61,156,1.4,-145],[38,160,1.3,-78]])
    +scatter('peony',[[1,171,1],[93,148,1.07,28],[29,110,.82,15],[129,86,.75]])
    +(k===0?scatter('butterfly',[[38,50,.97,-17],[101,61,.72,33]]):scatter('peony',[[74,76,.93,20],[8,24,.92],[121,21,.98]]))
}

// July. Speckled bush clover and a wild boar with a bristled mane.
define('clover',path('M-2 6L-2 -31H1L1 7')
  +repeat(4,j=>at(0,-j*8,1,0,path('M0 1Q-15 0 -13 -8C-11 -13 0 -8 0 -3Q3 -15 12 -11C18 -6 7 1 0 1',j%2?R:D,1.4)))
  +dot(0,-36,4,R,1))
function clover(k){
  const base=k===0?117:54
  return path('M-6 '+base+'Q48 '+(base-38)+' 132 '+(base+6)+'V201H-6')
    +repeat(5,i=>at(12+i*27,base+13+(i%3)*7,1,i*17-39,use('clover')))
    +repeat(4,i=>at(i*32+7,base+56,.94,25-i*19,use('clover')))
    +(k?scatter('clover',[[9,152,.9,17],[45,143,.98,-15],[78,154,1,22],[109,143,.84,-12]]):'')
    +repeat(5,i=>at(i*29+5,174+i%2*26,.88,i%2?39:-34,use('clover')))
    +repeat(8,i=>at(i*17,198,.89,i%2?35:-12,line('M0 6L-4 -41',1.5,Y)))
}
const boar=at(3,6,.94,0,path('M25 82L18 118L10 129L25 127L35 112L48 97L47 130L59 125L59 98L84 101L94 123L107 125L101 113L104 87','#93522a',2.3)
  +path('M14 61Q3 46 17 44Q25 38 30 49L40 40L39 45L54 36L53 43L69 39L66 44Q86 45 95 67L102 82L124 87L120 103L97 106L76 97Q63 108 47 100L27 95Q5 88 14 61Z','#9a5428',2.5)
  +path('M15 59L35 43L41 45L57 37L56 43L70 38L67 44Q89 46 98 73L84 64L88 71L74 64L78 71Q50 47 15 59')
  +path('M14 63Q-6 40 2 37Q19 32 14 48L9 48Q11 41 6 43Q3 48 18 55M79 76L68 57Q81 58 87 68L95 51Q104 61 96 78M114 86L126 86V98L118 100')
  +line('M50 98Q63 91 69 74M27 71Q19 92 35 95M68 90L80 94M106 98L117 96',1.8)
  +repeat(12,i=>line('M'+(23+i*4)+' '+(56+i%3*6)+'l6 5',1.4,Y))
  +eye(95,84)+path('M102 99Q96 97 95 88L110 99Z',W,1.3))

// August. A high arc of pampas grass under the moon or three geese.
define('goose',path('M-35 -3L-19 -2Q-24 -18 -19 -29L-5 -13L-6 -21L6 -9L9 -16L17 -4Q25 0 34 -5L42 -4L49 0L37 0Q22 12 -6 9L-18 13Z',K,1)
  +line('M-20 0Q-7 8 25 4M-15 -18L-8 -6M-7 -11L1 -4',1.6,W)+dot(37,-3,1,W))
function moon(k){
  return (k===0?dot(72,61,39,R):k===1?scatter('goose',[[33,31,.66,3],[89,59,.79,-7],[29,80,.68,12]]):'')
    +path('M-5 123Q64 29 133 123L134 210H-6Z')
    +repeat(13,i=>line('M-12 '+(133+i*10)+'Q63 '+(39+i*9)+' 139 '+(133+i*10),i%3?1.7:2.3,i%3?W:Y))
    +repeat(9,i=>line('M'+(5+i*16)+' 201q-1 -8 -6 -11',1.2,Y))
}

// September. Chrysanthemums and the red longevity cup.
define('mum',ring(16,path('M0 -3Q-10 -32 0 -32Q10 -32 0 -3',Y,1.6))
  +at(0,0,.66,9,ring(12,path('M0 0Q-11 -31 0 -33Q11 -32 0 0',Y,1.9)))
  +dot(0,0,10,O,1.5)+ring(8,dot(0,-7,1.5,Y))+dot(0,0,3,Y))
function chrysanthemum(k){
  return path('M0 131L35 96L60 122L123 84V200H0')
    +scatter('leaf',[[12,148,1.6,7],[33,108,1.5,-26],[73,156,1.6,40],[104,121,1,22],[46,142,1.5,-165],[82,173,1.1,131]])
    +scatter('mum',[[8,105,.9],[107,128,1.12],[28,178,1],[70,193,.7]])
    +(k===0?'':scatter('mum',[[59,96,.83],[97,48,1.1],[23,21,.75]]))
}
const cup=at(57,67,1,-11,path('M-16 18H16L22 43Q0 53 -23 43Z',R,2)
  +path('M-54 -7Q-46 28 0 32Q46 28 54 -7Z',R,2)
  +path('M-55 -7C-55 -42 55 -42 55 -7C55 25 -55 25 -55 -7Z',R,2)
  +path('M-47 -7C-47 -34 47 -34 47 -7C47 16 -47 16 -47 -7Z',W,1.5)
  +line('M-42 10Q-30 23 -9 22M-18 40H18',2.3,Y)+text(0,5,34,R,'壽'))

// October. Seven-lobed maple leaves and a stag looking over its shoulder.
const mapleLeaf='M0 5L-9 14L-8 7L-22 9L-14 2L-27 -9L-10 -6L-17 -23L-4 -11L0 -32L5 -11L18 -22L11 -6L28 -9L14 2L22 8L7 7L11 15Z'
for(const [name,c] of [['maple',R],['ochre',O]]) define(name,path(mapleLeaf,c,1.6)
  +line('M-1 21L0 -25M0 2L-13 -16M0 2L14 -16M0 2L-18 -5M0 2L20 -5M-18 6L0 2L16 6',1.1))
function maple(k){
  return path('M-4 9L68 34L106 -6H121L82 38L131 53V70L37 27L-5 83V64L28 24L-4 18')
    +scatter('maple',[[4,16,1,-21],[47,34,.96,18],[99,12,1.25,-18],[122,63,1.18,39],[4,83,1.2,-38],[103,188,1,25],[8,190,1.3,36]])
    +scatter('ochre',[[31,60,.94,-19],[71,12,.84,22],[49,190,.85,-6]])
    +(k===0?'':scatter('maple',[[73,84,1.18,19],[34,120,1.3,42],[97,132,1.04,-7],[58,157,.88,15]])
    +scatter('ochre',[[10,155,1.06,-55],[131,93,1.1,7]]))
}
const stag=path('M28 128L24 169L16 180H27L36 168L41 133M48 132L47 163L43 187H52L58 131M88 132L99 178H110L103 165L107 124M73 134L79 184H90L83 135','#a9511d',2)
  +path('M20 108Q43 94 77 112L84 85Q84 78 95 83L102 106Q118 117 108 139Q96 149 66 140L47 145Q21 150 18 126L5 110Z','#b35c21',2.5)
  +path('M19 113Q5 111 6 101Q20 102 25 109M19 121Q22 142 70 137Q25 160 19 121',W,1)
  +line('M39 144Q26 131 38 119M81 143Q93 138 90 124M89 119L81 106',1.6)
  +repeat(16,i=>dot(29+i*3.7,112+(i%3)*5+(i>9?2:0),1.8,W))
  +line('M89 78L71 49L64 22M74 51L46 41L41 26M60 46L51 56M94 78L94 45L105 23M95 52L115 41L121 30M94 43L84 30',4)
  +path('M68 80L53 58Q77 56 82 71L104 65L94 85L87 97L75 96L54 87L49 79Z','#a84e18',2)
  +path('M52 79L61 79L56 86L49 82M82 74Q93 61 108 68Q95 86 82 74')
  +line('M64 85L80 93M75 78L80 80M84 74L99 70',1.6,W)+eye(72,78)

// November. Paulownia's heart-shaped leaves and a crested phoenix.
define('paulLeaf',path('M0 3Q-33 8 -36 -14Q-42 -29 -23 -38L-20 -55L-10 -51L0 -74L10 -49L22 -53L24 -36Q44 -29 35 -13Q30 10 0 3')
  +line('M0 8V-62M-25 -32L0 -16L26 -31M-17 -44L0 -28L17 -45M-30 -18L0 -9L28 -17',1.5,Y))
define('bells',line('M0 0V-55M0 -25L-15 -48M0 -14L15 -41',3)
  +repeat(7,i=>at([0,-11,11][i%3],-61+i*6,.8,i%3===0?0:i%3===1?-32:32,
    path('M-6 9Q-13 -4 -6 -10L0 -7L6 -11Q14 -4 6 9Z',B,1.6)+line('M-4 -5L0 3L5 -5',1.2,W))))
function paulownia(k){
  return (k===1?path('M0 0H126V198H0Z','#ffdf65'):'')
    +scatter('bells',[[17,138,k?1.36:.86,-11],[58,134,k?1.62:.88],[104,132,k?1.34:1.02,12]])
    +scatter('paulLeaf',[[58,181,1.27,-50],[65,180,1.28,52],[65,197,1.35,1],[15,221,.98,-36],[93,225,1.02,29]])
    +(k===1?scatter('plum',[[33,71,.8],[95,67,.85]]):'')
}
const phoenix=at(65,75,1,0,
  repeat(7,i=>at(0,5,1,-62+i*20,path('M-4 6C-30 -29 -9 -54 0 -71Q18 -46 10 -22L1 9Z',i%2?R:Y,2)
    +path('M0 -2Q-17 -36 -2 -58Q10 -35 0 -2',i%2?Y:R,1.2)+line('M0 2L-3 -48',1.4)))
  +path('M-3 -11Q-28 -38 -76 -40Q-59 -13 -35 -7L-55 -7Q-31 21 -8 16M0 -9Q40 -53 73 -27L47 -9H61Q26 25 3 14Z',R,2.3)
  +repeat(5,i=>line('M-8 '+(i*5-6)+'l-39 -'+(27-i*3)+'M8 '+(i*5-6)+'l39 -'+(28-i*3),1.8,Y))
  +path('M-22 -7Q-21 -26 -3 -25Q11 -23 8 -3C36 29 -17 31 0 56C-35 38 12 12 -12 -5L-21 4L-18 -9L-36 -5Z',Y,2)
  +path('M-13 -21L-19 -35L-7 -29L-3 -40L5 -23M-8 12Q-12 26 -19 35Q-10 30 -4 25',R,1.7)
  +eye(-11,-15)+line('M0 -11C17 9 -7 22 -7 41',3,B))

// December. Willow, swallow, rain man with frog, and the lightning double.
define('willow',line('M0 0Q15 21 1 70T0 155',2.2)+repeat(10,i=>at(i<5?8-i:-2,i*14,.85,i%2?27:-20,
  path('M0 0Q-15 9 1 27Q-3 18 0 0'))))
function rain(k){
  if(k===3)return path('M0 0H126V198H0Z',R)
    +path('M0 0H100L77 25L87 49L53 65L68 84L25 114L40 146L0 157Z')
    +path('M118 -5L91 34L100 54L65 72L77 93L40 123L53 144L-3 189L33 137L23 120L62 85L51 66L82 49L72 30Z',Y,2)
    +at(20,51,.9,-25,dot(0,0,33,K,3,W)+dot(0,0,29,R)+dot(0,0,24,K)+ring(9,dot(0,20,2,Y))
      +ring(3,path('M-9 -10C3 -21 15 -6 6 -2C-1 2 -7 -8 -1 -11Q-4 -14 -9 -10',W)))
    +path('M48 200L102 151L92 132L132 83V199Z')
  return repeat(14,i=>line('M'+(i*12)+' -3l-33 200',1.4,B))
    +path('M-4 37L69 7L130 12V-5H0M124 1Q88 48 112 93L102 119L127 145Z')
    +scatter('willow',[[5,-7,.83],[28,-19,.7],[66,-24,.53],[93,-16,.55],[120,28,.9]])
    +path('M0 173Q25 155 64 171T130 162V204H0',G,2)
    +line('M-4 186Q22 177 61 185T128 181M-3 193Q62 192 128 191',2,Y)
    +(k===1?path('M0 103Q41 84 65 105L99 89L89 107L119 130L82 125Q45 148 7 127L39 126L8 112Z',K,1)
      +path('M27 116Q62 118 84 110Q75 127 36 124Z',W)+path('M81 112L97 89Q61 62 38 68Z')+dot(81,107,2,W):'')
}
const man=line('M46 11L81 141',4.3)
  +path('M-4 84Q16 20 70 26Q98 29 122 49L-4 87Z',R,2.6)
  +repeat(7,i=>line('M54 30L'+(2+i*19)+' '+(80-i*5.4),1.25))
  +path('M44 94L49 66L70 61L76 76L71 91L112 116L102 139L89 132L109 169L57 182L50 163L44 182L25 177Z',B,2.4)
  +path('M47 74L50 58L77 51L76 71L69 70L65 83L54 85L50 80L41 80Z','#f5b16b',1.6)
  +path('M54 65L55 53L60 28L69 27L75 49L84 53L78 66L69 61L67 72L61 68L63 61')
  +path('M51 88L62 106L81 82L84 93L59 117Z',W,1.7)
  +path('M74 108L92 100L95 108L79 118L57 132L35 123L32 112L55 118Z','#f5b16b',1.5)
  +line('M51 72L57 70M51 78L60 78M50 85L45 99M81 102L72 66',2)
  +line('M41 143L88 137M38 148L88 142M55 157L85 151',3,Y)
  +at(19,150,1,-25,path('M-17 7Q-15 -6 -4 -6L3 -12L15 -10L13 -3L2 -1L14 16L-2 7L-11 15Z',G,2)+eye(8,-9))

function ribbon(m){
  const blue=[6,9,10].includes(m)
  const word=blue?'청단':m<=3?'홍단':''
  const band=path('M-22 -85H22V82L0 66L-22 82Z',blue?B:R,1.6)
    +line('M-19 -85V74M19 -85V74',1,blue?'#677ddd':'#ff7960')
    +(word?text(0,-6,36,W,word[0])+text(0,34,36,W,word[1]):'')
  return at(62,66,1,34,band)
}
const seal=dot(28,169,24,R,1.5)+text(28,181,35,W,'光')
const plants=[null,pine,plum,cherry,wisteria,iris,peony,clover,moon,chrysanthemum,maple,paulownia,rain]
const mainFigures={0:crane,4:warbler,12:cuckoo,24:boar,32:cup,36:stag,40:phoenix,44:man}
function draw(id){
  const m=month(id)
  return '<rect width="126" height="198" fill="'+W+'"/>'+plants[m](id%4)
    +(mainFigures[id]||'')+(kind(id)==='띠'?ribbon(m):'')+(kind(id)==='광'?seal:'')
}

// Shared motifs keep the live table small even when the same cards appear in a close-up.
const designs=Array.from({length:48},(_,id)=>symbol('card'+id,draw(id)))
export const deckArt='<svg style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true"><defs stroke-linejoin="round" stroke-linecap="round">'+parts.join('')+designs.join('')+'</defs></svg>'
export const faces=designs.map((_,id)=>'<svg viewBox="0 0 126 198" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><use href="#hwa-card'+id+'"/></svg>')

export const back='<svg viewBox="0 0 63 99" aria-hidden="true"><rect width="63" height="99" fill="#af221c"/><rect x="4" y="4" width="55" height="91" rx="2" stroke="#821817" fill="none"/><g opacity=".55">'+repeat(10,i=>line('M8 '+(8+i*8)+'l47 10 M8 '+(18+i*8)+'l47 -10',.6,'#711313'))+'</g>'+dot(31.5,49.5,19,'#8d1b16')+at(31.5,49.5,1,0,ring(8,'<ellipse cy="-9" rx="3.9" ry="7" fill="#c14331"/>')+dot(0,0,4,'#e17146'))+'</svg>'
