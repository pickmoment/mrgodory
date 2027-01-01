import {faces} from '../../cards/art.js'
import {drum} from './art.js'
import {levels,modes,bestOf,friendScore} from './progress.js'
import {songs} from './music.js'
import {laneKeys} from './keys.js'
import {pads} from './instruments.js'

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

function trackPanel(song,tour,cleared){
  const heading=tour?'본곡 80% 이상 맞히면 다음 달 열림':'곡 선택'
  const count=tour?cleared+' / 12':'전 12곡'
  const list=songs.map((track,i)=>{
    const locked=tour&&i>cleared
    const status=locked?'잠김':tour&&i<cleared?'완주':track.bpm+' BPM'
    return `<button data-track="${track.month}" aria-pressed="${track===song}" ${locked?'disabled':''}>
      ${faces[i*4]}<span>${track.month}월</span><strong>${track.title}</strong>
      <small>${status}</small></button>`
  }).join('')
  return `<div class="rhTracks"><div>${heading}<span>${count}</span></div>
    <div class="rhList">${list}</div></div>`
}

export function menu({mode,song,difficulty,date,invite,state,chart,audioOn}){
  const {title,genre,bpm,month}=song
  const daily=mode===2
  const best=daily?(state.day?.date===date?Number(state.day.score)||0:null):bestOf(state,month,difficulty,chart.lanes)
  const lanes=[2,4].map(n=>`<button data-lanes="${n}" aria-pressed="${chart.lanes===n}" ${daily?'disabled':''}>${n}칸　${laneKeys[n].join(' ')}</button>`)
  const length=Math.floor(chart.duration/60)+':'+String(Math.floor(chart.duration%60)).padStart(2,'0')
  const tabs=modes.map((name,i)=>`<button data-tab="${i}" aria-pressed="${mode===i}">${name}</button>`)
  const buttons=levels.map((level,i)=>`<button data-level="${i}" aria-pressed="${difficulty===i}" ${daily?'disabled':''}>${level}</button>`)
  return `<div class="rhLobby">
    <div class="rhBar">
      <button data-act="home">‹ 시작 화면</button><h2>화투 장단</h2><button data-act="help">게임 방법</button>
    </div>
    <div class="rhTabs" role="group" aria-label="연주 방식">${tabs.join('')}<button data-act="editor">내 악보</button></div>
    <div class="rhLayout">
      <div class="rhSelection">
        <div class="rhCover">
          ${drum}
          <div><small>${month}월  ·  ${genre}</small><h3>${title}</h3>
          <p>${bpm} BPM　${length}　${chart.notes.length}패</p>
          <button data-act="preview">▷ 미리 듣기</button></div>
        </div>
        <div class="rhOptions">
          <div class="rhBest">${daily?'오늘의 최고점':'최고점'} <strong>${best||best===0&&daily?fmt(best)+'점':'—'}</strong>
            <button data-act="sound">소리 ${audioOn?'켜짐':'꺼짐'}</button></div>
          <div class="rhLevels rhLanes" role="group" aria-label="칸 수">${lanes.join('')}</div>
          <div class="rhLevels" role="group" aria-label="난이도">${buttons.join('')}</div>
          <p>${hints[difficulty]}</p>
          <button class="gold rhPlay" data-act="start">연주 시작　▶</button>
        </div>
      </div>
      ${daily?dailyPanel(song,difficulty,date,invite,best):trackPanel(song,mode===1,state.cleared)}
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
    <h3>고 또는 스톱</h3><p>본곡의 패를 80% 이상 맞히면 승리합니다. 스톱으로 점수를 저장하거나 최대 3고까지 도전하세요. 앙코르에서 80% 이상 맞히면 합산 점수가 2배, 실패하면 직전 점수의 80%를 받습니다.</p>
    <label>판정 시점 보정　<output>${offset} ms</output>
      <input type="range" min="-250" max="250" step="5" value="${offset}"></label>
    <small>소리가 화면보다 늦게 들리면 오른쪽으로 옮기세요.</small>
    <button data-act="reset">0 ms로 초기화</button></dialog>`
}

function decision(score,go){
  return `<div class="rhDecision"><h3>고 하시겠습니까?</h3>
    <p>다음 장단을 80% 이상 맞히면 2배<br>실패하면 ${fmt(Math.floor(score*.8))}점으로 종료</p>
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
  const heading=go?go+'고 '+(success?'성공!':'실패'):won?'연주 성공':'연주 완료'
  const counts=[['찰지다!',run.perfect],['좋다!',run.great],['얼쑤!',run.good],['헛손질',run.misses]]
  const summary=counts.map(([label,n])=>`<div>${label}<b>${n}</b></div>`).join('')
  const share=mode===2?comparison(invite,date,score)+shareLink('내 기록 링크 복사'):''
  let status=''
  if(mode===1&&banked){
    status=!won?'본곡 80% 이상에 다시 도전하세요.':cleared===12?'열두 달 순회 완주!':(cleared+1)+'월까지 연주할 수 있어요.'
  }
  return `<div class="rhResult"><section>
    <small>${song.title} · ${run.chart.lanes}칸 · ${run.chart.custom?'내 악보':levels[difficulty]+' · '+modes[mode]}</small>
    <h2>${heading}</h2>
    <div class="rhTotal">${fmt(score)}<span>점</span></div>
    ${go?`<p>${success?'앙코르 포함 2배 획득':'도전 전 점수의 80% 확보'}</p>`:''}
    ${record?'<strong>최고 기록 경신!</strong>':''}
    <div class="rhCount">${summary}</div>
    <p>${go?'앙코르':'본곡'} 적중 ${run.hits} / ${run.notes.length}　·　최대 ${run.maxCombo} 콤보</p>
    ${run.sets.length?`<p class="rhSets">${run.sets.join(' · ')}</p>`:''}
    ${status?`<p>${status}</p>`:''}
    ${banked?share+actions(mode===1&&won&&song.month<12,run.chart.custom):decision(score,go)}
  </section></div>`
}
