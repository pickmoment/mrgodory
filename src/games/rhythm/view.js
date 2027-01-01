import {faces} from '../../cards/art.js'
import {drum} from './art.js'
import {levels,modes,bestOf,friendScore} from './progress.js'
import {songs} from './music.js'
import {laneKeys} from './keys.js'
import {pads} from './instruments.js'
import {escapeTitle} from './sheet.js'
import {lifeLimit} from './engine.js'
import {motionEnabled} from '../../arcade/travel.js'

const fmt=n=>n.toLocaleString('ko-KR')
const hints=[
  '두 원이 겹칠 때 같은 칸을 치세요.',
  '길게 누르기 · 양손 동시 치기',
  '쓸기 · 아래로 쓸거나 해당 키를 누른 채 Space / ↓'
]

function comparison(invite,date,score){
  if(!invite) return ''
  const other=friendScore(invite,date)
  if(other===null) return '<p>지난 도전은 마감됐어요. 오늘의 곡으로 도전하세요.</p>'
  const diff=score-other
  const message=score==null?'':diff===0?' · 동점!':' · '+fmt(Math.abs(diff))+'점 '+(diff>0?'앞섰어요':'뒤졌어요')
  return `<p>친구 ${fmt(other)}점${message}</p>`
}

function shareLink(caption){
  return `<button data-act="share">${caption}</button><div class="rhCopied" role="status"></div>`
}

function dailyPanel(song,difficulty,date,invite,score){
  const card=(song.month-1)*4
  return `<div class="rhDaily">
    <small>${date.replaceAll('-',' . ')}</small><h3>오늘의 장단</h3>
    <div>${faces[card]}${faces[card+1]}</div>
    <strong>${song.title} · ${levels[difficulty]}</strong>
    <p>오늘은 모두 같은 곡과 난이도로 연주해요.<br>연주를 마치면 기록 링크로 겨뤄 보세요.</p>
    ${comparison(invite,date,score)}
    ${score==null?'':shareLink('오늘 최고점 링크 복사')}
  </div>`
}

function trackPanel(song,tour,cleared,sheets,saved){
  const custom=!tour&&saved>=0
  const heading=tour?`본곡 생존 · 80% 이상 적중<span>${cleared} / 12</span>`:
    `<button data-act="originals" aria-pressed="${!custom}">기본 곡 ${songs.length}</button>
     <button data-act="${sheets.length?'sheets':'editor'}" aria-pressed="${custom}">내 악보 ${sheets.length||'＋'}</button>`
  const list=custom?sheets.map((item,i)=>`
    <button data-sheet="${i}" aria-pressed="${i===saved}">
      ${faces[(item.month-1)*4]}<span>${item.lanes}칸</span><strong>${escapeTitle(item.title)}</strong>
      <small>${item.notes.length?item.notes.length+'패':'빈 악보'}</small>
    </button>`):songs.map((track,i)=>{
    const locked=tour&&i>cleared
    const status=locked?'잠김':tour&&i<cleared?'완주':track.bpm+' BPM'
    return `<button data-track="${track.month}" aria-pressed="${track===song}" ${locked?'disabled':''}>
      ${faces[i*4]}<span>${track.month}월</span><strong>${track.title}</strong>
      <small>${status}</small></button>`
  })
  return `<div class="rhTracks"><div class="${tour?'':'rhSources'}">${heading}</div>
    <div class="rhList">${list.join('')}</div></div>`
}

function selectionInfo({mode,song,difficulty,date,state,chart}){
  const {title,genre,bpm,month}=song
  const daily=mode===2
  const custom=chart.custom
  const best=daily?(state.day?.date===date?Number(state.day.score)||0:null):bestOf(state,month,difficulty,chart.lanes)
  const length=Math.floor(chart.duration/60)+':'+String(Math.floor(chart.duration%60)).padStart(2,'0')
  return {
    best,score:custom?'':best||best===0&&daily?fmt(best)+'점':'—',
    caption:`${month}월  ·  ${custom?title:genre}`,
    title:custom?chart.title:title,
    details:`${bpm} BPM　${length}　${chart.notes.length}패`,
    keys:custom?`${chart.lanes}칸　${laneKeys[chart.lanes].join(' ')}　·　저장한 패 배치`:'',
    hint:custom?(chart.notes.length?'공식 기록과 앙코르 없이 연주합니다.':'악보 편집에서 패를 추가해 주세요.'):hints[difficulty]
  }
}

// Within one list, retain the buttons, focus, scroll position and cover artwork.
export function updateSelection(root,button,props){
  const info=selectionInfo(props)
  const group=button.closest('.rhList,.rhLevels')
  group.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false')
  button.setAttribute('aria-pressed','true')
  const panel=root.querySelector('.rhSelection')
  function set(selector,value){
    const el=panel.querySelector(selector)
    if(el.textContent!==value) el.textContent=value
  }
  set('.rhCover small',info.caption)
  set('.rhCover h3',info.title)
  set('.rhCover p',info.details)
  set('.rhBest strong',info.score)
  if(props.chart.custom) set('.rhCustom',info.keys)
  set('.rhOptions p',info.hint)
  panel.querySelector('.rhPlay').disabled=!props.chart.notes.length
}

export function menu(props){
  const {mode,song,difficulty,date,invite,state,chart,sheets=[],saved=-1,audioOn}=props
  const daily=mode===2
  const survival=mode!==0||state.survival
  const custom=chart.custom
  const info=selectionInfo(props)
  const lanes=[2,4].map(n=>`<button data-lanes="${n}" aria-pressed="${chart.lanes===n}" ${daily?'disabled':''}>${n}칸　${laneKeys[n].join(' ')}</button>`)
  const tabs=modes.map((name,i)=>`<button data-tab="${i}" aria-pressed="${mode===i}">${name}</button>`)
  const buttons=levels.map((level,i)=>`<button data-level="${i}" aria-pressed="${difficulty===i}" ${daily?'disabled':''}>${level}</button>`)
  return `<div class="rhLobby">
    <div class="rhBar">
      <button data-act="home">‹ 시작 화면</button><h2>화투 장단</h2><button data-act="help">게임 방법</button>
    </div>
    <div class="rhTabs" role="group" aria-label="연주 방식">${tabs.join('')}<button data-act="editor">악보 편집</button></div>
    <div class="rhLayout">
      <div class="rhSelection">
        <div class="rhCover">
          ${drum}
          <div><small>${info.caption}</small><h3>${escapeTitle(info.title)}</h3>
          <p>${info.details}</p>
          <button data-act="preview">▷ 미리 듣기</button></div>
        </div>
        <div class="rhOptions">
          <div class="rhBest">${custom?'내 악보':daily?'오늘 최고':'최고점'} <strong>${info.score}</strong>
            ${mode===0?`<button data-act="survival" aria-pressed="${survival}">생존 ${survival?'켜짐':'꺼짐'}</button>`:'<span>생존 필수</span>'}
            <button data-act="sound">소리 ${audioOn?'켜짐':'꺼짐'}</button></div>
          ${custom?`<div class="rhCustom">${info.keys}</div>`:`
          <div class="rhLevels rhLanes" role="group" aria-label="칸 수">${lanes.join('')}</div>
          <div class="rhLevels" role="group" aria-label="난이도">${buttons.join('')}</div>`}
          <p>${info.hint}</p>
          <button class="gold rhPlay" data-act="start" ${chart.notes.length?'':'disabled'}>연주 시작　▶</button>
        </div>
      </div>
      ${daily?dailyPanel(song,difficulty,date,invite,info.best):trackPanel(song,mode===1,state.cleared,sheets,saved)}
    </div>
  </div>`
}

export function help(offset){
  return `<dialog class="rhDialog"><h2>게임 방법 <button data-act="close">닫기</button></h2>
    <p>바깥 원이 줄어들어 안쪽 원과 겹칠 때 그 칸을 터치하거나 키를 누르세요. 이때 패 가운데가 금선에 닿습니다. Esc로 잠시 멈출 수 있어요.</p>
    <p><b>2칸</b>　홍 F · 청 J (← · →도 가능)<br><b>4칸</b>　홍 D · 주 F · 녹 J · 청 K</p>
    <h3>악기 소리 들어보기</h3>
    <div class="rhAudition">${laneKeys[4].map(key=>`<button data-pad="${key}"><kbd>${key}</kbd>${pads[key].name}</button>`).join('')}</div>
    <small class="rhSoundHint" role="status">버튼이나 키를 눌러 소리를 비교해 보세요.</small>
    <h3>특별한 패</h3>
    <p>같은 칸에 패가 연달아 오면 한 장마다 키를 눌렀다 떼세요.</p>
    <p><b>길게</b>는 꼬리가 사라질 때까지 누르세요. 금줄로 이은 <b>동시</b>는 양쪽을 함께 칩니다.</p>
    <p>고급의 <b>쓸기 ↓</b>는 손가락으로 아래로 쓸어내리세요. 키보드에서는 해당 칸을 누른 채 0.24초 안에 <b>스페이스바</b>나 <b>↓</b>를 누르세요.</p>
    <h3>판정과 족보</h3>
    <p>금빛 마름모는 족보에 필요한 새 패예요. 이 패로 족보가 완성되면 금빛 테두리 위에 받을 보너스가 표시됩니다.</p>
    <p>찰지다! 100점 · 좋다! 70점 · 얼쑤! 40점. 헛손질하면 콤보가 끊깁니다. 홍단·청단·초단은 5초간 2배, 오광은 5초간 5배, 삼광은 콤보 보호 1회, 고도리는 500점입니다.</p>
    <h3>피를 지켜라</h3>
    <p>본곡은 피 5장으로 시작해요. 패를 놓치면 1장씩 잃고, 마지막 피까지 잃으면 즉시 독박입니다. 빈칸을 치면 콤보만 끊겨요.</p>
    <p>5콤보마다 피 1장, 고도리로 2장, 오광으로 전부 회복합니다. 삼광은 다음 패를 한 번 놓쳐도 피와 콤보를 지켜 줍니다.</p>
    <p>자유 연주에서만 생존을 끌 수 있어요. 내 악보도 자유 연주에서 선택할 수 있습니다. 편집기의 전체 연주는 항상 피 제한이 없어요.</p>
    <h3>고 또는 스톱</h3><p>끝까지 살아남아 패를 80% 이상 맞히면 승리합니다. 스톱으로 점수를 저장하거나 최대 3고까지 도전하세요. 1·2·3고는 각각 피 4·3·2장으로 새로 시작합니다.</p>
    <p>앙코르도 80% 이상 적중하고 완주하면 합산 점수가 2배, 실패하면 도전 직전 점수의 절반을 받습니다. <b>3고에서 피가 바닥나면 0점</b>입니다.</p>
    <label>판정 시점 보정　<output>${offset} ms</output>
      <input type="range" min="-250" max="250" step="5" value="${offset}"></label>
    <small>소리가 화면보다 늦게 들리면 오른쪽으로 옮기세요.</small>
    <button data-act="reset">0 ms로 초기화</button></dialog>`
}

function decision(score,go,survival){
  const risk=survival&&go===2?'<br><b>3고 독박은 전액 몰수!</b>':''
  return `<div class="rhDecision"><h3>고 하시겠습니까?</h3>
    <p>${survival?'피 '+lifeLimit(go+1)+'장 · ':''}80% 이상 적중하고 완주하면 2배<br>실패하면 ${fmt(Math.floor(score/2))}점으로 종료${risk}</p>
    <div><button data-act="stop">스톱 · 점수 저장</button>
    <button class="gold" data-act="go">${go+1}고 · 앙코르</button></div></div>`
}

function actions(next,custom){
  return `<div class="rhActions"><button data-act="menu">${custom?'악보 편집':'곡 선택'}</button>
    <button class="${next?'':'gold'}" data-act="retry">다시 연주</button>
    ${next?'<button class="gold" data-act="next">다음 달 ›</button>':''}</div>`
}

export function result({mode,song,difficulty,go,run,banked,record,invite,date,won,cleared}){
  const {score,success}=run.result
  const dead=run.life===0
  const heading=dead?(go?go+'고 ':'')+'독박!':go?go+'고 '+(success?'성공!':'실패'):won?'연주 성공':'연주 완료'
  const outcome=go?(success?'앙코르 포함 2배 획득':dead&&go===3?'3고 독박으로 전액 몰수':'도전 전 점수의 절반 확보'):''
  const counts=[['찰지다!',run.perfect],['좋다!',run.great],['얼쑤!',run.good],['헛손질',run.misses]]
  const summary=counts.map(([label,n])=>`<div>${label}<b>${n}</b></div>`).join('')
  const share=mode===2?comparison(invite,date,score)+shareLink('내 기록 링크 복사'):''
  let status=''
  if(mode===1&&banked){
    status=!won?'끝까지 생존하고 본곡의 80% 이상을 맞히세요.':cleared===12?'열두 달 순회 완주!':(cleared+1)+'월까지 연주할 수 있어요.'
  }
  return `<div class="rhResult${dead?' rhDead':''}"><section>
    ${dead&&motionEnabled()?`<div class="rhScatter" aria-hidden="true">${[2,6,10,14,18].map((id,i)=>`<i style="--dir:${i-2}">${faces[id]}</i>`).join('')}</div>`:''}
    <small>${run.chart.custom?escapeTitle(run.chart.title):song.title} · ${run.chart.lanes}칸 · ${run.chart.custom?'내 악보':levels[difficulty]+' · '+modes[mode]}</small>
    <h2>${heading}</h2>
    <div class="rhTotal">${fmt(score)}<span>점</span></div>
    ${dead?'<p>마지막 피를 잃어 연주가 끝났어요.</p>':''}
    ${go?`<p>${outcome}</p>`:''}
    ${record?'<strong>최고 기록 경신!</strong>':''}
    <div class="rhCount">${summary}</div>
    <p>${go?'앙코르':'본곡'} 적중 ${run.hits} / ${run.notes.length}　·　최대 ${run.maxCombo} 콤보</p>
    ${run.sets.length?`<p class="rhSets">${run.sets.join(' · ')}</p>`:''}
    ${status?`<p>${status}</p>`:''}
    ${banked?share+actions(mode===1&&won&&song.month<12,mode===3):decision(score,go,run.life!==null)}
  </section></div>`
}
