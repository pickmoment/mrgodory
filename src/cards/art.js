import {month,kind} from './model.js'

// Original line art on a 126 × 198 print grid. Keep the top corners free for the game labels.
const K='#101011',W='#fffbed',R='#e3241b',B='#203998',G='#387e42',Y='#ffca18'
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const path=(d,c=K,w=0,edge=K)=>'<path d="'+d+'" fill="'+c+'"'+(w?' stroke="'+edge+'" stroke-width="'+w+'"':'')+'/>'
const line=(d,w=1,c=K)=>path(d,'none',w,c)
const dot=(x,y,r,c=K,w=0,edge=K)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"'+(w?' stroke="'+edge+'" stroke-width="'+w+'"':'')+'/>'
const at=(x,y,s,a,art)=>'<g transform="translate('+x+' '+y+') rotate('+a+') scale('+s+')">'+art+'</g>'
const ring=(n,art)=>repeat(n,i=>at(0,0,1,i*360/n,art))
const symbol=(id,art)=>'<g id="hwa-'+id+'">'+art+'</g>'
const use=(id,x=0,y=0,s=1,a=0)=>at(x,y,s,a,'<use href="#hwa-'+id+'"/>')
const scatter=(id,points)=>points.map(pt=>use(id,...pt)).join('')
const text=(x,y,size,c,t)=>'<text x="'+x+'" y="'+y+'" font-family="Batang,serif" font-weight="900" font-size="'+size+'" fill="'+c+'" stroke="'+c+'" stroke-width=".9" text-anchor="middle">'+t+'</text>'
const eye=(x,y)=>dot(x,y,3.3,W,1)+dot(x+.6,y,1.9)+dot(x+1,y-.8,.55,W)
const parts=[]
const define=(name,art)=>parts.push(symbol(name,art))

// January. Tall pine fans, with black needles around the outer edge.
define('pine',repeat(31,i=>at(0,0,1,(i-15)*2.45,
  line('M0 3L0 -'+(103-Math.abs(15-i)*2.7),1.5)))
  +path('M-49 0Q-49 -57 0 -94Q49 -57 49 0Z')
  +path('M0 -91Q-8 -98 0 -107Q8 -98 0 -91',Y,1.6))
function pine(k){
  const trees=[
    [[-5,209,.92,-10],[49,213,.71,-12],[114,210,1.27,8]],
    [[9,208,1.63,-12],[74,213,1.06,12],[136,204,1.7,13]],
    [[0,206,1.12,-17],[123,209,1.92,-8]],
    [[-4,207,1.75,12],[104,216,1.36,18]]
  ]
  return (k?'':dot(132,-5,69,R,2))+scatter('pine',trees[k])
}
const crane=line('M37 129L30 191M54 128L51 189',5)+line('M37 129L30 191M54 128L51 189',1.6,Y)
  +path('M26 57C52 58 43 41 30 41Q11 41 12 65L11 105Q-2 136 31 144Q58 154 81 132L110 145L98 120Q82 100 43 105C12 114 23 69 26 57Z',W,2.3)
  +path('M20 51L11 95Q9 113 26 118Q16 96 25 58L35 53L64 48L36 45Z')
  +path('M15 51Q21 35 34 43L34 48Z',R,1.6)+eye(28,51)
  +path('M30 118C48 91 87 106 98 123L119 150L94 137L101 147L79 135Q44 143 30 118Z',W,2)
  +path('M59 129Q79 124 92 120L118 151L93 138L99 147L77 135Z')
  +repeat(6,i=>at(40+i*6,117+(i%2)*4,1,-16,line('M0 -2Q2 8 10 11',1.3)))
  +line('M75 132L93 135M82 128L103 139M88 125L109 142',1.2,W)

// February. Plum blossom, black angular twigs and a green bush warbler.
define('plum',ring(5,dot(0,-11,9.6,R,1.6))+dot(0,0,12,R)
  +ring(9,line('M0 0V-10',1.1)+dot(0,-10,1.25,Y))+dot(0,0,3,Y,1.3))
define('bud',dot(0,0,6,R,1.4)+path('M-6 0L-1 3L4 0L3 6L-2 9Z'))
function plum(k){
  const branches=path('M-5 79L23 81L58 114L87 121L131 164V182L77 132L49 124L22 93L-6 89M53 121L81 86L82 51L91 39L88 87L64 121M104 147L124 97L132 94L112 153M75 202L47 164L-4 139L-4 131L53 158L88 201')
    +line('M50 165L24 112M89 128L115 72V33M83 87L59 49L63 22M52 115L43 84M18 146L5 175',3.2)
    +scatter('bud',[[59,47],[115,33],[112,76],[21,109],[6,168],[87,38],[49,166],[97,194]])
  const blossoms=scatter('plum',[[7,96,.9],[63,118,.87],[103,149,1.06,20],[13,140,.89],[38,188,.96],[126,101,.8],[84,80,.85]])
  return branches+blossoms+(k?scatter('plum',[[44,75,1.1],[94,28,.9],[62,12,.8],[120,183,.92],[14,35,.92],[77,170,.84]]):'')
}
const warbler=line('M44 85L35 102L25 98M54 88L47 110L39 104',2.6)
  +path('M17 48Q12 29 30 27Q44 25 52 42L73 72L115 113L104 119L81 103Q43 105 29 80Z','#83b62a',2.4)
  +path('M17 49Q28 48 35 61Q45 89 76 99Q41 103 29 80Z','#ffde26',1.3)
  +path('M38 55Q66 42 83 81L104 107L78 94Q48 86 38 55Z','#169755',2)
  +line('M45 57L79 89M58 62L85 89M69 67L91 94M28 56L32 62',1.6)
  +path('M17 39L2 43L18 48Z',Y,1.7)+dot(25,40,6,W,1.4)+eye(25,40)

// March. White cherry petals with radiating red veins and a red viewing curtain.
define('sakura',ring(5,path('M0 2Q-17 -9 -8 -21L0 -17L8 -22Q16 -8 0 2',W,1.6))
  +ring(5,line('M0 -1L-6 -16M0 -1V-13M0 -1L6 -17',1.5,R))
  +ring(9,dot(0,-7,1.4,R))+dot(0,0,3,R,1))
function cherry(k){
  const wood=path('M-5 95L61 57L115 -4H147L73 71L27 92L-10 120M29 91L38 35L1 -1H21L51 24L46 88M64 58L126 27V44L70 72')
  const flowers=scatter('sakura',[[6,16,1.1],[48,13,1.16,9],[92,8,1,38],[126,30,1.18],[76,49,1.1],[23,58,1.08],[0,94,1],[48,87,1.16],[97,90,1.28,20]])
  if(k===0)return wood+flowers+path('M-5 95Q40 144 132 112V202H-5',R,2.4)
    +path('M-5 111Q51 163 130 131V158Q44 182 -5 136Z')
    +repeat(6,i=>at(6+i*23,126+18*Math.sin(i*.55),1,0,path('M0 0L8 3L10 22L1 19Z',i%2?W:R)))
    +path('M-4 103Q53 153 132 121V140Q39 168 -4 119Z',R,1.7)
    +line('M-3 136Q40 178 128 158',2.1,W)
  return wood+path('M0 189L71 105L129 68V87L87 117L49 167L15 200H0M37 145L31 85L49 79L53 126M65 137L130 154V167L59 153')
    +flowers+scatter('sakura',[[18,127,1.1,11],[65,130,1.18],[115,134,1.18],[40,173,1.27],[86,180,1.14,20],[122,177,1.04],[0,185,1.1]])
}

// April. Drooping wisteria and a gold cuckoo crossing a crescent.
define('vine',line('M0 -4Q8 38 0 97',1.8)
  +repeat(12,i=>at(3+Math.sin(i*.31),i*8,1-i*.041,i%2?36:-36,
    path('M0 0Q-10 5 -6 16L-2 21Q5 8 0 0'))))
function wisteria(k){
  return path('M-4 -4H130V27Q82 -15 -4 36')
    +scatter('vine',k?[[2,8,1.85,4],[27,8,1.32,-6],[57,0,.96,5],[84,2,1.21,-7],[118,6,1.86,7]]:
      [[0,5,1.3,3],[26,6,.62,12],[53,0,.47,1],[85,1,.67,-5],[112,0,1.8,-6]])
    +(k?scatter('vine',[[56,82,.81,-5],[29,102,.88,4],[94,110,.7,6]]):'')
}
const cuckoo=path('M49 73A31 31 0 1 0 56 125Q18 107 49 73',R,1.5)
  +path('M62 117Q64 88 99 40L98 56L108 50L93 80L104 75Q97 101 72 123',Y,2)
  +path('M51 114Q64 111 77 117Q85 122 85 132Q65 146 37 135L9 145L24 131L8 128L32 122Z',Y,2)
  +path('M63 117Q34 108 23 75L38 85L34 72L52 87L51 75Q72 86 74 115Z',Y,1.9)
  +line('M31 85L54 111M43 88L60 107M56 90L66 105M73 104L95 61M80 102L96 80M34 130L54 121M46 133L59 126M54 136L65 129',1.65)
  +path('M82 124L96 132L83 131Z')+eye(77,125)

// May. Purple irises with long black sword leaves and a yellow plank bridge.
define('iris',path('M0 1C-29 -32 -42 -1 -34 6L-23 13Q-13 2 -6 6Q-23 24 0 30Q21 26 6 6L22 13L34 6Q41 -17 14 -11Z','#6246a5',2)
  +path('M0 4Q-23 -6 -10 -28L1 -23L14 -29Q22 -4 0 4','#7051b3',1.9)
  +path('M0 1L-6 -15L2 -9L7 -18L5 0L20 3L5 6L0 21L-4 6L-19 3Z',Y,1.5)
  +line('M-28 0L-20 4M27 1L20 5M-7 11L-6 20M-7 -17L-8 -9',1.4,W))
function iris(k){
  const blades=path('M47 204Q33 82 -7 50Q26 61 40 102Q32 54 43 4Q47 82 60 114Q68 54 112 -3Q80 69 80 119Q97 67 131 49Q96 99 92 203ZM-3 91Q29 127 34 202H10Q13 151 -3 91M92 211Q104 116 133 106L103 201')
  if(k)return blades+line('M29 77L54 161M100 88L81 168',3)
    +scatter('iris',[[23,69,.92,-17],[96,97,.94,13]])
  return path('M0 124H126V201H0Z','#21a4da')
    +repeat(8,i=>line('M0 '+(130+i*9)+'h126',1.6))
    +blades+scatter('iris',[[29,70,.88,-7],[93,45,.82,12]])
    +path('M21 133V184H31V127M94 113V161H104V111',Y,2)
    +path('M-4 94L74 126L130 87V108L86 139L105 148L83 163L63 154L-5 199V173L42 143L-5 121Z',Y,2.6)
    +line('M-4 112L87 154M-4 189L56 149M89 130L128 102M16 105L14 114M46 119L43 128M101 110L106 117',1.7)
}

// June. Peonies in full flower, with a pair of butterflies.
define('leaf',path('M0 0Q-32 -12 -20 -36L-10 -30L-5 -51L6 -39L16 -44Q29 -16 0 0'))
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
  const stem=path('M-4 66Q33 50 76 89L118 66L78 100L69 145L107 193L86 204L47 143L56 104Z')
  if(k===0)return stem+scatter('leaf',[[28,124,1.41,-19],[45,145,1.62,28],[74,148,1.3,60],[70,160,1.45,136],[34,151,1.48,-144]])
    +scatter('peony',[[4,126,.96],[56,165,1.2,20],[128,116,.72]])
    +scatter('butterfly',[[37,53,1.05,-23],[100,67,.78,28]])
  return stem+scatter('leaf',[[42,98,1.62,-24],[82,96,1.65,27],[78,154,1.46,143],[31,153,1.6,-142],[23,42,1.26,30],[92,44,1.16,-20]])
    +scatter('peony',[[2,126,1],[82,133,1.33,25],[32,39,1.04,10],[126,14,.93]])
}

// July. Fine sprays of red and black bush clover.
for(const [name,color] of [['clover',R],['darkClover',K]]){
  define(name,line('M0 2Q9 -47 0 -113',1.55)
    +repeat(12,i=>at(4-Math.abs(6-i)*.59,-i*9-6,1-i*.026,i%2?46:-46,
      path('M0 0Q-9 -13 0 -25Q9 -12 0 0',color,.8))))
}
function clover(k){
  const red=k?[[27,204,1.55,-7],[55,174,1.49,6],[78,209,1.67,13],[105,207,1.28,6],[130,121,1.1,-12]]:
    [[1,203,.84,4],[47,214,.84,-11],[91,213,1.03,5],[119,210,1.54,12]]
  return scatter('clover',red)+scatter('darkClover',k?[[24,213,.94,11],[82,208,1.1,-19],[109,197,.84,25]]:
    [[26,203,.55,2],[66,214,.75,24]])
}
const boar=at(3,19,.94,0,path('M25 82L18 118L10 129L25 127L35 112L48 97L47 130L59 125L59 98L84 101L94 123L107 125L101 113L104 87',Y,2.3)
  +path('M14 61Q3 46 17 44Q25 38 30 49L40 40L39 45L54 36L53 43L69 39L66 44Q86 45 95 67L102 82L124 87L120 103L97 106L76 97Q63 108 47 100L27 95Q5 88 14 61Z',Y,2.5)
  +path('M15 59L35 43L41 45L57 37L56 43L70 38L67 44Q89 46 98 73L84 64L88 71L74 64L78 71Q50 47 15 59')
  +path('M14 63Q-6 40 2 37Q19 32 14 48L9 48Q11 41 6 43Q3 48 18 55M79 76L68 57Q81 58 87 68L95 51Q104 61 96 78M114 86L126 86V98L118 100')
  +line('M50 98Q63 91 69 74M27 71Q19 92 35 95M68 90L80 94M106 98L117 96',1.8)
  +repeat(12,i=>line('M'+(23+i*4)+' '+(56+i%3*6)+'l6 5',1.4,K))
  +eye(95,84)+path('M102 99Q96 97 95 88L110 99Z',W,1.3))

// August. A solid ink hill, a white harvest moon and three descending geese.
for(const [name,color] of [['goldGoose',Y],['redGoose',R]]){
  define(name,path('M-6 -2Q-21 -20 -40 -20L-32 -14L-38 -14L-26 -9L-31 -8L-7 5Z',color,1.6)
    +path('M-40 17L-34 9Q-33 4 -26 6Q-18 4 -12 -2Q-2 -8 13 -5L29 -10L26 -4L34 -1L15 2Q1 9 -12 4L-24 11Q-29 15 -33 13Z',color,1.8)
    +path('M-6 0Q0 -20 23 -31L15 -21L23 -24L13 -12L19 -14Q12 -3 2 2',color,1.7)
    +line('M-1 -2L12 -19M-23 -13L-10 -5M-12 2Q-1 6 9 1',1.2)
    +path('M-42 18L-34 10L-32 13Z')+dot(-30,9,1.5))
}
function moon(k){
  const sky=k===0?path('M0 0H126V143H0Z',R)+dot(62,55,46,W,1.5):
    k===1?scatter('goldGoose',[[93,33,.87,9],[36,47,.8,10]])+use('redGoose',91,83,.98,32):''
  const horizon=['M-3 114Q54 86 130 124','M-3 104Q52 96 130 123',
    'M-3 93Q72 83 130 117','M-3 106Q70 88 130 121']
  return sky+path(horizon[k]+'V202H-3Z')
}

// September. Red and yellow chrysanthemums and a slanted sake cup.
define('mum',ring(12,path('M0 -3Q-13 -16 1 -37Q13 -19 0 -3',R,1.7))
  +at(0,0,.83,15,ring(12,path('M0 -4Q-9 -17 0 -35Q10 -16 0 -4',Y,1.7)))
  +dot(0,0,12,R,1.4)+ring(7,dot(0,-7,3.4,Y,1))+dot(0,0,3.7,Y,1))
define('mumLeaf',path('M0 3Q-30 5 -26 -17Q-40 -28 -24 -37Q-28 -52 -8 -49Q-4 -63 7 -54Q22 -56 20 -40Q37 -30 25 -17Q25 1 0 3'))
function chrysanthemum(k){
  const stem=line('M57 210Q33 115 80 40M46 130L16 79M49 165L106 115',3.4)
  const flower=scatter('mum',[[79,20,1.13,6],[13,90,.94]])
  if(!k)return path('M0 103H126V202H0Z','#1aa6cf')
    +repeat(7,i=>line('M0 '+(130+i*8)+'h126',1.6))
    +path('M0 180L73 169L130 181V200H0Z',G,1.6)
    +stem+scatter('mumLeaf',[[51,84,1,-53],[41,134,1.1,40],[11,174,1,116],[61,202,.94,-48]])
    +cup+flower
  return stem+scatter('mumLeaf',[[57,72,.94,-58],[50,98,1.17,72],[36,150,1,-28],[65,152,1.24,43],[63,172,1.1,-110],[67,176,.98,117]])
    +flower+scatter('mum',[[87,139,1.12,9],[23,194,.77]])
}
const cup=at(80,109,1,26,path('M-57 -4Q-45 27 -15 29L-21 43H22L16 28Q47 22 57 -4Z',R,2.1)
  +path('M-57 -4C-57 -31 57 -31 57 -4C57 24 -57 24 -57 -4Z',R,2.2)
  +line('M-42 16Q6 38 46 12M-16 36H16',1.5)
  +text(1,10,37,K,'壽'))

// October. Sharp maple silhouettes over black branches.
const mapleLeaf='M0 5L-9 16L-8 8L-29 9L-14 0L-30 -16L-9 -8L-16 -30L-4 -11L0 -41L6 -11L19 -29L12 -5L33 -16L16 1L29 11L9 8L13 18Z'
for(const [name,c] of [['maple',R],['inkMaple',K],['ochre',Y]]) define(name,path(mapleLeaf,c,1.9)
  +line('M0 21L0 -31M0 3L-11 -19M0 3L13 -20M0 3L-21 -10M0 3L22 -9M-18 6L0 3L18 6',1.15))
function maple(k){
  const branch=path('M-5 59L40 45L101 -8H130L50 63L-3 78M76 31L130 52L130 68L71 40M-4 8L32 34L43 97L33 95L21 43L-5 25')
  if(!k)return branch+scatter('maple',[[0,25,1.22,-25],[107,27,1.11,38],[117,101,1.06,19],[10,197,1.38,21]])
    +scatter('inkMaple',[[54,17,1.18,26],[8,97,1.29,87],[121,170,1.1,-55]])
  return branch+path('M122 215L61 151L73 70L45 9L61 13L90 64L78 141L132 183M57 129L14 91L-8 91L14 108L62 147')
    +scatter('inkMaple',[[8,12,1.13],[64,65,1.2,-8],[98,180,1.48,37],[28,128,1.04,-47]])
    +scatter('maple',[[28,50,1.12,-26],[109,36,1.33,32],[89,119,1.35,21],[18,184,1.49,6]])
    +use('ochre',37,103,.89,-24)
}
const stag=path('M28 128L24 169L16 180H27L36 168L41 133M48 132L47 163L43 187H52L58 131M88 132L99 178H110L103 165L107 124M73 134L79 184H90L83 135',Y,2)
  +path('M20 108Q43 94 77 112L84 85Q84 78 95 83L102 106Q118 117 108 139Q96 149 66 140L47 145Q21 150 18 126L5 110Z',Y,2.5)
  +path('M19 113Q5 111 6 101Q20 102 25 109M19 121Q22 142 70 137Q25 160 19 121',W,1)
  +line('M39 144Q26 131 38 119M81 143Q93 138 90 124M89 119L81 106',1.6)
  +repeat(16,i=>dot(29+i*3.7,112+(i%3)*5+(i>9?2:0),1.65,K))
  +line('M89 78L71 49L64 22M74 51L46 41L41 26M60 46L51 56M94 78L94 45L105 23M95 52L115 41L121 30M94 43L84 30',4)
  +path('M68 80L53 58Q77 56 82 71L104 65L94 85L87 97L75 96L54 87L49 79Z',Y,2)
  +path('M52 79L61 79L56 86L49 82M82 74Q93 61 108 68Q95 86 82 74')
  +line('M64 85L80 93M75 78L80 80M84 74L99 70',1.6,W)+eye(72,78)

// November. Black heart-shaped paulownia leaves and violet trumpet flowers.
define('paulLeaf',path('M0 5C-18 -11 -43 0 -39 28C-35 52 -10 55 0 76C10 54 41 50 40 24C40 1 18 -12 0 5'))
define('paulFlower',ring(5,path('M-5 -5Q-4 -13 0 -20Q6 -13 6 -4L0 4Z','#6946ad',1.45))
  +ring(5,path('M0 2L-5 -6L0 -13L5 -6Z','#7851bf'))
  +ring(5,line('M0 -3L0 -9',1,W))+dot(0,0,2.6,K))
define('paulSprig',line('M0 0Q-4 -37 0 -74M-2 -24L-20 -44M-2 -32L15 -49M-2 -46L-18 -62M-1 -54L13 -66',1.8)
  +[[0,-73,0],[-18,-62,-42],[13,-66,42],[-20,-44,-52],[15,-49,46]].map(([x,y,a])=>
    at(x,y,1,a,path('M0 3C-9 1 -7 -13 0 -13S9 1 0 3'))).join(''))
function paulownia(k){
  if(k===0) return path('M0 152H126V198H0Z',Y)
    +use('paulSprig',48,149,.82,6)+use('paulFlower',37,116,.85,-9)
    +scatter('paulLeaf',[[52,138,.99,31],[67,129,1.12,-34],[63,134,.96,5]])
  const tilt=[0,1,-16,14][k]
  const branches=scatter('paulSprig',[[31,92,.89,-11],[64,93,1.1,4],[97,89,.78,16]])
    +scatter('paulFlower',[[25,66,1,-10],[64,59,1.13,12],[99,63,.85,8]])
  const leaves=scatter('paulLeaf',[[44,101,.97,53],[86,98,1.04,-53],[61,92,1.04,-6]])
  return (k===1?path('M0 119H126V198H0Z',R):'')
    +at(63,101,.96,tilt,at(-63,-101,1,0,branches+leaves))
}
const phoenix=path('M0 0H126V91Q76 19 0 65Z',R)
  +path('M-3 64Q3 7 53 5Q101 0 136 39V102Q92 90 72 54Q59 36 41 41Q12 41 -3 64')
  +path('M128 86Q112 104 70 113L106 93L124 74M0 71Q13 92 43 100L-2 90M-2 99L26 113L-3 111',R,1.7)
  +path('M9 71Q4 34 20 22L20 40L33 17L31 37L46 15L43 37L61 22L55 40Q69 38 74 48L89 53L73 58Q65 70 51 64L58 76Q25 85 9 71Z',R,2.4)
  +path('M13 53Q7 77 43 82L33 72L51 76Q30 66 41 47',R,1.9)
  +line('M20 49Q12 66 33 71M26 49Q22 59 31 64M39 48L52 43M53 57L63 59',1.8)
  +line('M26 54Q21 60 24 63M35 44L43 40M40 68L47 71',1.3,Y)
  +path('M72 48L90 54L71 56Z',Y,1.7)+dot(61,48,5.5,Y,1.4)+eye(61,48)

// December. Sweeping willow leaves, a swallow and the traveller in a rainstorm.
define('willow',path('M0 -5Q-28 33 -11 92Q-4 133 -19 169Q25 127 9 69Q1 38 16 -4'))
function rain(k){
  if(k===3)return path('M0 0H126V198H0Z',R)
    +path('M-2 20L26 63L35 121L79 153L-2 147ZM76 -4L142 41V139L99 124L85 90L92 55L71 19Z')
    +path('M22 -4L62 17L51 43L77 63L56 93L71 110L14 136L46 105L37 88L57 66L36 50L45 25Z',W,2)
    +at(99,176,1,0,dot(0,0,61,K,2)+dot(0,0,53,R)+dot(0,0,48,K)
      +ring(16,dot(0,42,2.9,W))+ring(3,path('M-7 0C-49 -20 -1 -55 14 -25Q-8 -39 -12 -23C4 -27 13 -5 -7 0',W)))
    +line('M6 3L35 34L26 49L44 64M39 -2L70 13L65 26M0 164L21 160L26 201M13 195L12 171L22 174',2)
  const willow=scatter('willow',k?[[5,0,1.16,-6],[42,0,.83,15],[94,-12,1.2,-11],[126,11,.76,-5]]:
    [[-5,-3,.83,-16],[68,-23,.57,28],[109,-7,.68,-11]])
  if(k===0)return repeat(15,i=>line('M'+(i*11)+' -4l-28 210',1.1,B))
    +willow+path('M0 166Q32 144 72 160Q98 155 130 133V205H0',G,2)
    +path('M126 113L100 125L117 139L90 161L98 173L68 200H126Z','#2aa9df',2)
    +line('M88 192L132 187M110 162L127 155M105 176L127 169',1.5)
  return willow+(k===1?path('M-6 104L43 118L81 94L121 102L92 111Q82 133 52 133L5 148L26 130Z',K,1.7)
    +path('M55 118Q33 100 8 47Q41 54 74 113M56 132Q38 143 37 199Q79 153 76 123')
    +path('M46 128Q70 108 90 114Q79 130 46 128Z',W)
    +path('M84 101Q104 98 99 110L88 117L80 111Z',R,1.7)+eye(93,105):'')
}
const man=line('M66 51L88 135',4)
  +path('M22 88Q56 27 111 47L122 58Z','#20aadc',2.7)
  +repeat(8,i=>line('M63 51L'+(31+i*12)+' '+(84-i*3.6),1.3))
  +path('M48 99L73 90L108 134L90 146L84 135L88 164L60 179L49 164L37 171L31 144L15 137Z',R,2.6)
  +path('M44 78L68 72L73 86L65 101L52 98L51 94L41 92L46 87Z',Y,1.8)
  +path('M47 83L48 71L55 63L66 60L75 75L68 92L61 89L62 77Z')
  +path('M45 99L62 114L77 94L82 100L61 125L40 106Z',W,1.7)
  +path('M76 113L88 108L92 118L62 137L38 126L42 115L62 123Z',Y,1.6)
  +line('M48 85L54 83M51 93L57 94M41 141L79 137M43 150L48 165M65 148L72 168M29 129L37 115',2.3)
  +at(19,174,.9,-25,path('M-17 7Q-15 -6 -4 -6L3 -12L15 -10L13 -3L2 -1L14 16L-2 7L-11 15Z',Y,2)+eye(8,-9))

function ribbon(m){
  const blue=[6,9,10].includes(m)
  const word=blue?'청단':m<=3?'홍단':''
  const right=[1,3,5].includes(m)
  const band=path('M41 9H99Q88 106 15 184H-41Q31 104 41 9Z',blue?'#2bb5ee':R,2.3)
  const strip=right?'<g transform="translate(126 0) scale(-1 1)">'+band+'</g>':band
  const letter=(x,y,a,c)=>at(right?126-x:x,y,1,right?-a:a,text(0,0,38,K,c))
  const ink=word?letter(60,58,18,word[0])+letter(38,108,27,word[1]):''
  return at(right?-18:18,0,1,0,strip+ink)
}
function seal(m){
  const [x,y]=m===12?[30,45]:m===11?[86,159]:m===8?[28,169]:[96,167]
  return dot(x,y,24,R,1.5)+text(x,y+12,35,W,'光')
}

// A silk fortune pouch and the tiger and magpie of Korean folk painting.
const cloud=path('M-33 4Q-41 -6 -27 -7Q-29 -19 -13 -16Q-1 -32 10 -14Q27 -16 25 -7Q44 -7 36 4Z',W,1.6,'#c89143')
  +line('M-28 -7H-9Q1 -9 -5 -14M-2 -1H19',1.5,'#c89143')
const pouch=path('M0 0H126V198H0Z','#ffe9ad')
  +dot(63,77,54,'#ffd064')
  +at(13,52,.91,0,cloud)+at(113,76,.83,0,cloud)
  +path('M39 61L21 28Q35 33 45 19Q60 31 73 17Q85 31 107 25L87 61Z',R,2.5)
  +path('M44 58L35 34L53 55L49 28L64 49L76 26L73 54L95 34L82 61Z','#9a1720')
  +path('M40 60C22 72 4 98 10 123Q13 146 41 150Q73 157 101 145C134 128 110 78 86 60Z',R,2.7)
  +path('M16 102Q8 137 41 142Q100 153 113 114Q118 152 64 151Q7 151 16 102','#a91322')
  +line('M41 66Q30 75 24 92M52 68L42 82M75 68L82 81M85 66Q97 75 101 87',2.4,'#921620')
  +dot(62,107,29,Y,2)+dot(62,107,24,'#a3121c',1.5)+text(62,119,34,'#fff3ad','福')
  +path('M35 52Q64 58 91 52V64Q61 71 35 64Z',Y,2)
  +line('M35 58Q66 63 91 58',1.4)
  +[K,Y].map((c,i)=>line('M61 60C31 31 12 82 61 60C100 26 109 81 61 60M63 61Q98 66 98 104',i?3.2:6.6,c)).join('')
  +at(98,104,1,-9,path('M-4 2L-11 31L9 34L4 2Z','#127c79',2)+line('M-2 8L-4 29M1 8L4 31',1.5,W)
    +dot(0,1,7,Y,1.6)+dot(0,-8,4,'#146d7d',1.5))
  +at(62,60,.46,0,use('plum'))
const magpie=path('M0 0H126V198H0Z','#fff2cf')
  +dot(80,40,29,R)+path('M-5 26L36 46L84 56L44 54L9 43L-3 49M21 41L37 18L35 33L27 44')
  +line('M56 48L51 53M64 48L62 55',2)
  +path('M32 8L57 30Q68 42 76 30Q83 21 94 33L106 37L94 40Q84 54 67 52Q54 50 50 37L25 12Z')
  +path('M59 40Q75 44 79 47L71 51L63 49Z',W)+path('M43 23L68 35L60 41Z','#287ea8')+dot(86,33,1.9,W)
const tigerHalf=dot(25,74,17,'#f29b18',2.5)+dot(25,74,10)+dot(26,76,5,'#ffd378')
  +path('M16 99L38 105L14 107L35 114L13 116Q21 128 39 124L33 137L59 128L62 108L55 89Q32 69 16 99',W)
  +path('M16 88Q29 79 46 89Q29 90 16 98M13 106L33 107L15 115M19 122L36 117L26 128M35 74L47 85L28 80')
  +dot(42,100,14,Y,2.5)+dot(43,100,10,W,1.8)+dot(46,96,6)+dot(48,94,2,W)
  +line('M28 85Q39 77 52 89',3.2)
  +path('M37 119L41 137L46 126Z',W,1.5)
  +line('M38 117L2 111M40 121L3 128M43 125L13 142',1.4)
const tiger=magpie+path('M9 157Q28 128 62 131Q93 128 119 157V187H9Z','#ffae15',2)
  +path('M63 63Q112 63 117 108L112 104L120 128L111 125L114 140Q62 164 12 140L16 126L5 129L13 105L8 109Q16 63 63 63Z','#ffae19',2.7)
  +tigerHalf+'<g transform="translate(126 0) scale(-1 1)">'+tigerHalf+'</g>'
  +path('M45 66L62 74L81 66L73 77L63 79L53 77M54 83L63 85L72 83L63 100Z')
  +path('M36 122Q62 137 90 122Q80 147 63 146Q44 146 36 122Z')
  +path('M50 138Q63 128 76 138Q63 151 50 138Z',R,1.5)
  +dot(52,121,12,W,1.7)+dot(74,121,12,W,1.7)
  +path('M52 110Q63 106 74 110L63 122Z','#a33120',2.4)
  +[47,75].map(x=>dot(x,119,1.4)+dot(x+6,118,1.4)+dot(x+3,124,1.4)).join('')
define('pouch',pouch)
define('tiger',tiger)
export function bonusFace(id,g){
  const triple=kind(id,g)==='삼'
  const motif=triple || (!g.rules.bonusTriple && id%2)?'tiger':'pouch'
  const band=path('M0 147Q63 161 126 147V198H0Z',triple?'#173a80':'#a81816',2)
    +line('M0 152Q63 166 126 152M0 194H126',2,Y)
    +text(63,187,31,W,triple?'삼피':'쌍피')
  return '<svg viewBox="0 0 126 198" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+use(motif)+band+'</svg>'
}
const plants=[null,pine,plum,cherry,wisteria,iris,peony,clover,moon,chrysanthemum,maple,paulownia,rain]
const mainFigures={0:crane,4:warbler,12:cuckoo,24:boar,32:cup,36:stag,40:phoenix,44:man}
function draw(id){
  const m=month(id)
  return '<rect width="126" height="198" fill="'+W+'"/>'+plants[m](id%4)
    +(mainFigures[id]||'')+(kind(id)==='띠'?ribbon(m):'')+(kind(id)==='광'?seal(m):'')
}

// Shared motifs keep the live table small even when the same cards appear in a close-up.
define('back','<rect width="63" height="99" fill="#af221c"/><rect x="4" y="4" width="55" height="91" rx="2" stroke="#821817" fill="none"/><g opacity=".55">'+repeat(10,i=>line('M8 '+(8+i*8)+'l47 10 M8 '+(18+i*8)+'l47 -10',.6,'#711313'))+'</g>'+dot(31.5,49.5,19,'#8d1b16')+at(31.5,49.5,1,0,ring(8,'<ellipse cy="-9" rx="3.9" ry="7" fill="#c14331"/>')+dot(0,0,4,'#e17146')))
const designs=Array.from({length:48},(_,id)=>symbol('card'+id,draw(id)))
export const deckArt='<svg style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true"><defs stroke-linejoin="round" stroke-linecap="round">'+parts.join('')+designs.join('')+'</defs></svg>'
export const faces=designs.map((_,id)=>'<svg viewBox="0 0 126 198" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><use href="#hwa-card'+id+'"/></svg>')

export const back='<svg viewBox="0 0 63 99" aria-hidden="true"><use href="#hwa-back"/></svg>'
