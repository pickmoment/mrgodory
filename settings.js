import {rules,sections,presets,presetName,fields} from './rules.js'

const $=id=>document.getElementById(id)
function load(key){
  try{
    const saved=JSON.parse(localStorage.getItem(key))
    if([3,4,5].includes(saved?.size)) return {size:saved.size,rules:rules(saved.rules)}
  }catch{}
  return {size:5,rules:rules()}
}
export const preferences=load('godory.preferences')

export function settings(current,{min=3,locked=false,apply,room=false}={}){
  let draft=current.rules,size=current.size
  const editor=$('editor')
  const dialog=$('settings')
  const draw=()=>{
    const name=presetName(draft)
    editor.innerHTML=locked?`<p class="ruleNote">${size}명 · ${name} · ${room?'방장이 정한 규칙입니다.':'진행 중에는 변경할 수 없습니다.'}</p>`:
      `<div class="presets">${[...Object.keys(presets),'우리 집 규칙'].map(label=>
        `<button data-preset="${label}" aria-pressed="${name===label}">${label}</button>`).join('')}</div>
        <label>전체 인원<select id="size">${[3,4,5].map(n=>`<option ${n<min?'disabled':''} ${size===n?'selected':''} value="${n}">${n}명</option>`).join('')}</select></label>
        <p class="ruleNote">${room?'규칙은 방 안에 공유되며 시작하면 고정됩니다.':'새 판을 시작하면 누적 점수도 초기화됩니다.'} 빈자리는 컴퓨터가 맡아요.</p>`
    for(const [title,items] of sections){
      const section=document.createElement('details')
      section.open=title===sections[0][0]
      section.innerHTML=`<summary>${title}</summary>`+items.map(([key,label,,values])=>
        `<label>${label}${locked?`<strong>${values[draft[key]]}</strong>`:
        `<select data-key="${key}">${Object.entries(values).map(([k,v])=>`<option value="${k}" ${draft[key]===+k?'selected':''}>${v}</option>`).join('')}</select>`}</label>`
      ).join('')
      editor.append(section)
    }
    $('saveHouse').textContent='우리 집 규칙에 저장'
  }
  draw()
  editor.onclick=e=>{
    const label=e.target.dataset.preset
    if(!label||locked) return
    if(label==='우리 집 규칙'){
      const saved=load('godory.house')
      draft=saved.rules
      size=Math.max(saved.size,min)
    }else draft=rules(presets[label])
    draw()
    editor.querySelector('[data-preset="우리 집 규칙"]').setAttribute('aria-pressed',String(label==='우리 집 규칙'))
  }
  editor.onchange=()=>{
    if(locked) return
    size=+$('size').value
    draft=rules(Object.fromEntries(fields.map(([k])=>[k,+editor.querySelector('[data-key="'+k+'"]').value])))
    for(const button of editor.querySelectorAll('[data-preset]'))
      button.setAttribute('aria-pressed',String(button.dataset.preset===presetName(draft)))
    $('saveHouse').textContent='우리 집 규칙에 저장'
  }
  $('saveBar').hidden=locked
  $('saveHouse').onclick=()=>{
    if(locked) return
    localStorage.setItem('godory.house',JSON.stringify({size,rules:draft}))
    $('saveHouse').textContent='저장했어요'
  }
  $('applyRules').textContent=room?'방에 적용':'새 연습판 시작'
  $('applyRules').onclick=()=>{
    if(locked) return
    Object.assign(preferences,{size,rules:draft})
    localStorage.setItem('godory.preferences',JSON.stringify(preferences))
    dialog.close()
    apply(preferences)
  }
  dialog.showModal()
  dialog.scrollTop=0
}
