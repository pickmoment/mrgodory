import {faces} from '../../cards/art.js'
import {currentAudio,soundEnabled,toggleSound} from '../../ui/audio.js'
import {beatGrid,createMusic,songs} from './music.js'
import {laneKeys} from './keys.js'
import {levels} from './progress.js'
import {createRun,finalize} from './engine.js'
import {perform} from './performance.js'
import {result} from './view.js'
import {newSheet,editCell,sheetChart,covers,validateSheet,readSheet,libraryKey,maxBytes} from './sheet.js'

const tools=[['tap','일반'],['2','1박'],['4','2박'],['8','4박'],['swipe','↓ 쓸기'],['erase','지우개']]
const escape=value=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const laneColor=(count,lane)=>['#ff8d84','#ffbd61','#71ddba','#6dc6ff'][count===2?lane*3:lane]

function measure(sheet,bar){
  const keys=laneKeys[sheet.lanes]
  const label=(i,lane)=>`${bar+1}마디 ${Math.floor(i/2)+1}박${i%2?' 뒤':''} ${keys[lane]}`
  const columns=keys.map((key,lane)=>`<b style="--ink:${laneColor(sheet.lanes,lane)}">${key}</b>`)
  const rows=Array.from({length:8},(_,i)=>{
    const step=bar*8+i
    const cells=keys.map((key,lane)=>{
      const n=sheet.notes.find(n=>covers(n,lane)&&step>=n.step&&step<=n.step+(n.length||0))
      const kind=n?(n.step===step?n.kind:'tail'):''
      const text={tap:'●',both:'동시',hold:(n?.length/2)+'박',swipe:'↓',tail:'┃'}[kind]||''
      return `<button data-step="${step}" data-col="${lane}" class="${kind}" style="--ink:${laneColor(sheet.lanes,lane)}"
        aria-label="${label(i,lane)} ${text||'빈칸'}" aria-pressed="${!!n}">${text}</button>`
    })
    return `<div class="reRow"><span>${i%2?'＋':i/2+1}</span>${cells.join('')}</div>`
  })
  return `<div class="reHead"><span>박</span>${columns.join('')}</div>${rows.join('')}`
}

function readLibrary(){
  const list=JSON.parse(localStorage.getItem(libraryKey)||'[]')
  if(!Array.isArray(list)) throw new Error('저장한 악보 목록을 읽을 수 없어요.')
  return list.map(validateSheet)
}

export function mountEditor(root,initial){
  let sheet=newSheet(initial.song,initial.lanes,initial.difficulty)
  let bar=0,tool='tap',saved=-1,dirty=false,undo=[],redo=[],copied=null
  let player,frame,dispose,loopOrigin,closed=false
  const find=selector=>root.querySelector(selector)
  const song=()=>songs[sheet.month-1]
  const grid=()=>beatGrid(song())
  const bars=()=>(grid().length-1)/8
  const status=text=>{find('.reStatus').textContent=text}
  const mayLeave=()=>!dirty||confirm('저장하지 않은 변경 사항을 버릴까요?')
  const name=()=>find('.reName').value.trim()
  function stop(){
    player?.stop()
    player=null
    cancelAnimationFrame(frame)
    const play=find('[data-edit=listen]')
    if(play) play.textContent='▷ 마디 반복'
    find('.reRow.now')?.classList.remove('now')
  }
  function preview(resume=false){
    if(!soundEnabled()) toggleSound()
    const audio=currentAudio()
    if(!audio) return status('이 브라우저에서는 소리를 재생할 수 없어요.')
    stop()
    const steps=grid().slice(bar*8,bar*8+9)
    const start=steps[0],end=steps[8]
    const clock=()=>start+(audio.currentTime-loopOrigin)%(end-start)
    if(!resume) loopOrigin=audio.currentTime
    player=createMusic(audio,song(),{...sheetChart(sheet),preview:true})
    player.start(clock(),{start,end})
    find('[data-edit=listen]').textContent='■ 반복 정지'
    const rows=[...root.querySelectorAll('.reRow')]
    function follow(){
      const time=clock()-initial.offset/1000
      const step=start+((time-start+end-start)%(end-start))
      rows.forEach((row,i)=>row.classList.toggle('now',step>=steps[i]&&step<steps[i+1]))
      frame=requestAnimationFrame(follow)
    }
    follow()
  }
  function refresh(message=''){
    const focus=document.activeElement?.dataset
    find('.reGrid').innerHTML=measure(sheet,bar)
    if(focus?.step) find(`[data-step="${focus.step}"][data-col="${focus.col}"]`)?.focus({preventScroll:true})
    find('.reMeasure').textContent=`${bar+1} / ${bars()} 마디`
    find('.reSeek').value=bar
    find('.reCount').textContent=sheet.notes.length+'패'
    find('[data-edit=prev]').disabled=bar===0
    find('[data-edit=next]').disabled=bar===bars()-1
    find('[data-edit=undo]').disabled=!undo.length
    find('[data-edit=redo]').disabled=!redo.length
    find('[data-edit=paste]').disabled=!copied
    find('[data-edit=play]').disabled=!sheet.notes.length
    find('[data-edit=save]').textContent=dirty?'저장 *':'저장'
    status(message)
    if(player) preview(true)
  }
  function render(){
    const track=song()
    root.innerHTML=`<div class="reEditor">
      <div class="rhBar"><button data-edit="exit">‹ 곡 선택</button><h2>내 악보</h2><button data-edit="library">악보 보관함</button></div>
      <div class="reDesk">
        <div class="rePanel">
          <div class="reTrack">${faces[(track.month-1)*4]}<div><strong>${track.title}</strong><small>${sheet.lanes}칸 · ${track.bpm} BPM · <span class="reCount"></span></small></div>
          <button data-edit="new">＋ 새 악보</button></div>
          <div class="reTitle"><input class="reName" aria-label="악보 이름" maxlength="32" placeholder="악보 이름" value="${escape(sheet.title)}"><button data-edit="save">저장</button></div>
          <div class="reTools" role="group" aria-label="패 배치 도구">${tools.map(([id,text])=>`<button data-tool="${id}" aria-pressed="${tool===id}">${text}</button>`).join('')}</div>
          <p class="reHint">＋는 박 사이의 엇박입니다. 같은 줄에 일반 패 두 장을 놓으면 동시에 칩니다. 1·2·4박은 길게 누르기예요.</p>
          <div class="reHistory"><button data-edit="undo">↶ 취소</button><button data-edit="redo">↷ 복구</button>
          <button data-edit="copy">마디 복사</button><button data-edit="paste">붙여넣기</button></div>
          <p class="reStatus" role="status"></p>
          <div class="reActions"><button data-edit="listen">▷ 마디 반복</button><button class="gold" data-edit="play">전체 연주 ▶</button></div>
        </div>
        <div class="reBoard">
          <div class="reNav"><button data-edit="prev" aria-label="이전 마디">‹</button><strong class="reMeasure"></strong><button data-edit="next" aria-label="다음 마디">›</button></div>
          <input class="reSeek" type="range" min="0" max="${bars()-1}" aria-label="마디 이동">
          <div class="reGrid" style="--lanes:${sheet.lanes}"></div>
        </div>
      </div>
    </div>`
    find('.reName').oninput=()=>{
      dirty=true
      find('[data-edit=save]').textContent='저장 *'
      status('')
    }
    find('.reSeek').oninput=e=>jump(+e.target.value)
    refresh()
  }
  function rememberTitle(){
    sheet.title=name()||sheet.title
  }
  function jump(index){
    const playing=!!player
    stop()
    bar=index
    refresh()
    if(playing) preview()
  }
  function apply(next){
    if(next===sheet) return
    undo.push({notes:sheet.notes,bar})
    if(undo.length>80) undo.shift()
    redo=[]
    dirty=true
    sheet=next
    refresh()
  }
  function travel(from,to){
    if(!from.length) return
    stop()
    to.push({notes:sheet.notes,bar})
    const prior=from.pop()
    bar=prior.bar
    sheet={...sheet,notes:prior.notes}
    dirty=true
    refresh()
  }
  function open(next,index=-1){
    if(!mayLeave()) return
    find('dialog')?.close()
    stop()
    sheet=next
    saved=index
    bar=0
    tool='tap'
    dirty=false
    copied=null
    undo=[]
    redo=[]
    render()
  }
  function modal(title,content){
    stop()
    root.insertAdjacentHTML('beforeend',`<dialog class="rhDialog reDialog"><h2>${title}<button data-edit="close">닫기</button></h2>${content}<p role="alert"></p></dialog>`)
    const box=find('dialog')
    box.onclose=()=>box.remove()
    box.showModal()
    return box
  }
  function setup(){
    const options=songs.map(s=>`<option value="${s.month}" ${s===song()?'selected':''}>${s.month}월 · ${s.title}</option>`)
    modal('새 악보',`<label>곡<select id="reSong">${options.join('')}</select></label>
      <label>칸 수<select id="reKeys">${[2,4].map(n=>`<option value="${n}" ${sheet.lanes===n?'selected':''}>${n}칸 · ${laneKeys[n].join(' ')}</option>`).join('')}</select></label>
      <label>시작 악보<select id="reBase"><option value="-1">빈 악보</option>${levels.map((name,i)=>`<option value="${i}">${name} 복사</option>`).join('')}</select></label>
      <button data-edit="create" class="gold">만들기</button>`)
  }
  function save(asCopy=false){
    if(!name()) throw new Error('악보 이름을 입력해 주세요.')
    rememberTitle()
    const list=readLibrary()
    const index=saved<0||asCopy?list.length:saved
    list[index]=validateSheet(sheet)
    localStorage.setItem(libraryKey,JSON.stringify(list))
    saved=index
    dirty=false
    find('dialog')?.close()
    refresh('이 기기에 저장했어요.')
  }
  function library(){
    const entries=readLibrary()
    const rows=entries.map((item,i)=>`<div class="reEntry">
      <button data-open="${i}">${escape(item.title)}<small>${songs[item.month-1].title} · ${item.lanes}칸 · ${item.notes.length}패</small></button>
      <button data-delete="${i}">삭제</button></div>`)
    const box=modal('악보 보관함',`<div class="reFiles">
      <button data-edit="import">파일 열기</button><button data-edit="export">파일로 내보내기</button>
      ${saved>=0?'<button data-edit="duplicate">복사본 저장</button>':''}</div>
      <input hidden type="file" accept=".json,application/json">
      <p>현재 악보를 JSON 파일로 주고받을 수 있어요.</p>
      ${rows.join('')||'<p>아직 저장한 악보가 없어요.</p>'}`)
    const file=box.querySelector('input')
    file.onchange=async()=>{
      const selected=file.files[0]
      if(!selected) return
      try{
        if(selected.size>maxBytes) throw new Error('64KB 이하의 악보 파일을 선택하세요.')
        const imported=readSheet(await selected.text())
        if(box.open&&!closed) open(imported)
      }catch(error){box.querySelector('[role=alert]').textContent=error.message}
      file.value=''
    }
  }
  function download(){
    rememberTitle()
    const link=document.createElement('a')
    const url=URL.createObjectURL(new Blob([JSON.stringify(validateSheet(sheet))],{type:'application/json'}))
    link.href=url
    link.download=sheet.title+'.json'
    link.click()
    setTimeout(()=>URL.revokeObjectURL(url),1000)
  }
  function play(){
    stop()
    rememberTitle()
    const run=createRun(sheetChart(sheet))
    const track=song()
    dispose=perform(root,track,run,{difficulty:1,go:0,offset:initial.offset,
      retry:play,quit:()=>{dispose=null;render()},complete:()=>{
        dispose=null
        finalize(run,0)
        root.innerHTML=result({song:track,mode:3,go:0,run,banked:true,won:run.hits*5>=run.notes.length*4})
      }})
  }
  function handle(button){
    const d=button.dataset
    if(d.act==='menu') return render()
    if(d.act==='retry') return play()
    if(d.tool){
      tool=d.tool
      for(const b of root.querySelectorAll('[data-tool]')) b.setAttribute('aria-pressed',b===button)
      return
    }
    if(d.step!=null) return apply(editCell(sheet,+d.step,+d.col,tool))
    if(d.open!=null) return open(readLibrary()[+d.open],+d.open)
    if(d.delete!=null){
      const list=readLibrary(),id=+d.delete
      if(!confirm('“'+list[id].title+'” 악보를 삭제할까요?')) return
      list.splice(id,1)
      localStorage.setItem(libraryKey,JSON.stringify(list))
      if(saved===id){saved=-1;dirty=true}
      else if(saved>id) saved--
      find('dialog').remove()
      library()
      return
    }
    switch(d.edit){
      case 'exit':if(mayLeave()) initial.exit();break
      case 'close':return find('dialog').close()
      case 'new':return setup()
      case 'create':{
        const base=+find('#reBase').value
        return open(newSheet(songs[+find('#reSong').value-1],+find('#reKeys').value,base<0?null:base))
      }
      case 'library':return library()
      case 'save':return save()
      case 'duplicate':return save(true)
      case 'import':return find('input[type=file]').click()
      case 'export':return download()
      case 'prev':return jump(bar-1)
      case 'next':return jump(bar+1)
      case 'undo':return travel(undo,redo)
      case 'redo':return travel(redo,undo)
      case 'copy':
        copied=sheet.notes.filter(n=>Math.floor(n.step/8)===bar).map(n=>({...n,step:n.step%8}))
        find('[data-edit=paste]').disabled=false
        return status((bar+1)+'마디를 복사했어요.')
      case 'paste':{
        const notes=sheet.notes.filter(n=>Math.floor(n.step/8)!==bar)
        notes.push(...copied.map(n=>({...n,step:n.step+bar*8})))
        return apply(validateSheet({...sheet,notes:notes.sort((a,b)=>a.step-b.step)}))
      }
      case 'listen':return player?stop():preview()
      case 'play':return play()
    }
  }
  function click(event){
    const button=event.target.closest('button[data-edit],button[data-step],button[data-tool],button[data-open],button[data-delete],.rhResult [data-act]')
    if(!button||button.disabled) return
    try{handle(button)}catch(error){
      const message=find('dialog [role=alert]')||find('.reStatus')
      if(message) message.textContent=error.message
      else throw error
    }
  }
  const hide=()=>{if(document.hidden) stop()}
  root.addEventListener('click',click)
  document.addEventListener('visibilitychange',hide)
  render()
  return ()=>{
    closed=true
    stop()
    dispose?.()
    root.removeEventListener('click',click)
    document.removeEventListener('visibilitychange',hide)
  }
}
