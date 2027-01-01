export const modes={
  dojo:{sub:'매일 다섯 판',info:'1인 · 퍼즐 7종',description:'화투로 기억력과 추리력을 시험하세요.',load:()=>import('../games/dojo/index.js')},
  rhythm:{sub:'장단에 맞춰 짝!',info:'1인 · 리듬 12곡',description:'두 손으로 화투패를 치며 열두 달을 연주하세요.',load:()=>import('../games/rhythm/index.js')},
  thief:{sub:'까치와 싹쓸이',info:'2~4인 · 10분',description:'장터에 패를 놓고 까치를 움직여 가장 많은 점수를 모으세요.',load:()=>import('../games/thief/index.js')},
  seasons:{sub:'사계절 영토전',info:'2~4인 · 20분',description:'한 달에 두 장을 먼저 놓아 땅을 차지하고 한 계절을 독점하세요.',load:()=>import('../games/seasons/index.js')},
  moon:{sub:'달빛 아래 원정',info:'2~4인 · 30분',description:'열두 달을 누비며 패를 모으고 상대의 영토를 공략하세요.',load:()=>import('../games/moon/index.js')},
  dungeon:{sub:'저승길 모험',info:'1인 · 30분',description:'적의 공격을 화투로 받아내며 저승의 열두 고개를 넘으세요.',load:()=>import('../games/dungeon/index.js')}
}

const art={
  rhythm:`<g transform="translate(74 61) rotate(19)" stroke="#371525" stroke-width="2">
    <rect x="-33" y="0" width="66" height="41" rx="8" fill="#ac362a"/>
    <path d="M-30 36L-21 17L-11 41L0 20L11 41L21 17L30 36" stroke="#ffcd78" fill="none"/>
    <ellipse rx="34" ry="30" fill="#f8cd80"/><ellipse rx="28" ry="24" fill="#194e76"/>
    <path d="M-28 0A28 24 0 0 1 28 0A14 13 0 0 1 0 0A14 13 0 0 0-28 0" fill="#e44830" stroke="none"/>
    <path d="M-41 -39L-12 -8M33 -44L15 -10" stroke-linecap="round" stroke-width="5" stroke="#fff2b6"/>
    <g fill="#ffba5b"><circle cx="-12" cy="-8" r="6"/><circle cx="15" cy="-10" r="6"/></g>
    </g>`,
  dojo:`<g fill="#143633"><path d="M18 106Q67 84 89 29L82 58L118 22L106 49L72 74L65 103Z"/></g>
    <use href="#hwa-sakura" transform="translate(90 30) scale(.88)"/>
    <use href="#hwa-plum" transform="translate(106 59) scale(.75)"/>
    <g transform="translate(42 37) rotate(-14) scale(.32)"><svg width="126" height="198" overflow="hidden"><use href="#hwa-card8"/></svg></g>
    <g transform="translate(70 25) rotate(12) scale(.35)"><svg width="126" height="198" overflow="hidden"><use href="#hwa-card0"/></svg></g>`,
  thief:'<image href="./assets/magpie.svg" x="4" y="10" width="117" height="88"/>',
  seasons:`<path fill="#344025" d="M35 105Q98 72 117 6L115 34L89 72L119 59L92 80Z"/>
    <use href="#hwa-maple" transform="translate(95 49) scale(.75) rotate(25)"/>
    <use href="#hwa-ochre" transform="translate(93 78) scale(.63) rotate(80)"/>
    <use href="#hwa-sakura" transform="translate(59 63) scale(1.05)"/>
    <use href="#hwa-plum" transform="translate(74 82) scale(.83)"/>
    <use href="#hwa-sakura" transform="translate(40 80) scale(.68)"/>
    <use href="#hwa-maple" transform="translate(50 28) scale(.31) rotate(-60)"/>`,
  moon:`<g fill="#101c38" stroke="#101c38"><path d="M30 100V85H41V63H103V85H113V100Z"/>
    <path fill="#f4ba66" d="M48 66H97V82H48Z"/><path stroke-width="4" d="M55 65V85M65 65V85M79 65V85M89 65V85"/>
    <path d="M70 21h3v18l25 18q9 4 20-2Q104 73 72 64Q36 73 22 55Q37 61 44 57L70 39Z"/>
    <path fill="none" stroke="#8faad6" d="M23 54Q48 65 72 36Q94 64 119 54M37 61L52 62M95 61H106"/></g>`,
  dungeon:`<g stroke="#30152d" stroke-width="2.6" stroke-linejoin="round">
    <path fill="#ffd081" d="M53 48Q30 38 37 8Q48 29 64 29M90 47Q116 32 106 6Q95 25 81 29"/>
    <path fill="#bd493d" d="M38 43Q71 8 106 43L101 72L87 93L70 99L54 93L42 73Z"/>
    <path fill="#411f34" d="M42 41Q58 36 68 55L66 64L44 56M102 41Q85 36 75 55L77 64L100 56M46 70Q71 83 97 70L82 89H61Z"/>
    <path fill="#ffdb8a" d="M49 48L64 56Q51 62 49 48M94 48L79 56Q92 62 94 48M54 73L64 76L61 85ZM90 73L80 76L83 85Z"/>
    <path fill="#ef9565" d="M69 55L60 68L72 71L83 68L75 55"/><circle cx="72" cy="36" r="5" fill="#ffca66"/></g>`
}
export function scene(id){
  return `<svg class="arcScene" viewBox="0 0 120 104" aria-hidden="true"><circle cx="72" cy="45" r="36" fill="#ffdf9d" opacity="${id==='moon'?1:.54}"/>
    <path fill="#ffedc5" opacity=".55" d="M0 43H42Q51 39 46 36H20Q16 30 23 29H65V27H24Q11 28 16 38H43L43 41H0Z"/>
    <path fill="#121827" opacity=".38" d="M0 97Q34 45 60 76Q78 48 120 44V104H0Z"/>${art[id]}
    <path fill="#101927" opacity=".6" d="M0 104Q70 95 120 83V104Z"/></svg>`
}
