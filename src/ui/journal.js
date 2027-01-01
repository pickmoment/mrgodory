import {faces,back} from '../cards/art.js'
import {flowers,kindName,month,label} from '../cards/model.js'
import {mask} from '../cards/masks.js'
export let avatar=0
const spirits='눈귀신 도깨비불 구미호 두견귀 물귀신 장산범 산도깨비 달토끼 이무기 사슴귀신 불사조 저승사자'.split(' ')
export const titles={matgo:'맞고',gostop:'고스톱',thief:'광도둑',seasons:'사계쟁패',moon:'월하대전',dungeon:'화투 던전',dojo:'두뇌 도장',rhythm:'화투 장단'}
const $=id=>document.getElementById(id)
const store='godory.journal.v1'
function read(){
  try{return JSON.parse(localStorage.getItem(store))||{}}catch{return {}}
}
const awards=[
  ['첫 화투','어떤 게임이든 첫 승리',s=>Object.keys(titles).some(k=>s[k]?.wins)],
  ['광의 주인','맞고 또는 고스톱에서 오광 수집',s=>s.matgo?.badge||s.gostop?.badge],
  ['전설의 도둑','광도둑에서 한 번에 7장 이상 획득',s=>s.thief?.badge],
  ['천하통일','사계쟁패에서 두 계절 독점',s=>s.seasons?.badge],
  ['달빛 장수','월하대전에서 영토 침공 성공',s=>s.moon?.badge],
  ['저승 정복자','화투 던전에서 저승사자 처치',s=>s.dungeon?.wins],
  ['화투의 달인','맞고, 고스톱, 보드게임 3종, 화투 던전에서 각각 한 번 이상 승리',s=>['matgo','gostop','thief','seasons','moon','dungeon'].every(k=>s[k]?.wins)],
  ['도장 문하생','두뇌 도장 오늘의 도전 완주',s=>s.dojo?.badge],
  ['꾸준한 수련가','오늘의 도전 7일 연속 완주',s=>s.dojo?.streak>=7],
  ['장단 입문자','화투 장단에서 본곡의 패를 80% 이상 맞히기',s=>s.rhythm?.wins],
  ['풍류객','화투 장단에서 열두 달 순회 완주',s=>s.rhythm?.tour],
  ['신의 손','화투 장단에서 본곡 전체를 한 콤보로 연주',s=>s.rhythm?.badge],
  ['장단의 달인','화투 장단에서 3고 성공',s=>s.rhythm?.encore]
]
export function record(id,{win,points,badge,streak,tour,encore}){
  const s=read()
  const data=s[id]??={games:0,wins:0,best:0}
  data.games++
  if(win) data.wins++
  data.best=Math.max(data.best,Number(points)||0)
  if(badge) data.badge=true
  if(tour) data.tour=true
  if(encore) data.encore=true
  if(streak) data.streak=Math.max(data.streak||0,streak)
  localStorage.setItem(store,JSON.stringify(s))
  updateLook(s)
}
export function card(id){
  const kind=kindName(id)
  return `<span class="card arcCard" data-id="${id}" title="${label(id)}" role="img" aria-label="${label(id)}">${faces[id]}<small aria-hidden="true"><span>${month(id)}</span><b data-kind="${kind}">${kind}</b></small></span>`
}
const looks=['단청','쪽빛','자수정','황금','비취']
function updateLook(s){
  avatar=Number.isInteger(s.avatar)&&s.avatar>=1&&s.avatar<=13?s.avatar:0
  document.body.dataset.look=s.look||0
  $('journalOpen').innerHTML=(avatar?mask(avatar):'')+(awards[s.title]?awards[s.title][0]+' · 기록':'내 기록 · 도감')
}
export function journal(){
  const box=$('journal')
  updateLook(read())
  let page=0,m=1
  function draw(){
    const s=read()
    const unlocked=awards.filter(a=>a[2](s)).length
    const best=Number(localStorage.getItem('godory.dungeon.meta.v1'))||0
    const tabs=['전적','업적','패 도감','꾸미기']
    const content=[
      `<table><thead><tr><th>게임</th><th>완료</th><th>승리</th><th>최고점</th></tr></thead><tbody>${Object.entries(titles).map(([key,name])=>`<tr><td>${name}</td><td>${s[key]?.games||0}판</td><td>${s[key]?.wins||0}승</td><td>${s[key]?.best||0}점</td></tr>`).join('')}</tbody></table><p>이 기기에서 끝낸 판을 기록합니다. 공동 1위도 승리로 계산하며 맞고와 고스톱은 승리한 판의 점수를 기록합니다.</p>`,
      `<p>달성한 업적 ${unlocked} / ${awards.length} · 획득한 칭호를 선택하면 시작 화면에 표시됩니다.</p>`+awards.map(([name,desc,test],i)=>`<button class="jrAward" data-award="${i}" aria-pressed="${s.title===i}" ${test(s)?'':'disabled'}><b>${test(s)?'◆':'◇'} ${name}</b><small>${desc}</small></button>`).join(''),
      `<div class="jrMonths">${flowers.map((flower,i)=>`<button data-month="${i+1}" aria-pressed="${m===i+1}">${i+1}월</button>`).join('')}</div><h3>${m}월 · ${flowers[m-1]}</h3><div class="jrFaces">${Array.from({length:4},(_,i)=>{
        const id=(m-1)*4+i
        return `<div>${card(id)}${[4,12,29].includes(id)?'고도리':[1,5,9].includes(id)?'홍단':[13,17,25].includes(id)?'초단':[21,33,37].includes(id)?'청단':id===32?'국진':kindName(id)}</div>`
      }).join('')}</div>`,
      `<p>맞고·고스톱의 화투 뒷면과 게임판 색을 고르세요. 비취는 두뇌 도장에서 오늘의 도전을 3일 연속 완주하면 열립니다.</p><div class="jrLooks">${looks.map((look,i)=>{
        const locked=i===4?!(s.dojo?.streak>=3):i>unlocked
        return `<button data-skin="${i}" aria-pressed="${(s.look||0)===i}" ${locked?'disabled':''}><span class="card">${back}</span>${look}${locked?'<small>'+(i===4?'3일 연속':'업적 '+i+'개')+'</small>':''}</button>`
      }).join('')}</div>`
    ][page]+(page===3?`<h3>프로필</h3><p>화투 던전에서 물리친 요괴나 두뇌 도장에서 오늘의 도전을 완주하고 얻은 까치를 선택하세요. 같은 그림을 다시 누르면 기본 모습으로 돌아갑니다.</p>
      <div class="jrMasks">${spirits.map((name,i)=>`<button data-picture="${i+1}" aria-pressed="${avatar===i+1}" ${i>=best?'disabled':''}>${mask(i+1)}${i+1}월<br>${name}</button>`).join('')}
      <button data-picture="13" aria-pressed="${avatar===13}" ${s.dojo?.badge?'':'disabled'}>${mask(13)}도장 완주<br>까치</button></div>`:'')
    box.innerHTML=`<h2 id="journalTitle">나의 고도리 <button data-close>닫기</button></h2><div class="jrTabs">${tabs.map((t,i)=>`<button data-page="${i}" aria-pressed="${i===page}">${t}</button>`).join('')}</div>${content}`
  }
  $('journalOpen').onclick=()=>{draw();box.showModal()}
  box.onclick=e=>{
    const b=e.target.closest('button')
    if(!b) return
    const d=b.dataset
    if('close' in d) return box.close()
    if(d.page) page=+d.page
    if(d.month) m=+d.month
    if(d.skin || d.award || d.picture){
      const s=read()
      if(d.picture) s.avatar=avatar===+d.picture?0:+d.picture
      if(d.skin) s.look=+d.skin
      if(d.award) s.title=s.title===+d.award?null:+d.award
      localStorage.setItem(store,JSON.stringify(s))
      updateLook(s)
    }
    draw()
  }
}

export function recordClassic(n,win,mine,points){
  record(n===2?'matgo':'gostop',{win,points:win?points:0,badge:mine.light===5})
}
