import {mask} from '../../cards/masks.js'

const flower=(name,x,y,s)=>`<use href="#hwa-${name}" transform="translate(${x} ${y}) scale(${s})"/>`
const card=(id,x,y,r)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(.31)">
  <rect x="-4" y="-4" width="134" height="206" rx="9" fill="#291611"/>
  <svg width="126" height="198" overflow="hidden"><use href="#hwa-card${id}"/></svg></g>`
const scenes={
  connect:card(8,5,12,-3)+card(9,53,12,3)+'<path d="M25 65V83H72V65" fill="none" stroke="#ffce62" stroke-width="4"/><g fill="#ffce62" stroke="#633608" stroke-width="2"><circle cx="25" cy="65" r="5"/><circle cx="72" cy="65" r="5"/></g>',
  magpie:'<circle cx="49" cy="43" r="36" fill="#ffe5aa"/><image href="./assets/magpie.svg" width="100" height="84" y="4"/>',
  tactics:card(4,2,29,-22)+card(12,59,13,22)+card(29,30,19,0),
  memory:card(36,5,21,-9)+card(37,54,11,10),
  math:card(0,2,13,-3)+card(28,57,10,4)+'<circle cx="49" cy="49" r="16" fill="#ffd986" stroke="#683019" stroke-width="2"/><path d="M40 49H58M49 40V58" stroke="#663018" stroke-width="5"/>',
  spell:mask(2).replace('<svg ','<svg width="96" height="92" '),
  sudoku:Array.from({length:9},(_,i)=>`<g transform="translate(${8+i%3*28} ${4+Math.floor(i/3)*28})">
    <rect width="25" height="25" rx="4" fill="${i===4?'#feb55d':'#ffedcb'}"/>
    ${i===4?flower('plum',12,12,.46):`<text x="12" y="19" fill="#492a24" font-family="Georgia" font-size="18" text-anchor="middle">${[1,3,2,2,1,3,3,2,1][i]}</text>`}</g>`).join(''),
  stats:'<circle cx="50" cy="42" r="38" fill="#f7d387"/><circle cx="50" cy="42" r="33" stroke="#a75328" fill="none" stroke-dasharray="2 2" stroke-width="2"/>'+flower('sakura',50,42,1.25)
}
export const icon=id=>`<svg class="djIcon" viewBox="0 0 100 92" aria-hidden="true">${scenes[id]}</svg>`

export const landscape=`<svg class="djScene" aria-hidden="true" viewBox="0 0 420 210" preserveAspectRatio="xMaxYMax meet">
  <circle cx="281" cy="94" r="78" fill="#ffdf9f"/>
  <path d="M106 108H248Q262 108 259 100H174Q158 100 163 92H354" fill="none" stroke="#fff4ce" stroke-width="4" opacity=".66"/>
  <path d="M0 211Q79 173 187 115L257 160L330 105L420 151V211" fill="#366064"/>
  <path d="M74 211Q160 160 199 155L259 178L371 121L420 135V211" fill="#23464d"/>
  <path d="M99 210Q241 168 345 177Q385 174 420 150V210" fill="#102e37"/>
  <g fill="#162935"><path d="M420 181L308 160L238 156L161 122L226 140L206 110L249 146L330 144L379 157L420 152Z"/>
    <path d="M420 14L391 29L363 75L336 88L363 55L372 33L304 24L353 20L390 8L420 0Z"/></g>
  <image href="./assets/magpie.svg" x="159" y="33" width="175" height="128"/>
  ${flower('sakura',355,32,.89)}${flower('plum',385,54,.84)}${flower('plum',322,19,.55)}
  ${flower('sakura',222,144,.72)}${flower('plum',196,126,.52)}${flower('sakura',380,163,1.15)}${flower('plum',340,148,.67)}
</svg>`
