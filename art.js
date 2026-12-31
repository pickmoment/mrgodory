import {month,kind} from './game.js'

const ink='#151515', red='#dc201e', blue='#253497', paper='#fff6d7', gold='#f9b61b', green='#528539'
const p=(d,fill=ink)=>`<path d="${d}" fill="${fill}"/>`
const line=(d,w=1,c=ink)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`
const oval=(x,y,a,b,c=ink)=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${c}"/>`
const at=(x,y,s,body,r=0)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${body}</g>`
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const bloom=(x,y,s,color,petals=5)=>at(x,y,s,repeat(petals,i=>at(0,0,1,
  oval(0,-6,5,6,ink)+oval(0,-6,4.4,5.4,color),360*i/petals))+oval(0,0,3,3,gold)
  +repeat(7,i=>at(0,0,1,line('M0 0V-6',.6)+oval(0,-6,.7,.7),i*51)))
const leaf=(x,y,s,r,c=ink)=>at(x,y,s,p('M0 0Q-14 -9 -3 -29Q10 -12 0 0',c)+line('M0 0L-3 -23',.65,paper),r)
const needles=(x,y,s)=>at(x,y,s,repeat(12,i=>at(0,0,1,p('M0 2Q-7 -12 0 -22Q7 -12 0 2')+line('M0 0V-18',.6,gold),i*16-88)))
function plant(m,k){
  const shift=k===3?12:0
  switch(m){
    case 1:return p('M-5 64Q18 72 31 92L43 59L70 56V110H-5')+needles(12,68+shift,1.3)+needles(56,53+shift,1.45)+needles(28,97,1.2)
    case 2:case 3:case 6:case 9:{
      const flower=(x,y,s)=>m===9?bloom(x,y,s,gold,13):m===6?bloom(x,y,s,red,9)+bloom(x,y,s*.65,red,6):bloom(x,y,s,m===3?'#ffb8b5':red)
      return (m===3?p('M0 71H65V100H0',red)+line('M0 78H65M0 83H65M0 88H65',2,ink):'')
        +line('M-9 100Q14 63 49 44L63 20M18 70L6 38M25 64L62 58',m<4?5:3)
        +repeat(7,i=>leaf(5+i*9,88-i*4,1,i%2?51:-43,m<4?ink:green))
        +flower(8,51+shift,1)+flower(36,63,1.3)+flower(57,38+shift,1.2)+flower(17,13,.76)
        +(m===3?flower(5,25,.85)+flower(39,6,1.2):flower(56,86,.88))
    }
    case 4:return p('M0 0H63V12L34 9L0 27')+repeat(6,i=>{
      const n=[11,8,6,5,7,10][i]-(k===0?3:0)
      return at(4+i*11,5,1, line('M0 0v'+n*7,1.5)+repeat(n,j=>at(0,j*7,1,oval(-2,2,3.3,5,j%3?ink:blue)+oval(3,6,3,4,ink))))
    })
    case 5:return p('M0 71Q35 60 64 78V105H0',blue)+repeat(10,i=>line('M-5 '+(71+3*i)+'q18 -5 38 1t36 1',.8,paper))
      +repeat(10,i=>at(i*7,103,1,p('M0 0Q-18 -45 1 -'+(49+(i*17)%43)+'Q-6 -43 7 0',i%3?ink:green),i%2?-9:12))
      +at(32,45+shift,1,p('M0 0Q-18 -27 -28 -2L-17 1L-8 -2Q-19 15 0 17Q18 9 7 -2L18 2L28 -3Q15 -24 0 0',red)+oval(0,-5,4,10,gold))
    case 7:return p('M0 74Q25 36 63 47V102H0')+repeat(15,i=>at((i*23)%65,44+(i*11)%50,.85,
      repeat(5,j=>oval(j*4,j%2?6:0,3,5,j%2?red:'#ce4726')),-38))
    case 8:return (k===0?oval(39,24,18,18,red):'')+p('M-5 58Q25 19 70 58V106H-5')+
      repeat(11,i=>line('M-5 '+(53+i*4)+'q27 -27 73 6',1.1,i%4===1?gold:paper))
    case 10:return line('M-1 0L22 29L80 63M20 27L0 74M41 42L57 -6',3)+repeat(10,i=>
      at((i*37)%65,(i*23+shift)%91,.85,p('M0 16L-2 5L-13 9L-8 3L-16 -4L-6 -3L-10 -14L-3 -9L0 -20L4 -8L11 -13L8 -3L17 -5L8 4L11 9L1 5Z',i%4?red:gold)+line('M0 12V-13M0 4L-9 -5M0 4L9 -6',.7),23*i))
    case 11:return repeat(8,i=>leaf(30,98,1.65,i*22-73))+repeat(k===1?2:3,i=>at(12+20*i,56,1,
      line('M0 19V-20',3)+repeat(6,j=>oval(j%2?4:-4,-j*6,4,5,k===1?red:blue))))
    case 12:return k===3?p('M0 0H66V102H0',red)+p('M2 0H50L40 36L52 42L32 50L19 81L0 76')+line('M55 0L37 29L48 32L22 59L32 58L4 99',4,gold)
      :repeat(14,i=>line('M'+i*6+' 0l-31 99',.75,blue))+p('M0 86L63 79V100H0',green)+repeat(5,i=>at(10*i,1,1,line('M0 0Q8 22 -24 54',2)+repeat(6,j=>oval(-j*j*.68,j*7,2,5))))
  }
}
function animal(m) {
  const eye=(x,y)=>oval(x,y,2,2,paper)+oval(x,y,1,1)
  if(m===1)return p('M8 55L17 85L14 53L31 80L22 46')+oval(21,44,20,12)+oval(20,42,17,10,paper)+p('M0 31Q20 33 26 51L2 41')
    +line('M32 44Q46 11 23 14',7)+line('M32 44Q46 11 23 14',5,paper)+oval(23,14,6,4)+oval(23,11,5,2,red)+eye(20,14)+p('M18 13L0 19L19 16')+oval(52,9,8,8,red)
  if(m===2 || m===4 || m===8 || m===12){
    const bird=at(0,0,1,p('M-11 0L-30 -11L-18 0L-30 1L-9 6')+oval(0,0,17,9,m===2?green:ink)+oval(4,4,11,4,paper)+oval(13,-5,7,7,m===2?green:ink)+eye(15,-6)+p('M18 -7L28 -5L18 -3',gold)
      +(m===2?p('M5 1L-19 -7Q-12 5 5 1'):p('M5 0Q-4 -30 -22 -22L-16 -16L-20 -15L-8 -1')+line('M-4 -4L-17 -19M-2 -7L-10 -19',1,paper)))
    return m===8?at(21,22,.67,bird,-15)+at(44,33,.53,bird,2)+at(14,39,.41,bird):at(30,m===4?74:32,1,bird,-12)
  }
  if(m===5)return at(29,42,1,p('M-34 -15L36 -26V-13L-34 0Z','#a45621')+line('M-32 -13L38 -24M-30 -4L35 -16',2)+line('M-18 -28V23M15 -30V11',5,'#ad5e24'))
  if(m===6)return repeat(2,i=>at(17+i*25,15+i*16,.8,oval(0,0,3,15)+line('M0 0L-5 -19M0 0L6 -19')+repeat(2,j=>at(j?9:-9,0,1,oval(0,-5,9,12)+oval(0,-6,7,9,gold)+oval(0,9,7,7)+oval(0,9,4,4,blue))),i?31:-20))
  if(m===7 || m===10)return at(28,40,1,line('M-13 0l-3 24M-8 0v22M11 0l3 23M16 0l5 21',4,ink)+oval(0,0,24,13,'#9c4e22')
    +repeat(9,i=>oval(i*4-17,i%2?0:-5,1,1,paper))+(m===10?line('M18 -1L11 -26L3 -32M11 -26L13 -39L8 -43M23 -16L30 -35L24 -40M28 -29L37 -31',2.4)+line('M15 1L17 -21',10,'#9c4e22'):'')
    +at(18,m===10?-21:3,1,p('M-9 0L-7 -17L2 -8L14 0L13 6L-6 7','#a15124')+eye(2,-3)+oval(13,3,3,3)))
  if(m===9)return at(29,32,1,p('M-27 -10L-12 9H-5L-11 17H11L5 9H12L27 -10',red)+oval(0,-10,27,11,red)+oval(0,-10,23,8,paper)+'<text y="-5" text-anchor="middle" font-size="15" fill="#c11">壽</text>')
  return ''
}
function special(id){
  const m=month(id)
  if(kind(id)==='띠') {
    const word=[1,2,3].includes(m)?'홍단':[6,9,10].includes(m)?'청단':''
    return at(23,31,1,p('M-12 -53H12V47L0 38L-12 47',word==='청단'?blue:red)+
      (word?`<text text-anchor="middle" font-family="Batang,serif" font-size="18" font-weight="bold" fill="white"><tspan y="-4">${word[0]}</tspan><tspan x="0" y="17">${word[1]}</tspan></text>`:''),35)
  }
  if(kind(id)==='열' || id===0) return animal(m)
  if(id===40)return at(31,29,1,p('M0 0Q-29 -34 -33 -18L-22 8L0 19L26 7L34 -24Q16 -25 0 0',red)+repeat(9,i=>at(0,11,1,oval(0,-18,3,15,i%2?gold:red),i*19-76))+oval(0,1,6,15,blue)+eyeMark())
  if(id===44)return p('M26 35L10 88H46L38 36',blue)+oval(32,33,9,11,'#efa86b')+line('M38 54L41 10',2)+p('M4 30Q21 -5 61 18',red)+line('M5 30L61 18',2)+oval(33,31,1,1)
  return ''
}
function eyeMark(){return oval(0,-8,2,2,paper)}
export const faces=Array.from({length:48},(_,id)=>`<svg viewBox="0 0 63 99" aria-hidden="true"><rect width="63" height="99" fill="${paper}"/>${plant(month(id),id%4)}${special(id)}${kind(id)==='광'?oval(14,85,13,13,red)+'<text x="14" y="92" text-anchor="middle" fill="white" font-size="19" font-family="Batang,serif" font-weight="bold">光</text>':''}</svg>`)
export const back=`<svg viewBox="0 0 63 99" aria-hidden="true"><rect width="63" height="99" fill="#af221c"/><rect x="4" y="4" width="55" height="91" rx="2" stroke="#821817" fill="none"/><g opacity=".55">${repeat(10,i=>line('M8 '+(8+i*8)+'l47 10 M8 '+(18+i*8)+'l47 -10',.6,'#711313'))}</g>${oval(31.5,49.5,19,19,'#8d1b16')}${at(31.5,49.5,1,repeat(8,i=>at(0,0,1,oval(0,-9,3.9,7,'#c14331'),i*45))+oval(0,0,4,4,'#e17146'))}</svg>`
