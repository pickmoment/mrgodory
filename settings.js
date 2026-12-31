import {rules,sections,presets,presetName,defaultGoal,moneyFields,won,bankruptcyOptions} from './rules.js'

const $=id=>document.getElementById(id)
const sizes=[2,3,4,5]
// Display preferences are local even in a locked guest room.
const labels={month:'월 표시',kind:'종류 표시'}
export const showLabels={}
for(const panel of document.querySelectorAll('.labelSettings')){
  panel.innerHTML='<span>내 기기 · 즉시 적용</span>'+Object.entries(labels).map(([key,name])=>
    `<label><input type="checkbox" data-label="${key}">${name}</label>`).join('')
}
for(const key of Object.keys(labels)){
  const boxes=document.querySelectorAll(`[data-label="${key}"]`)
  const storageKey='godory.show.'+key
  const apply=show=>{
    showLabels[key]=show
    document.documentElement.classList.toggle('hide-'+key,!show)
    for(const box of boxes) box.checked=show
  }
  apply(localStorage.getItem(storageKey)!=='0')
  for(const box of boxes) box.onchange=()=>{
    apply(box.checked)
    localStorage.setItem(storageKey,box.checked?'1':'0')
  }
}
function load(key){
  try{
    const saved=JSON.parse(localStorage.getItem(key))
    if(sizes.includes(saved?.size)) return {size:saved.size,rules:rules(saved.rules)}
  }catch{}
  return {size:5,rules:rules()}
}
export const preferences=load('godory.preferences')

export function resizeRules(draft,from,to){
  return draft.goal===defaultGoal(from)?rules({...draft,goal:defaultGoal(to)}):draft
}
export function settings(current,{min=2,locked=false,apply,room=false}={}){
  let draft=current.rules,size=current.size
  const editor=$('editor')
  const dialog=$('settings')
  function showBankruptcy(){
    $('bankruptcyNote').textContent=bankruptcyOptions[draft.bankruptcy][1]
    if(!locked) $('startMoney').min=draft.bankruptcy?1:0
  }
  const draw=()=>{
    const name=presetName(draft,size)
    editor.innerHTML=locked?`<p class="ruleNote">${size}명 · ${name} · ${room?'방장이 정한 규칙입니다.':'진행 중에는 변경할 수 없습니다.'}</p>`:
      `<div class="presets">${[...Object.keys(presets),'우리 집 규칙'].map(label=>
        `<button data-preset="${label}" aria-pressed="${name===label}">${label}</button>`).join('')}</div>
        <label>전체 인원<select id="size">${sizes.map(n=>`<option ${n<min?'disabled':''} ${size===n?'selected':''} value="${n}">${n===2?'2명 · 맞고':n+'명'}</option>`).join('')}</select></label>
        <p class="ruleNote">${room?'규칙과 금액은 시작하면 고정됩니다.':'새 연습판을 시작하면 누적 점수와 잔액이 초기화됩니다.'} 빈자리는 컴퓨터가 맡아요.</p>`
    editor.insertAdjacentHTML('beforeend',`<p class="ruleNote" id="duelNote" ${size===2?'':'hidden'}>맞고는 손패 10장, 바닥패 8장으로 시작합니다. 고 가능 점수는 기본 7점입니다.</p>
    <div class="moneySettings">
      ${moneyFields.map(([key,label,,min,max])=>`<label>${label} (원)
        ${locked?`<strong>${won(draft[key])}</strong>`:`<input id="${key}" type="number" inputmode="numeric" required min="${min}" max="${max}" value="${draft[key]}">`}
      </label>`).join('')}
      <label class="bankruptcy">파산 규칙
        ${locked?`<strong>${bankruptcyOptions[draft.bankruptcy][0]}</strong>`:
          `<select id="bankruptcy" data-key="bankruptcy" aria-describedby="bankruptcyNote">${bankruptcyOptions.map(([title],i)=>
            `<option value="${i}" ${draft.bankruptcy===i?'selected':''}>${title}</option>`).join('')}</select>`}
      </label>
      <p class="ruleNote" id="bankruptcyNote"></p>
    </div>`)
    showBankruptcy()
    for(const [title,items] of sections){
      const section=document.createElement('details')
      section.open=title===sections[0][0]
      section.hidden=section.open && size===2
      section.innerHTML=`<summary>${title}</summary>`+items.map(([key,label,,values])=>
        `<label>${label}${locked?`<strong>${values[draft[key]]}</strong>`:
        `<select data-key="${key}">${Object.entries(values).map(([k,v])=>`<option value="${k}" ${draft[key]===+k?'selected':''}>${v}</option>`).join('')}</select>`}</label>`
      ).join('')
      editor.append(section)
    }
    $('saveHouse').textContent='우리 집 규칙에 저장'
  }
  draw()
  function readMoney(){
    const amounts={}
    for(const [key] of moneyFields){
      if(!$(key).reportValidity()) return false
      amounts[key]=$(key).valueAsNumber
    }
    draft=rules({...draft,...amounts})
    return true
  }
  editor.onclick=e=>{
    const label=e.target.dataset.preset
    if(!label||locked) return
    if(label==='우리 집 규칙'){
      const saved=load('godory.house')
      size=Math.max(saved.size,min)
      draft=resizeRules(saved.rules,saved.size,size)
    }else{
      if(!readMoney()) return
      draft=rules({...presets[label],goal:defaultGoal(size),startMoney:draft.startMoney,pointValue:draft.pointValue,bankruptcy:draft.bankruptcy})
    }
    draw()
    editor.querySelector('[data-preset="우리 집 규칙"]').setAttribute('aria-pressed',String(label==='우리 집 규칙'))
  }
  editor.onchange=e=>{
    if(locked) return
    if(e.target.id==='size'){
      const next=+$('size').value
      draft=resizeRules(draft,size,next)
      size=next
      editor.querySelector('[data-key="goal"]').value=draft.goal
      $('duelNote').hidden=editor.querySelector('details').hidden=size===2
    }
    const key=e.target.dataset.key
    if(key) draft=rules({...draft,[key]:+e.target.value})
    if(key==='bankruptcy') showBankruptcy()
    for(const button of editor.querySelectorAll('[data-preset]'))
      button.setAttribute('aria-pressed',String(button.dataset.preset===presetName(draft,size)))
    $('saveHouse').textContent='우리 집 규칙에 저장'
  }
  $('saveBar').hidden=locked
  $('saveHouse').onclick=()=>{
    if(locked||!readMoney()) return
    localStorage.setItem('godory.house',JSON.stringify({size,rules:draft}))
    $('saveHouse').textContent='저장했어요'
  }
  $('applyRules').textContent=room?'방에 적용':'새 연습판 시작'
  $('applyRules').onclick=()=>{
    if(locked||!readMoney()) return
    Object.assign(preferences,{size,rules:draft})
    localStorage.setItem('godory.preferences',JSON.stringify(preferences))
    dialog.close()
    apply(preferences)
  }
  dialog.showModal()
  dialog.scrollTop=0
}
